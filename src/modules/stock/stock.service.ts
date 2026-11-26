import { API_ROUTES } from "./stock-api.routes.ts";
import { apiRequest } from "@/lib/api";

import type {
  BulkStockMovementsResponse,
  CreateBulkStockMovementsDto,
  CreateProductCategoryDto,
  CreateProductDto,
  CreateStockMovementDto,
  Product,
  ProductCategory,
  ProductStatus,
  ProductStock,
  ProductUnit,
  StockCardsStats,
  StockMovement,
  StockMovementReason,
  StockMovementType,
  StockMovementsPagination,
  StockMovementsQueryParams,
  StockMovementsResponse,
  StockQueryParams,
  UpdateProductCategoryDto,
  UpdateProductDto,
} from "./stock.types";

type ApiRecord = Record<string, unknown>;

function asRecord(value: unknown): ApiRecord {
  return value && typeof value === "object" ? (value as ApiRecord) : {};
}

function toArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;

  const payload = asRecord(value);

  if (Array.isArray(payload.data)) return payload.data;
  if (Array.isArray(payload.items)) return payload.items;

  return [];
}

function toNumber(value: unknown, fallback = 0) {
  const parsed = Number(value);

  return Number.isFinite(parsed) ? parsed : fallback;
}

function toString(value: unknown) {
  return value === null || value === undefined ? "" : String(value);
}

function normalizeStatus(value: unknown): ProductStatus {
  return String(value).trim().toLowerCase() === "inactive" ? "inactive" : "active";
}

function normalizeUnit(value: unknown): ProductUnit {
  const unit = String(value);

  if (
    unit === "kg" ||
    unit === "g" ||
    unit === "l" ||
    unit === "ml" ||
    unit === "box" ||
    unit === "pack"
  ) {
    return unit;
  }

  return "unit";
}

function normalizeMovementType(value: unknown): StockMovementType {
  const type = String(value);

  if (type === "OUT" || type === "ADJUSTMENT") return type;

  return "IN";
}

function normalizeMovementReason(value: unknown): StockMovementReason {
  const reason = String(value);

  if (
    reason === "SALE" ||
    reason === "INTERNAL_USE" ||
    reason === "LOSS" ||
    reason === "DAMAGE" ||
    reason === "RETURN" ||
    reason === "MANUAL_ADJUSTMENT" ||
    reason === "OTHER"
  ) {
    return reason;
  }

  return reason === "PURCHASE" ? "PURCHASE" : "OTHER";
}

function normalizeCategory(value: unknown): ProductCategory {
  const category = asRecord(value);

  return {
    id: toNumber(category.id),
    businessId: toNumber(category.businessId ?? category.business_id),
    name: toString(category.name),
    description: toString(category.description),
    status: normalizeStatus(category.status),
    createdAt: toString(category.createdAt ?? category.created_at),
    updatedAt: toString(category.updatedAt ?? category.updated_at),
  };
}

function normalizeProduct(value: unknown): Product {
  const product = asRecord(value);

  return {
    id: toNumber(product.id),
    businessId: toNumber(product.businessId ?? product.business_id),
    categoryId: toNumber(product.categoryId ?? product.category_id),
    name: toString(product.name),
    description: toString(product.description),
    sku: toString(product.sku),
    unit: normalizeUnit(product.unit),
    costPrice: toNumber(product.costPrice ?? product.cost_price),
    salePrice: toNumber(product.salePrice ?? product.sale_price),
    status: normalizeStatus(product.status),
    createdAt: toString(product.createdAt ?? product.created_at),
    updatedAt: toString(product.updatedAt ?? product.updated_at),
  };
}

function normalizeProductStock(value: unknown): ProductStock {
  const stock = asRecord(value);

  return {
    id: toNumber(stock.id),
    businessId: toNumber(stock.businessId ?? stock.business_id),
    branchId: toNumber(stock.branchId ?? stock.branch_id),
    productId: toNumber(stock.productId ?? stock.product_id),
    quantity: toNumber(stock.quantity),
    minimumQuantity: toNumber(
      stock.minimumQuantity ?? stock.minimum_quantity
    ),
    updatedAt: toString(stock.updatedAt ?? stock.updated_at),
  };
}

function normalizeStockMovement(value: unknown): StockMovement {
  const movement = asRecord(value);

  return {
    id: toNumber(movement.id),
    businessId: toNumber(movement.businessId ?? movement.business_id),
    branchId: toNumber(movement.branchId ?? movement.branch_id),
    productId: toNumber(movement.productId ?? movement.product_id),
    type: normalizeMovementType(movement.type),
    quantity: toNumber(movement.quantity),
    unitCost: toNumber(movement.unitCost ?? movement.unit_cost),
    previousQuantity: toNumber(
      movement.previousQuantity ?? movement.previous_quantity
    ),
    newQuantity: toNumber(movement.newQuantity ?? movement.new_quantity),
    reason: normalizeMovementReason(movement.reason),
    notes: toString(movement.notes),
    createdByUserId: toNumber(
      movement.createdByUserId ?? movement.created_by_user_id
    ),
    createdByUserName: toString(
      movement.createdByUserName ?? movement.created_by_user_name
    ),
    createdAt: toString(movement.createdAt ?? movement.created_at),
  };
}

