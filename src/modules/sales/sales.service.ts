import { apiRequest } from "@/lib/api";
import type { SaleDetail, SaleLoyaltyRequest, SaleLoyaltyStatus, SaleLoyaltySync, SalesFilters, SalesResponse, TestSaleInput, TestSaleResponse } from "./sales.types";

export const salesService = {
  createTest: (token: string, body: TestSaleInput, key: string, signal?: AbortSignal) =>
    apiRequest<TestSaleResponse>("/sales/test", token, { method: "POST", body, idempotencyKey: key, signal }),
  list: (token: string, page = 1, limit = 10, signal?: AbortSignal, filters: SalesFilters = {}) => {
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== "") params.set(key, String(value));
    }
    return apiRequest<SalesResponse>(`/sales?${params}`, token, { signal });
  },
  detail: (token: string, id: string, signal?: AbortSignal) =>
    apiRequest<SaleDetail>(`/sales/${encodeURIComponent(id)}`, token, { signal }),
  createLoyalty: (token: string, id: string, signal?: AbortSignal) =>
    apiRequest<SaleLoyaltyRequest>(`/sales/${encodeURIComponent(id)}/loyalty`, token, { method: "POST", signal }),
  loyaltyStatus: (token: string, id: string, signal?: AbortSignal) =>
    apiRequest<SaleLoyaltyStatus>(`/sales/${encodeURIComponent(id)}/loyalty`, token, { signal }),
  syncLoyalty: (token: string, id: string, signal?: AbortSignal) =>
    apiRequest<SaleLoyaltySync>(`/sales/${encodeURIComponent(id)}/loyalty/sync`, token, { method: "POST", signal }),
};
