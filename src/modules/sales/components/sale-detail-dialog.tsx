import { useCallback } from "react";
import { detailDialogClassName, detailInfoCardClassName } from "@/components/catalog/dialog-styles";
import { SaleDetailSkeleton } from "./sales-skeleton";
import { formatDuration } from "@/modules/analytics/analytics-format";
import { ErrorNotice } from "@/components/catalog/catalog-controls";
import { SaleStatusBadge } from "../components/sale-status-badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { saleDate, saleMoney } from "../sales-format";
import { salesService } from "../sales.service";
import { useSalesRequest } from "../use-sales-request";

export function SaleDetailDialog({ id, onClose }: { id: string; onClose: () => void }) {
  const load = useCallback((token: string, signal: AbortSignal) => salesService.detail(token, id, signal), [id]);
  const { data: sale, loading, error, reload } = useSalesRequest(load);

  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent className={detailDialogClassName}>
      <DialogHeader><DialogTitle>Venta V-{id}</DialogTitle><DialogDescription>Detalle de los productos e importes registrados en la venta.</DialogDescription></DialogHeader>
      {loading ? <SaleDetailSkeleton />
      : error ? <ErrorNotice message={error} onRetry={reload} />
      : sale && <>
        <dl className={detailInfoCardClassName}>
          <div><dt className="text-muted-foreground">Fecha</dt><dd className="mt-1">{saleDate(sale.created_at)}</dd></div>
          <div><dt className="text-muted-foreground">Estado</dt><dd className="mt-1"><SaleStatusBadge status={sale.status} /></dd></div>
          <div className="min-w-0"><dt className="text-muted-foreground">Cliente</dt><dd className="mt-1 break-words">{sale.customer_id === null ? "Sin cliente" : sale.customer_name?.trim() || "Sin cliente"}</dd></div>
          <div><dt className="text-muted-foreground">Duración de la compra</dt><dd className="mt-1 tabular-nums">{sale.duration_seconds == null ? "No disponible" : formatDuration(sale.duration_seconds)}</dd></div>
        </dl>
        <div className="min-w-0 overflow-hidden rounded-xl border">
          <Table aria-label={`Productos de la venta ${id}`}>
            <TableHeader><TableRow><TableHead className="pl-4">Producto</TableHead><TableHead className="text-right">Cantidad</TableHead><TableHead className="text-right">Precio unitario</TableHead><TableHead className="pr-4 text-right">Subtotal</TableHead></TableRow></TableHeader>
            <TableBody>{sale.items.length === 0 ? <TableRow><TableCell colSpan={4} className="py-8 text-center text-muted-foreground">Esta venta no tiene productos.</TableCell></TableRow>
            : sale.items.map((item) => <TableRow key={item.id}><TableCell className="max-w-72 whitespace-normal break-words py-4 pl-4 font-medium">{item.product_name?.trim() || `Producto #${item.product_id}`}</TableCell><TableCell className="text-right tabular-nums">{item.quantity}</TableCell><TableCell className="text-right tabular-nums">{saleMoney.format(item.unit_price)}</TableCell><TableCell className="pr-4 text-right tabular-nums">{saleMoney.format(item.subtotal)}</TableCell></TableRow>)}</TableBody>
          </Table>
        </div>
        <dl className="grid gap-3 rounded-xl bg-muted/30 p-4">
          <div className="flex justify-between gap-4"><dt>Subtotal</dt><dd className="tabular-nums">{saleMoney.format(sale.subtotal)}</dd></div>
          <div className="flex justify-between gap-4"><dt>Descuento</dt><dd className="tabular-nums">{saleMoney.format(sale.discount_amount)}</dd></div>
          <div className="flex justify-between gap-4 border-t pt-3 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{saleMoney.format(sale.total_amount)}</dd></div>
        </dl>
      </>}
      <DialogFooter><Button variant="outline" onClick={onClose}>Cerrar</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
