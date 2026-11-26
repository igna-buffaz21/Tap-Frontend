export type ProductStatus = "active" | "inactive";
export type ProductUnit = "unit" | "kg" | "g" | "l" | "ml" | "box" | "pack";
export type StockMovementType = "IN" | "OUT" | "ADJUSTMENT";
export type BulkStockMovementType = "IN" | "OUT";
export type StockMovementReason =
  | "PURCHASE"
  | "SALE"
  | "INTERNAL_USE"
  | "LOSS"
  | "DAMAGE"
  | "RETURN"
  | "MANUAL_ADJUSTMENT"
  | "OTHER";

export interface ProductCategory {
  id: number;
  businessId: number;
  name: string;
  description: string;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: number;
  businessId: number;
  categoryId: number;
  name: string;
  description: string;
  sku: string;
  unit: ProductUnit;
  costPrice: number;
  salePrice: number;
  status: ProductStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ProductStock {
  id: number;
  businessId: number;
  branchId: number;
  productId: number;
  quantity: number;
  minimumQuantity: number;
  updatedAt: string;
}

export interface StockMovement {
  id: number;
  businessId: number;
  branchId: number;
  productId: number;
  type: StockMovementType;
  quantity: number;
  unitCost: number;
  previousQuantity: number;
  newQuantity: number;
  reason: StockMovementReason;
  notes: string;
  createdByUserId: number;
  createdByUserName: string;
  createdAt: string;
}

export interface StockCardsStats {
  totalProducts: number;
  lowStockProducts: number;
  outOfStockProducts: number;
  stockValue: number;
  saleValue: number;
}

export interface CreateProductDto {
  category_id: number;
  name: string;
  description: string;
  sku: string;
  unit: ProductUnit;
  cost_price?: number;
  sale_price?: number;
  branch_id?: number;
  minimum_quantity?: number;
  status: ProductStatus;
}

export interface UpdateProductDto {
  category_id: number;
  name: string;
  description: string;
  sku: string;
  unit: ProductUnit;
  cost_price?: number;
  sale_price?: number;
}

export interface CreateProductCategoryDto {
  name: string;
  description: string;
  status: ProductStatus;
}

export interface UpdateProductCategoryDto {
  name: string;
  description: string;
}

export interface CreateStockMovementDto {
  branch_id: number;
  product_id: number;
  type: StockMovementType;
  quantity: number;
  unit_cost?: number;
  reason?: StockMovementReason;
  notes?: string;
}

export interface BulkStockMovementItemDto {
  productId: number;
  quantity: number;
  unitCost?: number;
}

export interface CreateBulkStockMovementsDto {
  branchId: number;
  type: BulkStockMovementType;
  reason: StockMovementReason;
  notes?: string;
  items: BulkStockMovementItemDto[];
}

export interface BulkStockMovementsResponse {
  count: number;
  movements: StockMovement[];
}

export interface StockMovementsPagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface StockMovementsResponse {
  data: StockMovement[];
  pagination: StockMovementsPagination;
}

export interface StockQueryParams {
  branchId?: number;
  productId?: number;
}

export interface StockMovementsQueryParams extends StockQueryParams {
  userId?: string | number;
  categoryId?: number;
  type?: StockMovementType;
  page?: number;
  limit?: number;
}
