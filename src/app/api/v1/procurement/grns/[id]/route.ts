// GET /api/v1/procurement/grns/:id
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { NotFoundError } from "@/server/core/errors/app-error";
import { procurementRepository } from "@/server/modules/procurement/procurement.repository";

export const GET = createRouteHandler(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const { id } = await params as { id: string };
  const grn = await procurementRepository.findGrnById(id);
  if (!grn) throw new NotFoundError("GRN", id);
  return jsonOk(grn, undefined, undefined, requestId);
});
