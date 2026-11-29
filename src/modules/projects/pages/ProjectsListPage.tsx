"use client";

import React, { useEffect, useState } from "react";
import { Eye, Plus, Filter, RotateCcw, Calendar, User, Search, X } from "lucide-react";
import Pagination from "@/components/ui/Pagination";
import DateFilterDropdown, {
  DateFilterValue,
  EMPTY_DATE_FILTER,
  buildDateRangeParams,
  hasDateFilter,
} from "@/components/ui/DateFilterDropdown";
import { getAllPMProjects, UserRole } from "@/modules/project-manager/services/managerOrder.service";
import { useProjectManagerStore } from "@/store/projectManagerStore";
import { CATEGORY_IDS } from "@/constants/categories";
import SalesProjectDetailsModal from "@/modules/sales/components/SalesProjectDetailsModal";
import ProjectProgressTimelineDropdown from "@/modules/project-manager/components/ProjectProgressTimelineDropdown";
import ProjectDeptStatusModal from "@/modules/project-manager/components/ProjectDeptStatusModal";
import PMUpdateDatesModal from "@/modules/project-manager/components/PMUpdateDatesModal";
import SalesStaffFilter from "@/modules/orders/components/SalesStaffFilter";
import styles from "@/modules/project-manager/components/PMOrderComponents.module.css";
import { formatDateStyle } from "@/lib/formatDate";

