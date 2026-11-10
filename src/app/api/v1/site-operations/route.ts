import { randomUUID } from "node:crypto";
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { requireAuth, requireProjectAccess } from "@/server/auth/guards";
import { BadRequestError, NotFoundError } from "@/server/core/errors/app-error";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { db } from "@/server/db/client";
import { auditService } from "@/server/modules/audit/audit.service";
import type { SiteOperationType } from "@/server/db/types";
import { canAccessSiteOperations, requireSiteOperationsPermission } from "@/server/modules/site/site-operations-access";
import { detailSchemas } from "./schemas";

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req); requireAuth(ctx);
  const store = db.getStore(); const projectFilter = req.nextUrl.searchParams.get("projectId") || undefined; const siteFilter = req.nextUrl.searchParams.get("siteId") || undefined;
  if (projectFilter) { requireProjectAccess(ctx, projectFilter); requireSiteOperationsPermission(ctx, "View", projectFilter); }
  const companyWide = canAccessSiteOperations(ctx, "View"); const projectIds = new Set(ctx.roles.flatMap((r) => r.projectId && canAccessSiteOperations(ctx, "View", r.projectId) ? [r.projectId] : []));
  if (!companyWide && projectIds.size === 0) requireSiteOperationsPermission(ctx, "View");
  const records = [...store.siteOperations.values()].filter((x) => x.companyId === ctx.companyId && (companyWide || projectIds.has(x.projectId)) && (!projectFilter || x.projectId === projectFilter) && (!siteFilter || x.siteId === siteFilter)).sort((a,b)=>b.occurredAt.getTime()-a.occurredAt.getTime()).map((record) => ({ ...record, detail: { ...record.detail, photos: Array.isArray(record.detail.photos) ? (record.detail.photos as Array<Record<string, unknown>>).map(({ dataUrl: _dataUrl, ...metadata }) => metadata) : [] } }));
  const projects = [...store.projects.values()].filter((p) => p.companyId === ctx.companyId && (companyWide || projectIds.has(p.id)));
  const sites = [...store.sites.values()].filter((s) => s.companyId === ctx.companyId && (companyWide || projectIds.has(s.projectId)) && (!projectFilter || s.projectId === projectFilter));
  const shifts = [...store.shifts.values()].filter((x) => x.companyId === ctx.companyId);
  const employees = [...store.employees.values()].filter((e) => e.companyId === ctx.companyId && e.status !== "TERMINATED" && (companyWide || (!!e.assignedProjectId && projectIds.has(e.assignedProjectId)) || (!!e.assignedSiteId && sites.some((site) => site.id === e.assignedSiteId)))).map((e) => ({ id: e.id, name: `${e.firstName} ${e.lastName}` }));
  const canApproveProjectIds = [...projectIds].filter((id) => canAccessSiteOperations(ctx, "Approve", id));
  return jsonOk({ records, projects, sites, shifts, employees, canApprove: canAccessSiteOperations(ctx, "Approve"), canApproveProjectIds }, undefined, undefined, requestId);
});

const CreateSchema = z.object({ type: z.enum(["DPR", "DIARY", "INSPECTION", "SAFETY", "QUALITY"]), projectId: z.string().min(1), siteId: z.string().min(1), occurredAt: z.coerce.date(), title: z.string().min(2).max(255).optional(), assignedToId: z.string().optional(), status: z.enum(["DRAFT", "SUBMITTED"]).default("SUBMITTED"), detail: z.record(z.string(), z.unknown()) });
export const POST = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req); requireAuth(ctx);
  const input = CreateSchema.parse(await req.json()); requireProjectAccess(ctx, input.projectId);
  requireSiteOperationsPermission(ctx, "Create", input.projectId);
  const store = db.getStore(); const project = store.projects.get(input.projectId); const site = store.sites.get(input.siteId);
  if (!project || project.companyId !== ctx.companyId) throw new NotFoundError("Project", input.projectId);
  if (!site || site.companyId !== ctx.companyId || site.projectId !== project.id) throw new BadRequestError("Selected site does not belong to the selected project");
  const detail = detailSchemas[input.type].parse(input.detail) as Record<string, unknown>;
  if (input.assignedToId && (!store.employees.has(input.assignedToId) || store.employees.get(input.assignedToId)?.companyId !== ctx.companyId)) throw new NotFoundError("Assignee", input.assignedToId);
  const now = new Date();
  if (Array.isArray(detail.photos)) detail.photos = (detail.photos as Array<Record<string, unknown>>).map((photo) => ({ ...photo, uploadedAt: now }));
  const inferredTitle: Record<SiteOperationType, string> = { DPR: "Daily progress report", DIARY: `Site diary · ${String(detail.entryType).replaceAll("_", " ")}`, INSPECTION: String(detail.inspectionType), SAFETY: `Safety · ${String(detail.safetyType).replaceAll("_", " ")}`, QUALITY: `Quality · ${String(detail.qualityType).replaceAll("_", " ")}` };
  const record = { id: randomUUID(), companyId: ctx.companyId, projectId: project.id, siteId: site.id, type: input.type, title: input.title?.trim() || inferredTitle[input.type], occurredAt: input.occurredAt, detail, status: input.status, assignedToId: input.assignedToId, createdById: ctx.user.id, createdAt: now, updatedAt: now } as const;
  store.siteOperations.set(record.id, record);
  await auditService.logEvent({ companyId: ctx.companyId, actorUserId: ctx.user.id, action: `CREATE_SITE_OPERATION_${input.type}`, tableName: "site_operations", recordId: record.id, newData: { ...record, detail: { ...detail, photos: `${Array.isArray(detail.photos) ? detail.photos.length : 0} photo(s)` } } });
  return jsonCreated(record, undefined, requestId);
});
