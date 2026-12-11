import type { RunFlowResponse, TapProduct } from "@/modules/esp32/esp32.types";

export function groupCartProducts(products: RunFlowResponse["products"]) {
  const rows = new Map<string, { key: string; product: TapProduct | null; quantity: number; subtotal: number | null }>();
  products.forEach(({ product }, index) => {
    const key = product ? `product-${product.id}` : `unidentified-${index}`;
    const existing = rows.get(key);
    if (existing) {
      existing.quantity += 1;
      if (existing.subtotal !== null && product) existing.subtotal += Number(product.sale_price);
    } else {
      rows.set(key, { key, product, quantity: 1, subtotal: product ? Number(product.sale_price) : null });
    }
  });
  return [...rows.values()];
}
