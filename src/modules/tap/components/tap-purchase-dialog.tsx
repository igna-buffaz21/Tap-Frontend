import { useEffect, useState } from "react";
import { CheckIcon, ShoppingCartIcon, TriangleAlertIcon, XIcon } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import type { DoorState } from "@/modules/esp32/esp32.types";
import { CART_REMOVAL_DELAY_MS } from "../tap-checkout";
import { TapLoyalty } from "./tap-loyalty";

export function TapPurchaseDialog({ outcome, onComplete, onShow, door, cartRemoved, sensorConnected, saleId, getToken, requiresCartRemoval = true }: {
  outcome: "success" | "canceled";
  onComplete: () => void;
  onShow: () => void;
  door: DoorState;
  cartRemoved: boolean;
  sensorConnected: boolean;
  saleId?: number;
  getToken: () => Promise<string | null>;
  requiresCartRemoval?: boolean;
}) {
  const [loyaltyFinished, setLoyaltyFinished] = useState(false);
  const loyaltyActive = outcome === "success" && !loyaltyFinished;
  const canComplete = !requiresCartRemoval || cartRemoved;
  useEffect(() => {
    onShow();
  }, [onShow]);

  useEffect(() => {
    if (!canComplete || loyaltyActive) return;
    const timer = window.setTimeout(onComplete, CART_REMOVAL_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [canComplete, onComplete, loyaltyActive]);

  const success = outcome === "success";
  const Icon = success ? CheckIcon : XIcon;
  return <Dialog open>
    <DialogContent className="tap-success-dialog max-h-[calc(100svh-2rem)] overflow-y-auto text-center sm:max-w-md" showCloseButton={false} onEscapeKeyDown={(event) => event.preventDefault()} onInteractOutside={(event) => event.preventDefault()}>
      <div className={`mx-auto flex size-24 items-center justify-center rounded-full ${success ? "bg-emerald-100 text-emerald-600" : "bg-red-100 text-red-600"}`}><Icon className="size-12" strokeWidth={3} aria-hidden="true" /></div>
      <DialogTitle className="text-3xl font-semibold tracking-tight">{success ? "¡Compra completada!" : "Compra cancelada"}</DialogTitle>
      <DialogDescription className="text-base leading-relaxed">{success ? "¡Listo! Tu pago fue acreditado y tu compra se completó." : "Se canceló la compra porque venció el tiempo para realizar el pago."}</DialogDescription>
      {loyaltyActive && <TapLoyalty saleId={saleId} getToken={getToken} onFinish={() => {
        if (canComplete) onComplete();
        else setLoyaltyFinished(true);
      }} />}
      {!requiresCartRemoval && loyaltyActive ? null : cartRemoved && loyaltyActive ? <p role="status" className="text-sm text-muted-foreground">Carrito retirado. Podés finalizar cuando quieras.</p> : canComplete ? <>
        <p role="status" className="text-sm text-muted-foreground">{requiresCartRemoval ? "Carrito retirado. " : ""}Volvemos al inicio en 4 segundos.</p>
        <div className={`h-1 overflow-hidden rounded-full ${success ? "bg-emerald-100" : "bg-red-100"}`} aria-hidden="true"><div style={{ animationDuration: `${CART_REMOVAL_DELAY_MS}ms` }} className={`tap-success-progress h-full ${success ? "bg-emerald-500" : "bg-red-500"}`} /></div>
      </> : <div role="status" className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-left text-amber-950">
        {sensorConnected && door === "open" ? <ShoppingCartIcon className="mt-0.5 size-5 shrink-0" aria-hidden="true" /> : <TriangleAlertIcon className="mt-0.5 size-5 shrink-0" aria-hidden="true" />}
        <div className="space-y-1">
          <p className="font-semibold">{!sensorConnected ? "Esperando conexión con el sensor" : door === "open" ? "Retirá el carrito para finalizar" : "Esperá la apertura de la puerta"}</p>
          <p className="text-sm">{!sensorConnected ? "Necesitamos confirmar que la cámara quedó vacía antes de volver al inicio." : door === "open" ? "Retiralo por completo de la cámara. Volveremos al inicio cuando el sensor confirme que quedó vacía." : "Retirá el carrito únicamente cuando se confirme que la puerta está abierta."}</p>
        </div>
      </div>}
    </DialogContent>
  </Dialog>;
}
