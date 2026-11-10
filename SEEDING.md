# Demo database seeding

The legacy `prisma/seed.sql` resets broad table sets with `TRUNCATE ... CASCADE` and is not safe for shared or production databases. Its wrapper is disabled. Do not run that SQL against Neon.

The current local development demo users have no reusable password. They sign in through the isolated, read-only quick-login flow. A production-safe, idempotent tenant-scoped seed for the existing demo records is not yet implemented. Neon currently has the schema migrations but no demo business rows.
