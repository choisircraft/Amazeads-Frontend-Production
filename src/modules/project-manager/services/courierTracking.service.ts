import api from "@/lib/axios";
import { UserRole } from "./managerOrder.service";

// 1. GET Courier & Tracking Orders (/project-manager/courier-and-tracking)
export async function getCourierOrders(
  page: number = 1,
  pageSize: number = 5,
  status: string = "Packed",
  filters: any = {},
  role: UserRole = "project-manager"
): Promise<any> {
  const params: any = {
    page,
    page_size: pageSize,
    order_status: status,
    ...filters,
  };
  const response = await api.get(`/${role}/courier-and-tracking`, { params });
  return response.data;
}

// 🌟 2. GET In Transit Dedicated Endpoint (/project-manager/courier-and-tracking/in-transit)
export async function getInTransitOrders(
  page: number = 1,
  pageSize: number = 5,
  filters: any = {},
  role: UserRole = "project-manager"
): Promise<any> {
  const params: any = {
    page,
    page_size: pageSize,
    ...filters,
  };
  try {
    const response = await api.get(`/${role}/courier-and-tracking/in-transit`, { params });
    return response.data;
  } catch (err) {
    // Fallback to /{role}/courier-and-tracking with order_status="In Transit"
    const fallbackResponse = await api.get(`/${role}/courier-and-tracking`, {
      params: { ...params, order_status: "In Transit" },
    });
    return fallbackResponse.data;
  }
}

// 3. GET Delivery Types (/project-manager/courier-and-tracking/delivery-types)
export async function getDeliveryTypes(role: UserRole = "project-manager"): Promise<any[]> {
  try {
    const response = await api.get(`/${role}/courier-and-tracking/delivery-types`);
    return response.data;
  } catch (err) {
    if (role === "sales") {
      try {
        const fallback = await api.get("/sales/orders/delivery-types");
        return fallback.data;
      } catch {
        return [];
      }
    }
    throw err;
  }
}

// 4. Move Order To Transit (/project-manager/courier-and-tracking/orders/[orderId]/transit)
export async function moveOrderToTransit(orderId: number, payload: {
  tracking_id: string;
  expected_delivery_days: number;
  delivery_type_id: number;
  invoice_id?: string;
}): Promise<any> {
  const response = await api.patch(`/project-manager/courier-and-tracking/orders/${orderId}/transit`, payload);
  return response.data;
}

// 5. Mark Order Delivered (/project-manager/courier-and-tracking/orders/[orderId]/delivered)
export async function markOrderDelivered(orderId: number): Promise<any> {
  const response = await api.patch(`/project-manager/courier-and-tracking/orders/${orderId}/delivered`);
  return response.data;
}

// 6. Mark Order Delivered Directly From Packed (for Customer Pickup / Self Installation)
// POST /project-manager/courier-and-tracking/orders/{order_id}/delivered-from-packed
export async function markOrderDeliveredFromPacked(orderId: number, invoiceId: string): Promise<any> {
  const response = await api.patch(
    `/project-manager/courier-and-tracking/orders/${orderId}/delivered-from-packed`,
    { invoice_id: invoiceId }
  );
  return response.data;
}

// 7. Update In-Transit Remarks (/project-manager/courier-and-tracking/orders/{orderId}/in-transit-remarks)
export async function updateOrderInTransitRemarks(
  orderId: number,
  inTransitRemarks: string | null
): Promise<any> {
  const response = await api.patch(
    `/project-manager/courier-and-tracking/orders/${orderId}/in-transit-remarks`,
    { in_transit_remarks: inTransitRemarks }
  );
  return response.data;
}