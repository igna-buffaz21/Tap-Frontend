import type { CheckoutEvent, DoorState } from "@/modules/esp32/esp32.types";

export function checkoutForOrder(checkout: CheckoutEvent | null, orderId?: string | null) {
  return checkout && (!orderId || checkout.order_id === orderId) ? checkout : null;
}

export function doorMessage(door: DoorState) {
  return { open: "Puerta abierta", closed: "Puerta cerrada", unknown: "Estado de la puerta sin confirmar" }[door];
}
