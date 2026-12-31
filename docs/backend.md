# Backend

The Amplify backend is defined in `amplify/`. It includes authentication and data resources; the goals page subscribes to the `CurrentGoal` model. Other models in the schema are retained because removing a model can affect deployed resources and data, even when the frontend does not use it.

The frontend is a public client. Anything supplied to a browser, including an API key in generated outputs, is visible to its users. Treat authorization rules—not a hidden key—as the protection for data. Review those rules and the way data is managed before changing the backend.

The source schema permits public API reads but not public API writes. After deploying and verifying those rules, use an appropriately restricted AWS identity to manage records in the Amplify console's Data manager. Verify that your console identity still has the permissions it needs. Direct DynamoDB edits bypass AppSync mutations, so an open page may need a refresh; they also bypass API validation.

## Changing the backend

1. Make and review the change on `test`.
2. Merge to `test`. The pipeline deploys the backend and then the frontend; see [AWS setup](aws.md).
3. Check the site. In test, verify public reads work, public writes are denied, and your console identity can manage records. Use disposable test data and remove it if a test write unexpectedly succeeds.
4. Promote the reviewed change to `main`; the pipeline deploys it to production.

Changes should stay compatible with the previously deployed frontend, because the backend updates first. Removing a model can delete its data.

The data configuration sets a 30-day API-key lifetime. Monitor expiry; if nothing is deployed for that long the key can lapse. Rerun the branch's CI workflow to deploy again, then confirm the goals page loads.
