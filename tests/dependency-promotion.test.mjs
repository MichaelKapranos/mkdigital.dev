import assert from 'node:assert/strict';
import test from 'node:test';
import { automate } from '../.github/scripts/dependency-promotion.mjs';
import { validatePromotionSource, verifyTestDeployment } from '../.github/scripts/verify-test-deployment.mjs';

const repository = 'owner/repo';
const sha = 'a'.repeat(40);
const baseSha = 'b'.repeat(40);
const run = {
  id: 12,
  run_attempt: 1,
  event: 'pull_request',
  conclusion: 'success',
  head_sha: sha,
  head_repository: { full_name: repository },
};
const evidence = { number: 42, head: sha, baseRef: 'test', baseSha };
const pull = {
  number: 42,
  user: { login: 'dependabot[bot]' },
  head: { sha, repo: { full_name: repository } },
  base: { ref: 'test', sha: baseSha },
  labels: [{ name: 'security-fix' }],
  html_url: 'https://example.invalid/pull/42',
  body: 'Bumps example from 1.0.0 to 1.0.1 to fix an advisory.',
  draft: false,
};
const securityEvents = [{
  event: 'labeled', label: { name: 'security-fix' }, actor: { login: 'dependabot[bot]' },
}];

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
      if (method === 'PATCH') return { ...pull, base: { ref: 'test', sha: baseSha } };
      return { number: 99 };
    },
  };
}

function securityResponses() {
  return {
    '/actions/runs/12/attempts/1/jobs?per_page=100': [{
      name: 'Checks', conclusion: 'success',
      steps: [{ name: 'Check dependency vulnerabilities', conclusion: 'success' }],
    }],
    '/pulls?state=open&per_page=100': [pull],
    '/issues/42/events?per_page=100': securityEvents,
    [`/commits/${sha}`]: { author: { login: 'dependabot[bot]' }, commit: { verification: { verified: true } } },
    '/pulls/42/files?per_page=100': [{ filename: 'package-lock.json', status: 'modified' }],
    '/branches/test': { protected: true },
  };
}

test('routes a verified security update from main to test without merging it', async () => {
  const responses = securityResponses();
  responses['/pulls?state=open&per_page=100'] = [{ ...pull, base: { ref: 'main', sha: baseSha } }];
  const api = fakeApi(responses);
  await automate({ api, run: { ...run, conclusion: 'failure' }, repository, evidence: { ...evidence, baseRef: 'main' } });
  assert.deepEqual(api.writes, [{ path: '/pulls/42', method: 'PATCH', body: { base: 'test' } }]);
});

test('merges a verified security update only after CI tests its current test base', async () => {
  const api = fakeApi(securityResponses());
  await automate({ api, run, repository, evidence });
  assert.deepEqual(api.writes, [{
    path: '/pulls/42/merge', method: 'PUT', body: { sha, merge_method: 'merge' },
  }]);
});

test('ordinary updates and manually applied security labels cannot be auto-merged', async () => {
  const responses = securityResponses();
  responses['/pulls?state=open&per_page=100'] = [{ ...pull, labels: [] }];
  const ordinary = fakeApi(responses);
  assert.match(await automate({ api: ordinary, run, repository, evidence }), /manual review/);
  assert.equal(ordinary.writes.length, 0);
  responses['/pulls?state=open&per_page=100'] = [pull];
  responses['/issues/42/events?per_page=100'] = [{ ...securityEvents[0], actor: { login: 'human' } }];
  await assert.rejects(automate({ api: fakeApi(responses), run, repository, evidence }), /not applied by Dependabot/);
});

