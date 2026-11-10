// GET  /api/v1/procurement/grns — list
// POST /api/v1/procurement/grns — create GRN (triggers inventory stock update)
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const GrnItemSchema = z.object({
  poItemId: z.string().uuid(),
  materialId: z.string().uuid(),
  deliveredQuantity: z.number().positive(),
  acceptedQuantity: z.number().nonnegative(),
  rejectedQuantity: z.number().nonnegative(),
  batchNumber: z.string().max(50).optional(),
  qualityInspectionResult: z.enum(["PASS", "FAIL", "CONDITIONAL_PASS"]).optional(),
  qualityRemarks: z.string().max(500).optional(),
  rejectionReason: z.string().max(500).optional(),
});

const CreateGrnSchema = z.object({
  purchaseOrderId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  grnDate: z.string().datetime({ offset: true }).or(z.string().date()),
  supplierChallanNumber: z.string().max(50).optional(),
  supplierChallanDate: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
  vehicleNumber: z.string().max(20).optional(),
  transporterName: z.string().max(100).optional(),
  remarks: z.string().max(1000).optional(),
  items: z.array(GrnItemSchema).min(1),
});

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const purchaseOrderId = req.nextUrl.searchParams.get("purchaseOrderId") || undefined;
  const projectId = req.nextUrl.searchParams.get("projectId") || undefined;
  const grns = await procurementService.listGrns(ctx, { purchaseOrderId, projectId });
  return jsonOk(grns, undefined, undefined, requestId);
});

export const POST = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const body = await req.json();
  const validated = CreateGrnSchema.parse(body);
  const grn = await procurementService.createGrn(validated, ctx);
  return jsonCreated(grn, undefined, requestId);
});
