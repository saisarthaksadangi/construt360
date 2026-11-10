// POST /api/v1/procurement/grns/:id/quality — record quality inspection
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const QualitySchema = z.object({
  qualityInspectorId: z.string().uuid(),
  overallQualityResult: z.enum(["PASS", "FAIL", "CONDITIONAL_PASS"]),
  qualityCertificateUrl: z.string().url().optional(),
  itemResults: z.array(
    z.object({
      grnItemId: z.string().uuid(),
      result: z.enum(["PASS", "FAIL", "CONDITIONAL_PASS"]),
      remarks: z.string().max(500).optional(),
    })
  ),
});

export const POST = createRouteHandler(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const { id } = await params as { id: string };
  const body = await req.json();
  const validated = QualitySchema.parse(body);
  const grn = await procurementService.recordQualityInspection(
    { grnId: id, ...validated },
    ctx
  );
  return jsonOk(grn, undefined, undefined, requestId);
});
