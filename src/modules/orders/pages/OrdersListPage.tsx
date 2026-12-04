"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, ShoppingBag, Activity, Package, Truck, CheckCircle2, X, FileDown, Loader2, Search, Edit2, ArrowLeft } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import DateFilterDropdown, {
  DateFilterValue,
  EMPTY_DATE_FILTER,
  buildDateRangeParams,
} from "@/components/ui/DateFilterDropdown";
import { getPMOrders, getProjectManagerOrderStatus, UserRole } from "@/modules/project-manager/services/managerOrder.service";
import { useProjectManagerStore } from "@/store/projectManagerStore";
import { CATEGORY_IDS } from "@/constants/categories";
import ViewOrderModal from "@/modules/sales/components/ViewOrderModal";
import PMEditCompletionDateModal from "@/modules/project-manager/components/PMEditCompletionDateModal";
import ProductionOrderPdfPreviewModal from "@/modules/project-manager/components/ProductionOrderPdfPreviewModal";
import ProjectProgressTimelineDropdown from "@/modules/project-manager/components/ProjectProgressTimelineDropdown";
import OrderTotalCell from "../components/OrderTotalCell";
import OrderCommitDateCell from "../components/OrderCommitDateCell";
import SalesStaffFilter from "../components/SalesStaffFilter";
import styles from "@/modules/project-manager/components/PMOrderComponents.module.css";

// 🌟 Status tabs config with color theme
const STATUS_TABS = [
  { label: "All Orders", value: "Ongoing", dot: "#6366f1", activeBg: "#ede9fe", activeColor: "#5b21b6", activeBorder: "#c4b5fd" },
  { label: "In Progress", value: "In Progress", dot: "#3b82f6", activeBg: "#eff6ff", activeColor: "#1d4ed8", activeBorder: "#bfdbfe" },
  { label: "Packed", value: "Packed", dot: "#f59e0b", activeBg: "#fef9c3", activeColor: "#92400e", activeBorder: "#fde68a" },
  { label: "In Transist", value: "In Transist", dot: "#f97316", activeBg: "#ffedd5", activeColor: "#9a3412", activeBorder: "#fed7aa" },
  { label: "Delivered", value: "Delivered", dot: "#22c55e", activeBg: "#dcfce7", activeColor: "#166534", activeBorder: "#86efac" },
];

// 🌟 order_status → badge color mapping
function getStatusBadgeStyle(status: string): React.CSSProperties {
  switch (status) {
    case "In Progress": return { background: "#eff6ff", color: "#2563eb", border: "1px solid #bfdbfe" };
    case "Packed": return { background: "#fefce8", color: "#ca8a04", border: "1px solid #fde68a" };
    case "In Transist": return { background: "#fff7ed", color: "#ea580c", border: "1px solid #fed7aa" };
    case "Delivered": return { background: "#f0fdf4", color: "#16a34a", border: "1px solid #bbf7d0" };
    case "Confirmed":
    case "New": return { background: "#fdf2f8", color: "#db2777", border: "1px solid #fbcfe8" };
    case "Ongoing": return { background: "#f5f3ff", color: "#7c3aed", border: "1px solid #ddd6fe" };
    default: return { background: "#f1f5f9", color: "#64748b", border: "1px solid #e2e8f0" };
  }
}

