"use client";

// ==============================================================================
// CONSTRUCT360 PROCUREMENT EXECUTIVE DASHBOARD
// KPIs, Spend Analytics, Approval Queue, Upcoming Deliveries, Supplier Health
// ==============================================================================

import React, { useEffect, useState } from "react";
import {
  ShoppingCart,
  TrendingUp,
  Clock,
  AlertCircle,
  RefreshCw,
  Package,
  FileText,
  Truck,
  CheckCircle,
  ArrowRight,
  IndianRupee,
  Users,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusMark } from "@/components/ui/status-mark";
import { Skeleton } from "@/components/ui/skeleton";
import { formatMoney, formatDate } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { PoStatus, PurchaseRequisitionStatus } from "@/server/db/types";

interface DashboardData {
  activeSuppliersCount: number;
  openPoCount: number;
  openPoValue: number;
  pendingApprovalsCount: number;
  pendingGrnsCount: number;
  overdueInvoicesCount: number;
  overdueInvoiceValue: number;
  totalSpendMtd: number;
  totalSpendYtd: number;
  spendByCategoryMtd: Array<{ category: string; amount: number }>;
  recentPos: DashboardPurchaseOrder[];
  pendingRequisitions: DashboardRequisition[];
  upcomingDeliveries: DashboardPurchaseOrder[];
  topSuppliersBySpend: Array<{
    supplierId: string;
    supplierName: string;
    totalSpend: number;
    poCount: number;
    rating: number;
  }>;
}

interface DashboardPurchaseOrder {
  id: string;
  poNumber: string;
  supplierName: string;
  totalAmount: number;
  expectedDeliveryDate: string;
  status: PoStatus;
}

interface DashboardRequisition {
  id: string;
  requisitionNumber: string;
  title: string;
  priority: "LOW" | "NORMAL" | "HIGH" | "URGENT";
  requestedByName?: string;
  status: PurchaseRequisitionStatus;
}

const PO_STATUS_TONE: Record<string, "success" | "warning" | "danger" | "info" | "neutral"> = {
  DRAFT: "neutral",
  PENDING_APPROVAL: "warning",
  APPROVED: "info",
  SENT_TO_SUPPLIER: "info",
  ACKNOWLEDGED: "info",
  PARTIALLY_RECEIVED: "warning",
  FULLY_RECEIVED: "success",
  INVOICED: "success",
  CLOSED: "neutral",
  CANCELLED: "danger",
};

const PO_STATUS_LABEL: Record<string, string> = {
  DRAFT: "Draft",
  PENDING_APPROVAL: "Pending Approval",
  APPROVED: "Approved",
  SENT_TO_SUPPLIER: "Sent to Supplier",
  ACKNOWLEDGED: "Acknowledged",
  PARTIALLY_RECEIVED: "Partial Receipt",
  FULLY_RECEIVED: "Fully Received",
  INVOICED: "Invoiced",
  CLOSED: "Closed",
  CANCELLED: "Cancelled",
};

function KpiCard({
  icon,
  label,
  value,
  sub,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  sub?: string;
  tone?: "default" | "warning" | "danger";
}) {
  return (
    <div
      className={cn(
        "surface-panel flex flex-col gap-2 p-4",
        tone === "warning" && "border-warning/40",
        tone === "danger" && "border-danger/40"
      )}
    >
      <div className="flex items-center gap-2 text-muted">
        {icon}
        <span className="text-[11px] font-semibold uppercase tracking-[0.08em]">{label}</span>
      </div>
      <p
        className={cn(
          "num text-2xl font-bold leading-none",
          tone === "warning" && "text-warning",
          tone === "danger" && "text-danger"
        )}
      >
        {value}
      </p>
      {sub && <p className="text-[12px] text-muted">{sub}</p>}
    </div>
  );
}

