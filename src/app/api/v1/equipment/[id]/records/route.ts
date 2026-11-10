import { randomUUID } from "node:crypto";
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { requireAuth, requirePermission, requireProjectAccess } from "@/server/auth/guards";
import { NotFoundError } from "@/server/core/errors/app-error";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { db } from "@/server/db/client";

const RecordSchema = z.object({
  type: z.enum(["HOURS", "FUEL", "TRANSFER", "BREAKDOWN", "MAINTENANCE_REQUEST", "MAINTENANCE", "MAINTENANCE_SCHEDULE", "RENTAL"]),
  date: z.coerce.date().default(() => new Date()), projectId: z.string().optional(), siteId: z.string().optional(), operatorName: z.string().optional(),
  meter: z.number().nonnegative().optional(), quantity: z.number().nonnegative().optional(), amount: z.number().nonnegative().optional(), vendor: z.string().optional(),
  description: z.string().min(2).max(2000), maintenanceType: z.enum(["PREVENTIVE", "CORRECTIVE"]).optional(),
});

export const GET = createRouteHandler<{ id: string }>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req); requireAuth(ctx); requirePermission(ctx, "View", "equipment");
  const asset = db.getStore().equipmentAssets.get(params.id);
  if (!asset || asset.companyId !== ctx.companyId) throw new NotFoundError("Equipment not found");
  if (asset.projectId) requireProjectAccess(ctx, asset.projectId);
  else if (!ctx.roles.some((r) => !r.projectId) && !ctx.isSuperAdmin) throw new NotFoundError("Equipment not found");
  return jsonOk([...db.getStore().equipmentRecords.values()].filter((r) => r.companyId === ctx.companyId && r.equipmentId === asset.id).sort((a,b) => b.date.getTime()-a.date.getTime()), undefined, undefined, requestId);
});

export const POST = createRouteHandler<{ id: string }>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req); requireAuth(ctx); requirePermission(ctx, "Create", "equipment");
  const store = db.getStore(); const asset = store.equipmentAssets.get(params.id);
  if (!asset || asset.companyId !== ctx.companyId) throw new NotFoundError("Equipment not found");
  const input = RecordSchema.parse(await req.json());
  if (input.projectId) { const project = store.projects.get(input.projectId); if (!project || project.companyId !== ctx.companyId) throw new NotFoundError("Project not found"); requireProjectAccess(ctx, input.projectId); }
  if (input.siteId) { const site = store.sites.get(input.siteId); if (!site || site.companyId !== ctx.companyId || (input.projectId && site.projectId !== input.projectId)) throw new NotFoundError("Site not found in selected project"); }
  const record = { ...input, id: randomUUID(), companyId: ctx.companyId, equipmentId: asset.id, createdById: ctx.user.id, createdAt: new Date(), approvalStatus: input.type === "MAINTENANCE_REQUEST" ? "PENDING" as const : undefined };
  store.equipmentRecords.set(record.id, record);
  const updated = { ...asset, updatedAt: new Date(), ...(input.meter !== undefined ? { currentMeter: Math.max(asset.currentMeter, input.meter) } : {}), ...(input.type === "BREAKDOWN" ? { status: "BREAKDOWN" as const } : input.type === "MAINTENANCE" ? { status: "AVAILABLE" as const } : input.type === "HOURS" || input.type === "RENTAL" ? { status: "IN_USE" as const } : {}), ...(input.projectId ? { projectId: input.projectId } : {}), ...(input.siteId ? { siteId: input.siteId, location: store.sites.get(input.siteId)?.name ?? asset.location } : {}), ...(input.operatorName ? { operatorName: input.operatorName } : {}) };
  store.equipmentAssets.set(asset.id, updated);
  return jsonCreated(record, undefined, requestId);
});
