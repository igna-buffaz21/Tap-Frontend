import { apiRequest } from "@/lib/api";
import type { SaleDetail, SalesResponse } from "./sales.types";

export const salesService = {
  list: (token: string, page = 1, limit = 10, signal?: AbortSignal) =>
    apiRequest<SalesResponse>(`/sales?page=${page}&limit=${limit}`, token, { signal }),
  detail: (token: string, id: string, signal?: AbortSignal) =>
    apiRequest<SaleDetail>(`/sales/${encodeURIComponent(id)}`, token, { signal }),
};
