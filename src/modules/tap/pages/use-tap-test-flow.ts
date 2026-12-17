import { useCallback, useEffect, useRef, useState } from "react";
import { errorMessage } from "@/lib/api";
import { authService } from "@/modules/auth/auth.service";
import { salesService } from "@/modules/sales/sales.service";
import type { TestSaleInput, TestSaleResponse } from "@/modules/sales/sales.types";

export function useTapTestFlow(getToken: () => Promise<string | null>) {
  const [result, setResult] = useState<TestSaleResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const purchase = useRef<{ key: string; items: TestSaleInput["items"]; branchId?: number } | null>(null);
  const pending = useRef<AbortController | null>(null);

  useEffect(() => () => { pending.current?.abort(); }, []);

  const reset = useCallback(() => {
    pending.current?.abort();
    pending.current = null;
    purchase.current = null;
    setResult(null);
    setError(null);
    setLoading(false);
    setLocked(false);
  }, []);

  async function submit(items: TestSaleInput["items"]) {
    if (pending.current || result) return;
    if (!items.length || items.some((item) => !Number.isSafeInteger(item.product_id) || item.product_id <= 0 || !Number.isSafeInteger(item.quantity) || item.quantity <= 0)) {
      setError("Ingresá IDs de productos y cantidades enteras mayores a cero.");
      return;
    }
    const controller = new AbortController();
    pending.current = controller;
    purchase.current ??= { key: crypto.randomUUID(), items: items.map((item) => ({ ...item })) };
    const current = purchase.current;
    setLoading(true);
    setLocked(true);
    setError(null);
    try {
      const token = await getToken();
      if (controller.signal.aborted) return;
      if (current.branchId === undefined) {
        const user = await authService.getAuth(token ?? "", controller.signal);
        if (controller.signal.aborted) return;
        if (user.status !== "active") throw new Error("Tu cuenta no está activa.");
        if (!user.branch_id || !Number.isSafeInteger(user.branch_id) || user.branch_id <= 0) throw new Error("Tu cuenta no tiene una sucursal asignada.");
        current.branchId = user.branch_id;
      }
      const response = await salesService.createTest(token ?? "", { branch_id: current.branchId, items: current.items }, current.key, controller.signal);
      if (!controller.signal.aborted) setResult(response);
    } catch (error) {
      if (!controller.signal.aborted) setError(error instanceof Error && !(error instanceof TypeError) ? error.message : errorMessage(error));
    } finally {
      if (!controller.signal.aborted) {
        pending.current = null;
        setLoading(false);
      }
    }
  }

  return { result, loading, locked, error, submit, reset };
}
