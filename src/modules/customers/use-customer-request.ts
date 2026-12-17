import { useAuth } from "@clerk/react";
import { useEffect, useState } from "react";
import { ApiError, errorMessage } from "@/lib/api";

export function useCustomerRequest<T>(load: (token: string, signal: AbortSignal) => Promise<T>) {
  const { getToken } = useAuth();
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    async function request() {
      try {
        const token = await getToken();
        if (controller.signal.aborted) return;
        const response = await load(token ?? "", controller.signal);
        if (!controller.signal.aborted) setData(response);
      } catch (error) {
        if (!controller.signal.aborted) setError(error instanceof ApiError && error.status === 404
          ? "No se encontró el cliente solicitado." : errorMessage(error));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    void request();
    return () => controller.abort();
  }, [getToken, load, revision]);

  function reload() {
    setLoading(true);
    setError(null);
    setRevision((value) => value + 1);
  }

  return { data, loading, error, reload };
}
