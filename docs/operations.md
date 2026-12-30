# Operations

## Before a release

- Confirm CI passed for the intended commit and review the test site.
- Check the test-to-main diff, including dependency updates.
- Review current Dependabot alerts and the latest nightly audit. A passing normal CI run does not mean the audit is clean.
- For backend or dependency changes, complete the separate backend review and approval described in [AWS setup](aws.md).

## When a check fails

- **Install fails:** inspect the npm error and peer dependency requirements. A grouped Dependabot PR may contain incompatible upgrades.
- **Nightly audit fails:** inspect the advisory and affected dependency path. Some fixes require an upstream release; a finding is not automatically proof that the live site is exploitable.
- **Deployment says backend inputs changed:** review and deploy the backend, confirm the built commit, then update the relevant approval variable. Do not bypass the guard.
- **A route returns the wrong page:** check the hosting app's SPA rewrite and the deployment job's route check.
- **Goals are unavailable:** check backend configuration, data access, API-key expiry and the browser console without sharing configuration values publicly.

The site and pipeline do not replace AWS monitoring, access reviews or a backup and recovery plan. Store sensitive operational details privately.
