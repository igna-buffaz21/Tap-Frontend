export type AnalyticsPeriod = "day" | "week" | "month" | "custom";
export type AnalyticsFilter =
  | { period: Exclude<AnalyticsPeriod, "custom">; date: string }
  | { period: "custom"; from: string; to: string };
export type Granularity = "hour" | "day" | "month";

export interface AnalyticsOverview {
  total_revenue: string;
  total_sales: number;
  average_ticket: string | null;
  total_products_sold: number;
  average_checkout_seconds: number | null;
  gross_profit: string | null;
}

export interface RevenueResponse {
  granularity: Granularity;
  data: { date: string; revenue: string }[];
}

export interface TopProductsResponse {
  data: { product_id: string; product_name: string; quantity_sold: number; total_revenue: string }[];
}

export interface SalesByHourResponse {
  data: { hour: number; total_sales: number }[];
}

export interface CheckoutTimeResponse {
  average_seconds: number | null;
  median_seconds: number | null;
  min_seconds: number | null;
  max_seconds: number | null;
  p90_seconds: number | null;
  sample_size: number;
  granularity: Granularity;
  evolution: { date: string; average_seconds: number | null; sample_size: number }[];
}

export interface AnalyticsResponses {
  overview: AnalyticsOverview;
  revenue: RevenueResponse;
  "top-products": TopProductsResponse;
  "sales-by-hour": SalesByHourResponse;
  "checkout-time": CheckoutTimeResponse;
}
export type AnalyticsEndpoint = keyof AnalyticsResponses;
