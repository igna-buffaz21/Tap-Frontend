import { apiRequest } from "@/lib/api";
import type { CustomerDetail, CustomerListQuery, CustomerStats, CustomersResponse } from "./customers.types";

export const customersService = {
  stats: (token: string, signal?: AbortSignal) =>
    apiRequest<CustomerStats>("/customers/stats", token, { signal }),
  list: (token: string, { page = 1, limit = 20, search, status = "ACTIVE" }: CustomerListQuery = {}, signal?: AbortSignal) => {
    const query = new URLSearchParams({ page: String(page), limit: String(limit), status });
    if (search?.trim()) query.set("search", search.trim());
    return apiRequest<CustomersResponse>(`/customers?${query}`, token, { signal });
  },
  detail: (token: string, id: string, signal?: AbortSignal) =>
    apiRequest<CustomerDetail>(`/customers/${encodeURIComponent(id)}`, token, { signal }),
};
