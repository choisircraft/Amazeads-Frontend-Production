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
