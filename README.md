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

GitHub Actions runs dependency installation, lint, tests, and a production build on pushes to `test` and `main`, and on pull requests targeting `main`. Configure `Checks` as a required status check for `main` after the workflow has run.

Use the Node.js version in `.nvmrc` locally and in Amplify. Run the same checks locally with:

```sh
npm ci
npm run lint
npm test
npm run build
```

CI does not deploy the site or gate Amplify's existing automatic builds. Environment-specific deployment and backend configuration will be handled separately.

After checks pass on a push to `test`, CI also verifies AWS authentication without deploying. Configure the repository secret `AWS_TEST_ROLE_ARN` and variable `AWS_REGION`; the role must trust this repository's `test` branch through GitHub OIDC. This identity check does not run on pull requests or `main`.

## Security

See [CONTRIBUTING](CONTRIBUTING.md#security-issue-notifications) for more information.

## License

This library is licensed under the MIT-0 License. See the LICENSE file.