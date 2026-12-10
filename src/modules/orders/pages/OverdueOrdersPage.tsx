"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, RotateCcw, Search, X } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import DateFilterDropdown, {
  DateFilterValue,
  EMPTY_DATE_FILTER,
  buildDateRangeParams,
  hasDateFilter,
} from "@/components/ui/DateFilterDropdown";
import {
  getPMOrdersWithDepartments,
  UserRole,
} from "@/modules/project-manager/services/managerOrder.service";
import { useProjectManagerStore } from "@/store/projectManagerStore";
import { CATEGORY_IDS } from "@/constants/categories";
import ViewOrderModal from "@/modules/sales/components/ViewOrderModal";
import OrderDelayStatusBadge from "@/modules/sales/components/OrderDelayStatusBadge";
import ProjectProgressCell from "@/modules/projects/components/ProjectProgressCell";
import ProjectProgressTimelineDropdown from "@/modules/project-manager/components/ProjectProgressTimelineDropdown";
import OrderTotalCell from "../components/OrderTotalCell";
import OrderCommitDateCell from "../components/OrderCommitDateCell";
import SalesStaffFilter from "../components/SalesStaffFilter";
import styles from "@/modules/project-manager/components/PMOrderComponents.module.css";

interface OverdueProjectItem {
  id: number;
  project_name?: string | null;
  quantity?: number | null;
  departments?: Array<Record<string, unknown>>;
}

interface OverdueOrderItem {
  id: number;
  order_number?: string | null;
  customer_name?: string | null;
  customer_mobile_number?: string | null;
  final_amount?: number | null;
  payment_status?: string | null;
  commit_date?: string | null;
  completion_date?: string | null;
  completed_date?: string | null;
  completed_on?: string | null;
  created_by_name?: string | null;
  order_status?: string | null;
  projects?: OverdueProjectItem[];
}

const STATUS_BADGE_STYLES: Record<string, React.CSSProperties> = {
  "In Progress": { background: "#eff6ff", color: "#2563eb", border: "1px solid #bfdbfe" },
  Packed: { background: "#fefce8", color: "#ca8a04", border: "1px solid #fde68a" },
  "In Transist": { background: "#fff7ed", color: "#ea580c", border: "1px solid #fed7aa" },
  "In Transit": { background: "#fff7ed", color: "#ea580c", border: "1px solid #fed7aa" },
  Delivered: { background: "#f0fdf4", color: "#16a34a", border: "1px solid #bbf7d0" },
  Ongoing: { background: "#f5f3ff", color: "#7c3aed", border: "1px solid #ddd6fe" },
};

const DEFAULT_STATUS_BADGE: React.CSSProperties = {
  background: "#f1f5f9",
  color: "#64748b",
  border: "1px solid #e2e8f0",
};

