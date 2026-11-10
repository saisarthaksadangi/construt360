// ==============================================================================
// GET /api/v1/files/[id]/download
// Emits Authorized Temporary Pre-Signed File Retrieval URL
// ==============================================================================

import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { fileService } from "@/server/modules/file/file.service";

interface RouteParams {
  id: string;
}

export const GET = createRouteHandler<RouteParams>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const rawVersion = req.nextUrl.searchParams.get("version");
  const version = rawVersion ? Number(rawVersion) : undefined;
  const inline = req.nextUrl.searchParams.get("inline") === "true";
  const result = await fileService.getDownloadUrl(params.id, ctx.companyId, ctx, version, inline);
  return jsonOk(result, undefined, undefined, requestId);
});
