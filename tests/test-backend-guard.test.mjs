import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import process from 'node:process';
import test from 'node:test';
import { fileURLToPath, URL } from 'node:url';

const guard = fileURLToPath(new URL('../.github/scripts/check-test-backend.mjs', import.meta.url));

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'backend-guard-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const commit = () => {
    git('add', '.');
    git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '-qm', 'test');
    return git('rev-parse', 'HEAD');
  };
  git('init', '-q');
  mkdirSync(join(cwd, 'amplify'));
  mkdirSync(join(cwd, 'src'));
  writeFileSync(join(cwd, 'amplify', 'backend.ts'), 'backend');
  writeFileSync(join(cwd, 'package-lock.json'), 'lock');
  writeFileSync(join(cwd, 'src', 'site.ts'), 'site');
  return { cwd, commit, approved: commit() };
}

function runGuard(cwd, approved, frontend) {
  return spawnSync(process.execPath, [guard, approved, frontend], { cwd, encoding: 'utf8' });
}

test('allows frontend changes when backend inputs match', (t) => {
  const { cwd, commit, approved } = fixture(t);
  writeFileSync(join(cwd, 'src', 'site.ts'), 'updated site');
  const result = runGuard(cwd, approved, commit());
  assert.equal(result.status, 0, result.stderr);
});

test('blocks backend and dependency changes until the new commit is approved', (t) => {
  const { cwd, commit, approved } = fixture(t);
  writeFileSync(join(cwd, 'amplify', 'backend.ts'), 'updated backend');
  const backend = commit();
  assert.equal(runGuard(cwd, approved, backend).status, 1);
  assert.equal(runGuard(cwd, backend, backend).status, 0);
  writeFileSync(join(cwd, 'package-lock.json'), 'updated lock');
  assert.equal(runGuard(cwd, backend, commit()).status, 1);
});

test('rejects invalid and non-ancestor approvals', (t) => {
  const { cwd, commit, approved } = fixture(t);
  writeFileSync(join(cwd, 'src', 'site.ts'), 'updated site');
  const latest = commit();
  assert.equal(runGuard(cwd, 'invalid', latest).status, 1);
  assert.equal(runGuard(cwd, latest, approved).status, 1);
  assert.equal(runGuard(cwd, 'a'.repeat(40), latest).status, 1);
});
