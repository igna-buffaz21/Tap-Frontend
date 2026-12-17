import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, mock, test } from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/api") return nextResolve(new URL("../src/lib/api.ts", import.meta.url).href, context);
    if (specifier.startsWith("./analytics") && !specifier.endsWith(".ts")) return nextResolve(`${specifier}.ts`, context);
    return nextResolve(specifier, context);
  },
});
const { analyticsService, ANALYTICS_ENDPOINTS } = await import("../src/modules/analytics/analytics.service.ts");
const { analyticsParams, businessToday, movePeriod, periodRange, validFilter } = await import("../src/modules/analytics/analytics-period.ts");
const { formatMoney, formatCount, formatDuration, intervalLabel, formatHour, formatHourRange } = await import("../src/modules/analytics/analytics-format.ts");
const { createAnalyticsQuery, createAnalyticsCache } = await import("../src/modules/analytics/analytics-query.ts");
const flush = () => new Promise((resolve) => setImmediate(resolve));
afterEach(() => mock.restoreAll());

test("los cinco endpoints comparten filtros y usan GET, Bearer, sin body y AbortSignal", async () => {
  for (const filter of [
    { period: "day", date: "2026-12-16" }, { period: "week", date: "2026-12-16" },
    { period: "month", date: "2026-12-16" }, { period: "custom", from: "2026-12-01", to: "2026-12-16" },
  ]) {
    const controller = new AbortController();
    const releases = [];
    const calls = [];
    mock.method(globalThis, "fetch", (url, options) => {
      calls.push(url);
      const parsed = new URL(url, "http://localhost");
      const expected = analyticsParams(filter);
      if (parsed.pathname.endsWith("top-products")) expected.set("limit", "10");
      assert.equal(parsed.searchParams.toString(), expected.toString());
      assert.equal(options.method, "GET");
      assert.deepEqual(options.headers, { Authorization: "Bearer token" });
      assert.equal(options.body, undefined);
      assert.equal(options.signal, controller.signal);
      return new Promise((resolve) => releases.push(() => resolve(Response.json({ data: [] }))));
    });
    const pending = ANALYTICS_ENDPOINTS.map((endpoint) => analyticsService.get(endpoint, "token", filter, controller.signal));
    assert.equal(calls.length, 5, "Las solicitudes se inician en paralelo");
    assert.deepEqual(calls.map((url) => new URL(url, "http://localhost").pathname), ANALYTICS_ENDPOINTS.map((endpoint) => `/analytics/${endpoint}`));
    releases.forEach((release) => release());
    await Promise.all(pending);
    mock.restoreAll();
  }
});

test("previene rangos incompletos, invertidos, días inexistentes y períodos desconocidos sin consultar", async () => {
  const request = mock.method(globalThis, "fetch");
  for (const filter of [
    { period: "custom", from: "2026-12-01", to: "" },
    { period: "custom", from: "", to: "2026-12-01" },
    { period: "custom", from: "2026-12-16", to: "2026-12-01" },
    { period: "day", date: "2026-02-29" },
    { period: "month", date: "2026-13-01" },
    { period: "year", date: "2026-12-16" },
  ]) {
    assert.equal(validFilter(filter), false);
    assert.throws(() => analyticsService.get("overview", "token", filter));
  }
  assert.equal(request.mock.callCount(), 0);
  assert.equal(validFilter({ period: "custom", from: "2026-12-16", to: "2026-12-16" }), true);
});

test("semanas completas de lunes a domingo y navegación en límites de mes y año", () => {
  assert.deepEqual(periodRange({ period: "week", date: "2026-12-16" }), { from: "2026-12-14", to: "2026-12-20" });
  assert.deepEqual(periodRange({ period: "week", date: "2027-01-03" }), { from: "2026-12-28", to: "2027-01-03" });
  assert.deepEqual(periodRange({ period: "month", date: "2024-02-10" }), { from: "2024-02-01", to: "2024-02-29" });
  assert.deepEqual(movePeriod({ period: "month", date: "2026-01-31" }, 1), { period: "month", date: "2026-02-01" });
  assert.deepEqual(movePeriod({ period: "day", date: "2026-12-31" }, 1), { period: "day", date: "2027-01-01" });
  assert.deepEqual(movePeriod({ period: "week", date: "2026-12-16" }, -1), { period: "week", date: "2026-12-09" });
});

test("la fecha actual del negocio y los intervalos horarios respetan su zona horaria", () => {
  const zone = "America/Argentina/Cordoba";
  assert.equal(businessToday(zone, new Date("2027-01-01T01:00:00Z")), "2026-12-31");
  assert.equal(intervalLabel("2026-12-16T02:00:00Z", "hour", zone, true), "23:00");
  assert.match(intervalLabel("2026-12-16T02:00:00Z", "hour", zone), /15 de diciembre de 2026/);
  assert.equal(formatHour(0), "00:00");
  assert.equal(formatHour(23), "23:00");
  assert.equal(formatHourRange(23), "23:00 – 24:00");
});

