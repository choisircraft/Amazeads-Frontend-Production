// src/modules/sales/types/transactions.types.ts

export interface SalesInTransactionItem {
  id: number;
  date: string | null;
  in_out: "IN" | string;
  amount: number;
  description: string;
  is_new_order_transaction?: boolean;
  order_id?: number | null;
  order_number?: string | null;
  account_id?: number | null;
  account_name?: string | null;
  payment_type?: string | null;
  category_id?: number | null;
  category_name?: string | null;
  created_by?: number | null;
  created_by_name?: string | null;
  commit_date?: string | null;
  balance_amount?: number | null;
  total_order_amount?: number | null;
  customer_id?: number | null;
  customer_name?: string | null;
}

export interface SalesInAccountBreakdown {
  account_id: number | null;
  account_name: string;
  total_amount: number;
  transaction_count: number;
}

export interface SalesInTransactionPagination {
  page: number;
  page_size: number;
  total_count: number;
  total_pages: number;
}

export interface SalesInTransactionsData {
  items: SalesInTransactionItem[];
  total_amount: number;
  total_transaction_count: number;
  accounts_breakdown: SalesInAccountBreakdown[];
  pagination: SalesInTransactionPagination;
}

export interface SalesInTransactionsResponse {
  success: boolean;
  message: string;
  data: SalesInTransactionsData;
}

export interface SalesInTransactionsParams {
  page?: number;
  page_size?: number;
  month?: string | number;
  year?: string | number;
  day?: string | number;
  date?: string;
  from_date?: string;
  to_date?: string;
  upto_today?: boolean;
  account_id?: number | string;
  category_id?: number | string;
  search?: string;
}
