// GET  /api/v1/procurement/invoices — list
// POST /api/v1/procurement/invoices — create supplier invoice
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const InvoiceItemSchema = z.object({
  grnItemId: z.string().uuid().optional(),
  poItemId: z.string().uuid().optional(),
  materialId: z.string().uuid().optional(),
  description: z.string().min(2).max(300),
  hsnCode: z.string().max(10).optional(),
  quantity: z.number().positive(),
  unit: z.string().min(1),
  unitRate: z.number().nonnegative(),
  taxPercent: z.number().min(0).max(100),
  cgstAmount: z.number().nonnegative().optional(),
  sgstAmount: z.number().nonnegative().optional(),
  igstAmount: z.number().nonnegative().optional(),
});

const CreateInvoiceSchema = z.object({
  purchaseOrderId: z.string().uuid(),
  supplierId: z.string().uuid(),
  linkedGrnIds: z.array(z.string().uuid()).min(1),
  invoiceNumber: z.string().min(2).max(50),
  invoiceDate: z.string().datetime({ offset: true }).or(z.string().date()),
  dueDate: z.string().datetime({ offset: true }).or(z.string().date()),
  tdsAmount: z.number().nonnegative().optional(),
  retentionAmount: z.number().nonnegative().optional(),
  deductionRemarks: z.string().max(500).optional(),
  items: z.array(InvoiceItemSchema).min(1),
});

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const purchaseOrderId = req.nextUrl.searchParams.get("purchaseOrderId") || undefined;
  const supplierId = req.nextUrl.searchParams.get("supplierId") || undefined;
  const status = (req.nextUrl.searchParams.get("status") as any) || undefined;

  const invoices = await procurementService.listInvoices(ctx, {
    purchaseOrderId,
    supplierId,
    status,
  });
  return jsonOk(invoices, undefined, undefined, requestId);
});

export const POST = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const body = await req.json();
  const validated = CreateInvoiceSchema.parse(body);
  const invoice = await procurementService.createSupplierInvoice(validated, ctx);
  return jsonCreated(invoice, undefined, requestId);
});
