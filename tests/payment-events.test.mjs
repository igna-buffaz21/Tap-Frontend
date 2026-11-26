import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, mock, test } from "node:test";
import { setImmediate } from "node:timers/promises";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/api") return nextResolve(new URL("../src/lib/api.ts", import.meta.url).href, context);
    return nextResolve(specifier, context);
  },
});

const { readPaymentEvents, watchPaymentEvents } = await import("../src/modules/tap/payment.events.ts");
afterEach(() => { mock.restoreAll(); mock.timers.reset(); });
const snapshot = { id: "local-order-id", status: "created", amount: "500.00", checkout: { success: false } };
const frame = (data) => `event: payment\ndata: ${JSON.stringify(data)}\n\n`;
const sse = (text) => new Response(text, { headers: { "Content-Type": "text/event-stream" } });

test("autentica el SSE con el ID local, procesa UTF-8 y CRLF fragmentados e ignora heartbeat", async () => {
  const controller = new AbortController();
  const paid = { ...snapshot, status: "processed", status_detail: "accredited", checkout: { success: true }, note: "Café" };
  const bytes = new TextEncoder().encode(`: conectado\r\nevent: heartbeat\r\ndata: {}\r\n\r\n${frame(snapshot).replaceAll("\n", "\r\n")}${frame(paid)}`);
  mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/mercadopago/orders/local-order-id/events");
    assert.equal(options.method, "GET");
    assert.equal(options.body, undefined);
    assert.deepEqual(options.headers, { Authorization: "Bearer tap-token", Accept: "text/event-stream" });
    assert.equal(options.signal, controller.signal);
    return new Response(new ReadableStream({ start(stream) {
      for (const byte of bytes) stream.enqueue(Uint8Array.of(byte));
      stream.close();
    } }), { headers: { "Content-Type": "text/event-stream" } });
  });
  const events = [];
  await readPaymentEvents(snapshot.id, "tap-token", controller.signal, (event) => events.push(event));
  assert.deepEqual(events, [snapshot, paid]);
});

test("paymentError libera el stream aunque el servidor todavía no lo haya cerrado", async () => {
  let cancelled = false;
  mock.method(globalThis, "fetch", async () => new Response(new ReadableStream({
    start(stream) { stream.enqueue(new TextEncoder().encode('event: paymentError\ndata: {"message":"Read error"}\n\n')); },
    cancel() { cancelled = true; },
  }), { headers: { "Content-Type": "text/event-stream" } }));
  await assert.rejects(readPaymentEvents(snapshot.id, "token", new AbortController().signal, () => {}));
  assert.equal(cancelled, true);
});

test("reconecta con token nuevo después de paymentError y cierra al recibir checkout.success", { timeout: 3000 }, async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  let tokens = 0;
  let requests = 0;
  const fetchMock = mock.method(globalThis, "fetch", async (_url, options) => {
    requests++;
    assert.equal(options.headers.Authorization, `Bearer token-${requests}`);
    if (requests === 1) return sse(frame(snapshot) + 'event: paymentError\ndata: {}\n\n');
    return sse(frame({ ...snapshot, status: "processed", checkout: { success: true } }) + frame({ ...snapshot, status: "created" }));
  });
  const controller = new AbortController();
  const states = [], events = [];
  const watching = watchPaymentEvents(snapshot.id, async () => `token-${++tokens}`, controller.signal, (data) => events.push(data), (state) => states.push(state));
  await setImmediate();
  assert.ok(states.includes("reconnecting"));
  mock.timers.tick(1000);
  await watching;
  assert.equal(fetchMock.mock.callCount(), 2);
  assert.equal(events.length, 2);
  assert.equal(events.at(-1).checkout.success, true);
});

test("reconecta al cerrarse la conexión y un processed sin success no termina la escucha", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const controller = new AbortController();
  const fetchMock = mock.method(globalThis, "fetch", async () => sse(frame({ ...snapshot, status: "processed", status_detail: "accredited", checkout: { success: false } })));
  const watching = watchPaymentEvents(snapshot.id, async () => "token", controller.signal, () => {}, () => {});
  await setImmediate();
  assert.equal(fetchMock.mock.callCount(), 1);
  mock.timers.tick(1000);
  await setImmediate();
  assert.equal(fetchMock.mock.callCount(), 2);
  controller.abort();
  await watching;
  mock.timers.tick(30000);
  assert.equal(fetchMock.mock.callCount(), 2);
});

test("abortar una lectura pendiente cancela el reader y no entrega más eventos", async () => {
  const controller = new AbortController();
  let cancelled = false;
  mock.method(globalThis, "fetch", async () => new Response(new ReadableStream({ cancel() { cancelled = true; } }), { headers: { "Content-Type": "text/event-stream" } }));
  let events = 0;
  const watching = readPaymentEvents(snapshot.id, "token", controller.signal, () => events++, () => controller.abort());
  await watching;
  assert.equal(cancelled, true);
  assert.equal(events, 0);
});

test("401, 403 y 404 detienen la reconexión con un estado visible", async () => {
  for (const status of [401, 403, 404]) {
    const fetchMock = mock.method(globalThis, "fetch", async () => new Response(null, { status }));
    const states = [];
    await watchPaymentEvents(snapshot.id, async () => "token", new AbortController().signal, () => {}, (state) => states.push(state));
    assert.equal(fetchMock.mock.callCount(), 1);
    assert.equal(states.at(-1), status === 404 ? "unavailable" : "unauthorized");
    mock.restoreAll();
  }
});

test("sin token, con ID ajeno o una respuesta que no sea SSE no muestra éxito", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async () => sse(frame({ ...snapshot, id: "other-order", checkout: { success: true } })));
  await assert.rejects(readPaymentEvents(snapshot.id, "", new AbortController().signal, () => {}), { status: 401 });
  assert.equal(fetchMock.mock.callCount(), 0);
  let payments = 0;
  await assert.rejects(readPaymentEvents(snapshot.id, "token", new AbortController().signal, () => payments++));
  assert.equal(payments, 0);
  mock.restoreAll();
  mock.method(globalThis, "fetch", async () => Response.json(snapshot));
  await assert.rejects(readPaymentEvents(snapshot.id, "token", new AbortController().signal, () => payments++));
  assert.equal(payments, 0);
});
