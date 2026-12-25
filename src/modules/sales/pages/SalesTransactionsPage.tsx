// src/modules/sales/pages/SalesTransactionsPage.tsx

"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import {
  Landmark,
  Search,
  RefreshCw,
  AlertCircle,
  X,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  SlidersHorizontal,
} from "lucide-react";
import { getSalesInTransactions } from "../services/transactions.service";
import { getSalesAccounts } from "../services/order.service";
import { getSalesCategories } from "../services/salesCategory.service";
import {
  SalesInAccountBreakdown,
  SalesInTransactionItem,
  SalesInTransactionsData,
  SalesInTransactionsParams,
} from "../types/transactions.types";

interface SalesAccountOption {
  id: number;
  account_name: string;
  status?: boolean;
}

interface SalesCategoryOption {
  id: number;
  category_name: string;
}

const formatINR = (val: number | undefined | null) => {
  if (val === undefined || val === null || isNaN(val)) return "₹0";
  const formatted = Math.abs(val).toLocaleString("en-IN");
  return val < 0 ? `-₹${formatted}` : `₹${formatted}`;
};

const formatTxnDate = (dateStr?: string | null) => {
  if (!dateStr) return { date: "—", time: "" };
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return { date: dateStr, time: "" };
    const date = d.toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
    const time = d.toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
    return { date, time };
  } catch {
    return { date: dateStr, time: "" };
  }
};

