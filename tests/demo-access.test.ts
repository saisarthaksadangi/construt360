import assert from "node:assert/strict";
import test from "node:test";
import { dataStore } from "../src/server/db/store";
import { isDemoAccountEmail, isReadOnlyDemoSessionToken } from "../src/server/auth/demo-access";
import { signSessionToken } from "../src/server/core/security/tokens";
import { requirePermission } from "../src/server/auth/guards";
import { AuthService } from "../src/server/modules/auth/auth.service";
import { verifyPassword } from "../src/server/core/security/password";

test("demo accounts are identified by server-side demo identity", () => {
  assert.equal(isDemoAccountEmail("employee@construct360.demo"), true);
  assert.equal(isDemoAccountEmail("employee@example.com"), false);
});

test("active demo sessions are recognized without exposing credentials", () => {
  const user = [...dataStore.users.values()].find((candidate) => candidate.email === "employee@construct360.demo");
  assert.ok(user);
  const sessionId = "demo-readonly-test-session";
  dataStore.sessions.set(sessionId, { id: sessionId, userId: user.id, refreshTokenHash: "test", expiresAt: new Date(Date.now() + 60_000), createdAt: new Date() });
  try {
    assert.equal(isReadOnlyDemoSessionToken(signSessionToken(sessionId)), true);
  } finally {
    dataStore.sessions.delete(sessionId);
  }
});

test("demo users cannot use write permissions", () => {
  const user = [...dataStore.users.values()].find((candidate) => candidate.email === "employee@construct360.demo");
  assert.ok(user);
  const ctx = { user, permissions: new Set(["documents:create"]), roles: [], companyId: "demo", isSuperAdmin: false } as never;
  assert.throws(() => requirePermission(ctx, "Create", "documents"));
});

test("quick demo sign-in creates a short session without a shared password", async () => {
  const prior = { mode: process.env.DEMO_MODE, publicLogin: process.env.DEMO_PUBLIC_LOGIN };
  process.env.DEMO_MODE = "true";
  process.env.DEMO_PUBLIC_LOGIN = "true";
  try {
    const user = [...dataStore.users.values()].find((candidate) => candidate.email === "employee@construct360.demo");
    assert.ok(user);
    assert.equal(await verifyPassword("Construct360#Secure2026", user.passwordHash), false);
    const result = await new AuthService().quickDemoLogin(user.email);
    assert.ok(result.cookieConfig);
    assert.equal(result.cookieConfig?.maxAge, 2 * 60 * 60);
    assert.equal(isReadOnlyDemoSessionToken(result.cookieConfig?.value), true);
  } finally {
    if (prior.mode === undefined) delete process.env.DEMO_MODE; else process.env.DEMO_MODE = prior.mode;
    if (prior.publicLogin === undefined) delete process.env.DEMO_PUBLIC_LOGIN; else process.env.DEMO_PUBLIC_LOGIN = prior.publicLogin;
  }
});
