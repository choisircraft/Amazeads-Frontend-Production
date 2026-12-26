import React from "react";
import { formatDate } from "@/lib/formatDate";

interface OrderCommitDateCellProps {
  date?: string | Date | null;
  rowSpan?: number;
}


/** Renders a formatted order commit date table cell. */
export default function OrderCommitDateCell({ date, rowSpan }: OrderCommitDateCellProps) {
  return (
    <td rowSpan={rowSpan} className="align-middle whitespace-nowrap text-slate-600 text-xs font-semibold">
      {formatDate(date)}
    </td>
  );
}
