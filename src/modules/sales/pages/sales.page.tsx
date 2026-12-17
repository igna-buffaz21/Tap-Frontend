import { useCallback, useState } from "react";
import { TablePagination } from "@/components/catalog/table-controls";
import { ErrorNotice } from "@/components/catalog/catalog-controls";
import { SaleStatusBadge } from "../components/sale-status-badge";
import { SalesListSkeleton, SalesTableColumns } from "../components/sales-skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { SaleDetailDialog } from "../components/sale-detail-dialog";
import { saleDate, saleMoney } from "../sales-format";
import { SalesFilters } from "../components/sales-filters";
import type { SalesFilters as FilterValues } from "../sales.types";
import { salesService } from "../sales.service";
import { useSalesRequest } from "../use-sales-request";

export default function SalesPage() {
  const [page, setPage] = useState(1);
  const limit = 15;
  const [filters, setFilters] = useState<FilterValues>({});
  return <section className="flex w-full min-w-0 flex-col gap-4">
    <header className="flex min-w-0 flex-col gap-3 xl:flex-row xl:items-end xl:justify-between xl:gap-6">
      <div className="shrink-0"><h1 className="text-2xl font-semibold tracking-tight">Ventas</h1><p className="mt-1 text-sm text-muted-foreground">Consultá las ventas de tu negocio, desde la más reciente.</p></div>
      <SalesFilters value={filters} onChange={(next) => { setFilters(next); setPage(1); }} />
    </header>
    <SalesList key={JSON.stringify([page, filters])} page={page} limit={limit} filters={filters} onPageChange={setPage} />
  </section>;
}

function SalesList({ page, limit, filters, onPageChange }: { page: number; limit: number; filters: FilterValues; onPageChange: (page: number) => void }) {
  const load = useCallback((token: string, signal: AbortSignal) => salesService.list(token, page, limit, signal, filters), [page, limit, filters]);
  const { data, loading, error, reload } = useSalesRequest(load);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const pagination = data?.pagination;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const canGoBack = !loading && page > 1;
  const canGoForward = !loading && !error && !!pagination && pagination.page < pagination.totalPages;
  const first = data?.data.length ? (page - 1) * limit + 1 : 0;
  const last = data?.data.length ? first + data.data.length - 1 : 0;

  if (loading) return <SalesListSkeleton rows={limit} />;

  return <>
    {error && <ErrorNotice message={error} onRetry={reload} />}
    <div className="overflow-hidden rounded-xl border">
      <Table aria-label="Ventas del negocio" className="min-w-[560px] table-fixed">
        <SalesTableColumns />
        <TableHeader className="bg-muted/80"><TableRow className="hover:bg-transparent"><TableHead className="h-11 pl-5">Referencia</TableHead><TableHead>Fecha</TableHead><TableHead>Estado</TableHead><TableHead className="pr-5 text-right">Total</TableHead></TableRow></TableHeader>
        <TableBody>
          {error ? <TableRow><TableCell colSpan={4} className="h-40 text-center text-muted-foreground">No se pudieron cargar las ventas.</TableCell></TableRow>
          : !data?.data.length ? <TableRow><TableCell colSpan={4} className="h-40 text-center text-muted-foreground">{Object.values(filters).some((value) => value !== undefined) ? "No hay ventas que coincidan con los filtros seleccionados." : page === 1 ? "Todavía no hay ventas registradas." : "No hay ventas en esta página."}</TableCell></TableRow>
          : data.data.map((sale) => {
            return <TableRow key={sale.id} className="group cursor-pointer focus-within:bg-muted/50" onClick={() => setSelectedId(sale.id)}>
              <TableCell className="py-4 pl-5 font-medium"><button type="button" className="rounded-sm text-left outline-none transition-colors group-hover:text-tertiary focus-visible:ring-2 focus-visible:ring-tertiary focus-visible:ring-offset-4 focus-visible:ring-offset-background" aria-label={`Ver detalle de venta V-${sale.id}`} aria-haspopup="dialog" onClick={(event) => { event.stopPropagation(); setSelectedId(sale.id); }}>V-{sale.id}</button></TableCell>
              <TableCell className="text-muted-foreground">{saleDate(sale.created_at)}</TableCell>
              <TableCell><SaleStatusBadge status={sale.status} /></TableCell>
              <TableCell className="pr-5 text-right font-medium tabular-nums">{saleMoney.format(sale.total_amount)}</TableCell>
            </TableRow>;
          })}
        </TableBody>
      </Table>
      <TablePagination page={page} totalPages={totalPages} canGoBack={canGoBack} canGoForward={canGoForward} onPageChange={onPageChange} summary={!error && pagination ? `${first}–${last} de ${pagination.total} ${pagination.total === 1 ? "venta" : "ventas"}` : `Página ${page}`} />
    </div>
    {selectedId && <SaleDetailDialog key={selectedId} id={selectedId} onClose={() => setSelectedId(null)} />}
  </>;
}
