import React from "react";

interface OrderActionCellProps {
  rowSpan?: number;
  createdByName?: string | null;
  showCreatedBy?: boolean;
  children: React.ReactNode;
}

/** Renders table action buttons with an optional green "created by" caption underneath. */
export default function OrderActionCell({
  rowSpan,
  createdByName,
  showCreatedBy = true,
  children,
}: OrderActionCellProps) {
  return (
    <td rowSpan={rowSpan} className="text-center align-middle">
      <div className="flex flex-col items-center justify-center gap-1">
        <div className="flex items-center justify-center gap-2">
          {children}
        </div>
        {showCreatedBy && createdByName && (
          <span className="text-[10px] font-bold text-emerald-600 leading-tight text-center">
            created by : {createdByName}
          </span>
        )}
      </div>
    </td>
  );
}
