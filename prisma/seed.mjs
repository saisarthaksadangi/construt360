throw new Error(
  "The legacy Prisma seed is disabled because it truncates shared tables. A tenant-scoped, idempotent demo seed must be implemented before demo data is seeded into Neon."
);
