import { cookies } from "next/headers";
import { db } from "@/server/db/client";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/server/core/security/tokens";

export async function getPageSession() {
  const jar=await cookies();const signed=jar.get(SESSION_COOKIE_NAME)?.value;const sessionId=signed?verifySessionToken(signed):null;
  if(!sessionId)return null;
  const store=db.getStore();const session=store.sessions.get(sessionId);if(!session||session.revokedAt||session.expiresAt.getTime()<Date.now())return null;
  const user=store.users.get(session.userId);if(!user||!user.isActive)return null;
  const membership=[...store.memberships.values()].find((m)=>m.userId===user.id&&m.isActive&&m.isDefault)||[...store.memberships.values()].find((m)=>m.userId===user.id&&m.isActive);if(!membership)return null;
  const assignments=[...store.userRoles.values()].filter((r)=>r.userId===user.id&&r.companyId===membership.companyId);const roleAssignments=assignments.flatMap((r)=>{const role=store.roles.get(r.roleId);if(!role)return[];const permissions=[...store.rolePermissions.values()].filter((rp)=>rp.roleId===r.roleId).flatMap((rp)=>{const p=store.permissions.get(rp.permissionId);return p?[p.code.toLowerCase()]:[]});return[{slug:role.slug,projectId:r.projectId||null,permissions}]});const roleSlugs=roleAssignments.map((r)=>r.slug);const permissions=new Set(roleAssignments.flatMap((r)=>r.permissions));
  const company=store.companies.get(membership.companyId);
  return {user:{id:user.id,email:user.email,fullName:user.fullName,avatarUrl:user.avatarUrl},sessionId,companyId:membership.companyId,companyName:company?.tradeName||company?.legalName||"CONSTRUCT360 workspace",roleSlugs,roleAssignments,permissions:[...permissions],projectIds:[...new Set(assignments.flatMap((r)=>r.projectId?[r.projectId]:[]))]};
}

export type PageSession=NonNullable<Awaited<ReturnType<typeof getPageSession>>>;
export function pageCan(session:PageSession,permission:string){return session.roleAssignments.some((role)=>role.permissions.includes(permission)&&(role.projectId?session.projectIds.includes(role.projectId):true));}
