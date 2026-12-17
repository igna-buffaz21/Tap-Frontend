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

test("genera Luggo Club para la venta actual mediante POST y conserva el contenido del QR", async () => {
  const response = { id: 7, external_reference: "loyalty-7", status: "pending", qr_data: "https://wa.me/5493511234567?text=CLUB%207", expires_at: "2026-12-14T18:00:00Z" };
  const controller = new AbortController();
  const fetchMock = mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/sales/15/loyalty");
    assert.equal(options.method, "POST");
    assert.deepEqual(options.headers, { Authorization: "Bearer token" });
    assert.equal(options.body, undefined);
    assert.equal(options.signal, controller.signal);
    return Response.json(response);
  });
  assert.deepEqual(await salesService.createLoyalty("token", "15", controller.signal), response);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("los errores de Luggo Club se propagan sin reintentos ni operaciones sobre el pago", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/sales/15/loyalty");
    assert.equal(options.method, "POST");
    return Response.json({ message: "Luggo Club no disponible" }, { status: 503 });
  });
  await assert.rejects(salesService.createLoyalty("token", "15"), { status: 503 });
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("Luggo Club permite abortar una solicitud y requiere una sesión válida", async () => {
  const controller = new AbortController();
  controller.abort();
  const fetchMock = mock.method(globalThis, "fetch", async (_url, options) => {
    options.signal.throwIfAborted();
  });
  await assert.rejects(salesService.createLoyalty("", "15"), { status: 401 });
  assert.equal(fetchMock.mock.callCount(), 0);
  await assert.rejects(salesService.createLoyalty("token", "15", controller.signal), { name: "AbortError" });
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("la compra de prueba envía sucursal y cantidades, Bearer y la misma clave para reintentar", async () => {
  const body = { branch_id: 2, items: [{ product_id: 1, quantity: 2 }, { product_id: 3, quantity: 1 }] };
  const key = "22222222-2222-4222-8222-222222222222";
  const response = { sale_id: 15, items: [{ product_id: 1, quantity: 2, unit_price: 100, subtotal: 200 }], total_amount: "200.00", payment_order: { id: "local-order", qr_data: "mp-qr" } };
  const controller = new AbortController();
  const fetchMock = mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/sales/test");
    assert.equal(options.method, "POST");
    assert.deepEqual(options.headers, { Authorization: "Bearer token", "Content-Type": "application/json", "X-Idempotency-Key": key });
    assert.deepEqual(JSON.parse(options.body), body);
    assert.equal(options.signal, controller.signal);
    return Response.json(response);
  });
  assert.deepEqual(await salesService.createTest("token", body, key, controller.signal), response);
  assert.deepEqual(await salesService.createTest("token", body, key, controller.signal), response);
  assert.equal(fetchMock.mock.callCount(), 2);
});

