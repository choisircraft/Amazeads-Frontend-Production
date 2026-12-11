"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Eye, Plus, Calendar, RotateCcw, Search, X, Check, ArrowLeft } from "lucide-react";
import Pagination, { PaginationSummary, extractOrderProjectPagination } from "@/components/ui/Pagination";
import DateFilterDropdown, { DateFilterValue } from "@/components/ui/DateFilterDropdown";
import { getProjectsForDesignList, UserRole } from "@/modules/project-manager/services/managerOrder.service";
import { useProjectManagerStore } from "@/store/projectManagerStore";
import { CATEGORY_IDS } from "@/constants/categories";
import SalesProjectDetailsModal from "@/modules/sales/components/SalesProjectDetailsModal";
import AssignTaskModal from "@/modules/project-manager/components/AssignTaskModal";
import ProjectProgressTimelineDropdown from "@/modules/project-manager/components/ProjectProgressTimelineDropdown";
import PMUpdateDatesModal from "@/modules/project-manager/components/PMUpdateDatesModal";
import SalesStaffFilter from "@/modules/orders/components/SalesStaffFilter";
import styles from "@/modules/project-manager/components/PMOrderComponents.module.css";
import { formatDateStyle } from "@/lib/formatDate";
import { parseTaskAssignedFilterParam } from "@/lib/departmentTask";
import { PriorityBadge, sortByCompletionDate } from "@/modules/project-manager/utils/completionPriority";

