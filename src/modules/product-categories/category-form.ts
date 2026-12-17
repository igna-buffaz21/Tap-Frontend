import type { CreateProductCategory, ProductCategory, UpdateProductCategory } from "./product-categories.types";

export function categoryCreatePayload(name: string): CreateProductCategory {
  return { name: name.trim(), status: "active" };
}

export function categoryChanges(name: string, description: string, original: ProductCategory): UpdateProductCategory {
  return {
    ...(name.trim() !== original.name ? { name: name.trim() } : {}),
    ...(description.trim() !== (original.description ?? "") ? { description: description.trim() } : {}),
  };
}
