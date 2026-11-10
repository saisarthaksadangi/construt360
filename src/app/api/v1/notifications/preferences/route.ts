import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { notificationService } from "@/server/modules/notification/notification.service";
import { NOTIFICATION_CATEGORIES } from "@/server/modules/notification/notification.types";

const PreferenceSchema = z.object({ categories: z.record(z.enum(NOTIFICATION_CATEGORIES), z.object({ inApp: z.boolean(), email: z.boolean(), push: z.boolean() })) });

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req); const preferences = await notificationService.getPreferences(ctx);
  return jsonOk(preferences, undefined, undefined, requestId);
});
export const PUT = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req); const { categories } = PreferenceSchema.parse(await req.json());
  const preferences = await notificationService.updatePreferences(ctx, categories);
  return jsonOk(preferences, undefined, undefined, requestId);
});