function normalizeStockCardsStats(value: unknown): StockCardsStats {
  const stats = asRecord(value);

  return {
    totalProducts: toNumber(stats.totalProducts ?? stats.total_products),
    lowStockProducts: toNumber(
      stats.lowStockProducts ?? stats.low_stock_products
    ),
    outOfStockProducts: toNumber(
      stats.outOfStockProducts ?? stats.out_of_stock_products
    ),
    stockValue: toNumber(stats.stockValue ?? stats.stock_value),
    saleValue: toNumber(stats.saleValue ?? stats.sale_value),
  };
}

function normalizeBulkStockMovementsResponse(
  value: unknown
): BulkStockMovementsResponse {
  const payload = asRecord(value);

  return {
    count: toNumber(payload.count),
    movements: toArray(payload.movements).map(normalizeStockMovement),
  };
}

function normalizePagination(value: unknown): StockMovementsPagination {
  const pagination = asRecord(value);

  return {
    page: toNumber(pagination.page, 1),
    limit: toNumber(pagination.limit, 10),
    total: toNumber(pagination.total),
    totalPages: toNumber(pagination.totalPages ?? pagination.total_pages, 1),
  };
}

function normalizeStockMovementsResponse(
  value: unknown
): StockMovementsResponse {
  const payload = asRecord(value);

  return {
    data: toArray(payload.data).map(normalizeStockMovement),
    pagination: normalizePagination(payload.pagination),
  };
}

export function createStockService(getToken: () => Promise<string | null>) {
  const api = {
    async get<T>(path: string, options: { params?: object; signal?: AbortSignal } = {}) {
      const query = new URLSearchParams();
      for (const [key, value] of Object.entries(options.params ?? {})) {
        if (value !== undefined && value !== null && value !== "") query.set(key, String(value));
      }
      const token = await getToken();
      return { data: await apiRequest<T>(`${path}${query.size ? `?${query}` : ""}`, token ?? "", { signal: options.signal }) };
    },
    async post<T>(path: string, body: unknown) {
      return { data: await apiRequest<T>(path, await getToken() ?? "", { method: "POST", body }) };
    },
    async patch<T>(path: string, body: unknown) {
      return { data: await apiRequest<T>(path, await getToken() ?? "", { method: "PATCH", body }) };
    },
  };
  return {
    async getCategories() {
      const response = await api.get<unknown>(API_ROUTES.productCategories.list);

      return toArray(response.data).map(normalizeCategory);
    },

    async createCategory(data: CreateProductCategoryDto) {
      const response = await api.post<unknown>(
        API_ROUTES.productCategories.list,
        data
      );

      return normalizeCategory(response.data);
    },

    async updateCategory(categoryId: number, data: UpdateProductCategoryDto) {
      const response = await api.patch<unknown>(
        API_ROUTES.productCategories.detail(categoryId),
        data
      );

      return normalizeCategory(response.data);
    },

    async updateCategoryStatus(categoryId: number, status: ProductStatus) {
      const response = await api.patch<unknown>(
        API_ROUTES.productCategories.status(categoryId),
        { status }
      );

      return normalizeCategory(response.data);
    },

    async getProducts() {
      const response = await api.get<unknown>(API_ROUTES.products.list);

      return toArray(response.data).map(normalizeProduct);
    },

    async createProduct(data: CreateProductDto) {
      const response = await api.post<unknown>(API_ROUTES.products.list, data);

      return normalizeProduct(response.data);
    },

    async updateProduct(productId: number, data: UpdateProductDto) {
      const response = await api.patch<unknown>(
        API_ROUTES.products.detail(productId),
        data
      );

      return normalizeProduct(response.data);
    },

    async updateProductStatus(productId: number, status: ProductStatus) {
      const response = await api.patch<unknown>(
        API_ROUTES.products.status(productId),
        { status }
      );

      return normalizeProduct(response.data);
    },

    async getProductStocks(params: StockQueryParams = {}) {
      const response = await api.get<unknown>(API_ROUTES.productStocks.list, {
        params,
      });

      return toArray(response.data).map(normalizeProductStock);
    },

    async getProductStock(id: number) {
      return normalizeProductStock((await api.get<unknown>(API_ROUTES.productStocks.detail(id))).data);
    },

    async getStockMovement(id: number) {
      return normalizeStockMovement((await api.get<unknown>(API_ROUTES.stockMovements.detail(id))).data);
    },

    async getStockCardsStats(params: Pick<StockQueryParams, "branchId"> = {}) {
      const response = await api.get<unknown>(
        API_ROUTES.productStocks.statsCards,
        { params }
      );

      return normalizeStockCardsStats(response.data);
    },

    async getStockMovements(params: StockQueryParams) {
      const response = await api.get<unknown>(API_ROUTES.stockMovements.list, {
        params,
      });

      return toArray(response.data).map(normalizeStockMovement);
    },

    async getStockMovementsPage(params: StockMovementsQueryParams = {}) {
      const response = await api.get<unknown>(API_ROUTES.stockMovements.list, {
        params,
      });

      return normalizeStockMovementsResponse(response.data);
    },

    async createStockMovement(data: CreateStockMovementDto) {
      const response = await api.post<unknown>(
        API_ROUTES.stockMovements.list,
        data
      );

      return normalizeStockMovement(response.data);
    },

    async createBulkStockMovements(data: CreateBulkStockMovementsDto) {
      const response = await api.post<unknown>(
        API_ROUTES.stockMovements.bulk,
        data
      );

      return normalizeBulkStockMovementsResponse(response.data);
    },
  };

}
