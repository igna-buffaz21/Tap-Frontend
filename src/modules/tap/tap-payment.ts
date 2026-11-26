import type { TapPaymentOrder } from "@/modules/esp32/esp32.types";

type PaymentStateOrder = Pick<TapPaymentOrder, "status" | "status_detail" | "expires_at" | "qr_data" | "qr_image"> & {
  checkout?: { success: boolean } | null;
};

export function tapPaymentState(order: PaymentStateOrder | null | undefined, now: number) {
  if (!order) return "unavailable";
  if (order.checkout?.success === true) return "paid";
  const status = order.status.toLowerCase();
  if (status === "refunded") return "refunded";
  if (["cancelled", "canceled"].includes(status)) return "canceled";
  if (["rejected", "failed"].includes(status)) return "failed";
  if (status === "processed") return order.status_detail === "accredited" ? "confirming" : "processing";
  if (status === "expired" || (order.expires_at && Date.parse(order.expires_at) <= now)) return "expired";
  if (status === "pending_creation") return "creating";
  if (!order.qr_data?.trim() && !order.qr_image) return "unavailable";
  return "pending";
}

export function tapPaymentAmount(order: Pick<TapPaymentOrder, "amount" | "currency"> | null | undefined) {
  if (!order || !order.amount?.trim()) return null;
  const amount = Number(order.amount);
  if (!Number.isFinite(amount) || amount < 0) return null;
  try {
    return new Intl.NumberFormat("es-AR", { style: "currency", currency: order.currency }).format(amount);
  } catch {
    return null;
  }
}
