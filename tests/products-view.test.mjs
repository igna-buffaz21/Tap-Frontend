import assert from "node:assert/strict";
import { test } from "node:test";
import { emptyProductFilters, filterProducts } from "../src/modules/products/products-view.ts";

function product(id, overrides = {}) {
  return { id, business_id: 1, category_id: 2, name: `Producto ${id}`, description: null, sku: null, unit: "unit", cost_price: null, sale_price: 20000, status: "active", created_at: "2026-12-01T12:00:00Z", updated_at: "2026-12-01T12:00:00Z", ...overrides };
}
const categories = new Map([[2, "Bebidas"], [3, "Almacén"]]);

test("combina búsqueda, categoría, estado, precio y orden de productos", () => {
  const items = [product(1, { name: "Agua", sale_price: 15000 }), product(2, { name: "Agua grande", sale_price: 30000 }), product(3, { name: "Agua", status: "inactive" }), product(4, { name: "Agua", category_id: 3 }), product(5, { name: "Agua", sale_price: null }), product(6, { name: "Agua", sale_price: 60000 })];
  const result = filterProducts(items, { ...emptyProductFilters, search: "AGUA", category: "2", status: "active", amount: "medium", order: "desc" }, categories);
  assert.deepEqual(result.map((item) => item.id), [2, 1]);
  assert.deepEqual(items.map((item) => item.id), [1, 2, 3, 4, 5, 6]);
});

test("ordena precios reales y deja los no informados al final en ambos sentidos", () => {
  const items = [product(1, { sale_price: null }), product(2, { sale_price: 0 }), product(3, { sale_price: 50000 }), product(4, { sale_price: 100 })];
  assert.deepEqual(filterProducts(items, { ...emptyProductFilters, order: "asc" }, categories).map((item) => item.id), [2, 4, 3, 1]);
  assert.deepEqual(filterProducts(items, { ...emptyProductFilters, order: "desc" }, categories).map((item) => item.id), [3, 4, 2, 1]);
});

test("busca por categoría y SKU y filtra productos sin categoría", () => {
  const items = [product(1), product(2, { category_id: null, sku: "ABC-100" })];
  assert.deepEqual(filterProducts(items, { ...emptyProductFilters, search: " bebidas " }, categories).map((item) => item.id), [1]);
  assert.deepEqual(filterProducts(items, { ...emptyProductFilters, category: "none", search: "abc-100" }, categories).map((item) => item.id), [2]);
});

test("por defecto ordena por fecha reciente y no oculta productos sin precio", () => {
  const items = [product(1), product(2, { created_at: "2026-12-17T12:00:00Z", sale_price: null }), product(3, { created_at: "2026-12-10T12:00:00Z" })];
  assert.deepEqual(filterProducts(items, emptyProductFilters, categories).map((item) => item.id), [2, 3, 1]);
});
