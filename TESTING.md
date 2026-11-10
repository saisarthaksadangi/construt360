# Testing

## Commands

```sh
npm ci
npm run typecheck
npm run lint
npm test
npm run test:e2e
npx prisma validate
npm run build
```

The Playwright configuration starts the Next development server on `127.0.0.1:3000` and saves HTML, screenshot, video, and trace artifacts under ignored `playwright-report/` and `test-results/` paths. Install the Chromium browser for the installed Playwright version before running e2e tests. In CI set `CI=1`; use isolated demo data and do not point tests at production.

## Current scope and known gaps

Unit tests cover authentication service behavior, geospatial attendance, permissions, project management, tenant isolation, and workforce management. The initial Playwright suite exercises the public landing/login navigation, invalid login, unauthenticated route/API denial, company-admin project navigation/logout, limited project-manager and super-admin navigation, and mobile login layout. It does not cover all 14 roles, all listed modules, real database persistence, tenant ID tampering against PostgreSQL, or the requested viewport matrix. The in-memory runtime means these tests cannot establish production persistence or multi-instance behavior.

Record actual command output in CI. A development server starting or a page returning HTTP 200 is not evidence that a business workflow works.
