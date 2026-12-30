import { readFile } from 'node:fs/promises';
import console from 'node:console';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const bot = 'dependabot[bot]';
const securityLabel = 'security-fix';
const allowedFiles = new Set(['package.json', 'package-lock.json']);

async function hasVerifiedSecurityLabel(api, pull) {
  if (!pull.labels?.some((label) => label.name === securityLabel)) return false;
  const events = await api.list(`/issues/${pull.number}/events?per_page=100`);
  const last = events.filter((event) => ['labeled', 'unlabeled'].includes(event.event) &&
    event.label?.name === securityLabel).at(-1);
  return last?.event === 'labeled' && last.actor?.login === bot;
}

export async function automate({ api, run, repository, evidence }) {
  if (run.head_repository?.full_name !== repository) return 'Ignored unrelated run.';

  if (run.event === 'pull_request') {
    const jobs = await api.list(`/actions/runs/${run.id}/attempts/${run.run_attempt}/jobs?per_page=100`, 'jobs');
    const checks = jobs.find((job) => job.name === 'Checks' && job.conclusion === 'success');
    if (!checks) {
      return 'CI checks did not pass.';
    }
    const pulls = await api.list('/pulls?state=open&per_page=100');
    const pull = pulls.find((item) => item.user?.login === bot && item.head?.sha === run.head_sha &&
      item.head.repo?.full_name === repository && ['main', 'test'].includes(item.base?.ref) && !item.draft);
    if (!pull) return 'No matching Dependabot pull request.';
    if (!pull.labels?.some((label) => label.name === securityLabel)) {
      return 'Ordinary dependency updates require manual review.';
    }
    if (!checks.steps?.some((step) => step.name === 'Check dependency vulnerabilities' && step.conclusion === 'success')) {
      throw new Error('The vulnerability audit did not pass in this CI run.');
    }
    if (!await hasVerifiedSecurityLabel(api, pull)) {
      throw new Error('The security label was not applied by Dependabot; manual review is required.');
    }
    if (evidence?.number !== pull.number || evidence.head !== run.head_sha ||
        evidence.baseRef !== pull.base.ref || evidence.baseSha !== pull.base.sha) {
      throw new Error('The CI run did not test this pull request against its current base commit.');
    }
    const commit = await api.get(`/commits/${run.head_sha}`);
    if (commit.author?.login !== bot || !commit.commit?.verification?.verified) {
      throw new Error('The tested head is not a verified Dependabot commit.');
    }

    const files = await api.list(`/pulls/${pull.number}/files?per_page=100`);
    if (files.length === 0 || files.some((file) => file.status !== 'modified' || !allowedFiles.has(file.filename))) {
      throw new Error('Dependabot pull request changes files outside the permitted npm manifests.');
    }
    const branch = await api.get('/branches/test');
    if (!branch.protected) throw new Error('The test branch must be protected before automatic merging.');
    if (pull.base.ref === 'main') {
      const updated = await api.write(`/pulls/${pull.number}`, 'PATCH', { base: 'test' });
      if (updated.head?.sha !== run.head_sha || updated.base?.ref !== 'test') {
        throw new Error('The security pull request changed while being routed to test.');
      }
      return `Routed security pull request #${pull.number} to test; CI must run again.`;
    }
    if (run.conclusion !== 'success') return 'The test pull request workflow did not succeed.';
    await api.write(`/pulls/${pull.number}/merge`, 'PUT', {
      sha: run.head_sha,
      merge_method: 'merge',
    });
    return `Merged Dependabot security pull request #${pull.number} into test.`;
  }

  if (run.conclusion !== 'success' || !['push', 'workflow_dispatch'].includes(run.event) || run.head_branch !== 'test') {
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
  if (!await hasVerifiedSecurityLabel(api, merged)) return 'The deployed merge is not a verified security update.';

  const open = await api.list('/pulls?state=open&base=main&per_page=100');
  if (open.some((pull) => pull.head?.ref === 'test' && pull.head.repo?.full_name === repository)) {
    return 'A test-to-main pull request already exists.';
  }
  const closedPromotions = await api.list('/pulls?state=closed&base=main&sort=updated&direction=desc&per_page=100');
  if (closedPromotions.some((pull) => pull.head?.ref === 'test' && pull.head.repo?.full_name === repository &&
      pull.body?.includes(`Test deployment passed for commit ${run.head_sha}.`))) {
    return 'A promotion pull request for this tested commit was already closed.';
  }
  const comparison = await api.get('/compare/main...test');
  if (comparison.ahead_by === 0) return 'There are no test changes to promote.';
  const current = await api.get('/branches/test');
  if (current.commit.sha !== run.head_sha) throw new Error('Test changed before creating the promotion pull request.');

  const pull = await api.write('/pulls', 'POST', {
    title: 'Promote tested security update',
    head: 'test',
    base: 'main',
    body: `Test deployment passed for commit ${run.head_sha}.\n\n` +
      `Source security update: ${merged.html_url}\n\n${(merged.body || 'See the source pull request for dependency versions and advisory details.').slice(0, 30000)}\n\n` +
      'Review all included changes and check the test deployment before merging. Production backend changes require separate operator approval.',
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
  const { GITHUB_EVENT_PATH, GITHUB_REPOSITORY, GITHUB_TOKEN, APP_TOKEN, GITHUB_API_URL, PR_EVIDENCE_PATH } = process.env;
  if (!GITHUB_EVENT_PATH || !GITHUB_REPOSITORY || !GITHUB_TOKEN || !APP_TOKEN || !GITHUB_API_URL) {
    throw new Error('Missing GitHub event, repository, API URL, or credentials.');
  }
  const event = JSON.parse(await readFile(GITHUB_EVENT_PATH, 'utf8'));
  const api = createApi({ repository: GITHUB_REPOSITORY, readToken: GITHUB_TOKEN, writeToken: APP_TOKEN, baseUrl: GITHUB_API_URL });
  let evidence;
  if (event.workflow_run.event === 'pull_request') {
    if (!PR_EVIDENCE_PATH) throw new Error('Missing pull request evidence path.');
    const [number, head, baseRef, baseSha] = (await readFile(PR_EVIDENCE_PATH, 'utf8')).trimEnd().split('\n');
    evidence = { number: Number(number), head, baseRef, baseSha };
  }
  console.log(await automate({ api, run: event.workflow_run, repository: GITHUB_REPOSITORY, evidence }));
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  });
}
