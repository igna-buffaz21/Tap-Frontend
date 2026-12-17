import { salesService } from "@/modules/sales/sales.service";
import type { SaleLoyaltyStatus } from "@/modules/sales/sales.types";

export const LOYALTY_STATUS_INTERVAL_MS = 500;

function waitForNextStatus(signal: AbortSignal) {
  return new Promise<void>((resolve) => {
    const done = () => { clearTimeout(timer); signal.removeEventListener("abort", done); resolve(); };
    const timer = setTimeout(done, LOYALTY_STATUS_INTERVAL_MS);
    signal.addEventListener("abort", done, { once: true });
    if (signal.aborted) done();
  });
}

export async function watchLoyaltyStatus(
  saleId: string,
  getToken: () => Promise<string | null>,
  signal: AbortSignal,
  onStatus: (status: SaleLoyaltyStatus) => void,
  onError: () => void,
) {
  while (!signal.aborted) {
    try {
      const token = await getToken();
      if (signal.aborted) return;
      const status = await salesService.loyaltyStatus(token ?? "", saleId, signal);
      if (signal.aborted) return;
      onStatus(status);
      if (status.status === "COMPLETED" || status.status === "EXPIRED") return;
    } catch {
      if (signal.aborted) return;
      onError();
    }
    // Wait for the previous request before scheduling another one to avoid overlap.
    await waitForNextStatus(signal);
  }
}
