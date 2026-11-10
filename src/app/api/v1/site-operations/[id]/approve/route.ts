import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { requireAuth, requireProjectAccess } from "@/server/auth/guards";
import { BadRequestError, NotFoundError } from "@/server/core/errors/app-error";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { db } from "@/server/db/client";
import { auditService } from "@/server/modules/audit/audit.service";
import { requireSiteOperationsPermission } from "@/server/modules/site/site-operations-access";

export const POST = createRouteHandler<{ id: string }>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req); requireAuth(ctx);
  const decision = z.object({ decision: z.enum(["APPROVED", "REJECTED"]), correctiveAction: z.string().max(3000).optional() }).parse(await req.json());
  const store = db.getStore(); const old = store.siteOperations.get(params.id);
  if (!old || old.companyId !== ctx.companyId) throw new NotFoundError("Site operation", params.id);
  requireProjectAccess(ctx, old.projectId); requireSiteOperationsPermission(ctx, "Approve", old.projectId);
  const isInspection = old.type === "INSPECTION";
  const isQualityWorkApproval = old.type === "QUALITY" && old.detail.qualityType === "WORK_APPROVAL";
  if (!isInspection && !isQualityWorkApproval) throw new BadRequestError("This site record does not have an approval workflow");
  if (old.status === "APPROVED") throw new BadRequestError("Approved records are locked");
  if (old.status !== "SUBMITTED") throw new BadRequestError("Submit the record before approving or rejecting it");
  const detail = { ...old.detail, ...(decision.correctiveAction ? { correctiveAction: decision.correctiveAction } : {}) };
  const updated = { ...old, detail, status: decision.decision, approvedById: ctx.user.id, approvedAt: new Date(), updatedAt: new Date() };
  store.siteOperations.set(old.id, updated);
  await auditService.logEvent({ companyId: ctx.companyId, actorUserId: ctx.user.id, action: `${isInspection ? "INSPECTION" : "QUALITY_WORK"}_${decision.decision}`, tableName: "site_operations", recordId: old.id, oldData: { status: old.status }, newData: { status: updated.status, approvedById: updated.approvedById, approvedAt: updated.approvedAt, correctiveAction: decision.correctiveAction } });
  return jsonOk(updated, undefined, undefined, requestId);
});
