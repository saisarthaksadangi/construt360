import { NextResponse } from "next/server";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { demoAccounts } from "@/shared/demo-accounts";

export const GET = createRouteHandler(async (_request, { requestId }) => {
  // This endpoint intentionally publishes a shared demo credential only when
  // both flags opt the isolated demo deployment into public role exploration.
  if (process.env.NODE_ENV === "production" || process.env.DEMO_MODE !== "true" || process.env.DEMO_PUBLIC_LOGIN !== "true" || !process.env.DEMO_DEFAULT_PASSWORD) {
    return NextResponse.json({ success: false, error: { message: "Not found" } }, { status: 404, headers: { "cache-control": "no-store" } });
  }

  return jsonOk({ accounts: demoAccounts, password: process.env.DEMO_DEFAULT_PASSWORD }, undefined, undefined, requestId);
}, { enableCsrf: false });
