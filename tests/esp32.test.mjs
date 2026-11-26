import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, mock, test } from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/api") {
      return nextResolve(new URL("../src/lib/api.ts", import.meta.url).href, context);
    }
    return nextResolve(specifier, context);
  },
});

const { esp32Service } = await import("../src/modules/esp32/esp32.service.ts");
afterEach(() => mock.restoreAll());
const purchase = { branchId: 2, key: "7b30b8f2-26b4-4e78-91c6-c42f905eab13" };

test("ejecuta run-flow con UUID estable, sucursal y autenticación y conserva el carrito", async () => {
  const response = {
    products: [
      { epc: "CAFE00000001000000000002", product: { id: "12", name: "Café", sale_price: "2500.0000" } },
      { epc: "CAFE00000001000000000003", product: { id: "12", name: "Café", sale_price: "2500.0000" } },
    ],
    total: 2,
    door: "open",
  };
  const controller = new AbortController();
  const fetchMock = mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/esp32/run-flow");
    assert.equal(options.method, "POST");
    assert.deepEqual(options.headers, { Authorization: "Bearer clerk-token", "Content-Type": "application/json", "X-Idempotency-Key": purchase.key });
    assert.deepEqual(JSON.parse(options.body), { branch_id: 2 });
    assert.equal(options.signal, controller.signal);
    return Response.json(response);
  });
  assert.deepEqual(await esp32Service.runFlow("clerk-token", purchase, controller.signal), response);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("run-flow conserva un carrito vacío", async () => {
  const response = { products: [], total: 0, door: "open" };
  mock.method(globalThis, "fetch", async () => Response.json(response));
  assert.deepEqual(await esp32Service.runFlow("clerk-token", purchase), response);
});

