// POST /api/v1/procurement/requisitions/:id/approve
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const ApproveSchema = z.object({
  tier: z.union([z.literal(1), z.literal(2)]),
  action: z.enum(["APPROVED", "REJECTED"]),
  comments: z.string().max(500).optional(),
});

export const POST = createRouteHandler(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const { id } = await params as { id: string };
  const body = await req.json();
  const validated = ApproveSchema.parse(body);
  const result = await procurementService.approveRequisition(
    { requisitionId: id, ...validated },
    ctx
  );
  return jsonOk(result, undefined, undefined, requestId);
});
