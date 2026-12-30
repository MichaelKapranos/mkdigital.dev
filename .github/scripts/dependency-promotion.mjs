import { readFile } from 'node:fs/promises';
import console from 'node:console';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const bot = 'dependabot[bot]';
const allowedFiles = new Set(['package.json', 'package-lock.json']);

export async function automate({ api, run, repository }) {
  if (run.conclusion !== 'success' || run.head_repository?.full_name !== repository) return 'Ignored unrelated run.';

  if (run.event === 'pull_request') {
    const jobs = await api.list(`/actions/runs/${run.id}/attempts/${run.run_attempt}/jobs?per_page=100`, 'jobs');
    if (!jobs.some((job) => job.name === 'Checks' && job.conclusion === 'success')) {
      throw new Error('Dependabot CI checks did not pass.');
    }
    const pulls = await api.list('/pulls?state=open&base=test&per_page=100');
    const pull = pulls.find((item) => item.user?.login === bot && item.head?.sha === run.head_sha &&
      item.head.repo?.full_name === repository && item.base?.ref === 'test' && !item.draft);
    if (!pull) return 'No matching Dependabot pull request.';

    const files = await api.list(`/pulls/${pull.number}/files?per_page=100`);
    if (files.length === 0 || files.some((file) => file.status !== 'modified' || !allowedFiles.has(file.filename))) {
      throw new Error('Dependabot pull request changes files outside the permitted npm manifests.');
    }
    const branch = await api.get('/branches/test');
    if (!branch.protected) throw new Error('The test branch must be protected before automatic merging.');
    await api.write(`/pulls/${pull.number}/merge`, 'PUT', {
      sha: run.head_sha,
      merge_method: 'merge',
    });
    return `Merged Dependabot pull request #${pull.number} into test.`;
  }

  if (!['push', 'workflow_dispatch'].includes(run.event) || run.head_branch !== 'test') {
    return 'Ignored unrelated run.';
  }
  const jobs = await api.list(`/actions/runs/${run.id}/attempts/${run.run_attempt}/jobs?per_page=100`, 'jobs');
  if (!jobs.some((job) => job.name === 'Deploy test artifact' && job.conclusion === 'success')) {
    return 'No successful test deployment in this run.';
  }
  const branch = await api.get('/branches/test');
  if (branch.commit.sha !== run.head_sha) throw new Error('Test changed after the verified deployment.');

  const closed = await api.list('/pulls?state=closed&base=test&sort=updated&direction=desc&per_page=100');
  const merged = closed.find((pull) => pull.user?.login === bot && pull.merged_at && pull.merge_commit_sha === run.head_sha);
  if (!merged) return 'The deployed commit is not a Dependabot merge.';

  const open = await api.list('/pulls?state=open&base=main&per_page=100');
  if (open.some((pull) => pull.head?.ref === 'test' && pull.head.repo?.full_name === repository)) {
    return 'A test-to-main pull request already exists.';
  }
  const comparison = await api.get('/compare/main...test');
  if (comparison.ahead_by === 0) return 'There are no test changes to promote.';
  const current = await api.get('/branches/test');
  if (current.commit.sha !== run.head_sha) throw new Error('Test changed before creating the promotion pull request.');

  const pull = await api.write('/pulls', 'POST', {
    title: 'Promote tested dependency updates',
    head: 'test',
    base: 'main',
    body: `Test deployment passed for commit ${run.head_sha}.\n\nReview all included changes and check the test deployment before merging. Production backend changes require separate operator approval.`,
  });
  return `Opened promotion pull request #${pull.number}; it will not be merged automatically.`;
}

export function createApi({ repository, readToken, writeToken, baseUrl = 'https://api.github.com' }) {
  const root = `${baseUrl}/repos/${repository}`;
  async function request(path, { method = 'GET', body, token = readToken } = {}) {
    const response = await globalThis.fetch(`${root}${path}`, {
      method,
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(body ? { 'Content-Type': 'application/json' } : {}),
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
    if (!response.ok) throw new Error(`GitHub API ${method} ${path} failed with HTTP ${response.status}: ${await response.text()}`);
    return response.json();
  }
  return {
    get: (path) => request(path),
    write: (path, method, body) => request(path, { method, body, token: writeToken }),
    async list(path, key) {
      const results = [];
      for (let page = 1; ; page++) {
        const response = await request(`${path}&page=${page}`);
        const items = key ? response[key] : response;
        if (!Array.isArray(items)) throw new Error(`Unexpected GitHub API list response for ${path}.`);
        results.push(...items);
        if (items.length < 100) return results;
      }
    },
  };
}

async function main() {
  const { GITHUB_EVENT_PATH, GITHUB_REPOSITORY, GITHUB_TOKEN, APP_TOKEN, GITHUB_API_URL } = process.env;
  if (!GITHUB_EVENT_PATH || !GITHUB_REPOSITORY || !GITHUB_TOKEN || !APP_TOKEN || !GITHUB_API_URL) {
    throw new Error('Missing GitHub event, repository, API URL, or credentials.');
  }
  const event = JSON.parse(await readFile(GITHUB_EVENT_PATH, 'utf8'));
  const api = createApi({ repository: GITHUB_REPOSITORY, readToken: GITHUB_TOKEN, writeToken: APP_TOKEN, baseUrl: GITHUB_API_URL });
  console.log(await automate({ api, run: event.workflow_run, repository: GITHUB_REPOSITORY }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  });
}