// 🌟 Delay status badge based on completion_date & completed_date
function getDelayStatusBadge(completionDateStr?: string | null, completedDateStr?: string | null) {
  if (!completionDateStr) return null;

  const compDate = completionDateStr.split("T")[0];
  if (!compDate) return null;

  // 1. When completed_date is present (order is completed)
  if (completedDateStr) {
    const doneDate = completedDateStr.split("T")[0];
    if (doneDate) {
      const compTime = new Date(`${compDate}T00:00:00`).getTime();
      const doneTime = new Date(`${doneDate}T00:00:00`).getTime();

      if (!isNaN(compTime) && !isNaN(doneTime)) {
        const diffDays = Math.round((doneTime - compTime) / (1000 * 60 * 60 * 24));
        if (diffDays <= 0) {
          return (
            <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap shadow-3xs">
              On Date
            </span>
          );
        } else {
          return (
            <span className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-orange-50 text-orange-700 border border-orange-200 whitespace-nowrap shadow-3xs">
              <span className="h-1 w-1 rounded-full bg-orange-500" />
              Delayed by {diffDays} {diffDays === 1 ? "day" : "days"}
            </span>
          );
        }
      }
    }
  }

  // 2. When completed_date is null (order is not yet completed)
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  const compTime = new Date(`${compDate}T00:00:00`).getTime();
  const todayTime = new Date(`${todayStr}T00:00:00`).getTime();

  if (isNaN(compTime) || isNaN(todayTime)) return null;

  const diffDays = Math.round((todayTime - compTime) / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    const daysLeft = Math.abs(diffDays);
    if (daysLeft === 1) {
      return (
        <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 whitespace-nowrap shadow-3xs">
          1 day left
        </span>
      );
    }
    return (
      <span className="inline-block mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap shadow-3xs">
        {daysLeft} days left
      </span>
    );
  }

  if (diffDays === 0) {
    // completion_date = current date: show due today
    return (
      <span className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 whitespace-nowrap shadow-3xs">
        <span className="h-1 w-1 rounded-full bg-amber-500" />
        Due Today
      </span>
    );
  }

  // completion_date is in the past (< current date): show overdue by X day(s)
  return (
    <span className="inline-flex items-center gap-1 mt-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 whitespace-nowrap shadow-3xs">
      <span className="h-1 w-1 rounded-full bg-rose-500 animate-pulse" />
      Overdue by {diffDays} {diffDays === 1 ? "day" : "days"}
    </span>
  );
}

function normalizeOrderTabParam(raw?: string | null): string {
  const s = (raw || "").toLowerCase().trim();
  if (s === "in progress" || s === "in_progress") return "In Progress";
  if (s === "packed") return "Packed";
  if (s === "in transit" || s === "in transist" || s === "in_transit") return "In Transist";
  if (s === "delivered") return "Delivered";
  return "Ongoing";
}

