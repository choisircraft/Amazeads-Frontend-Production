// src/modules/project-manager/components/StaffTasksStackedChart.tsx

"use client";

import React, { useState } from "react";

export interface StaffTaskItem {
  staff_id: number;
  staff_name: string;
  role_id?: number;
  role_name?: string;
  department_name?: string;
  department?: string;
  total_assigned_tasks?: number;
  completed_tasks: number;
  not_completed_tasks: number;
  not_accepted_tasks: number;
  notaccepted_tasks?: number;
  in_progress_tasks?: number;
}

export function getStaffDepartment(staff: StaffTaskItem): string {
  const rawRole = (staff.role_name || staff.department_name || staff.department || "").toLowerCase().trim();

  if (rawRole.includes("design")) return "Designing";
  if (rawRole.includes("print") || rawRole.includes("operat")) return "Printing";
  if (rawRole.includes("product")) return "Production";
  if (rawRole.includes("logistic") || rawRole.includes("courier") || rawRole.includes("dispatch")) return "Logistics";

  if (staff.role_id === 1) return "Designing";
  if (staff.role_id === 2) return "Printing";
  if (staff.role_id === 3) return "Production";
  if (staff.role_id === 4) return "Logistics";

  if (staff.role_name) {
    return staff.role_name.charAt(0).toUpperCase() + staff.role_name.slice(1);
  }
  return "";
}

interface StaffTasksStackedChartProps {
  data: StaffTaskItem[];
  isLoading?: boolean;
  onSelectStaffTask?: (staff: StaffTaskItem, taskStatus?: "In Progress" | "Not Accepted") => void;
}

const SEGMENT_META = {
  inProgress: {
    key: "inProgress" as const,
    label: "In progress",
    taskStatus: "In Progress" as const,
    gradientNormal: "linear-gradient(135deg, #fbbf24 0%, #f59e0b 55%, #d97706 100%)",
    gradientHover: "linear-gradient(135deg, #fde68a 0%, #f59e0b 50%, #b45309 100%)",
    shadowColor: "#92400e",
    glowColor: "rgba(217, 119, 6, 0.38)",
  },
  notAccepted: {
    key: "notAccepted" as const,
    label: "Not accepted",
    taskStatus: "Not Accepted" as const,
    gradientNormal: "linear-gradient(135deg, #f87171 0%, #ef4444 55%, #dc2626 100%)",
    gradientHover: "linear-gradient(135deg, #fca5a5 0%, #ef4444 50%, #b91c1c 100%)",
    shadowColor: "#991b1b",
    glowColor: "rgba(220, 38, 38, 0.38)",
  },
};

