import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import type { TapPaymentOrder, TapPaymentUpdate } from "@/modules/esp32/esp32.types";
import { tapPaymentAmount, tapPaymentState } from "../tap-payment";
import type { PaymentConnection } from "../payment.events";

export function TapPayment({ order, update, connection, now, blocked }: {
  order?: TapPaymentOrder | null;
  update: TapPaymentUpdate | null;
  connection: PaymentConnection;
  now: number;
  blocked: boolean;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const payment = order ? { ...order, ...update, checkout: update ? update.checkout : order.checkout } : order;
  const amount = tapPaymentAmount(payment);
  const state = tapPaymentState(payment, now);
  const canPay = !blocked && state === "pending" && amount !== null;
  const expires = payment?.expires_at ? new Date(payment.expires_at) : null;

  return <>
    <h2 id="payment-title" className="text-2xl font-semibold tracking-tight">Resumen de pago</h2>
    <div className="mt-6 mb-6 flex shrink-0 flex-wrap items-end justify-between gap-4 border-y py-6"><span className="text-sm text-muted-foreground">Total</span><span className="break-all text-4xl font-semibold tracking-tight tabular-nums sm:text-5xl">{amount ?? "Pendiente"}</span></div>
    {state === "paid" ? null
    : blocked ? <p role="status" className="text-sm text-destructive">Hay etiquetas sin un producto asociado o el carrito está vacío. Revisá tus productos e iniciá una nueva lectura antes de pagar.</p>
    : state === "refunded" ? <p role="status" className="rounded-xl border bg-muted/20 p-4 text-sm">El pago fue reembolsado.</p>
    : state === "canceled" ? <p role="status" className="rounded-xl border bg-muted/20 p-4 text-sm">La orden de pago fue cancelada. Iniciá una nueva lectura para volver a intentar.</p>
    : state === "expired" ? <p role="status" className="rounded-xl border bg-muted/20 p-4 text-sm">El QR venció. Iniciá una nueva lectura para generar otra orden de pago.</p>
    : state === "failed" ? <p role="status" className="rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">El pago falló. Iniciá una nueva lectura para volver a intentar.</p>
    : state === "creating" ? <p role="status" className="rounded-xl border bg-muted/20 p-4 text-sm">Estamos preparando tu orden de pago. Esperá un momento.</p>
    : state === "processing" || state === "confirming" ? <p role="status" className="rounded-xl border bg-muted/20 p-4 text-sm">{state === "confirming" ? "El pago se acreditó. Estamos confirmando tu compra." : "Tu pago está siendo procesado. Esperá la confirmación."}</p>
    : !canPay ? <p role="status" className="rounded-xl border bg-muted/20 p-4 text-sm">No se pudo obtener una orden de pago disponible. Iniciá una nueva lectura para volver a intentar.</p>
    : <div className="tap-qr flex flex-1 flex-col items-center justify-center gap-4 p-4">
      {payment?.qr_data?.trim() ? <div className="tap-qr-code rounded-2xl border bg-white p-3"><QRCodeSVG value={payment.qr_data} size={288} level="M" marginSize={4} title="QR para pagar tu compra con Mercado Pago" className="h-auto w-full" /></div>
      : payment?.qr_image && !imageFailed ? <img src={payment.qr_image} alt="QR para pagar tu compra con Mercado Pago" className="h-auto tap-qr-code rounded-2xl border bg-white p-3" onError={() => setImageFailed(true)} />
      : <p role="alert" className="text-sm text-destructive">No se pudo mostrar el QR. Iniciá una nueva lectura.</p>}
      <p className="text-base font-medium">Escaneá el QR para pagar</p>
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
