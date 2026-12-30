## AWS Amplify React+Vite Starter Template

This repository provides a starter template for creating applications using React+Vite and AWS Amplify, emphasizing easy setup for authentication, API, and database capabilities.

## Overview

This template equips you with a foundational React application integrated with AWS Amplify, streamlined for scalability and performance. It is ideal for developers looking to jumpstart their project with pre-configured AWS services like Cognito, AppSync, and DynamoDB.

## Features

- **Authentication**: Setup with Amazon Cognito for secure user authentication.
- **API**: Ready-to-use GraphQL endpoint with AWS AppSync.
- **Database**: Real-time database powered by Amazon DynamoDB.

## Deploying to AWS

For detailed instructions on deploying your application, refer to the [deployment section](https://docs.amplify.aws/react/start/quickstart/#deploy-a-fullstack-app-to-aws) of our documentation.

## Continuous integration

GitHub Actions runs dependency installation, lint, tests, and a production build on pushes to `test` and `main`, and on pull requests targeting either branch. Configure `Checks` as a required status check for `main` after the workflow has run.

The nightly workflow runs the same checks and a separate `npm audit --audit-level=high`, failing on high or critical findings. It runs at 02:17 UTC and can also be started manually. Dependabot independently checks npm dependencies at 02:37 UTC every day and proposes grouped version updates against `test`; these always require manual review and are never merged by the bot. Scheduled workflows and Dependabot configuration take effect from the default branch and may run late. Configure GitHub notifications to receive failed workflow alerts.

After these changes have been deployed, set the repository variable `ENABLE_DEPENDENCY_AUDIT_GATE` to `true` to include a high/critical npm audit in `Checks`. CI compares advisory IDs, severities and affected dependency paths against the PR target commit (or the previous commit range on a push). It passes when no high/critical advisories remain, or when at least one affected path has been removed and none has been added; otherwise it fails. A dependency-tree rearrangement can therefore require manual investigation even if the underlying advisories are unchanged. Manual CI runs compare with the commit's first parent. A reduction can pass while other findings remain; nightly still fails until all high/critical findings are resolved. npm also reports lower severities. Registry or malformed-report errors fail the check. This gate can block ordinary development while existing findings remain, and it does not detect every security issue.

GitHub creates Dependabot security-update PRs against the default branch. The optional promotion workflow routes a security PR to `test` after `Checks` and its audit pass, then waits for a new successful test-targeted CI run before merging. It requires the `security-fix` label to have been applied by Dependabot, a verified Dependabot head commit, a matching tested base and head, only modified npm manifests, and a protected `test` branch. Create the `security-fix` repository label before merging this configuration into the default branch, and enable Dependabot alerts and security updates. The second npm configuration entry applies that label to new security PRs only; existing PRs without verified label evidence require manual handling. If GitHub cannot supply the evidence, the label is not applied by Dependabot, the update conflicts, or CI fails, the workflow stops for manual investigation. Security automation requires live integration testing; the local tests mock GitHub. It may include major updates and executes dependencies during CI.

Dependabot groups available npm security updates separately from routine version updates. It can update parent dependencies to fix vulnerable transitive dependencies, but grouping does not guarantee a compatible fix or override dependency constraints. Some vulnerabilities, including bundled dependencies, may require an upstream release or manual investigation; check Dependabot alerts and failed nightly audits. A grouped update still has to pass all promotion safeguards and can be blocked if any included change fails.

After the latest commit on `test` is a verified Dependabot security merge and its test artifact deployment succeeds, the bot opens a `test`-to-`main` PR if there is no open PR or previously closed promotion for that tested commit. It includes the source security PR description and link; review the package versions, advisory and entire diff. It never merges `main`. A new test commit can contain changes from an earlier declined promotion, so review the full diff and revert unwanted test changes before promoting. The test backend guard still blocks dependency deployments until the operator completes the backend process below.

For rollout, first merge the workflow changes with the audit gate and automation disabled. Enable `ENABLE_TEST_DEPLOYMENT_VERIFICATION`, run a `test`-to-`main` PR, and require `Test deployment verified` on `main` alongside `Checks`. The verification check fails for other PR sources and verifies that the exact `test` head was deployed, but cannot detect subsequent out-of-band deployments. Then enable `ENABLE_DEPENDENCY_AUDIT_GATE`, confirm protections, and only then enable `ENABLE_DEPENDENCY_AUTOMATION`. A merge into `main` can trigger the existing production deployment. Manual review is still necessary: branch protection must explicitly require reviews to enforce approval, and this bot does not enforce them.

Protect `test` with a required PR, the required `Checks` status, up-to-date branch checks, and no bot bypass. The app must be installed only on this repository, with contents and pull requests write permissions and no protection bypass; configure `DEPENDENCY_BOT_APP_ID` as a variable and `DEPENDENCY_BOT_PRIVATE_KEY` as a secret. If test changes or a bot run is superseded, rerun CI on `test` after backend approval. The bot only creates a promotion PR for the current security merge; other changes need a manually opened PR. Verify the latest checks and deployed SHA before merging.

Dependabot normally keeps an existing grouped version-update PR up to date instead of opening the same proposal daily. Closing a PR alone is not a permanent exclusion: a later version or changed group can produce another PR. To reject a particular ordinary update, add an `ignore` rule under the **existing `test`-targeted** npm entry in `.github/dependabot.yml`, for example:

```yaml
    ignore:
      - dependency-name: example-package
        versions: ["1.2.3"]
```

Replace the example with the rejected package and version; newer versions can still be proposed. GitHub documents that the settings on a non-default `target-branch` entry apply to version updates rather than security updates. Review ignore rules carefully, and do not put this rule in the default-branch security entry. GitHub also supports `@dependabot ignore` commands, which may affect future updates and should be used with care. Security updates can be proposed independently and are not guaranteed when no compatible fix exists.

Use the Node.js version in `.nvmrc` locally and in Amplify. Run the same checks locally with:

```sh
npm ci
npm run lint
npm test
npm run build
```

After checks pass on a push to `test`, CI also verifies AWS authentication without deploying. Configure the repository secret `AWS_TEST_ROLE_ARN` and variable `AWS_REGION`; the role must trust this repository's `test` branch through GitHub OIDC. This identity check does not run on pull requests or `main`.

### Test frontend deployment

The optional deployment job builds the test frontend in GitHub using configuration read from the existing test backend. It saves a ZIP as a GitHub Actions artifact and uploads that same ZIP to a separate manual Amplify hosting app. It waits for the deployment and checks the index and a project route; it does not run browser-based end-to-end tests.

The job is disabled unless the repository variable `ENABLE_TEST_ARTIFACT_DEPLOY` is `true`. It also needs `AMPLIFY_BACKEND_APP_ID`, `AMPLIFY_TEST_HOSTING_APP_ID`, and `TEST_BACKEND_COMMIT` repository variables. The latter is the full Git SHA of the backend revision a trusted operator has confirmed was successfully deployed to the existing test backend. The test role needs the manual hosting permissions, `amplify:GetBranch` on the existing test branch, read-only `cloudformation:DescribeStacks` and `cloudformation:GetTemplateSummary` on the existing test backend's root stack, and `s3:GetObject` on its generated `model-schema.graphql` object. It does not need backend deployment permissions.

Before enabling, configure the manual hosting app's `test` branch to rewrite SPA routes to `/index.html`, verify the role permissions, and disable auto-build **only** on the existing app's `test` branch. Identify the latest successful test backend deployment and confirm its full commit SHA before setting `TEST_BACKEND_COMMIT`; if uncertain, perform the controlled deployment below. Keep the existing production branch and shared CDK roles unchanged. A new push to `test` runs the enabled job.

The job compares the approved commit against the current commit for `amplify/`, `amplify.yml`, `package.json`, `package-lock.json`, `.nvmrc`, `.npmrc`, and `tsconfig.json`. Differences block deployment until the backend is deployed and approved again. This deliberately includes all dependency changes, even frontend-only ones. Keep backend code and its local imports inside `amplify/`; if other files affect backend synthesis, extend the guard to include them. The SHA is an operator attestation, not proof of the live stack's contents or protection against out-of-band changes.

### Production frontend deployment

The production artifact job is disabled unless `ENABLE_PRODUCTION_ARTIFACT_DEPLOY` is `true`. It runs only for pushes or manual workflow runs on `main`, after checks pass. It uses `AWS_PRODUCTION_ROLE_ARN`, `PRODUCTION_BACKEND_COMMIT`, `AWS_REGION`, `AMPLIFY_BACKEND_APP_ID`, and the existing `AMPLIFY_TEST_HOSTING_APP_ID` variable, which identifies the manual hosting app for both branches. The production role must trust the `main` branch and have access to the production backend outputs and only the manual hosting app's `main` deployment resources. Production and test have separate backend approvals and builds; each deployment uploads the same ZIP saved as its GitHub artifact.

Before enabling, review the production backend deployment logs and attest its full commit SHA in `PRODUCTION_BACKEND_COMMIT`, verify the role and manual app's `main` branch, and plan the live domain cutover and rollback. The same backend-input guard and limitations described above apply. The job refuses to run while auto-build is enabled on the existing production branch. Disable it only after explicitly approving the change and waiting for any existing production build to finish; disabling auto-build stops future automatic production updates but does not remove the currently hosted site. A merge of this workflow into `main` while auto-build remains enabled can itself trigger the existing Amplify backend and frontend build. After disabling auto-build and enabling the job, run the workflow manually on `main` to validate the manual app's default URL before changing the live domain. Moving the domain is a separate operation and may cause downtime.

### Updating the test backend

Backend definitions remain in Git. For example, add a model in `amplify/data/resource.ts`, use it from the frontend, and push the changes to `test`. The frontend deployment will stop until the backend update is approved:

1. Set `ENABLE_TEST_ARTIFACT_DEPLOY` to `false` and wait for any test deployment job to finish. Review the backend changes, dependency changes and build specification before deploying: Amplify's backend deployment uses a shared administrator-capable CloudFormation execution role.
2. In the existing Amplify app, manually run a new build for `test`. Its build specification must still run `ampx pipeline-deploy` for that branch. It builds the latest branch commit, not necessarily the commit you originally intended.
3. Wait for the build to succeed. Verify the backend deployment in its logs and confirm the exact full commit SHA that was built; do not approve a failed or uncertain deployment. Ensure no other backend deployment is running.
4. Set `TEST_BACKEND_COMMIT` to that SHA, re-enable `ENABLE_TEST_ARTIFACT_DEPLOY`, and manually run the CI workflow on `test` to trigger the frontend job without changing the commit. Do not make out-of-band backend changes without repeating this process.

After a dependency PR is merged into `main`, the production frontend guard also blocks until the production backend is reviewed, deployed and attested. Disable the production artifact job, wait for in-flight deployments, and manually build the existing app's `main` branch after reviewing its backend and dependency changes. This invokes the shared administrator-capable CloudFormation execution role and also builds the old app's frontend. Verify the backend logs and exact commit, update `PRODUCTION_BACKEND_COMMIT`, then re-enable the artifact job and manually run CI on `main`. The old app's default URL is separate from the live domain hosted by the manual app. Never approve a failed or uncertain backend deployment.

The data configuration currently specifies a 30-day API-key lifetime. Monitor and maintain the key and rebuild the frontend with fresh outputs when it changes. This process does not remove the existing shared-role risk from trusted manual backend deployments.

## Security

See [CONTRIBUTING](CONTRIBUTING.md#security-issue-notifications) for more information.

## License

This library is licensed under the MIT-0 License. See the LICENSE file.