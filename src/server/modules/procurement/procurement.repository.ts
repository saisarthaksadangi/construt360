// ==============================================================================
// CONSTRUCT360 PROCUREMENT REPOSITORY
// All DataStore read/write operations for the procurement domain
// ==============================================================================

import { randomUUID } from "node:crypto";
import { db } from "../../db/client";
import type {
  DbGoodsReceiptNote,
  DbProcurementApprovalLimit,
  DbProcurementPayment,
  DbPurchaseOrder,
  DbPurchaseRequisition,
  DbQuotation,
  DbRfq,
  DbSupplier,
  DbSupplierDocument,
  DbSupplierInvoice,
  DbSupplierPerformance,
  GrnStatus,
  PoStatus,
  PurchaseRequisitionStatus,
  RfqStatus,
  SupplierInvoiceStatus,
} from "../../db/types";
import type {
  PurchaseOrderWithDetails,
  QueryPurchaseOrdersParams,
  QueryRequisitionsParams,
  QuerySuppliersParams,
  SupplierWithStats,
} from "./procurement.types";

export class ProcurementRepository {
  // ─── Sequence helpers ──────────────────────────────────────────────────────

  public async generateSupplierCode(companyId: string, category: string): Promise<string> {
    const store = db.getStore();
    const prefix = `SUP-${category.slice(0, 3).toUpperCase()}`;
    const existing = Array.from(store.suppliers.values()).filter(
      (s) => s.companyId === companyId && s.supplierCode.startsWith(prefix)
    );
    return `${prefix}-${String(existing.length + 1).padStart(3, "0")}`;
  }

  public async generateRequisitionNumber(companyId: string): Promise<string> {
    const store = db.getStore();
    const year = new Date().getFullYear();
    const count = Array.from(store.purchaseRequisitions.values()).filter(
      (r) => r.companyId === companyId
    ).length;
    return `PR-APEX-${year}-${String(count + 1).padStart(3, "0")}`;
  }

  public async generateRfqNumber(companyId: string): Promise<string> {
    const store = db.getStore();
    const year = new Date().getFullYear();
    const count = Array.from(store.rfqs.values()).filter(
      (r) => r.companyId === companyId
    ).length;
    return `RFQ-APEX-${year}-${String(count + 1).padStart(3, "0")}`;
  }

  public async generatePoNumber(companyId: string): Promise<string> {
    const store = db.getStore();
    const year = new Date().getFullYear();
    const count = Array.from(store.purchaseOrders.values()).filter(
      (p) => p.companyId === companyId
    ).length;
    return `PO-APEX-${year}-${String(count + 1).padStart(3, "0")}`;
  }

  public async generateGrnNumber(companyId: string): Promise<string> {
    const store = db.getStore();
    const year = new Date().getFullYear();
    const count = Array.from(store.goodsReceiptNotes.values()).filter(
      (g) => g.companyId === companyId
    ).length;
    return `GRN-APEX-${year}-${String(count + 1).padStart(3, "0")}`;
  }

  public async generateInvoiceRef(companyId: string): Promise<string> {
    const store = db.getStore();
    const year = new Date().getFullYear();
    const count = Array.from(store.supplierInvoices.values()).filter(
      (i) => i.companyId === companyId
    ).length;
    return `SINV-APEX-${year}-${String(count + 1).padStart(3, "0")}`;
  }

  public async generatePaymentNumber(companyId: string): Promise<string> {
    const store = db.getStore();
    const year = new Date().getFullYear();
    const count = Array.from(store.procurementPayments.values()).filter(
      (p) => p.companyId === companyId
    ).length;
    return `PAY-APEX-${year}-${String(count + 1).padStart(3, "0")}`;
  }

  // ─── Suppliers ─────────────────────────────────────────────────────────────

  public async createSupplier(supplier: DbSupplier): Promise<DbSupplier> {
    const store = db.getStore();
    store.suppliers.set(supplier.id, supplier);
    return supplier;
  }

