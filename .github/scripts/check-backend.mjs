import { spawnSync } from 'node:child_process';
import console from 'node:console';
import process from 'node:process';

const [approvedCommit, frontendCommit] = process.argv.slice(2);
const fullCommit = /^[0-9a-f]{40}$/i;

if (!fullCommit.test(approvedCommit ?? '') || !fullCommit.test(frontendCommit ?? '')) {
  console.error('::error::The approved backend and frontend commits must be full Git commit SHAs.');
  process.exit(1);
}

function git(...args) {
  const result = spawnSync('git', args, { encoding: 'utf8' });
  if (result.error || result.status === null || result.status > 1) {
    console.error(`::error::Git ${args[0]} failed: ${result.error?.message ?? result.stderr}`);
    process.exit(1);
  }
  return result.status;
}

if (git('merge-base', '--is-ancestor', approvedCommit, frontendCommit) !== 0) {
  console.error('::error::The approved backend commit is not an ancestor of this frontend commit.');
  process.exit(1);
}

if (git('diff', '--quiet', approvedCommit, frontendCommit, '--', 'amplify', 'amplify.yml', 'package.json', 'package-lock.json', '.nvmrc', '.npmrc', 'tsconfig.json') !== 0) {
  console.error('::error::Backend inputs changed since the approved commit. Deploy and approve the backend first.');
  process.exit(1);
}

console.log(`Backend inputs match the manually approved commit ${approvedCommit}.`);
