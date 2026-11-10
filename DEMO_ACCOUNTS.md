# Demo accounts

The local demo seed defines these fictional role identities:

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

There is no shared demo password. The login page offers quick sign-in buttons when `DEMO_MODE=true` and `DEMO_PUBLIC_LOGIN=true`. Quick sign-in creates a short-lived normal session for the selected demo account; server-side authorization makes demo accounts read-only and restricts them to their assigned demo tenant.

Quick demo sign-in is currently limited to non-production environments because runtime authentication and demo records have not yet been connected to Neon. Production demo accounts are not seeded or available.
