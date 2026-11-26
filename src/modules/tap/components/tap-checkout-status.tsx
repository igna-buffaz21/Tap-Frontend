import type { CheckoutEvent, FlowStage } from "@/modules/esp32/esp32.types";
import { doorMessage } from "../tap-checkout";

export function TapCheckoutStatus({ checkout, stage }: { checkout: CheckoutEvent | null; stage: FlowStage | null }) {
  if (checkout) return <div role={checkout.stage === "error" ? "alert" : "status"} className={`space-y-2 rounded-xl border p-4 text-sm ${checkout.stage === "error" ? "border-destructive/25 bg-destructive/5" : "bg-background"}`}>
    <p className="font-medium">{checkout.message}</p>
    <p className="text-muted-foreground">{doorMessage(checkout.door)}. {checkout.door === "open" ? "Ya podés retirar el carrito." : checkout.door === "closed" ? "Esperá la apertura antes de retirar el carrito." : "Esperá la confirmación de apertura. Si no llega, solicitá asistencia."}</p>
  </div>;
  if (stage === "reopening" || stage === "completed") return <p role="status" className="rounded-xl border bg-background p-4 text-sm">{stage === "reopening" ? "Abriendo la puerta. Esperá la confirmación antes de retirar el carrito." : "La secuencia del dispositivo finalizó. Esperando el resultado del flujo y la confirmación de la puerta."}</p>;
  return null;
}
