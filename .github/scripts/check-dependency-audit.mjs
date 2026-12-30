import { execFileSync, spawnSync } from 'node:child_process';
import console from 'node:console';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import process from 'node:process';

const severities = new Set(['high', 'critical']);

export function seriousAdvisories(report) {
  if (report?.auditReportVersion !== 2 || !report.vulnerabilities || report.error) {
    throw new Error('npm audit did not return a valid version 2 report.');
  }
  const advisories = new Map();
  for (const vulnerability of Object.values(report.vulnerabilities)) {
    if (!Array.isArray(vulnerability.via)) throw new Error('Invalid npm audit vulnerability.');
    for (const advisory of vulnerability.via) {
      if (typeof advisory === 'string') continue;
      if (!advisory || !Number.isInteger(advisory.source) || typeof advisory.severity !== 'string') {
        throw new Error('Invalid npm audit advisory.');
      }
      if (severities.has(advisory.severity)) {
        if (!Array.isArray(vulnerability.nodes) || vulnerability.nodes.length === 0 ||
            vulnerability.nodes.some((node) => typeof node !== 'string' || !node)) {
          throw new Error('npm audit returned an advisory without affected dependency paths.');
        }
        for (const node of vulnerability.nodes) {
          advisories.set(`${advisory.source}:${advisory.severity}:${node}`, advisory.title);
        }
      }
    }
  }
  const reported = report.metadata?.vulnerabilities;
  if (!reported || !Number.isInteger(reported.high) || !Number.isInteger(reported.critical) ||
      ((reported.high > 0 || reported.critical > 0) && advisories.size === 0)) {
    throw new Error('npm audit returned incomplete high-severity advisory information.');
  }
  return advisories;
}

export function compareAudits(baseline, candidate) {
  const before = seriousAdvisories(baseline);
  const after = seriousAdvisories(candidate);
  const introduced = [...after.keys()].filter((id) => !before.has(id));
  const resolved = [...before.keys()].filter((id) => !after.has(id));
  return {
    allowed: after.size === 0 || (introduced.length === 0 && resolved.length > 0),
    before: before.size,
    after: after.size,
    introduced,
    resolved,
  };
}

function audit(directory) {
  const args = ['audit', '--json', '--audit-level=high', '--package-lock-only', '--ignore-scripts'];
  const windows = process.platform === 'win32';
  const result = spawnSync(windows ? `npm ${args.join(' ')}` : 'npm', windows ? [] : args, {
    cwd: directory,
    encoding: 'utf8',
    maxBuffer: 20 * 1024 * 1024,
    shell: windows,
  });
  if (result.error) throw result.error;
  if (result.status !== 0 && result.status !== 1) {
    throw new Error(`npm audit failed with exit code ${result.status}: ${result.stderr}`);
  }
  let report;
  try {
    report = JSON.parse(result.stdout);
  } catch {
    throw new Error(`npm audit returned invalid JSON: ${result.stderr}`);
  }
  seriousAdvisories(report);
  return report;
}

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
}

async function main() {
  const { GITHUB_EVENT_NAME, GITHUB_EVENT_PATH } = process.env;
  if (!GITHUB_EVENT_NAME || !GITHUB_EVENT_PATH) throw new Error('Missing GitHub event context.');
  const event = JSON.parse(await readFile(GITHUB_EVENT_PATH, 'utf8'));
  const base = GITHUB_EVENT_NAME === 'pull_request' ? event.pull_request?.base?.sha :
    GITHUB_EVENT_NAME === 'push' && /^[a-f0-9]{40}$/i.test(event.before ?? '') && !/^0+$/.test(event.before)
      ? event.before : git('rev-parse', 'HEAD^1').trim();
  if (!/^[a-f0-9]{40}$/i.test(base ?? '')) throw new Error('Missing or invalid audit baseline commit.');

  const directory = await mkdtemp(join(tmpdir(), 'dependency-audit-'));
  try {
    for (const file of ['package.json', 'package-lock.json']) {
      await writeFile(join(directory, file), git('show', `${base}:${file}`));
    }
    if (git('ls-tree', '--name-only', base, '--', '.npmrc').trim() === '.npmrc') {
      await writeFile(join(directory, '.npmrc'), git('show', `${base}:.npmrc`));
    }
    const baseline = audit(directory);
    const candidate = audit(process.cwd());
    const result = compareAudits(baseline, candidate);
    console.log(`Candidate audit counts: ${JSON.stringify(candidate.metadata.vulnerabilities)}`);
    console.log(`High/critical advisory paths: baseline ${result.before}, candidate ${result.after}.`);
    console.log(`Resolved: ${result.resolved.join(', ') || 'none'}.`);
    console.log(`Introduced: ${result.introduced.join(', ') || 'none'}.`);
    if (!result.allowed) {
      throw new Error('High/critical advisories remain without an improvement, or new advisories were introduced.');
    }
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch((error) => {
    console.error(`::error::${error.message}`);
    process.exitCode = 1;
  });
}