test("run-flow conserva la orden real, productos numéricos y datos de checkout sin crear otra venta", async () => {
  const product = { id: 9, business_id: 1, category_id: null, name: "Café", description: "Café molido 250 g", sku: "CAF-001", unit: "unit", cost_price: 300, sale_price: 500, status: "ACTIVE" };
  const response = {
    products: [{ epc: "CAFE00000001000000000001", product }], total: 1, door: "open",
    payment_order: {
      id: "171f2ac2-5c0a-497a-b6db-1964798d163e", order_id: "ORDTST01", payment_id: "PAY01",
      external_reference: "TAP-45bf6f50", amount: "500.00", accredited_amount: "0.00", currency: "ARS",
      status: "created", status_detail: "created", accredited: false, payment_method: null,
      expires_at: "2026-11-26T15:05:00.000Z", accredited_at: null,
      qr_data: "000201010212-CONTENIDO_MERCADO_PAGO", qr_image: null,
      checkout: {
        payment_id: 11, sale_id: 10, branch_id: 2, created_by: 7, sale_status: "OPEN", payment_status: "PENDING", amount: "500.00",
        items: [{ product_id: 9, quantity: 1, unit_price: 500, subtotal: 500, rfid_epcs: ["CAFE00000001000000000001"], product }],
        status: "pending", success: false,
      },
      created_at: "2026-11-26T15:00:00.000Z", updated_at: "2026-11-26T15:00:00.000Z",
    },
  };
  const fetchMock = mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "/esp32/run-flow");
    return Response.json(response);
  });
  assert.deepEqual(await esp32Service.runFlow("token", purchase), response);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("run-flow sin sesión no envía órdenes al hardware", async () => {
  const fetchMock = mock.method(globalThis, "fetch");
  await assert.rejects(esp32Service.runFlow("", purchase), { status: 401 });
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("run-flow informa lector ocupado y fallos del hardware sin reintentar", async () => {
  for (const [status, message] of [
    [409, "El lector está ocupado. Esperá unos segundos y volvé a intentar."],
    [503, "No se pudo completar el recorrido. Revisá la conexión del ESP32 y volvé a intentar."],
  ]) {
    const fetchMock = mock.method(globalThis, "fetch", async () => Response.json({ message: "Error" }, { status }));
    await assert.rejects(esp32Service.runFlow("clerk-token", purchase), { status, message });
    assert.equal(fetchMock.mock.callCount(), 1);
    mock.restoreAll();
  }
});

test("reintentar una compra conserva su UUID y sucursal; una compra nueva usa otra clave", async () => {
  const requests = [];
  mock.method(globalThis, "fetch", async (_url, options) => {
    requests.push({ key: options.headers["X-Idempotency-Key"], body: JSON.parse(options.body) });
    if (requests.length === 1) throw new TypeError("Failed to fetch");
    return Response.json({ products: [], total: 0, door: "open" });
  });
  await assert.rejects(esp32Service.runFlow("token", purchase));
  await esp32Service.runFlow("new-token", purchase);
  const newPurchase = { branchId: 2, key: crypto.randomUUID() };
  await esp32Service.runFlow("token", newPurchase);
  assert.deepEqual(requests[0], requests[1]);
  assert.notEqual(requests[1].key, requests[2].key);
  assert.deepEqual(requests[2].body, { branch_id: 2 });
});

test("sin sucursal o UUID válidos no inicia el hardware", async () => {
  const fetchMock = mock.method(globalThis, "fetch");
  for (const invalid of [{ ...purchase, branchId: 0 }, { ...purchase, branchId: null }, { ...purchase, key: "" }, { ...purchase, key: "not-a-uuid" }]) {
    await assert.rejects(esp32Service.runFlow("token", invalid), { status: 400 });
  }
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("lee una etiqueta mediante un único POST autenticado sin body ni parámetros", async () => {
  const response = { found: true, tag: { epc: "E2000017221101441890ABCD", antenna: 4, rssiRaw: 100 } };
  const controller = new AbortController();
  const fetchMock = mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/esp32/read-tag");
    assert.equal(options.method, "POST");
    assert.deepEqual(options.headers, { Authorization: "Bearer clerk-token" });
    assert.equal(options.body, undefined);
    assert.equal(options.signal, controller.signal);
    return Response.json(response);
  });

  assert.deepEqual(await esp32Service.readTag("clerk-token", controller.signal), response);
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("conserva found false sin inventar un EPC cuando hay cero o varias etiquetas", async () => {
  mock.method(globalThis, "fetch", async () => Response.json({ found: false, tag: null }));
  assert.deepEqual(await esp32Service.readTag("clerk-token"), { found: false, tag: null });
});

test("409 informa que el lector está ocupado y no reintenta automáticamente", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async () => Response.json({ message: "Busy" }, { status: 409 }));
  await assert.rejects(esp32Service.readTag("clerk-token"), {
    status: 409,
    message: "El lector está ocupado. Esperá unos segundos y volvé a intentar.",
  });
  assert.equal(fetchMock.mock.callCount(), 1);
});

test("503 muestra un mensaje de fallo del hardware", async () => {
  mock.method(globalThis, "fetch", async () => new Response("Hardware failure", { status: 503 }));
  await assert.rejects(esp32Service.readTag("clerk-token"), {
    status: 503,
    message: "No se pudo realizar la lectura. Revisá la conexión del ESP32 y volvé a intentar.",
  });
});

test("sin token no se inicia una lectura de hardware", async () => {
  const fetchMock = mock.method(globalThis, "fetch");
  await assert.rejects(esp32Service.readTag(""), { status: 401 });
  assert.equal(fetchMock.mock.callCount(), 0);
});

test("propaga fallos de conexión", async () => {
  mock.method(globalThis, "fetch", async () => { throw new TypeError("Failed to fetch"); });
  await assert.rejects(esp32Service.readTag("clerk-token"), { message: "Failed to fetch" });
});

const { readSensorEvents } = await import("../src/modules/esp32/esp32.events.ts");

test("SSE autentica con Bearer, procesa mensajes fragmentados y omite heartbeats", async () => {
  const encoder = new TextEncoder();
  const sensor = { detected: true, confirmed: true, ready: true, busy: false };
  const bytes = encoder.encode(`: conectado\r\nevent: heartbeat\r\ndata: {}\r\n\r\nevent: sensor\r\ndata: ${JSON.stringify(sensor)}\r\n\r\nevent: hardwareError\r\ndata: {"message":"Conexión perdida"}\r\n\r\nevent: flow\r\ndata: {"stage":\r\ndata: "reading"}\r\n\r\n`);
  const controller = new AbortController();
  mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/esp32/sensor/events");
    assert.deepEqual(options.headers, { Authorization: "Bearer clerk-token", Accept: "text/event-stream" });
    assert.equal(options.signal, controller.signal);
    assert.equal(options.cache, "no-store");
    return new Response(new ReadableStream({
      start(stream) {
        // A single byte per chunk exercises CRLF and multibyte UTF-8 boundaries.
        for (const byte of bytes) stream.enqueue(Uint8Array.of(byte));
        stream.close();
      },
    }));
  });
  const events = [];
  let opened = false;
  await readSensorEvents("clerk-token", controller.signal, (event) => events.push(event), () => { opened = true; });
  assert.equal(opened, true);
  assert.deepEqual(events, [
    { type: "sensor", data: sensor },
    { type: "hardwareError", data: { message: "Conexión perdida" } },
    { type: "flow", data: { stage: "reading" } },
  ]);
});

