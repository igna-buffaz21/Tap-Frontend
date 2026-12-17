import { apiRequest } from "@/lib/api";
import { catalogId, normalizeCatalogItem } from "@/lib/catalog-status";
import type { CreateProduct, Product, Status, UpdateProduct } from "./products.types";

type ProductResponse = Omit<Product, "status" | "id" | "business_id" | "category_id" | "cost_price" | "sale_price"> & {
  status: string;
  id: number | string;
  business_id: number | string;
  category_id: number | string | null;
  cost_price: number | string | null;
  sale_price: number | string | null;
};

function normalizeProduct(item: ProductResponse): Product {
  return normalizeCatalogItem({
    ...item,
    id: catalogId(item.id),
    business_id: catalogId(item.business_id),
    category_id: item.category_id == null ? null : catalogId(item.category_id),
    cost_price: item.cost_price == null ? null : Number(item.cost_price),
    sale_price: item.sale_price == null ? null : Number(item.sale_price),
  });
}

export const productsService = {
  list: async (token: string, signal?: AbortSignal) => (await apiRequest<ProductResponse[]>("/products", token, { signal })).map(normalizeProduct),
  create: (token: string, body: CreateProduct) => apiRequest<ProductResponse>("/products", token, { method: "POST", body }).then(normalizeProduct),
  update: (token: string, id: number, body: UpdateProduct) => apiRequest<ProductResponse>(`/products/${id}`, token, { method: "PATCH", body }).then(normalizeProduct),
  setStatus: (token: string, id: number, status: Status) => apiRequest<ProductResponse>(`/products/${id}/status`, token, { method: "PATCH", body: { status } }).then(normalizeProduct),
};
