"use client";

import React, { useEffect, useState } from "react";
import { Users } from "lucide-react";
import { getPMProjectStaffs, UserRole } from "@/modules/project-manager/services/managerOrder.service";

interface SalesStaffFilterProps {
  role: UserRole;
  value: string;
  onChange: (staffId: string) => void;
}

/** Fetches Sales staff (role_id=4) for the active role and renders a created_by dropdown filter. */
export default function SalesStaffFilter({ role, value, onChange }: SalesStaffFilterProps) {
  const [salesStaffs, setSalesStaffs] = useState<Array<{ id: number; staff_name: string }>>([]);

  useEffect(() => {
    let active = true;
    getPMProjectStaffs(4, role)
      .then((data) => {
        if (active) {
          setSalesStaffs(Array.isArray(data) ? data : (data as any)?.items || []);
        }
      })
      .catch((err) => {
        console.error("Failed to fetch sales staffs:", err);
        if (active) setSalesStaffs([]);
      });
    return () => {
      active = false;
    };
  }, [role]);

  return (
    <div className="flex items-center gap-1.5">
      <Users size={13} className={value ? "text-indigo-600 shrink-0" : "text-slate-400 shrink-0"} />
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-label="Filter by Sales Staff"
        className={`h-8 px-2.5 rounded-lg border text-xs font-bold cursor-pointer focus:outline-none focus:border-indigo-600 transition-all ${
          value
            ? "bg-white border-indigo-300 text-indigo-700"
            : "bg-slate-50 border-slate-200 text-slate-600 hover:bg-white hover:border-slate-300"
        }`}
      >
        <option value="">All Sales Staff</option>
        {salesStaffs.map((staff) => (
          <option key={staff.id} value={staff.id}>
            {staff.staff_name?.trim()}
          </option>
        ))}
      </select>
    </div>
  );
}
