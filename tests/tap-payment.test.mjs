import assert from "node:assert/strict";
import { test } from "node:test";
import { tapPaymentAmount, tapPaymentState } from "../src/modules/tap/tap-payment.ts";

const now = Date.parse("2026-11-26T15:00:00.000Z");
const order = {
  id: "payment-order-1", amount: "500.00", currency: "ARS",
  accredited: false, status: "created", expires_at: "2026-11-26T15:05:00.000Z",
  qr_data: "000201010212-MERCADO-PAGO", qr_image: null,
};

test("una orden recién creada con QR está pendiente y usa el importe del backend", () => {
  assert.equal(tapPaymentState(order, now), "pending");
  assert.equal(tapPaymentAmount(order), new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" }).format(500));
});

test("el QR deja de estar disponible exactamente al vencer", () => {
  assert.equal(tapPaymentState(order, Date.parse(order.expires_at) - 1), "pending");
  assert.equal(tapPaymentState(order, Date.parse(order.expires_at)), "expired");
  assert.equal(tapPaymentState({ ...order, status: "expired", expires_at: null }, now), "expired");
});

test("solo checkout.success estrictamente true confirma el éxito, incluso tras vencer el QR", () => {
  assert.equal(tapPaymentState({ ...order, checkout: { success: true } }, now + 3600000), "paid");
  for (const success of [false, "true", 1, undefined]) {
    assert.notEqual(tapPaymentState({ ...order, accredited: true, checkout: { success } }, now), "paid");
  }
  assert.equal(tapPaymentState({ ...order, accredited: true, checkout: null }, now), "pending");
});

test("processed requiere acreditación y espera checkout.success para confirmar la compra", () => {
  assert.equal(tapPaymentState({ ...order, status: "processed", status_detail: "pending" }, now), "processing");
  assert.equal(tapPaymentState({ ...order, status: "processed", status_detail: "accredited", checkout: { success: false } }, now), "confirming");
  assert.equal(tapPaymentState({ ...order, status: "processed", status_detail: "accredited", checkout: { success: true } }, now), "paid");
});

test("distingue creación pendiente, cancelación y reembolso", () => {
  assert.equal(tapPaymentState({ ...order, status: "pending_creation", qr_data: null }, now), "creating");
  assert.equal(tapPaymentState({ ...order, status: "refunded" }, now), "refunded");
  for (const status of ["canceled", "cancelled"]) {
    assert.equal(tapPaymentState({ ...order, status }, now), "canceled");
  }
});

test("órdenes rechazadas o canceladas no permiten pagar", () => {
  for (const status of ["rejected", "failed"]) {
    assert.equal(tapPaymentState({ ...order, status }, now), "failed");
  }
});

test("no inventa QR ni importe cuando faltan los datos del backend", () => {
  assert.equal(tapPaymentState(null, now), "unavailable");
  assert.equal(tapPaymentState({ ...order, qr_data: " " }, now), "unavailable");
  assert.equal(tapPaymentState({ ...order, qr_data: null, qr_image: "https://example.com/qr.png" }, now), "pending");
  for (const amount of ["", " ", "invalid", "-1", "Infinity"]) {
    assert.equal(tapPaymentAmount({ ...order, amount }), null);
  }
  assert.equal(tapPaymentAmount(null), null);
  assert.equal(tapPaymentAmount({ ...order, currency: "invalid" }), null);
});
