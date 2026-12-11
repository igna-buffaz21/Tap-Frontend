import assert from "node:assert/strict";
import { test } from "node:test";
import { groupCartProducts } from "../src/modules/tap/tap-cart.ts";

test("agrupa etiquetas del mismo producto y suma cantidad y subtotal", () => {
  const product = { id: 1, name: "Arroz", sale_price: "900.00" };
  const rows = groupCartProducts([
    { epc: "first", product },
    { epc: "second", product: { ...product } },
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].quantity, 2);
  assert.equal(rows[0].subtotal, 1800);
});

test("no mezcla productos distintos con el mismo nombre ni etiquetas sin identificar", () => {
  const rows = groupCartProducts([
    { epc: "first", product: { id: 1, name: "Arroz", sale_price: 900 } },
    { epc: "second", product: { id: 2, name: "Arroz", sale_price: 1200 } },
    { epc: "third", product: null },
    { epc: "fourth", product: null },
  ]);
  assert.equal(rows.length, 4);
  assert.deepEqual(rows.map(({ quantity }) => quantity), [1, 1, 1, 1]);
  assert.equal(rows[2].subtotal, null);
  assert.deepEqual(groupCartProducts([]), []);
});
