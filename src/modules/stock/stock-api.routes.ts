type ApiId = string | number;
export const API_ROUTES = {
  productCategories: {
    list: "/product-categories",
    detail: (id: ApiId) => `/product-categories/${id}`,
    status: (id: ApiId) => `/product-categories/${id}/status`,
  },

  products: {
    list: "/products",
    detail: (id: ApiId) => `/products/${id}`,
    status: (id: ApiId) => `/products/${id}/status`,
  },

  productStocks: {
    list: "/product-stocks",
    statsCards: "/product-stocks/stats/cards",
    detail: (id: ApiId) => `/product-stocks/${id}`,
  },

  stockMovements: {
    list: "/stock-movements",
    bulk: "/stock-movements/bulk",
    detail: (id: ApiId) => `/stock-movements/${id}`,
  },

} as const;
