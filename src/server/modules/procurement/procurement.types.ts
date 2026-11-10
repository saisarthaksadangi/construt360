// ==============================================================================
// CONSTRUCT360 PROCUREMENT MODULE — INPUT / OUTPUT TYPES
// ==============================================================================

import type {
  DbGoodsReceiptNote,
  DbPurchaseOrder,
  DbPurchaseRequisition,
  DbQuotation,
  DbRfq,
  DbSupplier,
  DbSupplierInvoice,
  DbSupplierPerformance,
  GrnStatus,
  PaymentTermsType,
  PoStatus,
  PurchaseRequisitionStatus,
  QuotationStatus,
  RfqStatus,
  SupplierCategory,
  SupplierInvoiceStatus,
} from "../../db/types";

// ─── Supplier ────────────────────────────────────────────────────────────────

export interface CreateSupplierInput {
  name: string;
  legalName?: string;
  contactPerson: string;
  email: string;
  phone: string;
  altPhone?: string;
  website?: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  country?: string;
  postalCode: string;
  gstin?: string;
  panNumber?: string;
  bankAccountNumber?: string;
  bankIfsc?: string;
  bankName?: string;
  bankBranch?: string;
  categories: SupplierCategory[];
  materialCategories?: string[];
  paymentTerms: PaymentTermsType;
  paymentTermsDays?: number;
  creditLimit?: number;
  notes?: string;
}

export interface UpdateSupplierInput extends Partial<CreateSupplierInput> {
  isActive?: boolean;
  isApproved?: boolean;
}

