import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, errorMessage } from "@/lib/api";
import { authService, AuthServiceError } from "@/modules/auth/auth.service";
import { readSensorEvents } from "@/modules/esp32/esp32.events";
import { esp32Service } from "@/modules/esp32/esp32.service";
import type { CheckoutEvent, FlowStage, RunFlowResponse, SensorState } from "@/modules/esp32/esp32.types";

export function useTapFlow(enabled: boolean, getToken: () => Promise<string | null>) {
  const [sensor, setSensor] = useState<SensorState | null>(null);
  const [stage, setStage] = useState<FlowStage | null>(null);
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<RunFlowResponse | null>(null);
  const [checkout, setCheckout] = useState<CheckoutEvent | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [connection, setConnection] = useState("Conectando con el sensor");
  const [countdown, setCountdown] = useState(3);
  const purchase = useRef<{ key: string; branchId: number | null; completed: boolean; orderId?: string } | null>(null);
  const retryRef = useRef<(() => void) | null>(null);

  const outcomeLock = useRef(false);
  const holdOutcome = useCallback(() => { outcomeLock.current = true; }, []);
  const resetRef = useRef<(() => void) | null>(null);
  const reset = useCallback(() => resetRef.current?.(), []);

  useEffect(() => {
    if (stage !== "holding") return;
    const until = Date.now() + 3000;
    const timer = setInterval(() => setCountdown(Math.max(0, Math.ceil((until - Date.now()) / 1000))), 100);
    return () => clearInterval(timer);
  }, [stage]);

  useEffect(() => {
    if (!enabled) {
      purchase.current = null;
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    let generation = 0;
    let running = false;
    let consumed = false;
    let latest: SensorState | null = null;

    async function run(retry = false) {
      if (signal.aborted || running || outcomeLock.current) return;
      if (retry ? purchase.current?.completed === true : consumed || latest?.detected !== true || !latest.ready || latest.busy) return;
      const runGeneration = generation;
      consumed = true;
      running = true;
      setReading(true);
      if (!purchase.current || purchase.current.completed) setCheckout(null);
      setResult(null);
      setError(null);
      setStage(null);
      let succeeded = false;
      try {
        const token = await getToken();
        if (signal.aborted || runGeneration !== generation) return;
        if (!token) throw new ApiError("Tu sesión venció. Volvé a iniciar sesión.", 401);
        if (!purchase.current || purchase.current.completed) {
          purchase.current = { key: crypto.randomUUID(), branchId: null, completed: false };
        }
        const currentPurchase = purchase.current;
        if (currentPurchase.branchId === null) {
          const user = await authService.getAuth(token, signal);
          if (signal.aborted || runGeneration !== generation) return;
          if (user.status !== "active") throw new ApiError("Tu cuenta no está activa.", 403);
          const branchId = user.branch_id;
          if (branchId === null || !Number.isSafeInteger(branchId) || branchId <= 0) {
            throw new ApiError("Tu cuenta no tiene una sucursal asignada. Solicitá su configuración antes de comprar.", 400);
          }
          currentPurchase.branchId = branchId;
        }
        const response = await esp32Service.runFlow(token, { key: currentPurchase.key, branchId: currentPurchase.branchId }, signal);
        succeeded = true;
        if (!signal.aborted && runGeneration === generation) {
          currentPurchase.completed = true;
          currentPurchase.orderId = response.payment_order?.id;
          setResult(response);
        }
      } catch (error) {
        if (!signal.aborted && runGeneration === generation) {
          setError(error instanceof AuthServiceError
            ? error.status === 401 ? "No se pudo validar tu sesión. Volvé a iniciar sesión." : error.message
            : errorMessage(error));
          setStage("failed");
        }
      } finally {
        running = false;
        if (!signal.aborted && runGeneration === generation) {
          setReading(false);
          if (succeeded) void run();
        }
      }
    }
    retryRef.current = () => { void run(true); };
    resetRef.current = () => {
      generation += 1;
      setReading(false);
      outcomeLock.current = false;
      purchase.current = null;
      setResult(null);
      setCheckout(null);
      setStage(null);
      setError(null);
      setCountdown(3);
      // A new purchase requires a new positive sensor detection.
    };

    async function connect() {
      let failures = 0;
      while (!signal.aborted) {
        setSensor(null);
        try {
          const token = await getToken();
          if (signal.aborted) return;
          await readSensorEvents(token ?? "", signal, (event) => {
            if (signal.aborted) return;
            if (event.type === "sensor") {
              latest = event.data;
              setSensor(latest);
              if (latest.detected === false) consumed = false;
              void run();
            } else if (event.type === "flow") {
              if (event.data.stage === "holding") setCountdown(3);
              setStage(event.data.stage);
            } else if (event.type === "checkout") {
              if (!purchase.current) return;
              const orderId = purchase.current.orderId;
              if (orderId && event.data.order_id !== orderId) return;
              if (!orderId && event.data.order_id) purchase.current.orderId = event.data.order_id;
              setCheckout(event.data);
            } else {
              throw new ApiError(event.data.message, 503);
            }
          }, () => {
            failures = 0;
            setConnection("Sensor conectado");
          });
        } catch (error) {
          if (signal.aborted) return;
          setSensor(null);
          if (error instanceof ApiError) {
            setError(errorMessage(error));
            if (error.status === 401 || error.status === 403) {
              setConnection("Revisá tu sesión y permisos");
              return;
            }
          }
        }
        if (signal.aborted) return;
        latest = null;
        setSensor(null);
        setConnection("Conexión interrumpida · Reconectando");
        const delay = Math.min(1000 * 2 ** failures++, 15000);
        await new Promise<void>((resolve) => {
          const done = () => { clearTimeout(timer); signal.removeEventListener("abort", done); resolve(); };
          const timer = setTimeout(done, delay);
          signal.addEventListener("abort", done, { once: true });
        });
      }
    }
    void connect();
    return () => { retryRef.current = null; resetRef.current = null; controller.abort(); };
  }, [enabled, getToken]);

  return { sensor, stage, reading, result, checkout, error, connection, countdown, reset, holdOutcome, retry: () => retryRef.current?.() };
}
