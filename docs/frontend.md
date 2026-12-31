# Frontend

The site uses React, TypeScript, Vite and CSS. React Router handles navigation; the goals section reads data from the Amplify backend.

## Run locally

Use the Node.js version in `.nvmrc`, then run:

```sh
npm ci
npm run dev
```

Vite prints the local address. The app reads `amplify_outputs.json` when it starts; the goals page needs valid configuration for a reachable backend. Client-side configuration is visible to visitors and must not contain secrets.

Before opening a pull request, run:

```sh
npm run lint
npm test
npm run build
```

## Where things live

- `src/tsx/` contains the main pages and routing.
- `src/individualProjectPages/tsx/` contains the project detail pages.
- `src/global/tsx/` contains shared components.
- `src/main.css` contains the site styles.
- `src/main.tsx` configures Amplify and starts React.

The hosting app needs an SPA rewrite to `index.html` so that opening a project URL directly works.
