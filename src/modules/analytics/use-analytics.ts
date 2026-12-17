import { useAuth } from "@clerk/react";
import { useMemo, useSyncExternalStore } from "react";
import { analyticsParams } from "./analytics-period";
import type { AnalyticsCache } from "./analytics-query";
import { analyticsService } from "./analytics.service";
import type { AnalyticsEndpoint, AnalyticsFilter } from "./analytics.types";

export function useAnalyticsQuery<K extends AnalyticsEndpoint>(endpoint: K, filter: AnalyticsFilter, cache: AnalyticsCache, scope: string) {
  const { getToken } = useAuth();
  const key = JSON.stringify([scope, endpoint, analyticsParams(filter).toString()]);
  const resource = useMemo(() => cache.get(key, async (signal) => {
    const token = await getToken();
    signal.throwIfAborted();
    return analyticsService.get(endpoint, token ?? "", filter, signal);
  }), [cache, key, getToken, endpoint, filter]);
  const snapshot = useSyncExternalStore(resource.subscribe, resource.getSnapshot, resource.getSnapshot);
  return { ...snapshot, retry: resource.retry };
}

export function useAnalytics(filter: AnalyticsFilter, cache: AnalyticsCache, scope: string) {
  const overview = useAnalyticsQuery("overview", filter, cache, scope);
  const revenue = useAnalyticsQuery("revenue", filter, cache, scope);
  const topProducts = useAnalyticsQuery("top-products", filter, cache, scope);
  const salesByHour = useAnalyticsQuery("sales-by-hour", filter, cache, scope);
  const checkoutTime = useAnalyticsQuery("checkout-time", filter, cache, scope);
  const queries = [overview, revenue, topProducts, salesByHour, checkoutTime];
  return {
    overview, revenue, topProducts, salesByHour, checkoutTime,
    refreshing: queries.some((query) => query.status === "loading"),
    refresh: () => queries.forEach((query) => query.retry()),
  };
}
export type AnalyticsQueries = ReturnType<typeof useAnalytics>;