function OverdueOrdersContent({ role = "project-manager" }: { role?: UserRole }) {
  const searchParams = useSearchParams();
  const fromOverview = searchParams.get("from") === "overview";

  const { selectedCategory } = useProjectManagerStore();
  const activeCategoryId = selectedCategory?.id || CATEGORY_IDS.CRYSTAL_WALL_ART;

  const [orders, setOrders] = useState<OverdueOrderItem[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [completionDateFilter, setCompletionDateFilter] = useState<DateFilterValue>(EMPTY_DATE_FILTER);
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [selectedTimelineProjectId, setSelectedTimelineProjectId] = useState<number | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    let active = true;

    const loadOverdueOrders = async () => {
      setIsLoading(true);
      try {
        const extraParams: Record<string, string | number | boolean> = {
          completion_date_asc: true,
          ...buildDateRangeParams(
            completionDateFilter,
            "completion_date",
            "completion_from_date",
            "completion_to_date"
          ),
        };
        if (selectedStaffId) {
          extraParams.created_by = Number(selectedStaffId);
        }

        const data = await getPMOrdersWithDepartments(
          currentPage,
          5,
          "Overdue",
          "",
          undefined,
          role,
          activeCategoryId,
          undefined,
          debouncedSearch.trim() || undefined,
          extraParams
        );

        if (!active) return;

        const items: OverdueOrderItem[] = data.items || [];
        setOrders(items);

        const rawCount = data.pagination?.total_count ?? items.length;
        const rawPages = data.pagination?.total_pages ?? (Math.ceil(rawCount / 5) || 1);
        setTotalCount(rawCount);
        setTotalPages(rawPages);
      } catch (err) {
        console.error("Failed to load overdue orders:", err);
        if (active) {
          setOrders([]);
          setTotalCount(0);
          setTotalPages(1);
        }
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };

    void loadOverdueOrders();

    return () => {
      active = false;
    };
  }, [currentPage, completionDateFilter, activeCategoryId, debouncedSearch, selectedStaffId, role]);

  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setCompletionDateFilter(EMPTY_DATE_FILTER);
    setSelectedStaffId("");
    setCurrentPage(1);
  };

  const hasActiveFilters = Boolean(search || selectedStaffId || hasDateFilter(completionDateFilter));
  const colSpanCount = role === "project-manager" ? 11 : 10;

  return (
    <div className={styles.container}>
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", marginBottom: "10px" }}>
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
            <h1 className={styles.title}>Overdue Orders</h1>
            <p className={styles.subtitle}>Active orders whose scheduled completion date has passed and are pending completion.</p>
          </div>
        </div>
      </div>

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
              type="button"
              onClick={() => setSearch("")}
              className="absolute right-2 text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="w-px h-4 bg-slate-200" />

        <DateFilterDropdown
          label="Completion Date"
          value={completionDateFilter}
          onChange={(val) => {
            setCompletionDateFilter(val);
            setCurrentPage(1);
          }}
          badgeClassName="inline-flex items-center gap-1 bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide whitespace-nowrap"
        />

        <div className="w-px h-4 bg-slate-200" />

        <SalesStaffFilter
          role={role}
          value={selectedStaffId}
          onChange={(staffId) => {
            setSelectedStaffId(staffId);
            setCurrentPage(1);
          }}
        />

        {hasActiveFilters && (
          <>
            <div className="w-px h-4 bg-slate-200" />
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 px-2.5 h-8 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer border border-rose-200"
              title="Reset Filters"
            >
              <RotateCcw size={13} />
              <span>Reset</span>
            </button>
          </>
        )}
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th style={{ width: "70px" }}>ORDER ID</th>
                <th style={{ width: "120px" }}>CUSTOMER</th>
                <th>PRODUCT</th>
                <th style={{ width: "45px", textAlign: "center" }}>QTY</th>
                <th style={{ width: "135px", minWidth: "130px", textAlign: "center" }}>PROGRESS</th>
                <th style={{ width: "90px" }}>TOTAL</th>
                {role === "project-manager" && <th style={{ width: "100px" }}>COMMIT DATE</th>}
                <th style={{ width: "100px" }}>COMPLETION DATE</th>
                <th style={{ width: "100px" }}>CREATED BY</th>
                <th style={{ width: "95px", textAlign: "center" }}>STATUS</th>
                <th style={{ width: "60px", textAlign: "center" }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={colSpanCount} style={{ textAlign: "center", padding: "20px" }}>
                    Loading overdue orders...
                  </td>
                </tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={colSpanCount} style={{ textAlign: "center", padding: "24px" }}>
                    No overdue orders found.
                  </td>
                </tr>
              ) : (
                orders.map((order, orderIdx) => {
                  const projectsList: Array<OverdueProjectItem | null> =
                    order.projects && order.projects.length > 0 ? order.projects : [null];
                  const projectsCount = projectsList.length;
                  const orderKey = `${order.id ?? "overdue"}-${orderIdx}`;

                  return (
                    <React.Fragment key={orderKey}>
                      {projectsList.map((proj, pIdx) => {
                        const isFirstRow = pIdx === 0;
                        const statusStyle = order.order_status
                          ? (STATUS_BADGE_STYLES[order.order_status] || DEFAULT_STATUS_BADGE)
                          : DEFAULT_STATUS_BADGE;

                        return (
                          <tr key={`${orderKey}-${proj?.id ?? pIdx}`}>
                            {isFirstRow && (
                              <>
                                <td rowSpan={projectsCount} style={{ fontWeight: 700 }} className="align-middle whitespace-nowrap text-center text-slate-400">
                                  {order.order_number ? `#${order.order_number}` : "—"}
                                </td>
                                <td rowSpan={projectsCount} style={{ fontWeight: 700 }} className="align-middle">
                                  <div>
                                    <span className="block text-slate-900">{order.customer_name || "—"}</span>
                                    {order.customer_mobile_number && (
                                      <span className="text-[10px] font-normal text-slate-400 block">
                                        {order.customer_mobile_number}
                                      </span>
                                    )}
                                  </div>
                                </td>
                              </>
                            )}

                            <td
                              style={{
                                fontWeight: 700,
                                fontSize: "0.78rem",
                                position: "relative",
                                zIndex: proj && selectedTimelineProjectId === proj.id ? 50 : undefined,
                              }}
                              className="align-middle"
                            >
                              <span
                                className={proj ? "cursor-pointer hover:text-indigo-600 transition-colors text-indigo-950 font-bold underline-offset-2 hover:underline block" : ""}
                                onClick={() => {
                                  if (proj?.id) {
                                    setSelectedTimelineProjectId(
                                      selectedTimelineProjectId === proj.id ? null : proj.id
                                    );
                                  }
                                }}
                                title={proj ? "Click to view department progress timeline" : undefined}
                              >
                                {proj ? proj.project_name : "—"}
                              </span>

                              {proj?.id && selectedTimelineProjectId === proj.id && (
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

                            <ProjectProgressCell departments={proj?.departments} />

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
                                <td rowSpan={projectsCount} className="align-middle whitespace-nowrap" style={{ color: "#64748b", fontSize: "0.775rem" }}>
                                  <div className="flex flex-col items-start gap-0.5">
                                    <span>{order.completion_date ? order.completion_date.split("T")[0] : "—"}</span>
                                    <OrderDelayStatusBadge
                                      completionDate={order.completion_date}
                                      completedDate={order.completed_date || order.completed_on}
                                    />
                                  </div>
                                </td>
                                <td rowSpan={projectsCount} style={{ fontWeight: 700 }} className="align-middle capitalize">
                                  {order.created_by_name || "—"}
                                </td>
                                <td rowSpan={projectsCount} style={{ textAlign: "center" }} className="align-middle">
                                  <span
                                    style={{
                                      display: "inline-block",
                                      padding: "3px 9px",
                                      borderRadius: "6px",
                                      fontSize: "0.70rem",
                                      fontWeight: 700,
                                      whiteSpace: "nowrap",
                                      ...statusStyle,
                                    }}
                                  >
                                    {order.order_status || "—"}
                                  </span>
                                </td>
                                <td rowSpan={projectsCount} className="align-middle">
                                  <div className={styles.actionGroup}>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setSelectedOrderId(order.id);
                                        setIsViewOpen(true);
                                      }}
                                      className={styles.actionBtn}
                                      title="View details"
                                    >
                                      <Eye size={13} />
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

      <ViewOrderModal
        isOpen={isViewOpen}
        orderId={selectedOrderId}
        role={role}
        onClose={() => setIsViewOpen(false)}
      />
    </div>
  );
}

export function OverdueOrdersPage({ role = "project-manager" }: { role?: UserRole }) {
  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-center text-xs text-slate-500 font-semibold">
          Loading overdue orders...
        </div>
      }
    >
      <OverdueOrdersContent role={role} />
    </React.Suspense>
  );
}

export default OverdueOrdersPage;
