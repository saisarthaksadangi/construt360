// GET  /api/v1/procurement/rfqs — list
// POST /api/v1/procurement/rfqs — create
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const RfqItemSchema = z.object({
  materialId: z.string().uuid(),
  requiredQuantity: z.number().positive(),
  unit: z.string().min(1),
  estimatedUnitRate: z.number().nonnegative().optional(),
  requiredByDate: z.string().datetime({ offset: true }).or(z.string().date()),
  remarks: z.string().max(500).optional(),
});

const CreateRfqSchema = z.object({
  projectId: z.string().uuid(),
  requisitionId: z.string().uuid().optional(),
  title: z.string().min(3).max(200),
  description: z.string().max(1000).optional(),
  responseDeadline: z.string().datetime({ offset: true }).or(z.string().date()),
  deliveryAddress: z.string().min(5).max(300),
  paymentTerms: z.enum([
    "IMMEDIATE", "NET_7", "NET_15", "NET_30", "NET_45", "NET_60", "NET_90",
    "ADVANCE_50_BALANCE_ON_DELIVERY", "ADVANCE_100", "CUSTOM",
  ]),
  termsAndConditions: z.string().max(2000).optional(),
  supplierIds: z.array(z.string().uuid()).min(1),
  items: z.array(RfqItemSchema).min(1),
});

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const projectId = req.nextUrl.searchParams.get("projectId") || undefined;
  const status = req.nextUrl.searchParams.get("status") || undefined;
  const rfqs = await procurementService.listRfqs(ctx, { projectId, status });
  return jsonOk(rfqs, undefined, undefined, requestId);
});

export const POST = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const body = await req.json();
  const validated = CreateRfqSchema.parse(body);
  const rfq = await procurementService.createRfq(validated, ctx);
  return jsonCreated(rfq, undefined, requestId);
});
