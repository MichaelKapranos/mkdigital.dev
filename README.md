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

The nightly workflow runs the same checks and a separate `npm audit --audit-level=info`, which fails for any reported vulnerability severity. It runs at 02:17 UTC and can also be started manually. Dependabot independently checks npm dependencies at 02:37 UTC every day and proposes grouped version updates against `test`; security updates use GitHub's default-branch behavior. Scheduled workflows and Dependabot configuration take effect from the default branch and may run late. Configure GitHub notifications to receive failed workflow alerts.

The optional dependency promotion workflow uses a repository-scoped GitHub App to merge Dependabot npm PRs into `test` after CI passes. It accepts only `package.json` and `package-lock.json` changes and refuses to merge into an unprotected `test`. Protect `test` with a required PR, the required `Checks` status, up-to-date branch checks, and no bot bypass before enabling it. This automation can merge major updates and executes their dependencies during CI; review the associated supply-chain risk. The test backend guard still blocks deployment after dependency changes until the operator completes the backend process below.

After the latest commit on `test` is a Dependabot merge and its test artifact deployment succeeds, the bot opens a `test`-to-`main` PR if one is not already open. It never merges `main`. Enable `ENABLE_TEST_DEPLOYMENT_VERIFICATION` after this workflow is merged into `main`, run a `test`-to-`main` PR, and require `Test deployment verified` on `main` alongside `Checks` before enabling `ENABLE_DEPENDENCY_AUTOMATION`. That check verifies the PR's exact head has a successful test artifact deployment; it cannot detect out-of-band deployments or guarantee the current live test site. Other PRs skip this check. Manual review is still necessary: branch protection must explicitly require reviews to enforce approval, and this bot does not enforce them.

The app must be installed only on this repository, with contents and pull requests write permissions and no protection bypass; configure `DEPENDENCY_BOT_APP_ID` as a variable and `DEPENDENCY_BOT_PRIVATE_KEY` as a secret. Do not enable the bot before the protections and verification check are in place. If test changes or an earlier bot run is superseded, re-run the CI workflow on `test` after backend approval. The bot only creates a promotion PR for a current Dependabot merge; other changes require a manually opened PR. The `test` branch can change after a PR opens, so verify its latest checks and deployed SHA before merging.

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