export default function SalesTransactionsPage() {
  // Data States
  const [transactionData, setTransactionData] = useState<SalesInTransactionsData | null>(null);
  const [salesAccounts, setSalesAccounts] = useState<SalesAccountOption[]>([]);
  const [salesCategories, setSalesCategories] = useState<SalesCategoryOption[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Filter States
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [selectedAccountName, setSelectedAccountName] = useState<string>("");
  const [accountsViewMode, setAccountsViewMode] = useState<"slider" | "grid">("slider");

  const [searchVal, setSearchVal] = useState<string>("");
  const [debouncedSearch, setDebouncedSearch] = useState<string>("");
  const [selectedMonth, setSelectedMonth] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<string>("");
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [fromDate, setFromDate] = useState<string>("");
  const [toDate, setToDate] = useState<string>("");
  const [uptoToday, setUptoToday] = useState<boolean>(false);
  const [categoryId, setCategoryId] = useState<string>("");

  // Pagination
  const [currentPage, setCurrentPage] = useState<number>(1);
  const pageSize = 10;

  // Debounce search input
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchVal.trim());
      setCurrentPage(1);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchVal]);

  // Load Accounts & Product Categories dropdown options
  useEffect(() => {
    let isMounted = true;

    getSalesAccounts()
      .then((accs) => {
        if (isMounted && Array.isArray(accs)) {
          setSalesAccounts(
            accs.map((a) => ({
              id: a.id,
              account_name: a.account_name,
              status: a.status,
            }))
          );
        }
      })
      .catch(() => {});

    getSalesCategories()
      .then((cats) => {
        if (isMounted && Array.isArray(cats)) {
          setSalesCategories(
            cats.map((c) => ({
              id: c.id,
              category_name: c.category_name,
            }))
          );
        }
      })
      .catch(() => {});

    return () => {
      isMounted = false;
    };
  }, []);

  // Build current query filters
  const buildFilters = useCallback((): SalesInTransactionsParams => {
    const filters: SalesInTransactionsParams = {
      page: currentPage,
      page_size: pageSize,
    };

    if (selectedAccountId !== null) filters.account_id = selectedAccountId;
    if (debouncedSearch) filters.search = debouncedSearch;
    if (selectedMonth) filters.month = selectedMonth;
    if (selectedYear) filters.year = selectedYear;
    if (selectedDate) filters.date = selectedDate;
    if (fromDate) filters.from_date = fromDate;
    if (toDate) filters.to_date = toDate;
    if (uptoToday) filters.upto_today = true;
    if (categoryId) filters.category_id = categoryId;

    return filters;
  }, [
    currentPage,
    pageSize,
    selectedAccountId,
    debouncedSearch,
    selectedMonth,
    selectedYear,
    selectedDate,
    fromDate,
    toDate,
    uptoToday,
    categoryId,
  ]);

  // Manual Refresh / Retry Handler
  const loadTransactionsData = useCallback(
    async (showRefreshing = false) => {
      try {
        if (showRefreshing) {
          setIsRefreshing(true);
        } else {
          setIsLoading(true);
        }
        setErrorMsg(null);

        const response = await getSalesInTransactions(buildFilters());
        if (response && response.data) {
          setTransactionData(response.data);
        } else {
          setTransactionData(null);
        }
      } catch (err: unknown) {
        console.error("Failed to load sales transactions:", err);
        setErrorMsg("Unable to load sales transactions. Please check network connection.");
        setTransactionData(null);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [buildFilters]
  );

  // Load Sales IN Transactions API on filter/page changes
  useEffect(() => {
    let isCancelled = false;

    Promise.resolve().then(async () => {
      if (isCancelled) return;
      setIsLoading(true);
      setErrorMsg(null);
      try {
        const response = await getSalesInTransactions(buildFilters());
        if (isCancelled) return;
        if (response && response.data) {
          setTransactionData(response.data);
        } else {
          setTransactionData(null);
        }
      } catch (err: unknown) {
        if (isCancelled) return;
        console.error("Failed to load sales transactions:", err);
        setErrorMsg("Unable to load sales transactions. Please check network connection.");
        setTransactionData(null);
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    });

    return () => {
      isCancelled = true;
    };
  }, [buildFilters]);

  const handleSelectAccount = (id: number | null, name: string = "") => {
    setSelectedAccountId(id);
    setSelectedAccountName(name);
    setCurrentPage(1);
  };

  const handleClearFilters = () => {
    setSelectedAccountId(null);
    setSelectedAccountName("");
    setSearchVal("");
    setDebouncedSearch("");
    setSelectedMonth("");
    setSelectedYear("");
    setSelectedDate("");
    setFromDate("");
    setToDate("");
    setUptoToday(false);
    setCategoryId("");
    setCurrentPage(1);
  };

  const hasActiveFilters = Boolean(
    selectedAccountId !== null ||
      searchVal ||
      selectedMonth ||
      selectedYear ||
      selectedDate ||
      fromDate ||
      toDate ||
      uptoToday ||
      categoryId
  );

  const accountsBreakdown: SalesInAccountBreakdown[] = useMemo(
    () => transactionData?.accounts_breakdown || [],
    [transactionData]
  );

  const transactionsList: SalesInTransactionItem[] = useMemo(
    () =>
      (transactionData?.items || []).filter(
        (tx) => !tx.in_out || tx.in_out.toUpperCase() === "IN"
      ),
    [transactionData]
  );

  const displayAccounts = useMemo(() => {
    const map = new Map<
      string | number,
      {
        account_id: number | null;
        account_name: string;
        total_amount: number;
        transaction_count: number;
        status?: boolean;
      }
    >();

    // Add all active sales accounts
    salesAccounts.forEach((a) => {
      const bd = accountsBreakdown.find(
        (b) =>
          b.account_id === a.id ||
          b.account_name.trim().toLowerCase() === a.account_name.trim().toLowerCase()
      );
      map.set(a.id, {
        account_id: a.id,
        account_name: a.account_name,
        total_amount: bd?.total_amount ?? 0,
        transaction_count: bd?.transaction_count ?? 0,
        status: a.status,
      });
    });

    // Add any breakdown accounts not in salesAccounts
    accountsBreakdown.forEach((bd) => {
      const matched = salesAccounts.find(
        (a) =>
          a.id === bd.account_id ||
          a.account_name.trim().toLowerCase() === bd.account_name.trim().toLowerCase()
      );
      if (!matched) {
        map.set(`bd-${bd.account_id ?? bd.account_name}`, {
          account_id: bd.account_id,
          account_name: bd.account_name,
          total_amount: bd.total_amount,
          transaction_count: bd.transaction_count,
          status: true,
        });
      }
    });

    return Array.from(map.values());
  }, [salesAccounts, accountsBreakdown]);

  const accountOptions = useMemo(() => {
    const map = new Map<number, string>();
    salesAccounts.forEach((acc) => map.set(acc.id, acc.account_name));
    accountsBreakdown.forEach((acc) => {
      if (acc.account_id !== null) {
        map.set(acc.account_id, acc.account_name);
      }
    });
    return Array.from(map.entries()).map(([id, account_name]) => ({ id, account_name }));
  }, [salesAccounts, accountsBreakdown]);

  const pagination = transactionData?.pagination;
  const totalPages = Math.max(pagination?.total_pages || 1, 1);
  const totalCount = pagination?.total_count ?? transactionData?.total_transaction_count ?? 0;

  const currentYearNum = new Date().getFullYear();
  const yearsOptions = Array.from({ length: 6 }, (_, i) => String(currentYearNum - i));
  const monthsOptions = [
    { value: "1", label: "January" },
    { value: "2", label: "February" },
    { value: "3", label: "March" },
    { value: "4", label: "April" },
    { value: "5", label: "May" },
    { value: "6", label: "June" },
    { value: "7", label: "July" },
    { value: "8", label: "August" },
    { value: "9", label: "September" },
    { value: "10", label: "October" },
    { value: "11", label: "November" },
    { value: "12", label: "December" },
  ];

  return (
    <div className="p-4 md:p-6 space-y-6 w-full font-sans text-slate-800 bg-slate-50/50 min-h-screen">
      {/* 1. PAGE HEADER */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
            Transactions
          </h1>
          <p className="text-xs text-slate-500 font-medium mt-0.5">
            Money in from your orders &amp; payments · most recent first
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => loadTransactionsData(true)}
            disabled={isLoading || isRefreshing}
            className="h-9 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold rounded-xl text-xs flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-slate-500 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* ERROR BANNER */}
      {errorMsg && !isLoading && (
        <div className="flex items-center justify-between p-4 bg-rose-50 border border-rose-200 text-rose-800 text-xs font-medium rounded-2xl">
          <div className="flex items-center gap-2.5">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMsg}</span>
          </div>
          <button
            type="button"
            onClick={() => loadTransactionsData()}
            className="px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs rounded-xl cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* 2. TOP SUMMARY CARDS (IN-ONLY) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* TOTAL IN */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            TOTAL IN
          </span>
          <div className="text-2xl font-black text-emerald-600 mb-1">
            {isLoading ? "—" : formatINR(transactionData?.total_amount)}
          </div>
          <span className="text-xs font-medium text-slate-400">
            from sales &amp; order payments
          </span>
        </div>

        {/* TOTAL TRANSACTIONS */}
        <div className="bg-white border border-slate-200/80 rounded-2xl p-5 shadow-2xs">
          <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
            TOTAL IN TRANSACTIONS
          </span>
          <div className="text-2xl font-black text-slate-900 mb-1">
            {isLoading ? "—" : totalCount}
          </div>
          <span className="text-xs font-medium text-slate-400">
            {isLoading ? "—" : `across ${accountsBreakdown.length} account${accountsBreakdown.length === 1 ? "" : "s"}`}
          </span>
        </div>
      </div>

      {/* 3. COMPANY ACCOUNTS REGISTER BAR */}
      <div className="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3 flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
              <Landmark size={15} />
            </div>
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Company Accounts
            </h3>
            <span className="px-2 py-0.5 bg-slate-100 text-slate-600 rounded-full text-[11px] font-extrabold border border-slate-200">
              {displayAccounts.length}
            </span>
            {selectedAccountId !== null && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full text-[11px] font-bold">
                <span>Filter: {selectedAccountName}</span>
                <button
                  type="button"
                  onClick={() => handleSelectAccount(null, "")}
                  className="hover:text-indigo-900 cursor-pointer"
                >
                  <X size={12} />
                </button>
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setAccountsViewMode(accountsViewMode === "slider" ? "grid" : "slider")}
              className="px-2.5 py-1 bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 rounded-lg text-xs font-bold flex items-center gap-1.5 cursor-pointer transition-colors"
              title={accountsViewMode === "slider" ? "Expand to Grid view" : "Collapse to Compact view"}
            >
              {accountsViewMode === "slider" ? (
                <>
                  <LayoutGrid size={13} />
                  <span>Grid View</span>
                </>
              ) : (
                <>
                  <SlidersHorizontal size={13} />
                  <span>Compact View</span>
                </>
              )}
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="flex gap-3 overflow-x-auto py-1">
            {[...Array(3)].map((_, i) => (
              <div key={i} className="h-24 w-56 bg-slate-100 rounded-xl animate-pulse shrink-0" />
            ))}
          </div>
        ) : displayAccounts.length === 0 ? (
          <div className="p-4 text-center text-slate-400 text-xs italic">
            No company account data available.
          </div>
        ) : (
          <div
            className={
              accountsViewMode === "slider"
                ? "flex items-center gap-3 overflow-x-auto pb-1.5 pt-0.5 scrollbar-thin scrollbar-thumb-slate-200"
                : "grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 pt-1"
            }
          >
            {displayAccounts.map((acc) => {
              const isSelectable = acc.account_id !== null;
              const isSelected = isSelectable && selectedAccountId === acc.account_id;

              return (
                <div
                  key={acc.account_id ?? `unassigned-${acc.account_name}`}
                  onClick={() => {
                    if (!isSelectable) return;
                    handleSelectAccount(
                      isSelected ? null : acc.account_id,
                      isSelected ? "" : acc.account_name
                    );
                  }}
                  className={`bg-white border rounded-xl p-3 transition-all relative flex flex-col justify-between ${
                    isSelectable ? "cursor-pointer" : "cursor-default"
                  } ${
                    accountsViewMode === "slider" ? "w-60 min-w-[240px] shrink-0" : "w-full"
                  } ${
                    isSelected
                      ? "border-slate-900 bg-slate-900/2 ring-2 ring-slate-900/10 shadow-xs"
                      : "border-slate-200/90 hover:border-slate-300 hover:shadow-2xs"
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 mb-1.5">
                    <div className="flex items-center gap-1.5 truncate">
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          acc.status !== false ? "bg-emerald-500" : "bg-slate-300"
                        }`}
                      />
                      <h4 className="text-xs font-bold text-slate-900 truncate">
                        {acc.account_name}
                      </h4>
                    </div>
                  </div>

                  <div className="text-base font-black tracking-tight mb-2 text-emerald-600">
                    {formatINR(acc.total_amount)}
                  </div>

                  <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-slate-100/80 font-medium">
                    <span className="text-emerald-600 font-semibold">
                      In: <strong className="font-bold">{formatINR(acc.total_amount)}</strong>
                    </span>
                    <span className="text-slate-500 font-semibold">
                      {acc.transaction_count} {acc.transaction_count === 1 ? "txn" : "txns"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 4. FILTERS PANEL */}
      <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <span className="text-xs font-bold text-slate-900 uppercase tracking-wider">
            Filter Options
          </span>
          {hasActiveFilters && (
            <button
              type="button"
              onClick={handleClearFilters}
              className="text-xs font-bold text-rose-600 hover:text-rose-700 cursor-pointer flex items-center gap-1"
            >
              <X size={13} /> Clear All
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Account Filter */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">Account</label>
            <select
              value={selectedAccountId !== null ? String(selectedAccountId) : ""}
              onChange={(e) => {
                const val = e.target.value;
                if (val) {
                  const accId = Number(val);
                  const match = accountOptions.find((a) => a.id === accId);
                  handleSelectAccount(accId, match?.account_name || "");
                } else {
                  handleSelectAccount(null, "");
                }
              }}
              className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50/50 font-semibold cursor-pointer"
            >
              <option value="">All Accounts</option>
              {accountOptions.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.account_name}
                </option>
              ))}
            </select>
          </div>

          {/* Product Category */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">Product Category</label>
            <select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setCurrentPage(1);
              }}
              className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50/50 font-semibold cursor-pointer"
            >
              <option value="">All Product Categories</option>
              {salesCategories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.category_name}
                </option>
              ))}
            </select>
          </div>

          {/* Month */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">Month</label>
            <select
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setSelectedDate("");
                setUptoToday(false);
                setCurrentPage(1);
              }}
              className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50/50 font-semibold cursor-pointer"
            >
              <option value="">All Months</option>
              {monthsOptions.map((m) => (
                <option key={m.value} value={m.value}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {/* Year */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">Year</label>
            <select
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(e.target.value);
                setSelectedDate("");
                setUptoToday(false);
                setCurrentPage(1);
              }}
              className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50/50 font-semibold cursor-pointer"
            >
              <option value="">All Years</option>
              {yearsOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>

          {/* Specific Date */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">Specific Date</label>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => {
                setSelectedDate(e.target.value);
                if (e.target.value) {
                  setFromDate("");
                  setToDate("");
                  setSelectedMonth("");
                  setSelectedYear("");
                  setUptoToday(false);
                }
                setCurrentPage(1);
              }}
              className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50/50 font-medium"
            />
          </div>

          {/* From Date */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">From Date</label>
            <input
              type="date"
              value={fromDate}
              onChange={(e) => {
                setFromDate(e.target.value);
                if (e.target.value) {
                  setSelectedDate("");
                  setUptoToday(false);
                }
                setCurrentPage(1);
              }}
              className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50/50 font-medium"
            />
          </div>

          {/* To Date */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">To Date</label>
            <input
              type="date"
              value={toDate}
              onChange={(e) => {
                setToDate(e.target.value);
                if (e.target.value) {
                  setSelectedDate("");
                  setUptoToday(false);
                }
                setCurrentPage(1);
              }}
              className="px-3 py-2 border border-slate-200 rounded-xl bg-slate-50/50 font-medium"
            />
          </div>

          {/* Upto Today Toggle */}
          <div className="flex flex-col gap-1">
            <label className="text-[10px] font-bold uppercase text-slate-400">Quick Range</label>
            <button
              type="button"
              onClick={() => {
                const next = !uptoToday;
                setUptoToday(next);
                if (next) {
                  setSelectedDate("");
                  setFromDate("");
                  setToDate("");
                  setSelectedMonth("");
                  setSelectedYear("");
                }
                setCurrentPage(1);
              }}
              className={`px-3 py-2 border rounded-xl font-bold text-left transition-colors cursor-pointer ${
                uptoToday
                  ? "bg-slate-900 text-white border-slate-900"
                  : "bg-slate-50/50 text-slate-700 border-slate-200 hover:bg-slate-100"
              }`}
            >
              {uptoToday ? "✓ Upto Today (This Year)" : "Upto Today"}
            </button>
          </div>
        </div>
      </div>

      {/* 5. IN BADGE & SEARCH BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="px-4 py-1.5 rounded-full text-xs font-bold bg-slate-900 text-white shadow-xs">
            ↓ In Transactions
          </span>

          {selectedAccountId !== null && (
            <span className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded-full text-xs font-bold">
              <span>Account: {selectedAccountName}</span>
              <button
                type="button"
                onClick={() => handleSelectAccount(null, "")}
                className="hover:text-indigo-900 cursor-pointer ml-1"
              >
                <X size={12} />
              </button>
            </span>
          )}
        </div>

        {/* Search Bar */}
        <div className="relative w-full sm:w-64">
          <Search className="absolute left-3 top-2.5 text-slate-400" size={14} />
          <input
            type="text"
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
            placeholder="Search order, customer, account..."
            className="h-9 w-full rounded-xl border border-slate-200 pl-8 pr-7 text-xs font-medium focus:outline-none focus:border-slate-400 bg-white"
          />
          {searchVal && (
            <button
              type="button"
              onClick={() => setSearchVal("")}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* 6. MAIN IN-TRANSACTIONS LEDGER TABLE */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-2xs overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-4 animate-pulse">
            <div className="h-6 bg-slate-100 rounded w-1/4" />
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-12 bg-slate-100/70 rounded-xl" />
            ))}
          </div>
        ) : transactionsList.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center space-y-3">
            <div className="p-3 bg-slate-50 text-slate-400 rounded-full border border-slate-100">
              <Landmark size={24} />
            </div>
            <h4 className="text-sm font-bold text-slate-800">
              No transactions found
            </h4>
            <p className="text-xs text-slate-400 max-w-xs">
              No IN transaction records match your selected parameters.
            </p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleClearFilters}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Clear Filters
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <table className="w-full min-w-[850px] text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/70 text-slate-400 font-extrabold uppercase text-[10px] tracking-wider border-b border-slate-150">
                  <th className="py-3.5 px-4 font-bold">DATE &amp; TIME</th>
                  <th className="py-3.5 px-4 font-bold">TYPE</th>
                  <th className="py-3.5 px-4 font-bold">AMOUNT</th>
                  <th className="py-3.5 px-4 font-bold">DETAILS</th>
                  <th className="py-3.5 px-4 font-bold">CATEGORY</th>
                  <th className="py-3.5 px-4 font-bold">ACCOUNT</th>
                  <th className="py-3.5 px-4 font-bold">PAYMENT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs bg-white">
                {transactionsList.map((tx) => {
                  const dt = formatTxnDate(tx.date);
                  const orderLabel = tx.order_number
                    ? `#${tx.order_number}`
                    : tx.order_id
                    ? `ID-${tx.order_id}`
                    : "";
                  const badgeTag =
                    tx.is_new_order_transaction === true
                      ? "New"
                      : tx.is_new_order_transaction === false
                      ? "Update"
                      : undefined;

                  return (
                    <tr key={tx.id} className="hover:bg-slate-50/60 transition-colors">
                      {/* DATE & TIME */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="font-bold text-slate-900">{dt.date}</div>
                        <div className="text-[10px] text-slate-400 font-medium mt-0.5">{dt.time}</div>
                      </td>

                      {/* TYPE */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 text-emerald-700 rounded-md text-[11px] font-bold border border-emerald-200/80">
                          ↓ IN
                        </span>
                      </td>

                      {/* AMOUNT */}
                      <td className="py-3.5 px-4 whitespace-nowrap font-black text-sm">
                        <span className="text-emerald-600">
                          +{formatINR(tx.amount)}
                        </span>
                      </td>

                      {/* DETAILS */}
                      <td className="py-3.5 px-4 min-w-[220px]">
                        <div className="space-y-0.5">
                          <div className="font-bold text-slate-900 text-sm">
                            {tx.customer_name || "Customer Payment"}
                          </div>
                          <div className="text-xs text-slate-400 flex items-center gap-1.5 flex-wrap">
                            <span>
                              {orderLabel}
                              {tx.order_id ? ` (Order ID: ${tx.order_id})` : ""}
                              {tx.id ? ` (Txn ID: ${tx.id})` : ""}
                            </span>
                            {badgeTag && (
                              <span className="px-1.5 py-0.2 bg-indigo-50 text-indigo-700 border border-indigo-200 rounded text-[10px] font-bold">
                                {badgeTag}
                              </span>
                            )}
                          </div>
                          {tx.balance_amount !== undefined && tx.balance_amount !== null && (
                            <div className="text-xs font-semibold text-slate-500">
                              Balance due:{" "}
                              <strong className="text-amber-700">
                                {formatINR(Number(tx.balance_amount))}
                              </strong>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* CATEGORY */}
                      <td className="py-3.5 px-4 font-medium text-slate-700 whitespace-nowrap">
                        {tx.category_name || "—"}
                      </td>

                      {/* ACCOUNT */}
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="px-2.5 py-1 bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold border border-slate-200/50 inline-block">
                          {tx.account_name || "Unassigned"}
                        </span>
                      </td>

                      {/* PAYMENT */}
                      <td className="py-3.5 px-4 font-medium text-slate-600 whitespace-nowrap">
                        {tx.payment_type || "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* 7. PINNED PAGINATION FOOTER */}
        {!isLoading && transactionsList.length > 0 && (
          <div className="px-6 py-4 border-t border-slate-150 bg-slate-50/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs font-semibold text-slate-500">
            <div>
              Page {currentPage} of {totalPages} &middot; {totalCount} transactions total
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.max(p - 1, 1))}
                disabled={currentPage <= 1}
                className="px-3.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl disabled:opacity-40 cursor-pointer flex items-center gap-1 font-bold shadow-2xs"
              >
                <ChevronLeft size={14} />
                <span>Previous</span>
              </button>

              <button
                type="button"
                onClick={() => setCurrentPage((p) => Math.min(p + 1, totalPages))}
                disabled={currentPage >= totalPages}
                className="px-3.5 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl disabled:opacity-40 cursor-pointer flex items-center gap-1 font-bold shadow-2xs"
              >
                <span>Next</span>
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
