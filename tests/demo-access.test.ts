import assert from "node:assert/strict";
import test from "node:test";
import { dataStore } from "../src/server/db/store";
import { isDemoAccountEmail, isReadOnlyDemoSessionToken } from "../src/server/auth/demo-access";
import { signSessionToken } from "../src/server/core/security/tokens";
import { requirePermission } from "../src/server/auth/guards";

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
