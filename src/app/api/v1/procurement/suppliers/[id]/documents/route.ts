// GET /api/v1/procurement/suppliers/:id/documents
import { resolveSecurityContext } from "@/server/auth/context";
import { requireAuth } from "@/server/auth/guards";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { procurementRepository } from "@/server/modules/procurement/procurement.repository";

export const GET = createRouteHandler(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  requireAuth(ctx);
  const { id } = await params as { id: string };
  const documents = await procurementRepository.findSupplierDocuments(id);
  return jsonOk(documents, undefined, undefined, requestId);
});
