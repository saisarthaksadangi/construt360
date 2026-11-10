// GET  /api/v1/procurement/purchase-orders — list
// POST /api/v1/procurement/purchase-orders — create
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { parsePaginationParams } from "@/server/core/response/pagination";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const PaymentTermsEnum = z.enum([
  "IMMEDIATE", "NET_7", "NET_15", "NET_30", "NET_45", "NET_60", "NET_90",
  "ADVANCE_50_BALANCE_ON_DELIVERY", "ADVANCE_100", "CUSTOM",
]);

const PoItemSchema = z.object({
  materialId: z.string().uuid(),
  orderedQuantity: z.number().positive(),
  unitPrice: z.number().nonnegative(),
  taxPercent: z.number().min(0).max(100),
  discountPercent: z.number().min(0).max(100).optional(),
  deliveryDate: z.string().datetime({ offset: true }).or(z.string().date()).optional(),
  make: z.string().max(100).optional(),
  specifications: z.string().max(500).optional(),
  remarks: z.string().max(500).optional(),
});

const CreatePoSchema = z.object({
  projectId: z.string().uuid(),
  siteId: z.string().uuid().optional(),
  supplierId: z.string().uuid(),
  requisitionId: z.string().uuid().optional(),
  rfqId: z.string().uuid().optional(),
  quotationId: z.string().uuid().optional(),
  expectedDeliveryDate: z.string().datetime({ offset: true }).or(z.string().date()),
  deliveryAddress: z.string().min(5).max(300),
  deliveryTerms: z.string().max(300).optional(),
  paymentTerms: PaymentTermsEnum,
  paymentTermsDays: z.number().int().nonnegative().optional(),
  specialInstructions: z.string().max(1000).optional(),
  termsAndConditions: z.string().max(2000).optional(),
  otherCharges: z.number().nonnegative().optional(),
  items: z.array(PoItemSchema).min(1),
});

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const pagination = parsePaginationParams(req.nextUrl);
  const projectId = req.nextUrl.searchParams.get("projectId") || undefined;
  const supplierId = req.nextUrl.searchParams.get("supplierId") || undefined;
  const status = (req.nextUrl.searchParams.get("status") as any) || undefined;
  const fromDate = req.nextUrl.searchParams.get("fromDate") || undefined;
  const toDate = req.nextUrl.searchParams.get("toDate") || undefined;

  const { data, meta } = await procurementService.listPurchaseOrders(ctx, {
    ...pagination,
    projectId,
    supplierId,
    status,
    fromDate,
    toDate,
  });
  return jsonOk(data, meta, undefined, requestId);
});

export const POST = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const body = await req.json();
  const validated = CreatePoSchema.parse(body);
  const po = await procurementService.createPurchaseOrder(validated, ctx);
  return jsonCreated(po, undefined, requestId);
});
