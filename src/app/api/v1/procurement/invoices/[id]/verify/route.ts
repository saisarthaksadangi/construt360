// POST /api/v1/procurement/invoices/:id/verify
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const VerifySchema = z.object({
  action: z.enum(["VERIFIED", "DISPUTED"]),
  notes: z.string().max(500).optional(),
});

export const POST = createRouteHandler(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const { id } = await params as { id: string };
  const body = await req.json();
  const { action, notes } = VerifySchema.parse(body);
  const invoice = await procurementService.verifyInvoice({ invoiceId: id, action, notes }, ctx);
  return jsonOk(invoice, undefined, undefined, requestId);
});
