// GET  /api/v1/procurement/quotations?rfqId=  — list by RFQ
// POST /api/v1/procurement/quotations          — create
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";
import { procurementRepository } from "@/server/modules/procurement/procurement.repository";

const QuotationItemSchema = z.object({
  materialId: z.string().uuid(),
  offeredQuantity: z.number().positive(),
  unit: z.string().min(1),
  unitRate: z.number().nonnegative(),
  taxPercent: z.number().min(0).max(100),
  discountPercent: z.number().min(0).max(100).optional(),
  leadTimeDays: z.number().int().nonnegative().optional(),
  make: z.string().max(100).optional(),
  remarks: z.string().max(500).optional(),
});

const CreateQuotationSchema = z.object({
  rfqId: z.string().uuid(),
  supplierId: z.string().uuid(),
  quotationNumber: z.string().min(2).max(50),
  quotationDate: z.string().datetime({ offset: true }).or(z.string().date()),
  validUntil: z.string().datetime({ offset: true }).or(z.string().date()),
  deliveryDays: z.number().int().positive(),
  paymentTerms: z.enum([
    "IMMEDIATE", "NET_7", "NET_15", "NET_30", "NET_45", "NET_60", "NET_90",
    "ADVANCE_50_BALANCE_ON_DELIVERY", "ADVANCE_100", "CUSTOM",
  ]),
  deliveryTerms: z.string().max(300).optional(),
  technicalRemarks: z.string().max(1000).optional(),
  commercialRemarks: z.string().max(1000).optional(),
  items: z.array(QuotationItemSchema).min(1),
});

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const rfqId = req.nextUrl.searchParams.get("rfqId") || undefined;
  if (!rfqId) {
    return jsonOk([], undefined, undefined, requestId);
  }
  const quotations = await procurementRepository.findQuotationsByRfq(rfqId);
  return jsonOk(quotations, undefined, undefined, requestId);
});

export const POST = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const body = await req.json();
  const validated = CreateQuotationSchema.parse(body);
  const quotation = await procurementService.createQuotation(validated, ctx);
  return jsonCreated(quotation, undefined, requestId);
});
