# AWS setup

The current setup uses two Amplify apps: the original app remains responsible for the backend, while a separate manual hosting app serves the frontend. The hosting app has test and production branches. GitHub Actions uses branch-scoped AWS roles through OIDC rather than storing long-lived AWS credentials in the workflow.

Keep account IDs, role ARNs, app IDs, generated configuration values and credentials out of documentation and source changes. Configure environment-specific values in GitHub variables and secrets. Grant each role only the access it needs.

## GitHub configuration

The workflow reads these names from repository settings; their values are not stored in this documentation:

| Setting | Kind | Purpose |
| --- | --- | --- |
| `AWS_REGION` | Variable | AWS region for deployments |
| `AWS_TEST_ROLE_ARN`, `AWS_PRODUCTION_ROLE_ARN` | Secrets | Branch-specific OIDC roles |
| `AMPLIFY_BACKEND_APP_ID` | Variable | Original backend app |
| `AMPLIFY_TEST_HOSTING_APP_ID` | Variable | Manual hosting app for both branches |
| `TEST_BACKEND_COMMIT`, `PRODUCTION_BACKEND_COMMIT` | Variables | Separately approved backend commit SHAs |
| `ENABLE_TEST_ARTIFACT_DEPLOY`, `ENABLE_PRODUCTION_ARTIFACT_DEPLOY` | Variables | Enable the respective frontend jobs when set to `true` |

## Frontend hosting

The test and production deployment jobs are enabled independently. Before enabling either one:

1. Confirm the manual hosting branch and SPA rewrite are configured.
2. Confirm the corresponding GitHub role can read the required backend outputs and deploy to the intended hosting branch.
3. Confirm the approved backend commit is set to the full SHA of a successfully deployed backend revision.
4. Disable auto-build on the matching branch of the original app only after reviewing the change.

The workflows check that the backend and hosting apps differ and that auto-build is disabled on the relevant original-app branch. They will not deploy if the approved backend inputs differ from the current revision.

## Controlled backend deployment

The original Amplify backend deployment uses a shared administrator-capable CloudFormation execution role. Treat a backend or dependency change as a privileged operation:

1. Disable the relevant frontend deployment job and wait for any in-flight deployment to finish.
2. Review the backend, dependency and build specification changes. Manually run the original app's build for the intended branch; it builds the latest branch commit.
3. Wait for success, inspect the backend deployment logs and confirm the exact full commit SHA. Do not approve a failed or uncertain deployment.
4. Record that SHA in the corresponding backend-commit variable, re-enable the frontend job and manually run CI on that branch.
5. Verify the frontend deployment. Repeat the process separately for production when promoting the change.

The commit check covers `amplify/`, the Amplify build specification, dependency manifests and lockfile, Node configuration and the root TypeScript configuration. Keep backend code and its local imports inside `amplify/`; extend the guard if other files become backend inputs. The check cannot detect out-of-band backend changes.

Domain cutovers and rollbacks are separate operations. Verify the manual hosting URL and plan the cutover before changing DNS; keep the existing production service available until the replacement is verified.
