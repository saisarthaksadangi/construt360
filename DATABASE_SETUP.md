# Database setup and current data path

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
