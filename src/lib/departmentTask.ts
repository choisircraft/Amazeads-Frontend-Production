import { DepartmentOrder, DepartmentTask } from "@/types/departmentTask.types";

function parseQuantity(val: unknown): number | null {
  if (typeof val === "number" && !Number.isNaN(val)) return val;
  if (typeof val === "string" && val.trim() !== "") {
    const parsed = Number(val);
    if (!Number.isNaN(parsed)) return parsed;
  }
  return null;
}

/** Extracts the project quantity directly from a task or its parent order payload without network calls. */
export function getTaskQuantity(order: DepartmentOrder, task: DepartmentTask | null): number | null {
  if (task) {
    const direct = parseQuantity(
      task.quantity ??
        task.qty ??
        task.project_quantity ??
        task.project?.quantity ??
        task.project?.qty
    );
    if (direct !== null) return direct;
  }

  if (Array.isArray(order.projects) && order.projects.length > 0) {
    const matched = order.projects.find((p) => {
      if (task?.project_id != null && (p.id === task.project_id || p.project_id === task.project_id)) {
        return true;
      }
      if (task?.product_name && (p.project_name || p.product_name)) {
        return (p.project_name || p.product_name)?.toLowerCase().trim() === task.product_name.toLowerCase().trim();
      }
      return false;
    });
    if (matched) {
      return parseQuantity(matched.quantity ?? matched.qty);
    }
  }

  return null;
}

/** Checks whether an order/task status string represents cancellation ("Cancelled" or legacy "Cancel"). */
export function isCancelledOrderStatus(status?: string | null): boolean {
  const normalized = String(status || "").toLowerCase().trim();
  return normalized === "cancelled" || normalized === "cancel";
}

/** Checks whether an order or any of its tasks has a cancelled order status. */
export function isDepartmentOrderCancelled(order: DepartmentOrder): boolean {
  return (
    isCancelledOrderStatus(order.order_status) ||
    Boolean(order.tasks?.some((t) => isCancelledOrderStatus(t?.order_status)))
  );
}

/** Parses URL filter query params ("all"/"all_items" -> undefined, "assigned" -> true, default -> false). */
export function parseTaskAssignedFilterParam(raw?: string | null): boolean | undefined {
  const normalized = (raw || "").toLowerCase().trim();
  if (normalized === "all" || normalized === "all_items") return undefined;
  if (normalized === "assigned") return true;
  return false;
}
