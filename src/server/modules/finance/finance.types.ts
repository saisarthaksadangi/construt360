// ==============================================================================
// CONSTRUCT360 FINANCE MODULE — INPUT / OUTPUT TYPES
// ==============================================================================

import type {
  BankAccountType,
  ClientInvoiceStatus,
  ContractorAgreementType,
  DbBankAccount,
  DbClientInvoice,
  DbContractorWorkOrder,
  DbExpense,
  DbPaymentVoucher,
  DbPayrollRun,
  DbPayslip,
  DbProjectFinanceSummary,
  DbReversal,
  DbStatutoryPayrollConfig,
  DbTaxRate,
  ExpenseCategory,
  ExpenseStatus,
  PayrollRunStatus,
  ReversalReason,
  WageType,
  WorkOrderStatus,
} from "../../db/types";
import type { PaginationMeta } from "../../core/response/pagination";

/** Versioned payroll compliance data is supplied by an authorized, validated
 * configuration. Statutory rates are deliberately not hard-coded here. */
export type ComplianceAppliesTo = "PAYROLL" | "EXPENSE" | "PURCHASE" | "INVOICE";
export type SupplyScope = "ANY" | "GOODS" | "SERVICES";
export interface ComplianceComponent {
  code: string;
  name: string;
  kind: "STATUTORY_EMPLOYEE" | "STATUTORY_EMPLOYER";
  basis: "TAXABLE" | "GROSS" | "BASIC" | "FIXED";
  appliesTo: ComplianceAppliesTo[];
  supplyScope: SupplyScope;
  ratePercent: string | null;
  flatAmount: string | null;
}
export interface ComplianceVersion {
  id: string;
  code: string;
  versionNumber: number;
  status: "DRAFT" | "VALIDATED" | "ARCHIVED";
  professionallyValidated: boolean;
  components: ComplianceComponent[];
}
export interface TaxLine {
  code: string;
  name: string;
  kind: ComplianceComponent["kind"];
  basis: ComplianceComponent["basis"];
  ratePercent: string | null;
  flatAmount: string | null;
  amount: string;
}

// ─── Tax Config ───────────────────────────────────────────────────────────────

export interface CreateTaxRateInput {
  taxType: DbTaxRate["taxType"];
  taxCode: string;
  description: string;
  ratePercent: number;
  applicableFrom: string; // ISO date
  applicableTo?: string;
  section?: string;
  thresholdAmount?: number;
  validationNote?: string;
}

export interface CreateStatutoryConfigInput {
  configYear: number;
  pfEmployerPercent: number;
  pfEmployeePercent: number;
  pfCeilingMonthly: number;
  esiEmployerPercent: number;
  esiEmployeePercent: number;
  esiWageCeilingMonthly: number;
  professionalTaxSlabs: Array<{ upToMonthlyIncome: number; monthlyTax: number }>;
  lwfEmployerMonthly?: number;
  lwfEmployeeMonthly?: number;
  gratuityMultiplier?: number;
  notes?: string;
}

// ─── Bank Accounts ────────────────────────────────────────────────────────────

export interface CreateBankAccountInput {
  accountName: string;
  accountNumber: string;
  ifscCode: string;
  bankName: string;
  branchName: string;
  accountType: BankAccountType;
  currency?: string;
  overdraftLimit?: number;
  isPrimary?: boolean;
}

export interface UpdateBankAccountInput {
  accountName?: string;
  branchName?: string;
  currentBalance?: number;
  overdraftLimit?: number;
  isActive?: boolean;
  isPrimary?: boolean;
}

// ─── Expenses ─────────────────────────────────────────────────────────────────

export interface ExpenseLineItemInput {
  description: string;
  category: ExpenseCategory;
  amount: number;
  taxAmount?: number;
  taxRateId?: string;
  billNumber?: string;
  billDate?: string;
  vendorName?: string;
  receiptUrl?: string;
}

