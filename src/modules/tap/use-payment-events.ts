import { useAuth } from "@clerk/react";
import { useEffect, useState } from "react";
import type { TapPaymentUpdate } from "@/modules/esp32/esp32.types";
import { watchPaymentEvents, type PaymentConnection } from "./payment.events";

export function usePaymentEvents(id?: string) {
  const { getToken } = useAuth();
  const [update, setUpdate] = useState<TapPaymentUpdate | null>(null);
  const [connection, setConnection] = useState<PaymentConnection>("connecting");
  useEffect(() => {
    if (!id) return;
    const controller = new AbortController();
    void watchPaymentEvents(id, getToken, controller.signal, setUpdate, setConnection);
    return () => controller.abort();
  }, [id, getToken]);
  return { update: update?.id === id ? update : null, connection };
}
