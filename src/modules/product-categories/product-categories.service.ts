import { apiRequest } from "@/lib/api";
import { catalogId, normalizeCatalogItem } from "@/lib/catalog-status";
import type { Status } from "../products/products.types";
import type { CreateProductCategory, ProductCategory, UpdateProductCategory } from "./product-categories.types";

type CategoryResponse = Omit<ProductCategory, "status" | "id" | "business_id"> & { status: string; id: number | string; business_id: number | string };

function normalizeCategory(item: CategoryResponse): ProductCategory {
  return normalizeCatalogItem({ ...item, id: catalogId(item.id), business_id: catalogId(item.business_id) });
}

export const productCategoriesService = {
  list: async (token: string, signal?: AbortSignal) => (await apiRequest<CategoryResponse[]>("/product-categories", token, { signal })).map(normalizeCategory),
  create: (token: string, body: CreateProductCategory) => apiRequest<CategoryResponse>("/product-categories", token, { method: "POST", body }).then(normalizeCategory),
  update: (token: string, id: number, body: UpdateProductCategory) => apiRequest<CategoryResponse>(`/product-categories/${id}`, token, { method: "PATCH", body }).then(normalizeCategory),
  setStatus: (token: string, id: number, status: Status) => apiRequest<CategoryResponse>(`/product-categories/${id}/status`, token, { method: "PATCH", body: { status } }).then(normalizeCategory),
};
