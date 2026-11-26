import { useCallback, useState } from "react";
import { ErrorNotice } from "@/components/catalog/catalog-controls";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SaleDetailDialog } from "../components/sale-detail-dialog";
import { saleDate, saleMoney, saleStatus } from "../sales-format";
import { salesService } from "../sales.service";
import { useSalesRequest } from "../use-sales-request";

export default function SalesPage() {
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  return <section className="flex w-full min-w-0 flex-col gap-6">
    <div><h1 className="text-2xl font-semibold tracking-tight">Ventas</h1><p className="mt-1 text-sm text-muted-foreground">Consultá las ventas de tu negocio, desde la más reciente.</p></div>
    <div className="flex items-center gap-3">
      <label htmlFor="sales-limit" className="text-sm text-muted-foreground">Ventas por página</label>
      <select id="sales-limit" className="h-9 rounded-md border bg-background px-3 text-sm" value={limit} onChange={(event) => { setLimit(Number(event.target.value)); setPage(1); }}>
        {[10, 25, 50, 100].map((value) => <option key={value} value={value}>{value}</option>)}
      </select>
    </div>
    <SalesList key={`${page}-${limit}`} page={page} limit={limit} onPageChange={setPage} />
  </section>;
}

function SalesList({ page, limit, onPageChange }: { page: number; limit: number; onPageChange: (page: number) => void }) {
  const load = useCallback((token: string, signal: AbortSignal) => salesService.list(token, page, limit, signal), [page, limit]);
  const { data, loading, error, reload } = useSalesRequest(load);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const pagination = data?.pagination;

  return <>
    {error && <ErrorNotice message={error} onRetry={reload} />}
    <div className="overflow-hidden rounded-xl border">
      <Table aria-label="Ventas del negocio" aria-busy={loading}>
        <TableHeader><TableRow><TableHead className="pl-4">Venta</TableHead><TableHead>Fecha</TableHead><TableHead>Sucursal</TableHead><TableHead>Vendedor</TableHead><TableHead>Estado</TableHead><TableHead className="text-right">Total</TableHead><TableHead className="pr-4 text-right">Detalle</TableHead></TableRow></TableHeader>
        <TableBody>
          {loading ? <TableRow><TableCell colSpan={7} className="h-32 text-center text-muted-foreground">Cargando ventas...</TableCell></TableRow>
          : error ? <TableRow><TableCell colSpan={7} className="h-32 text-center text-muted-foreground">No se pudieron cargar las ventas.</TableCell></TableRow>
          : !data?.data.length ? <TableRow><TableCell colSpan={7} className="h-40 text-center text-muted-foreground">{page === 1 ? "Todavía no hay ventas registradas." : "No hay ventas en esta página."}</TableCell></TableRow>
          : data.data.map((sale) => <TableRow key={sale.id}>
            <TableCell className="py-4 pl-4 font-medium">#{sale.id}</TableCell>
            <TableCell>{saleDate(sale.created_at)}</TableCell>
            <TableCell>#{sale.branch_id}</TableCell>
            <TableCell className="max-w-64 whitespace-normal break-words">{sale.created_by_user_name ?? `Usuario #${sale.created_by}`}</TableCell>
            <TableCell><Badge variant="outline">{saleStatus(sale.status)}</Badge></TableCell>
            <TableCell className="text-right tabular-nums">{saleMoney.format(sale.total_amount)}</TableCell>
            <TableCell className="pr-3 text-right"><Button variant="ghost" size="sm" onClick={() => setSelectedId(sale.id)} aria-label={`Ver detalle de venta ${sale.id}`}>Ver detalle</Button></TableCell>
          </TableRow>)}
        </TableBody>
      </Table>
    </div>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <p role="status" className="text-sm text-muted-foreground">{!loading && !error && pagination ? `${pagination.total} ${pagination.total === 1 ? "venta" : "ventas"} · Página ${pagination.page} de ${Math.max(1, pagination.totalPages)}` : `Página ${page}`}</p>
      <div className="flex gap-2"><Button variant="outline" disabled={loading || page <= 1} onClick={() => onPageChange(page - 1)}>Anterior</Button><Button variant="outline" disabled={loading || Boolean(error) || !pagination || pagination.page >= pagination.totalPages} onClick={() => onPageChange(page + 1)}>Siguiente</Button></div>
    </div>
    {selectedId && <SaleDetailDialog key={selectedId} id={selectedId} onClose={() => setSelectedId(null)} />}
  </>;
}
