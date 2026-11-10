// GET  /api/v1/procurement/suppliers/:id  — get with full detail
// PATCH /api/v1/procurement/suppliers/:id — update
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonOk } from "@/server/core/response/api-response";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const UpdateSupplierSchema = z.object({
  name: z.string().min(2).max(200).optional(),
  legalName: z.string().max(200).optional(),
  contactPerson: z.string().min(2).max(100).optional(),
  email: z.string().email().optional(),
  phone: z.string().min(7).max(20).optional(),
  gstin: z.string().optional(),
  panNumber: z.string().optional(),
  bankAccountNumber: z.string().max(30).optional(),
  bankIfsc: z.string().max(15).optional(),
  bankName: z.string().max(100).optional(),
  paymentTerms: z.enum([
    "IMMEDIATE", "NET_7", "NET_15", "NET_30", "NET_45", "NET_60", "NET_90",
    "ADVANCE_50_BALANCE_ON_DELIVERY", "ADVANCE_100", "CUSTOM",
  ]).optional(),
  paymentTermsDays: z.number().int().nonnegative().optional(),
  creditLimit: z.number().nonnegative().optional(),
  isActive: z.boolean().optional(),
  isApproved: z.boolean().optional(),
  notes: z.string().max(1000).optional(),
});

export const GET = createRouteHandler(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const { id } = await params as { id: string };
  const supplier = await procurementService.getSupplier(id, ctx);
  return jsonOk(supplier, undefined, undefined, requestId);
});

export const PATCH = createRouteHandler(async (req, { params, requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const { id } = await params as { id: string };
  const body = await req.json();
  const validated = UpdateSupplierSchema.parse(body);
  const supplier = await procurementService.updateSupplier(id, validated, ctx);
  return jsonOk(supplier, undefined, undefined, requestId);
});
