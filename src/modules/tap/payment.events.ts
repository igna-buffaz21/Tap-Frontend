import { ApiError } from "@/lib/api";
import type { TapPaymentUpdate } from "@/modules/esp32/esp32.types";

export type PaymentConnection = "connecting" | "connected" | "reconnecting" | "unauthorized" | "unavailable";

export async function readPaymentEvents(id: string, token: string, signal: AbortSignal, onPayment: (data: TapPaymentUpdate) => void, onOpen?: () => void) {
  if (!token.trim()) throw new ApiError("Tu sesión venció. Volvé a iniciar sesión.", 401);
  signal.throwIfAborted();
  const baseUrl = (import.meta.env?.VITE_API_URL ?? "").replace(/\/+$/, "");
  const response = await fetch(`${baseUrl}/mercadopago/orders/${encodeURIComponent(id)}/events`, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}`, Accept: "text/event-stream" },
    cache: "no-store",
    signal,
  });
  if (!response.ok) throw new ApiError("No se pudo consultar el estado del pago.", response.status);
  if (!response.body || !response.headers.get("content-type")?.includes("text/event-stream")) {
    await response.body?.cancel();
    throw new Error("El stream del pago no está disponible.");
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let event = "message";
  let data: string[] = [];
  const cancel = () => { void reader.cancel().catch(() => {}); };
  signal.addEventListener("abort", cancel, { once: true });
  function line(value: string) {
    if (!value) {
      if (event === "paymentError") throw new Error("No se pudo leer el pago. Reconectando.");
      if (event === "payment" && data.length) {
        const payment: TapPaymentUpdate = JSON.parse(data.join("\n"));
        if (payment.id !== id) throw new Error("La orden recibida no coincide con la compra.");
        onPayment(payment);
      }
      event = "message";
      data = [];
    } else if (value.startsWith("event:")) event = value.slice(6).trim();
    else if (value.startsWith("data:")) data.push(value.slice(5).replace(/^ /, ""));
  }
  try {
    signal.throwIfAborted();
    onOpen?.();
    if (signal.aborted) cancel();
    while (!signal.aborted) {
      const { done, value } = await reader.read();
      if (done || signal.aborted) break;
      buffer += decoder.decode(value, { stream: true });
      let end: number;
      while (!signal.aborted && (end = buffer.search(/[\r\n]/)) !== -1) {
        if (buffer[end] === "\r" && end === buffer.length - 1) break;
        const length = buffer[end] === "\r" && buffer[end + 1] === "\n" ? 2 : 1;
        line(buffer.slice(0, end));
        buffer = buffer.slice(end + length);
      }
    }
  } finally {
    signal.removeEventListener("abort", cancel);
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}

function reconnectDelay(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const done = () => { clearTimeout(timer); signal.removeEventListener("abort", done); resolve(); };
    const timer = setTimeout(done, ms);
    signal.addEventListener("abort", done, { once: true });
    if (signal.aborted) done();
  });
}

export async function watchPaymentEvents(id: string, getToken: () => Promise<string | null>, signal: AbortSignal, onPayment: (data: TapPaymentUpdate) => void, onConnection: (state: PaymentConnection) => void) {
  let failures = 0;
  while (!signal.aborted) {
    const stream = new AbortController();
    const abort = () => stream.abort();
    signal.addEventListener("abort", abort, { once: true });
    let completed = false;
    try {
      const token = await getToken();
      if (signal.aborted) return;
      await readPaymentEvents(id, token ?? "", stream.signal, (payment) => {
        if (signal.aborted) return;
        onPayment(payment);
        if (payment.checkout?.success === true) {
          completed = true;
          stream.abort();
        }
      }, () => onConnection("connected"));
    } catch (error) {
      if (signal.aborted || completed) return;
      if (error instanceof ApiError && [401, 403, 404].includes(error.status)) {
        onConnection(error.status === 404 ? "unavailable" : "unauthorized");
        return;
      }
    } finally {
      signal.removeEventListener("abort", abort);
      stream.abort();
    }
    if (signal.aborted || completed) return;
    onConnection("reconnecting");
    await reconnectDelay(Math.min(1000 * 2 ** Math.min(failures++, 4), 15000), signal);
  }
}
