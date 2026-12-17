import assert from "node:assert/strict";
import { test } from "node:test";
import { testSaleCartRows } from "../src/modules/tap/tap-test.ts";
import { tapPaymentState } from "../src/modules/tap/tap-payment.ts";
import { tapPurchaseOutcome } from "../src/modules/tap/tap-checkout.ts";

test("el carrito de prueba conserva cantidades y subtotales de la venta sin requerir EPCs", () => {
  const sale = {
    sale_id: 42,
    items: [{ product_id: 1, quantity: 3, unit_price: 10.1, subtotal: 30.3 }, { product_id: 2, quantity: 1, unit_price: 20, subtotal: 20 }],
    payment_order: { checkout: { items: [{ product_id: 1, product: { name: "Producto de prueba" } }] } },
  };
  const rows = testSaleCartRows(sale);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].quantity, 3);
  assert.equal(rows[0].subtotal, 30.3);
  assert.equal(rows[0].product.name, "Producto de prueba");
  assert.equal(rows[1].product.name, "Producto #2");
  assert.equal(rows[1].subtotal, 20);
});

test("el carrito de prueba no necesita checkout para mostrar las líneas pendientes", () => {
  assert.equal(testSaleCartRows({ items: [{ product_id: 3, quantity: 1, unit_price: 30, subtotal: 30 }], payment_order: { checkout: null } })[0].product.name, "Producto #3");
});

test("una venta de prueba con QR espera confirmación real antes de habilitar Luggo Club", () => {
  const order = { status: "processed", status_detail: "accredited", qr_data: "mp-qr", expires_at: null, checkout: { sale_id: 42, success: false } };
  assert.equal(tapPurchaseOutcome(tapPaymentState(order, Date.now()), null), null);
  const confirmed = { ...order, checkout: { sale_id: 42, success: true } };
  assert.equal(tapPurchaseOutcome(tapPaymentState(confirmed, Date.now()), null), "success");
});
