// POST /api/v1/procurement/rfqs/:id/award
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const AwardSchema = z.object({
  supplierId: z.string().uuid(),
  awardNotes: z.string().max(500).optional(),
});

export const POST = createRouteHandler(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const { id } = await params as { id: string };
  const body = await req.json();
  const { supplierId, awardNotes } = AwardSchema.parse(body);
  const rfq = await procurementService.awardRfq({ rfqId: id, supplierId, awardNotes }, ctx);
  return jsonOk(rfq, undefined, undefined, requestId);
});
