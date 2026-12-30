import assert from 'node:assert/strict';
import test from 'node:test';
import { automate } from '../.github/scripts/dependency-promotion.mjs';
import { verifyTestDeployment } from '../.github/scripts/verify-test-deployment.mjs';

const repository = 'owner/repo';
const sha = 'a'.repeat(40);
const run = {
  id: 12,
  run_attempt: 1,
  event: 'pull_request',
  conclusion: 'success',
  head_sha: sha,
  head_repository: { full_name: repository },
};
const pull = {
  number: 42,
  user: { login: 'dependabot[bot]' },
  head: { sha, repo: { full_name: repository } },
  base: { ref: 'test' },
  draft: false,
};

function fakeApi(responses) {
  const writes = [];
  const response = (path) => {
    assert.ok(Object.hasOwn(responses, path), `Unexpected API request: ${path}`);
    return globalThis.structuredClone(responses[path]);
  };
  return {
    writes,
    get: async (path) => response(path),
    list: async (path) => response(path),
    write: async (path, method, body) => {
      writes.push({ path, method, body });
      return { number: 99 };
    },
  };
}

test('merges only the tested Dependabot head and permitted manifest files', async () => {
  const api = fakeApi({
    '/actions/runs/12/attempts/1/jobs?per_page=100': [{ name: 'Checks', conclusion: 'success' }],
    '/pulls?state=open&base=test&per_page=100': [pull],
    '/pulls/42/files?per_page=100': [{ filename: 'package-lock.json', status: 'modified' }],
    '/branches/test': { protected: true },
  });
  await automate({ api, run, repository });
  assert.deepEqual(api.writes, [{
    path: '/pulls/42/merge',
    method: 'PUT',
    body: { sha, merge_method: 'merge' },
  }]);
});

test('refuses unsafe files and an unprotected test branch', async () => {
  const base = {
    '/actions/runs/12/attempts/1/jobs?per_page=100': [{ name: 'Checks', conclusion: 'success' }],
    '/pulls?state=open&base=test&per_page=100': [pull],
    '/pulls/42/files?per_page=100': [{ filename: '.github/workflows/ci.yml', status: 'modified' }],
    '/branches/test': { protected: false },
  };
  await assert.rejects(automate({ api: fakeApi(base), run, repository }), /outside the permitted/);
  base['/pulls/42/files?per_page=100'] = [{ filename: 'package.json', status: 'modified' }];
  await assert.rejects(automate({ api: fakeApi(base), run, repository }), /must be protected/);
});

test('does not merge a changed head or a failed check', async () => {
  const responses = {
    '/actions/runs/12/attempts/1/jobs?per_page=100': [{ name: 'Checks', conclusion: 'success' }],
    '/pulls?state=open&base=test&per_page=100': [{ ...pull, head: { ...pull.head, sha: 'b'.repeat(40) } }],
  };
  const api = fakeApi(responses);
  assert.match(await automate({ api, run, repository }), /No matching/);
  assert.equal(api.writes.length, 0);
  responses['/actions/runs/12/attempts/1/jobs?per_page=100'][0].conclusion = 'skipped';
  await assert.rejects(automate({ api: fakeApi(responses), run, repository }), /did not pass/);
});

test('opens a production PR only after deployment of the current Dependabot merge', async () => {
  const push = { ...run, event: 'push', head_branch: 'test' };
  const responses = {
    '/actions/runs/12/attempts/1/jobs?per_page=100': [{ name: 'Deploy test artifact', conclusion: 'success' }],
    '/branches/test': { commit: { sha } },
    '/pulls?state=closed&base=test&sort=updated&direction=desc&per_page=100': [{
      user: { login: 'dependabot[bot]' }, merged_at: '2026-01-01', merge_commit_sha: sha,
    }],
    '/pulls?state=open&base=main&per_page=100': [],
    '/compare/main...test': { ahead_by: 1 },
  };
  const api = fakeApi(responses);
  await automate({ api, run: push, repository });
  assert.equal(api.writes[0].path, '/pulls');
  assert.equal(api.writes[0].body.head, 'test');
  assert.equal(api.writes[0].body.base, 'main');
  responses['/branches/test'] = { commit: { sha: 'b'.repeat(40) } };
  await assert.rejects(automate({ api: fakeApi(responses), run: push, repository }), /Test changed/);
});

test('does not create duplicate promotion PRs or promote a skipped deployment', async () => {
  const push = { ...run, event: 'push', head_branch: 'test' };
  const responses = {
    '/actions/runs/12/attempts/1/jobs?per_page=100': [{ name: 'Deploy test artifact', conclusion: 'success' }],
    '/branches/test': { commit: { sha } },
    '/pulls?state=closed&base=test&sort=updated&direction=desc&per_page=100': [{
      user: { login: 'dependabot[bot]' }, merged_at: '2026-01-01', merge_commit_sha: sha,
    }],
    '/pulls?state=open&base=main&per_page=100': [{ head: { ref: 'test', repo: { full_name: repository } } }],
  };
  const api = fakeApi(responses);
  assert.match(await automate({ api, run: push, repository }), /already exists/);
  assert.equal(api.writes.length, 0);
  responses['/actions/runs/12/attempts/1/jobs?per_page=100'][0].conclusion = 'skipped';
  assert.match(await automate({ api: fakeApi(responses), run: push, repository }), /No successful test deployment/);
});

test('rejects a skipped or failed test deployment for a production PR', async () => {
  const path = '/actions/workflows/ci.yml/runs?branch=test&status=completed&per_page=100';
  const jobs = '/actions/runs/12/attempts/1/jobs?per_page=100';
  const responses = {
    [path]: [{ ...run, event: 'push', html_url: 'https://example.invalid/run' }],
    [jobs]: [{ name: 'Deploy test artifact', conclusion: 'skipped' }],
  };
  await assert.rejects(verifyTestDeployment(fakeApi(responses), sha), /has not passed/);
  responses[jobs][0].conclusion = 'success';
  assert.equal(await verifyTestDeployment(fakeApi(responses), sha), 'https://example.invalid/run');
  responses[path][0].conclusion = 'failure';
  await assert.rejects(verifyTestDeployment(fakeApi(responses), sha), /No successful/);
});
