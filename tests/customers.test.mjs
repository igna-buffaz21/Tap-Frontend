import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, mock, test } from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/api") return nextResolve(new URL("../src/lib/api.ts", import.meta.url).href, context);
    return nextResolve(specifier, context);
  },
});

const { customersService } = await import("../src/modules/customers/customers.service.ts");
afterEach(() => mock.restoreAll());

const customer = {
  id: "48", business_id: "1", external_reference: "158", name: "Juan Pérez",
  phone: "5493531234567", email: null, status: "ACTIVE",
  created_at: "2026-12-16T12:00:00.000Z", updated_at: "2026-12-16T12:00:00.000Z",
};

test("consulta estadísticas del negocio con Bearer, sin body ni parámetros y permite cancelar", async () => {
  const controller = new AbortController();
  const response = { businessId: 1, totalCustomers: 120, newCustomersThisMonth: 15 };
  mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/customers/stats");
    assert.equal(options.method, "GET");
    assert.deepEqual(options.headers, { Authorization: "Bearer token" });
    assert.equal(options.body, undefined);
    assert.equal(options.signal, controller.signal);
    return Response.json(response);
  });
  assert.deepEqual(await customersService.stats("token", controller.signal), response);
});

test("propaga errores de estadísticas y permite reintentar sin consultar el listado", async () => {
  let attempts = 0;
  const response = { businessId: 1, totalCustomers: 0, newCustomersThisMonth: 0 };
  const request = mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "/customers/stats");
    return ++attempts === 1 ? Response.json({ message: "No disponible" }, { status: 503 }) : Response.json(response);
  });
  await assert.rejects(customersService.stats("token"), { status: 503 });
  assert.equal(request.mock.callCount(), 1);
  assert.deepEqual(await customersService.stats("token"), response);
  assert.equal(request.mock.callCount(), 2);
});

test("lista clientes con los valores predeterminados, Bearer y sin body", async () => {
  const response = { data: [customer], pagination: { page: 1, limit: 20, total: 1, totalPages: 1 } };
  mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/customers?page=1&limit=20&status=ACTIVE");
    assert.equal(options.method, "GET");
    assert.deepEqual(options.headers, { Authorization: "Bearer token" });
    assert.equal(options.body, undefined);
    return Response.json(response);
  });
  assert.deepEqual(await customersService.list("token"), response);
});

test("envía paginación, búsqueda codificada y filtro de clientes inactivos al backend", async () => {
  const controller = new AbortController();
  mock.method(globalThis, "fetch", async (url, options) => {
    const query = new URL(url, "http://localhost").searchParams;
    assert.equal(query.get("page"), "2");
    assert.equal(query.get("limit"), "50");
    assert.equal(query.get("status"), "INACTIVE");
    assert.equal(query.get("search"), "Pérez & hijos +");
    assert.equal(options.signal, controller.signal);
    return Response.json({ data: [], pagination: { page: 2, limit: 50, total: 0, totalPages: 0 } });
  });
  await customersService.list("token", { page: 2, limit: 50, status: "INACTIVE", search: "  Pérez & hijos +  " }, controller.signal);
});

test("omite una búsqueda vacía", async () => {
  mock.method(globalThis, "fetch", async (url) => {
    assert.equal(new URL(url, "http://localhost").searchParams.has("search"), false);
    return Response.json({ data: [], pagination: { page: 1, limit: 20, total: 0, totalPages: 0 } });
  });
  await customersService.list("token", { search: "  " });
});

test("consulta el detalle por el ID local y conserva la referencia externa y el email nulo", async () => {
  const controller = new AbortController();
  const detail = { ...customer, balance: 450 };
  mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/customers/48");
    assert.equal(options.method, "GET");
    assert.deepEqual(options.headers, { Authorization: "Bearer token" });
    assert.equal(options.body, undefined);
    assert.equal(options.signal, controller.signal);
    return Response.json(detail);
  });
  assert.deepEqual(await customersService.detail("token", customer.id, controller.signal), detail);
});

test("propaga errores de listado y detalle sin reintentos automáticos", async () => {
  const request = mock.method(globalThis, "fetch", async () => Response.json({ message: "Cliente no encontrado" }, { status: 404 }));
  await assert.rejects(customersService.detail("token", "48"), { status: 404, message: "Cliente no encontrado" });
  await assert.rejects(customersService.list("token"), { status: 404 });
  assert.equal(request.mock.callCount(), 2);
});

test("sin token no consulta el listado ni el detalle", async () => {
  const request = mock.method(globalThis, "fetch");
  await assert.rejects(customersService.list(""), { status: 401 });
  await assert.rejects(customersService.detail("", "48"), { status: 401 });
  await assert.rejects(customersService.stats(""), { status: 401 });
  assert.equal(request.mock.callCount(), 0);
});

test("permite cancelar tanto el listado como el detalle", async () => {
  const controller = new AbortController();
  controller.abort();
  mock.method(globalThis, "fetch", async (_url, { signal }) => signal.throwIfAborted());
  await assert.rejects(customersService.list("token", {}, controller.signal), { name: "AbortError" });
  await assert.rejects(customersService.detail("token", "48", controller.signal), { name: "AbortError" });
  await assert.rejects(customersService.stats("token", controller.signal), { name: "AbortError" });
});
