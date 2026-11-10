// ==============================================================================
// GET /api/v1/files
// ==============================================================================

import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { fileService } from "@/server/modules/file/file.service";
import { QueryDocumentsSchema } from "@/server/modules/file/file.types";

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const filters = QueryDocumentsSchema.parse(Object.fromEntries(req.nextUrl.searchParams.entries()));

  const { data, meta } = await fileService.listDocuments(ctx.companyId, filters, ctx);
  return jsonOk(data, meta, undefined, requestId);
});
