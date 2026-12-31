# CI/CD

## Normal flow

1. Open a pull request against `test`.
2. GitHub Actions installs dependencies, runs lint and tests, and builds the site.
3. After a successful merge to `test`, the enabled jobs deploy the test backend, then build and deploy the test frontend.
4. Review the test site and open a pull request from `test` to `main`.
5. After the merge to `main`, the enabled jobs do the same for production.

The test and production jobs generate their own backend configuration and builds. Each saves a ZIP as a GitHub Actions artifact and uploads that same ZIP to Amplify. Both wait for the deployment and check the deployed index and a project route. These checks are not a full browser test.

Deployments run on pushes or manual CI runs for their respective branches, not on pull requests. There is no separate backend approval: merging is the approval, so review backend and dependency changes in the pull request. See [AWS setup](aws.md).

## Checks and safeguards

`Checks` is the main CI job. Protect `test` and `main` with pull requests and the appropriate required checks; branch protection must explicitly require reviews if approval is to be enforced.

`Verify test AWS identity` checks that the test role can be assumed on test pushes and manual runs. The test deployment depends on it. `Test deployment verified` is an optional check for production pull requests: when enabled, it checks that the exact `test` head was deployed successfully. It cannot detect later out-of-band deployments.

Each environment's deployment jobs are controlled by one repository variable. They check the branch head, app targets and that Amplify auto-build is disabled before deployment. See the workflow for the configuration names; store credentials as GitHub secrets, not in this repository.

## Audit checks

The nightly workflow runs lint, tests and a build, plus a separate audit that fails for high or critical findings. It is not a required check for ordinary pull requests. Dependabot and the optional CI audit gate are described in [Dependencies](dependencies.md).

The optional gate controlled by `ENABLE_DEPENDENCY_AUDIT_GATE` is currently intended to remain disabled for ordinary work. When enabled, it passes only if no high or critical advisory paths remain, or at least one is removed and none is added. It can therefore block an unchanged existing finding; a passing reduction does not mean the audit is clean.
