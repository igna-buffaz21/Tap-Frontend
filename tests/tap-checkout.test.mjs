import assert from "node:assert/strict";
import { test } from "node:test";
import { checkoutForOrder, doorMessage } from "../src/modules/tap/tap-checkout.ts";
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
