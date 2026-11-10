import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { fileService } from "@/server/modules/file/file.service";

export const POST = createRouteHandler<{ id: string }>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req); const { decision } = z.object({ decision: z.enum(["APPROVED", "REJECTED"]) }).parse(await req.json());
  const document = await fileService.setApproval(params.id, ctx.companyId, decision, ctx);
  return jsonOk(document, undefined, undefined, requestId);
});
