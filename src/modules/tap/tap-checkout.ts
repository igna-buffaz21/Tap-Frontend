import type { CheckoutEvent, DoorState, SensorState } from "@/modules/esp32/esp32.types";

export const CART_REMOVAL_DELAY_MS = 4000;

export function canReturnAfterCartRemoval(sensor: SensorState | null, connected: boolean, door: DoorState) {
  return connected && door === "open" && sensor?.detected === false && sensor.busy === false;
}

export function checkoutForOrder(checkout: CheckoutEvent | null, orderId?: string | null) {
  return checkout && (!orderId || checkout.order_id === orderId) ? checkout : null;
}

export function doorMessage(door: DoorState) {
  return { open: "Puerta abierta", closed: "Puerta cerrada", unknown: "Estado de la puerta sin confirmar" }[door];
}

export function tapPurchaseOutcome(paymentState: string, checkout: CheckoutEvent | null) {
  if (paymentState === "paid") return "success";
  if (paymentState === "expired" || paymentState === "canceled") return "canceled";
  if (checkout?.stage === "error" && /cancelad|venci[oó]|vencid|expir/i.test(checkout.message)) return "canceled";
  return null;
}
