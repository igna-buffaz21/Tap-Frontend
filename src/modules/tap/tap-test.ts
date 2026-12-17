import type { TestSaleResponse } from "@/modules/sales/sales.types";
import type { groupCartProducts } from "./tap-cart";

export function testSaleCartRows(sale: TestSaleResponse): ReturnType<typeof groupCartProducts> {
  return sale.items.map((item) => ({
    key: `product-${item.product_id}`,
    product: {
      id: item.product_id,
      name: sale.payment_order.checkout?.items.find((product) => product.product_id === item.product_id)?.product?.name ?? `Producto #${item.product_id}`,
      sale_price: item.unit_price,
    },
    quantity: item.quantity,
    subtotal: Number(item.subtotal),
  }));
}
