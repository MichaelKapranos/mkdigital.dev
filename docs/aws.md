# AWS setup

The setup uses two Amplify apps: the original app owns the backend stacks, while a separate manual hosting app serves the frontend. The hosting app has test and production branches. GitHub Actions deploys both backend and frontend; neither app needs to run a build. It uses branch-scoped AWS roles through OIDC rather than storing long-lived AWS credentials.

This follows Amplify's [custom pipelines guide](https://docs.amplify.aws/react/deploy-and-host/amplify-hosting/custom-pipelines/), except that the frontend is uploaded as a prebuilt ZIP instead of being built through an Amplify webhook.

Keep account IDs, role ARNs, app IDs, generated configuration values and credentials out of documentation and source changes. Configure environment-specific values in GitHub variables and secrets. Grant each role only the access it needs.

## GitHub configuration

The workflow reads these names from repository settings; their values are not stored in this documentation:

| Setting | Kind | Purpose |
| --- | --- | --- |
| `AWS_REGION` | Variable | AWS region for deployments |
| `AWS_TEST_BACKEND_ROLE_ARN`, `AWS_PRODUCTION_BACKEND_ROLE_ARN` | Secrets | Branch-specific OIDC roles for backend deployment |
| `AWS_TEST_ROLE_ARN`, `AWS_PRODUCTION_ROLE_ARN` | Secrets | Branch-specific OIDC roles for frontend deployment |
| `AMPLIFY_BACKEND_APP_ID` | Variable | Original backend app |
| `AMPLIFY_TEST_HOSTING_APP_ID` | Variable | Manual hosting app for both branches |
| `ENABLE_TEST_ARTIFACT_DEPLOY`, `ENABLE_PRODUCTION_ARTIFACT_DEPLOY` | Variables | Enable both backend and frontend jobs for that environment when set to `true` |

## Backend deployment roles

Create one backend role per environment. For each:

1. Copy the trust policy from the matching frontend role, so test trusts only the `test` branch and production only `main`. Do not use a wildcard subject.
2. Attach the AWS managed policy [`AmplifyBackendDeployFullAccess`](https://docs.aws.amazon.com/aws-managed-policy/latest/reference/AmplifyBackendDeployFullAccess.html).
3. Add an inline policy so the job can check auto-build. Replace the placeholders privately, and use `main` for production:

   ```json
   {
     "Version": "2012-10-17",
     "Statement": [{
       "Effect": "Allow",
       "Action": "amplify:GetBranch",
       "Resource": "arn:aws:amplify:REGION:ACCOUNT_ID:apps/BACKEND_APP_ID/branches/test"
     }]
   }
   ```

4. Save the role ARN as the matching GitHub secret.

**These roles are privileged.** The managed policy lets them assume the CDK bootstrap roles, and deployment then runs through an administrator-capable CloudFormation execution role. Anything merged to `test` or `main`, including dependency code, runs with that reach. If both environments share an AWS account and CDK bootstrap, the test role is not isolated from production.

## Enabling an environment

Do this for test first, then production:

1. Create the backend role and secret.
2. Confirm the manual hosting branch and SPA rewrite are configured, and the frontend role can read backend outputs and deploy to that branch.
3. Disable auto-build on the matching branch of the original app. Its own hosted frontend then stops updating, so move any domain still pointing at it first.
4. Set the environment's enable variable to `true`, then merge, or use **Actions → CI → Run workflow** on the branch.

Do steps 1 to 4 for production before merging these pipeline changes into `main`. `amplify.yml` no longer deploys the backend, so with production disabled, a merge would not deploy backend changes anywhere.

## Release flow

A push to `test` or `main` runs the checks, then `ampx pipeline-deploy` against the original app, then generates outputs, builds and publishes the frontend. A failed backend job stops the frontend job. Runs for the same branch are queued, so releases do not overlap.

Backend logs are in GitHub Actions rather than the Amplify console. After authorization changes, verify public reads, denied public writes using disposable test data, and console management as described in [Backend](backend.md).

## Rollback

- A failed CloudFormation update normally rolls back by itself, and the frontend is not published.
- If the frontend fails after the backend succeeds, the previous site runs against the new backend. Keep backend changes backward compatible.
- To undo a release, revert the commit and let the pipeline deploy it. This does not restore deleted data; arrange backups before changing data models.
- A saved frontend ZIP (kept for 7 days) can be republished if it is still compatible with the deployed backend.

Domain cutovers are separate operations. Verify the manual hosting URL and plan the cutover before changing DNS; keep the existing production service available until the replacement is verified.
