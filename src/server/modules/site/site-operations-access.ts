import { PermissionDeniedError } from "@/server/core/errors/app-error";
import type { PermissionAction } from "@/server/auth/guards";
import type { SecurityContext } from "@/server/auth/context";
import { db } from "@/server/db/client";

export function canAccessSiteOperations(ctx: SecurityContext, action: PermissionAction, projectId?: string): boolean {
  if (ctx.isSuperAdmin) return true;
  const code = `site_operations:${action.toLowerCase()}`;
  const roleHas = (roleId: string) => {
    const store = db.getStore();
    return [...store.rolePermissions.values()].some((rp) => {
      if (rp.roleId !== roleId) return false;
      const permission = store.permissions.get(rp.permissionId)?.code.toLowerCase();
      return permission === code || permission === "site_operations:manage";
    });
  };
  if (ctx.roles.some((role) => !role.projectId && roleHas(role.roleId))) return true;
  if (!projectId) return false;
  return ctx.roles.some((role) => role.projectId === projectId && roleHas(role.roleId));
}

export function requireSiteOperationsPermission(ctx: SecurityContext, action: PermissionAction, projectId?: string): void {
  if (!canAccessSiteOperations(ctx, action, projectId)) throw new PermissionDeniedError(action, "site_operations");
}
