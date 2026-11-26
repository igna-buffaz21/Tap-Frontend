export interface EpcTag {
  epc: string;
  antenna: number;
  rssiRaw: number;
}

export type ReadTagResponse =
  | { found: true; tag: EpcTag }
  | { found: false; tag: null };

export interface TapProduct {
  id: string | number;
  name: string;
  sale_price: string | number;
}

export interface TapPaymentOrder {
  id: string;
  order_id: string;
  payment_id: string | null;
  external_reference: string;
  amount: string;
  accredited_amount: string;
  currency: string;
  status: string;
  status_detail: string;
  accredited: boolean;
  payment_method: string | null;
  expires_at: string | null;
  accredited_at: string | null;
  qr_data: string | null;
  qr_image: string | null;
  checkout: {
    payment_id: number;
    sale_id: number;
    branch_id: number;
    created_by: number;
    sale_status: string;
    payment_status: string;
    amount: string;
    items: {
      product_id: number;
      quantity: number;
      unit_price: number;
      subtotal: number;
      rfid_epcs: string[];
      product: TapProduct | null;
    }[];
    status: string;
    success: boolean;
    error?: string | null;
  } | null;
  created_at: string;
  updated_at: string;
}

// The SSE snapshot omits QR data and checkout items returned by run-flow.
export type TapPaymentUpdate = Pick<TapPaymentOrder,
  "id" | "order_id" | "amount" | "accredited_amount" | "currency" | "status" | "status_detail" | "expires_at" | "accredited_at"
> & {
  checkout: Pick<NonNullable<TapPaymentOrder["checkout"]>,
    "payment_id" | "sale_id" | "sale_status" | "payment_status" | "status" | "success" | "error"
  > | null;
};

export interface RunFlowResponse {
  products: {
    epc: string;
    product: TapProduct | null;
  }[];
  total: number;
  door: DoorState;
  payment_order?: TapPaymentOrder | null;
}

export interface SensorState {
  detected: boolean | null;
  confirmed: boolean;
  ready: boolean;
  busy: boolean;
}

export type DoorState = "open" | "closed" | "unknown";

export interface CheckoutEvent {
  stage: "completed" | "error";
  message: string;
  order_id: string | null;
  door: DoorState;
}

export type FlowStage = "opening" | "waitingForObject" | "holding" | "closing" | "reading" | "awaitingPayment" | "reopening" | "completed" | "failed";
