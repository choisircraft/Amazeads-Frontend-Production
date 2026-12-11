"use client";

import React from "react";
import PieChart from "./PieChart";

const PIE_COLORS = {
  inProgress: "#f59e0b",
  notAccepted: "#8b5cf6",
  notCompleted: "#ef4444",
};

function buildPendingSlices(inProgress: number, notAccepted: number, notCompleted: number) {
  if (inProgress > 0 || notAccepted > 0) {
    return [
      { name: "In Progress", value: inProgress, color: PIE_COLORS.inProgress },
      { name: "Not Accepted", value: notAccepted, color: PIE_COLORS.notAccepted },
    ];
  }
  if (notCompleted > 0) {
    return [{ name: "Not Completed", value: notCompleted, color: PIE_COLORS.notCompleted }];
  }
  return [];
}

interface TaskStatusTillTodayPieProps {
  inProgress: number;
  notAccepted: number;
  notCompleted?: number;
  pieSize?: number;
  emptyMessage?: string;
}

/** Displays the Till Today task status distribution focusing on Not Completed = In Progress + Not Accepted. */
export function TaskStatusTillTodayPie({
  inProgress,
  notAccepted,
  notCompleted,
  pieSize = 152,
  emptyMessage = "No not-completed tasks found for this period.",
}: TaskStatusTillTodayPieProps) {
  const resolvedNotCompleted = notCompleted ?? inProgress + notAccepted;
  const segmentSum = inProgress + notAccepted;
  const pieData = buildPendingSlices(inProgress, notAccepted, resolvedNotCompleted);

  const inProgressPct = segmentSum > 0 ? Math.round((inProgress / segmentSum) * 100) : 0;
  const notAcceptedPct = segmentSum > 0 ? 100 - inProgressPct : 0;

  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-4 w-full py-1">
      <div className="flex items-center justify-center sm:w-5/12 shrink-0">
        <PieChart
          data={pieData}
          centerValue={String(resolvedNotCompleted)}
          totalLabel="NOT COMPLETED"
          emptyMessage={emptyMessage}
          size={pieSize}
          strokeWidth={12}
          minHeight="min-h-[155px]"
        />
      </div>

      <div className="w-full sm:w-7/12 space-y-2.5">
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-rose-50/80 border border-rose-200/80">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
            <div className="flex flex-col">
              <span className="text-xs font-extrabold text-rose-800 leading-tight">
                Not Completed
              </span>
              <span className="text-[10px] font-semibold text-rose-600/80 leading-tight">
                In Progress + Not Accepted
              </span>
            </div>
          </div>
          <strong className="text-lg font-black text-rose-700 leading-none">
            {resolvedNotCompleted}
          </strong>
        </div>

        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-amber-50/70 border border-amber-200/70">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
            <span className="text-xs font-bold text-slate-700">In Progress</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] font-bold text-amber-700/80">
              {inProgressPct}%
            </span>
            <strong className="text-sm font-black text-amber-700">{inProgress}</strong>
          </div>
        </div>

        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-violet-50/70 border border-violet-200/70">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-violet-500 shrink-0" />
            <span className="text-xs font-bold text-slate-700">Not Accepted</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[10.5px] font-bold text-violet-700/80">
              {notAcceptedPct}%
            </span>
            <strong className="text-sm font-black text-violet-700">{notAccepted}</strong>
          </div>
        </div>
      </div>
    </div>
  );
}

export interface SubDeptPendingItem {
  sub_department_id: number;
  sub_department_name: string;
  in_progress_tasks?: number;
  not_completed_tasks?: number;
  not_accepted_tasks?: number;
  notaccepted_tasks?: number;
}

interface SubDeptTillTodayPieGridProps {
  items: SubDeptPendingItem[];
  onSelectSubDept?: (subDeptName: string) => void;
  simplifyPrintLabel?: boolean;
  emptyMessage?: string;
}

/** Displays per-sub-department Till Today pie charts with Not Completed, In Progress, and Not Accepted counts. */
export function SubDeptTillTodayPieGrid({
  items,
  onSelectSubDept,
  simplifyPrintLabel = false,
  emptyMessage = "No sub-department data found.",
}: SubDeptTillTodayPieGridProps) {
  if (!items || items.length === 0) {
    return (
      <div className="py-10 text-center text-xs font-semibold text-slate-400">
        {emptyMessage}
      </div>
    );
  }

  const gridColsClass =
    items.length >= 3
      ? "grid-cols-1 sm:grid-cols-3"
      : items.length === 2
      ? "grid-cols-1 sm:grid-cols-2"
      : "grid-cols-1";

  return (
    <div className="flex flex-col gap-3 w-full">
      <div className={`grid ${gridColsClass} gap-2.5 w-full`}>
        {items.map((subDept) => {
          const valInProgress = subDept.in_progress_tasks ?? 0;
          const valNotAccepted = subDept.not_accepted_tasks ?? subDept.notaccepted_tasks ?? 0;
          const valNotCompleted = subDept.not_completed_tasks ?? valInProgress + valNotAccepted;
          const pieData = buildPendingSlices(valInProgress, valNotAccepted, valNotCompleted);

          const displayName = simplifyPrintLabel
            ? subDept.sub_department_name.replace(" Print", "").replace(" print", "")
            : subDept.sub_department_name;

          return (
            <button
              key={subDept.sub_department_id}
              type="button"
              onClick={() => onSelectSubDept?.(subDept.sub_department_name)}
              title={`${subDept.sub_department_name}: Not Completed ${valNotCompleted} (In Progress ${valInProgress}, Not Accepted ${valNotAccepted})`}
              className="flex flex-col items-center justify-between gap-2 p-2.5 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-slate-50 hover:border-indigo-200 transition-all cursor-pointer text-left w-full"
            >
              <span className="text-xs font-extrabold text-slate-700 text-center truncate w-full">
                {displayName}
              </span>

              <PieChart
                data={pieData}
                centerValue={String(valNotCompleted)}
                totalLabel="NOT COMP."
                emptyMessage="0 pending"
                size={96}
                strokeWidth={10}
                minHeight="min-h-[100px]"
              />

              <div className="w-full space-y-1 pt-1 border-t border-slate-200/60 text-[10.5px]">
                <div className="flex items-center justify-between font-bold text-rose-700">
                  <span>Not Completed</span>
                  <strong className="font-black">{valNotCompleted}</strong>
                </div>
                <div className="flex items-center justify-between font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500 inline-block" />
                    In Progress
                  </span>
                  <strong className="font-black text-amber-700">{valInProgress}</strong>
                </div>
                <div className="flex items-center justify-between font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-violet-500 inline-block" />
                    Not Accepted
                  </span>
                  <strong className="font-black text-violet-700">{valNotAccepted}</strong>
                </div>
              </div>
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-center flex-wrap gap-4 pt-2 border-t border-slate-100 text-[11px] font-bold text-slate-600">
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
          <span>Not Completed</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-amber-500 inline-block" />
          <span>In Progress</span>
        </div>
        <div className="flex items-center gap-1.5">
          <span className="w-2.5 h-2.5 rounded-full bg-violet-500 inline-block" />
          <span>Not Accepted</span>
        </div>
      </div>
    </div>
  );
}
