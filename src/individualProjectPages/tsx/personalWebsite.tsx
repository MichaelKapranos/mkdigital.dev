const PersonalWebsite: React.FC = () => {
  return (
    <div className="personalWebsite-container">
      <h1 className="personalWebsite-title">Personal Portfolio Website</h1>
      <div className="personalWebsite-content">
        <h2>Overview</h2>
        <p>
          I built this portfolio to showcase my projects while putting my DevOps skills into practice. It brings together frontend development, AWS infrastructure and an automated delivery pipeline.
        </p>

        <h2>Frontend & Backend</h2>
        <p>
          The frontend uses React, TypeScript and Vite, with component-based pages and responsive CSS. An AWS Amplify backend provides the data used on the goals page.
        </p>

        <h2>CI/CD & Environments</h2>
        <p>
          GitHub Actions installs dependencies, runs linting and tests, and builds the site. Changes move through a test branch and pull requests before production. Separate test and production deployments build a frontend artifact and publish it to AWS Amplify.
        </p>
        <p>
          Each deployment uses its environment's backend configuration and checks the published site. Backend changes are reviewed and deployed separately before the corresponding frontend is released.
        </p>

        <h2>Security & Maintenance</h2>
        <p>
          The pipeline uses AWS OIDC to assume deployment roles without storing long-lived AWS credentials. Nightly checks audit dependencies, and Dependabot proposes updates for review.
        </p>

        <h2>Outcome</h2>
        <p>
          The result is a portfolio I can develop and maintain through a staged workflow, with automated checks and a clear separation between testing, production and backend changes.
        </p>
      </div>
    </div>
  );
};

export default PersonalWebsite;
