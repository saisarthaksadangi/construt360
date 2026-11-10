import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { fileService } from "@/server/modules/file/file.service";
import { CreateVersionSchema } from "@/server/modules/file/file.types";

export const GET = createRouteHandler<{ id: string }>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req); const versions = await fileService.listVersions(params.id, ctx.companyId, ctx);
  return jsonOk(versions, undefined, undefined, requestId);
});
export const POST = createRouteHandler<{ id: string }>(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req); const input = CreateVersionSchema.parse(await req.json());
  const result = await fileService.createVersion(params.id, ctx.companyId, input, ctx);
  return jsonCreated(result, undefined, requestId);
});