function OrdersListContent({ role = "project-manager" }: { role?: UserRole }) {
  const { selectedCategory } = useProjectManagerStore();
  const activeCategoryId = selectedCategory?.id || CATEGORY_IDS.CRYSTAL_WALL_ART;
  const searchParams = useSearchParams();
  const fromOverview = searchParams.get("from") === "overview";
  const initialStatusTab = normalizeOrderTabParam(
    searchParams.get("status") || searchParams.get("order_status") || searchParams.get("tab")
  );

  const [orders, setOrders] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // 🌟 Search across all text fields
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // 🌟 Filters
  const [activeTab, setActiveTab] = useState(initialStatusTab);

  useEffect(() => {
    const nextTab = normalizeOrderTabParam(
      searchParams.get("status") || searchParams.get("order_status") || searchParams.get("tab")
    );
    if (nextTab !== activeTab && (searchParams.get("status") || searchParams.get("order_status") || searchParams.get("tab"))) {
      setActiveTab(nextTab);
      setCurrentPage(1);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);
  const [commitDateFilter, setCommitDateFilter] = useState<DateFilterValue>(EMPTY_DATE_FILTER);
  const [completionDateFilter, setCompletionDateFilter] = useState<DateFilterValue>(EMPTY_DATE_FILTER);
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [selectedEditOrder, setSelectedEditOrder] = useState<any | null>(null);
  const [isEditDateOpen, setIsEditDateOpen] = useState(false);
  const [selectedTimelineProjectId, setSelectedTimelineProjectId] = useState<number | null>(null);
  const [previewPdfOrder, setPreviewPdfOrder] = useState<{ id: number; orderNumber?: string } | null>(null);
  const [isPreviewPdfOpen, setIsPreviewPdfOpen] = useState(false);

  // 🌟 KPI stats state
  const [kpis, setKpis] = useState<any>({
    ongoing_orders: 0,
    in_progress: 0,
    packed: 0,
    in_transit: 0,
    in_transist: 0,
    delivered: 0
  });

  const fetchKpis = async () => {
    try {
      const res = await getProjectManagerOrderStatus({ upto_today: true, category_id: activeCategoryId }, role);
      if (res && res.success !== false) {
        const data = res.data || res;
        setKpis(data);
      }
    } catch (err) {
      console.error("Failed to fetch KPIs:", err);
    }
  };

  const fetchAllOrders = async () => {
    setIsLoading(true);
    try {
      fetchKpis();
      const extraParams: Record<string, any> = {
        completion_date_asc: true,
        ...buildDateRangeParams(commitDateFilter, "commit_date", "commit_from_date", "commit_to_date"),
        ...buildDateRangeParams(completionDateFilter, "completion_date", "completion_from_date", "completion_to_date"),
      };
      if (selectedStaffId) {
        extraParams.created_by = Number(selectedStaffId);
      }
      const data = await getPMOrders(
        currentPage,
        5,
        activeTab,
        undefined,
        undefined,
        role,
        activeCategoryId,
        undefined,
        debouncedSearch.trim() || undefined,
        extraParams
      );
      const items = data.items || [];
      setOrders(items);

      const rawCount = data.pagination?.total_count && data.pagination.total_count > 0
        ? data.pagination.total_count
        : (items.length >= 5 ? items.length + 5 : items.length);

      const rawPages = data.pagination?.total_pages && data.pagination.total_pages > 0
        ? data.pagination.total_pages
        : Math.ceil(rawCount / 5);

      setTotalCount(rawCount);
      setTotalPages(rawPages);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAllOrders();
  }, [currentPage, activeTab, commitDateFilter, completionDateFilter, selectedCategory, debouncedSearch, selectedStaffId]);

  const handleTabChange = (tab: string) => { setActiveTab(tab); setCurrentPage(1); };
  const handleCommitDateFilter = (val: DateFilterValue) => { setCommitDateFilter(val); setCurrentPage(1); };
  const handleCompletionDateFilter = (val: DateFilterValue) => { setCompletionDateFilter(val); setCurrentPage(1); };

  return (
    <div className={styles.container}>
      {/* 🌟 Row 1: Title left, Tab Slider right */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginBottom: "10px" }}>
        {/* Title */}
        <div className="flex items-center gap-3">
          {fromOverview && (
            <Link
              href={`/${role}`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-bold transition-all shadow-3xs cursor-pointer shrink-0"
              title="Return to Overview"
            >
              <ArrowLeft size={14} /> Back to Overview
            </Link>
          )}
          <div>
            <h1 className={styles.title}>All Production Orders</h1>
            <p className={styles.subtitle}>Full historical audit list of active and locked production orders.</p>
          </div>
        </div>

        {/* Status Tabs — right side only */}
        <div style={{
          display: "flex",
          background: "#f8fafc",
          borderRadius: "12px",
          padding: "5px",
          gap: "3px",
          flexShrink: 0,
          border: "1px solid #e2e8f0",
          boxShadow: "0 1px 3px rgba(0,0,0,0.06)",
        }}>
          {STATUS_TABS.map((tab) => {
            const isActive = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => handleTabChange(tab.value)}
                style={{
                  display: "flex", alignItems: "center", gap: "6px",
                  padding: "7px 14px", borderRadius: "8px", fontSize: "0.775rem",
                  fontWeight: isActive ? 700 : 500,
                  border: isActive ? `1px solid ${tab.activeBorder}` : "1px solid transparent",
                  cursor: "pointer",
                  transition: "all 0.18s ease",
                  background: isActive ? tab.activeBg : "transparent",
                  color: isActive ? tab.activeColor : "#64748b",
                  boxShadow: isActive ? "0 1px 4px rgba(0,0,0,0.08)" : "none",
                  whiteSpace: "nowrap",
                }}
              >
                <span style={{
                  width: "7px", height: "7px", borderRadius: "50%", flexShrink: 0,
                  background: isActive ? tab.dot : "#cbd5e1",
                  transition: "background 0.18s",
                }} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 🌟 KPI Cards Grid */}
      <div style={{
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
        gap: "16px",
        marginBottom: "20px"
      }}>
        {/* Card 1: Ongoing Orders */}
        <div style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "12px",
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
          position: "relative"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>Ongoing Orders</span>
            <div style={{ width: "28px", height: "28px", borderRadius: "8px", display: "flex", alignItems: "center", justifyItems: "center", justifyContent: "center", background: "#f5f3ff", color: "#7c3aed", flexShrink: 0 }}>
              <ShoppingBag size={14} />
            </div>
          </div>
          <strong style={{ fontSize: "1.6rem", fontWeight: 800, color: "#0f172a", marginTop: "2px" }}>{kpis.ongoing_orders ?? 0}</strong>
        </div>

        {/* Card 2: In Progress */}
        <div style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "12px",
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
          position: "relative"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>In Progress</span>
            <div style={{ width: "28px", height: "28px", borderRadius: "8px", display: "flex", alignItems: "center", justifyItems: "center", justifyContent: "center", background: "#eff6ff", color: "#2563eb", flexShrink: 0 }}>
              <Activity size={14} />
            </div>
          </div>
          <strong style={{ fontSize: "1.6rem", fontWeight: 800, color: "#0f172a", marginTop: "2px" }}>{kpis.in_progress ?? 0}</strong>
        </div>

        {/* Card 3: Packed */}
        <div style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "12px",
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
          position: "relative"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>Packed</span>
            <div style={{ width: "28px", height: "28px", borderRadius: "8px", display: "flex", alignItems: "center", justifyItems: "center", justifyContent: "center", background: "#fefce8", color: "#ca8a04", flexShrink: 0 }}>
              <Package size={14} />
            </div>
          </div>
          <strong style={{ fontSize: "1.6rem", fontWeight: 800, color: "#0f172a", marginTop: "2px" }}>{kpis.packed ?? 0}</strong>
        </div>

        {/* Card 4: In Transit */}
        <div style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "12px",
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
          position: "relative"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>In Transit</span>
            <div style={{ width: "28px", height: "28px", borderRadius: "8px", display: "flex", alignItems: "center", justifyItems: "center", justifyContent: "center", background: "#fff7ed", color: "#ea580c", flexShrink: 0 }}>
              <Truck size={14} />
            </div>
          </div>
          <strong style={{ fontSize: "1.6rem", fontWeight: 800, color: "#0f172a", marginTop: "2px" }}>{kpis.in_transist ?? kpis.in_transit ?? 0}</strong>
        </div>

        {/* Card 5: Delivered */}
        <div style={{
          background: "#ffffff",
          border: "1px solid #cbd5e1",
          borderRadius: "12px",
          padding: "16px 20px",
          display: "flex",
          flexDirection: "column",
          gap: "6px",
          boxShadow: "0 1px 3px rgba(0,0,0,0.02)",
          position: "relative"
        }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#64748b", textTransform: "uppercase", letterSpacing: "0.5px" }}>Delivered</span>
            <div style={{ width: "28px", height: "28px", borderRadius: "8px", display: "flex", alignItems: "center", justifyItems: "center", justifyContent: "center", background: "#f0fdf4", color: "#16a34a", flexShrink: 0 }}>
              <CheckCircle2 size={14} />
            </div>
          </div>
          <strong style={{ fontSize: "1.6rem", fontWeight: 800, color: "#0f172a", marginTop: "2px" }}>{kpis.delivered ?? 0}</strong>
        </div>
      </div>

      {/* 🌟 Row 2: Search & Date filter bar */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xs flex items-center gap-3 px-4 py-2.5 w-fit mb-4 flex-wrap">
        {/* Search across all text fields */}
        <div className="relative flex items-center min-w-[220px] sm:w-72">
          <Search size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search orders, customer, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-7 h-8 text-xs font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-indigo-600 focus:bg-white transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2 text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Divider */}
        <div className="w-px h-4 bg-slate-200" />

        {/* Funnel icon + label */}
        <div className="flex items-center gap-1.5 text-slate-400">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">DATE FILTERS:</span>
        </div>

        {/* Divider */}
        <div className="w-px h-4 bg-slate-200" />

        {/* Commit Date */}
        <DateFilterDropdown
          label="Commit"
          value={commitDateFilter}
          onChange={handleCommitDateFilter}
          badgeClassName="inline-flex items-center gap-1 bg-indigo-50 text-indigo-600 border border-indigo-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide whitespace-nowrap"
        />

        {/* Divider */}
        <div className="w-px h-4 bg-slate-200" />

        {/* Completion Date */}
        <DateFilterDropdown
          label="Completion Date"
          value={completionDateFilter}
          onChange={handleCompletionDateFilter}
          badgeClassName="inline-flex items-center gap-1 bg-emerald-50 text-emerald-600 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide whitespace-nowrap"
        />

        {/* Divider */}
        <div className="w-px h-4 bg-slate-200" />

        {/* Sales Staff (created_by) Filter */}
        <SalesStaffFilter
          role={role}
          value={selectedStaffId}
          onChange={(staffId) => {
            setSelectedStaffId(staffId);
            setCurrentPage(1);
          }}
        />
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th style={{ minWidth: "90px" }}>ORDER ID</th>
                <th style={{ minWidth: "140px" }}>CUSTOMER</th>
                <th style={{ minWidth: "160px" }}>PRODUCT</th>
                <th style={{ minWidth: "60px", textAlign: "center" }}>QTY</th>
                <th style={{ minWidth: "90px" }}>TOTAL</th>
                {role === "project-manager" && <th style={{ minWidth: "105px" }}>COMMIT DATE</th>}
                <th style={{ minWidth: "120px" }}>COMPLETION DATE</th>
                <th style={{ minWidth: "110px" }}>CREATED BY</th>
                <th style={{ minWidth: "110px", textAlign: "center" }}>STATUS</th>
                <th style={{ minWidth: "105px", textAlign: "center" }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={role === "project-manager" ? 10 : 9} style={{ textAlign: "center", padding: "20px" }}>Loading production register...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={role === "project-manager" ? 10 : 9} style={{ textAlign: "center", padding: "24px" }}>No orders found.</td></tr>
              ) : (
                orders.map((order) => {
                  const projectsList = order.projects && order.projects.length > 0 ? order.projects : [null];
                  const projectsCount = projectsList.length;

                  return (
                    <React.Fragment key={order.id}>
                      {projectsList.map((proj: any, pIdx: number) => {
                        const isFirstRow = pIdx === 0;

                        return (
                          <tr key={`${order.id}-${proj?.id || pIdx}`}>
                            {/* Order ID & Customer (RowSpan) */}
                            {isFirstRow && (
                              <>
                                <td rowSpan={projectsCount} style={{ fontWeight: 700 }} className="align-middle whitespace-nowrap text-center text-slate-400">
                                  {order.order_number ? `#${order.order_number}` : "—"}
                                </td>
                                <td rowSpan={projectsCount} style={{ fontWeight: 700 }} className="align-middle">
                                  {order.customer_name}
                                </td>
                              </>
                            )}

                            {/* Product & Qty */}
                            <td style={{ fontWeight: 700, fontSize: "0.78rem" }} className="relative">
                              <span
                                className="hover:text-indigo-600 transition-colors cursor-pointer border-b border-dashed border-slate-300"
                                onClick={() => {
                                  if (proj) {
                                    setSelectedTimelineProjectId(
                                      selectedTimelineProjectId === proj.id ? null : proj.id
                                    );
                                  }
                                }}
                                title="Click to view department progress timeline"
                              >
                                {proj ? proj.project_name : "—"}
                              </span>

                              {proj && selectedTimelineProjectId === proj.id && (
                                <ProjectProgressTimelineDropdown
                                  projectId={proj.id}
                                  onClose={() => setSelectedTimelineProjectId(null)}
                                  position="bottom"
                                  role={role}
                                />
                              )}
                            </td>
                            <td style={{ textAlign: "center", color: "#64748b" }}>
                              {proj ? proj.quantity : "—"}
                            </td>

                            {/* Total, Completed Date, Created By, Status, Actions (RowSpan) */}
                            {isFirstRow && (
                              <>
                                <OrderTotalCell
                                  amount={order.final_amount}
                                  paymentStatus={order.payment_status}
                                  rowSpan={projectsCount}
                                />
                                {role === "project-manager" && (
                                  <OrderCommitDateCell date={order.commit_date} rowSpan={projectsCount} />
                                )}
                                {/* ✅ COMPLETED DATE (completion_date) */}
                                <td rowSpan={projectsCount} className="align-middle whitespace-nowrap" style={{ color: "#64748b", fontSize: "0.775rem" }}>
                                  <div className="flex flex-col items-start">
                                    <span>{order.completion_date ? order.completion_date.split("T")[0] : "—"}</span>
                                    {getDelayStatusBadge(order.completion_date, order.completed_date || order.completed_on)}
                                  </div>
                                </td>
                                <td rowSpan={projectsCount} style={{ fontWeight: 700 }} className="align-middle capitalize">
                                  {order.created_by_name || "—"}
                                </td>
                                {/* 🌟 Real order_status badge */}
                                <td rowSpan={projectsCount} style={{ textAlign: "center" }} className="align-middle">
                                  <span style={{
                                    display: "inline-block",
                                    padding: "3px 9px",
                                    borderRadius: "6px",
                                    fontSize: "0.70rem",
                                    fontWeight: 700,
                                    whiteSpace: "nowrap",
                                    ...getStatusBadgeStyle(order.order_status),
                                  }}>
                                    {order.order_status || "—"}
                                  </span>
                                </td>
                                <td rowSpan={projectsCount} className="align-middle">
                                  <div className={styles.actionGroup}>
                                    <button
                                      onClick={() => { setSelectedOrderId(order.id); setIsViewOpen(true); }}
                                      className={styles.actionBtn}
                                      title="View details"
                                    >
                                      <Eye size={13} />
                                    </button>
                                    {role === "project-manager" && (
                                      <button
                                        onClick={() => {
                                          setSelectedEditOrder(order);
                                          setIsEditDateOpen(true);
                                        }}
                                        className={styles.actionBtn}
                                        title="Edit Order Details / Completion Date"
                                      >
                                        <Edit2 size={13} className="text-indigo-600" />
                                      </button>
                                    )}
                                    <button
                                      onClick={() => {
                                        setPreviewPdfOrder({ id: order.id, orderNumber: order.order_number });
                                        setIsPreviewPdfOpen(true);
                                      }}
                                      className={styles.actionBtn}
                                      title="Preview & Download Production Order PDF"
                                    >
                                      <FileDown size={13} className="text-indigo-600" />
                                    </button>
                                  </div>
                                </td>
                              </>
                            )}
                          </tr>
                        );
                      })}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {!isLoading && orders.length > 0 && (
          <div className={styles.paginationRow}>
            <div className={styles.resultsText}>
              Showing page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({totalCount} orders)
            </div>
            <Pagination
              total={totalCount}
              limit={5}
              activePage={currentPage}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        )}
      </div>

      <ViewOrderModal isOpen={isViewOpen} orderId={selectedOrderId} role={role} onClose={() => setIsViewOpen(false)} />

      <PMEditCompletionDateModal
        isOpen={isEditDateOpen}
        order={selectedEditOrder}
        role={role}
        onClose={() => {
          setIsEditDateOpen(false);
          setSelectedEditOrder(null);
        }}
        onSuccess={() => {
          setIsEditDateOpen(false);
          setSelectedEditOrder(null);
          fetchAllOrders();
        }}
      />

      <ProductionOrderPdfPreviewModal
        isOpen={isPreviewPdfOpen}
        orderId={previewPdfOrder?.id ?? null}
        orderNumber={previewPdfOrder?.orderNumber}
        role={role}
        onClose={() => {
          setIsPreviewPdfOpen(false);
          setPreviewPdfOrder(null);
        }}
      />
    </div>
  );
}

export function OrdersListPage({ role = "project-manager" }: { role?: UserRole }) {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-xs text-slate-500 font-semibold">Loading orders...</div>}>
      <OrdersListContent role={role} />
    </React.Suspense>
  );
}

export default OrdersListPage;
