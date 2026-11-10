import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { requireAuth, requireProjectAccess } from "@/server/auth/guards";
import { NotFoundError } from "@/server/core/errors/app-error";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { db } from "@/server/db/client";
import { auditService } from "@/server/modules/audit/audit.service";
import { detailSchemas } from "../schemas";
import type { DbSiteOperation } from "@/server/db/types";
import { requireSiteOperationsPermission } from "@/server/modules/site/site-operations-access";

export const PATCH = createRouteHandler<{ id: string }>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req); requireAuth(ctx); const store = db.getStore(); const old = store.siteOperations.get(params.id);
  if (!old || old.companyId !== ctx.companyId) throw new NotFoundError("Site operation", params.id);
  requireProjectAccess(ctx, old.projectId); requireSiteOperationsPermission(ctx, "Update", old.projectId);
  if (old.type === "INSPECTION" && old.status === "APPROVED") requireSiteOperationsPermission(ctx, "Approve", old.projectId);
  const input = z.object({ title: z.string().min(2).max(255).optional(), detail: z.record(z.string(), z.unknown()).optional(), assignedToId: z.string().nullable().optional() }).parse(await req.json());
  if (input.assignedToId && (!store.employees.has(input.assignedToId) || store.employees.get(input.assignedToId)?.companyId !== ctx.companyId)) throw new NotFoundError("Assignee", input.assignedToId);
  const nextDetail = input.detail ? detailSchemas[old.type].parse(input.detail) as Record<string, unknown> : old.detail;
  const updated: DbSiteOperation = { ...old, title: input.title ?? old.title, assignedToId: input.assignedToId === null ? undefined : input.assignedToId ?? old.assignedToId, detail: nextDetail, updatedAt: new Date() };
  store.siteOperations.set(old.id, updated);
  await auditService.logEvent({ companyId: ctx.companyId, actorUserId: ctx.user.id, action: "UPDATE_SITE_OPERATION", tableName: "site_operations", recordId: old.id, oldData: { ...old, detail: { ...old.detail, photos: `${Array.isArray(old.detail.photos) ? old.detail.photos.length : 0} photo(s)` } }, newData: { ...updated, detail: { ...updated.detail, photos: `${Array.isArray(updated.detail.photos) ? updated.detail.photos.length : 0} photo(s)` } } });
  return jsonOk(updated, undefined, undefined, requestId);
});

export const GET = createRouteHandler<{ id: string }>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req); requireAuth(ctx); const record = db.getStore().siteOperations.get(params.id);
  if (!record || record.companyId !== ctx.companyId) throw new NotFoundError("Site operation", params.id);
  requireProjectAccess(ctx, record.projectId); requireSiteOperationsPermission(ctx, "View", record.projectId);
  return jsonOk(record, undefined, undefined, requestId);
});
