# Database setup and current data path

## Confirmed infrastructure

- Neon PostgreSQL is the only application database. Supabase is used only for private object storage; Vercel hosts Next.js and Mapbox is an optional client-side map provider.
- The root `.env.local` currently points `DATABASE_URL` at a Neon pooled endpoint. Read-only checks confirmed PostgreSQL 18.6, PostGIS 3.6.4, `uuid-ossp`, and `pgcrypto`.
- The existing two Prisma migrations were applied to this Neon database only after confirming it had no application tables. Both migrations completed, and a PostGIS geometry query succeeded. No business records were seeded.
- Prisma's current datasource uses `DATABASE_URL` for both runtime client configuration and migrations; `DATABASE_URL_POOLED` is unsupported and unused. The migration command succeeded against the configured pooled URL, so no additional direct URL is currently required by this repository configuration.
- The Supabase storage endpoint and bucket in the root `.env.local` match the expected Supabase S3 endpoint shape and private bucket name. This does not verify an object upload/download.

## Production readiness status

The application runtime has **not** been connected to Prisma. Repositories still read and write the process-local `DataStore`; authentication, company/project records, workforce, attendance, inventory, procurement, finance, payroll, equipment, documents, notifications, and audit logs are therefore not durable. A successful Neon connection and applied schema migrations are necessary foundations, but they do not make those module operations persistent.

The existing production demo is also **not seeded**. Do not run `prisma/seed.mjs` or `prisma/seed.sql` against a shared/production database: the SQL starts with a broad `TRUNCATE ... CASCADE`, and the script explicitly requires destructive demo-reset flags. A production-safe demo seed must use the current demo identities and data, target a dedicated demo tenant, and perform only idempotent insert-if-absent operations after verifying Neon connectivity and tenant conflicts.

## Current state

`prisma/schema.prisma` defines PostgreSQL/PostGIS and there are two SQL migration files under `prisma/migrations`. The schema validates with Prisma 6.19.3. However, application services currently use the process-local `DataStore`; `src/server/db/client.ts` is a wrapper around that store, not a Prisma client. The SQL schema is not currently the source of truth for runtime reads or writes. Provisioning this schema alone will **not** make application records persistent.

Do not treat the existing `prisma/seed.sql` as safe demo bootstrap: it starts by truncating a broad set of tables with `CASCADE`. It is destructive and must only be considered for a disposable, explicitly authorized development database after review. It must never run in Preview or Production.

## Database requirements for the production adapter

- Managed PostgreSQL with PostGIS and the required `uuid-ossp` and `pgcrypto` extensions.
- Pooled runtime connections and a direct migration connection where the provider requires separate URLs.
- Tenant-scoped queries enforced in repositories and, where feasible, database row-level security. A request must derive company scope from its authenticated session, never from an untrusted client parameter.
- Monetary values represented as `NUMERIC`/Prisma `Decimal`; no floating-point calculations for persisted money.
- Append-only inventory and attendance evidence, with correction records and audit history rather than overwriting source events.
- Migrations reviewed, forward-only, backed up, and tested against a production-like copy. No reset or destructive migration command on a real environment.

## Validation commands

```sh
npx prisma validate
npx prisma migrate status
```

`migrate status` needs a real `DATABASE_URL`. Do not run it with a production URL until the migration review and backup step is complete. Apply migrations only through a controlled release process after the application has a persistent Prisma-backed repository layer. Do not use `db push` as a production migration strategy.

## Safe demo data

Create an idempotent seed runner with an explicit environment guard and stable unique keys before using demo records. The current SQL seed truncates data and is not idempotent or safe to run against a shared database. Keep demo tenants, users, and credentials out of production.
