import React from "react";

interface OrderTotalCellProps {
  amount?: number | null;
  paymentStatus?: string | null;
  rowSpan?: number;
}

function getPaymentBadgeClass(status?: string | null): string {
  switch (status?.toLowerCase()) {
    case "paid":
      return "bg-emerald-50 text-emerald-700 border-emerald-200";
    case "partial":
      return "bg-amber-50 text-amber-700 border-amber-200";
    case "pending":
    case "not paid":
      return "bg-rose-50 text-rose-700 border-rose-200";
    default:
      return "bg-slate-50 text-slate-600 border-slate-200";
  }
}

/** Renders the order final amount with its payment status badge directly underneath. */
export default function OrderTotalCell({ amount, paymentStatus, rowSpan }: OrderTotalCellProps) {
  return (
    <td rowSpan={rowSpan} style={{ fontWeight: 700 }} className="align-middle whitespace-nowrap text-slate-900">
      <div className="flex flex-col items-start gap-1">
        <span>₹{(amount || 0).toLocaleString("en-IN")}</span>
        {paymentStatus && (
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider border leading-none ${getPaymentBadgeClass(paymentStatus)}`}
          >
            {paymentStatus}
          </span>
        )}
      </div>
    </td>
  );
}
