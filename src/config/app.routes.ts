export const APP_ROUTES = {
  tap: {
    root: "/tap",
  },
  auth: {
    login: "/login",
  },
  panel: {
    root: "/panel",
    products: "/panel/products",
    categories: "/panel/product-categories",
    sales: "/panel/sales",
    customers: "/panel/customers",
    analytics: "/panel/analytics",
    door: "/panel/door",
    stock: "/panel/stock",
    stockProducts: "/panel/stock/products",
    stockCategories: "/panel/stock/categories",
    stockMovements: "/panel/stock/movements",
  },
} as const;
