import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { requireAuth } from "@/server/auth/guards";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { answerCompanyQuestion } from "@/server/modules/analytics/analytics";
export const POST=createRouteHandler(async(req,{requestId})=>{const ctx=await resolveSecurityContext(req);requireAuth(ctx);const {question}=z.object({question:z.string().trim().min(3).max(1000)}).parse(await req.json());return jsonOk(answerCompanyQuestion(ctx,question),undefined,undefined,requestId);});