export default function ProcurementDashboard({
  onNavigate,
}: {
  onNavigate?: (tab: string) => void;
}) {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch_ = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/procurement/dashboard", {
        headers: { "x-construct-csrf": "1" },
      });
      const json = await res.json();
      if (json.success && json.data) {
        setData(json.data);
      } else {
        setError(json.error?.message || "Failed to load procurement dashboard");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Network error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetch_();
  }, []);

  if (loading && !data) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <Skeleton key={i} className="h-24 rounded" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="rounded border border-danger/40 bg-danger/5 p-6 text-sm">
        <div className="flex items-center gap-2 font-semibold text-danger">
          <AlertCircle className="h-4 w-4" />
          Error loading procurement analytics
        </div>
        <p className="mt-1 text-[12px] text-muted">{error}</p>
        <Button onClick={fetch_} className="mt-3">Retry</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight">Procurement Command</h2>
          <p className="text-[12px] text-muted">
            Supplier relationships, purchase orders, goods receipts, and supplier invoice lifecycle
          </p>
        </div>
        <Button onClick={fetch_} variant="ghost" className="gap-2 self-start">
          <RefreshCw className="h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <KpiCard
          icon={<Users className="h-4 w-4" />}
          label="Active Suppliers"
          value={String(data.activeSuppliersCount)}
          sub="Approved & active"
        />
        <KpiCard
          icon={<ShoppingCart className="h-4 w-4" />}
          label="Open POs"
          value={String(data.openPoCount)}
          sub={formatMoney(data.openPoValue, "INR", "en-IN")}
        />
        <KpiCard
          icon={<Clock className="h-4 w-4" />}
          label="Pending Approvals"
          value={String(data.pendingApprovalsCount)}
          tone={data.pendingApprovalsCount > 0 ? "warning" : "default"}
          sub="PRs + POs awaiting"
        />
        <KpiCard
          icon={<Truck className="h-4 w-4" />}
          label="Pending GRNs"
          value={String(data.pendingGrnsCount)}
          sub="Deliveries expected"
        />
        <KpiCard
          icon={<AlertCircle className="h-4 w-4" />}
          label="Overdue Invoices"
          value={String(data.overdueInvoicesCount)}
          tone={data.overdueInvoicesCount > 0 ? "danger" : "default"}
          sub={data.overdueInvoicesCount > 0 ? formatMoney(data.overdueInvoiceValue, "INR", "en-IN") : "All current"}
        />
        <KpiCard
          icon={<IndianRupee className="h-4 w-4" />}
          label="Spend MTD"
          value={formatMoney(data.totalSpendMtd, "INR", "en-IN")}
          sub="This month"
        />
        <KpiCard
          icon={<TrendingUp className="h-4 w-4" />}
          label="Spend YTD"
          value={formatMoney(data.totalSpendYtd, "INR", "en-IN")}
          sub="This financial year"
        />
        <KpiCard
          icon={<Package className="h-4 w-4" />}
          label="MTD Categories"
          value={String(data.spendByCategoryMtd.length)}
          sub="Material categories"
        />
      </div>

      {/* Middle row: Upcoming Deliveries + Top Suppliers */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Upcoming Deliveries */}
        <div className="surface-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[13px] font-semibold">Upcoming Deliveries</h3>
            <Button variant="ghost" onClick={() => onNavigate?.("purchase-orders")} className="gap-1 text-[12px]">
              View all <ArrowRight className="h-3 w-3" />
            </Button>
          </div>
          {data.upcomingDeliveries.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-muted">No upcoming deliveries</p>
          ) : (
            <div className="space-y-2">
              {data.upcomingDeliveries.map((po) => (
                <div
                  key={po.id}
                  className="flex items-center justify-between rounded border border-line bg-canvas px-3 py-2"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-medium">{po.poNumber}</p>
                    <p className="truncate text-[12px] text-muted">{po.supplierName}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="num text-[12px] font-semibold">{formatMoney(po.totalAmount, "INR", "en-IN")}</p>
                    <p className="text-[11px] text-muted">
                      {formatDate(po.expectedDeliveryDate, "en-IN")}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Suppliers */}
        <div className="surface-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[13px] font-semibold">Top Suppliers by Spend (YTD)</h3>
            <Button variant="ghost" onClick={() => onNavigate?.("suppliers")} className="gap-1 text-[12px]">
              All suppliers <ArrowRight className="h-3 w-3" />
            </Button>
          </div>
          {data.topSuppliersBySpend.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-muted">No spend data yet</p>
          ) : (
            <div className="space-y-2">
              {data.topSuppliersBySpend.map((s, i) => (
                <div
                  key={s.supplierId}
                  className="flex items-center gap-3 rounded border border-line bg-canvas px-3 py-2"
                >
                  <span className="num flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-line text-[10px] font-bold">
                    {i + 1}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13px] font-medium">{s.supplierName}</p>
                    <p className="text-[11px] text-muted">{s.poCount} orders · ★ {s.rating.toFixed(1)}</p>
                  </div>
                  <p className="num shrink-0 text-[13px] font-semibold">{formatMoney(s.totalSpend, "INR", "en-IN")}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Bottom row: Recent POs + Pending Requisitions */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Recent POs */}
        <div className="surface-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[13px] font-semibold">Recent Purchase Orders</h3>
            <Button variant="ghost" onClick={() => onNavigate?.("purchase-orders")} className="gap-1 text-[12px]">
              View all <ArrowRight className="h-3 w-3" />
            </Button>
          </div>
          {data.recentPos.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-muted">No purchase orders yet</p>
          ) : (
            <div className="space-y-1">
              {data.recentPos.map((po) => (
                <div
                  key={po.id}
                  className="flex items-center justify-between border-b border-line py-2 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium">{po.poNumber}</p>
                    <p className="truncate text-[12px] text-muted">{po.supplierName}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <StatusMark
                      tone={PO_STATUS_TONE[po.status] ?? "neutral"}
                      label={PO_STATUS_LABEL[po.status] ?? po.status}
                    />
                    <p className="num mt-0.5 text-[11px] text-muted">{formatMoney(po.totalAmount, "INR", "en-IN")}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pending Requisitions */}
        <div className="surface-panel p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-[13px] font-semibold">Pending Requisitions</h3>
            <Button variant="ghost" onClick={() => onNavigate?.("requisitions")} className="gap-1 text-[12px]">
              View all <ArrowRight className="h-3 w-3" />
            </Button>
          </div>
          {data.pendingRequisitions.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-muted">No pending requisitions</p>
          ) : (
            <div className="space-y-1">
              {data.pendingRequisitions.map((req) => (
                <div
                  key={req.id}
                  className="flex items-center justify-between border-b border-line py-2 last:border-b-0"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium">{req.requisitionNumber}</p>
                    <p className="truncate text-[12px] text-muted">{req.title}</p>
                  </div>
                  <div className="shrink-0 text-right">
                    <span
                      className={cn(
                        "inline-block rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase",
                        req.priority === "URGENT" && "bg-danger/10 text-danger",
                        req.priority === "HIGH" && "bg-warning/10 text-warning",
                        req.priority === "NORMAL" && "bg-info/10 text-info",
                        req.priority === "LOW" && "bg-line text-muted"
                      )}
                    >
                      {req.priority}
                    </span>
                    <p className="mt-0.5 text-[11px] text-muted">{req.requestedByName}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Spend by Category MTD */}
      {data.spendByCategoryMtd.length > 0 && (
        <div className="surface-panel p-4">
          <h3 className="mb-3 text-[13px] font-semibold">Spend by Category (MTD)</h3>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {data.spendByCategoryMtd
              .slice().sort((a, b) => b.amount - a.amount)
              .map((cat) => (
                <div key={cat.category} className="rounded border border-line bg-canvas p-3">
                  <p className="truncate text-[11px] font-semibold uppercase tracking-wide text-muted">
                    {cat.category.replace(/_/g, " ")}
                  </p>
                  <p className="num mt-1 text-[15px] font-bold">{formatMoney(cat.amount, "INR", "en-IN")}</p>
                </div>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
