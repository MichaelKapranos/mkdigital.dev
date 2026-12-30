# Dependencies

Dependabot checks npm dependencies daily. Routine version updates are grouped into a pull request targeting `test` and require review. Security updates target the default branch and are grouped separately. With the optional security-promotion workflow disabled, review and route a security PR through `test` rather than merging it straight to production.

Dependabot can update a parent to fix a vulnerable transitive dependency, but it cannot always find a compatible fix. A grouped PR can also fail because one update conflicts with the rest. Review the PR and CI results rather than forcing an installation.

The nightly workflow runs at 02:17 UTC and can also be started manually. Its audit fails on high or critical findings, even when no fix is available. The routine Dependabot check is scheduled separately at 02:37 UTC; schedules can run late. Configure GitHub notifications for failed workflows and security alerts.

## Avoiding repeated routine proposals

Closing a PR is not a permanent exclusion. To ignore a particular routine update, add an `ignore` rule under the **existing `test`-targeted** npm entry in `.github/dependabot.yml`:

```yaml
    ignore:
      - dependency-name: example-package
        versions: ["1.2.3"]
```

Newer versions may still be proposed. Keep routine ignore rules out of the default-branch security entry and review them when compatibility changes.

## Optional security promotion

The promotion workflow is opt-in and requires the dependency audit gate and test deployment verification. It checks Dependabot identity, security-label evidence, the tested base and head, allowed files and test branch protection before routing or merging a security PR into `test`. After a verified test deployment it may open a production PR; it never merges `main`.

This automation requires `ENABLE_DEPENDENCY_AUTOMATION`, `ENABLE_DEPENDENCY_AUDIT_GATE` and `ENABLE_TEST_DEPLOYMENT_VERIFICATION` to be `true`. It also needs the repository's `security-fix` label and a GitHub App configured for the repository. It is not active while its prerequisite variables are disabled.

The audit gate can block ordinary work while existing high findings remain, and the automation still needs live integration testing. Review branch protection, credentials and the workflow before enabling it. Check the full test-to-main diff: it can include changes beyond the latest security PR.
