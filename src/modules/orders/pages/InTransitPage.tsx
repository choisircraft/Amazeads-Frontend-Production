"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Truck,
  Eye,
  CheckCircle2,
  RotateCcw,
  Clock,
  AlertCircle,
  Filter,
  Search,
  X,
  ArrowLeft,
  Pencil,
  MessageSquarePlus,
} from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import DateFilterDropdown, {
  DateFilterValue,
  EMPTY_DATE_FILTER,
  buildDateRangeParams,
} from "@/components/ui/DateFilterDropdown";
import { getInTransitOrders, getDeliveryTypes } from "@/modules/project-manager/services/courierTracking.service";
import MarkDeliveredModal from "@/modules/project-manager/components/MarkDeliveredModal";
import InTransitRemarksModal from "@/modules/project-manager/components/InTransitRemarksModal";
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

function InTransitContent({ role = "project-manager" }: { role?: UserRole }) {
  const searchParams = useSearchParams();
  const fromOverview = searchParams.get("from") === "overview";
  const pmCategory = useProjectManagerStore((s) => s.selectedCategory);
  const salesCategory = useSalesStore((s) => s.selectedCategory);
  const selectedCategory = role === "sales" ? salesCategory : pmCategory;
  const activeCategoryId = selectedCategory?.id || CATEGORY_IDS.CRYSTAL_WALL_ART;
  const [orders, setOrders] = useState<any[]>([]);
  const [deliveryTypes, setDeliveryTypes] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // Filters
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [deliveryTypeFilter, setDeliveryTypeFilter] = useState("");
  const [selectedStaffId, setSelectedStaffId] = useState("");
  const [completionDateFilter, setCompletionDateFilter] = useState<DateFilterValue>(EMPTY_DATE_FILTER);
  const [dispatchedDateFilter, setDispatchedDateFilter] = useState<DateFilterValue>(EMPTY_DATE_FILTER);

  // Timeline & View Order Details Modal State
  const [selectedTimelineProjectId, setSelectedTimelineProjectId] = useState<number | null>(null);
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);

  // Mark Delivered modal
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [isDeliveredModalOpen, setIsDeliveredModalOpen] = useState(false);

  // In-Transit Remarks modal
  const [remarksOrder, setRemarksOrder] = useState<any>(null);
  const [isRemarksModalOpen, setIsRemarksModalOpen] = useState(false);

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
        ...buildDateRangeParams(
          completionDateFilter,
          "completion_date",
          "completion_from_date",
          "completion_to_date"
        ),
        ...buildDateRangeParams(
          dispatchedDateFilter,
          "dispatched_date",
          "dispatched_from_date",
          "dispatched_to_date"
        ),
      };
      if (debouncedSearch.trim()) filters.search = debouncedSearch.trim();
      if (deliveryTypeFilter) filters.delivery_type_id = Number(deliveryTypeFilter);
      if (selectedStaffId) filters.created_by = Number(selectedStaffId);

      const data = await getInTransitOrders(currentPage, 5, { ...filters, category_id: activeCategoryId }, role);
      setOrders(data.items || []);
      setTotalPages(data.pagination?.total_pages || 1);
      setTotalCount(data.pagination?.total_count || (data.items || []).length);
    } catch (err) {
      console.error("Error loading in-transit orders:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, [currentPage, deliveryTypeFilter, activeCategoryId, debouncedSearch, selectedStaffId, completionDateFilter, dispatchedDateFilter]);

  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setDeliveryTypeFilter("");
    setSelectedStaffId("");
    setCompletionDateFilter(EMPTY_DATE_FILTER);
    setDispatchedDateFilter(EMPTY_DATE_FILTER);
    setCurrentPage(1);
  };

  const getCompletionTimingBadge = (
    completionDateStr?: string | null,
    completedDateStr?: string | null
  ) => {
    if (!completionDateStr) return null;

    try {
      const compDatePart = completionDateStr.split("T")[0];
      const compTime = new Date(`${compDatePart}T00:00:00`).getTime();
      if (isNaN(compTime)) return null;

      if (completedDateStr) {
        const doneDatePart = completedDateStr.split("T")[0];
        const doneTime = new Date(`${doneDatePart}T00:00:00`).getTime();

        if (!isNaN(doneTime)) {
          const delayDays = Math.round((doneTime - compTime) / (1000 * 60 * 60 * 24));

          if (delayDays > 0) {
            return (
              <span className="bg-orange-50 text-orange-700 border border-orange-200 font-extrabold px-1.5 py-0.5 rounded text-[9.5px] whitespace-nowrap inline-flex items-center gap-1 shadow-3xs">
                <span className="h-1 w-1 rounded-full bg-orange-500" />
                {delayDays === 1 ? "1 day delayed" : `${delayDays} days delayed`}
              </span>
            );
          }

          if (delayDays < 0) {
            const earlyDays = Math.abs(delayDays);
            return (
              <span className="bg-blue-50 text-blue-700 border border-blue-200 font-bold px-1.5 py-0.5 rounded text-[9.5px] whitespace-nowrap shadow-3xs">
                {earlyDays === 1 ? "1 day early" : `${earlyDays} days early`}
              </span>
            );
          }

          return (
            <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold px-1.5 py-0.5 rounded text-[9.5px] whitespace-nowrap shadow-3xs">
              On Time
            </span>
          );
        }
      }

      // If completed_date is not available, compare with today's date
      const now = new Date();
      const pad = (n: number) => String(n).padStart(2, "0");
      const todayStr = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
      const todayTime = new Date(`${todayStr}T00:00:00`).getTime();

      const diffDays = Math.round((compTime - todayTime) / (1000 * 60 * 60 * 24));
      if (diffDays < 0) {
        const daysOver = Math.abs(diffDays);
        return (
          <span className="bg-orange-50 text-orange-700 border border-orange-200 font-extrabold px-1.5 py-0.5 rounded text-[9.5px] whitespace-nowrap inline-flex items-center gap-1 shadow-3xs">
            <span className="h-1 w-1 rounded-full bg-orange-500" />
            {daysOver === 1 ? "1 day delayed" : `${daysOver} days delayed`}
          </span>
        );
      }
      if (diffDays === 0) {
        return (
          <span className="bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold px-1.5 py-0.5 rounded text-[9.5px] whitespace-nowrap shadow-3xs">
            On Time
          </span>
        );
      }
      return (
        <span className="bg-blue-50 text-blue-700 border border-blue-200 font-bold px-1.5 py-0.5 rounded text-[9.5px] whitespace-nowrap shadow-3xs">
          {diffDays === 1 ? "1 day early" : `${diffDays} days early`}
        </span>
      );
    } catch {
      return null;
    }
  };

  return (
    <div className={styles.container}>

      {/* Title */}
      <div className={styles.headerRow}>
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
            <h1 className={styles.title}>{role === "sales" ? "In Transit Orders" : "Courier & Tracking — In Transit"}</h1>
            <p className={styles.subtitle}>Track live dispatched shipments currently in transit to customer destinations.</p>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="p-3 rounded-lg bg-indigo-50 text-indigo-600">
            <Truck size={20} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Orders In Transit</span>
            <span className="text-lg font-extrabold text-slate-900">{totalCount}</span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="p-3 rounded-lg bg-amber-50 text-amber-600">
            <Clock size={20} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Delivering Today</span>
            <span className="text-lg font-extrabold text-slate-900">
              {orders.filter((o) => (o.days_left === 0 && o.days_over === 0)).length}
            </span>
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs flex items-center gap-3">
          <div className="p-3 rounded-lg bg-rose-50 text-rose-600">
            <AlertCircle size={20} />
          </div>
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Overdue Shipments</span>
            <span className="text-lg font-extrabold text-slate-900">
              {orders.filter((o) => (o.days_over || 0) > 0).length}
            </span>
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
              <option key={dt.id} value={dt.id}>{dt.name}</option>
            ))}
          </select>

          <DateFilterDropdown
            label="Completion Date"
            value={completionDateFilter}
            onChange={(val) => { setCompletionDateFilter(val); setCurrentPage(1); }}
            badgeClassName="inline-flex items-center gap-1 bg-emerald-50 text-emerald-600 border border-emerald-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide whitespace-nowrap"
          />

          <DateFilterDropdown
            label="Dispatched Date"
            value={dispatchedDateFilter}
            onChange={(val) => { setDispatchedDateFilter(val); setCurrentPage(1); }}
            badgeClassName="inline-flex items-center gap-1 bg-indigo-50 text-indigo-600 border border-indigo-200 text-[10px] font-bold px-2 py-0.5 rounded-full uppercase tracking-wide whitespace-nowrap"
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

      {/* Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th style={{ width: "110px" }}>ORDER NUMBER</th>
                <th style={{ width: "160px" }}>CUSTOMER</th>
                <th style={{ minWidth: "230px" }}>PRODUCT</th>
                <th style={{ width: "105px" }}>TRACKING ID</th>
                <th style={{ width: "130px" }}>DELIVERY TYPE</th>
                <th style={{ width: "140px", textAlign: "center" }}>COMPLETION DATE</th>
                <th style={{ width: "120px" }}>TOTAL AMT</th>
                <th style={{ width: "100px", textAlign: "center" }}>STATUS</th>
                <th style={{ width: "140px", textAlign: "center" }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} className="text-center py-10 font-semibold text-slate-500">Loading transit shipments...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-10 font-semibold text-slate-500">No active shipments in transit.</td></tr>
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
                                <td rowSpan={projectsCount} className="align-middle max-w-[105px]">
                                  {order.tracking_id ? (
                                    <span className="font-mono font-bold text-indigo-700 text-[11px] break-all whitespace-normal leading-snug block">
                                      {order.tracking_id}
                                    </span>
                                  ) : (
                                    <span className="text-slate-400 italic text-[10.5px] break-words whitespace-normal block">Tracking ID Not Assigned</span>
                                  )}
                                </td>
                                <td rowSpan={projectsCount} className="font-semibold text-slate-700 capitalize align-middle">{order.delivery_type_name || "—"}</td>
                                <td rowSpan={projectsCount} style={{ textAlign: "center" }} className="align-middle whitespace-nowrap">
                                  <div className="flex flex-col items-center justify-center gap-1">
                                    <div className="text-xs font-bold text-slate-700">
                                      {formatDateStyle(order.completion_date || order.commit_date)}
                                    </div>
                                    {getCompletionTimingBadge(order.completion_date, order.completed_date)}
                                    {order.expected_delivery_days !== null && order.expected_delivery_days !== undefined && order.expected_delivery_days !== "" && (
                                      <div className="text-[10px] font-semibold text-slate-500 whitespace-nowrap">
                                        ex.del days : {typeof order.expected_delivery_days === "string" ? order.expected_delivery_days.replace(/days?/i, "").trim() : order.expected_delivery_days}
                                      </div>
                                    )}
                                    {order.days_left !== null && order.days_left !== undefined && (
                                      <div className={`text-[10px] font-bold whitespace-nowrap ${Number(order.days_left) < 0 ? "text-rose-600" : "text-slate-600"}`}>
                                        days left : {order.days_left}
                                      </div>
                                    )}
                                  </div>
                                </td>
                                <td rowSpan={projectsCount} className="font-extrabold text-slate-900 align-middle">
                                  <div>₹{(order.final_amount || 0).toLocaleString("en-IN")}</div>
                                  {order.payment_status && (
                                    <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${
                                      order.payment_status.toLowerCase() === "paid"
                                        ? "text-emerald-700 bg-emerald-50 border border-emerald-200"
                                        : order.payment_status.toLowerCase() === "partial"
                                        ? "text-amber-700 bg-amber-50 border border-amber-200"
                                        : "text-rose-700 bg-rose-50 border border-rose-200"
                                    }`}>
                                      {order.payment_status}
                                    </span>
                                  )}
                                </td>
                                <td rowSpan={projectsCount} className="text-center align-middle">
                                  <div className="flex flex-col items-center justify-center gap-1.5">
                                    {order.in_transit_remarks ? (
                                      <div className="flex items-start justify-center gap-1 max-w-[170px]">
                                        <span className="text-[11px] font-medium text-slate-600 break-words whitespace-normal leading-snug text-center">
                                          {order.in_transit_remarks}
                                        </span>
                                        {role !== "sales" && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setRemarksOrder(order);
                                              setIsRemarksModalOpen(true);
                                            }}
                                            className="p-0.5 text-slate-400 hover:text-indigo-600 cursor-pointer shrink-0 transition-colors"
                                            title="Edit In-Transit Remarks"
                                          >
                                            <Pencil size={12} />
                                          </button>
                                        )}
                                      </div>
                                    ) : (
                                      <>
                                        <span className="px-2.5 py-0.5 text-[10px] font-extrabold rounded-md uppercase bg-indigo-600 text-white">
                                          {order.order_status || "In Transit"}
                                        </span>
                                        {role !== "sales" && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setRemarksOrder(order);
                                              setIsRemarksModalOpen(true);
                                            }}
                                            className="inline-flex items-center gap-1 text-[10.5px] font-semibold text-indigo-600 hover:text-indigo-800 cursor-pointer transition-colors"
                                            title="Add In-Transit Remarks"
                                          >
                                            <MessageSquarePlus size={13} />
                                            <span>Add Remarks</span>
                                          </button>
                                        )}
                                      </>
                                    )}
                                  </div>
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
                                  {role !== "sales" && (
                                    <button
                                      onClick={() => {
                                        setSelectedOrder(order);
                                        setIsDeliveredModalOpen(true);
                                      }}
                                      className="px-2.5 py-1 text-[11px] font-extrabold rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white transition-colors cursor-pointer inline-flex items-center gap-1 shadow-2xs"
                                    >
                                      <CheckCircle2 size={12} /> Mark Delivered
                                    </button>
                                  )}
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

        {/* Pagination */}
        {totalPages > 1 && (
          <div className={styles.paginationRow}>
            <div className={styles.resultsText}>
              Showing page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({totalCount} orders)
            </div>
            <Pagination total={totalCount} limit={5} activePage={currentPage} onPageChange={(p) => setCurrentPage(p)} />
          </div>
        )}
      </div>

      {/* Order Details Modal (ViewOrderModal) */}
      <ViewOrderModal isOpen={isViewOpen} orderId={selectedOrderId} role={role} onClose={() => setIsViewOpen(false)} />

      {/* Mark Delivered Modal */}
      {role !== "sales" && (
        <MarkDeliveredModal
          isOpen={isDeliveredModalOpen}
          orderId={selectedOrder?.id || null}
          orderNumber={selectedOrder?.order_number || null}
          onClose={() => {
            setIsDeliveredModalOpen(false);
            setSelectedOrder(null);
          }}
          onSuccess={() => {
            setIsDeliveredModalOpen(false);
            fetchOrders();
          }}
        />
      )}

      {/* In-Transit Remarks Modal */}
      {role !== "sales" && (
        <InTransitRemarksModal
          isOpen={isRemarksModalOpen}
          orderId={remarksOrder?.id || null}
          orderNumber={remarksOrder?.order_number || null}
          initialRemarks={remarksOrder?.in_transit_remarks || null}
          onClose={() => {
            setIsRemarksModalOpen(false);
            setRemarksOrder(null);
          }}
          onSuccess={() => {
            setIsRemarksModalOpen(false);
            setRemarksOrder(null);
            fetchOrders();
          }}
        />
      )}
    </div>
  );
}

export function InTransitPage({ role = "project-manager" }: { role?: UserRole }) {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-xs text-slate-500 font-semibold">Loading in-transit orders...</div>}>
      <InTransitContent role={role} />
    </React.Suspense>
  );
}

export default InTransitPage;
