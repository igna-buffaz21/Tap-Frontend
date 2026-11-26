import { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CheckIcon } from "lucide-react";
import type { TapPaymentOrder } from "@/modules/esp32/esp32.types";
import { tapPaymentAmount, tapPaymentState } from "../tap-payment";
import { usePaymentEvents } from "../use-payment-events";

export function TapPayment({ order, blocked }: { order?: TapPaymentOrder | null; blocked: boolean }) {
  const [now, setNow] = useState(() => Date.now());
  const [imageFailed, setImageFailed] = useState(false);
  const { update, connection } = usePaymentEvents(order?.id);
  const payment = order ? { ...order, ...update, checkout: update ? update.checkout : null } : order;
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const amount = tapPaymentAmount(payment);
  const state = tapPaymentState(payment, now);
  const canPay = !blocked && state === "pending" && amount !== null;
  const expires = payment?.expires_at ? new Date(payment.expires_at) : null;

  return <>
    <div className="flex flex-wrap items-center justify-between gap-3"><h2 id="payment-title" className="text-xl font-semibold">Resumen de pago</h2><span className="rounded-full border bg-muted px-3 py-1 text-xs font-medium">Mercado Pago</span></div>
    <div className="my-8 flex flex-wrap items-end justify-between gap-4 border-y py-6"><span className="text-sm text-muted-foreground">Total</span><span className="break-all text-3xl font-semibold tracking-tight tabular-nums">{amount ?? "Pendiente"}</span></div>
    {state === "paid" ? <p role="status" className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900 dark:border-emerald-900 dark:bg-emerald-950 dark:text-emerald-200"><CheckIcon className="size-5 shrink-0" aria-hidden="true" />¡Listo! Tu pago fue acreditado y tu compra se completó.</p>
    : blocked ? <p role="status" className="text-sm text-destructive">Hay etiquetas sin un producto asociado o el carrito está vacío. Revisá tus productos e iniciá una nueva lectura antes de pagar.</p>
    : state === "refunded" ? <p role="status" className="rounded-xl border bg-muted/20 p-4 text-sm">El pago fue reembolsado.</p>
    : state === "canceled" ? <p role="status" className="rounded-xl border bg-muted/20 p-4 text-sm">La orden de pago fue cancelada. Iniciá una nueva lectura para volver a intentar.</p>
    : state === "expired" ? <p role="status" className="rounded-xl border bg-muted/20 p-4 text-sm">El QR venció. Iniciá una nueva lectura para generar otra orden de pago.</p>
    : state === "failed" ? <p role="status" className="rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">El pago falló. Iniciá una nueva lectura para volver a intentar.</p>
    : state === "creating" ? <p role="status" className="rounded-xl border bg-muted/20 p-4 text-sm">Estamos preparando tu orden de pago. Esperá un momento.</p>
    : state === "processing" || state === "confirming" ? <p role="status" className="rounded-xl border bg-muted/20 p-4 text-sm">{state === "confirming" ? "El pago se acreditó. Estamos confirmando tu compra." : "Tu pago está siendo procesado. Esperá la confirmación."}</p>
    : !canPay ? <p role="status" className="rounded-xl border bg-muted/20 p-4 text-sm">No se pudo obtener una orden de pago disponible. Iniciá una nueva lectura para volver a intentar.</p>
    : <div className="flex flex-col items-center gap-4 rounded-2xl border bg-muted/20 p-5">
      {payment?.qr_data?.trim() ? <div className="w-full max-w-72 rounded-xl bg-white p-4"><QRCodeSVG value={payment.qr_data} size={288} level="M" marginSize={4} title="QR para pagar tu compra con Mercado Pago" className="h-auto w-full" /></div>
      : payment?.qr_image && !imageFailed ? <img src={payment.qr_image} alt="QR para pagar tu compra con Mercado Pago" className="h-auto w-full max-w-72 rounded-xl bg-white p-4" onError={() => setImageFailed(true)} />
      : <p role="alert" className="text-sm text-destructive">No se pudo mostrar el QR. Iniciá una nueva lectura.</p>}
      <p className="text-base font-medium">Escaneá el QR para pagar</p>
      <p className="max-w-72 text-center text-sm text-muted-foreground">Abrí Mercado Pago o una billetera compatible y completá el pago desde tu celular.</p>
      {expires && !Number.isNaN(expires.getTime()) && <p className="text-center text-xs text-muted-foreground">Válido hasta el {expires.toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}.</p>}
    </div>}
    {payment?.checkout?.error && state !== "paid" && <p role="alert" className="mt-4 rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">{payment.checkout.error}</p>}
    {order && state !== "paid" && <p role="status" className={`mt-4 text-center text-xs ${connection === "unauthorized" || connection === "unavailable" ? "text-destructive" : "text-muted-foreground"}`}>
      {connection === "connecting" ? "Conectando para confirmar tu pago..."
      : connection === "reconnecting" ? "Conexión interrumpida. Reconectando para confirmar tu pago..."
      : connection === "unauthorized" ? "No se pudo validar tu sesión para consultar el pago. Volvé a iniciar sesión."
      : connection === "unavailable" ? "No se pudo encontrar la orden para consultar el pago."
      : state === "pending" ? "Esperando el pago. La confirmación se mostrará automáticamente." : "Estado del pago actualizado."}
    </p>}
  </>;
}
