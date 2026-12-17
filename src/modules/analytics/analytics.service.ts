import { apiRequest } from "@/lib/api";
import { analyticsParams } from "./analytics-period";
import type { AnalyticsEndpoint, AnalyticsFilter, AnalyticsResponses } from "./analytics.types";

export const ANALYTICS_ENDPOINTS: AnalyticsEndpoint[] = ["overview", "revenue", "top-products", "sales-by-hour", "checkout-time"];

export const analyticsService = {
  get: <K extends AnalyticsEndpoint>(endpoint: K, token: string, filter: AnalyticsFilter, signal?: AbortSignal): Promise<AnalyticsResponses[K]> => {
    const query = analyticsParams(filter);
    if (endpoint === "top-products") query.set("limit", "10");
    return apiRequest<AnalyticsResponses[K]>(`/analytics/${endpoint}?${query}`, token, { signal });
  },
};