test("errores de stock o comunicación de la compra de prueba no provocan otra venta automática", async () => {
  const body = { branch_id: 2, items: [{ product_id: 1, quantity: 1 }] };
  const fetchMock = mock.method(globalThis, "fetch", async () => Response.json({ message: "Stock insuficiente" }, { status: 409 }));
  await assert.rejects(salesService.createTest("token", body, "key"), { status: 409, message: "Stock insuficiente" });
  assert.equal(fetchMock.mock.callCount(), 1);
  await assert.rejects(salesService.createTest("", body, "key"), { status: 401 });
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("consulta el estado de Luggo Club por GET, con Bearer y sin body", async () => {
  const controller = new AbortController();
  for (const status of ["PENDING", "COMPLETED", "EXPIRED"]) {
    const response = {
      id: "48", external_reference: "123", status,
      points_earned: status === "COMPLETED" ? 150 : null,
      customer: status === "COMPLETED" ? { id: "89", name: "Juan Pérez", phone: "5493511234567", email: null } : null,
      completed_at: status === "COMPLETED" ? "2026-12-14T12:00:00.000Z" : null,
    };
    mock.method(globalThis, "fetch", async (url, options) => {
      assert.equal(url, "/sales/123/loyalty");
      assert.equal(options.method, "GET");
      assert.deepEqual(options.headers, { Authorization: "Bearer token" });
      assert.equal(options.body, undefined);
      assert.equal(options.signal, controller.signal);
      return Response.json(response);
    });
    assert.deepEqual(await salesService.loyaltyStatus("token", "123", controller.signal), response);
  }
});

test("sincroniza el cliente de la venta mediante POST con Bearer, sin body y con cancelación", async () => {
  const response = { sale_id: "126", customer_id: "48", status: "COMPLETED", points_earned: 155 };
  const controller = new AbortController();
  const request = mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/sales/126/loyalty/sync");
    assert.equal(options.method, "POST");
    assert.deepEqual(options.headers, { Authorization: "Bearer token" });
    assert.equal(options.body, undefined);
    assert.equal(options.signal, controller.signal);
    return Response.json(response, { status: 201 });
  });
  assert.deepEqual(await salesService.syncLoyalty("token", "126", controller.signal), response);
  assert.equal(request.mock.callCount(), 1);
});

test("la sincronización fallida se puede reintentar sin generar otro QR ni modificar el pago", async () => {
  const response = { sale_id: "126", customer_id: "48", status: "COMPLETED", points_earned: 155 };
  let attempts = 0;
  const request = mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/sales/126/loyalty/sync");
    assert.equal(options.method, "POST");
    return ++attempts === 1
      ? Response.json({ message: "No disponible" }, { status: 503 })
      : Response.json(response, { status: 201 });
  });
  await assert.rejects(salesService.syncLoyalty("token", "126"), { status: 503 });
  assert.equal(request.mock.callCount(), 1);
  assert.deepEqual(await salesService.syncLoyalty("token", "126"), response);
  assert.equal(request.mock.callCount(), 2);
});

test("sin sesión no envía la sincronización", async () => {
  const request = mock.method(globalThis, "fetch");
  await assert.rejects(salesService.syncLoyalty("", "126"), { status: 401 });
  assert.equal(request.mock.callCount(), 0);
});

test("combina fechas, importes, estado, sucursal y orden sin perder la paginación", async () => {
  const controller = new AbortController();
  const response = { data: [], pagination: { page: 2, limit: 15, total: 0, totalPages: 0 } };
  mock.method(globalThis, "fetch", async (url, options) => {
    const params = new URL(url, "https://example.test").searchParams;
    assert.deepEqual(Object.fromEntries(params), {
      page: "2", limit: "15", period: "custom", from: "2026-12-01", to: "2026-12-17",
      minAmount: "0", maxAmount: "50000.5", status: "COMPLETED", branchId: "3", sortBy: "total_amount", order: "desc",
    });
    assert.equal(options.signal, controller.signal);
    assert.equal(options.method, "GET");
    return Response.json(response);
  });
  assert.deepEqual(await salesService.list("token", 2, 15, controller.signal, {
    period: "custom", from: "2026-12-01", to: "2026-12-17", minAmount: 0, maxAmount: 50000.5,
    status: "COMPLETED", branchId: 3, sortBy: "total_amount", order: "desc",
  }), response);
});

test("envía fecha de referencia y omite los filtros eliminados", async () => {
  mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "/sales?page=1&limit=15&period=week&date=2026-12-17&status=OPEN&sortBy=total_amount&order=asc");
    return Response.json({ data: [], pagination: { page: 1, limit: 15, total: 0, totalPages: 0 } });
  });
  await salesService.list("token", 1, 15, undefined, {
    period: "week", date: "2026-12-17", from: undefined, to: undefined,
    status: "OPEN", minAmount: undefined, maxAmount: undefined, sortBy: "total_amount", order: "asc",
  });
});
