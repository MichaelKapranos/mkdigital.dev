# Backend

The Amplify backend is defined in `amplify/`. It includes authentication and data resources; the goals page subscribes to the `CurrentGoal` model. Other models in the schema are retained because removing a model can affect deployed resources and data, even when the frontend does not use it.

The frontend is a public client. Anything supplied to a browser, including an API key in generated outputs, is visible to its users. Treat authorization rules—not a hidden key—as the protection for data. Review those rules and the way data is managed before changing the backend.

The source schema permits public API reads but not public API writes. After deploying and verifying those rules, use an appropriately restricted AWS identity to manage records in the Amplify console's Data manager. Verify that your console identity still has the permissions it needs. Direct DynamoDB edits bypass AppSync mutations, so an open page may need a refresh; they also bypass API validation.

## Changing the backend

1. Make and review the change on `test`.
2. Follow the controlled deployment and approval steps in [AWS setup](aws.md).
3. Generate fresh outputs for the target environment and check the site. In test, verify public reads work, public writes are denied, and your console identity can manage records. Use disposable test data and remove it if a test write unexpectedly succeeds.
4. Promote the reviewed change to `main` and repeat the backend approval process for production.

The pipeline checks the approved backend commit against backend inputs, including dependency manifests and lockfiles. Even a frontend-only dependency change can therefore require backend review and approval. The approved SHA is an operator attestation, not proof of the live stack's contents.

The data configuration sets a 30-day API-key lifetime. Monitor expiry and regenerate the frontend configuration when the key changes.
