# Production readiness checklist

Status reflects source inspection and checks run in this workspace; it is not a deployment approval.

## Critical — blocks production

- [ ] Replace the process-local `DataStore` runtime with durable PostgreSQL repositories; add transactions and persistent sessions.
- [ ] Replace in-process rate-limit state with a Vercel/serverless-compatible shared limiter or gateway policy for login, password reset, and other sensitive endpoints.
- [ ] Remove destructive broad `TRUNCATE ... CASCADE` behavior from any seed path reachable in a shared environment; add explicit development-only guard and idempotent seed data.
- [ ] Run the production build and browser suite successfully in a stable CI environment.
- [ ] Resolve and review dependency vulnerabilities using the lockfile and a reachable audit service.
- [ ] Verify tenant isolation and role permissions against persistent data, including direct API and identifier-tampering attempts.

## High — must close before launch

- [ ] Validate every migration against a disposable PostGIS database; verify schema/migration parity and upgrade/rollback compatibility.
- [ ] Complete end-to-end journeys for all 14 requested roles and main module actions. Existing browser tests cover only a small subset and the seeded role suite is not a complete role matrix.
- [ ] Validate private uploads, MIME and size limits, access control, version history, and download audit in deployment storage.
- [ ] Configure production secrets, session rotation/expiration, email delivery and recovery links, logging/alerting, backups, and restore rehearsal.
- [ ] Add shared production security controls including distributed throttling and review of API error paths and audit coverage.

## Medium

- [ ] Review the remaining lint warnings (currently unused imports/variables and explicit `any` warnings).
- [ ] Audit all modules for actual CRUD persistence, pagination, empty/loading/error states, and mobile behavior.
- [ ] Measure representative 350-worker attendance traffic and dashboard query patterns before claiming capacity.
- [ ] Confirm retention, privacy, and access policy for GPS attendance evidence and personnel documents.

## Completed in this workspace

- [x] Fresh TypeScript check: zero diagnostics.
- [x] Unit test suite: 6 files pass.
- [x] Prisma schema validation succeeds with a placeholder connection URL.
- [x] ESLint 9 flat configuration runs; generated Playwright reports/results are excluded.
- [x] Baseline response security headers configured in Next.js.
- [x] Playwright configuration and initial browser scenarios added.

## Manual release gate

Do not deploy production until all Critical items are checked, all High items that apply to the selected deployment scope are verified, and a named operator has confirmed backups, secrets, and rollback readiness.