export default function StaffTasksStackedChart({
  data,
  isLoading = false,
  onSelectStaffTask,
}: StaffTasksStackedChartProps) {
  const [hoveredInfo, setHoveredInfo] = useState<{
    rowKey: string;
    staffName: string;
    department?: string;
    inProgress: number;
    notAccepted: number;
    segment?: "inProgress" | "notAccepted";
    x: number;
    y: number;
  } | null>(null);

  if (isLoading) {
    return (
      <div className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs space-y-3 min-h-[340px] sm:min-h-[360px] lg:min-h-[380px] flex flex-col justify-between">
        <div className="h-4 w-36 bg-slate-100 rounded animate-pulse" />
        <div className="h-3 w-64 bg-slate-100 rounded animate-pulse mb-4" />
        <div className="space-y-2">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="flex items-center gap-3 animate-pulse">
              <div className="h-3.5 w-20 bg-slate-100 rounded" />
              <div className="h-5 flex-1 bg-slate-100 rounded" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // Filter staff with > 0 in-progress / not-accepted tasks and sort descending
  const activeStaff = data
    .map((s) => {
      const inProgress = s.in_progress_tasks ?? 0;
      const notAccepted = s.not_accepted_tasks ?? s.notaccepted_tasks ?? 0;
      const total = inProgress + notAccepted;
      return {
        ...s,
        inProgress,
        notAccepted,
        total,
      };
    })
    .filter((s) => s.total > 0)
    .sort((a, b) => b.total - a.total);

  const maxTotal = Math.max(...activeStaff.map((s) => s.total), 1);

  return (
    <div className="bg-white border border-slate-200/90 rounded-2xl p-4.5 shadow-2xs relative h-[350px] sm:h-[370px] flex flex-col justify-between overflow-hidden space-y-2">
      {/* Header */}
      <div className="space-y-0.5 border-b border-slate-100 pb-2 shrink-0">
        <h3 className="text-lg font-extrabold text-slate-900 tracking-tight">
          Tasks by staff
        </h3>
        <p className="text-xs font-bold text-slate-400">
          In progress and not accepted tasks, per person — click bar to view tasks
        </p>
      </div>

      {activeStaff.length === 0 ? (
        <div className="py-12 text-center text-xs font-semibold text-slate-400">
          No staff task data available for this timeframe.
        </div>
      ) : (
        /* Scrollable Roster Container */
        <div className="flex-1 overflow-y-auto pr-2 space-y-2.5 scrollbar-thin my-1">
          {activeStaff.map((staff) => {
            const rowKey = String(staff.staff_id || staff.staff_name);
            const rawWidthPercent = (staff.total / maxTotal) * 100;
            const staffDept = getStaffDepartment(staff);

            const isRowHovered = hoveredInfo?.rowKey === rowKey;
            const hoveredSegment = isRowHovered ? hoveredInfo?.segment : undefined;

            const updateHover = (
              e: React.MouseEvent<HTMLElement>,
              segment?: "inProgress" | "notAccepted"
            ) => {
              const rect = e.currentTarget.getBoundingClientRect();
              setHoveredInfo({
                rowKey,
                staffName: staff.staff_name,
                department: staffDept,
                inProgress: staff.inProgress,
                notAccepted: staff.notAccepted,
                segment,
                x: rect.left + rect.width / 2,
                y: rect.top - 8,
              });
            };

            const segments = [
              {
                ...SEGMENT_META.inProgress,
                value: staff.inProgress,
              },
              {
                ...SEGMENT_META.notAccepted,
                value: staff.notAccepted,
              },
            ]
              .filter((seg) => seg.value > 0)
              .map((seg) => ({
                ...seg,
                minWidthPx: String(seg.value).length >= 3 ? 30 : 22,
              }));

            const minBarWidthPx = segments.reduce((sum, seg) => sum + seg.minWidthPx, 0);

            return (
              <div
                key={rowKey}
                className="flex items-center gap-3 group text-xs"
                onMouseLeave={() => setHoveredInfo(null)}
              >
                {/* Staff Name & Department */}
                <button
                  type="button"
                  className="w-28 sm:w-32 text-left shrink-0 cursor-pointer bg-transparent border-0 p-0 focus:outline-none"
                  title={`${staff.staff_name}${staffDept ? ` (${staffDept})` : ""} — View tasks`}
                  onMouseEnter={(e) => updateHover(e)}
                  onClick={() => {
                    setHoveredInfo(null);
                    onSelectStaffTask?.(staff);
                  }}
                >
                  <div className="font-extrabold text-slate-800 group-hover:text-indigo-700 transition-colors truncate text-xs">
                    {staff.staff_name}
                  </div>
                  {staffDept && (
                    <div className="text-[10px] font-semibold text-slate-400 truncate">
                      {staffDept}
                    </div>
                  )}
                </button>

                {/* Stacked 3D Horizontal Bar */}
                <div className="flex-1 bg-slate-100/80 h-6 rounded-md flex items-center px-0.5">
                  <div
                    className="h-4.5 relative flex items-stretch transition-all duration-200"
                    style={{
                      width: `${Math.max(rawWidthPercent, 6)}%`,
                      minWidth: `${minBarWidthPx}px`,
                    }}
                  >
                    {/* Subtle 3D rim at rest */}
                    {!hoveredSegment && (
                      <div className="absolute inset-0 translate-x-[2px] translate-y-[2px] rounded-md bg-slate-300/65 pointer-events-none" />
                    )}

                    {segments.map((seg, segIdx) => {
                      const isElevated = hoveredSegment === seg.key;
                      const isDimmed = Boolean(hoveredSegment && !isElevated);
                      const isFirst = segIdx === 0;
                      const isLast = segIdx === segments.length - 1;
                      const radiusClass = isElevated
                        ? "rounded-[5px]"
                        : isFirst && isLast
                        ? "rounded-md"
                        : isFirst
                        ? "rounded-l-md"
                        : isLast
                        ? "rounded-r-md"
                        : "";

                      return (
                        <button
                          key={seg.key}
                          type="button"
                          onMouseEnter={(e) => updateHover(e, seg.key)}
                          onClick={() => {
                            setHoveredInfo(null);
                            onSelectStaffTask?.(staff, seg.taskStatus);
                          }}
                          title={`${staff.staff_name}${staffDept ? ` (${staffDept})` : ""} - ${seg.label}: ${seg.value}`}
                          className={`relative h-full border-0 p-0 m-0 flex items-center justify-center cursor-pointer focus:outline-none ${radiusClass}`}
                          style={{
                            flexGrow: seg.value,
                            flexBasis: 0,
                            minWidth: `${seg.minWidthPx}px`,
                            background: isElevated ? seg.gradientHover : seg.gradientNormal,
                            opacity: isDimmed ? 0.72 : 1,
                            zIndex: isElevated ? 20 : 10,
                            transform: isElevated ? "translateY(-1.5px) scaleY(1.18)" : "none",
                            boxShadow: isElevated
                              ? `2px 3px 0px ${seg.shadowColor}, 0 5px 10px ${seg.glowColor}`
                              : undefined,
                            outline: isElevated ? "1px solid rgba(255,255,255,0.78)" : undefined,
                            outlineOffset: isElevated ? "-1px" : undefined,
                            transition:
                              "opacity 160ms ease, transform 160ms ease, box-shadow 160ms ease, background 160ms ease",
                          }}
                        >
                          {/* Subtle 3D top specular sheen */}
                          <span
                            className={`pointer-events-none absolute top-[1px] left-1 right-1 rounded-full ${
                              isElevated ? "h-[2px] bg-white/50" : "h-[1.5px] bg-white/25"
                            }`}
                          />
                          <span className="relative z-10 text-[10px] font-black text-white pointer-events-none select-none leading-none drop-shadow-[0_1px_1px_rgba(0,0,0,0.3)] px-0.5">
                            {seg.value}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Floating Hover Tooltip */}
      {hoveredInfo && (
        <div
          className="fixed z-50 pointer-events-none bg-slate-900 text-white text-[11px] font-medium px-3 py-2 rounded-lg shadow-xl -translate-x-1/2 -translate-y-full border border-slate-700/80 flex flex-col gap-1"
          style={{ top: hoveredInfo.y, left: hoveredInfo.x }}
        >
          <div className="flex items-center gap-1.5">
            <span className="font-extrabold text-white">{hoveredInfo.staffName}</span>
            {hoveredInfo.department && (
              <span className="text-[9.5px] px-1.5 py-0.5 bg-blue-500/20 text-blue-300 border border-blue-400/30 rounded font-semibold">
                {hoveredInfo.department}
              </span>
            )}
          </div>
          <div className="flex items-center gap-2 text-[10px] text-slate-200">
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded ${
                hoveredInfo.segment === "inProgress"
                  ? "bg-amber-500/25 text-amber-200 ring-1 ring-amber-400/50"
                  : ""
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-amber-500 inline-block" />
              In progress: <strong className="text-white">{hoveredInfo.inProgress}</strong>
            </span>
            <span
              className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded ${
                hoveredInfo.segment === "notAccepted"
                  ? "bg-red-500/25 text-red-200 ring-1 ring-red-400/50"
                  : ""
              }`}
            >
              <span className="w-2 h-2 rounded-full bg-red-500 inline-block" />
              Not accepted: <strong className="text-white">{hoveredInfo.notAccepted}</strong>
            </span>
          </div>
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center gap-4 pt-2 border-t border-slate-100 text-xs font-black text-slate-600 shrink-0">
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-xs inline-block" style={{ backgroundColor: "#f59e0b" }} />
          <span>In progress</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-3.5 h-3.5 rounded-xs inline-block" style={{ backgroundColor: "#ef4444" }} />
          <span>Not accepted</span>
        </div>
      </div>
    </div>
  );
}