function ProductForDesignContent({ role = "project-manager" }: { role?: UserRole }) {
  const searchParams = useSearchParams();
  const fromOverview = searchParams.get("from") === "overview";
  const initialTaskFilter = parseTaskAssignedFilterParam(searchParams.get("filter"));
  const { selectedCategory } = useProjectManagerStore();
  const activeCategoryId = selectedCategory?.id || CATEGORY_IDS.CRYSTAL_WALL_ART;

  const [orders, setOrders] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(5);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [totalProjectsCount, setTotalProjectsCount] = useState(0);
  const [pageProjectSize, setPageProjectSize] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // 🌟 Search & Filter States
  const [search, setSearch] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const getTodayDateStr = () => new Date().toISOString().split("T")[0];
  const [designDate, setDesignDate] = useState<DateFilterValue>({
    date: getTodayDateStr(),
    from: "",
    to: "",
  });
  const [taskFilter, setTaskFilter] = useState<boolean | undefined>(initialTaskFilter);
  const [isUptoDate, setIsUptoDate] = useState<boolean>(false);
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");

  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [selectedTimelineProjectId, setSelectedTimelineProjectId] = useState<number | null>(null);
  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);

  const [isDatesModalOpen, setIsDatesModalOpen] = useState(false);
  const [selectedDatesProject, setSelectedDatesProject] = useState<{
    projectId: number;
    projectName: string;
    orderNumber?: string;
    currentDesignDate: string | null;
    currentPrintingDate: string | null;
    commitDate: string | null;
    completionDate: string | null;
    initialDepartments?: any[];
  } | null>(null);

  // Check if project is assigned to designing
  const isDesignTaskAssigned = (proj: any): boolean => {
    if (!proj) return false;
    if (taskFilter === true) return true;
    if (taskFilter === false) return false;

    // 1. Direct flags on project
    if (proj.design_task_assigned === true || proj.is_design_assigned === true) return true;
    if (proj.design_task_assigned === false) return false;

    // 2. Check departments array for Designing (id: 1, name: "designing")
    if (Array.isArray(proj.departments) && proj.departments.length > 0) {
      const dept = proj.departments.find(
        (d: any) =>
          d.department_id === 1 ||
          d.id === 1 ||
          d.department_name?.toLowerCase() === "designing" ||
          d.name?.toLowerCase() === "designing"
      );
      if (dept) {
        if (dept.task_assigned === true || dept.is_task_assigned === true) return true;
        if (dept.task_assigned === false || dept.is_task_assigned === false) return false;
        if (dept.staff_name || dept.assigned_to) return true;
        if (dept.final_status === true) return true;
        if (dept.status && dept.status.toLowerCase() !== "pending") return true;
      }
    }

    // 3. Fallback direct flags on project
    if (proj.task_assigned === true || proj.is_task_assigned === true) return true;
    if (proj.task_assigned === false || proj.is_task_assigned === false) return false;

    // 4. Check designing status strings if present
    if (proj.designing_status) {
      const s = proj.designing_status.toLowerCase();
      if (s.includes("assigned") || s.includes("progress") || s.includes("completed")) {
        return true;
      }
      if (s.includes("pending") || s.includes("not assigned")) {
        return false;
      }
    }

    // 5. Check general status
    if (proj.status && (proj.status.toLowerCase() === "in progress" || proj.status.toLowerCase() === "completed")) {
      return true;
    }

    return false;
  };

  const isOrderDesignAssigned = (order: any): boolean => {
    if (taskFilter === true) return true;
    if (taskFilter === false) return false;
    if (!order) return false;
    const projects = order.projects && order.projects.length > 0 ? order.projects : [null];
    return projects.every((p: any) => isDesignTaskAssigned(p));
  };

  const fetchDesignProjects = async () => {
    setIsLoading(true);
    try {
      const targetDate = isUptoDate ? (designDate.date || designDate.to || getTodayDateStr()) : designDate.date;
      const isRange = !isUptoDate && Boolean(designDate.from || designDate.to);
      const data = await getProjectsForDesignList(
        currentPage,
        5,
        isUptoDate || isRange ? undefined : targetDate || undefined,
        taskFilter,
        role,
        activeCategoryId,
        isUptoDate ? targetDate : isRange ? designDate.to || undefined : undefined,
        debouncedSearch.trim() || undefined,
        isRange ? designDate.from || undefined : undefined,
        selectedStaffId ? Number(selectedStaffId) : undefined
      );
      const items = data.items || [];
      const pagStats = extractOrderProjectPagination(data, 5);

      setOrders(sortByCompletionDate(items, isOrderDesignAssigned));
      setPageSize(pagStats.pageSize);
      setTotalPages(pagStats.totalPages);
      setTotalCount(pagStats.totalCount);
      setTotalProjectsCount(pagStats.totalProjectsCount);
      setPageProjectSize(pagStats.pageProjectSize);
    } catch (err) {
      console.error("Error fetching PM Design queue:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDesignProjects();
  }, [currentPage, designDate, taskFilter, selectedCategory, isUptoDate, debouncedSearch, selectedStaffId, role]);

  const handleResetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setDesignDate({ date: getTodayDateStr(), from: "", to: "" });
    setTaskFilter(false);
    setIsUptoDate(false);
    setSelectedStaffId("");
    setCurrentPage(1);
  };

  return (
    <div className={styles.container}>
      <div className={styles.headerRow} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "12px" }}>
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
            <h1 className={styles.title}>Products For Design</h1>
            <p className={styles.subtitle}>Schedules mapped for creative artwork and design layouts.</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 bg-slate-50 p-1.5 rounded-xl border border-slate-200 text-xs font-semibold">
          {/* 🌟 Search across all text fields */}
          <div className="relative flex items-center min-w-[200px] sm:w-60">
            <Search size={14} className="absolute left-3 text-slate-400 pointer-events-none" />
            <input
              type="text"
              placeholder="Search projects, customer, code..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-7 h-8 text-xs font-bold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none focus:border-indigo-600 transition-all shadow-2xs"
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

          <DateFilterDropdown
            label="Design Date"
            value={designDate}
            align="right"
            triggerClassName="inline-flex items-center gap-1.5 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200 shadow-2xs text-xs font-semibold cursor-pointer select-none hover:border-slate-300"
            onChange={(val) => {
              if (val.from || val.to) setIsUptoDate(false);
              setDesignDate(val);
              setCurrentPage(1);
            }}
          />

          <div className="flex items-center gap-1 bg-slate-200/60 p-0.5 rounded-lg">
            <button
              onClick={() => { setTaskFilter(false); setCurrentPage(1); }}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer text-[11px] ${taskFilter === false ? "bg-white text-indigo-700 font-bold shadow-2xs" : "text-slate-600 hover:text-slate-900"}`}
            >
              Pending Assign
            </button>
            <button
              onClick={() => { setTaskFilter(true); setCurrentPage(1); }}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer text-[11px] ${taskFilter === true ? "bg-white text-indigo-700 font-bold shadow-2xs" : "text-slate-600 hover:text-slate-900"}`}
            >
              Assigned
            </button>
            <button
              onClick={() => { setTaskFilter(undefined); setCurrentPage(1); }}
              className={`px-2.5 py-1 rounded-md transition-colors cursor-pointer text-[11px] ${taskFilter === undefined ? "bg-white text-indigo-700 font-bold shadow-2xs" : "text-slate-600 hover:text-slate-900"}`}
            >
              All Items
            </button>
          </div>

          {/* 🌟 Upto Date Checkbox (All Items thottu ippurath) */}
          <label className="flex items-center gap-1.5 px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-slate-700 font-bold text-[11px] cursor-pointer hover:bg-slate-50 transition-colors select-none shadow-2xs">
            <input
              type="checkbox"
              checked={isUptoDate}
              onChange={(e) => {
                const checked = e.target.checked;
                setIsUptoDate(checked);
                if (checked) {
                  setDesignDate({ date: getTodayDateStr(), from: "", to: "" });
                }
                setCurrentPage(1);
              }}
              className="w-3.5 h-3.5 text-indigo-600 rounded border-slate-300 focus:ring-indigo-500 cursor-pointer"
            />
            <span>Upto Date</span>
          </label>

          <SalesStaffFilter
            role={role}
            value={selectedStaffId}
            onChange={(staffId) => {
              setSelectedStaffId(staffId);
              setCurrentPage(1);
            }}
          />

          <button
            onClick={handleResetFilters}
            className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer"
            title="Reset Filters to Today"
          >
            <RotateCcw size={14} />
          </button>
        </div>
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
                <th style={{ width: "100px" }}>DESIGN DATE</th>
                <th style={{ width: "135px", minWidth: "130px", textAlign: "center" }}>PROGRESS</th>
                <th style={{ width: "115px" }}>COMPLETION DATE</th>
                <th style={{ width: "100px" }}>TOTAL</th>
                <th style={{ width: "170px", textAlign: "center" }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={9} style={{ textAlign: "center", padding: "20px" }}>Loading designs register...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={9} style={{ textAlign: "center", padding: "24px" }}>No design files mapped for selected date or filter.</td></tr>
              ) : (
                orders.map((order, orderIdx) => {
                  const projectsList = order.projects && order.projects.length > 0 ? order.projects : [null];
                  const projectsCount = projectsList.length;

                  const orderFinalAmount = order.final_amount !== undefined && order.final_amount !== null
                    ? Number(order.final_amount)
                    : (order.total_amount !== undefined && order.total_amount !== null ? Number(order.total_amount) : 0);

                  return (
                    <React.Fragment key={order.order_id || order.id}>
                      {projectsList.map((proj: any, pIdx: number) => {
                        const isFirstRow = pIdx === 0;

                        return (
                          <tr key={`${order.order_id || order.id}-${proj?.id || pIdx}`}>
                            {isFirstRow && (
                              <>
                                <td rowSpan={projectsCount} style={{ fontWeight: 700 }} className="align-middle whitespace-nowrap">
                                  #{order.order_number || order.order_id || order.id}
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
                                zIndex: selectedTimelineProjectId === proj.id ? 50 : undefined
                              }}
                              className="align-middle"
                            >
                              <span
                                className="cursor-pointer hover:text-indigo-600 transition-colors text-indigo-950 font-bold underline-offset-2 hover:underline block"
                                onClick={(e) => {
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
                                  position={orders.length >= 3 && orderIdx >= orders.length - 2 ? "top" : "bottom"}
                                />
                              )}
                            </td>
                            <td style={{ textAlign: "center", color: "#64748b" }}>
                              {proj ? proj.quantity : "—"}
                            </td>
                            <td className="align-middle whitespace-nowrap text-xs text-slate-655">
                              {proj && role === "project-manager" ? (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedDatesProject({
                                      projectId: proj.id,
                                      projectName: proj.project_name,
                                      currentDesignDate: proj.design_date || order.design_date,
                                      currentPrintingDate: proj.printing_date || order.printing_date,
                                      commitDate: order.commit_date,
                                      completionDate: proj?.completion_date || order.completion_date,
                                    });
                                    setIsDatesModalOpen(true);
                                  }}
                                  className="hover:text-indigo-650 flex items-center gap-1 font-semibold cursor-pointer border-none bg-transparent"
                                  title="Click to update project dates"
                                >
                                  <Calendar size={11} className="text-slate-400 shrink-0" />
                                  {formatDateStyle(proj?.design_date || order.design_date)}
                                </button>
                              ) : (
                                formatDateStyle(proj?.design_date || order.design_date)
                              )}
                            </td>

                            {/* Progress — 4 fixed positions, blank if not assigned */}
                            <td className="align-middle" style={{ minWidth: "140px" }}>
                              {(() => {
                                const depts = proj?.departments || [];

                                const deptConfig = [
                                  { id: 1, label: "DS" },
                                  { id: 2, label: "PR" },
                                  { id: 3, label: "PD" },
                                  { id: 4, label: "LG" },
                                ];

                                return (
                                  <div className="flex items-center justify-center py-0.5">
                                    <div className="flex items-center gap-1 text-[11px] font-bold">
                                      {deptConfig.map(({ id, label }, idx) => {
                                        const d = depts.find((x: any) => x.department_id === id || x.id === id);
                                        const isAssigned = d?.is_assigned === true;
                                        const isDone = d?.final_status === true;

                                        const prevD = idx > 0 ? depts.find((x: any) => x.department_id === deptConfig[idx - 1].id || x.id === deptConfig[idx - 1].id) : null;
                                        const prevAssigned = prevD?.is_assigned === true;
                                        const prevDone = prevD?.final_status === true;

                                        return (
                                          <React.Fragment key={id}>
                                            {idx > 0 && (
                                              <span className={`w-3.5 h-[1.5px] -translate-y-[4px] ${prevAssigned && isAssigned && prevDone && isDone ? "bg-emerald-500" : "bg-slate-200"}`} />
                                            )}
                                            <div className="flex flex-col items-center w-5">
                                              {isAssigned ? (
                                                <span className={isDone ? "text-emerald-600 font-extrabold" : "text-rose-500 font-extrabold"}>
                                                  {isDone ? "✓" : "✕"}
                                                </span>
                                              ) : (
                                                <span className="text-transparent select-none">–</span>
                                              )}
                                              <span className={`text-[8px] font-extrabold mt-1 leading-none ${isAssigned ? "text-slate-500" : "text-slate-200"}`}>
                                                {label}
                                              </span>
                                            </div>
                                          </React.Fragment>
                                        );
                                      })}
                                    </div>
                                  </div>
                                );
                              })()}
                            </td>

                            {isFirstRow && (
                              <td rowSpan={projectsCount} className="align-middle whitespace-nowrap text-xs text-slate-600">
                                <div className="flex flex-col items-start gap-1">
                                  <span>{formatDateStyle(order.completion_date)}</span>
                                  {!isOrderDesignAssigned(order) && (
                                    <PriorityBadge completionDate={order.completion_date} />
                                  )}
                                </div>
                              </td>
                            )}

                            {isFirstRow && (
                              <td rowSpan={projectsCount} style={{ fontWeight: 700 }} className="align-middle whitespace-nowrap">
                                ₹{orderFinalAmount.toLocaleString("en-IN")}
                              </td>
                            )}

                            <td className="align-middle">
                              <div className={styles.actionGroup}>
                                {proj && (
                                  <div className="flex gap-1.5 align-middle shrink-0">
                                    <button
                                      onClick={() => {
                                        setSelectedProjectId(proj.id);
                                        setIsViewOpen(true);
                                      }}
                                      className={styles.actionBtn}
                                      title="View Project Specifications"
                                    >
                                      <Eye size={13} />
                                    </button>
                                    {role === "project-manager" && (
                                      <button
                                        onClick={() => {
                                          setSelectedDatesProject({
                                            projectId: proj.id,
                                            projectName: proj.project_name,
                                            orderNumber: order.order_number || String(order.order_id || order.id),
                                            currentDesignDate: proj.design_date || order.design_date,
                                            currentPrintingDate: proj.printing_date || order.printing_date,
                                            commitDate: order.commit_date,
                                            completionDate: proj?.completion_date || order.completion_date,
                                            initialDepartments: proj.departments,
                                          });
                                          setIsDatesModalOpen(true);
                                        }}
                                        className={styles.actionBtn}
                                        title="Edit target dates"
                                      >
                                        <Calendar size={13} className="text-slate-500" />
                                      </button>
                                    )}
                                  </div>
                                )}

                                {proj && role === "project-manager" && (
                                  isDesignTaskAssigned(proj) ? (
                                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10.5px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 whitespace-nowrap shadow-2xs">
                                      <Check size={11} className="stroke-[2.5]" /> Assigned
                                    </span>
                                  ) : (
                                    <button
                                      onClick={() => {
                                        setSelectedOrderId(order.order_id || order.id);
                                        setSelectedProjectId(proj.id);
                                        setIsAssignOpen(true);
                                      }}
                                      className={styles.createIdBtn}
                                    >
                                      <Plus size={10} /> Assign Task
                                    </button>
                                  )
                                )}
                              </div>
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

        {!isLoading && orders.length > 0 && (
          <div className={`${styles.paginationRow} flex-wrap gap-3`}>
            <PaginationSummary
              className={styles.resultsText}
              currentPage={currentPage}
              totalPages={totalPages}
              totalCount={totalCount}
              secondaryLabel="Total Projects"
              secondaryCount={totalProjectsCount}
              pageSizeLabel="Page Project Size"
              pageSizeCount={pageProjectSize}
            />
            <Pagination
              total={totalCount}
              limit={pageSize}
              activePage={currentPage}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        )}
      </div>

      <SalesProjectDetailsModal
        isOpen={isViewOpen}
        projectId={selectedProjectId}
        onClose={() => {
          setIsViewOpen(false);
          setSelectedProjectId(null);
        }}
      />

      <AssignTaskModal
        isOpen={isAssignOpen}
        orderId={selectedOrderId}
        projectId={selectedProjectId}
        forceDepartmentType="designing"
        onClose={() => setIsAssignOpen(false)}
        onSuccess={() => {
          setIsAssignOpen(false);
          fetchDesignProjects();
        }}
      />

      <PMUpdateDatesModal
        isOpen={isDatesModalOpen}
        projectId={selectedDatesProject?.projectId || null}
        projectName={selectedDatesProject?.projectName}
        orderNumber={selectedDatesProject?.orderNumber}
        currentDesignDate={selectedDatesProject?.currentDesignDate || null}
        currentPrintingDate={selectedDatesProject?.currentPrintingDate || null}
        commitDate={selectedDatesProject?.commitDate || null}
        completionDate={selectedDatesProject?.completionDate || null}
        initialDepartments={selectedDatesProject?.initialDepartments}
        onClose={() => {
          setIsDatesModalOpen(false);
          setSelectedDatesProject(null);
        }}
        onSuccess={() => {
          setIsDatesModalOpen(false);
          setSelectedDatesProject(null);
          fetchDesignProjects();
        }}
      />
    </div>
  );
}

export function ProductForDesignPage({ role = "project-manager" }: { role?: UserRole }) {
  return (
    <React.Suspense fallback={<div className="p-8 text-center text-xs text-slate-500 font-semibold">Loading design projects...</div>}>
      <ProductForDesignContent role={role} />
    </React.Suspense>
  );
}

export default ProductForDesignPage;
