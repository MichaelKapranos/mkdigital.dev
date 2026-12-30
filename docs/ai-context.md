# Application context for AI-assisted review

This is a source-code map and review starting point, not evidence of the current
GitHub or AWS configuration. Read the referenced files at the revision under
review and distinguish configured behavior from settings, deployed resources
and data that have actually been verified. Do not copy credentials, account
identifiers, endpoints, generated outputs or other sensitive values into reports.

## Application

- Portfolio SPA: React, TypeScript, Vite and CSS. Entry point:
  `src/main.tsx`; routes and layout: `src/tsx/App.tsx`; styling: `src/main.css`.
- Main pages are in `src/tsx/`; project details are in
  `src/individualProjectPages/tsx/`; shared UI is in `src/global/tsx/`.
- The accomplishments page subscribes to `CurrentGoal` using Amplify Data.
  `amplify_outputs.json` configures the browser client; its contents are public
  client configuration, not a place for secrets.
- `amplify/backend.ts` combines the authentication and data resources.
  `amplify/auth/resource.ts` defines email login.
  `amplify/data/resource.ts` defines `Todo`, `JobSalary` and `CurrentGoal`.
  The source authorizes public API-key reads, not writes. All three models are
  publicly readable; do not put private data in them. Existing live backends
  may have different rules until separately deployed and verified.
- The Amplify console Data manager is the intended record-management interface,
  using an appropriately authorized AWS identity. Verify it works after backend
  changes; direct DynamoDB edits bypass AppSync mutations and validation.

## Source-to-production flow

The intended branches are `test` and `main`. Review branch protection and
required checks in GitHub rather than assuming they are configured.

1. A pull request to either branch runs `.github/workflows/ci.yml`: checkout,
   `npm ci`, lint, tests and build. An audit comparison is optional. Pull
   requests do not deploy.
2. Pushes or manual CI runs on `test` can deploy a test artifact if
   `ENABLE_TEST_ARTIFACT_DEPLOY` is `true`. The test AWS identity job runs on
   those events independently of that deployment flag.
3. A pull request from `test` to `main` can optionally verify that the exact
   head SHA has a successful test artifact deployment. After merge, a push or
   manual CI run on `main` can deploy production if
   `ENABLE_PRODUCTION_ARTIFACT_DEPLOY` is `true`.
4. Each environment separately generates outputs from its deployed backend,
   tests and builds the frontend, saves a ZIP as a workflow artifact, uploads
   that same ZIP to manual Amplify hosting, waits for completion and checks
   the index and a project route. This is not a full browser test.

The original Amplify app deploys backends via `amplify.yml`; a distinct,
repository-unconnected Amplify WEB app hosts the frontend on `test` and `main`
branches. The workflow checks app separation, branch auto-build settings and
branch head SHA. GitHub Actions assumes branch-specific AWS roles via OIDC.
The deployment jobs build separately; they do not promote one identical build
from test to production because backend configuration differs.

Backend deployments are privileged manual operations: the original app uses a
shared administrator-capable CloudFormation execution role. Follow
[AWS setup](aws.md) before deploying or approving backend changes. The operator
attests the deployed revision separately with `TEST_BACKEND_COMMIT` or
`PRODUCTION_BACKEND_COMMIT`. `.github/scripts/check-backend.mjs` requires the
approved commit to be an ancestor of the frontend commit and checks for changes
in `amplify/`, `amplify.yml`, `package.json`, `package-lock.json`, `.nvmrc`,
`.npmrc` and `tsconfig.json`. Dependency-only changes can therefore block
frontend deployment. Approval is an attestation, not proof of live state; the
guard cannot detect out-of-band changes or inputs outside its list.

## Maintenance and automation

- `.github/workflows/nightly.yml` runs checks and a separate high/critical
  `npm audit` at 02:17 UTC or manually. Nightly failure reports findings; it
  is separate from ordinary pull-request checks.
- `.github/dependabot.yml` schedules grouped npm version updates against
  `test` at 02:37 UTC and configures grouped security updates against the
  default branch. Dependabot and the nightly workflow are separate processes.
  Updates can fail compatibility checks or lack available upstream fixes.
- `ENABLE_DEPENDENCY_AUDIT_GATE=true` enables
  `.github/scripts/check-dependency-audit.mjs` in CI. It permits a clean
  high/critical audit, or a reduction in advisory paths with none introduced;
  unchanged existing findings can block CI. It is intended to remain disabled
  for ordinary work unless the operator chooses otherwise.
- `ENABLE_TEST_DEPLOYMENT_VERIFICATION=true` enables the optional
  `.github/scripts/verify-test-deployment.mjs` check for pull requests to
  `main`; the PR must originate from this repository's `test` branch and its
  exact head must have a successful test deployment.
- `.github/workflows/dependency-promotion.yml` and
  `.github/scripts/dependency-promotion.mjs` implement optional security
  routing. They require `ENABLE_DEPENDENCY_AUTOMATION`,
  `ENABLE_DEPENDENCY_AUDIT_GATE` and `ENABLE_TEST_DEPLOYMENT_VERIFICATION` all
  set to `true`, plus a configured GitHub App and security label. They validate
  Dependabot evidence, changes and test protection before routing or merging
  eligible security PRs into `test`; after a verified deployment they may open,
  but do not merge, a test-to-main PR. With the gate disabled, this promotion
  workflow does not run; route security PRs through test manually. Labels alone
  do not trigger CI; if a security label arrives after CI completes, rerun the
  PR's CI workflow after the label is present.
- Workflow definitions and scripts can differ between branches; scheduled and
  trusted-default-branch behavior must be checked at the relevant revision.
  Consult [Dependencies](dependencies.md) and [CI/CD](ci-cd.md).

## Review checklist

When asked to review the setup from Git to AWS:

1. Inspect the relevant branch, diff, workflow definitions, deployment guard,
   schema, lockfile and tests. Identify uncommitted changes separately from
   committed and deployed state.
2. Check GitHub branch protection, required checks, enabled variables, secrets
   configuration, workflow runs, default branch and Dependabot alerts when
   authorized. Do not expose secret values. A successful CI run is not proof
   that a disabled audit or deployment job ran.
3. Check AWS role trust and least privilege, app/branch targets, auto-build,
   SPA rewrite, backend deployment logs and actual deployed revision when
   authorized. Confirm both environment attestations separately; do not
   bypass the guard or treat repository configuration as live proof.
4. Check live public reads and denied public writes using disposable test
   records, and authorized console management after a controlled backend
   deployment. Do not test writes against production without authorization.
   Consider API-key expiry, backups, monitoring and out-of-band changes.
5. Report evidence, uncertainty, findings and operational impact. Do not
   assume every audit finding is exploitable in production or has a compatible
   fix, and do not claim a finding is fixed without verifying the affected
   dependency and deployment.

Local validation uses the Node version in `.nvmrc`, `npm ci`, `npm run lint`,
`npm test` and `npm run build`. Tests include backend authorization, deployment
guard and dependency-promotion behavior; these do not replace AWS integration
tests. See [Frontend](frontend.md), [Backend](backend.md) and
[Operations](operations.md).
