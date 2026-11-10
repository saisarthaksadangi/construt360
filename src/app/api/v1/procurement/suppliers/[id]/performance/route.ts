// GET /api/v1/procurement/suppliers/:id/performance
import { resolveSecurityContext } from "@/server/auth/context";
import { requireAuth } from "@/server/auth/guards";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { procurementRepository } from "@/server/modules/procurement/procurement.repository";

export const GET = createRouteHandler(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  requireAuth(ctx);
  const { id } = await params as { id: string };
  const performance = await procurementRepository.findSupplierPerformance(id);
  return jsonOk(performance, undefined, undefined, requestId);
});