export interface CreateExpenseInput {
  projectId?: string;
  siteId?: string;
  expenseDate: string;
  purpose: string;
  category: ExpenseCategory;
  currency?: string;
  notes?: string;
  lineItems: ExpenseLineItemInput[];
}

export interface UpdateExpenseInput {
  purpose?: string;
  notes?: string;
  lineItems?: ExpenseLineItemInput[];
}

export interface ApproveExpenseInput {
  expenseId: string;
  tier: 1 | 2;
  action: "APPROVED" | "REJECTED";
  comments?: string;
}

export interface PayExpenseInput {
  expenseId: string;
  paymentMode: "BANK_TRANSFER" | "CASH" | "UPI";
  bankAccountId?: string;
}

export interface QueryExpensesParams {
  projectId?: string;
  claimantUserId?: string;
  status?: ExpenseStatus;
  category?: ExpenseCategory;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

// ─── Payment Vouchers ─────────────────────────────────────────────────────────

export interface CreatePaymentVoucherInput {
  projectId?: string;
  voucherDate: string;
  voucherType: DbPaymentVoucher["voucherType"];
  payeeName: string;
  payeeId?: string;
  payeeType?: DbPaymentVoucher["payeeType"];
  bankAccountId?: string;
  amount: number;
  paymentMode: DbPaymentVoucher["paymentMode"];
  referenceNumber?: string;
  purpose: string;
  referenceType?: string;
  referenceId?: string;
  tdsApplicable?: boolean;
  tdsRateId?: string;
  tdsAmount?: number;
}

export interface QueryVouchersParams {
  projectId?: string;
  voucherType?: DbPaymentVoucher["voucherType"];
  status?: DbPaymentVoucher["status"];
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

// ─── Payroll ──────────────────────────────────────────────────────────────────

export interface InitiatePayrollRunInput {
  projectId?: string;
  periodType: DbPayrollRun["periodType"];
  periodStartDate: string;
  periodEndDate: string;
  periodLabel: string;
  workerType: DbPayrollRun["workerType"];
  statutoryConfigId: string;
  bankAccountId?: string;
  notes?: string;
}

export interface PayrollCalculationResult {
  payrollRunId: string;
  payslips: Array<{
    workerType: "EMPLOYEE" | "LABOURER";
    workerId: string;
    workerName: string;
    workerCode: string;
    wageType: WageType;
    daysPresent: number;
    overtimeHours: number;
    grossEarnings: number;
    totalDeductions: number;
    netPayable: number;
    pfEmployerAmount: number;
    esiEmployerAmount: number;
    warnings: string[];
  }>;
  summary: {
    headcount: number;
    totalGrossAmount: number;
    totalPfEmployee: number;
    totalPfEmployer: number;
    totalEsiEmployee: number;
    totalEsiEmployer: number;
    totalProfessionalTax: number;
    totalNetPayable: number;
  };
}

export interface ApprovePayrollRunInput {
  payrollRunId: string;
  action: "APPROVED" | "REJECTED";
  notes?: string;
}

export interface FinalisePayrollRunInput {
  payrollRunId: string;
  bankAccountId: string;
  paymentMode?: "BANK_TRANSFER" | "CASH";
}

export interface QueryPayrollParams {
  projectId?: string;
  status?: PayrollRunStatus;
  periodYear?: number;
  workerType?: DbPayrollRun["workerType"];
  page?: number;
  limit?: number;
}

export interface QueryPayslipsParams {
  payrollRunId?: string;
  employeeId?: string;
  labourerId?: string;
  workerType?: "EMPLOYEE" | "LABOURER";
  paymentStatus?: DbPayslip["paymentStatus"];
  page?: number;
  limit?: number;
}

// ─── Contractor Bills ─────────────────────────────────────────────────────────

export interface CreateWorkOrderInput {
  contractorId: string;
  projectId: string;
  siteId?: string;
  agreementType: ContractorAgreementType;
  title: string;
  description?: string;
  scopeOfWork: string;
  startDate: string;
  completionDate: string;
  contractValue: number;
  unitRates?: Array<{ description: string; unit: string; rate: number }>;
  advancePaidAmount?: number;
  retentionPercent?: number;
  tdsPercent?: number;
  labourWelfarePercent?: number;
  documentUrl?: string;
}

export interface ContractorBillDetailInput {
  contractorBillId: string;
  measurements: Array<{
    workOrderId: string;
    itemNumber: string;
    description: string;
    unit: string;
    submittedQuantity: number;
    rate: number;
    remarks?: string;
  }>;
}

export interface ReviewContractorBillInput {
  billId: string;
  action: "APPROVED" | "REJECTED";
  measuredQuantities?: Array<{
    measurementSheetId: string;
    measuredQuantity: number;
    approvedQuantity: number;
    remarks?: string;
  }>;
  notes?: string;
}

export interface SettleContractorBillInput {
  billId: string;
  amount: number;
  paymentMode: "BANK_TRANSFER" | "CHEQUE" | "UPI" | "CASH";
  referenceNumber?: string;
  bankAccountId?: string;
  tdsAmount?: number;
  notes?: string;
}

export interface QueryContractorBillsParams {
  contractorId?: string;
  projectId?: string;
  status?: string;
  workOrderId?: string;
  page?: number;
  limit?: number;
}

// ─── Client Invoices ──────────────────────────────────────────────────────────

export interface ClientInvoiceLineItemInput {
  description: string;
  unit?: string;
  quantity: number;
  unitRate: number;
  taxPercent: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  hsnSacCode?: string;
  wbsNodeId?: string;
}

export interface CreateClientInvoiceInput {
  projectId: string;
  invoiceDate: string;
  dueDate: string;
  clientName: string;
  clientGstin?: string;
  clientAddress?: string;
  retentionAmount?: number;
  tdsDeductible?: number;
  termsAndConditions?: string;
  notes?: string;
  lineItems: ClientInvoiceLineItemInput[];
}

export interface RecordReceiptInput {
  invoiceId: string;
  receivedDate: string;
  amount: number;
  mode: string;
  referenceNumber?: string;
}

export interface QueryClientInvoicesParams {
  projectId?: string;
  status?: ClientInvoiceStatus;
  fromDate?: string;
  toDate?: string;
  page?: number;
  limit?: number;
}

// ─── Reversals ────────────────────────────────────────────────────────────────

export interface CreateReversalInput {
  originalEntityType: DbReversal["originalEntityType"];
  originalEntityId: string;
  reason: ReversalReason;
  reasonDetails?: string;
  bankAccountId?: string;
}

// ─── Finance Dashboard ────────────────────────────────────────────────────────

export interface FinanceDashboardData {
  // Revenue
  totalInvoicedMtd: number;
  totalInvoicedYtd: number;
  totalReceivedMtd: number;
  totalReceivedYtd: number;
  // Expenses
  totalExpensesMtd: number;
  totalExpensesYtd: number;
  pendingExpenseApprovals: number;
  // Payables
  totalOutstandingPayables: number;
  totalOverduePayables: number;
  contractorBillsPending: number;
  supplierInvoicesPending: number;
  // Receivables
  totalOutstandingReceivables: number;
  totalOverdueReceivables: number;
  // Payroll
  lastPayrollAmount: number;
  lastPayrollDate?: Date;
  nextPayrollDue?: string;
  // Cash
  totalBankBalance: number;
  // Snapshots
  recentVouchers: DbPaymentVoucher[];
  recentExpenses: DbExpense[];
  pendingApprovalExpenses: DbExpense[];
  // Project Finance
  projectSummaries: DbProjectFinanceSummary[];
  // Top payables
  topContractorPayables: Array<{
    contractorId: string;
    contractorName: string;
    outstanding: number;
    overdueBills: number;
  }>;
  // Cash flow (monthly last 6 months)
  cashFlowTrend: Array<{
    month: string;
    inflows: number;
    outflows: number;
    net: number;
  }>;
}