export interface QuerySuppliersParams {
  search?: string;
  category?: SupplierCategory;
  isApproved?: boolean;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export interface SupplierWithStats extends DbSupplier {
  openPoCount: number;
  openPoValue: number;
  pendingInvoiceValue: number;
  lastOrderDate?: Date;
  performanceSummary?: {
    overallScore: number;
    deliveryReliabilityScore: number;
    qualityAcceptanceScore: number;
    rejectionRatePercent: number;
  };
}

// ─── Purchase Requisition ────────────────────────────────────────────────────

export interface CreateRequisitionInput {
  projectId: string;
  siteId?: string;
  title: string;
  priority?: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  requiredByDate: string; // ISO date
  justification?: string;
  items: Array<{
    materialId: string;
    requiredQuantity: number;
    unit: string;
    estimatedUnitRate?: number;
    requiredByDate: string;
    remarks?: string;
  }>;
}

export interface ApproveRequisitionInput {
  requisitionId: string;
  tier: 1 | 2;
  action: "APPROVED" | "REJECTED";
  comments?: string;
}

export interface QueryRequisitionsParams {
  projectId?: string;
  siteId?: string;
  status?: PurchaseRequisitionStatus;
  priority?: string;
  page?: number;
  limit?: number;
}

// ─── RFQ ─────────────────────────────────────────────────────────────────────

export interface CreateRfqInput {
  projectId: string;
  requisitionId?: string;
  title: string;
  description?: string;
  responseDeadline: string; // ISO date
  deliveryAddress: string;
  paymentTerms: PaymentTermsType;
  termsAndConditions?: string;
  supplierIds: string[];
  items: Array<{
    materialId: string;
    requiredQuantity: number;
    unit: string;
    estimatedUnitRate?: number;
    requiredByDate: string;
    remarks?: string;
  }>;
}

export interface AwardRfqInput {
  rfqId: string;
  supplierId: string;
  awardNotes?: string;
}

// ─── Quotation ───────────────────────────────────────────────────────────────

export interface CreateQuotationInput {
  rfqId: string;
  supplierId: string;
  quotationNumber: string;
  quotationDate: string;
  validUntil: string;
  deliveryDays: number;
  paymentTerms: PaymentTermsType;
  deliveryTerms?: string;
  technicalRemarks?: string;
  commercialRemarks?: string;
  items: Array<{
    materialId: string;
    offeredQuantity: number;
    unit: string;
    unitRate: number;
    taxPercent: number;
    discountPercent?: number;
    leadTimeDays?: number;
    make?: string;
    remarks?: string;
  }>;
}

export interface QuotationComparisonRow {
  materialId: string;
  materialName: string;
  materialCode: string;
  unit: string;
  requiredQuantity: number;
  offers: Array<{
    supplierId: string;
    supplierName: string;
    quotationId: string;
    unitRate: number;
    taxPercent: number;
    lineTotal: number;
    leadTimeDays?: number;
    make?: string;
    isLowest: boolean;
  }>;
}

export interface QuotationComparisonResult {
  rfqId: string;
  rfqTitle: string;
  rows: QuotationComparisonRow[];
  quotationSummaries: Array<{
    quotationId: string;
    supplierId: string;
    supplierName: string;
    totalAmount: number;
    deliveryDays: number;
    paymentTerms: string;
    status: QuotationStatus;
  }>;
  recommendedSupplierId?: string;
  recommendationReason?: string;
}

// ─── Purchase Order ──────────────────────────────────────────────────────────

export interface CreatePurchaseOrderInput {
  projectId: string;
  siteId?: string;
  supplierId: string;
  requisitionId?: string;
  rfqId?: string;
  quotationId?: string;
  expectedDeliveryDate: string;
  deliveryAddress: string;
  deliveryTerms?: string;
  paymentTerms: PaymentTermsType;
  paymentTermsDays?: number;
  specialInstructions?: string;
  termsAndConditions?: string;
  otherCharges?: number;
  items: Array<{
    materialId: string;
    orderedQuantity: number;
    unitPrice: number;
    taxPercent: number;
    discountPercent?: number;
    deliveryDate?: string;
    make?: string;
    specifications?: string;
    remarks?: string;
  }>;
}

export interface ApprovePurchaseOrderInput {
  purchaseOrderId: string;
  action: "APPROVED" | "REJECTED" | "SENT_BACK";
  comments?: string;
}

export interface PurchaseOrderWithDetails extends DbPurchaseOrder {
  supplierName: string;
  projectName: string;
  grnCount: number;
  invoiceCount: number;
  totalPaid: number;
  balanceDue: number;
}

export interface QueryPurchaseOrdersParams {
  projectId?: string;
  supplierId?: string;
  status?: PoStatus;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

// ─── Goods Receipt Note ──────────────────────────────────────────────────────

export interface CreateGrnInput {
  purchaseOrderId: string;
  warehouseId: string;
  grnDate: string;
  supplierChallanNumber?: string;
  supplierChallanDate?: string;
  vehicleNumber?: string;
  transporterName?: string;
  remarks?: string;
  items: Array<{
    poItemId: string;
    materialId: string;
    deliveredQuantity: number;
    acceptedQuantity: number;
    rejectedQuantity: number;
    batchNumber?: string;
    qualityInspectionResult?: "PASS" | "FAIL" | "CONDITIONAL_PASS";
    qualityRemarks?: string;
    rejectionReason?: string;
  }>;
}

export interface UpdateGrnQualityInput {
  grnId: string;
  qualityInspectorId: string;
  overallQualityResult: "PASS" | "FAIL" | "CONDITIONAL_PASS";
  qualityCertificateUrl?: string;
  itemResults: Array<{
    grnItemId: string;
    result: "PASS" | "FAIL" | "CONDITIONAL_PASS";
    remarks?: string;
  }>;
}

export interface GrnWithDetails extends DbGoodsReceiptNote {
  poNumber: string;
  supplierName: string;
  projectName: string;
}

// ─── Supplier Invoice ────────────────────────────────────────────────────────

export interface CreateSupplierInvoiceInput {
  purchaseOrderId: string;
  supplierId: string;
  linkedGrnIds: string[];
  invoiceNumber: string;
  invoiceDate: string;
  dueDate: string;
  tdsAmount?: number;
  retentionAmount?: number;
  deductionRemarks?: string;
  items: Array<{
    grnItemId?: string;
    poItemId?: string;
    materialId?: string;
    description: string;
    hsnCode?: string;
    quantity: number;
    unit: string;
    unitRate: number;
    taxPercent: number;
    cgstAmount?: number;
    sgstAmount?: number;
    igstAmount?: number;
  }>;
}

export interface VerifyInvoiceInput {
  invoiceId: string;
  action: "VERIFIED" | "DISPUTED";
  notes?: string;
}

export interface ApproveInvoiceInput {
  invoiceId: string;
  action: "APPROVED" | "REJECTED";
  comments?: string;
}

export interface InvoiceWithDetails extends DbSupplierInvoice {
  supplierName: string;
  poNumber: string;
  projectName?: string;
}

// ─── Procurement Payment ─────────────────────────────────────────────────────

export interface RecordProcurementPaymentInput {
  invoiceId: string;
  supplierId: string;
  purchaseOrderId: string;
  paymentDate: string;
  amount: number;
  paymentMode: "BANK_TRANSFER" | "CHEQUE" | "UPI" | "DEMAND_DRAFT" | "CASH";
  referenceNumber?: string;
  bankName?: string;
  remarks?: string;
}

// ─── Dashboard ───────────────────────────────────────────────────────────────

export interface ProcurementDashboardData {
  // KPI cards
  activeSuppliersCount: number;
  openPoCount: number;
  openPoValue: number;
  pendingApprovalsCount: number;
  pendingGrnsCount: number;
  overdueInvoicesCount: number;
  overdueInvoiceValue: number;
  // Spend analytics
  totalSpendMtd: number;
  totalSpendYtd: number;
  spendByCategoryMtd: Array<{ category: string; amount: number }>;
  // Recent activity
  recentPos: PurchaseOrderWithDetails[];
  pendingRequisitions: DbPurchaseRequisition[];
  upcomingDeliveries: PurchaseOrderWithDetails[];
  // Supplier health
  topSuppliersBySpend: Array<{
    supplierId: string;
    supplierName: string;
    totalSpend: number;
    poCount: number;
    rating: number;
  }>;
}
