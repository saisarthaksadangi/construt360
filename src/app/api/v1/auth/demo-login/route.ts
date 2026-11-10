import { z } from "zod";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { authService } from "@/server/modules/auth/auth.service";

export const POST = createRouteHandler(async (req, { requestId }) => {
  const { email } = z.object({ email: z.string().trim().email() }).parse(await req.json());
  const result = await authService.quickDemoLogin(email, {
    ipAddress: req.headers.get("x-forwarded-for")?.split(",")[0] || req.headers.get("x-real-ip") || undefined,
    userAgent: req.headers.get("user-agent") || undefined,
  });
  const response = jsonOk({ signedIn: true, user: result.user }, undefined, undefined, requestId);
  if (result.cookieConfig) response.cookies.set({ ...result.cookieConfig, maxAge: result.cookieConfig.maxAge });
  return response;
}, { enableCsrf: false });
