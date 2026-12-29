"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { Invoice, InvoiceItem } from "@/lib/types";

export interface SalesSummary {
  todaysCount: number;
  todaysRevenue: number;
  totalSales?: number;
  totalRevenue?: number;
}

export interface SalesAnalytics {
  trend: { date: string; revenue: number; profit: number; count: number }[];
  topProducts: { name: string; quantity: number; revenue: number; profit: number | null }[];
  paymentMethods: { method: string; count: number; revenue: number }[];
  profit: number | null;
  profitEstimated: boolean;
  profitMissingItems: number;
  granularity: "day" | "month";
}

export interface MissingCostInvoiceItem extends InvoiceItem {
  invoice: { invoiceNumber: string; createdAt: string };
  suggestedCost: number | null;
}

export interface MissingCostItemsPage {
  items: MissingCostInvoiceItem[];
  total: number;
  withCurrentCost: number;
  take: number;
  skip: number;
}

export function useInvoices(search = "", from = "", to = "") {
  const query = new URLSearchParams();
  if (search) query.set("q", search);
  if (from) query.set("from", from);
  if (to) query.set("to", to);
  const queryString = query.toString();

  return useQuery({
    queryKey: ["invoices", search, from, to],
    queryFn: () => api.get<Invoice[]>(`/invoices${queryString ? `?${queryString}` : ""}`),
  });
}

export function useSalesSummary() {
  return useQuery({
    queryKey: ["invoices", "summary"],
    queryFn: () => api.get<SalesSummary>("/invoices/summary"),
    refetchInterval: 30_000,
  });
}

export function useInvoice(id: number | null) {
  return useQuery({
    queryKey: ["invoice", id],
    queryFn: () => api.get<Invoice>(`/invoices/${id}`),
    enabled: id != null,
  });
}

export function useVoidInvoice() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      reason,
    }: {
      id: number;
      reason: string;
    }) => api.post<{ message: string }>(`/invoices/${id}/void`, { reason }),
    onSuccess: (_result, variables) => {
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
      queryClient.invalidateQueries({ queryKey: ["invoice", variables.id] });
      queryClient.invalidateQueries({ queryKey: ["customers"] });
      queryClient.invalidateQueries({ queryKey: ["products"] });
      queryClient.invalidateQueries({ queryKey: ["returns"] });
    },
  });
}

export function useSalesAnalytics(from?: string, to?: string, enabled = true) {
  const query = new URLSearchParams();
  if (from) query.set("from", from);
  if (to) query.set("to", to);
  const search = query.toString();

  return useQuery({
    queryKey: ["invoices", "analytics", from, to],
    queryFn: () =>
      api.get<SalesAnalytics>(
        `/invoices/analytics${search ? `?${search}` : ""}`,
      ),
    refetchInterval: 60_000,
    enabled: enabled && Boolean(from) === Boolean(to),
  });
}

export function useMissingCostItems(
  skip = 0,
  enabled = true,
  from?: string,
  to?: string,
  withoutCurrentCost = false,
) {
  const query = new URLSearchParams({ skip: String(skip), take: "25" });
  if (from) query.set("from", from);
  if (to) query.set("to", to);
  if (withoutCurrentCost) query.set("withoutCurrentCost", "true");
  return useQuery({
    queryKey: ["invoices", "missing-costs", skip, from, to, withoutCurrentCost],
    queryFn: () =>
      api.get<MissingCostItemsPage>(`/invoices/missing-costs?${query}`),
    enabled,
  });
}

export function useSaveHistoricalCost() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, purchasePrice }: { id: number; purchasePrice: number }) =>
      api.patch<{ id: number; purchasePrice: number }>(
        `/invoices/items/${id}/purchase-price`,
        { purchasePrice },
      ),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices", "missing-costs"] });
      queryClient.invalidateQueries({ queryKey: ["invoices", "analytics"] });
      queryClient.invalidateQueries({ queryKey: ["invoice"] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
    },
  });
}

export function useAcceptCurrentHistoricalCosts() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ from, to }: { from?: string; to?: string }) => {
      const query = new URLSearchParams();
      if (from) query.set("from", from);
      if (to) query.set("to", to);
      const search = query.toString();
      return api.post<{ updated: number }>(
        `/invoices/missing-costs/accept-current-prices${search ? `?${search}` : ""}`,
      );
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["invoices", "missing-costs"] });
      queryClient.invalidateQueries({ queryKey: ["invoices", "analytics"] });
      queryClient.invalidateQueries({ queryKey: ["invoice"] });
      queryClient.invalidateQueries({ queryKey: ["invoices"] });
    },
  });
}
