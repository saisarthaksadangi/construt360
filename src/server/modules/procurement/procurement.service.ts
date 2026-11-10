// ==============================================================================
// CONSTRUCT360 PROCUREMENT SERVICE
// Business logic for the full purchasing workflow
// ==============================================================================

import { randomUUID } from "node:crypto";
import type { SecurityContext } from "../../auth/context";
import {
  requireAuth,
  requirePermission,
  requireTenant,
} from "../../auth/guards";
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
} from "../../core/errors/app-error";
import { createPaginationMeta, type PaginationMeta } from "../../core/response/pagination";
import { db } from "../../db/client";
import type {
  DbGoodsReceiptNote,
  DbGrnItem,
  DbProcurementPayment,
  DbPurchaseOrder,
  DbPurchaseOrderItem,
  DbPurchaseRequisition,
  DbQuotation,
  DbQuotationItem,
  DbRfq,
  DbRfqSupplier,
  DbSupplier,
  DbSupplierInvoice,
  DbSupplierInvoiceItem,
} from "../../db/types";
import { auditService } from "../audit/audit.service";
import { inventoryRepository } from "../inventory/inventory.repository";
import {
  procurementRepository,
  type ProcurementRepository,
} from "./procurement.repository";
import type {
  ApprovePurchaseOrderInput,
  ApproveRequisitionInput,
  AwardRfqInput,
  CreateGrnInput,
  CreatePurchaseOrderInput,
  CreateQuotationInput,
  CreateRequisitionInput,
  CreateRfqInput,
  CreateSupplierInput,
  CreateSupplierInvoiceInput,
  GrnWithDetails,
  InvoiceWithDetails,
  ProcurementDashboardData,
  PurchaseOrderWithDetails,
  QueryPurchaseOrdersParams,
  QueryRequisitionsParams,
  QuerySuppliersParams,
  RecordProcurementPaymentInput,
  SupplierWithStats,
  UpdateGrnQualityInput,
  UpdateSupplierInput,
  VerifyInvoiceInput,
  ApproveInvoiceInput,
  QuotationComparisonResult,
} from "./procurement.types";

export class ProcurementService {
  constructor(
    private readonly repo: ProcurementRepository = procurementRepository
  ) {}

  // ─── Suppliers ─────────────────────────────────────────────────────────────

