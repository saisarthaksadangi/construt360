# Deployment status and Vercel guide

## Status

The repository is **not production deployable yet**. The current runtime facade at `src/server/db/client.ts` delegates to `DataStore` in `src/server/db/store.ts`, an in-process object. It does not use the Prisma schema or migrations. On Vercel, separate serverless instances do not share that state and a cold start resets it. Authentication sessions, rate-limit counters, and business records therefore are not durable or consistent. Do not connect real users or business data to this build.

This document is an operational guide for the work required after a persistent repository implementation replaces the in-memory runtime. It does not imply a deployment has been completed.

## Environments

- **Development:** local PostgreSQL with PostGIS, private development bucket, generated local session secret, and explicitly authorized demo data only.
- **Preview:** isolated database and bucket, unique secrets, restricted test accounts, and no production data. Never point preview branches at production.
- **Production:** managed PostgreSQL with PostGIS and serverless connection pooling, private object storage, production-only secrets, verified domain, monitoring, backups, and a tested rollback plan.

## Vercel steps (after blockers are closed)

1. Create separate Vercel projects or protected environments for Preview and Production.
2. Configure the Node runtime to a supported release satisfying `package.json` (`>=20.9.0`).
3. Add the variables in `.env.example` to each Vercel environment using that environment's own credentials. Do not put secrets in source control or Preview logs.
4. Provision managed PostgreSQL with PostGIS and connection pooling. Configure the application runtime to use the provider's pooled URL and migration tooling to use its direct URL, if the provider requires that distinction.
5. Provision a private S3-compatible bucket with encryption, lifecycle/retention policy, and narrowly scoped credentials. Configure CORS only for the deployed app origins if browser uploads require it.
6. Run reviewed, forward-only migrations as a release step against the intended environment. Take and verify a backup first. Never run `prisma migrate reset` or the demo seed in Preview/Production.
7. Deploy a Preview build and complete the smoke, permission, upload, and persistence checks below. Promote only after the same commit passes against production-like services.
8. Configure the production domain in Vercel and DNS. Add the canonical `APP_BASE_URL` and verify HTTPS, cookies, password reset links, and allowed origins.
9. Monitor errors, database connections, storage failures, and authentication throttling. Confirm the rollback deployment and database compatibility plan before launch.

## Rollback

Use Vercel's prior known-good deployment for application rollback. Database migrations must be backward-compatible with that version; prefer additive expand/contract migrations. Restore a database backup only under an incident procedure with an explicit recovery point and data-loss decision. A Vercel code rollback does not reverse schema changes or restore object storage.

## Custom domain

Add the domain in Vercel Project Settings, apply the exact DNS records Vercel provides, wait for domain verification and certificate issuance, then verify apex and `www` behavior. Configure one canonical host and redirect the alternate. Update `APP_BASE_URL`, email callback links, and any storage CORS rules after DNS is live.
