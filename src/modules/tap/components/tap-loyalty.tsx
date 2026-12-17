import { useCallback, useEffect, useRef, useState } from "react";
import { CheckIcon, LoaderCircleIcon } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Button } from "@/components/ui/button";
import { salesService } from "@/modules/sales/sales.service";
import type { SaleLoyaltyRequest, SaleLoyaltyStatus, SaleLoyaltySync } from "@/modules/sales/sales.types";
import { watchLoyaltyStatus } from "../loyalty-status";

export function TapLoyalty({ saleId, getToken, onFinish }: {
  saleId?: number;
  getToken: () => Promise<string | null>;
  onFinish: () => void;
}) {
  const [request, setRequest] = useState<SaleLoyaltyRequest | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const [status, setStatus] = useState<SaleLoyaltyStatus | null>(null);
  const [statusError, setStatusError] = useState(false);
  const [syncResult, setSyncResult] = useState<SaleLoyaltySync | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState(false);
  const pending = useRef<AbortController | null>(null);
  const statusPending = useRef<AbortController | null>(null);
  const syncPending = useRef<AbortController | null>(null);
  const syncCompleted = useRef(false);
  const pollingFinished = useRef(false);
  const finished = useRef(false);

  useEffect(() => () => {
    pending.current?.abort();
    syncPending.current?.abort();
  }, []);

  const synchronize = useCallback(async () => {
    if (finished.current || !pollingFinished.current || syncPending.current || syncCompleted.current) return;
    const controller = new AbortController();
    syncPending.current = controller;
    setSyncing(true);
    setSyncError(false);
    try {
      if (!saleId || !Number.isSafeInteger(saleId) || saleId <= 0) throw new Error("Venta no disponible");
      const token = await getToken();
      if (controller.signal.aborted) return;
      const response = await salesService.syncLoyalty(token ?? "", String(saleId), controller.signal);
      if (controller.signal.aborted) return;
      syncCompleted.current = true;
      setSyncResult(response);
    } catch {
      if (!controller.signal.aborted) setSyncError(true);
    } finally {
      if (syncPending.current === controller) syncPending.current = null;
      if (!controller.signal.aborted) setSyncing(false);
    }
  }, [saleId, getToken]);

  useEffect(() => {
    if (!request || !saleId || pollingFinished.current || finished.current) return;
    const controller = new AbortController();
    statusPending.current = controller;
    void watchLoyaltyStatus(String(saleId), getToken, controller.signal, (response) => {
      setStatus(response);
      setStatusError(false);
      if (response.status === "COMPLETED" || response.status === "EXPIRED") {
        pollingFinished.current = true;
      }
      if (response.status === "COMPLETED") void synchronize();
    }, () => setStatusError(true));
    return () => controller.abort();
  }, [request, saleId, getToken, synchronize]);

  async function generateQr() {
    if (finished.current || pending.current || request) return;
    const controller = new AbortController();
    pending.current = controller;
    setLoading(true);
    setError(false);
    try {
      if (!saleId || !Number.isSafeInteger(saleId) || saleId <= 0) throw new Error("Venta no disponible");
      const token = await getToken();
      if (controller.signal.aborted) return;
      const response = await salesService.createLoyalty(token ?? "", String(saleId), controller.signal);
      if (controller.signal.aborted) return;
      if (typeof response.qr_data !== "string" || !response.qr_data.trim()) throw new Error("QR no disponible");
      setRequest(response);
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      if (!controller.signal.aborted) {
        pending.current = null;
        setLoading(false);
      }
    }
  }

  function finish() {
    finished.current = true;
    pending.current?.abort();
    statusPending.current?.abort();
    syncPending.current?.abort();
    onFinish();
  }

  const expires = request?.expires_at ? new Date(request.expires_at) : null;
  return <section className="space-y-4 border-t pt-5" aria-label="Luggo Club">
    {!request && <h3 className="text-xl font-semibold">¿Querés sumar puntos con Luggo Club?</h3>}
    {loading ? <div role="status" className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
      <LoaderCircleIcon className="size-5 motion-safe:animate-spin" aria-hidden="true" />Generando tu QR de Luggo Club...
    </div> : syncing ? <div role="status" className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
      <LoaderCircleIcon className="size-5 motion-safe:animate-spin" aria-hidden="true" />Sincronizando tu cliente de Luggo Club...
    </div> : syncResult ? <div role="status" className="space-y-3 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-emerald-950">
      <CheckIcon className="mx-auto size-8" aria-hidden="true" />
      <h3 className="text-xl font-semibold">¡Puntos acreditados!</h3>
      <p>Sumaste {syncResult.points_earned.toLocaleString("es-AR")} puntos con Luggo Club.</p>
      {status?.customer?.name && <p className="text-sm">Cliente: {status.customer.name}</p>}
    </div> : syncError ? <div className="space-y-3">
      <p role="alert" className="rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">No pudimos sincronizar tu cliente. Tu compra ya está pagada y tus puntos fueron acreditados en Luggo Club. Podés reintentar o finalizar la compra.</p>
      <Button variant="outline" onClick={() => void synchronize()}>Reintentar sincronización</Button>
    </div> : status?.status === "EXPIRED" ? <div role="status" className="space-y-2 rounded-xl border bg-muted/20 p-4">
      <h3 className="text-xl font-semibold">El QR de Luggo Club venció</h3>
      <p className="text-sm">La solicitud de puntos venció. Tu pago sigue acreditado y podés finalizar la compra.</p>
    </div> : request ? <>
      <h3 className="text-xl font-semibold">Sumá puntos con Luggo Club</h3>
      <div className="mx-auto w-full max-w-60 rounded-2xl border bg-white p-3">
        <QRCodeSVG value={request.qr_data} size={240} level="M" marginSize={4} title="QR para sumar puntos con Luggo Club" className="h-auto w-full" />
      </div>
      <p className="text-sm leading-relaxed">Escaneá el QR con tu celular para abrir WhatsApp. Enviá el mensaje que aparece para solicitar los puntos de esta compra.</p>
      {expires && !Number.isNaN(expires.getTime()) && <p className="text-xs text-muted-foreground">QR válido hasta el {expires.toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" })}.</p>}
      <p role="status" className="text-sm text-muted-foreground">{statusError ? "No pudimos consultar tus puntos. Seguimos intentando; tu pago ya está acreditado y podés finalizar cuando quieras." : "Esperando la acreditación de tus puntos..."}</p>
    </> : error ? <p role="alert" className="rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">No pudimos generar el QR de Luggo Club. Tu pago ya está acreditado. Podés reintentar o finalizar la compra.</p> : null}
    {!request && <div className="flex justify-center gap-3">
      <Button onClick={() => void generateQr()} disabled={loading}>{error ? "Reintentar" : "Sí"}</Button>
      <Button variant="outline" onClick={finish}>No</Button>
    </div>}
    <Button variant="ghost" className="w-full" onClick={finish}>Finalizar compra</Button>
  </section>;
}
