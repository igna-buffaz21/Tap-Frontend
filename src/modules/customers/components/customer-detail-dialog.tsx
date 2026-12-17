import { useCallback } from "react";
import { ErrorNotice } from "@/components/catalog/catalog-controls";
import { detailDialogClassName, detailInfoCardClassName, detailSummaryCardClassName } from "@/components/catalog/dialog-styles";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductStatusBadge } from "@/modules/products/components/product-status-badge";
import { customersService } from "../customers.service";
import { useCustomerRequest } from "../use-customer-request";

const dateTime = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });
function customerDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateTime.format(date);
}

function CustomerDetailSkeleton() {
  return <div role="status" aria-label="Cargando detalle del cliente" className="grid gap-4 [&_[data-slot=skeleton]]:motion-reduce:animate-none">
    <span className="sr-only">Cargando datos y saldo de puntos…</span>
    <div aria-hidden="true" className={detailInfoCardClassName}>{[0, 1].map((item) => <div key={item}><Skeleton className="h-5 w-20" /><Skeleton className="mt-1 h-5 w-44 max-w-full" /></div>)}</div>
    <div aria-hidden="true" className={detailSummaryCardClassName}><div className="flex items-center justify-between gap-4"><Skeleton className="h-5 w-36 max-w-[50%]" /><Skeleton className="h-6 w-28 max-w-[40%]" /></div><Skeleton className="mt-1 h-8 w-40 max-w-full" /></div>
    <div aria-hidden="true" className={detailInfoCardClassName}>{[0, 1, 2, 3].map((item) => <div key={item}><Skeleton className="h-5 w-28" /><Skeleton className="mt-1 h-5 w-36 max-w-full" /></div>)}</div>
  </div>;
}

export function CustomerDetailDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const load = useCallback((token: string, signal: AbortSignal) => customersService.detail(token, id, signal), [id]);
  const { data: customer, loading, error, reload } = useCustomerRequest(load);

  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent className={detailDialogClassName}>
      <DialogHeader><DialogTitle>Detalle del cliente</DialogTitle><DialogDescription>Datos de contacto y saldo de puntos en Luggo Club.</DialogDescription></DialogHeader>
      {loading ? <CustomerDetailSkeleton />
      : error ? <ErrorNotice message={error} onRetry={reload} />
      : customer && <div className="grid min-w-0 gap-4">
        <dl className={detailInfoCardClassName}>
          <div className="min-w-0"><dt className="text-muted-foreground">Nombre</dt><dd className="mt-1 break-words">{customer.name}</dd></div>
          <div className="min-w-0"><dt className="text-muted-foreground">Teléfono</dt><dd className="mt-1 break-words tabular-nums">{customer.phone || "Sin teléfono"}</dd></div>
        </dl>
        <div className={detailSummaryCardClassName}>
          <div className="flex items-center justify-between gap-4">
            <h3 className="font-medium text-muted-foreground">Saldo de puntos</h3>
            <img src="/logo4.svg" alt="Luggo Club" width={1681} height={358} className="h-auto w-28 max-w-[40%] object-contain" />
          </div>
          <p className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1"><span className="text-2xl font-semibold tracking-tight tabular-nums">{customer.balance.toLocaleString("es-AR")}</span><span className="text-sm text-muted-foreground">puntos</span></p>
        </div>
        <dl className={detailInfoCardClassName}>
          <div className="min-w-0"><dt className="text-muted-foreground">Email</dt><dd className="mt-1 break-words">{customer.email || "Sin email"}</dd></div>
          <div><dt className="text-muted-foreground">Estado</dt><dd className="mt-1"><ProductStatusBadge status={customer.status === "ACTIVE" ? "active" : "inactive"} /></dd></div>
          <div className="min-w-0"><dt className="text-muted-foreground">Referencia de Luggo Club</dt><dd className="mt-1 break-words">{customer.external_reference ? `LC-${customer.external_reference}` : "Sin referencia"}</dd></div>
          <div><dt className="text-muted-foreground">Fecha de registro</dt><dd className="mt-1">{customerDate(customer.created_at)}</dd></div>
        </dl>
      </div>}
      <DialogFooter><Button variant="outline" onClick={onClose}>Cerrar</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
