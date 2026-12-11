import assert from "node:assert/strict";
import { test } from "node:test";
import { canReturnAfterCartRemoval, CART_REMOVAL_DELAY_MS, checkoutForOrder, doorMessage, tapPurchaseOutcome } from "../src/modules/tap/tap-checkout.ts";
import { tapPaymentState } from "../src/modules/tap/tap-payment.ts";

test("el resultado del hardware se asocia al UUID local y descarta compras anteriores", () => {
  const checkout = { stage: "completed", order_id: "current-order", door: "open", message: "Compra completada. Puerta abierta." };
  assert.equal(checkoutForOrder(checkout, "current-order"), checkout);
  assert.equal(checkoutForOrder(checkout, "another-order"), null);
  assert.equal(checkoutForOrder(null, "current-order"), null);
});

test("un error previo a la orden se muestra aunque no haya carrito o respuesta HTTP", () => {
  const checkout = { stage: "error", order_id: null, door: "unknown", message: "No se pudo crear la orden." };
  assert.equal(checkoutForOrder(checkout), checkout);
  assert.equal(checkoutForOrder(checkout, "current-order"), null);
  const laterError = { ...checkout, order_id: "created-before-http-error" };
  assert.equal(checkoutForOrder(laterError), laterError);
});

test("la apertura posterior actualiza la puerta sin borrar el resultado de error", () => {
  const first = { stage: "error", order_id: "current-order", door: "unknown", message: "El pago no se completó." };
  const later = { ...first, door: "open" };
  assert.equal(doorMessage(checkoutForOrder(first, "current-order").door), "Estado de la puerta sin confirmar");
  assert.equal(doorMessage(checkoutForOrder(later, "current-order").door), "Puerta abierta");
  assert.equal(checkoutForOrder(later, "current-order").stage, "error");
  assert.equal(doorMessage("closed"), "Puerta cerrada");
});

test("hardware completed y puerta abierta no confirman el pago", () => {
  const order = { status: "processed", status_detail: "accredited", qr_data: "payment-data", expires_at: null, checkout: { success: false } };
  const checkout = { stage: "completed", order_id: "current-order", door: "open", message: "Secuencia finalizada." };
  assert.equal(checkoutForOrder(checkout, "current-order").stage, "completed");
  assert.notEqual(tapPaymentState(order, Date.now()), "paid");
  assert.equal(tapPaymentState({ ...order, checkout: { success: true } }, Date.now()), "paid");
});

test("la cancelación del dispositivo abre el diálogo aunque todavía no haya orden HTTP", () => {
  const checkout = { stage: "error", order_id: null, door: "open", message: "El pago no se completó. La operación fue cancelada." };
  assert.equal(tapPurchaseOutcome("unavailable", checkout), "canceled");
  assert.equal(tapPurchaseOutcome("pending", { ...checkout, door: "closed" }), "canceled");
});

test("vencimiento y cancelación usan el mismo resultado y los errores ajenos conservan su aviso", () => {
  assert.equal(tapPurchaseOutcome("expired", null), "canceled");
  assert.equal(tapPurchaseOutcome("canceled", null), "canceled");
  assert.equal(tapPurchaseOutcome("paid", null), "success");
  assert.equal(tapPurchaseOutcome("pending", { stage: "error", message: "No se pudo abrir la puerta." }), null);
  assert.equal(tapPurchaseOutcome("confirming", { stage: "completed", door: "open" }), null);
  assert.equal(tapPurchaseOutcome("paid", { stage: "error", message: "Operación cancelada." }), "success");
});

test("el regreso espera la cámara vacía con el dispositivo libre y la puerta abierta", () => {
  const empty = { detected: false, busy: false, ready: false, confirmed: false };
  assert.equal(canReturnAfterCartRemoval(empty, true, "open"), true);
  assert.equal(canReturnAfterCartRemoval({ ...empty, detected: true }, true, "open"), false);
  assert.equal(canReturnAfterCartRemoval({ ...empty, detected: null }, true, "open"), false);
  assert.equal(canReturnAfterCartRemoval({ ...empty, busy: true }, true, "open"), false);
  assert.equal(canReturnAfterCartRemoval(empty, true, "closed"), false);
  assert.equal(canReturnAfterCartRemoval(empty, true, "unknown"), false);
});

test("un corte de conexión o un sensor sin estado no confirman el retiro", () => {
  assert.equal(canReturnAfterCartRemoval({ detected: false, busy: false }, false, "open"), false);
  assert.equal(canReturnAfterCartRemoval(null, true, "open"), false);
  assert.equal(CART_REMOVAL_DELAY_MS, 4000);
});
