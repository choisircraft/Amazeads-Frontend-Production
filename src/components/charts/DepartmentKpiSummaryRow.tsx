"use client";

import React from "react";
import { CheckCircle2, ClipboardList, Clock, UserX } from "lucide-react";

interface DepartmentKpiSummaryRowProps {
  assignedCount: number;
  completedCount: number;
  notAcceptedCount: number;
  inProgressCount: number;
  notCompletedCount: number;
  isLoading?: boolean;
  assignedLabel?: string;
  assignedSub?: string;
}

/** Displays compact top KPI cards with Total Assigned, Completed, and the Pending Tasks breakdown card. */
export function DepartmentKpiSummaryRow({
  assignedCount,
  completedCount,
  notAcceptedCount,
  inProgressCount,
  notCompletedCount,
  isLoading = false,
  assignedLabel = "TOTAL ASSIGNED",
  assignedSub = "Tasks assigned",
}: DepartmentKpiSummaryRowProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 w-full">
        {Array.from({ length: 2 }).map((_, i) => (
          <div
            key={i}
            className="bg-white rounded-xl border border-[#e8eaf0] px-3.5 py-2.5 flex flex-col justify-between gap-2 min-h-[118px] animate-pulse"
          >
            <div className="flex items-center justify-between">
              <div className="h-2.5 w-20 bg-slate-100 rounded" />
              <div className="w-7 h-7 rounded-lg bg-slate-100" />
            </div>
            <div className="h-7 w-12 bg-slate-100 rounded" />
            <div className="h-2.5 w-24 bg-slate-100 rounded" />
          </div>
        ))}
        <div className="col-span-2 lg:col-span-3 bg-white rounded-xl border border-[#e8eaf0] px-3.5 py-2.5 flex flex-col justify-between gap-2 min-h-[118px] animate-pulse">
          <div className="flex items-center justify-between">
            <div className="h-3 w-36 bg-slate-100 rounded" />
            <div className="h-4 w-20 bg-slate-100 rounded-full" />
          </div>
          <div className="h-2 w-full bg-slate-100 rounded-full" />
          <div className="grid grid-cols-2 gap-2">
            <div className="h-11 bg-slate-100 rounded-lg" />
            <div className="h-11 bg-slate-100 rounded-lg" />
          </div>
        </div>
      </div>
    );
  }

  const totalNotCompleted = notCompletedCount ?? notAcceptedCount + inProgressCount;
  const segmentSum = notAcceptedCount + inProgressCount;
  const notAcceptedShare = segmentSum > 0 ? (notAcceptedCount / segmentSum) * 100 : 0;
  const inProgressShare = segmentSum > 0 ? (inProgressCount / segmentSum) * 100 : 0;
  const notAcceptedPctText = segmentSum > 0 ? notAcceptedShare.toFixed(1) : "0.0";
  const inProgressPctText =
    segmentSum > 0 ? Math.max(0, 100 - Number(notAcceptedPctText)).toFixed(1) : "0.0";

  return (
    <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 w-full items-stretch">
      {/* 1. Total Assigned */}
      <div className="bg-white rounded-xl border border-[#e8eaf0] px-3.5 py-2.5 flex flex-col justify-between gap-1 transition-shadow duration-200 hover:shadow-[0_4px_14px_rgba(0,0,0,0.07)]">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[0.62rem] font-extrabold text-slate-400 uppercase tracking-[0.4px]">
            {assignedLabel}
          </span>
          <div className="w-7 h-7 rounded-lg bg-[#eef2ff] text-[#6366f1] flex items-center justify-center shrink-0">
            <ClipboardList size={16} />
          </div>
        </div>
        <strong className="text-[1.85rem] font-extrabold tracking-[-1px] leading-none text-[#6366f1]">
          {assignedCount}
        </strong>
        <span className="text-[0.7rem] text-slate-400 font-medium">{assignedSub}</span>
      </div>

      {/* 2. Completed */}
      <div className="bg-white rounded-xl border border-[#e8eaf0] px-3.5 py-2.5 flex flex-col justify-between gap-1 transition-shadow duration-200 hover:shadow-[0_4px_14px_rgba(0,0,0,0.07)]">
        <div className="flex items-start justify-between gap-2">
          <span className="text-[0.62rem] font-extrabold text-slate-400 uppercase tracking-[0.4px]">
            COMPLETED
          </span>
          <div className="w-7 h-7 rounded-lg bg-[#ecfdf5] text-[#059669] flex items-center justify-center shrink-0">
            <CheckCircle2 size={16} />
          </div>
        </div>
        <strong className="text-[1.85rem] font-extrabold tracking-[-1px] leading-none text-[#059669]">
          {completedCount}
        </strong>
        <span className="text-[0.7rem] text-slate-400 font-medium">Tasks completed</span>
      </div>

      {/* 3. Pending Tasks Relation Card (Not Accepted + In Progress = Not Completed) */}
      <div className="col-span-2 lg:col-span-3 bg-white rounded-xl border border-[#e8eaf0] px-3.5 py-2.5 flex flex-col justify-between gap-2 transition-shadow duration-200 hover:shadow-[0_4px_14px_rgba(0,0,0,0.07)]">
        {/* Compact Header + Total Not Completed inline */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-baseline gap-2 flex-wrap">
            <h3 className="text-xs font-extrabold text-slate-900 tracking-tight m-0">
              Pending Tasks
            </h3>
            <span className="text-[10px] font-extrabold text-slate-400 uppercase tracking-wide">
              Total Not Completed:
            </span>
            <strong className="text-lg font-extrabold text-[#e11d48] leading-none tracking-tight">
              {totalNotCompleted}
            </strong>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-[10.5px] font-semibold text-slate-400 hidden sm:inline">
              {segmentSum > 0 || totalNotCompleted > 0 ? "100% of pending" : "0% of pending"}
            </span>
            {totalNotCompleted > 0 ? (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200/80">
                Needs Attention
              </span>
            ) : (
              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                All Clear
              </span>
            )}
          </div>
        </div>

        {/* Stacked Progress Bar */}
        <div
          className="w-full h-2 rounded-full bg-slate-100 overflow-hidden flex"
          role="img"
          aria-label={`Not Accepted ${notAcceptedCount}, In Progress ${inProgressCount}, Total Not Completed ${totalNotCompleted}`}
        >
          {segmentSum > 0 ? (
            <>
              {notAcceptedCount > 0 && (
                <div
                  className="h-full bg-[#8b5cf6] transition-all duration-300"
                  style={{ width: `${notAcceptedShare}%` }}
                  title={`Not Accepted: ${notAcceptedCount} (${notAcceptedPctText}%)`}
                />
              )}
              {inProgressCount > 0 && (
                <div
                  className="h-full bg-[#f59e0b] transition-all duration-300"
                  style={{ width: `${inProgressShare}%` }}
                  title={`In Progress: ${inProgressCount} (${inProgressPctText}%)`}
                />
              )}
            </>
          ) : totalNotCompleted > 0 ? (
            <div className="h-full w-full bg-[#e11d48]" />
          ) : null}
        </div>

        {/* Compact Side-by-Side Sub-cards: Not Accepted + In Progress */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {/* Not Accepted Sub-card */}
          <div className="rounded-lg bg-white border border-violet-200/80 shadow-2xs px-3 py-1.5 flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold text-[#7c3aed] uppercase tracking-wide">
                NOT ACCEPTED
              </span>
              <UserX size={13} className="text-[#7c3aed] shrink-0" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <strong className="text-xl font-extrabold text-[#7c3aed] leading-none tracking-tight">
                {notAcceptedCount}
              </strong>
              <span className="text-[10.5px] font-medium text-slate-400">
                {notAcceptedPctText}% of pending
              </span>
            </div>
          </div>

          {/* In Progress Sub-card */}
          <div className="rounded-lg bg-amber-50/70 border border-amber-200/80 shadow-2xs px-3 py-1.5 flex flex-col gap-0.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-extrabold text-[#d97706] uppercase tracking-wide">
                IN PROGRESS
              </span>
              <Clock size={13} className="text-[#d97706] shrink-0" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <strong className="text-xl font-extrabold text-[#d97706] leading-none tracking-tight">
                {inProgressCount}
              </strong>
              <span className="text-[10.5px] font-medium text-amber-800/60">
                {inProgressPctText}% of pending
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
