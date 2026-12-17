import { useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { ArrowRightIcon, CheckIcon, RadioIcon, ShoppingBagIcon, ShoppingCartIcon, ShieldCheckIcon } from "lucide-react";
import { Link, useSearchParams } from "react-router-dom";

import { ErrorNotice } from "@/components/catalog/catalog-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { APP_ROUTES } from "@/config/app.routes";
import { EpcScanner } from "@/modules/products/components/epc-scanner";
import { TapPurchaseDialog } from "../components/tap-purchase-dialog";
import { canReturnAfterCartRemoval, tapPurchaseOutcome } from "../tap-checkout";
import { tapPaymentState } from "../tap-payment";
import { usePaymentEvents } from "../use-payment-events";
import { TapPayment } from "../components/tap-payment";
import { TapCheckoutStatus } from "../components/tap-checkout-status";
import { groupCartProducts } from "../tap-cart";
import { checkoutForOrder, doorMessage } from "../tap-checkout";
import { TapTestForm } from "../components/tap-test-form";
import { testSaleCartRows } from "../tap-test";
import { useTapTestFlow } from "./use-tap-test-flow";

import { useTapFlow } from "./use-tap-flow";
import "./tap.css";

const money = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const holdTestOutcome = () => {};

export default function TapPage() {
  const { getToken, isLoaded, isSignedIn } = useAuth();
  const [params] = useSearchParams();
  const testMode = params.get("mode") === "test";
  const rfid = useTapFlow(Boolean(isLoaded && isSignedIn && !testMode), getToken);
  const test = useTapTestFlow(getToken);
  const { sensor, connection, countdown, retry } = rfid;
  const stage = testMode ? null : rfid.stage;
  const reading = !testMode && rfid.reading;
  const error = testMode ? null : rfid.error;
  const checkout = testMode ? null : rfid.checkout;
  const reset = testMode ? test.reset : rfid.reset;
  const holdOutcome = testMode ? holdTestOutcome : rfid.holdOutcome;
  const result = testMode ? test.result && {
    payment_order: test.result.payment_order,
    total: test.result.items.reduce((sum, item) => sum + item.quantity, 0),
    products: [],
    door: "unknown" as const,
  } : rfid.result;
  const { update, connection: paymentConnection } = usePaymentEvents(result?.payment_order?.id);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, []);
  const order = result?.payment_order;
  const payment = order ? { ...order, ...update, checkout: update ? update.checkout : order.checkout } : order;
  const currentCheckout = checkoutForOrder(checkout, result?.payment_order?.id);
  const paymentState = tapPaymentState(payment, now);
  const outcome = tapPurchaseOutcome(paymentState, currentCheckout);
  const door = currentCheckout?.door ?? result?.door ?? "unknown";
  const sensorConnected = !testMode && connection === "Sensor conectado";
  const cartRemoved = canReturnAfterCartRemoval(sensor, sensorConnected, door);
  const detected = sensor?.detected === true;
  const active = !testMode && (reading || (sensor?.busy && !result));
  const stageCopy = {
    opening: ["Carrito detectado", "Estamos preparando la cámara. Retirá las manos de la puerta."],
    waitingForObject: ["Ingresá el carrito hasta el fondo de la cámara", "El sensor iniciará la lectura automáticamente."],
    holding: ["Carrito detectado", "Retirá las manos. La puerta se cerrará automáticamente."],
    closing: ["Cerrando la puerta", "Mantené las manos fuera de la cámara."],
    reading: ["Leyendo productos", "Estamos identificando los productos de tu carrito. Esperá un momento."],
    awaitingPayment: ["Esperando el pago", "Revisá tu carrito y escaneá el QR para pagar."],
    reopening: ["Abriendo la puerta", "Esperá la confirmación de apertura antes de retirar el carrito."],
    completed: ["Secuencia del dispositivo finalizada", "Estamos esperando el resultado de la compra y el estado de la puerta."],
    failed: ["No pudimos completar la lectura", "Usá Reintentar para continuar con la misma compra."],
  };
  const copy = testMode ? ["Compra de prueba", "Iniciá sesión para generar el carrito y el QR sin hardware."] : stage && (active || stage === "failed") ? stageCopy[stage] : detected
    ? ["Carrito detectado", "Retirá las manos de la cámara. Estamos confirmando la detección."]
    : ["Ingresá el carrito hasta el fondo de la cámara", "La lectura comienza automáticamente cuando detectamos tu carrito."];
  const cartRows = testMode && test.result ? testSaleCartRows(test.result) : groupCartProducts(result?.products ?? []);
  const hasUnidentifiedProducts = result?.products.some(({ product }) => product === null) ?? false;
  return (
    <main className="tap-screen bg-muted/30">
      <div className="tap-shell">
        <header className="tap-header flex items-center justify-between gap-4 border-b bg-background">
          <div className="flex items-center gap-3">
            <div className="flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground"><ShoppingBagIcon className="size-5" aria-hidden="true" /></div>
            <div><h1 className="text-2xl font-semibold tracking-tight">Tap</h1><p className="text-sm text-muted-foreground">Tu compra, en un solo paso.</p></div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {!active && !result && !test.loading && <Button asChild variant="outline" size="sm"><Link to={testMode ? "/tap" : "/tap?mode=test"}>{testMode ? "Volver a RFID" : "Compra de prueba"}</Link></Button>}
            {testMode && result && ["failed", "refunded", "unavailable"].includes(paymentState) && <Button variant="outline" size="sm" onClick={test.reset}>Preparar otra compra</Button>}
            <span className="rounded-full border bg-background px-3 py-1.5 text-xs text-muted-foreground">{testMode ? "Prueba sin hardware" : "Caja 01"}</span>
          </div>
        </header>

        {outcome && <TapPurchaseDialog key={order?.id ?? "no-payment-order"} outcome={outcome} onComplete={reset} onShow={holdOutcome} door={door} cartRemoved={cartRemoved} sensorConnected={sensorConnected} requiresCartRemoval={!testMode} saleId={testMode ? test.result?.sale_id : payment?.checkout?.sale_id} getToken={getToken} />}
        {!outcome && error && <ErrorNotice message={error} onRetry={stage === "failed" && !reading ? retry : undefined} />}
        {!outcome && <TapCheckoutStatus checkout={currentCheckout} stage={stage} />}

        {testMode && !result && isLoaded && isSignedIn ? <TapTestForm loading={test.loading} locked={test.locked} error={test.error} onSubmit={test.submit} onReset={test.reset} /> : active || !result ? (
          <section className="tap-stage flex flex-1 flex-col items-center justify-center bg-background px-6 py-10 text-center" aria-busy={Boolean(active)}>
            <span className="flex items-center gap-2 text-xs font-medium tracking-widest text-muted-foreground">
              <span className={`size-2 rounded-full ${connection === "Sensor conectado" ? "bg-emerald-500 motion-safe:animate-pulse" : "bg-amber-500"}`} />
              {testMode ? "Prueba sin hardware" : isSignedIn ? connection : "Iniciá sesión para conectar el sensor"}
            </span>
            {stage === "reading" ? <EpcScanner reading /> : (
              <div className="tap-chamber my-8" data-detected={detected || Boolean(active)} data-closed={stage === "closing"} aria-hidden="true">
                <div className="tap-chamber-floor" />
                <ShoppingCartIcon className="tap-cart" strokeWidth={1.4} />
                <div className="tap-chamber-door" />
                {(detected || active) && <span className="tap-detection"><CheckIcon className="size-5" /></span>}
              </div>
            )}
            <div className="max-w-lg space-y-3" role="status" aria-live="polite">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">{copy[0]}</h2>
              <p className="text-base leading-relaxed text-muted-foreground">{copy[1]}</p>
              {stage === "holding" && <div className="pt-3"><span key={countdown} className="tap-countdown inline-flex size-20 items-center justify-center rounded-full bg-amber-100 text-4xl font-semibold text-amber-900">{countdown > 0 ? countdown : <ShieldCheckIcon className="size-8" />}</span><p className="mt-3 text-sm font-medium">{countdown > 0 ? `La puerta se cerrará en ${countdown} ${countdown === 1 ? "segundo" : "segundos"}` : "Esperando el cierre de la puerta"}</p></div>}
            </div>
            <div className="mt-8">
              {!isLoaded ? <p className="text-sm text-muted-foreground">Cargando sesión...</p> : !isSignedIn ? (
                <Button asChild><Link to={APP_ROUTES.auth.login}>Iniciar sesión para comenzar<ArrowRightIcon aria-hidden="true" /></Link></Button>
              ) : <div className="flex flex-wrap justify-center gap-3 text-xs text-muted-foreground">{["1 · Ingresá el carrito", "2 · Lectura automática", "3 · Revisá y pagá"].map((step, index) => <span key={step} className={`rounded-full border px-3 py-2 ${index === (active ? 1 : 0) ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : ""}`}>{step}</span>)}</div>}
            </div>
          </section>
        ) : (
          <div className="tap-checkout">
            <section className="tap-cart-panel bg-background" aria-labelledby="cart-title">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b p-6">
                <div className="flex items-center gap-3"><ShoppingCartIcon className="size-6 text-muted-foreground" aria-hidden="true" /><h2 id="cart-title" className="text-2xl font-semibold tracking-tight">Tu carrito</h2></div>
                <span className="rounded-full bg-muted px-3 py-1 text-sm">{result.total} {result.total === 1 ? "producto" : "productos"}</span>
              </div>
              {cartRows.length > 0 ? (
                <div className="tap-products px-6">
                  <table className="w-full table-fixed text-left">
                    <thead className="sticky top-0 bg-background text-xs text-muted-foreground">
                      <tr className="border-b">
                        <th scope="col" className="py-4 pr-3 font-medium">Producto</th>
                        <th scope="col" className="w-20 py-4 text-center font-medium">Cantidad</th>
                        <th scope="col" className="w-28 py-4 pl-3 text-right font-medium sm:w-36">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {cartRows.map(({ key, product, quantity, subtotal }) => (
                        <tr key={key}>
                          <td className="break-words py-6 pr-3 text-lg font-medium">{product?.name ?? "Producto no identificado"}</td>
                          <td className="py-6 text-center text-lg font-medium tabular-nums">{quantity}</td>
                          <td className="break-words py-6 pl-3 text-right text-lg font-semibold tabular-nums">{subtotal !== null ? money.format(subtotal) : "Precio no disponible"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex-1 content-center space-y-2 px-6 py-14 text-center"><ShoppingBagIcon className="mx-auto mb-4 size-8 text-muted-foreground" aria-hidden="true" /><p className="font-medium">No se detectaron productos</p><p className="text-sm text-muted-foreground">Revisá la ubicación de tus productos e iniciá otra lectura.</p></div>
              )}
              {testMode ? <div className="mt-auto border-t bg-muted/20 px-6 py-5 text-sm text-muted-foreground">Compra de prueba sin cámara ni lector RFID. Los precios y las cantidades corresponden a la venta generada.</div> : <div className="mt-auto flex shrink-0 flex-wrap items-center justify-between gap-3 border-t bg-muted/20 px-6 py-5">
                <Badge role="status" variant={door === "closed" ? "destructive" : "secondary"} className="h-auto px-3 py-1.5">{stage === "reopening" && !currentCheckout ? "Abriendo la puerta" : doorMessage(door)}</Badge>
                <span className="flex items-center gap-2 text-xs text-muted-foreground"><RadioIcon className="size-4" aria-hidden="true" />{door === "open" && stage !== "reopening" ? "Podés retirar el carrito" : "Esperá la confirmación de apertura para retirar el carrito"}</span>
              </div>}
            </section>

            <section className="tap-payment-panel bg-background" aria-labelledby="payment-title">
              <TapPayment key={result.payment_order?.id ?? "no-payment-order"} order={result.payment_order} blocked={hasUnidentifiedProducts || cartRows.length === 0} update={update} connection={paymentConnection} now={now} />
            </section>
          </div>
        )}
      </div>
    </main>
  );
}
