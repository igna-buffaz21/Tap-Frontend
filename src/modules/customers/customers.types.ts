export type CustomerStatus = "ACTIVE" | "INACTIVE";

export interface CustomerStats {
  businessId: number;
  totalCustomers: number;
  newCustomersThisMonth: number;
}

export interface Customer {
  id: string;
  business_id: string;
  external_reference: string;
  name: string;
  phone: string;
  email: string | null;
  status: CustomerStatus;
  created_at: string;
  updated_at: string;
}

export interface CustomerDetail extends Customer {
  balance: number;
}

export interface CustomerListQuery {
  page?: number;
  limit?: number;
  search?: string;
  status?: CustomerStatus;
}

export interface CustomersResponse {
  data: Customer[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
}
