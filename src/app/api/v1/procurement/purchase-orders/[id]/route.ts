// GET /api/v1/procurement/purchase-orders/:id — detail with GRNs, invoices, payments
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";

export const GET = createRouteHandler(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const { id } = await params as { id: string };
  const po = await procurementService.getPurchaseOrder(id, ctx);
  return jsonOk(po, undefined, undefined, requestId);
});
