import { db } from "../db/client";
import { verifySessionToken } from "../core/security/tokens";

const DEMO_EMAIL_SUFFIX = "@construct360.demo";

export function isDemoAccountEmail(email: string): boolean {
  return email.trim().toLowerCase().endsWith(DEMO_EMAIL_SUFFIX);
}

/** Resolves only a valid, active demo session from server-side session data. */
export function isReadOnlyDemoSessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const sessionId = verifySessionToken(token);
  if (!sessionId) return false;
  const store = db.getStore();
  const session = store.sessions.get(sessionId);
  if (!session || session.revokedAt || session.expiresAt.getTime() <= Date.now()) return false;
  const user = store.users.get(session.userId);
  return !!user?.isActive && isDemoAccountEmail(user.email);
}
