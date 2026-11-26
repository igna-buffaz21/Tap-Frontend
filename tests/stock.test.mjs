import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { afterEach, mock, test } from "node:test";

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (specifier === "@/lib/api") return nextResolve(new URL("../src/lib/api.ts", import.meta.url).href, context);
    return nextResolve(specifier, context);
  },
});

const { createStockService } = await import("../src/modules/stock/stock.service.ts");
const service = createStockService(async () => "token");
afterEach(() => mock.restoreAll());

const stock = { id: "8", business_id: "1", branch_id: "2", product_id: "12", quantity: 25, minimum_quantity: 5, updated_at: "2026-11-26T15:00:00.000Z" };
const movement = { id: "40", business_id: "1", branch_id: "2", product_id: "12", type: "IN", quantity: 10, unit_cost: 1000, previous_quantity: 15, new_quantity: 25, reason: "PURCHASE", notes: "Ingreso", created_by_user_id: "7", created_by_user_name: "Juan Pérez", created_at: "2026-11-26T15:00:00.000Z" };

test("stock usa filtros camelCase y consulta el detalle por ID del registro", async () => {
  const paths = [];
  mock.method(globalThis, "fetch", async (url, options) => {
    paths.push(url);
    assert.equal(options.method, "GET");
    assert.equal(options.body, undefined);
    assert.deepEqual(options.headers, { Authorization: "Bearer token" });
    return Response.json(url === "/product-stocks/8" ? stock : [stock]);
  });
  const stocks = await service.getProductStocks({ branchId: 2, productId: 12 });
  assert.equal(stocks[0].productId, 12);
  assert.equal(stocks[0].minimumQuantity, 5);
  assert.deepEqual(await service.getProductStock(8), stocks[0]);
  await service.getProductStocks();
  assert.deepEqual(paths, ["/product-stocks?branchId=2&productId=12", "/product-stocks/8", "/product-stocks"]);
});

test("tarjetas conservan costo y venta sin recalcular sus importes", async () => {
  mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "/product-stocks/stats/cards?branchId=2");
    return Response.json({ total_products: 30, low_stock_products: 4, out_of_stock_products: 2, stock_value: 150000, sale_value: 225000 });
  });
  assert.deepEqual(await service.getStockCardsStats({ branchId: 2 }), { totalProducts: 30, lowStockProducts: 4, outOfStockProducts: 2, stockValue: 150000, saleValue: 225000 });
});

test("movimientos individuales envían snake_case y un ajuste admite stock final cero", async () => {
  for (const type of ["IN", "OUT", "ADJUSTMENT"]) {
    const body = { branch_id: 2, product_id: 12, type, quantity: type === "ADJUSTMENT" ? 0 : 3, ...(type === "IN" ? { unit_cost: 1000 } : {}) };
    const fetchMock = mock.method(globalThis, "fetch", async (url, options) => {
      assert.equal(url, "/stock-movements");
      assert.equal(options.method, "POST");
      assert.deepEqual(options.headers, { Authorization: "Bearer token", "Content-Type": "application/json" });
      assert.deepEqual(JSON.parse(options.body), body);
      return Response.json({ ...movement, type, quantity: type === "ADJUSTMENT" ? 15 : 3, previous_quantity: 15, new_quantity: type === "ADJUSTMENT" ? 0 : 18 }, { status: 201 });
    });
    const result = await service.createStockMovement(body);
    assert.equal(result.quantity, type === "ADJUSTMENT" ? 15 : 3);
    assert.equal(result.newQuantity, type === "ADJUSTMENT" ? 0 : 18);
    assert.equal(fetchMock.mock.callCount(), 1);
    mock.restoreAll();
  }
});

test("lotes envían camelCase y conservan count y movimientos del backend", async () => {
  for (const type of ["IN", "OUT"]) {
    const body = { branchId: 2, type, reason: "OTHER", notes: "Lote", items: [{ productId: 12, quantity: 10, unitCost: 1000 }, { productId: 13, quantity: 5 }] };
    mock.method(globalThis, "fetch", async (url, options) => {
      assert.equal(url, "/stock-movements/bulk");
      assert.equal(options.method, "POST");
      assert.deepEqual(JSON.parse(options.body), body);
      return Response.json({ count: 2, movements: [movement, { ...movement, id: "41", product_id: "13" }] }, { status: 201 });
    });
    const result = await service.createBulkStockMovements(body);
    assert.equal(result.count, 2);
    assert.equal(result.movements[1].productId, 13);
    mock.restoreAll();
  }
});

test("historial envía todos los filtros y conserva paginación y autor nullable", async () => {
  mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "/stock-movements?branchId=2&productId=12&userId=7&categoryId=3&type=IN&page=2&limit=10");
    return Response.json({ data: [{ ...movement, created_by_user_name: null }], pagination: { page: 2, limit: 10, total: 15, totalPages: 2 } });
  });
  const result = await service.getStockMovementsPage({ branchId: 2, productId: 12, userId: 7, categoryId: 3, type: "IN", page: 2, limit: 10 });
  assert.equal(result.data[0].createdByUserName, "");
  assert.deepEqual(result.pagination, { page: 2, limit: 10, total: 15, totalPages: 2 });
});

test("consulta movimiento por ID, sin incluir filtros ni body", async () => {
  mock.method(globalThis, "fetch", async (url, options) => {
    assert.equal(url, "/stock-movements/40");
    assert.equal(options.method, "GET");
    assert.equal(options.body, undefined);
    return Response.json(movement);
  });
  const result = await service.getStockMovement(40);
  assert.equal(result.createdByUserName, "Juan Pérez");
  assert.equal(result.previousQuantity, 15);
  assert.equal(result.newQuantity, 25);
});

test("fallos de stock y lotes se propagan sin reintentar las escrituras", async () => {
  const fetchMock = mock.method(globalThis, "fetch", async () => Response.json({ message: "Stock insuficiente" }, { status: 400 }));
  await assert.rejects(service.createStockMovement({ branch_id: 2, product_id: 12, type: "OUT", quantity: 100 }), { status: 400, message: "Stock insuficiente" });
  await assert.rejects(service.createBulkStockMovements({ branchId: 2, type: "OUT", items: [{ productId: 12, quantity: 100 }] }), { status: 400 });
  assert.equal(fetchMock.mock.callCount(), 2);
});

test("sin token no realiza solicitudes de stock", async () => {
  const fetchMock = mock.method(globalThis, "fetch");
  await assert.rejects(createStockService(async () => null).getProductStocks(), { status: 401 });
  assert.equal(fetchMock.mock.callCount(), 0);
});
