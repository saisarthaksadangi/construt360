import type { SecurityContext } from "../../auth/context";
import type { PermissionAction } from "../../auth/guards";
import { PermissionDeniedError } from "../../core/errors/app-error";
import { db } from "../../db/client";

export function canCommunicate(ctx: SecurityContext, action: PermissionAction, projectId?: string) {
  if (ctx.isSuperAdmin) return true;
  const code = `communications:${action.toLowerCase()}`; const store = db.getStore();
  const roleHas = (roleId: string) => [...store.rolePermissions.values()].some((rp) => {
    if (rp.roleId !== roleId) return false; const permission = store.permissions.get(rp.permissionId)?.code.toLowerCase(); return permission === code || permission === "communications:manage";
  });
  if (ctx.roles.some((role) => !role.projectId && roleHas(role.roleId))) return true;
  return !!projectId && ctx.roles.some((role) => role.projectId === projectId && roleHas(role.roleId));
}
export function requireCommunication(ctx: SecurityContext, action: PermissionAction, projectId?: string) {
  if (!canCommunicate(ctx, action, projectId)) throw new PermissionDeniedError(action, "communications");
}