test('refuses stale bases, unverified commits, unsafe files and unprotected test', async () => {
  const responses = securityResponses();
  responses['/actions/runs/12/attempts/1/jobs?per_page=100'][0].steps[0].conclusion = 'skipped';
  await assert.rejects(automate({ api: fakeApi(responses), run, repository, evidence }), /audit did not pass/);
  responses['/actions/runs/12/attempts/1/jobs?per_page=100'][0].steps[0].conclusion = 'success';
  await assert.rejects(automate({
    api: fakeApi(responses), run, repository, evidence: { ...evidence, baseRef: 'main' },
  }), /current base commit/);
  responses[`/commits/${sha}`].commit.verification.verified = false;
  await assert.rejects(automate({ api: fakeApi(responses), run, repository, evidence }), /not a verified/);
  responses[`/commits/${sha}`].commit.verification.verified = true;
  responses['/pulls/42/files?per_page=100'] = [{ filename: '.github/workflows/ci.yml', status: 'modified' }];
  await assert.rejects(automate({ api: fakeApi(responses), run, repository, evidence }), /outside the permitted/);
  responses['/pulls/42/files?per_page=100'] = [{ filename: 'package-lock.json', status: 'modified' }];
  responses['/branches/test'].protected = false;
  await assert.rejects(automate({ api: fakeApi(responses), run, repository, evidence }), /must be protected/);
});

function promotionResponses() {
  return {
    '/actions/runs/12/attempts/1/jobs?per_page=100': [{ name: 'Deploy test artifact', conclusion: 'success' }],
    '/branches/test': { commit: { sha } },
    '/pulls?state=closed&base=test&sort=updated&direction=desc&per_page=100': [{
      ...pull, merged_at: '2026-01-01', merge_commit_sha: sha,
    }],
    '/issues/42/events?per_page=100': securityEvents,
    '/pulls?state=open&base=main&per_page=100': [],
    '/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100': [],
    '/compare/main...test': { ahead_by: 1 },
  };
}

test('opens a documented production PR only for the current deployed security merge', async () => {
  const push = { ...run, event: 'push', head_branch: 'test' };
  const responses = promotionResponses();
  const api = fakeApi(responses);
  await automate({ api, run: push, repository });
  assert.equal(api.writes[0].body.head, 'test');
  assert.match(api.writes[0].body.body, /example from 1\.0\.0 to 1\.0\.1/);
  responses['/branches/test'] = { commit: { sha: 'c'.repeat(40) } };
  await assert.rejects(automate({ api: fakeApi(responses), run: push, repository }), /Test changed/);
});

test('does not promote ordinary updates, skipped deployments, or an already closed promotion', async () => {
  const push = { ...run, event: 'push', head_branch: 'test' };
  const responses = promotionResponses();
  responses['/pulls?state=closed&base=test&sort=updated&direction=desc&per_page=100'][0].labels = [];
  assert.match(await automate({ api: fakeApi(responses), run: push, repository }), /not a verified security update/);
  responses['/pulls?state=closed&base=test&sort=updated&direction=desc&per_page=100'][0].labels = pull.labels;
  responses['/actions/runs/12/attempts/1/jobs?per_page=100'][0].conclusion = 'skipped';
  assert.match(await automate({ api: fakeApi(responses), run: push, repository }), /No successful test deployment/);
  responses['/actions/runs/12/attempts/1/jobs?per_page=100'][0].conclusion = 'success';
  responses['/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100'] = [{
    head: { ref: 'test', repo: { full_name: repository } }, body: `Test deployment passed for commit ${sha}.`,
  }];
  const api = fakeApi(responses);
  assert.match(await automate({ api, run: push, repository }), /already closed/);
  assert.equal(api.writes.length, 0);
});

test('requires production PRs from test and a successful deployment of the exact head', async () => {
  const promotion = { ...pull, base: { ref: 'main' }, head: { ...pull.head, ref: 'test' } };
  assert.doesNotThrow(() => validatePromotionSource({ pull_request: promotion }, repository));
  assert.throws(() => validatePromotionSource({ pull_request: { ...promotion, head: { ...promotion.head, ref: 'other' } } }, repository), /must come from/);
  const path = '/actions/workflows/ci.yml/runs?branch=test&status=completed&per_page=100';
  const jobs = '/actions/runs/12/attempts/1/jobs?per_page=100';
  const responses = {
    [path]: [{ ...run, event: 'push', html_url: 'https://example.invalid/run' }],
    [jobs]: [{ name: 'Deploy test artifact', conclusion: 'skipped' }],
  };
  await assert.rejects(verifyTestDeployment(fakeApi(responses), sha), /has not passed/);
  responses[jobs][0].conclusion = 'success';
  assert.equal(await verifyTestDeployment(fakeApi(responses), sha), 'https://example.invalid/run');
});
