"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Eye, X, Search, ArrowLeft } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import DateFilterDropdown, {
  DateFilterValue,
  buildDateRangeParams,
} from "@/components/ui/DateFilterDropdown";
import { getPMOrdersWithDepartments, UserRole } from "@/modules/project-manager/services/managerOrder.service";
import { useProjectManagerStore } from "@/store/projectManagerStore";
import { CATEGORY_IDS } from "@/constants/categories";
import ViewOrderModal from "@/modules/sales/components/ViewOrderModal";
import ProjectProgressCell from "@/modules/projects/components/ProjectProgressCell";
import ProjectProgressTimelineDropdown from "@/modules/project-manager/components/ProjectProgressTimelineDropdown";
import OrderTotalCell from "../components/OrderTotalCell";
import OrderCommitDateCell from "../components/OrderCommitDateCell";
import SalesStaffFilter from "../components/SalesStaffFilter";
import styles from "@/modules/project-manager/components/PMOrderComponents.module.css";

function getStatusBadgeStyle(status: string): React.CSSProperties {
  switch (status) {
    case "In Progress": return { background: "#eff6ff", color: "#2563eb", border: "1px solid #bfdbfe" };
    case "Packed": return { background: "#fefce8", color: "#ca8a04", border: "1px solid #fde68a" };
    case "In Transist": return { background: "#fff7ed", color: "#ea580c", border: "1px solid #fed7aa" };
    case "Delivered": return { background: "#f0fdf4", color: "#16a34a", border: "1px solid #bbf7d0" };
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
    // completion_date is in the future (> current date): show nothing
    return null;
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

function getTodayDateStr(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

function isDispatchPendingQuery(searchParams: ReturnType<typeof useSearchParams>): boolean {
  const filterVal = (searchParams.get("filter") || searchParams.get("status") || "").toLowerCase().trim();
  return (
    filterVal === "dispatch_pending" ||
    filterVal === "dispatch-pending" ||
    filterVal === "due today pending" ||
    searchParams.get("dispatch_pending") === "true"
  );
}

function OrderDispatchContent({ role = "project-manager" }: { role?: UserRole }) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const fromOverview = searchParams.get("from") === "overview";
  const dispatchPending = isDispatchPendingQuery(searchParams);

  const { selectedCategory } = useProjectManagerStore();
  const activeCategoryId = selectedCategory?.id || CATEGORY_IDS.CRYSTAL_WALL_ART;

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

  const [completionDateFilter, setCompletionDateFilter] = useState<DateFilterValue>({
    date: getTodayDateStr(),
    from: "",
    to: "",
  });
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [selectedTimelineProjectId, setSelectedTimelineProjectId] = useState<number | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const isTodaySingleDate =
        !completionDateFilter.from &&
        !completionDateFilter.to &&
        completionDateFilter.date === getTodayDateStr();

      const orderStatusParam = dispatchPending
        ? isTodaySingleDate
          ? "Due Today Pending"
          : "Not Completed"
        : "";

      const extraParams: Record<string, string | number | boolean> = {};
      if (!dispatchPending || !isTodaySingleDate) {
        Object.assign(
          extraParams,
          buildDateRangeParams(
            completionDateFilter,
            "completion_date",
            "completion_from_date",
            "completion_to_date"
          )
        );
      }
      if (dispatchPending) {
        extraParams.completion_date_asc = true;
      }
      if (selectedStaffId) {
        extraParams.created_by = Number(selectedStaffId);
      }
      const data = await getPMOrdersWithDepartments(
        currentPage,
        5,
        orderStatusParam,
        "",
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
    fetchOrders();
  }, [currentPage, completionDateFilter, selectedCategory, debouncedSearch, selectedStaffId, dispatchPending, role]);

  const handleCompletionDateFilter = (val: DateFilterValue) => {
    setCompletionDateFilter(val);
    setCurrentPage(1);
  };

  const handleDispatchPendingToggle = (nextPending: boolean) => {
    setCurrentPage(1);
    const params = new URLSearchParams(searchParams.toString());
    if (nextPending) {
      params.set("filter", "dispatch_pending");
    } else {
      params.delete("filter");
      params.delete("dispatch_pending");
      params.delete("status");
    }
    const qs = params.toString();
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
  };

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
            <h1 className={styles.title}>Orders To Dispatch</h1>
            <p className={styles.subtitle}>List of orders scheduled to be dispatched, filtered by completion date.</p>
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
              onClick={() => setSearch("")}
              className="absolute right-2 text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Clear search"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="w-px h-4 bg-slate-200" />

        <div className="flex items-center gap-1.5 text-slate-400">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
          </svg>
          <span className="text-[10px] font-bold tracking-widest text-slate-400 uppercase">DATE FILTERS:</span>
        </div>

        <div className="w-px h-4 bg-slate-200" />

        <DateFilterDropdown
          label="Completion Date"
          value={completionDateFilter}
          onChange={handleCompletionDateFilter}
          allowClear={false}
          badgeClassName="inline-flex items-center gap-1 bg-emerald-50 text-emerald-600 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide whitespace-nowrap"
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

        <div className="w-px h-4 bg-slate-200" />

        <label
          className={`inline-flex items-center gap-2 h-8 px-3 rounded-lg border text-xs font-bold cursor-pointer select-none transition-all ${
            dispatchPending
              ? "bg-orange-50 border-orange-300 text-orange-700 shadow-2xs"
              : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-white hover:border-slate-300"
          }`}
          title="Show only pending (not completed) orders scheduled for dispatch"
        >
          <input
            type="checkbox"
            checked={dispatchPending}
            onChange={(e) => handleDispatchPendingToggle(e.target.checked)}
            className="w-3.5 h-3.5 accent-orange-600 rounded border-slate-300 cursor-pointer"
          />
          <span>Dispatch Pending</span>
        </label>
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
                <tr><td colSpan={role === "project-manager" ? 11 : 10} style={{ textAlign: "center", padding: "20px" }}>Loading orders to dispatch...</td></tr>
              ) : orders.length === 0 ? (
                <tr>
                  <td colSpan={role === "project-manager" ? 11 : 10} style={{ textAlign: "center", padding: "24px" }}>
                    {dispatchPending ? "No pending dispatch orders scheduled for this date." : "No orders scheduled for this date."}
                  </td>
                </tr>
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

                            <td
                              style={{
                                fontWeight: 700,
                                fontSize: "0.78rem",
                                position: "relative",
                                zIndex: proj && selectedTimelineProjectId === proj.id ? 50 : undefined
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
                                  <div className="flex flex-col items-start">
                                    <span>{order.completion_date ? order.completion_date.split("T")[0] : "—"}</span>
                                    {getDelayStatusBadge(order.completion_date, order.completed_date || order.completed_on)}
                                  </div>
                                </td>
                                <td rowSpan={projectsCount} style={{ fontWeight: 700 }} className="align-middle capitalize">
                                  {order.created_by_name || "—"}
                                </td>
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

      <ViewOrderModal isOpen={isViewOpen} orderId={selectedOrderId} role={role} onClose={() => setIsViewOpen(false)} />
    </div>
  );
}

export function OrderDispatchPage({ role = "project-manager" }: { role?: UserRole }) {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-xs text-slate-500 font-semibold">Loading orders to dispatch...</div>}>
      <OrderDispatchContent role={role} />
    </React.Suspense>
  );
}

export default OrderDispatchPage;
