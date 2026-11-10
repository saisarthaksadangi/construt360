import { resolveSecurityContext } from "@/server/auth/context";
import { requireAuth, requirePermission, requireProjectAccess } from "@/server/auth/guards";
import { BadRequestError, NotFoundError } from "@/server/core/errors/app-error";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { db } from "@/server/db/client";
import { z } from "zod";

const Decision = z.object({ decision: z.enum(["APPROVED", "REJECTED"]) });
export const POST = createRouteHandler<{ id: string; recordId: string }>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req); requireAuth(ctx); requirePermission(ctx, "Approve", "equipment");
  const { decision } = Decision.parse(await req.json()); const store = db.getStore();
  const asset = store.equipmentAssets.get(params.id); const record = store.equipmentRecords.get(params.recordId);
  if (!asset || asset.companyId !== ctx.companyId || !record || record.companyId !== ctx.companyId || record.equipmentId !== asset.id) throw new NotFoundError("Maintenance request not found");
  if (asset.projectId) requireProjectAccess(ctx, asset.projectId);
  if (record.type !== "MAINTENANCE_REQUEST" || record.approvalStatus !== "PENDING") throw new BadRequestError("Only pending maintenance requests can be decided");
  const updated = { ...record, approvalStatus: decision };
  store.equipmentRecords.set(updated.id, updated);
  if (decision === "APPROVED") store.equipmentAssets.set(asset.id, { ...asset, status: "MAINTENANCE", updatedAt: new Date() });
  return jsonOk(updated, undefined, undefined, requestId);
});
