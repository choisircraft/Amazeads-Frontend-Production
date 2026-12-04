"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, Plus, Search, X, ArrowLeft } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import { useProjectManagerStore } from "@/store/projectManagerStore";
import { CATEGORY_IDS } from "@/constants/categories";
import { getPMNewOrders, UserRole } from "@/modules/project-manager/services/managerOrder.service";
import ViewOrderModal from "@/modules/sales/components/ViewOrderModal";
import CreateOrderIdModal from "@/modules/project-manager/components/CreateOrderIdModal";
import OrderTotalCell from "../components/OrderTotalCell";
import OrderCommitDateCell from "../components/OrderCommitDateCell";
import styles from "@/modules/project-manager/components/PMOrderComponents.module.css";
import { formatDate } from "@/lib/formatDate";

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

function NewOrdersContent({ role = "project-manager" }: { role?: UserRole }) {
  const { selectedCategory } = useProjectManagerStore();
  const activeCategoryId = selectedCategory?.id || CATEGORY_IDS.CRYSTAL_WALL_ART;
  const searchParams = useSearchParams();
  const fromOverview = searchParams.get("from") === "overview";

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

  const pageSize = 5;

  // Modal and Assignment States
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);

  const fetchNewOrders = useCallback(async () => {
    setIsLoading(true);
    try {
      const data = await getPMNewOrders(
        currentPage,
        pageSize,
        role,
        activeCategoryId,
        "Confirmed",
        debouncedSearch.trim() || undefined
      );
      const filtered = (data.items || []).filter((item: any) => !item.order_number);
      setOrders(filtered);

      const rawCount = data.pagination?.total_count ?? data.total_count ?? (data.items || []).length;
      const rawPages = data.pagination?.total_pages ?? (Math.ceil(rawCount / pageSize) || 1);

      setTotalCount(rawCount);
      setTotalPages(rawPages);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }, [currentPage, pageSize, role, activeCategoryId, debouncedSearch]);

  const prevCategoryIdRef = useRef(activeCategoryId);

  useEffect(() => {
    if (prevCategoryIdRef.current !== activeCategoryId) {
      prevCategoryIdRef.current = activeCategoryId;
      if (currentPage !== 1) {
        setCurrentPage(1);
        return;
      }
    }
    fetchNewOrders();
  }, [fetchNewOrders, activeCategoryId, currentPage]);

  return (
    <div className={styles.container}>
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
            <h1 className={styles.title}>New Incoming Orders</h1>
            <p className={styles.subtitle}>Review new orders and assign custom production order numbers.</p>
          </div>
        </div>
      </div>

      {/* 🌟 Search Input Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs flex items-center justify-between gap-3 mb-4 flex-wrap">
        <div className="relative flex items-center min-w-[240px] sm:w-80">
          <Search size={15} className="absolute left-3 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search orders, customer, phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-8 h-9 text-xs font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-indigo-600 focus:bg-white transition-all"
          />
          {search && (
            <button
              onClick={() => setSearch("")}
              className="absolute right-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
              title="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>
        <span className="text-xs font-semibold text-slate-500 bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
          Total {totalCount} orders
        </span>
      </div>

      <div className={styles.tableCard}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th style={{ width: "85px" }}>ORDER ID</th>
                <th style={{ width: "150px" }}>CUSTOMER</th>
                <th>PRODUCT</th>
                <th style={{ width: "50px", textAlign: "center" }}>QTY</th>
                <th style={{ width: "100px" }}>TOTAL</th>
                <th style={{ width: "110px" }}>CREATED BY</th>
                {role === "project-manager" && <th style={{ width: "110px" }}>COMMIT DATE</th>}
                <th style={{ width: "120px" }}>COMPLETION DATE</th>
                <th style={{ width: "85px", textAlign: "center" }}>STATUS</th>
                <th style={{ width: "150px", textAlign: "center" }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={role === "project-manager" ? 10 : 9} style={{ textAlign: "center", padding: "20px" }}>Loading incoming orders...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={role === "project-manager" ? 10 : 9} style={{ textAlign: "center", padding: "24px" }}>No new incoming orders awaiting IDs.</td></tr>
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
                                <td rowSpan={projectsCount} style={{ fontWeight: 700 }} className="align-middle text-slate-400 text-center">
                                  —
                                </td>
                                <td rowSpan={projectsCount} style={{ fontWeight: 700 }} className="align-middle">
                                  {order.customer_name}
                                </td>
                              </>
                            )}

                            <td style={{ fontWeight: 700, fontSize: "0.78rem" }}>
                              {proj ? proj.project_name : "—"}
                            </td>
                            <td style={{ textAlign: "center", color: "#64748b" }}>
                              {proj ? proj.quantity : "—"}
                            </td>

                            {isFirstRow && (
                              <>
                                <OrderTotalCell
                                  amount={order.final_amount}
                                  paymentStatus={order.payment_status}
                                  rowSpan={projectsCount}
                                />
                                <td rowSpan={projectsCount} style={{ fontWeight: 700 }} className="align-middle capitalize">
                                  {order.created_by_name || "Aslam"}
                                </td>
                                {role === "project-manager" && (
                                  <OrderCommitDateCell date={order.commit_date} rowSpan={projectsCount} />
                                )}
                                <td rowSpan={projectsCount} className="align-middle whitespace-nowrap text-slate-600 text-xs font-semibold">
                                  <div className="flex flex-col items-start">
                                    <span>{formatDate(order.completion_date)}</span>
                                    {getDelayStatusBadge(order.completion_date, order.completed_date || order.completed_on)}
                                  </div>
                                </td>
                                <td rowSpan={projectsCount} style={{ textAlign: "center" }} className="align-middle">
                                  <span className={`${styles.statusBadge} ${styles.badgeOrder}`}>NEW ORDER</span>
                                </td>
                                <td rowSpan={projectsCount} className="align-middle">
                                  <div className={styles.actionGroup}>
                                    <button
                                      onClick={() => { setSelectedOrderId(order.id || order.order_id); setIsViewOpen(true); }}
                                      className={styles.actionBtn}
                                      title="View order details"
                                    >
                                      <Eye size={13} />
                                    </button>
                                    {role === "project-manager" && (
                                      <button
                                        onClick={() => { setSelectedOrderId(order.id || order.order_id); setIsAssignOpen(true); }}
                                        className={styles.createIdBtn}
                                      >
                                        <Plus size={10} /> Create ID
                                      </button>
                                    )}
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
              Showing page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({totalCount} new orders)
            </div>
            <Pagination
              total={totalCount}
              limit={pageSize}
              activePage={currentPage}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        )}
      </div>

      {/* 🌟 1. Order ID Generation & Department Routing Modal */}
      <CreateOrderIdModal
        isOpen={isAssignOpen}
        orderId={selectedOrderId}
        initialOrderData={orders.find((o) => (o.id || o.order_id) === selectedOrderId)}
        role={role}
        onClose={() => setIsAssignOpen(false)}
        onSuccess={() => {
          setIsAssignOpen(false);
          fetchNewOrders();
        }}
      />

      {/* 🌟 2. View Details Modal */}
      <ViewOrderModal isOpen={isViewOpen} orderId={selectedOrderId} role={role} onClose={() => setIsViewOpen(false)} />
    </div>
  );
}

export function NewOrdersPage({ role = "project-manager" }: { role?: UserRole }) {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-xs text-slate-500 font-semibold">Loading new orders...</div>}>
      <NewOrdersContent role={role} />
    </React.Suspense>
  );
}

export default NewOrdersPage;
