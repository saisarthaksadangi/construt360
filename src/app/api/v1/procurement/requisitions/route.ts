// GET  /api/v1/procurement/requisitions — list
// POST /api/v1/procurement/requisitions — create
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { parsePaginationParams } from "@/server/core/response/pagination";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const RequisitionItemSchema = z.object({
  materialId: z.string().uuid(),
  requiredQuantity: z.number().positive(),
  unit: z.string().min(1),
  estimatedUnitRate: z.number().nonnegative().optional(),
  requiredByDate: z.string().datetime({ offset: true }).or(z.string().date()),
  remarks: z.string().max(500).optional(),
});

const CreateRequisitionSchema = z.object({
  projectId: z.string().uuid(),
  siteId: z.string().uuid().optional(),
  title: z.string().min(3).max(200),
  priority: z.enum(["LOW", "NORMAL", "HIGH", "URGENT"]).optional(),
  requiredByDate: z.string().datetime({ offset: true }).or(z.string().date()),
  justification: z.string().max(1000).optional(),
  items: z.array(RequisitionItemSchema).min(1),
});

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const pagination = parsePaginationParams(req.nextUrl);
  const projectId = req.nextUrl.searchParams.get("projectId") || undefined;
  const siteId = req.nextUrl.searchParams.get("siteId") || undefined;
  const status = (req.nextUrl.searchParams.get("status") as any) || undefined;
  const priority = req.nextUrl.searchParams.get("priority") || undefined;

  const { data, meta } = await procurementService.listRequisitions(ctx, {
    ...pagination,
    projectId,
    siteId,
    status,
    priority,
  });
  return jsonOk(data, meta, undefined, requestId);
});

export const POST = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const body = await req.json();
  const validated = CreateRequisitionSchema.parse(body);
  const requisition = await procurementService.createRequisition(validated, ctx);
  return jsonCreated(requisition, undefined, requestId);
});
