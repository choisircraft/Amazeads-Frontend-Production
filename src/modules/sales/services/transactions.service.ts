// src/modules/sales/services/transactions.service.ts

import api from "@/lib/axios";
import {
  SalesInTransactionsParams,
  SalesInTransactionsResponse,
} from "../types/transactions.types";

/**
 * Fetch sales IN-only transaction history for the logged-in sales staff.
 * Endpoint: GET /sales/in/sales-transactions
 */
export async function getSalesInTransactions(
  filters: SalesInTransactionsParams = {}
): Promise<SalesInTransactionsResponse> {
  const queryParams = new URLSearchParams();

  Object.entries(filters).forEach(([key, val]) => {
    if (val !== undefined && val !== null && val !== "") {
      queryParams.set(key, String(val));
    }
  });

  const queryStr = queryParams.toString();
  const endpoints = [
    "/sales/in/sales-transactions",
    "/api/v1/sales/in/sales-transactions",
  ];

  let lastError: unknown = null;

  for (const endpoint of endpoints) {
    const url = queryStr ? `${endpoint}?${queryStr}` : endpoint;
    try {
      const res = await api.get<SalesInTransactionsResponse>(url);
      if (res.data) return res.data;
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { response?: { status?: number } })?.response?.status;
      if (status !== 404) {
        throw err;
      }
    }
  }

  throw lastError;
}
