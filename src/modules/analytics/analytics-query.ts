import { errorMessage } from "@/lib/api";

export interface AnalyticsSnapshot<T> {
  status: "loading" | "success" | "error";
  data: T | null;
  error: string | null;
}

// Scoped to a mounted dashboard/session. No polling or persistent analytics data.
// Sharing a resource also deduplicates React StrictMode subscriptions.
export function createAnalyticsQuery<T>(load: (signal: AbortSignal) => Promise<T>) {
  let snapshot: AnalyticsSnapshot<T> = { status: "loading", data: null, error: null };
  let controller: AbortController | null = null;
  let started = false;
  const listeners = new Set<() => void>();
  function publish(next: AnalyticsSnapshot<T>) {
    snapshot = next;
    listeners.forEach((listener) => listener());
  }
  function retry() {
    if (controller) return;
    started = true;
    const request = new AbortController();
    controller = request;
    publish({ status: "loading", data: snapshot.data, error: null });
    void Promise.resolve().then(() => {
      request.signal.throwIfAborted();
      return load(request.signal);
    }).then((data) => {
      if (!request.signal.aborted) publish({ status: "success", data, error: null });
    }).catch((error: unknown) => {
      if (!request.signal.aborted) publish({ status: "error", data: snapshot.data, error: errorMessage(error) });
    }).finally(() => { if (controller === request) controller = null; });
  }
  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      if (!started) retry();
      return () => {
        listeners.delete(listener);
        // Allow the immediate StrictMode resubscription to reuse the request.
        queueMicrotask(() => {
          if (listeners.size) return;
          controller?.abort();
          controller = null;
          started = false;
        });
      };
    },
    retry,
  };
}

export function createAnalyticsCache() {
  const resources = new Map<string, ReturnType<typeof createAnalyticsQuery<unknown>>>();
  return {
    get<T>(key: string, load: (signal: AbortSignal) => Promise<T>) {
      if (!resources.has(key)) resources.set(key, createAnalyticsQuery(load));
      return resources.get(key)! as ReturnType<typeof createAnalyticsQuery<T>>;
    },
  };
}
export type AnalyticsCache = ReturnType<typeof createAnalyticsCache>;