test("SSE sin token no abre una conexión y conserva errores de autorización", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async () => new Response(null, { status: 403 }));
  await assert.rejects(readSensorEvents("", new AbortController().signal, () => {}), { status: 401 });
  assert.equal(fetchMock.mock.callCount(), 0);
  await assert.rejects(readSensorEvents("token", new AbortController().signal, () => {}), { status: 403 });
});

test("SSE informa awaitingPayment y todos los checkout, incluida la apertura posterior al error", async () => {
  const events = [
    { type: "flow", data: { stage: "awaitingPayment" } },
    { type: "checkout", data: { stage: "error", message: "El pago no se completó.", order_id: "local-order", door: "unknown" } },
    { type: "flow", data: { stage: "reopening" } },
    { type: "checkout", data: { stage: "error", message: "Operación cancelada. Puerta abierta.", order_id: "local-order", door: "open" } },
    { type: "flow", data: { stage: "completed" } },
    { type: "checkout", data: { stage: "completed", message: "Compra completada. Puerta abierta.", order_id: "next-order", door: "open" } },
    { type: "checkout", data: { stage: "error", message: "Error previo a la orden.", order_id: null, door: "closed" } },
  ];
  const text = events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event.data)}\n\nevent: heartbeat\ndata: {}\n\n`).join("");
  mock.method(globalThis, "fetch", async () => new Response(text));
  const received = [];
  await readSensorEvents("token", new AbortController().signal, (event) => received.push(event));
  assert.deepEqual(received, events);
});

test("SSE del sensor cancela la lectura pendiente al salir de tap", async () => {
  const controller = new AbortController();
  let cancelled = false;
  mock.method(globalThis, "fetch", async () => new Response(new ReadableStream({ cancel() { cancelled = true; } })));
  await readSensorEvents("token", controller.signal, () => assert.fail("No debe emitir eventos"), () => controller.abort());
  assert.equal(cancelled, true);
});

test("SSE libera el reader cuando el handler corta por un error del hardware", async () => {
  let cancelled = false;
  mock.method(globalThis, "fetch", async () => new Response(new ReadableStream({
    start(stream) {
      stream.enqueue(new TextEncoder().encode('event: hardwareError\ndata: {"message":"Sin hardware"}\n\n'));
    },
    cancel() { cancelled = true; },
  })));
  await assert.rejects(readSensorEvents("token", new AbortController().signal, () => {
    throw new Error("Sin hardware");
  }), { message: "Sin hardware" });
  assert.equal(cancelled, true);
});
