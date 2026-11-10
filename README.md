# CONSTRUCT360

Construction project, workforce, site operations, inventory, procurement, finance, equipment, document, and analytics workspaces.

## Local setup

1. Use Node.js 20.9 or newer and run `npm ci`.
2. Copy `.env.example` to `.env.local`; set `SESSION_SECRET` and `DEMO_DEFAULT_PASSWORD` to unique local values.
3. Run `npm run dev` and open `http://localhost:3000`.
4. For the public demo role picker, set `DEMO_MODE=true` and `DEMO_PUBLIC_LOGIN=true` only in an isolated demo environment. All quick sign-ins use the normal authentication endpoint.

## Checks

```sh
npm run typecheck
npm run lint
npm test
npm run test:e2e
npm run build
```

## Deployment status

The repository includes operational notes in [DEPLOYMENT.md](./DEPLOYMENT.md), [DATABASE_SETUP.md](./DATABASE_SETUP.md), and [PRODUCTION_CHECKLIST.md](./PRODUCTION_CHECKLIST.md). The current application runtime still uses process-local in-memory records; connect a durable tenant-scoped PostgreSQL repository before deploying with real company data. Do not run the destructive SQL demo reset against a shared or production database.
