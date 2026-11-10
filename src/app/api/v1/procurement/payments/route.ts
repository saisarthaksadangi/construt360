// GET  /api/v1/procurement/payments — list by invoiceId or supplierId
// POST /api/v1/procurement/payments — record payment
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";
import { procurementRepository } from "@/server/modules/procurement/procurement.repository";

const RecordPaymentSchema = z.object({
  invoiceId: z.string().uuid(),
  supplierId: z.string().uuid(),
  purchaseOrderId: z.string().uuid(),
  paymentDate: z.string().datetime({ offset: true }).or(z.string().date()),
  amount: z.number().positive(),
  paymentMode: z.enum(["BANK_TRANSFER", "CHEQUE", "UPI", "DEMAND_DRAFT", "CASH"]),
  referenceNumber: z.string().max(50).optional(),
  bankName: z.string().max(100).optional(),
  remarks: z.string().max(500).optional(),
});

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const invoiceId = req.nextUrl.searchParams.get("invoiceId") || undefined;
  const supplierId = req.nextUrl.searchParams.get("supplierId") || undefined;

  if (invoiceId) {
    const payments = await procurementRepository.findPaymentsByInvoice(invoiceId);
    return jsonOk(payments, undefined, undefined, requestId);
  }
  if (supplierId) {
    const payments = await procurementRepository.findPaymentsBySupplier(ctx.companyId, supplierId);
    return jsonOk(payments, undefined, undefined, requestId);
  }
  return jsonOk([], undefined, undefined, requestId);
});

export const POST = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const body = await req.json();
  const validated = RecordPaymentSchema.parse(body);
  const payment = await procurementService.recordPayment(validated, ctx);
  return jsonCreated(payment, undefined, requestId);
});
