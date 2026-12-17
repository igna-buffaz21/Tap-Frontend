import type { TapPaymentOrder } from "@/modules/esp32/esp32.types";
import type { AnalyticsPeriod } from "@/modules/analytics/analytics.types";

export interface SalesFilters {
  period?: AnalyticsPeriod;
  date?: string;
  from?: string;
  to?: string;
  minAmount?: number;
  maxAmount?: number;
  sortBy?: "total_amount";
  order?: "asc" | "desc";
  status?: "OPEN" | "COMPLETED" | "CANCELLED";
  branchId?: number;
}

export interface TestSaleInput {
  branch_id: number;
  items: { product_id: number; quantity: number }[];
}

export interface TestSaleResponse {
  sale_id: number;
  items: { product_id: number; quantity: number; unit_price: number; subtotal: number }[];
  total_amount: string;
  payment_order: TapPaymentOrder;
}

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
  duration_seconds: number | null;
  customer_name: string | null;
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

export interface SaleLoyaltyRequest {
  id: string | number;
  external_reference: string;
  status: string;
  qr_data: string;
  expires_at: string;
}

export interface SaleLoyaltyStatus {
  id: string;
  external_reference: string;
  status: "PENDING" | "COMPLETED" | "EXPIRED";
  points_earned: number | null;
  customer: {
    id: string;
    name: string;
    phone: string;
    email: string | null;
  } | null;
  completed_at: string | null;
}

export interface SaleLoyaltySync {
  sale_id: string;
  customer_id: string;
  status: "COMPLETED";
  points_earned: number;
}
