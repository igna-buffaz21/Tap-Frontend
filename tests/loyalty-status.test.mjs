import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, mock, test } from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/api") return nextResolve(new URL("../src/lib/api.ts", import.meta.url).href, context);
    if (specifier === "@/modules/sales/sales.service") return nextResolve(new URL("../src/modules/sales/sales.service.ts", import.meta.url).href, context);
    return nextResolve(specifier, context);
  },
});

const { watchLoyaltyStatus } = await import("../src/modules/tap/loyalty-status.ts");
const { salesService } = await import("../src/modules/sales/sales.service.ts");
const flush = () => new Promise((resolve) => setImmediate(resolve));
const snapshot = (status) => ({ id: "48", external_reference: "123", status, points_earned: status === "COMPLETED" ? 150 : null, customer: null, completed_at: null });
afterEach(() => { mock.restoreAll(); mock.timers.reset(); });

test("consulta al mostrar el QR y a los 500ms; se detiene al completar o vencer", async () => {
  for (const terminal of ["COMPLETED", "EXPIRED"]) {
    mock.timers.enable({ apis: ["setTimeout"] });
    const controller = new AbortController();
    const updates = [];
    let calls = 0;
    mock.method(salesService, "loyaltyStatus", async (token, id, signal) => {
      assert.equal(token, "token");
      assert.equal(id, "123");
      assert.equal(signal, controller.signal);
      return snapshot(++calls === 1 ? "PENDING" : terminal);
    });
    const watching = watchLoyaltyStatus("123", async () => "token", controller.signal, (status) => updates.push(status), () => assert.fail("Sin errores esperados"));
    await flush();
    assert.equal(calls, 1);
    mock.timers.tick(499);
    await flush();
    assert.equal(calls, 1);
    mock.timers.tick(1);
    await watching;
    assert.deepEqual(updates.map((status) => status.status), ["PENDING", terminal]);
    mock.timers.tick(5000);
    await flush();
    assert.equal(calls, 2);
    mock.restoreAll();
    mock.timers.reset();
  }
});

test("no superpone consultas lentas y descarta la respuesta al finalizar la compra", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const controller = new AbortController();
  let resolveRequest;
  const request = mock.method(salesService, "loyaltyStatus", () => new Promise((resolve) => { resolveRequest = resolve; }));
  const watching = watchLoyaltyStatus("123", async () => "token", controller.signal, () => assert.fail("Respuesta posterior al cierre"), () => assert.fail("Sin errores esperados"));
  await flush();
  mock.timers.tick(5000);
  await flush();
  assert.equal(request.mock.callCount(), 1);
  controller.abort();
  resolveRequest(snapshot("COMPLETED"));
  await watching;
  assert.equal(request.mock.callCount(), 1);
});

test("un error de comunicación permite reintentar y recibir los puntos", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const controller = new AbortController();
  let calls = 0;
  let errors = 0;
  const updates = [];
  mock.method(salesService, "loyaltyStatus", async () => {
    if (++calls === 1) throw new TypeError("Failed to fetch");
    return snapshot("COMPLETED");
  });
  const watching = watchLoyaltyStatus("123", async () => "token", controller.signal, (status) => updates.push(status), () => { errors++; });
  await flush();
  assert.equal(errors, 1);
  mock.timers.tick(500);
  await watching;
  assert.equal(updates[0].points_earned, 150);
  assert.equal(calls, 2);
});

test("finalizar durante la espera cancela el temporizador sin nuevas consultas", async () => {
  mock.timers.enable({ apis: ["setTimeout"] });
  const controller = new AbortController();
  const request = mock.method(salesService, "loyaltyStatus", async () => snapshot("PENDING"));
  const watching = watchLoyaltyStatus("123", async () => "token", controller.signal, () => {}, () => {});
  await flush();
  controller.abort();
  await watching;
  mock.timers.tick(5000);
  await flush();
  assert.equal(request.mock.callCount(), 1);
});

test("finalizar mientras se obtiene el token evita enviar la consulta", async () => {
  const controller = new AbortController();
  const request = mock.method(salesService, "loyaltyStatus", async () => snapshot("PENDING"));
  const watching = watchLoyaltyStatus("123", async () => { controller.abort(); return "token"; }, controller.signal, () => assert.fail("Sin estado tras finalizar"), () => {});
  await watching;
  assert.equal(request.mock.callCount(), 0);
});
