import type { Product } from "./products.types";

export interface ProductFilters {
  search: string;
  category: string;
  amount: "all" | "low" | "medium" | "high";
  status: "all" | "active" | "inactive";
  order: "recent" | "asc" | "desc";
}
export const emptyProductFilters: ProductFilters = { search: "", category: "all", amount: "all", status: "all", order: "recent" };
export const productUnitLabels = { unit: "Unidad", kg: "kg", g: "g", l: "l", ml: "ml", box: "Caja", pack: "Pack" };
export const productMoney = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });

export function filterProducts(products: Product[], filters: ProductFilters, categories: Map<number, string>): Product[] {
  const query = filters.search.trim().toLocaleLowerCase("es");
  return products.filter((product) => {
    if (query && !`${product.name} ${product.sku ?? ""} ${product.description ?? ""} ${categories.get(product.category_id ?? -1) ?? ""}`.toLocaleLowerCase("es").includes(query)) return false;
    if (filters.category === "none" && product.category_id !== null) return false;
    if (filters.category !== "all" && filters.category !== "none" && product.category_id !== Number(filters.category)) return false;
    if (filters.status !== "all" && product.status !== filters.status) return false;
    if (filters.amount !== "all") {
      if (product.sale_price === null) return false;
      if (filters.amount === "low" && product.sale_price > 10000) return false;
      if (filters.amount === "medium" && (product.sale_price < 10000 || product.sale_price > 50000)) return false;
      if (filters.amount === "high" && product.sale_price < 50000) return false;
    }
    return true;
  }).sort((a, b) => {
    if (filters.order === "recent") return (Date.parse(b.created_at) || 0) - (Date.parse(a.created_at) || 0) || b.id - a.id;
    if (a.sale_price === null) return b.sale_price === null ? a.id - b.id : 1;
    if (b.sale_price === null) return -1;
    return (filters.order === "asc" ? a.sale_price - b.sale_price : b.sale_price - a.sale_price) || a.id - b.id;
  });
}
