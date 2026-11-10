import { NextResponse } from "next/server";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { demoAccounts } from "@/shared/demo-accounts";

export const GET = createRouteHandler(async (_request, { requestId }) => {
  // The isolated demo deployment may publish account labels, never credentials.
  if (process.env.NODE_ENV === "production" || process.env.DEMO_MODE !== "true" || process.env.DEMO_PUBLIC_LOGIN !== "true" || !process.env.DEMO_DEFAULT_PASSWORD) {
    return NextResponse.json({ success: false, error: { message: "Not found" } }, { status: 404, headers: { "cache-control": "no-store" } });
  }

  return jsonOk({ accounts: demoAccounts }, undefined, undefined, requestId);
}, { enableCsrf: false });
