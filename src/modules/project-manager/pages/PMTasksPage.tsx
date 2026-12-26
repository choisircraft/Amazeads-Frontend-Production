"use client";

import React, { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Eye, Filter, RotateCcw } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import {
  getPMTasksMasterList,
  getPMProjectStaffs,
  UserRole
} from "../services/managerOrder.service";
import { useProjectManagerStore } from "@/store/projectManagerStore";
import { CATEGORY_IDS } from "@/constants/categories";
import PMTaskDetailsModal from "../components/PMTaskDetailsModal";
import styles from "../components/PMOrderComponents.module.css";
import { formatDateStyle } from "@/lib/formatDate";

// 🌟 Task Status tabs config with color theme
const TASK_STATUS_TABS = [
  { label: "All Tasks", value: "", dot: "#6366f1", activeBg: "#ede9fe", activeColor: "#5b21b6", activeBorder: "#c4b5fd" },
  { label: "Assigned", value: "Assigned", dot: "#3b82f6", activeBg: "#eff6ff", activeColor: "#1d4ed8", activeBorder: "#bfdbfe" },
  { label: "In Progress", value: "In Progress", dot: "#f97316", activeBg: "#ffedd5", activeColor: "#9a3412", activeBorder: "#fed7aa" },
  { label: "Completed", value: "Completed", dot: "#22c55e", activeBg: "#dcfce7", activeColor: "#166534", activeBorder: "#86efac" },
];

function normalizeDepartmentParam(raw?: string | null): string {
  const val = (raw || "").toLowerCase().trim();
  if (val === "1" || val === "design" || val === "designing") return "1";
  if (val === "2" || val === "print" || val === "printing") return "2";
  if (val === "3" || val === "production") return "3";
  if (val === "4" || val === "logistics") return "4";
  return "";
}

function normalizeTaskStatusParam(raw?: string | null): string {
  const val = (raw || "").toLowerCase().trim();
  if (val === "in progress" || val === "in_progress" || val === "in-progress") return "In Progress";
  if (val === "assigned" || val === "not accepted" || val === "not_accepted" || val === "not-accepted") return "Assigned";
  if (val === "completed") return "Completed";
  return "";
}

function normalizeStaffParam(raw?: string | null): string {
  const val = (raw || "").trim();
  return /^\d+$/.test(val) ? val : "";
}

