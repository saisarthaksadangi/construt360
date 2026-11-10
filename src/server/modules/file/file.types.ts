// ==============================================================================
// FILE MANAGEMENT MODULE TYPES & SCHEMAS
// ==============================================================================

import { z } from "zod";
import { PaginationQuerySchema } from "../../core/response/pagination";

export const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/vnd.ms-excel",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/zip",
  "application/acad",
  "application/x-dwg",
  "image/vnd.dwg",
  "model/ifc",
  "text/csv",
  "application/vnd.ms-powerpoint",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
] as const;

export const MAX_FILE_SIZE_BYTES = 100 * 1024 * 1024; // 100 MB

export const DocumentCategoryEnum = z.enum([
  "PROJECT_DOCUMENT",
  "SITE_DOCUMENT",
  "EMPLOYEE_DOCUMENT",
  "CONTRACTOR_AGREEMENT",
  "SUPPLIER_DOCUMENT",
  "PURCHASE_ORDER",
  "INVOICE",
  "BOQ",
  "QUALITY_REPORT",
  "ARCHITECTURAL_DRAWING",
  "STRUCTURAL_DRAWING",
  "BIM_MODEL",
  "CONTRACT",
  "PERMIT",
  "SAFETY_CERTIFICATE",
  "INVOICE_COPY",
  "OTHER",
]);

export const InitiateUploadSchema = z.object({
  category: DocumentCategoryEnum.default("OTHER"),
  documentCode: z.string().trim().min(2).max(100),
  title: z.string().trim().min(2).max(255),
  description: z.string().max(1000).optional(),
  fileName: z.string().trim().min(1).max(255).refine((v) => !/[\\/\u0000-\u001f]/.test(v), "File name must not contain path separators"),
  fileSizeBytes: z.number().int().positive().max(MAX_FILE_SIZE_BYTES, "Maximum file upload limit is 100MB"),
  mimeType: z.string().refine((val) => ALLOWED_MIME_TYPES.includes(val as (typeof ALLOWED_MIME_TYPES)[number]), {
    message: "Unsupported file type",
  }),
  checksumSha256: z.string().regex(/^[a-fA-F0-9]{64}$/, { message: "Checksum must be 64-character SHA-256 hex string" }),
  projectId: z.string().uuid().optional(),
  siteId: z.string().uuid().optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(20).default([]),
  entityType: z.enum(["EMPLOYEE", "CONTRACTOR", "SUPPLIER", "PURCHASE_ORDER", "INVOICE"]).optional(),
  entityId: z.string().uuid().optional(),
  expiresAt: z.coerce.date().optional(),
  drawingNumber: z.string().trim().max(100).optional(),
  revision: z.string().trim().max(30).optional(),
  issueDate: z.coerce.date().optional(),
  supersedesDocumentId: z.string().uuid().optional(),
}).superRefine((file, ctx) => {
  const extension = file.fileName.toLowerCase().split(".").pop();
  const extensions: Record<string, string[]> = {
    pdf: ["application/pdf"], jpg: ["image/jpeg"], jpeg: ["image/jpeg"], png: ["image/png"], webp: ["image/webp"],
    xls: ["application/vnd.ms-excel"], xlsx: ["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "application/vnd.ms-excel"],
    doc: ["application/msword"], docx: ["application/vnd.openxmlformats-officedocument.wordprocessingml.document"], zip: ["application/zip"],
    dwg: ["application/acad", "application/x-dwg", "image/vnd.dwg"], ifc: ["model/ifc"], csv: ["text/csv"],
    ppt: ["application/vnd.ms-powerpoint"], pptx: ["application/vnd.openxmlformats-officedocument.presentationml.presentation"],
  };
  if (!extension || !extensions[extension]?.includes(file.mimeType)) ctx.addIssue({ code: "custom", path: ["mimeType"], message: "File extension and content type do not match or are not supported" });
  if (file.siteId && !file.projectId) ctx.addIssue({ code: "custom", path: ["projectId"], message: "Site documents must also include a project" });
  if (file.category.includes("DRAWING") && !file.drawingNumber) ctx.addIssue({ code: "custom", path: ["drawingNumber"], message: "Drawing number is required for drawings" });
});

export type InitiateUploadInput = z.infer<typeof InitiateUploadSchema>;

export const CreateVersionSchema = z.object({
  fileName: z.string().trim().min(1).max(255).refine((v) => !/[\\/\u0000-\u001f]/.test(v)),
  fileSizeBytes: z.number().int().positive().max(MAX_FILE_SIZE_BYTES),
  checksumSha256: z.string().regex(/^[a-fA-F0-9]{64}$/),
  changeSummary: z.string().max(1000).optional(),
  mimeType: z.string().refine((val) => ALLOWED_MIME_TYPES.includes(val as (typeof ALLOWED_MIME_TYPES)[number])),
}).superRefine((file, ctx) => {
  const ext = file.fileName.toLowerCase().split(".").pop();
  const valid: Record<string, string[]> = { pdf:["application/pdf"], jpg:["image/jpeg"], jpeg:["image/jpeg"], png:["image/png"], webp:["image/webp"], xls:["application/vnd.ms-excel"], xlsx:["application/vnd.openxmlformats-officedocument.spreadsheetml.sheet","application/vnd.ms-excel"], doc:["application/msword"], docx:["application/vnd.openxmlformats-officedocument.wordprocessingml.document"], zip:["application/zip"], dwg:["application/acad","application/x-dwg","image/vnd.dwg"], ifc:["model/ifc"], csv:["text/csv"], ppt:["application/vnd.ms-powerpoint"], pptx:["application/vnd.openxmlformats-officedocument.presentationml.presentation"] };
  if (!ext || !valid[ext]?.includes(file.mimeType)) ctx.addIssue({ code: "custom", path: ["mimeType"], message: "File extension and content type do not match or are not supported" });
});

export type CreateVersionInput = z.infer<typeof CreateVersionSchema>;

export const QueryDocumentsSchema = PaginationQuerySchema.extend({
  category: DocumentCategoryEnum.optional(),
  projectId: z.string().uuid().optional(),
  siteId: z.string().uuid().optional(),
  search: z.string().max(200).optional(),
  entityType: z.enum(["EMPLOYEE", "CONTRACTOR", "SUPPLIER", "PURCHASE_ORDER", "INVOICE"]).optional(),
  includeArchived: z.coerce.boolean().default(false),
  expiredOnly: z.coerce.boolean().default(false),
  drawingNumber: z.string().max(100).optional(),
});

export type QueryDocumentsParams = z.infer<typeof QueryDocumentsSchema>;
