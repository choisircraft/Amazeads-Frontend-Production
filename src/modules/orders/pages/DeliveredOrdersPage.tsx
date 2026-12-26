"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, DollarSign, Eye, Search, X, RotateCcw, Filter } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import DateFilterDropdown, {
  DateFilterValue,
  EMPTY_DATE_FILTER,
  buildDateRangeParams,
} from "@/components/ui/DateFilterDropdown";
import { getCourierOrders, getDeliveryTypes } from "@/modules/project-manager/services/courierTracking.service";
import ViewOrderModal from "@/modules/sales/components/ViewOrderModal";
import ProjectProgressTimelineDropdown from "@/modules/project-manager/components/ProjectProgressTimelineDropdown";
import SalesStaffFilter from "../components/SalesStaffFilter";
import OrderActionCell from "../components/OrderActionCell";
import styles from "@/modules/project-manager/components/PMOrderComponents.module.css";
import { useProjectManagerStore } from "@/store/projectManagerStore";
import { useSalesStore } from "@/store/salesStore";
import { CATEGORY_IDS } from "@/constants/categories";
import { UserRole } from "@/modules/project-manager/services/managerOrder.service";
import { formatDateStyle } from "@/lib/formatDate";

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

export function DeliveredOrdersPage({ role = "project-manager" }: { role?: UserRole }) {
  const pmCategory = useProjectManagerStore((s) => s.selectedCategory);
  const salesCategory = useSalesStore((s) => s.selectedCategory);
  const selectedCategory = role === "sales" ? salesCategory : pmCategory;
  const activeCategoryId = selectedCategory?.id || CATEGORY_IDS.CRYSTAL_WALL_ART;
  const [orders, setOrders] = useState<any[]>([]);
  const [deliveryTypes, setDeliveryTypes] = useState<any[]>([]);
  const [deliveryTypeFilter, setDeliveryTypeFilter] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [completionDateFilter, setCompletionDateFilter] = useState<DateFilterValue>(EMPTY_DATE_FILTER);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Search Filter State
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [selectedTimelineProjectId, setSelectedTimelineProjectId] = useState<number | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);

  useEffect(() => {
    getDeliveryTypes(role).then(setDeliveryTypes).catch(console.error);
  }, [role]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchOrders = async () => {
    setIsLoading(true);
    try {
      const filters: any = {
        category_id: activeCategoryId,
        ...buildDateRangeParams(
          completionDateFilter,
          "completion_date",
          "completion_from_date",
          "completion_to_date"
        ),
      };
      if (debouncedSearch.trim()) filters.search = debouncedSearch.trim();
      if (deliveryTypeFilter) filters.delivery_type_id = Number(deliveryTypeFilter);
      if (selectedStaffId) filters.created_by = Number(selectedStaffId);

      const data = await getCourierOrders(currentPage, 5, "Delivered", filters, role);
      setOrders(data.items || []);
      setTotalPages(data.pagination?.total_pages || 1);
      setTotalCount(data.pagination?.total_count || (data.items || []).length);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [currentPage, activeCategoryId, role, debouncedSearch, deliveryTypeFilter, selectedStaffId, completionDateFilter]);

  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setDeliveryTypeFilter("");
    setSelectedStaffId("");
    setCompletionDateFilter(EMPTY_DATE_FILTER);
    setCurrentPage(1);
  };

  const getResolvedDeliveryTypeName = (order: any): string => {
    if (order.delivery_type_name) return order.delivery_type_name;
    const found = deliveryTypes.find((dt) => dt.id === order.delivery_type_id);
    return found?.name || "—";
  };

  const totalRevenue = orders.reduce((sum, o) => sum + (o.final_amount || 0), 0);

  return (
    <div className={styles.container}>
      <div className={styles.headerRow}>
        <h1 className={styles.title}>{role === "sales" ? "Delivered Orders" : "Courier & Tracking — Delivered Orders"}</h1>
        <p className={styles.subtitle}>Read-only historical register of fully delivered customer orders.</p>
      </div>

      {/* KPI Section */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="p-3 rounded-lg bg-emerald-50 text-emerald-600">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Delivered Orders</span>
            <span className="text-lg font-extrabold text-slate-900">{totalCount}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="p-3 rounded-lg bg-indigo-50 text-indigo-600">
            <DollarSign size={20} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Closed Revenue</span>
            <span className="text-lg font-extrabold text-slate-900">₹{totalRevenue.toLocaleString("en-IN")}</span>
          </div>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-slate-600">
        <div className="flex flex-wrap items-center gap-3 flex-1">
          {/* Universal Search Input */}
          <div className="relative flex items-center min-w-[240px] sm:w-80">
            <Search size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search order #, customer, phone, tracking..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-8 h-9 text-xs font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-indigo-600 focus:bg-white transition-all"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className="absolute right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                title="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1 font-bold text-slate-700 uppercase text-[10px]">
            <Filter size={14} className="text-indigo-600" /> Filters:
          </div>

          <select
            value={deliveryTypeFilter}
            onChange={(e) => { setDeliveryTypeFilter(e.target.value); setCurrentPage(1); }}
            className="h-9 border border-slate-200 rounded-lg px-3 bg-white text-xs font-bold text-slate-800"
          >
            <option value="">All Delivery Types</option>
            {deliveryTypes.map((dt) => (
              <option key={dt.id} value={dt.id}>
                {dt.name}
              </option>
            ))}
          </select>

          <DateFilterDropdown
            label="Completion Date"
            value={completionDateFilter}
            onChange={(val) => { setCompletionDateFilter(val); setCurrentPage(1); }}
            badgeClassName="inline-flex items-center gap-1 bg-emerald-50 text-emerald-600 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide whitespace-nowrap"
          />

          {role !== "sales" && (
            <SalesStaffFilter
              role={role}
              value={selectedStaffId}
              onChange={(staffId) => {
                setSelectedStaffId(staffId);
                setCurrentPage(1);
              }}
            />
          )}
        </div>

        <button
          onClick={handleResetFilters}
          className="p-2 text-slate-400 hover:text-rose-600 cursor-pointer ml-auto"
          title="Reset Filters"
        >
          <RotateCcw size={14} />
        </button>
      </div>

      {/* Closed Orders Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th style={{ width: "110px" }}>ORDER NUMBER</th>
                <th style={{ width: "160px" }}>CUSTOMER</th>
                <th>PRODUCT</th>
                <th style={{ width: "140px" }}>TRACKING ID</th>
                <th style={{ width: "140px" }}>DELIVERY TYPE</th>
                <th style={{ width: "125px", textAlign: "center" }}>COMPLETION DATE</th>
                <th style={{ width: "120px", textAlign: "center" }}>FINAL AMOUNT</th>
                <th style={{ width: "140px", textAlign: "center" }}>DELIVERED STATUS</th>
                <th style={{ width: "120px", textAlign: "center" }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} className="text-center py-10 font-semibold text-slate-500">Loading closed orders...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-10 font-semibold text-slate-500">No delivered orders found in history.</td></tr>
              ) : (
                orders.map((order) => {
                  const projectsList = order.projects && order.projects.length > 0 ? order.projects : [null];
                  const projectsCount = projectsList.length;

                  return (
                    <React.Fragment key={order.id}>
                      {projectsList.map((proj: any, pIdx: number) => {
                        const isFirstRow = pIdx === 0;

                        return (
                          <tr key={`${order.id}-${proj?.id || pIdx}`} className="hover:bg-slate-50/80 transition-colors">
                            {isFirstRow && (
                              <>
                                <td rowSpan={projectsCount} className="font-extrabold text-slate-900 align-middle">
                                  #{order.order_number || order.id}
                                </td>
                                <td rowSpan={projectsCount} className="font-bold text-slate-800 align-middle">
                                  <div>{order.customer_name}</div>
                                  {order.customer_mobile_number && (
                                    <div className="text-[10px] text-slate-500 font-semibold">{order.customer_mobile_number}</div>
                                  )}
                                </td>
                              </>
                            )}

                            {/* Product Name (Clickable Timeline Dropdown) */}
                            <td
                              style={{
                                fontWeight: 700,
                                fontSize: "0.78rem",
                                position: "relative",
                                zIndex: proj && selectedTimelineProjectId === (proj.id || proj.project_id) ? 50 : undefined
                              }}
                              className="align-middle"
                            >
                              <span
                                className={proj || order.id ? "cursor-pointer hover:text-indigo-600 transition-colors text-indigo-950 font-bold underline-offset-2 hover:underline block" : ""}
                                onClick={() => {
                                  const pId = proj?.id || proj?.project_id || order.project_id || order.id;
                                  if (pId) {
                                    setSelectedTimelineProjectId(
                                      selectedTimelineProjectId === pId ? null : pId
                                    );
                                  }
                                }}
                                title="Click to view department progress timeline"
                              >
                                {proj ? proj.project_name : order.product_name || "—"}
                              </span>

                              {(proj?.id || proj?.project_id || order.project_id || order.id) && selectedTimelineProjectId === (proj?.id || proj?.project_id || order.project_id || order.id) && (
                                <ProjectProgressTimelineDropdown
                                  projectId={proj?.id || proj?.project_id || order.project_id || order.id}
                                  onClose={() => setSelectedTimelineProjectId(null)}
                                  position="bottom"
                                  role={role}
                                />
                              )}
                            </td>

                            {isFirstRow && (
                              <>
                                <td rowSpan={projectsCount} className="font-mono text-slate-600 align-middle">{order.tracking_id || "—"}</td>
                                <td rowSpan={projectsCount} className="font-semibold text-slate-700 capitalize align-middle">{getResolvedDeliveryTypeName(order)}</td>
                                <td rowSpan={projectsCount} style={{ textAlign: "center" }} className="align-middle whitespace-nowrap">
                                  <div className="text-xs font-bold text-slate-700">
                                    {formatDateStyle(order.completion_date || order.commit_date)}
                                  </div>
                                  <div className="mt-0.5">
                                    {getDelayStatusBadge(order.completion_date || order.commit_date, order.completed_date || order.completed_on)}
                                  </div>
                                </td>
                                <td rowSpan={projectsCount} className="font-extrabold text-slate-900 align-middle">₹{(order.final_amount || 0).toLocaleString("en-IN")}</td>
                                <td rowSpan={projectsCount} className="text-center align-middle">
                                  <span className="px-3 py-1 text-xs font-extrabold rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                                    <CheckCircle2 size={13} /> Delivered
                                  </span>
                                </td>
                                <OrderActionCell
                                  rowSpan={projectsCount}
                                  createdByName={order.created_by_name}
                                  showCreatedBy={role !== "sales"}
                                >
                                  <button
                                    onClick={() => { setSelectedOrderId(order.id); setIsViewOpen(true); }}
                                    className="px-2.5 py-1.5 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 text-indigo-700 rounded-lg cursor-pointer transition-all inline-flex items-center gap-1.5 text-xs font-bold shadow-2xs"
                                    title="View Order Details"
                                  >
                                    <Eye size={13} />
                                    <span>View More</span>
                                  </button>
                                </OrderActionCell>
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

        {totalPages > 1 && (
          <div className={styles.paginationRow}>
            <div className={styles.resultsText}>
              Showing page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({totalCount} orders)
            </div>
            <Pagination total={totalCount} limit={5} activePage={currentPage} onPageChange={(p) => setCurrentPage(p)} />
          </div>
        )}
      </div>

      <ViewOrderModal isOpen={isViewOpen} orderId={selectedOrderId} role={role} onClose={() => setIsViewOpen(false)} />
    </div>
  );
}

export default DeliveredOrdersPage;
