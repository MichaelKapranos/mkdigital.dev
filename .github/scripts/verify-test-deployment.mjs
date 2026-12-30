import { readFile } from 'node:fs/promises';
import console from 'node:console';
import { fileURLToPath } from 'node:url';
import process from 'node:process';
import { createApi } from './dependency-promotion.mjs';

export function validatePromotionSource(event, repository) {
  if (event.pull_request?.base?.ref !== 'main' || event.pull_request?.head?.ref !== 'test' ||
      event.pull_request?.head?.repo?.full_name !== repository) {
    throw new Error('Production pull requests must come from this repository\'s test branch.');
  }
}

export async function verifyTestDeployment(api, sha) {
  const runs = await api.list('/actions/workflows/ci.yml/runs?branch=test&status=completed&per_page=100', 'workflow_runs');
  const run = runs.find((item) => item.head_sha === sha && ['push', 'workflow_dispatch'].includes(item.event));
  if (!run || run.conclusion !== 'success') throw new Error('No successful latest test CI run for the pull request head.');
  const jobs = await api.list(`/actions/runs/${run.id}/attempts/${run.run_attempt}/jobs?per_page=100`, 'jobs');
  if (!jobs.some((job) => job.name === 'Deploy test artifact' && job.conclusion === 'success')) {
    throw new Error('The pull request head has not passed test artifact deployment.');
  }
  return run.html_url;
}

async function main() {
  const { GITHUB_EVENT_PATH, GITHUB_REPOSITORY, GITHUB_TOKEN, GITHUB_API_URL } = process.env;
  if (!GITHUB_EVENT_PATH || !GITHUB_REPOSITORY || !GITHUB_TOKEN || !GITHUB_API_URL) {
    throw new Error('Missing GitHub event, repository, API URL, or credentials.');
  }
  const event = JSON.parse(await readFile(GITHUB_EVENT_PATH, 'utf8'));
  validatePromotionSource(event, GITHUB_REPOSITORY);
  const sha = event.pull_request?.head?.sha;
  if (!/^[a-f0-9]{40}$/i.test(sha ?? '')) throw new Error('Invalid pull request head SHA.');
  const api = createApi({ repository: GITHUB_REPOSITORY, readToken: GITHUB_TOKEN, baseUrl: GITHUB_API_URL });
  console.log(`Test deployment verified: ${await verifyTestDeployment(api, sha)}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  });
}
