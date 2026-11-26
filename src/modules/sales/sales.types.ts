export interface Sale {
  id: string;
  business_id: string;
  branch_id: string;
  customer_id: string | null;
  status: string;
  subtotal: number;
  discount_amount: number;
  total_amount: number;
  notes: string | null;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface SaleHeader extends Sale {
  created_by_user_name: string | null;
}

export interface SaleDetail extends Sale {
  items: {
    id: string;
    sale_id: string;
    product_id: string;
    product_name?: string | null;
    quantity: number;
    unit_price: number;
    subtotal: number;
    created_at: string;
  }[];
}

export interface SalesResponse {
  data: SaleHeader[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