export function ProjectsListPage({ role = "project-manager" }: { role?: UserRole }) {
  const { selectedCategory } = useProjectManagerStore();
  const activeCategoryId = selectedCategory?.id || CATEGORY_IDS.CRYSTAL_WALL_ART;

  const PAGE_SIZE = 5;

  const [orders, setOrders] = useState<any[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  // 🌟 Search & Filter States
  const [search, setSearch] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [deptFilter, setDeptFilter] = useState<string>("");
  const [designDate, setDesignDate] = useState<DateFilterValue>(EMPTY_DATE_FILTER);
  const [printingDate, setPrintingDate] = useState<DateFilterValue>(EMPTY_DATE_FILTER);
  const [commitDate, setCommitDate] = useState<DateFilterValue>(EMPTY_DATE_FILTER);
  const [completionDate, setCompletionDate] = useState<DateFilterValue>(EMPTY_DATE_FILTER);
  const [selectedStaffId, setSelectedStaffId] = useState<string>("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  // Modal States
  const [selectedOrderId, setSelectedOrderId] = useState<number | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<number | null>(null);
  const [selectedProjectName, setSelectedProjectName] = useState<string>("");
  const [selectedOrderNumber, setSelectedOrderNumber] = useState<string>("");
  const [selectedPaymentStatus, setSelectedPaymentStatus] = useState<string>("");
  const [selectedTimelineProjectId, setSelectedTimelineProjectId] = useState<number | null>(null);

  const [isViewOpen, setIsViewOpen] = useState(false);
  const [isDeptStatusOpen, setIsDeptStatusOpen] = useState(false);

  // Update dates modal state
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

  const fetchProjects = async () => {
    setIsLoading(true);
    try {
      const activeFilters: any = { page: currentPage, page_size: PAGE_SIZE, order_status: "In Progress", category_id: activeCategoryId };
      if (debouncedSearch.trim()) activeFilters.search = debouncedSearch.trim();
      if (deptFilter) activeFilters.department_id = parseInt(deptFilter);
      if (selectedStaffId) activeFilters.created_by = Number(selectedStaffId);
      if (deptFilter === "1") {
        Object.assign(activeFilters, buildDateRangeParams(designDate, "design_date", "design_from_date", "design_to_date"));
      }
      if (deptFilter === "2") {
        Object.assign(activeFilters, buildDateRangeParams(printingDate, "printing_date", "printing_from_date", "printing_to_date"));
      }
      Object.assign(activeFilters, buildDateRangeParams(commitDate, "commit_date", "commit_from_date", "commit_to_date"));
      Object.assign(activeFilters, buildDateRangeParams(completionDate, "completion_date", "completion_from_date", "completion_to_date"));

      const data = await getAllPMProjects(activeFilters, role);
      const items = data.items || [];

      setOrders(items);
      setTotalPages(data.pagination?.total_pages || 1);
      setTotalCount(data.pagination?.total_count || items.length);
    } catch (err) {
      console.error("Error fetching PM projects:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProjects();
  }, [currentPage, debouncedSearch, deptFilter, designDate, printingDate, commitDate, completionDate, selectedStaffId, selectedCategory, role]);

  const handleClearFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setDeptFilter("");
    setDesignDate(EMPTY_DATE_FILTER);
    setPrintingDate(EMPTY_DATE_FILTER);
    setCommitDate(EMPTY_DATE_FILTER);
    setCompletionDate(EMPTY_DATE_FILTER);
    setSelectedStaffId("");
    setCurrentPage(1);
  };

  return (
    <div className={styles.container}>
      {/* 🌟 Header Row with Title on Left & Department Tab Bar on Right */}
      <div className={styles.headerRow} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <h1 className={styles.title}>All Projects Dashboard</h1>
          <p className={styles.subtitle}>Track department progress, workflow timelines and assign multi-department tasks.</p>
        </div>

        {/* 🌟 Department Filter Tab Switcher Bar */}
        <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-semibold">
          <button
            onClick={() => { setDeptFilter(""); setDesignDate(EMPTY_DATE_FILTER); setPrintingDate(EMPTY_DATE_FILTER); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${deptFilter === "" ? "bg-indigo-600 text-white font-bold shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            All
          </button>
          <button
            onClick={() => { setDeptFilter("1"); setPrintingDate(EMPTY_DATE_FILTER); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${deptFilter === "1" ? "bg-indigo-600 text-white font-bold shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            Designing
          </button>
          <button
            onClick={() => { setDeptFilter("2"); setDesignDate(EMPTY_DATE_FILTER); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${deptFilter === "2" ? "bg-indigo-600 text-white font-bold shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            Printing
          </button>
          <button
            onClick={() => { setDeptFilter("3"); setDesignDate(EMPTY_DATE_FILTER); setPrintingDate(EMPTY_DATE_FILTER); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${deptFilter === "3" ? "bg-indigo-600 text-white font-bold shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            Production
          </button>
          <button
            onClick={() => { setDeptFilter("4"); setDesignDate(EMPTY_DATE_FILTER); setPrintingDate(EMPTY_DATE_FILTER); setCurrentPage(1); }}
            className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${deptFilter === "4" ? "bg-indigo-600 text-white font-bold shadow-xs" : "text-slate-600 hover:text-slate-900"
              }`}
          >
            Logistics
          </button>
        </div>
      </div>

      {/* 🌟 Search & Date Filters Panel */}
      <div className="bg-white rounded-xl p-3.5 border border-slate-200 shadow-2xs flex flex-wrap items-center gap-3 text-xs font-semibold text-slate-600">
        {/* Search across all text fields */}
        <div className="relative flex items-center min-w-[220px] sm:w-64">
          <Search size={15} className="absolute left-3 text-slate-400 pointer-events-none" />
          <input
            type="text"
            placeholder="Search projects, customer, code..."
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

        <div className="h-5 w-[1px] bg-slate-200 hidden sm:block" />

        <div className="flex items-center gap-1 font-bold text-slate-700 uppercase text-[10px] mr-1">
          <Filter size={14} className="text-indigo-600" /> Date Filters:
        </div>

        {/* Design Date */}
        {deptFilter === "1" && (
          <DateFilterDropdown
            label="Design"
            value={designDate}
            onChange={(val) => { setDesignDate(val); setCurrentPage(1); }}
          />
        )}

        {/* Print Date */}
        {deptFilter === "2" && (
          <DateFilterDropdown
            label="Print"
            value={printingDate}
            onChange={(val) => { setPrintingDate(val); setCurrentPage(1); }}
          />
        )}

        {/* Commit Date */}
        <DateFilterDropdown
          label="Commit"
          value={commitDate}
          onChange={(val) => { setCommitDate(val); setCurrentPage(1); }}
        />

        {/* 🌟 Completion Date Filter */}
        <DateFilterDropdown
          label="Completion Date"
          value={completionDate}
          onChange={(val) => { setCompletionDate(val); setCurrentPage(1); }}
        />

        <SalesStaffFilter
          role={role}
          value={selectedStaffId}
          onChange={(staffId) => {
            setSelectedStaffId(staffId);
            setCurrentPage(1);
          }}
        />

        {/* Reset Filters */}
        {(search || deptFilter || selectedStaffId || hasDateFilter(designDate) || hasDateFilter(printingDate) || hasDateFilter(commitDate) || hasDateFilter(completionDate)) && (
          <button
            onClick={handleClearFilters}
            className="flex items-center gap-1 px-3 h-9 text-xs font-bold text-rose-600 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors cursor-pointer border border-rose-200 ml-auto"
          >
            <RotateCcw size={13} /> Reset
          </button>
        )}
      </div>

      {/* Projects Table */}
      <div className={styles.tableCard}>
        <div className={styles.tableContainer}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th style={{ width: "95px", minWidth: "90px" }}>ORDER ID</th>
                <th style={{ width: "130px", minWidth: "120px" }}>CUSTOMER</th>
                <th style={{ minWidth: "160px" }}>PRODUCT</th>
                <th style={{ width: "55px", minWidth: "50px", textAlign: "center" }}>QTY</th>
                <th style={{ width: "125px", minWidth: "115px", textAlign: "center" }}>COMPLETION DATE</th>
                <th style={{ width: "85px", minWidth: "80px", textAlign: "center" }}>DAYS LEFT</th>
                <th style={{ width: "135px", minWidth: "130px", textAlign: "center" }}>PROGRESS</th>
                <th style={{ width: "115px", minWidth: "105px" }}>CREATED BY</th>
                <th style={{ width: "105px", minWidth: "95px", textAlign: "center" }}>STATUS</th>
                <th style={{ width: "155px", minWidth: "150px", textAlign: "center" }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={10} style={{ textAlign: "center", padding: "20px" }}>Loading projects register...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan={10} style={{ textAlign: "center", padding: "24px" }}>No projects found for selected filters.</td></tr>
              ) : (
                orders.map((order, orderIdx) => {
                  const projectsList = order.projects && order.projects.length > 0 ? order.projects : [null];
                  const projectsCount = projectsList.length;

                  return (
                    <React.Fragment key={order.order_id || order.id}>
                      {projectsList.map((proj: any, pIdx: number) => {
                        const isFirstRow = pIdx === 0;

                        return (
                          <tr key={`${order.order_id || order.id}-${proj?.id || pIdx}`}>
                            {/* Order ID & Customer (RowSpan) */}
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

                            {/* PRODUCT NAME CLICK: PROGRESS TIMELINE DROPDOWN */}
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
                                  position="bottom"
                                />
                              )}
                            </td>

                            <td style={{ textAlign: "center", color: "#64748b" }}>
                              {proj ? proj.quantity : "—"}
                            </td>

                            {/* Completed Date (RowSpan — merged per order) */}
                            {isFirstRow && (
                              <td rowSpan={projectsCount} className="align-middle whitespace-nowrap text-xs text-slate-600 text-center">
                                {formatDateStyle(order.completion_date)}
                              </td>
                            )}

                            {/* Days Left to Complete (RowSpan — merged per order) */}
                            {isFirstRow && (
                              <td rowSpan={projectsCount} style={{ textAlign: "center" }} className="align-middle">
                                <span className={order.days_left_to_complete < 0 ? "text-rose-600 font-extrabold" : "text-slate-700 font-bold"}>
                                  {order.days_left_to_complete !== undefined && order.days_left_to_complete !== null
                                    ? `${order.days_left_to_complete}d`
                                    : "—"}
                                </span>
                              </td>
                            )}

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

                            {/* 🌟 CREATED BY Column */}
                            {isFirstRow && (
                              <td rowSpan={projectsCount} className="align-middle text-xs font-bold text-slate-700 capitalize">
                                <div className="flex items-center gap-1 text-slate-700 font-bold">
                                  <User size={12} className="text-slate-400 shrink-0" />
                                  <span>{order.created_by_name || order.created_by || "—"}</span>
                                </div>
                              </td>
                            )}

                            {/* Status (RowSpan — merged per order) */}
                            {isFirstRow && (
                              <td rowSpan={projectsCount} style={{ textAlign: "center" }} className="align-middle">
                                <span className={`px-2.5 py-0.5 text-[10px] font-bold rounded-md border whitespace-nowrap inline-block ${order.order_status === "Delivered" ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                                  order.order_status === "In Transit" ? "bg-indigo-50 text-indigo-700 border-indigo-200" :
                                    order.order_status === "Packed" ? "bg-amber-50 text-amber-700 border-amber-200" :
                                      order.order_status === "Closed" ? "bg-slate-100 text-slate-500 border-slate-200" :
                                        "bg-blue-50 text-blue-700 border-blue-200"
                                  }`}>
                                  {order.order_status || "Pending"}
                                </span>
                              </td>
                            )}

                            {/* ACTIONS COLUMN */}
                            <td className="align-middle whitespace-nowrap" style={{ width: "155px", minWidth: "150px" }}>
                              <div className={styles.actionGroup}>
                                {proj && (
                                  <div className="flex gap-1.5 align-middle shrink-0">
                                    <button
                                      onClick={() => {
                                        setSelectedProjectId(proj.id);
                                        setIsViewOpen(true);
                                      }}
                                      className={styles.actionBtn}
                                      title="View Project Specifications & Images"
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
                                        <Calendar size={13} />
                                      </button>
                                    )}
                                  </div>
                                )}

                                {proj && role === "project-manager" && order.order_status !== "Packed" && order.order_status !== "Closed" ? (
                                  <button
                                    onClick={() => {
                                      setSelectedOrderId(order.order_id || order.id);
                                      setSelectedProjectId(proj.id);
                                      setSelectedProjectName(proj.project_name || "");
                                      setSelectedOrderNumber(order.order_number || "");
                                      setSelectedPaymentStatus(order.payment_status || "");
                                      setIsDeptStatusOpen(true);
                                    }}
                                    className={styles.createIdBtn}
                                  >
                                    <Plus size={10} /> Assign
                                  </button>
                                ) : proj && (
                                  <span className="px-2 py-1 text-[10px] font-bold rounded-lg bg-slate-100 text-slate-400 border border-slate-200 italic">
                                    {order.order_status}
                                  </span>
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

        {/* Pagination Footer Row */}
        {!isLoading && orders.length > 0 && (
          <div className={styles.paginationRow}>
            <div className={styles.resultsText}>
              Showing page <strong>{currentPage}</strong> of <strong>{totalPages}</strong> ({totalCount} orders)
            </div>
            <Pagination
              total={totalCount}
              limit={PAGE_SIZE}
              activePage={currentPage}
              onPageChange={(page) => setCurrentPage(page)}
            />
          </div>
        )}
      </div>

      {/* Modals */}
      <SalesProjectDetailsModal
        isOpen={isViewOpen}
        projectId={selectedProjectId}
        onClose={() => {
          setIsViewOpen(false);
          setSelectedProjectId(null);
        }}
      />

      <ProjectDeptStatusModal
        isOpen={isDeptStatusOpen}
        orderId={selectedOrderId}
        projectId={selectedProjectId}
        projectName={selectedProjectName}
        orderNumber={selectedOrderNumber}
        paymentStatus={selectedPaymentStatus}
        onClose={() => {
          setIsDeptStatusOpen(false);
          setSelectedOrderId(null);
          setSelectedProjectId(null);
          setSelectedPaymentStatus("");
        }}
        onSuccess={() => {
          setIsDeptStatusOpen(false);
          setSelectedPaymentStatus("");
          fetchProjects();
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
          fetchProjects();
        }}
      />
    </div>
  );
}

export default ProjectsListPage;
