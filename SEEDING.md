# Demo database seeding

`prisma/seed.sql` is a destructive full demo reset script and starts with `TRUNCATE ... CASCADE`. The wrapper now requires all of the following before it runs:

- A disposable, isolated database (never production or shared Preview data).
- `DEMO_MODE=true`.
- `ALLOW_DEMO_RESET=true`.
- `NODE_ENV` and `VERCEL_ENV` not set to `production`.
- `DEMO_DEFAULT_PASSWORD` of at least 12 characters; password hashes are generated at seed time and are not stored in source.

Generate the Prisma client first, then run:

```sh
npx prisma generate
npm run prisma:seed
```

Configure the database URL for that disposable environment only. The current SQL seed was not validated against a live PostgreSQL/PostGIS database in this workspace, and its seven SQL users are not the same as the fourteen local in-memory demo accounts. The Prisma runtime adapter and a complete persistent role seed are still required before using this as a hosted demo.
