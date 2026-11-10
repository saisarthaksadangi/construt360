// POST /api/v1/procurement/invoices/:id/approve
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const ApproveInvoiceSchema = z.object({
  action: z.enum(["APPROVED", "REJECTED"]),
  comments: z.string().max(500).optional(),
});

export const POST = createRouteHandler(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const { id } = await params as { id: string };
  const body = await req.json();
  const { action, comments } = ApproveInvoiceSchema.parse(body);
  const invoice = await procurementService.approveInvoice(
    { invoiceId: id, action, comments },
    ctx
  );
  return jsonOk(invoice, undefined, undefined, requestId);
});
