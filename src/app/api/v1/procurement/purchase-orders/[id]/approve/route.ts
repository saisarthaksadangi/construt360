// POST /api/v1/procurement/purchase-orders/:id/approve
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const ApprovePoSchema = z.object({
  action: z.enum(["APPROVED", "REJECTED", "SENT_BACK"]),
  comments: z.string().max(500).optional(),
});

export const POST = createRouteHandler(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const { id } = await params as { id: string };
  const body = await req.json();
  const { action, comments } = ApprovePoSchema.parse(body);
  const po = await procurementService.approvePurchaseOrder(
    { purchaseOrderId: id, action, comments },
    ctx
  );
  return jsonOk(po, undefined, undefined, requestId);
});
