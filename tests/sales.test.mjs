import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, mock, test } from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/api") return nextResolve(new URL("../src/lib/api.ts", import.meta.url).href, context);
    return nextResolve(specifier, context);
  },
});

const { salesService } = await import("../src/modules/sales/sales.service.ts");
afterEach(() => mock.restoreAll());

test("lista ventas con paginación en la URL, Bearer y sin body", async () => {
  const response = { data: [{ id: "15", created_by_user_name: null, total_amount: 2500 }], pagination: { page: 1, limit: 10, total: 1, totalPages: 1 } };
  const fetchMock = mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/sales?page=1&limit=10");
    assert.equal(options.method, "GET");
    assert.deepEqual(options.headers, { Authorization: "Bearer token" });
    assert.equal(options.body, undefined);
    return Response.json(response);
  });
  assert.deepEqual(await salesService.list("token"), response);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("permite cambiar página y tamaño, y cancelar la solicitud", async () => {
  const controller = new AbortController();
  const response = { data: [], pagination: { page: 3, limit: 100, total: 0, totalPages: 0 } };
  mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/sales?page=3&limit=100");
    assert.equal(options.signal, controller.signal);
    return Response.json(response);
  });
  assert.deepEqual(await salesService.list("token", 3, 100, controller.signal), response);
});

test("consulta el detalle por ID y conserva items e importes del backend", async () => {
  const response = { id: "15", total_amount: 2500, items: [{ id: "20", product_id: "12", product_name: "Shampoo", quantity: 2, unit_price: 1500, subtotal: 3000 }] };
  const controller = new AbortController();
  mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/sales/15");
    assert.equal(options.method, "GET");
    assert.deepEqual(options.headers, { Authorization: "Bearer token" });
    assert.equal(options.body, undefined);
    assert.equal(options.signal, controller.signal);
    return Response.json(response);
  });
  assert.deepEqual(await salesService.detail("token", "15", controller.signal), response);
});

test("propaga 404 y errores de listado sin reintentos", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async () => Response.json({ message: "Sale not found" }, { status: 404 }));
  await assert.rejects(salesService.detail("token", "15"), { status: 404, message: "Sale not found" });
  await assert.rejects(salesService.list("token"), { status: 404 });
  assert.equal(fetchMock.mock.callCount(), 2);
});

test("sin token no consulta ventas ni detalles", async () => {
  const fetchMock = mock.method(globalThis, "fetch");
  await assert.rejects(salesService.list(""), { status: 401 });
  await assert.rejects(salesService.detail("", "15"), { status: 401 });
  assert.equal(fetchMock.mock.callCount(), 0);
});
