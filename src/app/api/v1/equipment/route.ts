import { randomUUID } from "node:crypto";
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { requireAuth, requirePermission, requireProjectAccess } from "@/server/auth/guards";
import { db } from "@/server/db/client";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { NotFoundError } from "@/server/core/errors/app-error";

const categories = ["Excavators", "JCB machines", "Cranes", "Dump trucks", "Concrete mixers", "Concrete pumps", "Rollers", "Generators", "Compressors", "Forklifts", "Scaffolding", "Power tools", "Company vehicles"] as const;
const AssetSchema = z.object({
  name: z.string().min(2).max(255), category: z.enum(categories), manufacturer: z.string().optional(), model: z.string().optional(),
  serialNumber: z.string().optional(), purchaseDate: z.coerce.date().optional(), purchaseValue: z.number().nonnegative().default(0),
  ownershipType: z.enum(["OWNED", "RENTED", "LEASED"]).default("OWNED"), rentalVendor: z.string().optional(), rentalRate: z.number().nonnegative().optional(),
  projectId: z.string().optional(), siteId: z.string().optional(), location: z.string().min(1), condition: z.enum(["EXCELLENT", "GOOD", "FAIR", "POOR"]).default("GOOD"),
  status: z.enum(["AVAILABLE", "IN_USE", "MAINTENANCE", "BREAKDOWN", "RETIRED"]).default("AVAILABLE"), operatorName: z.string().optional(),
  currentMeter: z.number().nonnegative().default(0), meterUnit: z.enum(["HOURS", "KM"]).default("HOURS"), insuranceExpiry: z.coerce.date().optional(), registrationExpiry: z.coerce.date().optional(),
});

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req); requireAuth(ctx); requirePermission(ctx, "View", "equipment");
  const store = db.getStore();
  const companyWide = ctx.isSuperAdmin || ctx.roles.some((r) => !r.projectId);
  const projectIds = new Set(ctx.roles.flatMap((r) => r.projectId ? [r.projectId] : []));
  const assets = [...store.equipmentAssets.values()].filter((a) => a.companyId === ctx.companyId && a.status !== "RETIRED" && (companyWide || (!!a.projectId && projectIds.has(a.projectId))));
  const visibleAssets = new Set(assets.map((a) => a.id));
  const projects = [...store.projects.values()].filter((p) => p.companyId === ctx.companyId && (companyWide || projectIds.has(p.id)));
  const visibleSites = new Set([...store.sites.values()].filter((s) => s.companyId === ctx.companyId && (companyWide || projects.some((p) => p.id === s.projectId))).map((s) => s.id));
  return jsonOk({ assets, records: [...store.equipmentRecords.values()].filter((r) => r.companyId === ctx.companyId && visibleAssets.has(r.equipmentId)), projects, sites: [...store.sites.values()].filter((s) => visibleSites.has(s.id)) }, undefined, undefined, requestId);
});

export const POST = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req); requireAuth(ctx); requirePermission(ctx, "Create", "equipment");
  const input = AssetSchema.parse(await req.json());
  if (input.projectId) { const p = db.getStore().projects.get(input.projectId); if (!p || p.companyId !== ctx.companyId) throw new NotFoundError("Project not found"); requireProjectAccess(ctx, input.projectId); }
  if (input.siteId) { const s = db.getStore().sites.get(input.siteId); if (!s || s.companyId !== ctx.companyId || (input.projectId && s.projectId !== input.projectId)) throw new NotFoundError("Site not found in selected project"); }
  const store = db.getStore();
  const prefix = `AST-${new Date().getFullYear()}-`;
  const count = [...store.equipmentAssets.values()].filter((a) => a.companyId === ctx.companyId && a.assetCode.startsWith(prefix)).length;
  const now = new Date();
  const asset = { ...input, id: randomUUID(), companyId: ctx.companyId, assetCode: `${prefix}${String(count + 1).padStart(4, "0")}`, createdAt: now, updatedAt: now };
  store.equipmentAssets.set(asset.id, asset);
  return jsonCreated(asset, undefined, requestId);
});
