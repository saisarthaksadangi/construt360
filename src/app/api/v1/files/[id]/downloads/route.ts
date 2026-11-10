import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { fileService } from "@/server/modules/file/file.service";

export const GET = createRouteHandler<{ id: string }>(async (req,{params,requestId})=>{
  const ctx=await resolveSecurityContext(req);const events=await fileService.listDownloads(params.id,ctx.companyId,ctx);
  return jsonOk(events,undefined,undefined,requestId);
});
