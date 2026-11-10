// ==============================================================================
// GET /api/v1/files/[id]
// ==============================================================================

import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { fileService } from "@/server/modules/file/file.service";
import { createRouteHandler as routeHandler } from "@/server/core/http/route-handler";
import { jsonOk as ok } from "@/server/core/response/api-response";
import { z } from "zod";

interface RouteParams {
  id: string;
}

export const GET = createRouteHandler<RouteParams>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const doc = await fileService.getDocument(params.id, ctx.companyId, ctx);
  return jsonOk(doc, undefined, undefined, requestId);
});

export const PATCH = routeHandler<RouteParams>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const input = z.object({ title: z.string().trim().min(2).max(255).optional(), description: z.string().max(2000).optional(), tags: z.array(z.string().trim().min(1).max(40)).max(20).optional(), expiresAt: z.coerce.date().nullable().optional(), archived: z.boolean().optional(), drawingNumber: z.string().trim().max(100).nullable().optional(), revision: z.string().trim().max(30).nullable().optional(), issueDate: z.coerce.date().nullable().optional() }).parse(await req.json());
  const { archived, ...metadata } = input;
  const updates = { ...metadata, ...(archived !== undefined ? { archivedAt: archived ? new Date() : null } : {}) };
  const document = await fileService.updateMetadata(params.id, ctx.companyId, ctx, updates);
  return ok(document, undefined, undefined, requestId);
});

export const DELETE = routeHandler<RouteParams>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  return ok(await fileService.deleteDocument(params.id, ctx.companyId, ctx), undefined, undefined, requestId);
});
