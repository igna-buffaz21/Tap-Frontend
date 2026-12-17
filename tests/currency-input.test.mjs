import assert from "node:assert/strict";
import { test } from "node:test";
import { formatCurrencyInput, parseCurrencyInput, parsePastedCurrency } from "../src/lib/currency-input.ts";
import { productChanges, productCreatePayload, productDraft } from "../src/modules/products/product-form.ts";

test("formatea miles y decimales sin redondear ni convertir el campo vacío en cero", () => {
  for (const [raw, display] of [["", ""], ["0", "0"], ["1234", "1.234"], ["1234567.89", "1.234.567,89"], ["1200.50", "1.200,50"], ["12.", "12,"], ["0.1234", "0,1234"]]) {
    assert.equal(formatCurrencyInput(raw), display);
    assert.equal(parseCurrencyInput(display), raw);
  }
});

test("permite escribir decimales y rechaza importes negativos o texto inválido", () => {
  assert.equal(parseCurrencyInput(","), "0.");
  assert.equal(parseCurrencyInput(",5"), "0.5");
  assert.equal(parseCurrencyInput("000123,40"), "123.40");
  for (const value of ["-100", "1,2,3", "abc", "1e3"]) assert.equal(parseCurrencyInput(value), null);
});

test("interpreta precios pegados con símbolo monetario y distintas notaciones", () => {
  assert.equal(parsePastedCurrency("$ 1.234,56"), "1234.56");
  assert.equal(parsePastedCurrency("ARS 1.234.567,89"), "1234567.89");
  assert.equal(parsePastedCurrency("1,234.56"), "1234.56");
  assert.equal(parsePastedCurrency("1234.50"), "1234.50");
  assert.equal(parsePastedCurrency("1.234"), "1234");
});

test("los precios formateados se envían como números y conservan cero y valores vacíos", () => {
  const draft = { ...productDraft(), name: "Agua", cost: parseCurrencyInput("0,00"), price: parseCurrencyInput("1.234,56") };
  const payload = productCreatePayload(draft);
  assert.equal(payload.cost_price, 0);
  assert.equal(payload.sale_price, 1234.56);
  assert.equal(productCreatePayload({ ...draft, price: "" }).sale_price, null);
  const original = { ...payload, id: 1, business_id: 1, sku: null, description: null, created_at: "", updated_at: "" };
  assert.deepEqual(productChanges(productDraft(original), original), {});
});
