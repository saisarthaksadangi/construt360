import { randomBytes, scryptSync } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { PrismaClient } from "@prisma/client";

const allowed = process.env.DEMO_MODE === "true"
  && process.env.ALLOW_DEMO_RESET === "true"
  && process.env.NODE_ENV !== "production"
  && process.env.VERCEL_ENV !== "production";
if (!allowed) {
  throw new Error("Demo seeding is destructive. Set DEMO_MODE=true and ALLOW_DEMO_RESET=true only for an isolated, disposable demo database.");
}

const password = process.env.DEMO_DEFAULT_PASSWORD;
if (!password || password.length < 12) {
  throw new Error("Set DEMO_DEFAULT_PASSWORD to at least 12 characters before seeding demo accounts.");
}

const salt = randomBytes(16);
const key = scryptSync(password, salt, 64, { N: 16384, r: 8, p: 1, maxmem: 32 * 1024 * 1024 });
const passwordHash = `scrypt:N=16384,r=8,p=1$${salt.toString("hex")}$${key.toString("hex")}`;
const seedPath = fileURLToPath(new URL("./seed.sql", import.meta.url));
const sqlTemplate = readFileSync(seedPath, "utf8");
if (!sqlTemplate.includes("__DEMO_PASSWORD_HASH__")) throw new Error("Demo password hash placeholder is missing from prisma/seed.sql.");
const sql = sqlTemplate.replaceAll("__DEMO_PASSWORD_HASH__", passwordHash);

const prisma = new PrismaClient();
try {
  console.warn("Resetting the configured isolated demo database. No production environment is allowed.");
  await prisma.$executeRawUnsafe(sql);
  console.log("Demo seed completed.");
} finally {
  await prisma.$disconnect();
}