  public async createSupplier(
    input: CreateSupplierInput,
    ctx: SecurityContext
  ): Promise<DbSupplier> {
    requireAuth(ctx);
    requirePermission(ctx, "Create", "inventory");

    const supplierCode = await this.repo.generateSupplierCode(
      ctx.companyId,
      input.categories[0] ?? "GEN"
    );

    const supplier: DbSupplier = {
      id: randomUUID(),
      companyId: ctx.companyId,
      supplierCode,
      name: input.name.trim(),
      legalName: input.legalName?.trim(),
      contactPerson: input.contactPerson.trim(),
      email: input.email.trim().toLowerCase(),
      phone: input.phone.trim(),
      altPhone: input.altPhone?.trim(),
      website: input.website?.trim(),
      addressLine1: input.addressLine1.trim(),
      addressLine2: input.addressLine2?.trim(),
      city: input.city.trim(),
      state: input.state.trim(),
      country: input.country?.trim() ?? "India",
      postalCode: input.postalCode.trim(),
      gstin: input.gstin?.trim().toUpperCase(),
      panNumber: input.panNumber?.trim().toUpperCase(),
      bankAccountNumber: input.bankAccountNumber?.trim(),
      bankIfsc: input.bankIfsc?.trim().toUpperCase(),
      bankName: input.bankName?.trim(),
      bankBranch: input.bankBranch?.trim(),
      categories: input.categories,
      materialCategories: input.materialCategories ?? [],
      paymentTerms: input.paymentTerms,
      paymentTermsDays: input.paymentTermsDays,
      creditLimit: input.creditLimit,
      rating: 0,
      totalOrders: 0,
      totalOrderValue: 0,
      isApproved: false,
      isActive: true,
      notes: input.notes?.trim(),
      createdByUserId: ctx.user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const created = await this.repo.createSupplier(supplier);

    await auditService.logEvent({
      companyId: ctx.companyId,
      actorUserId: ctx.user.id,
      action: "CREATE_SUPPLIER",
      tableName: "suppliers",
      recordId: created.id,
      newData: { code: supplierCode, name: supplier.name },
    });

    return created;
  }

  public async updateSupplier(
    id: string,
    input: UpdateSupplierInput,
    ctx: SecurityContext
  ): Promise<DbSupplier> {
    requireAuth(ctx);
    requirePermission(ctx, "Update", "inventory");

    const existing = await this.repo.findSupplierById(id);
    if (!existing) throw new NotFoundError("Supplier", id);
    requireTenant(ctx, existing.companyId);

    const updates: Partial<DbSupplier> = {};
    if (input.name) updates.name = input.name.trim();
    if (input.contactPerson) updates.contactPerson = input.contactPerson.trim();
    if (input.email) updates.email = input.email.trim().toLowerCase();
    if (input.phone) updates.phone = input.phone.trim();
    if (input.gstin !== undefined) updates.gstin = input.gstin?.trim().toUpperCase();
    if (input.panNumber !== undefined) updates.panNumber = input.panNumber?.trim().toUpperCase();
    if (input.bankAccountNumber !== undefined) updates.bankAccountNumber = input.bankAccountNumber;
    if (input.bankIfsc !== undefined) updates.bankIfsc = input.bankIfsc?.trim().toUpperCase();
    if (input.bankName !== undefined) updates.bankName = input.bankName;
    if (input.categories) updates.categories = input.categories;
    if (input.paymentTerms) updates.paymentTerms = input.paymentTerms;
    if (input.paymentTermsDays !== undefined) updates.paymentTermsDays = input.paymentTermsDays;
    if (input.creditLimit !== undefined) updates.creditLimit = input.creditLimit;
    if (input.isActive !== undefined) updates.isActive = input.isActive;
    if (input.isApproved !== undefined) {
      updates.isApproved = input.isApproved;
      if (input.isApproved) {
        updates.approvedByUserId = ctx.user.id;
        updates.approvedAt = new Date();
      }
    }
    if (input.notes !== undefined) updates.notes = input.notes;

    const updated = await this.repo.updateSupplier(id, updates);
    if (!updated) throw new NotFoundError("Supplier", id);

    await auditService.logEvent({
      companyId: ctx.companyId,
      actorUserId: ctx.user.id,
      action: "UPDATE_SUPPLIER",
      tableName: "suppliers",
      recordId: id,
      newData: updates as Record<string, unknown>,
    });

    return updated;
  }

  public async listSuppliers(
    ctx: SecurityContext,
    params: QuerySuppliersParams = {}
  ): Promise<{ data: SupplierWithStats[]; meta: PaginationMeta }> {
    requireAuth(ctx);
    requirePermission(ctx, "View", "inventory");
    const { data, total } = await this.repo.findSuppliers(ctx.companyId, params);
    return { data, meta: createPaginationMeta(params.page ?? 1, params.limit ?? 50, total) };
  }

  public async getSupplier(id: string, ctx: SecurityContext): Promise<SupplierWithStats & {
    documents: Awaited<ReturnType<ProcurementRepository["findSupplierDocuments"]>>;
    performance: Awaited<ReturnType<ProcurementRepository["findSupplierPerformance"]>>;
    purchaseHistory: PurchaseOrderWithDetails[];
    payments: DbProcurementPayment[];
  }> {
    requireAuth(ctx);
    requirePermission(ctx, "View", "inventory");

    const { data } = await this.repo.findSuppliers(ctx.companyId, {});
    const supplier = data.find((s) => s.id === id);
    if (!supplier) throw new NotFoundError("Supplier", id);
    requireTenant(ctx, supplier.companyId);

    const [documents, performance, { data: purchaseHistory }, payments] = await Promise.all([
      this.repo.findSupplierDocuments(id),
      this.repo.findSupplierPerformance(id),
      this.repo.findPurchaseOrders(ctx.companyId, { supplierId: id }),
      this.repo.findPaymentsBySupplier(ctx.companyId, id),
    ]);

    return { ...supplier, documents, performance, purchaseHistory, payments };
  }

  // ─── Purchase Requisitions ─────────────────────────────────────────────────

  public async createRequisition(
    input: CreateRequisitionInput,
    ctx: SecurityContext
  ): Promise<DbPurchaseRequisition> {
    requireAuth(ctx);
    requirePermission(ctx, "Create", "inventory");

    if (!input.items?.length) {
      throw new BadRequestError("Requisition must have at least one item");
    }

    const approvalLimits = await this.repo.getApprovalLimits(
      ctx.companyId,
      "PURCHASE_REQUISITION"
    );
    const tier1Approver = approvalLimits.find((l) => l.tierNumber === 1);

    const reqNumber = await this.repo.generateRequisitionNumber(ctx.companyId);
    const store = db.getStore();
    const user = store.users.get(ctx.user.id);
    const userName = user?.fullName ?? ctx.user.id;

    const req: DbPurchaseRequisition = {
      id: randomUUID(),
      companyId: ctx.companyId,
      projectId: input.projectId,
      siteId: input.siteId,
      requisitionNumber: reqNumber,
      title: input.title.trim(),
      priority: input.priority ?? "NORMAL",
      requestedByUserId: ctx.user.id,
      requestedByName: userName,
      requestDate: new Date(),
      requiredByDate: new Date(input.requiredByDate),
      justification: input.justification?.trim(),
      status: "SUBMITTED",
      approvalTier1UserId: tier1Approver?.approverUserId,
      approvalTier1Status: "PENDING",
      items: input.items.map((item) => ({
        id: randomUUID(),
        requisitionId: "",
        materialId: item.materialId,
        requiredQuantity: item.requiredQuantity,
        unit: item.unit,
        estimatedUnitRate: item.estimatedUnitRate,
        requiredByDate: new Date(item.requiredByDate),
        remarks: item.remarks?.trim(),
      })),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    req.items.forEach((item) => (item.requisitionId = req.id));

    const created = await this.repo.createRequisition(req);

    await auditService.logEvent({
      companyId: ctx.companyId,
      actorUserId: ctx.user.id,
      action: "CREATE_PURCHASE_REQUISITION",
      tableName: "purchase_requisitions",
      recordId: created.id,
      newData: { number: reqNumber, title: req.title, itemCount: req.items.length },
    });

    return created;
  }

  public async approveRequisition(
    input: ApproveRequisitionInput,
    ctx: SecurityContext
  ): Promise<DbPurchaseRequisition> {
    requireAuth(ctx);
    requirePermission(ctx, "Approve", "inventory");

    const req = await this.repo.findRequisitionById(input.requisitionId);
    if (!req) throw new NotFoundError("PurchaseRequisition", input.requisitionId);
    requireTenant(ctx, req.companyId);

    if (req.status === "CANCELLED" || req.status === "CONVERTED_TO_RFQ") {
      throw new BadRequestError(`Requisition in status '${req.status}' cannot be actioned`);
    }

    const updates: Partial<DbPurchaseRequisition> = {};

    if (input.tier === 1) {
      updates.approvalTier1Status =
        input.action === "APPROVED" ? "APPROVED" : "REJECTED";
      updates.approvalTier1At = new Date();
      updates.approvalTier1Comments = input.comments;
      updates.status =
        input.action === "APPROVED" ? "APPROVED" : "REJECTED";
    } else {
      updates.approvalTier2Status =
        input.action === "APPROVED" ? "APPROVED" : "REJECTED";
      updates.approvalTier2At = new Date();
      updates.approvalTier2Comments = input.comments;
      updates.status =
        input.action === "APPROVED" ? "APPROVED" : "REJECTED";
    }

    const updated = await this.repo.updateRequisition(req.id, updates);
    if (!updated) throw new NotFoundError("PurchaseRequisition", req.id);

    await auditService.logEvent({
      companyId: ctx.companyId,
      actorUserId: ctx.user.id,
      action: `${input.action}_REQUISITION_TIER${input.tier}`,
      tableName: "purchase_requisitions",
      recordId: req.id,
      newData: { action: input.action, comments: input.comments },
    });

    return updated;
  }

  public async listRequisitions(
    ctx: SecurityContext,
    params: QueryRequisitionsParams = {}
  ): Promise<{ data: DbPurchaseRequisition[]; meta: PaginationMeta }> {
    requireAuth(ctx);
    requirePermission(ctx, "View", "inventory");
    const { data, total } = await this.repo.findRequisitions(ctx.companyId, params);
    return { data, meta: createPaginationMeta(params.page ?? 1, params.limit ?? 20, total) };
  }

  // ─── RFQ ───────────────────────────────────────────────────────────────────

  public async createRfq(input: CreateRfqInput, ctx: SecurityContext): Promise<DbRfq> {
    requireAuth(ctx);
    requirePermission(ctx, "Create", "inventory");

    if (!input.supplierIds?.length) {
      throw new BadRequestError("RFQ must include at least one supplier");
    }

    const store = db.getStore();
    const rfqNumber = await this.repo.generateRfqNumber(ctx.companyId);

    const suppliers: DbRfqSupplier[] = input.supplierIds.map((sid) => ({
      supplierId: sid,
      supplierName: store.suppliers.get(sid)?.name ?? sid,
      sentAt: new Date(),
      responseDeadline: new Date(input.responseDeadline),
    }));

    const rfq: DbRfq = {
      id: randomUUID(),
      companyId: ctx.companyId,
      projectId: input.projectId,
      requisitionId: input.requisitionId,
      rfqNumber,
      title: input.title.trim(),
      description: input.description?.trim(),
      issueDate: new Date(),
      responseDeadline: new Date(input.responseDeadline),
      deliveryAddress: input.deliveryAddress.trim(),
      paymentTerms: input.paymentTerms,
      termsAndConditions: input.termsAndConditions?.trim(),
      status: "SENT",
      suppliers,
      items: input.items.map((item) => ({
        id: randomUUID(),
        requisitionId: input.requisitionId ?? randomUUID(),
        materialId: item.materialId,
        requiredQuantity: item.requiredQuantity,
        unit: item.unit,
        estimatedUnitRate: item.estimatedUnitRate,
        requiredByDate: new Date(item.requiredByDate),
        remarks: item.remarks?.trim(),
      })),
      createdByUserId: ctx.user.id,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    // Mark requisition as converted
    if (input.requisitionId) {
      await this.repo.updateRequisition(input.requisitionId, {
        status: "CONVERTED_TO_RFQ",
        rfqId: rfq.id,
      });
    }

    const created = await this.repo.createRfq(rfq);

    await auditService.logEvent({
      companyId: ctx.companyId,
      actorUserId: ctx.user.id,
      action: "CREATE_RFQ",
      tableName: "rfqs",
      recordId: created.id,
      newData: { number: rfqNumber, supplierCount: input.supplierIds.length },
    });

    return created;
  }

  public async awardRfq(input: AwardRfqInput, ctx: SecurityContext): Promise<DbRfq> {
    requireAuth(ctx);
    requirePermission(ctx, "Approve", "inventory");

    const rfq = await this.repo.findRfqById(input.rfqId);
    if (!rfq) throw new NotFoundError("RFQ", input.rfqId);
    requireTenant(ctx, rfq.companyId);

    if (rfq.status === "AWARDED" || rfq.status === "CANCELLED") {
      throw new BadRequestError(`RFQ is already in status '${rfq.status}'`);
    }

    const updated = await this.repo.updateRfq(rfq.id, {
      status: "AWARDED",
      selectedSupplierId: input.supplierId,
      awardedAt: new Date(),
      awardNotes: input.awardNotes?.trim(),
    });

    return updated!;
  }

  public async listRfqs(
    ctx: SecurityContext,
    filters: { projectId?: string; status?: string } = {}
  ): Promise<DbRfq[]> {
    requireAuth(ctx);
    requirePermission(ctx, "View", "inventory");
    return this.repo.findRfqs(ctx.companyId, filters as any);
  }

  // ─── Quotations ────────────────────────────────────────────────────────────

  public async createQuotation(
    input: CreateQuotationInput,
    ctx: SecurityContext
  ): Promise<DbQuotation> {
    requireAuth(ctx);
    requirePermission(ctx, "Create", "inventory");

    const rfq = await this.repo.findRfqById(input.rfqId);
    if (!rfq) throw new NotFoundError("RFQ", input.rfqId);
    requireTenant(ctx, rfq.companyId);

    const supplier = await this.repo.findSupplierById(input.supplierId);
    if (!supplier) throw new NotFoundError("Supplier", input.supplierId);

    let subtotal = 0;
    let totalTax = 0;
    let totalDiscount = 0;

    const items: DbQuotationItem[] = input.items.map((item) => {
      const base = item.offeredQuantity * item.unitRate;
      const discAmt = item.discountPercent ? base * (item.discountPercent / 100) : 0;
      const taxable = base - discAmt;
      const taxAmt = taxable * (item.taxPercent / 100);
      const lineTotal = taxable + taxAmt;
      subtotal += base;
      totalTax += taxAmt;
      totalDiscount += discAmt;
      return {
        id: randomUUID(),
        quotationId: "",
        materialId: item.materialId,
        offeredQuantity: item.offeredQuantity,
        unit: item.unit,
        unitRate: item.unitRate,
        taxPercent: item.taxPercent,
        taxAmount: taxAmt,
        discountPercent: item.discountPercent,
        discountAmount: discAmt,
        lineTotal,
        leadTimeDays: item.leadTimeDays,
        make: item.make,
        remarks: item.remarks,
      };
    });

    const totalAmount = subtotal - totalDiscount + totalTax;

    const quotation: DbQuotation = {
      id: randomUUID(),
      companyId: ctx.companyId,
      rfqId: input.rfqId,
      supplierId: input.supplierId,
      quotationNumber: input.quotationNumber.trim(),
      quotationDate: new Date(input.quotationDate),
      validUntil: new Date(input.validUntil),
      deliveryDays: input.deliveryDays,
      paymentTerms: input.paymentTerms,
      deliveryTerms: input.deliveryTerms?.trim(),
      subtotalAmount: Math.round(subtotal * 100) / 100,
      taxAmount: Math.round(totalTax * 100) / 100,
      discountAmount: Math.round(totalDiscount * 100) / 100,
      totalAmount: Math.round(totalAmount * 100) / 100,
      currency: "INR",
      status: "SUBMITTED",
      technicalRemarks: input.technicalRemarks?.trim(),
      commercialRemarks: input.commercialRemarks?.trim(),
      items,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    quotation.items.forEach((item) => (item.quotationId = quotation.id));

    const created = await this.repo.createQuotation(quotation);

    // Update RFQ status
    await this.repo.updateRfq(rfq.id, { status: "RESPONSES_RECEIVED" });

    return created;
  }

  public async compareQuotations(rfqId: string, ctx: SecurityContext): Promise<QuotationComparisonResult> {
    requireAuth(ctx);
    requirePermission(ctx, "View", "inventory");

    const rfq = await this.repo.findRfqById(rfqId);
    if (!rfq) throw new NotFoundError("RFQ", rfqId);
    requireTenant(ctx, rfq.companyId);

    const quotations = await this.repo.findQuotationsByRfq(rfqId);
    if (!quotations.length) {
      throw new BadRequestError("No quotations received for this RFQ yet");
    }

    const store = db.getStore();

    // Build comparison matrix keyed by materialId
    const matMap = new Map<string, {
      materialId: string;
      materialName: string;
      materialCode: string;
      unit: string;
      requiredQuantity: number;
      offers: Array<{ supplierId: string; supplierName: string; quotationId: string; unitRate: number; taxPercent: number; lineTotal: number; leadTimeDays?: number; make?: string; isLowest: boolean }>;
    }>();

    for (const rfqItem of rfq.items) {
      const mat = store.materials.get(rfqItem.materialId);
      matMap.set(rfqItem.materialId, {
        materialId: rfqItem.materialId,
        materialName: mat?.name ?? rfqItem.materialId,
        materialCode: mat?.materialCode ?? "",
        unit: rfqItem.unit,
        requiredQuantity: rfqItem.requiredQuantity,
        offers: [],
      });
    }

    for (const quot of quotations) {
      const supplierName = store.suppliers.get(quot.supplierId)?.name ?? quot.supplierId;
      for (const qItem of quot.items) {
        const row = matMap.get(qItem.materialId);
        if (row) {
          row.offers.push({
            supplierId: quot.supplierId,
            supplierName,
            quotationId: quot.id,
            unitRate: qItem.unitRate,
            taxPercent: qItem.taxPercent,
            lineTotal: qItem.lineTotal,
            leadTimeDays: qItem.leadTimeDays,
            make: qItem.make,
            isLowest: false,
          });
        }
      }
    }

    // Mark lowest per material
    for (const row of matMap.values()) {
      if (row.offers.length > 0) {
        const minRate = Math.min(...row.offers.map((o) => o.unitRate));
        row.offers.forEach((o) => {
          o.isLowest = o.unitRate === minRate;
        });
      }
    }

    // Calculate recommended supplier (lowest total across all items)
    const supplierTotals = new Map<string, number>();
    for (const quot of quotations) {
      supplierTotals.set(quot.supplierId, (supplierTotals.get(quot.supplierId) ?? 0) + quot.totalAmount);
    }
    let recommendedSupplierId: string | undefined;
    let minTotal = Infinity;
    for (const [sid, total] of supplierTotals) {
      if (total < minTotal) {
        minTotal = total;
        recommendedSupplierId = sid;
      }
    }

    const recommendedName = recommendedSupplierId
      ? store.suppliers.get(recommendedSupplierId)?.name
      : undefined;

    return {
      rfqId,
      rfqTitle: rfq.title,
      rows: Array.from(matMap.values()),
      quotationSummaries: quotations.map((q) => ({
        quotationId: q.id,
        supplierId: q.supplierId,
        supplierName: store.suppliers.get(q.supplierId)?.name ?? q.supplierId,
        totalAmount: q.totalAmount,
        deliveryDays: q.deliveryDays,
        paymentTerms: q.paymentTerms,
        status: q.status,
      })),
      recommendedSupplierId,
      recommendationReason: recommendedName
        ? `${recommendedName} offers the lowest combined total of ₹${minTotal.toLocaleString("en-IN")}`
        : undefined,
    };
  }

  // ─── Purchase Orders ───────────────────────────────────────────────────────

  public async createPurchaseOrder(
    input: CreatePurchaseOrderInput,
    ctx: SecurityContext
  ): Promise<DbPurchaseOrder> {
    requireAuth(ctx);
    requirePermission(ctx, "Create", "inventory");

    const supplier = await this.repo.findSupplierById(input.supplierId);
    if (!supplier || !supplier.isActive) {
      throw new BadRequestError("Supplier not found or inactive");
    }
    requireTenant(ctx, supplier.companyId);

    if (!input.items?.length) throw new BadRequestError("PO must have at least one item");

    const store = db.getStore();

    let subtotal = 0;
    let totalTax = 0;
    let totalDiscount = 0;

    const items: DbPurchaseOrderItem[] = input.items.map((item) => {
      const mat = store.materials.get(item.materialId);
      if (!mat) throw new NotFoundError("Material", item.materialId);

      const base = item.orderedQuantity * item.unitPrice;
      const discAmt = item.discountPercent ? base * (item.discountPercent / 100) : 0;
      const taxable = base - discAmt;
      const taxAmt = Math.round(taxable * (item.taxPercent / 100) * 100) / 100;
      const lineTotal = Math.round((taxable + taxAmt) * 100) / 100;
      subtotal += base;
      totalTax += taxAmt;
      totalDiscount += discAmt;

      return {
        id: randomUUID(),
        purchaseOrderId: "",
        materialId: item.materialId,
        materialName: mat.name,
        materialCode: mat.materialCode,
        unit: mat.unitOfMeasurement,
        orderedQuantity: item.orderedQuantity,
        receivedQuantity: 0,
        pendingQuantity: item.orderedQuantity,
        unitPrice: item.unitPrice,
        taxPercent: item.taxPercent,
        taxAmount: taxAmt,
        discountPercent: item.discountPercent,
        discountAmount: discAmt,
        lineTotal,
        deliveryDate: item.deliveryDate ? new Date(item.deliveryDate) : undefined,
        make: item.make,
        specifications: item.specifications,
        remarks: item.remarks,
      };
    });

    const totalAmount = Math.round((subtotal - totalDiscount + totalTax + (input.otherCharges ?? 0)) * 100) / 100;

    // Determine approval chain based on configured limits
    const approvalLimits = await this.repo.getApprovalLimits(ctx.companyId, "PURCHASE_ORDER");
    const applicableLimits = approvalLimits.filter(
      (l) => totalAmount >= l.minAmount && totalAmount <= l.maxAmount
    );

    const poNumber = await this.repo.generatePoNumber(ctx.companyId);
    const user = store.users.get(ctx.user.id);

    const po: DbPurchaseOrder = {
      id: randomUUID(),
      companyId: ctx.companyId,
      projectId: input.projectId,
      siteId: input.siteId,
      supplierId: input.supplierId,
      requisitionId: input.requisitionId,
      rfqId: input.rfqId,
      quotationId: input.quotationId,
      poNumber,
      poDate: new Date(),
      expectedDeliveryDate: new Date(input.expectedDeliveryDate),
      deliveryAddress: input.deliveryAddress.trim(),
      deliveryTerms: input.deliveryTerms?.trim(),
      paymentTerms: input.paymentTerms,
      paymentTermsDays: input.paymentTermsDays,
      specialInstructions: input.specialInstructions?.trim(),
      termsAndConditions: input.termsAndConditions?.trim(),
      subtotalAmount: Math.round(subtotal * 100) / 100,
      discountAmount: Math.round(totalDiscount * 100) / 100,
      taxAmount: Math.round(totalTax * 100) / 100,
      otherCharges: input.otherCharges ?? 0,
      totalAmount,
      advancePaidAmount: 0,
      currency: "INR",
      status: applicableLimits.length ? "PENDING_APPROVAL" : "APPROVED",
      approvalLimit: applicableLimits[0]?.maxAmount ?? totalAmount,
      approvalChain: applicableLimits.map((limit) => ({
        tier: limit.tierNumber,
        approverId: limit.approverUserId ?? "",
        approverName: limit.tierLabel,
        status: "PENDING" as const,
      })),
      currentApprovalTier: applicableLimits.length ? 1 : 0,
      createdByUserId: ctx.user.id,
      createdByName: user?.fullName ?? ctx.user.id,
      items,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    po.items.forEach((item) => (item.purchaseOrderId = po.id));

    const created = await this.repo.createPurchaseOrder(po);

    await auditService.logEvent({
      companyId: ctx.companyId,
      actorUserId: ctx.user.id,
      action: "CREATE_PURCHASE_ORDER",
      tableName: "purchase_orders",
      recordId: created.id,
      newData: { poNumber, totalAmount, supplierId: input.supplierId },
    });

    return created;
  }

  public async approvePurchaseOrder(
    input: ApprovePurchaseOrderInput,
    ctx: SecurityContext
  ): Promise<DbPurchaseOrder> {
    requireAuth(ctx);
    requirePermission(ctx, "Approve", "inventory");

    const po = await this.repo.findPurchaseOrderById(input.purchaseOrderId);
    if (!po) throw new NotFoundError("PurchaseOrder", input.purchaseOrderId);
    requireTenant(ctx, po.companyId);

    if (po.status !== "PENDING_APPROVAL") {
      throw new BadRequestError(`PO status is '${po.status}'; only PENDING_APPROVAL POs can be actioned`);
    }

    const chain = [...po.approvalChain];
    const currentStep = chain.find((s) => s.tier === po.currentApprovalTier);
    if (!currentStep) throw new BadRequestError("No active approval step found");

    currentStep.status = input.action === "APPROVED" ? "APPROVED" : input.action === "REJECTED" ? "REJECTED" : "PENDING";
    currentStep.actionAt = new Date();
    currentStep.comments = input.comments;

    let newStatus: DbPurchaseOrder["status"] = po.status;
    let newTier = po.currentApprovalTier;

    if (input.action === "APPROVED") {
      const nextStep = chain.find((s) => s.tier === po.currentApprovalTier + 1);
      if (nextStep) {
        newTier = po.currentApprovalTier + 1;
        newStatus = "PENDING_APPROVAL";
      } else {
        newStatus = "APPROVED";
      }
    } else if (input.action === "REJECTED") {
      newStatus = "CANCELLED";
    } else {
      // SENT_BACK
      newStatus = "DRAFT";
    }

    const updated = await this.repo.updatePurchaseOrder(po.id, {
      approvalChain: chain,
      currentApprovalTier: newTier,
      status: newStatus,
      sentToSupplierAt: newStatus === "APPROVED" ? new Date() : po.sentToSupplierAt,
    });

    if (!updated) throw new NotFoundError("PurchaseOrder", po.id);

    await auditService.logEvent({
      companyId: ctx.companyId,
      actorUserId: ctx.user.id,
      action: `${input.action}_PURCHASE_ORDER`,
      tableName: "purchase_orders",
      recordId: po.id,
      newData: { action: input.action, tier: po.currentApprovalTier, comments: input.comments },
    });

    return updated;
  }

  public async listPurchaseOrders(
    ctx: SecurityContext,
    params: QueryPurchaseOrdersParams = {}
  ): Promise<{ data: PurchaseOrderWithDetails[]; meta: PaginationMeta }> {
    requireAuth(ctx);
    requirePermission(ctx, "View", "inventory");
    const { data, total } = await this.repo.findPurchaseOrders(ctx.companyId, params);
    return { data, meta: createPaginationMeta(params.page ?? 1, params.limit ?? 20, total) };
  }

  public async getPurchaseOrder(
    id: string,
    ctx: SecurityContext
  ): Promise<PurchaseOrderWithDetails & {
    grns: DbGoodsReceiptNote[];
    invoices: DbSupplierInvoice[];
    payments: DbProcurementPayment[];
  }> {
    requireAuth(ctx);
    requirePermission(ctx, "View", "inventory");

    const { data } = await this.repo.findPurchaseOrders(ctx.companyId, {});
    const po = data.find((p) => p.id === id);
    if (!po) throw new NotFoundError("PurchaseOrder", id);
    requireTenant(ctx, po.companyId);

    const grns = await this.repo.findGrns(ctx.companyId, { purchaseOrderId: id });
    const invoices = await this.repo.findInvoices(ctx.companyId, { purchaseOrderId: id });
    const allPayments = await Promise.all(invoices.map((inv) => this.repo.findPaymentsByInvoice(inv.id)));
    const payments = allPayments.flat();

    return { ...po, grns, invoices, payments };
  }

  // ─── Goods Receipt Notes ───────────────────────────────────────────────────

  public async createGrn(input: CreateGrnInput, ctx: SecurityContext): Promise<DbGoodsReceiptNote> {
    requireAuth(ctx);
    requirePermission(ctx, "Create", "inventory");

    const po = await this.repo.findPurchaseOrderById(input.purchaseOrderId);
    if (!po) throw new NotFoundError("PurchaseOrder", input.purchaseOrderId);
    requireTenant(ctx, po.companyId);

    if (!["APPROVED", "SENT_TO_SUPPLIER", "ACKNOWLEDGED", "PARTIALLY_RECEIVED"].includes(po.status)) {
      throw new BadRequestError(`Cannot receive goods for PO in status '${po.status}'`);
    }

    const store = db.getStore();
    const user = store.users.get(ctx.user.id);
    const grnNumber = await this.repo.generateGrnNumber(ctx.companyId);

    // Validate items against PO
    const grnItems: DbGrnItem[] = input.items.map((item) => {
      const poItem = po.items.find((pi) => pi.id === item.poItemId);
      if (!poItem) throw new BadRequestError(`PO item ${item.poItemId} not found on PO`);

      if (item.acceptedQuantity + item.rejectedQuantity > item.deliveredQuantity) {
        throw new BadRequestError(
          `Accepted (${item.acceptedQuantity}) + Rejected (${item.rejectedQuantity}) exceeds Delivered (${item.deliveredQuantity})`
        );
      }

      const mat = store.materials.get(item.materialId);
      return {
        id: randomUUID(),
        grnId: "",
        poItemId: item.poItemId,
        materialId: item.materialId,
        materialName: mat?.name ?? item.materialId,
        materialCode: mat?.materialCode ?? "",
        unit: poItem.unit,
        orderedQuantity: poItem.orderedQuantity,
        deliveredQuantity: item.deliveredQuantity,
        acceptedQuantity: item.acceptedQuantity,
        rejectedQuantity: item.rejectedQuantity,
        pendingQuantity: Math.max(0, poItem.pendingQuantity - item.deliveredQuantity),
        batchNumber: item.batchNumber,
        qualityInspectionResult: item.qualityInspectionResult,
        qualityRemarks: item.qualityRemarks,
        rejectionReason: item.rejectionReason,
      };
    });

    const grn: DbGoodsReceiptNote = {
      id: randomUUID(),
      companyId: ctx.companyId,
      purchaseOrderId: input.purchaseOrderId,
      warehouseId: input.warehouseId,
      projectId: po.projectId,
      siteId: po.siteId,
      grnNumber,
      grnDate: new Date(input.grnDate),
      supplierChallanNumber: input.supplierChallanNumber?.trim(),
      supplierChallanDate: input.supplierChallanDate ? new Date(input.supplierChallanDate) : undefined,
      vehicleNumber: input.vehicleNumber?.trim(),
      transporterName: input.transporterName?.trim(),
      receivedByUserId: ctx.user.id,
      receivedByName: user?.fullName ?? ctx.user.id,
      status: "RECEIVED",
      remarks: input.remarks?.trim(),
      items: grnItems,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    grn.items.forEach((item) => (item.grnId = grn.id));

    const created = await this.repo.createGrn(grn);

    // Update PO item received quantities & PO status
    const updatedPoItems = po.items.map((poItem) => {
      const grnItem = input.items.find((i) => i.poItemId === poItem.id);
      if (!grnItem) return poItem;
      const newReceived = poItem.receivedQuantity + grnItem.acceptedQuantity;
      return {
        ...poItem,
        receivedQuantity: newReceived,
        pendingQuantity: Math.max(0, poItem.orderedQuantity - newReceived),
      };
    });

    const allFulfilled = updatedPoItems.every((i) => i.pendingQuantity <= 0);
    await this.repo.updatePurchaseOrder(po.id, {
      items: updatedPoItems,
      status: allFulfilled ? "FULLY_RECEIVED" : "PARTIALLY_RECEIVED",
    });

    // Post stock transaction for accepted quantities
    for (const grnItem of grnItems) {
      if (grnItem.acceptedQuantity > 0) {
        const mat = store.materials.get(grnItem.materialId);
        if (!mat) continue;

        const poItem = po.items.find((pi) => pi.id === grnItem.poItemId);
        const unitCost = poItem?.unitPrice ?? mat.standardRate;

        await inventoryRepository.executeStockTransaction({
          ledgerEntry: {
            id: randomUUID(),
            companyId: ctx.companyId,
            projectId: grn.projectId,
            siteId: grn.siteId,
            transactionType: "GOODS_RECEIPT_NOTE",
            materialId: grnItem.materialId,
            destinationWarehouseId: input.warehouseId,
            quantity: grnItem.acceptedQuantity,
            unit: mat.unitOfMeasurement as any,
            unitCost,
            totalValue: Math.round(grnItem.acceptedQuantity * unitCost * 100) / 100,
            referenceType: "GOODS_RECEIPT_NOTE",
            referenceNumber: grnNumber,
            batchNumber: grnItem.batchNumber,
            performedByUserId: ctx.user.id,
            timestamp: new Date(),
            remarks: `GRN inward receipt. Supplier challan: ${input.supplierChallanNumber ?? "N/A"}`,
          },
          targetWarehouseId: input.warehouseId,
          quantityDelta: grnItem.acceptedQuantity,
          newUnitCost: unitCost,
        });
      }
    }

    await auditService.logEvent({
      companyId: ctx.companyId,
      actorUserId: ctx.user.id,
      action: "CREATE_GRN",
      tableName: "goods_receipt_notes",
      recordId: created.id,
      newData: { grnNumber, poId: input.purchaseOrderId, itemCount: grnItems.length },
    });

    return created;
  }

  public async recordQualityInspection(
    input: UpdateGrnQualityInput,
    ctx: SecurityContext
  ): Promise<DbGoodsReceiptNote> {
    requireAuth(ctx);
    requirePermission(ctx, "Update", "inventory");

    const grn = await this.repo.findGrnById(input.grnId);
    if (!grn) throw new NotFoundError("GRN", input.grnId);
    requireTenant(ctx, grn.companyId);

    const updatedItems = grn.items.map((item) => {
      const result = input.itemResults.find((r) => r.grnItemId === item.id);
      if (!result) return item;
      return {
        ...item,
        qualityInspectionResult: result.result,
        qualityRemarks: result.remarks,
      };
    });

    const newStatus: DbGoodsReceiptNote["status"] =
      input.overallQualityResult === "PASS"
        ? "ACCEPTED"
        : input.overallQualityResult === "FAIL"
        ? "REJECTED"
        : "PARTIALLY_ACCEPTED";

    const updated = await this.repo.updateGrn(grn.id, {
      qualityInspectorId: input.qualityInspectorId,
      qualityInspectedAt: new Date(),
      overallQualityResult: input.overallQualityResult,
      qualityCertificateUrl: input.qualityCertificateUrl,
      status: newStatus,
      items: updatedItems,
    });

    return updated!;
  }

  public async listGrns(
    ctx: SecurityContext,
    filters: { purchaseOrderId?: string; projectId?: string } = {}
  ): Promise<DbGoodsReceiptNote[]> {
    requireAuth(ctx);
    requirePermission(ctx, "View", "inventory");
    return this.repo.findGrns(ctx.companyId, filters);
  }

  // ─── Supplier Invoices ─────────────────────────────────────────────────────

  public async createSupplierInvoice(
    input: CreateSupplierInvoiceInput,
    ctx: SecurityContext
  ): Promise<DbSupplierInvoice> {
    requireAuth(ctx);
    requirePermission(ctx, "Create", "inventory");

    const po = await this.repo.findPurchaseOrderById(input.purchaseOrderId);
    if (!po) throw new NotFoundError("PurchaseOrder", input.purchaseOrderId);
    requireTenant(ctx, po.companyId);

    // Prevent duplicate invoice number for same supplier
    const existing = await this.repo.findInvoices(ctx.companyId, {
      supplierId: input.supplierId,
    });
    const dup = existing.find((i) => i.invoiceNumber === input.invoiceNumber.trim());
    if (dup) {
      throw new ConflictError(`Invoice number '${input.invoiceNumber}' already exists for this supplier`);
    }

    let subtotal = 0;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    const items: DbSupplierInvoiceItem[] = input.items.map((item) => {
      const taxable = item.quantity * item.unitRate;
      const cgstAmt = item.cgstAmount ?? Math.round(taxable * (item.taxPercent / 200) * 100) / 100;
      const sgstAmt = item.sgstAmount ?? Math.round(taxable * (item.taxPercent / 200) * 100) / 100;
      const igstAmt = item.igstAmount ?? 0;
      const totalTax = cgstAmt + sgstAmt + igstAmt;
      const lineTotal = taxable + totalTax;
      subtotal += taxable;
      cgst += cgstAmt;
      sgst += sgstAmt;
      igst += igstAmt;
      return {
        id: randomUUID(),
        invoiceId: "",
        grnItemId: item.grnItemId,
        poItemId: item.poItemId,
        materialId: item.materialId,
        description: item.description.trim(),
        hsnCode: item.hsnCode,
        quantity: item.quantity,
        unit: item.unit,
        unitRate: item.unitRate,
        taxableAmount: taxable,
        taxPercent: item.taxPercent,
        cgstAmount: cgstAmt,
        sgstAmount: sgstAmt,
        igstAmount: igstAmt,
        totalTaxAmount: totalTax,
        lineTotal,
      };
    });

    const tds = input.tdsAmount ?? 0;
    const retention = input.retentionAmount ?? 0;
    const totalTax = cgst + sgst + igst;
    const totalAmount = Math.round((subtotal + totalTax - tds - retention) * 100) / 100;

    const internalRef = await this.repo.generateInvoiceRef(ctx.companyId);

    const invoice: DbSupplierInvoice = {
      id: randomUUID(),
      companyId: ctx.companyId,
      purchaseOrderId: input.purchaseOrderId,
      supplierId: input.supplierId,
      projectId: po.projectId,
      invoiceNumber: input.invoiceNumber.trim(),
      internalInvoiceRef: internalRef,
      invoiceDate: new Date(input.invoiceDate),
      dueDate: new Date(input.dueDate),
      subtotalAmount: Math.round(subtotal * 100) / 100,
      cgstAmount: Math.round(cgst * 100) / 100,
      sgstAmount: Math.round(sgst * 100) / 100,
      igstAmount: Math.round(igst * 100) / 100,
      totalTaxAmount: Math.round(totalTax * 100) / 100,
      tdsAmount: tds,
      retentionAmount: retention,
      deductionRemarks: input.deductionRemarks,
      totalAmount,
      paidAmount: 0,
      balanceDue: totalAmount,
      currency: "INR",
      status: "SUBMITTED",
      linkedGrnIds: input.linkedGrnIds,
      items,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    invoice.items.forEach((item) => (item.invoiceId = invoice.id));

    const created = await this.repo.createInvoice(invoice);

    // Update PO status to INVOICED if not already
    if (!["INVOICED", "CLOSED", "CANCELLED"].includes(po.status)) {
      await this.repo.updatePurchaseOrder(po.id, { status: "INVOICED" });
    }

    await auditService.logEvent({
      companyId: ctx.companyId,
      actorUserId: ctx.user.id,
      action: "CREATE_SUPPLIER_INVOICE",
      tableName: "supplier_invoices",
      recordId: created.id,
      newData: { ref: internalRef, invoiceNumber: input.invoiceNumber, totalAmount },
    });

    return created;
  }

  public async verifyInvoice(
    input: VerifyInvoiceInput,
    ctx: SecurityContext
  ): Promise<DbSupplierInvoice> {
    requireAuth(ctx);
    requirePermission(ctx, "Approve", "inventory");

    const invoice = await this.repo.findInvoiceById(input.invoiceId);
    if (!invoice) throw new NotFoundError("SupplierInvoice", input.invoiceId);
    requireTenant(ctx, invoice.companyId);

    const newStatus: DbSupplierInvoice["status"] =
      input.action === "VERIFIED" ? "VERIFIED" : "DISPUTED";

    const updated = await this.repo.updateInvoice(invoice.id, {
      status: newStatus,
      verificationNotes: input.notes?.trim(),
      verifiedByUserId: ctx.user.id,
      verifiedAt: new Date(),
    });

    return updated!;
  }

  public async approveInvoice(
    input: ApproveInvoiceInput,
    ctx: SecurityContext
  ): Promise<DbSupplierInvoice> {
    requireAuth(ctx);
    requirePermission(ctx, "Approve", "inventory");

    const invoice = await this.repo.findInvoiceById(input.invoiceId);
    if (!invoice) throw new NotFoundError("SupplierInvoice", input.invoiceId);
    requireTenant(ctx, invoice.companyId);

    if (invoice.status !== "VERIFIED") {
      throw new BadRequestError("Invoice must be VERIFIED before it can be approved for payment");
    }

    const updated = await this.repo.updateInvoice(invoice.id, {
      status: input.action === "APPROVED" ? "APPROVED" : "DISPUTED",
      approvedByUserId: ctx.user.id,
      approvedAt: new Date(),
    });

    return updated!;
  }

  public async listInvoices(
    ctx: SecurityContext,
    filters: { purchaseOrderId?: string; supplierId?: string; status?: string } = {}
  ): Promise<DbSupplierInvoice[]> {
    requireAuth(ctx);
    requirePermission(ctx, "View", "inventory");
    return this.repo.findInvoices(ctx.companyId, filters as any);
  }

  // ─── Payments ──────────────────────────────────────────────────────────────

  public async recordPayment(
    input: RecordProcurementPaymentInput,
    ctx: SecurityContext
  ): Promise<DbProcurementPayment> {
    requireAuth(ctx);
    requirePermission(ctx, "Create", "inventory");

    const invoice = await this.repo.findInvoiceById(input.invoiceId);
    if (!invoice) throw new NotFoundError("SupplierInvoice", input.invoiceId);
    requireTenant(ctx, invoice.companyId);

    if (invoice.status !== "APPROVED" && invoice.status !== "PARTIALLY_PAID") {
      throw new BadRequestError("Invoice must be APPROVED before recording payment");
    }

    if (input.amount <= 0) throw new BadRequestError("Payment amount must be positive");
    if (input.amount > invoice.balanceDue + 0.01) {
      throw new BadRequestError(
        `Payment amount ₹${input.amount} exceeds balance due ₹${invoice.balanceDue}`
      );
    }

    const paymentNumber = await this.repo.generatePaymentNumber(ctx.companyId);
    const payment: DbProcurementPayment = {
      id: randomUUID(),
      companyId: ctx.companyId,
      invoiceId: input.invoiceId,
      supplierId: input.supplierId,
      purchaseOrderId: input.purchaseOrderId,
      paymentNumber,
      paymentDate: new Date(input.paymentDate),
      amount: input.amount,
      currency: "INR",
      paymentMode: input.paymentMode,
      referenceNumber: input.referenceNumber?.trim(),
      bankName: input.bankName?.trim(),
      remarks: input.remarks?.trim(),
      recordedByUserId: ctx.user.id,
      createdAt: new Date(),
    };

    const created = await this.repo.createPayment(payment);

    // Update invoice paid amount and balance
    const newPaid = invoice.paidAmount + input.amount;
    const newBalance = Math.max(0, invoice.balanceDue - input.amount);
    const newStatus: DbSupplierInvoice["status"] =
      newBalance <= 0.01 ? "PAID" : "PARTIALLY_PAID";

    await this.repo.updateInvoice(invoice.id, {
      paidAmount: Math.round(newPaid * 100) / 100,
      balanceDue: Math.round(newBalance * 100) / 100,
      status: newStatus,
    });

    // Update supplier total order value
    await this.repo.updateSupplier(input.supplierId, {
      totalOrderValue: (await this.repo.findSupplierById(input.supplierId))!.totalOrderValue + input.amount,
    });

    await auditService.logEvent({
      companyId: ctx.companyId,
      actorUserId: ctx.user.id,
      action: "RECORD_PROCUREMENT_PAYMENT",
      tableName: "procurement_payments",
      recordId: created.id,
      newData: { paymentNumber, amount: input.amount, mode: input.paymentMode },
    });

    return created;
  }

  // ─── Dashboard ─────────────────────────────────────────────────────────────

  public async getDashboard(ctx: SecurityContext): Promise<ProcurementDashboardData> {
    requireAuth(ctx);
    requirePermission(ctx, "View", "inventory");

    const store = db.getStore();
    const now = new Date();
    const mtdStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const ytdStart = new Date(now.getFullYear(), 0, 1);

    const [{ data: suppliers }, { data: pos }, { data: reqs }] = await Promise.all([
      this.repo.findSuppliers(ctx.companyId, { limit: 200 }),
      this.repo.findPurchaseOrders(ctx.companyId, { limit: 200 }),
      this.repo.findRequisitions(ctx.companyId, { limit: 200 }),
    ]);

    const allInvoices = await this.repo.findInvoices(ctx.companyId, {});
    const payments = Array.from(store.procurementPayments.values()).filter(
      (p) => p.companyId === ctx.companyId
    );

    const openPos = pos.filter((p) => !["CLOSED", "CANCELLED"].includes(p.status));
    const openPoValue = openPos.reduce((s, p) => s + p.totalAmount, 0);

    const pendingApprovals = pos.filter((p) => p.status === "PENDING_APPROVAL").length
      + reqs.filter((r) => r.status === "SUBMITTED").length;

    const pendingGrns = openPos.filter((p) =>
      ["APPROVED", "SENT_TO_SUPPLIER", "ACKNOWLEDGED"].includes(p.status)
    ).length;

    const overdueInvoices = allInvoices.filter(
      (i) => !["PAID", "CANCELLED"].includes(i.status) && i.dueDate < now
    );
    const overdueInvoiceValue = overdueInvoices.reduce((s, i) => s + i.balanceDue, 0);

    const mtdPayments = payments.filter((p) => p.paymentDate >= mtdStart);
    const ytdPayments = payments.filter((p) => p.paymentDate >= ytdStart);
    const totalSpendMtd = mtdPayments.reduce((s, p) => s + p.amount, 0);
    const totalSpendYtd = ytdPayments.reduce((s, p) => s + p.amount, 0);

    // Spend by supplier category (MTD)
    const catSpend = new Map<string, number>();
    for (const payment of mtdPayments) {
      const supplier = store.suppliers.get(payment.supplierId);
      const cat = supplier?.categories[0] ?? "OTHER";
      catSpend.set(cat, (catSpend.get(cat) ?? 0) + payment.amount);
    }
    const spendByCategoryMtd = Array.from(catSpend.entries()).map(([category, amount]) => ({
      category,
      amount,
    }));

    // Top suppliers by spend
    const supplierSpend = new Map<string, { total: number; count: number }>();
    for (const payment of ytdPayments) {
      const entry = supplierSpend.get(payment.supplierId) ?? { total: 0, count: 0 };
      entry.total += payment.amount;
      const poIds = new Set(ytdPayments.filter((p) => p.supplierId === payment.supplierId).map((p) => p.purchaseOrderId));
      entry.count = poIds.size;
      supplierSpend.set(payment.supplierId, entry);
    }

    const topSuppliersBySpend = Array.from(supplierSpend.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .slice(0, 5)
      .map(([sid, data]) => ({
        supplierId: sid,
        supplierName: store.suppliers.get(sid)?.name ?? sid,
        totalSpend: data.total,
        poCount: data.count,
        rating: store.suppliers.get(sid)?.rating ?? 0,
      }));

    const pendingReqs = reqs
      .filter((r) => r.status === "SUBMITTED" || r.status === "UNDER_REVIEW")
      .slice(0, 5);

    const upcomingDeliveries = pos
      .filter(
        (p) =>
          ["APPROVED", "SENT_TO_SUPPLIER", "ACKNOWLEDGED", "PARTIALLY_RECEIVED"].includes(p.status) &&
          p.expectedDeliveryDate >= now
      )
      .sort((a, b) => a.expectedDeliveryDate.getTime() - b.expectedDeliveryDate.getTime())
      .slice(0, 5);

    return {
      activeSuppliersCount: suppliers.filter((s) => s.isActive && s.isApproved).length,
      openPoCount: openPos.length,
      openPoValue,
      pendingApprovalsCount: pendingApprovals,
      pendingGrnsCount: pendingGrns,
      overdueInvoicesCount: overdueInvoices.length,
      overdueInvoiceValue,
      totalSpendMtd,
      totalSpendYtd,
      spendByCategoryMtd,
      recentPos: pos.slice(0, 5),
      pendingRequisitions: pendingReqs,
      upcomingDeliveries,
      topSuppliersBySpend,
    };
  }
}

export const procurementService = new ProcurementService();