  public async findSupplierById(id: string): Promise<DbSupplier | null> {
    return db.getStore().suppliers.get(id) ?? null;
  }

  public async updateSupplier(id: string, updates: Partial<DbSupplier>): Promise<DbSupplier | null> {
    return db.transaction(async (store) => {
      const existing = store.suppliers.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...updates, updatedAt: new Date() };
      store.suppliers.set(id, updated);
      return updated;
    });
  }

  public async findSuppliers(
    companyId: string,
    params: QuerySuppliersParams = {}
  ): Promise<{ data: SupplierWithStats[]; total: number }> {
    const store = db.getStore();
    let suppliers = Array.from(store.suppliers.values()).filter(
      (s) => s.companyId === companyId
    );

    if (params.search) {
      const q = params.search.toLowerCase();
      suppliers = suppliers.filter(
        (s) =>
          s.name.toLowerCase().includes(q) ||
          s.supplierCode.toLowerCase().includes(q) ||
          s.contactPerson.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.gstin?.toLowerCase().includes(q)
      );
    }
    if (params.category) {
      suppliers = suppliers.filter((s) => s.categories.includes(params.category!));
    }
    if (params.isApproved !== undefined) {
      suppliers = suppliers.filter((s) => s.isApproved === params.isApproved);
    }
    if (params.isActive !== undefined) {
      suppliers = suppliers.filter((s) => s.isActive === params.isActive);
    }

    const pos = Array.from(store.purchaseOrders.values()).filter(
      (po) => po.companyId === companyId
    );
    const invoices = Array.from(store.supplierInvoices.values()).filter(
      (inv) => inv.companyId === companyId
    );
    const perf = Array.from(store.supplierPerformance.values()).filter(
      (p) => p.companyId === companyId
    );

    const enriched: SupplierWithStats[] = suppliers.map((s) => {
      const supplierPos = pos.filter(
        (po) =>
          po.supplierId === s.id &&
          !["CLOSED", "CANCELLED"].includes(po.status)
      );
      const openPoValue = supplierPos.reduce((sum, po) => sum + po.totalAmount, 0);
      const pendingInvs = invoices.filter(
        (inv) =>
          inv.supplierId === s.id &&
          !["PAID", "CANCELLED"].includes(inv.status)
      );
      const pendingInvoiceValue = pendingInvs.reduce(
        (sum, inv) => sum + inv.balanceDue,
        0
      );
      const lastPo = [...supplierPos].sort(
        (a, b) => b.poDate.getTime() - a.poDate.getTime()
      )[0];
      const latestPerf = perf
        .filter((p) => p.supplierId === s.id)
        .sort((a, b) => b.periodTo.getTime() - a.periodTo.getTime())[0];

      return {
        ...s,
        openPoCount: supplierPos.length,
        openPoValue,
        pendingInvoiceValue,
        lastOrderDate: lastPo?.poDate,
        performanceSummary: latestPerf
          ? {
              overallScore: latestPerf.overallScore,
              deliveryReliabilityScore: latestPerf.deliveryReliabilityScore,
              qualityAcceptanceScore: latestPerf.qualityAcceptanceScore,
              rejectionRatePercent: latestPerf.rejectionRatePercent,
            }
          : undefined,
      };
    });

    const total = enriched.length;
    const page = params.page ?? 1;
    const limit = params.limit ?? 50;
    return { data: enriched.slice((page - 1) * limit, page * limit), total };
  }

  public async findSupplierDocuments(supplierId: string): Promise<DbSupplierDocument[]> {
    const store = db.getStore();
    return Array.from(store.supplierDocuments.values()).filter(
      (d) => d.supplierId === supplierId
    );
  }

  public async findSupplierPerformance(supplierId: string): Promise<DbSupplierPerformance[]> {
    const store = db.getStore();
    return Array.from(store.supplierPerformance.values())
      .filter((p) => p.supplierId === supplierId)
      .sort((a, b) => b.periodTo.getTime() - a.periodTo.getTime());
  }

  // ─── Purchase Requisitions ─────────────────────────────────────────────────

  public async createRequisition(req: DbPurchaseRequisition): Promise<DbPurchaseRequisition> {
    const store = db.getStore();
    store.purchaseRequisitions.set(req.id, req);
    return req;
  }

  public async findRequisitionById(id: string): Promise<DbPurchaseRequisition | null> {
    return db.getStore().purchaseRequisitions.get(id) ?? null;
  }

  public async updateRequisition(
    id: string,
    updates: Partial<DbPurchaseRequisition>
  ): Promise<DbPurchaseRequisition | null> {
    return db.transaction(async (store) => {
      const existing = store.purchaseRequisitions.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...updates, updatedAt: new Date() };
      store.purchaseRequisitions.set(id, updated);
      return updated;
    });
  }

  public async findRequisitions(
    companyId: string,
    params: QueryRequisitionsParams = {}
  ): Promise<{ data: DbPurchaseRequisition[]; total: number }> {
    const store = db.getStore();
    let reqs = Array.from(store.purchaseRequisitions.values()).filter(
      (r) => r.companyId === companyId
    );
    if (params.projectId) reqs = reqs.filter((r) => r.projectId === params.projectId);
    if (params.siteId) reqs = reqs.filter((r) => r.siteId === params.siteId);
    if (params.status) reqs = reqs.filter((r) => r.status === params.status);
    if (params.priority) reqs = reqs.filter((r) => r.priority === params.priority);

    reqs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());

    const total = reqs.length;
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;
    return { data: reqs.slice((page - 1) * limit, page * limit), total };
  }

  // ─── RFQs ──────────────────────────────────────────────────────────────────

  public async createRfq(rfq: DbRfq): Promise<DbRfq> {
    const store = db.getStore();
    store.rfqs.set(rfq.id, rfq);
    return rfq;
  }

  public async findRfqById(id: string): Promise<DbRfq | null> {
    return db.getStore().rfqs.get(id) ?? null;
  }

  public async updateRfq(id: string, updates: Partial<DbRfq>): Promise<DbRfq | null> {
    return db.transaction(async (store) => {
      const existing = store.rfqs.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...updates, updatedAt: new Date() };
      store.rfqs.set(id, updated);
      return updated;
    });
  }

  public async findRfqs(
    companyId: string,
    filters: { projectId?: string; status?: RfqStatus } = {}
  ): Promise<DbRfq[]> {
    const store = db.getStore();
    let rfqs = Array.from(store.rfqs.values()).filter((r) => r.companyId === companyId);
    if (filters.projectId) rfqs = rfqs.filter((r) => r.projectId === filters.projectId);
    if (filters.status) rfqs = rfqs.filter((r) => r.status === filters.status);
    return rfqs.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  // ─── Quotations ────────────────────────────────────────────────────────────

  public async createQuotation(q: DbQuotation): Promise<DbQuotation> {
    const store = db.getStore();
    store.quotations.set(q.id, q);
    return q;
  }

  public async findQuotationById(id: string): Promise<DbQuotation | null> {
    return db.getStore().quotations.get(id) ?? null;
  }

  public async updateQuotation(
    id: string,
    updates: Partial<DbQuotation>
  ): Promise<DbQuotation | null> {
    return db.transaction(async (store) => {
      const existing = store.quotations.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...updates, updatedAt: new Date() };
      store.quotations.set(id, updated);
      return updated;
    });
  }

  public async findQuotationsByRfq(rfqId: string): Promise<DbQuotation[]> {
    const store = db.getStore();
    return Array.from(store.quotations.values())
      .filter((q) => q.rfqId === rfqId)
      .sort((a, b) => a.totalAmount - b.totalAmount);
  }

  // ─── Purchase Orders ───────────────────────────────────────────────────────

  public async createPurchaseOrder(po: DbPurchaseOrder): Promise<DbPurchaseOrder> {
    const store = db.getStore();
    store.purchaseOrders.set(po.id, po);
    return po;
  }

  public async findPurchaseOrderById(id: string): Promise<DbPurchaseOrder | null> {
    return db.getStore().purchaseOrders.get(id) ?? null;
  }

  public async updatePurchaseOrder(
    id: string,
    updates: Partial<DbPurchaseOrder>
  ): Promise<DbPurchaseOrder | null> {
    return db.transaction(async (store) => {
      const existing = store.purchaseOrders.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...updates, updatedAt: new Date() };
      store.purchaseOrders.set(id, updated);
      return updated;
    });
  }

  public async findPurchaseOrders(
    companyId: string,
    params: QueryPurchaseOrdersParams = {}
  ): Promise<{ data: PurchaseOrderWithDetails[]; total: number }> {
    const store = db.getStore();
    let pos = Array.from(store.purchaseOrders.values()).filter(
      (p) => p.companyId === companyId
    );
    if (params.projectId) pos = pos.filter((p) => p.projectId === params.projectId);
    if (params.supplierId) pos = pos.filter((p) => p.supplierId === params.supplierId);
    if (params.status) pos = pos.filter((p) => p.status === params.status);
    if (params.fromDate) {
      const from = new Date(params.fromDate);
      pos = pos.filter((p) => p.poDate >= from);
    }
    if (params.toDate) {
      const to = new Date(params.toDate);
      pos = pos.filter((p) => p.poDate <= to);
    }

    pos.sort((a, b) => b.poDate.getTime() - a.poDate.getTime());

    const grns = Array.from(store.goodsReceiptNotes.values());
    const invoices = Array.from(store.supplierInvoices.values());
    const payments = Array.from(store.procurementPayments.values());
    const suppliers = store.suppliers;
    const projects = store.projects;

    const enriched: PurchaseOrderWithDetails[] = pos.map((po) => {
      const poGrns = grns.filter((g) => g.purchaseOrderId === po.id);
      const poInvoices = invoices.filter((i) => i.purchaseOrderId === po.id);
      const totalPaid = payments
        .filter((p) => p.purchaseOrderId === po.id)
        .reduce((sum, p) => sum + p.amount, 0);
      const balanceDue = poInvoices.reduce((sum, i) => sum + i.balanceDue, 0);

      return {
        ...po,
        supplierName: suppliers.get(po.supplierId)?.name ?? "Unknown Supplier",
        projectName: projects.get(po.projectId)?.name ?? "Unknown Project",
        grnCount: poGrns.length,
        invoiceCount: poInvoices.length,
        totalPaid,
        balanceDue,
      };
    });

    const total = enriched.length;
    const page = params.page ?? 1;
    const limit = params.limit ?? 20;
    return { data: enriched.slice((page - 1) * limit, page * limit), total };
  }

  public async getApprovalLimits(
    companyId: string,
    entityType: "PURCHASE_ORDER" | "PURCHASE_REQUISITION"
  ): Promise<DbProcurementApprovalLimit[]> {
    const store = db.getStore();
    return Array.from(store.procurementApprovalLimits.values())
      .filter((l) => l.companyId === companyId && l.entityType === entityType && l.isActive)
      .sort((a, b) => a.tierNumber - b.tierNumber);
  }

  // ─── Goods Receipt Notes ───────────────────────────────────────────────────

  public async createGrn(grn: DbGoodsReceiptNote): Promise<DbGoodsReceiptNote> {
    const store = db.getStore();
    store.goodsReceiptNotes.set(grn.id, grn);
    return grn;
  }

  public async findGrnById(id: string): Promise<DbGoodsReceiptNote | null> {
    return db.getStore().goodsReceiptNotes.get(id) ?? null;
  }

  public async updateGrn(
    id: string,
    updates: Partial<DbGoodsReceiptNote>
  ): Promise<DbGoodsReceiptNote | null> {
    return db.transaction(async (store) => {
      const existing = store.goodsReceiptNotes.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...updates, updatedAt: new Date() };
      store.goodsReceiptNotes.set(id, updated);
      return updated;
    });
  }

  public async findGrns(
    companyId: string,
    filters: { purchaseOrderId?: string; status?: GrnStatus; projectId?: string } = {}
  ): Promise<DbGoodsReceiptNote[]> {
    const store = db.getStore();
    let grns = Array.from(store.goodsReceiptNotes.values()).filter(
      (g) => g.companyId === companyId
    );
    if (filters.purchaseOrderId)
      grns = grns.filter((g) => g.purchaseOrderId === filters.purchaseOrderId);
    if (filters.status) grns = grns.filter((g) => g.status === filters.status);
    if (filters.projectId) grns = grns.filter((g) => g.projectId === filters.projectId);
    return grns.sort((a, b) => b.grnDate.getTime() - a.grnDate.getTime());
  }

  // ─── Supplier Invoices ─────────────────────────────────────────────────────

  public async createInvoice(inv: DbSupplierInvoice): Promise<DbSupplierInvoice> {
    const store = db.getStore();
    store.supplierInvoices.set(inv.id, inv);
    return inv;
  }

  public async findInvoiceById(id: string): Promise<DbSupplierInvoice | null> {
    return db.getStore().supplierInvoices.get(id) ?? null;
  }

  public async updateInvoice(
    id: string,
    updates: Partial<DbSupplierInvoice>
  ): Promise<DbSupplierInvoice | null> {
    return db.transaction(async (store) => {
      const existing = store.supplierInvoices.get(id);
      if (!existing) return null;
      const updated = { ...existing, ...updates, updatedAt: new Date() };
      store.supplierInvoices.set(id, updated);
      return updated;
    });
  }

  public async findInvoices(
    companyId: string,
    filters: {
      purchaseOrderId?: string;
      supplierId?: string;
      status?: SupplierInvoiceStatus;
      projectId?: string;
    } = {}
  ): Promise<DbSupplierInvoice[]> {
    const store = db.getStore();
    let invs = Array.from(store.supplierInvoices.values()).filter(
      (i) => i.companyId === companyId
    );
    if (filters.purchaseOrderId)
      invs = invs.filter((i) => i.purchaseOrderId === filters.purchaseOrderId);
    if (filters.supplierId) invs = invs.filter((i) => i.supplierId === filters.supplierId);
    if (filters.status) invs = invs.filter((i) => i.status === filters.status);
    if (filters.projectId) invs = invs.filter((i) => i.projectId === filters.projectId);
    return invs.sort((a, b) => b.invoiceDate.getTime() - a.invoiceDate.getTime());
  }

  // ─── Payments ──────────────────────────────────────────────────────────────

  public async createPayment(payment: DbProcurementPayment): Promise<DbProcurementPayment> {
    const store = db.getStore();
    store.procurementPayments.set(payment.id, payment);
    return payment;
  }

  public async findPaymentsByInvoice(invoiceId: string): Promise<DbProcurementPayment[]> {
    const store = db.getStore();
    return Array.from(store.procurementPayments.values())
      .filter((p) => p.invoiceId === invoiceId)
      .sort((a, b) => b.paymentDate.getTime() - a.paymentDate.getTime());
  }

  public async findPaymentsBySupplier(
    companyId: string,
    supplierId: string
  ): Promise<DbProcurementPayment[]> {
    const store = db.getStore();
    return Array.from(store.procurementPayments.values())
      .filter((p) => p.companyId === companyId && p.supplierId === supplierId)
      .sort((a, b) => b.paymentDate.getTime() - a.paymentDate.getTime());
  }
}

export const procurementRepository = new ProcurementRepository();
