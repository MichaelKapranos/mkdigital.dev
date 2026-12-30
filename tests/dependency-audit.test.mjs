import assert from 'node:assert/strict';
import test from 'node:test';
import { compareAudits, seriousAdvisories } from '../.github/scripts/check-dependency-audit.mjs';

function report(advisories) {
  return {
    auditReportVersion: 2,
    metadata: {
      vulnerabilities: {
        high: advisories.filter((entry) => entry.severity === 'high').length,
        critical: advisories.filter((entry) => entry.severity === 'critical').length,
      },
    },
    vulnerabilities: Object.fromEntries(advisories.map((entry) => [entry.source, {
      via: [entry],
      nodes: entry.nodes ?? [`node_modules/package-${entry.source}`],
    }])),
  };
}

const high = { source: 100, severity: 'high', title: 'High advisory' };
const critical = { source: 200, severity: 'critical', title: 'Critical advisory' };
const moderate = { source: 300, severity: 'moderate', title: 'Moderate advisory' };

test('allows a clean audit or a reduction without new serious advisories', () => {
  assert.equal(compareAudits(report([high]), report([])).allowed, true);
  assert.equal(compareAudits(report([high, critical]), report([critical, moderate])).allowed, true);
});

test('blocks unchanged findings, newly introduced findings, and increased severity', () => {
  assert.equal(compareAudits(report([high]), report([high])).allowed, false);
  assert.equal(compareAudits(report([high]), report([critical])).allowed, false);
  assert.equal(compareAudits(report([high]), report([{ ...high, severity: 'critical' }])).allowed, false);
  assert.equal(compareAudits(report([high]), report([{
    ...high, nodes: ['node_modules/package-100', 'node_modules/other/node_modules/package-100'],
  }])).allowed, false);
});

test('fails closed on incomplete or erroneous audit reports', () => {
  assert.throws(() => seriousAdvisories({ error: { code: 'EAUDIT' } }), /valid version 2/);
  assert.throws(() => seriousAdvisories({
    auditReportVersion: 2,
    vulnerabilities: { example: { via: ['missing'] } },
    metadata: { vulnerabilities: { high: 1, critical: 0 } },
  }), /incomplete/);
});