function PMTasksContent({ role = "project-manager" }: { role?: UserRole }) {
  const searchParams = useSearchParams();
  const fromOverview = searchParams.get("from") === "overview";
  const initialDept = normalizeDepartmentParam(
    searchParams.get("department_id") || searchParams.get("department") || searchParams.get("dept")
  );
  const initialStaff = normalizeStaffParam(
    searchParams.get("staff_id") || searchParams.get("staff")
  );
  const initialStaffName = (searchParams.get("staff_name") || "").trim();
  const initialStatus = normalizeTaskStatusParam(
    searchParams.get("task_status") || searchParams.get("status")
  );

  const { selectedCategory } = useProjectManagerStore();
  const activeCategoryId = selectedCategory?.id || CATEGORY_IDS.CRYSTAL_WALL_ART;

  const [orders, setOrders] = useState<any[]>([]);
  const [staffList, setStaffList] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalTasksCount, setTotalTasksCount] = useState(0);
  const [totalTasksQuantity, setTotalTasksQuantity] = useState(0);
  const [taskSize, setTaskSize] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // 🌟 Filter States
  const [deptFilter, setDeptFilter] = useState<string>(initialDept);
  const [staffFilter, setStaffFilter] = useState<string>(initialStaff);
  const [statusFilter, setStatusFilter] = useState<string>(initialStatus);
  const [completionDate, setCompletionDate] = useState<string>("");

  // Custom Dropdown States & Refs
  const [isStaffDropdownOpen, setIsStaffDropdownOpen] = useState(false);
  const [expandedDept, setExpandedDept] = useState<string | null>(initialDept || null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const DEPARTMENTS_CONFIG = [
    { id: "1", name: "Designing" },
    { id: "2", name: "Printing" },
    { id: "3", name: "Production" },
    { id: "4", name: "Logistics" },
  ];

  const getStaffForDept = (deptId: string) => {
    let targetRole = "";
    if (deptId === "1") targetRole = "designing";
    else if (deptId === "2") targetRole = "printing";
    else if (deptId === "3") targetRole = "production";
    else if (deptId === "4") targetRole = "logistics";

    return staffList.filter((s) => {
      const role = (s.role_name || "").toLowerCase();
      if (targetRole === "designing") {
        return role === "designer" || role === "designing";
      }
      if (targetRole === "printing") {
        return role === "operator" || role === "printing";
      }
      return role === targetRole;
    });
  };

  const resolveDeptIdFromRole = (roleName?: string): string | null => {
    const r = (roleName || "").toLowerCase();
    if (r === "designer" || r === "designing") return "1";
    if (r === "operator" || r === "printing") return "2";
    if (r === "production") return "3";
    if (r === "logistics") return "4";
    return null;
  };

  const getSelectedStaffLabel = () => {
    if (staffFilter) {
      const staff = staffList.find((s) => String(s.id ?? s.staff_id) === staffFilter);
      if (staff) {
        let deptLabel = "";
        const role = (staff.role_name || "").toLowerCase();
        if (role === "designer" || role === "designing") deptLabel = "Designing";
        else if (role === "operator" || role === "printing") deptLabel = "Printing";
        else if (role === "production") deptLabel = "Production";
        else if (role === "logistics") deptLabel = "Logistics";
        else deptLabel = staff.role_name || "Staff";

        return `${staff.staff_name || staff.username || staff.name} (${deptLabel})`;
      }
      if (initialStaffName && staffFilter === initialStaff) {
        return initialStaffName;
      }
      return `Staff #${staffFilter}`;
    }
    if (deptFilter) {
      const dept = DEPARTMENTS_CONFIG.find((d) => d.id === deptFilter);
      return dept ? `All ${dept.name}` : "Choose Staff / Department";
    }
    return "Choose Staff / Department";
  };

  // Click Outside Dropdown Handler
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsStaffDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [dropdownRef]);

  // Modal States
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  useEffect(() => {
    getPMProjectStaffs(undefined, role, activeCategoryId).then(setStaffList).catch(console.error);
  }, [role, activeCategoryId]);

  const fetchTasks = async () => {
    setIsLoading(true);
    try {
      const activeFilters: any = { category_id: activeCategoryId };
      if (deptFilter) activeFilters.department_id = parseInt(deptFilter);
      if (staffFilter) activeFilters.staff_id = parseInt(staffFilter);
      if (statusFilter) activeFilters.task_status = statusFilter;
      if (completionDate) activeFilters.completion_date = completionDate;

      const data = await getPMTasksMasterList(currentPage, 5, activeFilters, role);
      const items = data.items || [];
      const fallbackTaskCount = items.reduce(
        (sum: number, order) => sum + (Array.isArray(order.tasks) ? order.tasks.length : 0),
        0
      );

      setOrders(items);
      setPageSize(data.page_size ?? data.pagination?.page_size ?? 5);
      setTotalPages(data.total_pages ?? data.pagination?.total_pages ?? 1);
      setTotalCount(data.total ?? data.pagination?.total_count ?? items.length);
      setTotalTasksCount(
        data.projects_total_count ?? data.pagination?.projects_total_count ?? fallbackTaskCount
      );
      setTotalTasksQuantity(
        data.total_projects_quantity ?? data.pagination?.total_projects_quantity ?? 0
      );
      setTaskSize(
        data.projects_page_size ?? data.pagination?.projects_page_size ?? fallbackTaskCount
      );
    } catch (err) {
      console.error("Error loading PM tasks list:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTasks();
  }, [currentPage, deptFilter, staffFilter, statusFilter, completionDate, selectedCategory]);

  const handleResetFilters = () => {
    setDeptFilter("");
    setStaffFilter("");
    setStatusFilter("");
    setCompletionDate("");
    setCurrentPage(1);
  };

  const getStatusBadge = (status: string) => {
    const styleMap: Record<string, string> = {
      "Assigned": "bg-blue-50 text-blue-700 border-blue-200",
      "In Progress": "bg-amber-50 text-amber-700 border-amber-200",
      "Completed": "bg-emerald-50 text-emerald-700 border-emerald-200",
      "Not Completed": "bg-rose-50 text-rose-700 border-rose-200",
      "Pending": "bg-amber-50 text-amber-700 border-amber-200",
    };
    return (
      <span className={`px-2.5 py-1 text-[11px] font-extrabold rounded-md border inline-block capitalize ${styleMap[status] || "bg-slate-100 text-slate-700 border-slate-200"}`}>
        {status || "Pending"}
      </span>
    );
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.headerRow} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px", borderBottom: "1px solid #f1f5f9", paddingBottom: "16px" }}>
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
            <h1 className={styles.title}>All Department Tasks Register</h1>
            <p className={styles.subtitle}>Audit, filter and monitor assigned tasks across all production departments.</p>
          </div>
        </div>

        {/* Status Tabs Slider */}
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
          {TASK_STATUS_TABS.map((tab) => {
            const isActive = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => { setStatusFilter(tab.value); setCurrentPage(1); }}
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

      {/* 🌟 Master Filters Panel (Department, Staff Member, Task Status) */}
      <div className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-2xs flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
        <div className="flex items-center gap-1 font-bold text-slate-700 uppercase text-[10px] mr-1">
          <Filter size={14} className="text-indigo-600" /> Filter Tasks:
        </div>

        {/* Custom Staff/Dept Dropdown */}
        <div ref={dropdownRef} className="relative select-none z-[100]">
          <div
            onClick={() => {
              if (!isStaffDropdownOpen && !expandedDept && staffFilter) {
                const selectedStaff = staffList.find((s) => String(s.id ?? s.staff_id) === staffFilter);
                const autoDept = resolveDeptIdFromRole(selectedStaff?.role_name);
                if (autoDept) setExpandedDept(autoDept);
              }
              setIsStaffDropdownOpen(!isStaffDropdownOpen);
            }}
            className="flex items-center justify-between h-9 border border-slate-200 rounded-lg px-3 bg-white text-xs font-bold text-slate-800 cursor-pointer min-w-[200px]"
          >
            <div className="flex items-center gap-1.5 text-slate-650">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-650">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span>{getSelectedStaffLabel()}</span>
            </div>
            {/* Chevron down/up */}
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="text-slate-400">
              {isStaffDropdownOpen ? <path d="m18 15-6-6-6 6" /> : <path d="m6 9 6 6 6-6" />}
            </svg>
          </div>

          {isStaffDropdownOpen && (
            <div className="absolute left-0 mt-1.5 w-64 bg-white border border-slate-200 rounded-xl shadow-xl py-1.5 max-h-80 overflow-y-auto z-[110]">
              {/* Option to clear filter */}
              <div
                onClick={() => {
                  setDeptFilter("");
                  setStaffFilter("");
                  setCurrentPage(1);
                  setIsStaffDropdownOpen(false);
                }}
                className={`px-3.5 py-2 text-xs font-bold hover:bg-slate-50 cursor-pointer border-b border-slate-100 flex items-center justify-between ${
                  !deptFilter && !staffFilter ? "text-indigo-600 bg-indigo-50/40" : "text-slate-800"
                }`}
              >
                <span>All Staff / Departments</span>
                {!deptFilter && !staffFilter && <span className="text-xs font-bold">✓</span>}
              </div>

              {/* Department Accordions */}
              {DEPARTMENTS_CONFIG.map((dept) => {
                const isExpanded = expandedDept === dept.id;
                const deptStaff = getStaffForDept(dept.id);
                const isDeptSelected = deptFilter === dept.id && !staffFilter;

                return (
                  <div key={dept.id} className="border-b border-slate-100 last:border-b-0">
                    {/* Dept Header: Click name to filter by department, click chevron/count to expand staff */}
                    <div className={`flex items-center justify-between px-3 py-2 transition-colors ${
                      isDeptSelected ? "bg-indigo-50/50" : "hover:bg-slate-50"
                    }`}>
                      {/* Department Select Button */}
                      <button
                        type="button"
                        onClick={() => {
                          setDeptFilter(dept.id);
                          setStaffFilter("");
                          setCurrentPage(1);
                          setIsStaffDropdownOpen(false);
                        }}
                        className={`flex-1 text-left text-xs font-extrabold uppercase tracking-wider flex items-center gap-1.5 cursor-pointer ${
                          isDeptSelected ? "text-indigo-600 font-black" : "text-slate-700 hover:text-indigo-600"
                        }`}
                        title={`Filter by all ${dept.name} tasks`}
                      >
                        <span className={`w-2 h-2 rounded-full shrink-0 ${isDeptSelected ? "bg-indigo-600" : "bg-slate-300"}`} />
                        <span>{dept.name}</span>
                        {isDeptSelected && <span className="text-[10px] ml-1">✓</span>}
                      </button>

                      {/* Expand / Collapse Staff Toggle */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setExpandedDept(isExpanded ? null : dept.id);
                        }}
                        className="px-1.5 py-0.5 hover:bg-slate-200/70 rounded text-slate-400 hover:text-slate-600 transition-colors cursor-pointer flex items-center gap-1 shrink-0 ml-2"
                        title={isExpanded ? "Collapse staff list" : "Expand staff list"}
                      >
                        <span className="text-[10px] font-semibold text-slate-400">
                          {deptStaff.length}
                        </span>
                        <svg
                          width="10"
                          height="10"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="3"
                          className={`text-slate-400 transition-transform duration-150 ${isExpanded ? "rotate-180" : ""}`}
                        >
                          <path d="m6 9 6 6 6-6" />
                        </svg>
                      </button>
                    </div>

                    {/* Expanded Staff List */}
                    {isExpanded && (
                      <div className="bg-slate-50/70 border-t border-slate-100 py-1 pl-4 pr-2 space-y-0.5">
                        {/* Option: All tasks in this department */}
                        <div
                          onClick={() => {
                            setDeptFilter(dept.id);
                            setStaffFilter("");
                            setCurrentPage(1);
                            setIsStaffDropdownOpen(false);
                          }}
                          className={`px-3 py-1.5 text-[11px] font-bold rounded-md cursor-pointer hover:bg-indigo-50/60 transition-colors flex items-center justify-between ${
                            isDeptSelected ? "text-indigo-600 bg-indigo-50 font-extrabold" : "text-slate-600"
                          }`}
                        >
                          <span>All {dept.name} Tasks</span>
                          {isDeptSelected && <span className="text-[10px]">✓</span>}
                        </div>

                        {/* Individual Staff List */}
                        {deptStaff.length === 0 ? (
                          <div className="px-3 py-1.5 text-[10px] text-slate-400 italic">No staff found</div>
                        ) : (
                          deptStaff.map((staff) => {
                            const staffIdStr = String(staff.id ?? staff.staff_id ?? "");
                            const isSelected = staffFilter === staffIdStr;
                            return (
                              <div
                                key={staffIdStr}
                                onClick={() => {
                                  setDeptFilter(dept.id);
                                  setStaffFilter(staffIdStr);
                                  setCurrentPage(1);
                                  setIsStaffDropdownOpen(false);
                                }}
                                className={`px-3 py-1.5 text-xs font-semibold rounded-md cursor-pointer hover:bg-indigo-50/80 transition-colors flex items-center justify-between ${
                                  isSelected ? "text-indigo-600 bg-indigo-50/90 font-extrabold" : "text-slate-700"
                                }`}
                              >
                                <span>{staff.staff_name || staff.username || staff.name || `Staff #${staffIdStr}`}</span>
                                {isSelected && <span className="text-[10px] text-indigo-600 font-black">✓</span>}
                              </div>
                            );
                          })
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Completion Date Filter */}
        <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-2.5 h-9">
          <span className="text-[10px] uppercase text-slate-400 font-bold">Completion Date:</span>
          <input
            type="date"
            value={completionDate}
            onChange={(e) => { setCompletionDate(e.target.value); setCurrentPage(1); }}
            className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none cursor-pointer"
          />
        </div>

        {/* Reset Button */}
        {(deptFilter || staffFilter || statusFilter || completionDate) && (
          <button
            onClick={handleResetFilters}
            className="flex items-center gap-1 px-3 h-9 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer border border-rose-200 ml-auto"
          >
            <RotateCcw size={13} /> Reset Filters
          </button>
        )}
      </div>

      {/* Tasks Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th style={{ width: "85px" }}>ORDER ID</th>
                <th>PRODUCT</th>
                <th style={{ width: "75px", textAlign: "center" }}>QUANTITY</th>
                <th style={{ width: "150px" }}>DEPARTMENT / UNIT</th>
                <th style={{ width: "130px" }}>ASSIGNED TO</th>
                <th style={{ width: "130px" }}>ASSIGNED BY</th>
                <th style={{ width: "110px" }}>DEADLINE</th>
                <th style={{ width: "100px", textAlign: "center" }}>STATUS</th>
                <th style={{ width: "65px", textAlign: "center" }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} style={{ textAlign: "center", padding: "20px" }}>Loading department tasks register...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: "center", padding: "24px" }}>No tasks found for selected filters.</td></tr>
              ) : (
                orders.map((order) => {
                  const tasksList = order.tasks && order.tasks.length > 0 ? order.tasks : [null];
                  const tasksCount = tasksList.length;

                  return (
                    <React.Fragment key={order.order_id || order.id}>
                      {tasksList.map((task: any, tIdx: number) => {
                        const isFirstRow = tIdx === 0;

                        return (
                          <tr key={`${order.order_id}-${task?.id || tIdx}`}>
                            {/* Order ID (Merged RowSpan) */}
                            {isFirstRow && (
                              <td rowSpan={tasksCount} style={{ fontWeight: 700 }} className="align-middle whitespace-nowrap">
                                #{order.order_number || order.order_id}
                              </td>
                            )}

                            {/* Product Name */}
                            <td style={{ fontWeight: 700, fontSize: "0.78rem" }}>
                              {task ? task.product_name : "—"}
                            </td>

                            {/* Quantity */}
                            <td className="align-middle text-center text-xs font-bold text-slate-700">
                              {task?.quantity ?? "—"}
                            </td>

                            {/* Department & Sub-Department Unit */}
                            <td className="align-middle text-xs font-bold text-slate-700 capitalize">
                              {task?.department_name || "—"}
                              {task?.sub_department_name && (
                                <span className="block text-[10px] text-indigo-600 font-normal">
                                  ({task.sub_department_name})
                                </span>
                              )}
                            </td>

                            {/* Assigned To Staff */}
                            <td className="align-middle text-xs font-semibold text-slate-800">
                              {task?.assigned_to_name || "Not Accepeted"}
                            </td>

                            {/* Assigned By Staff */}
                            <td className="align-middle text-xs font-medium text-slate-600">
                              {task?.assigned_by_name || "—"}
                            </td>

                            {/* Deadline */}
                            <td className="align-middle text-xs font-semibold text-slate-600 whitespace-nowrap">
                              {formatDateStyle(task?.completion_time)}
                            </td>

                            {/* Task Status Badge */}
                            <td style={{ textAlign: "center" }} className="align-middle">
                              {task ? getStatusBadge(task.status) : "—"}
                            </td>

                            {/* Actions */}
                            <td className="align-middle text-center">
                              {task && (
                                <button
                                  onClick={() => { setSelectedTaskId(task.id); setIsDetailsOpen(true); }}
                                  className={styles.actionBtn}
                                  title="View Task Details & Specifications"
                                >
                                  <Eye size={13} />
                                </button>
                              )}
                            </td>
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

        {/* Pagination Footer Row */}
        {!isLoading && orders.length > 0 && (
          <div className={`${styles.paginationRow} flex-wrap gap-3`}>
            <div className={`${styles.resultsText} flex flex-wrap items-center gap-x-3 gap-y-1.5`}>
              <span>
                Showing page <strong className="text-slate-900">{currentPage}</strong> of{" "}
                <strong className="text-slate-900">{totalPages}</strong> ({totalCount} orders)
              </span>
              <span className="inline-flex flex-wrap items-center gap-2 text-[11px] font-bold">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Total Tasks: <strong className="font-black text-indigo-900">{totalTasksCount}</strong>
                  <span className="text-[10.5px] font-semibold text-indigo-700">
                    (Total Tasks Quantity: <strong className="font-black text-indigo-900">{totalTasksQuantity}</strong>)
                  </span>
                </span>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 text-slate-700 border border-slate-200">
                  Page Task Size: <strong className="font-black text-slate-900">{taskSize}</strong>
                </span>
              </span>
            </div>
            <Pagination total={totalCount} limit={pageSize} activePage={currentPage} onPageChange={(page) => setCurrentPage(page)} />
          </div>
        )}
      </div>

      {/* Single Task Details Modal */}
      <PMTaskDetailsModal
        isOpen={isDetailsOpen}
        taskId={selectedTaskId}
        onClose={() => {
          setIsDetailsOpen(false);
          setSelectedTaskId(null);
        }}
        role={role}
      />
    </div>
  );
}

export default function PMTasksPage({ role = "project-manager" }: { role?: UserRole }) {
  return (
    <React.Suspense
      fallback={
        <div className="p-8 text-center text-xs text-slate-500 font-semibold">
          Loading department tasks...
        </div>
      }
    >
      <PMTasksContent role={role} />
    </React.Suspense>
  );
}