test("las fechas y meses locales no cambian por la zona del navegador", () => {
  const previous = process.env.TZ;
  try {
    for (const zone of ["UTC", "America/Los_Angeles", "Pacific/Kiritimati"]) {
      process.env.TZ = zone;
      assert.equal(intervalLabel("2026-12-16", "day", "America/Argentina/Cordoba"), "16 de diciembre de 2026");
      assert.equal(intervalLabel("2026-12", "month", "America/Argentina/Cordoba"), "diciembre de 2026");
      assert.deepEqual(periodRange({ period: "week", date: "2026-12-16" }), { from: "2026-12-14", to: "2026-12-20" });
    }
  } finally { if (previous === undefined) delete process.env.TZ; else process.env.TZ = previous; }
});

test("diferencia cero de null y formatea dinero, cantidades y duraciones en español", () => {
  assert.equal(formatMoney(null), "—");
  assert.match(formatMoney("0.00"), /0,00/);
  assert.match(formatMoney("1234.50"), /1\.234,50/);
  assert.equal(formatCount(1234), "1.234");
  assert.equal(formatCount(0), "0");
  assert.equal(formatDuration(null), "—");
  assert.equal(formatDuration(0), "0 s");
  assert.equal(formatDuration(18.4), "18,4 s");
  assert.equal(formatDuration(45), "45 s");
  assert.equal(formatDuration(85), "1 min 25 s");
  assert.equal(formatDuration(59.99), "1 min");
});

test("preserva importes string y valores null de la respuesta sin recalcular indicadores", async () => {
  const response = { total_revenue: "0.00", total_sales: 0, average_ticket: null, total_products_sold: 0, average_checkout_seconds: null, gross_profit: null };
  mock.method(globalThis, "fetch", async () => Response.json(response));
  assert.deepEqual(await analyticsService.get("overview", "token", { period: "month", date: "2026-12-16" }), response);
});

test("401, 403 y errores de red se propagan por el cliente HTTP existente", async () => {
  const filter = { period: "month", date: "2026-12-16" };
  const request = mock.method(globalThis, "fetch");
  await assert.rejects(analyticsService.get("overview", "", filter), { status: 401 });
  assert.equal(request.mock.callCount(), 0);
  for (const status of [401, 403]) {
    mock.method(globalThis, "fetch", async () => Response.json({ message: "Acceso rechazado" }, { status }));
    await assert.rejects(analyticsService.get("overview", "token", filter), { status });
    mock.restoreAll();
  }
});

test("deduplica suscripciones simultáneas, StrictMode y actualizaciones mientras hay una consulta", async () => {
  let calls = 0;
  let release;
  const resource = createAnalyticsQuery(() => { calls++; return new Promise((resolve) => { release = resolve; }); });
  const unsubscribe = resource.subscribe(() => {});
  unsubscribe();
  const first = resource.subscribe(() => {});
  const second = resource.subscribe(() => {});
  resource.retry();
  await flush();
  assert.equal(calls, 1);
  release({ total_sales: 2 });
  await flush();
  assert.deepEqual(resource.getSnapshot().data, { total_sales: 2 });
  first(); second(); await flush();
  const again = resource.subscribe(() => {});
  await flush();
  assert.equal(calls, 2, "Actualiza el resultado al volver al mismo período");
  again();
});

test("errores independientes y reintento manual sin repetir las demás secciones", async () => {
  let attempts = 0;
  const broken = createAnalyticsQuery(async () => { if (++attempts === 1) throw new Error("offline"); return 5; });
  const working = createAnalyticsQuery(async () => 10);
  const offBroken = broken.subscribe(() => {});
  const offWorking = working.subscribe(() => {});
  await flush();
  assert.equal(broken.getSnapshot().status, "error");
  assert.equal(working.getSnapshot().status, "success");
  broken.retry();
  await flush();
  assert.equal(broken.getSnapshot().data, 5);
  assert.equal(working.getSnapshot().data, 10);
  offBroken(); offWorking();
});

test("aísla claves por negocio y período, cancela consultas anteriores y descarta respuestas tardías", async () => {
  const cache = createAnalyticsCache();
  let releaseOld;
  let oldSignal;
  const old = cache.get(JSON.stringify([1, "overview", "month", "2026-11-01"]), (signal) => {
    oldSignal = signal;
    return new Promise((resolve) => { releaseOld = resolve; });
  });
  const offOld = old.subscribe(() => {});
  await flush();
  offOld();
  const current = cache.get(JSON.stringify([1, "overview", "month", "2026-12-01"]), async () => "current");
  const otherBusiness = cache.get(JSON.stringify([2, "overview", "month", "2026-12-01"]), async () => "other-business");
  const offCurrent = current.subscribe(() => {});
  const offOther = otherBusiness.subscribe(() => {});
  await flush();
  assert.equal(oldSignal.aborted, true);
  releaseOld("stale");
  await flush();
  assert.equal(old.getSnapshot().data, null);
  assert.equal(current.getSnapshot().data, "current");
  assert.equal(otherBusiness.getSnapshot().data, "other-business");
  offCurrent(); offOther();
});
