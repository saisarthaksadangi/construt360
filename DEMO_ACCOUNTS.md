# Demo accounts

The local in-memory demo seed defines the following 14 roles. All use the same password from `DEMO_DEFAULT_PASSWORD`:

- `superadmin@construct360.demo` — Super Admin
- `owner@construct360.demo` — Company Owner
- `admin@construct360.demo` — Company Admin
- `hr@construct360.demo` — HR Manager
- `finance@construct360.demo` — Finance Manager
- `projectmanager@construct360.demo` — Project Manager
- `engineer@construct360.demo` — Site Engineer
- `supervisor@construct360.demo` — Site Supervisor
- `storekeeper@construct360.demo` — Storekeeper
- `purchase@construct360.demo` — Purchase Manager
- `safety@construct360.demo` — Safety Officer
- `contractor@construct360.demo` — Contractor
- `employee@construct360.demo` — Employee
- `client@construct360.demo` — Client

Set `DEMO_DEFAULT_PASSWORD` to a unique value of at least 12 characters in `.env.local`. Never reuse it for real users. The test runner has a test-only fixture password. The login page's role selector is available only when `DEMO_MODE=true` and `DEMO_PUBLIC_LOGIN=true`, and authenticates using the regular login endpoint. The endpoint is disabled in production because the current runtime store is not durable across serverless instances.

These are fictional local-demo identities. A deployable public demo requires the same accounts and roles to be seeded into a dedicated persistent demo database; this is not yet wired because the application runtime still uses process memory.
