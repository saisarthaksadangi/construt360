// GET /api/v1/procurement/suppliers  — list
// POST /api/v1/procurement/suppliers — create
import { z } from "zod";
import { resolveSecurityContext } from "@/server/auth/context";
import { createRouteHandler } from "@/server/core/http/route-handler";
import { jsonCreated, jsonOk } from "@/server/core/response/api-response";
import { parsePaginationParams } from "@/server/core/response/pagination";
import { procurementService } from "@/server/modules/procurement/procurement.service";

const SupplierCategories = z.enum([
  "CEMENT_CONCRETE", "STEEL_METAL", "AGGREGATES_SAND", "BRICKS_BLOCKS",
  "ELECTRICAL", "PLUMBING_SANITARY", "FINISHING_MATERIALS", "TIMBER_FORMWORK",
  "CHEMICALS_ADMIXTURES", "SAFETY_PPE", "EQUIPMENT_HIRE", "GENERAL_TRADE", "OTHER",
]);

const PaymentTermsEnum = z.enum([
  "IMMEDIATE", "NET_7", "NET_15", "NET_30", "NET_45", "NET_60", "NET_90",
  "ADVANCE_50_BALANCE_ON_DELIVERY", "ADVANCE_100", "CUSTOM",
]);

const CreateSupplierSchema = z.object({
  name: z.string().min(2).max(200),
  legalName: z.string().max(200).optional(),
  contactPerson: z.string().min(2).max(100),
  email: z.string().email(),
  phone: z.string().min(7).max(20),
  altPhone: z.string().max(20).optional(),
  website: z.string().url().optional(),
  addressLine1: z.string().min(3).max(200),
  addressLine2: z.string().max(200).optional(),
  city: z.string().min(2).max(100),
  state: z.string().min(2).max(100),
  country: z.string().max(60).optional(),
  postalCode: z.string().min(4).max(10),
  gstin: z.string().regex(/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/, "Invalid GSTIN format").optional(),
  panNumber: z.string().regex(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, "Invalid PAN format").optional(),
  bankAccountNumber: z.string().max(30).optional(),
  bankIfsc: z.string().regex(/^[A-Z]{4}0[A-Z0-9]{6}$/, "Invalid IFSC format").optional(),
  bankName: z.string().max(100).optional(),
  bankBranch: z.string().max(100).optional(),
  categories: z.array(SupplierCategories).min(1),
  materialCategories: z.array(z.string()).optional(),
  paymentTerms: PaymentTermsEnum,
  paymentTermsDays: z.number().int().nonnegative().optional(),
  creditLimit: z.number().nonnegative().optional(),
  notes: z.string().max(1000).optional(),
});

export const GET = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const pagination = parsePaginationParams(req.nextUrl);
  const search = req.nextUrl.searchParams.get("search") || undefined;
  const category = (req.nextUrl.searchParams.get("category") as any) || undefined;
  const isApproved = req.nextUrl.searchParams.has("isApproved")
    ? req.nextUrl.searchParams.get("isApproved") === "true"
    : undefined;
  const isActive = req.nextUrl.searchParams.has("isActive")
    ? req.nextUrl.searchParams.get("isActive") === "true"
    : true;

  const { data, meta } = await procurementService.listSuppliers(ctx, {
    ...pagination,
    search,
    category,
    isApproved,
    isActive,
  });
  return jsonOk(data, meta, undefined, requestId);
});

export const POST = createRouteHandler(async (req, { requestId }) => {
  const ctx = await resolveSecurityContext(req);
  const body = await req.json();
  const validated = CreateSupplierSchema.parse(body);
  const supplier = await procurementService.createSupplier(validated, ctx);
  return jsonCreated(supplier, undefined, requestId);
});
