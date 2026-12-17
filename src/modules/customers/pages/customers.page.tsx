import { useCallback, useEffect, useState } from "react";
import { EyeIcon, MoreVerticalIcon, XIcon } from "lucide-react";
import { CatalogSearch, ErrorNotice } from "@/components/catalog/catalog-controls";
import { TableFilterSelect, TablePagination } from "@/components/catalog/table-controls";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ProductStatusBadge } from "@/modules/products/components/product-status-badge";
import { ProductsPaginationSkeleton } from "@/modules/products/components/products-table-skeleton";
import { CustomerDetailDialog } from "../components/customer-detail-dialog";
import { CustomerStats } from "../components/customer-stats";
import { CustomersTableColumns, CustomersTableSkeleton } from "../components/customers-table-skeleton";
import { customersService } from "../customers.service";
import type { CustomerStatus } from "../customers.types";
import { useCustomerRequest } from "../use-customer-request";

const PAGE_SIZE = 15;

export default function CustomersPage() {
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<CustomerStatus>("ACTIVE");
  const [search, setSearch] = useState("");
  const [draft, setDraft] = useState("");
  const filtersActive = draft !== "" || status !== "ACTIVE";

  useEffect(() => {
    if (draft.trim() === search) return;
    const timeout = setTimeout(() => { setSearch(draft.trim()); setPage(1); }, 300);
    return () => clearTimeout(timeout);
  }, [draft, search]);

  function clear() { setDraft(""); setSearch(""); setStatus("ACTIVE"); setPage(1); }

  return <section className="flex w-full min-w-0 flex-col gap-4">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-semibold tracking-tight">Clientes</h1><p className="mt-1 text-sm text-muted-foreground">Consultá los clientes de tu negocio y sus datos de contacto.</p></div>
      {filtersActive && <Button type="button" variant="ghost" size="sm" className="h-7 text-xs text-red-400 hover:text-red-300" onClick={clear}><XIcon aria-hidden="true" />Limpiar filtros</Button>}
    </header>
    <CustomerStats />
    <div className="flex min-w-0 flex-col gap-2">
      <div className="relative flex min-w-0 flex-col justify-between gap-3 xl:flex-row xl:items-center">
        <form role="search" className="w-full sm:max-w-sm" onSubmit={(event) => { event.preventDefault(); setSearch(draft.trim()); setPage(1); }}>
          <CatalogSearch value={draft} onChange={setDraft} placeholder="Buscar clientes..." />
        </form>
        <div role="group" aria-label="Filtros de clientes" className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:justify-end">
          <TableFilterSelect label="Filtrar por estado" value={status} onChange={(value) => { setStatus(value as CustomerStatus); setSearch(draft.trim()); setPage(1); }} options={[["ACTIVE", "Activos"], ["INACTIVE", "Inactivos"]]} />
        </div>
      </div>
      <CustomersList key={JSON.stringify([page, status, search])} page={page} status={status} search={search} onPageChange={setPage} />
    </div>
  </section>;
}

function CustomersList({ page, status, search, onPageChange }: {
  page: number; status: CustomerStatus; search: string; onPageChange: (page: number) => void;
}) {
  const load = useCallback((token: string, signal: AbortSignal) => customersService.list(token, { page, limit: PAGE_SIZE, status, search }, signal), [page, status, search]);
  const { data, loading, error, reload } = useCustomerRequest(load);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const pagination = data?.pagination;
  const totalPages = Math.max(1, pagination?.totalPages ?? 1);
  const first = data?.data.length ? (page - 1) * PAGE_SIZE + 1 : 0;
  const last = first ? first + (data?.data.length ?? 0) - 1 : 0;

  return <>
    {error && <ErrorNotice message={error} onRetry={reload} />}
    <div className="overflow-hidden rounded-xl border">
      {loading && <span role="status" className="sr-only">Cargando clientes…</span>}
      <Table aria-label="Clientes del negocio" aria-busy={loading} className="min-w-[800px] table-fixed">
        <CustomersTableColumns />
        <TableHeader className="bg-muted/80"><TableRow className="hover:bg-transparent"><TableHead className="h-11 pl-5">Referencia</TableHead><TableHead>Cliente</TableHead><TableHead>Teléfono</TableHead><TableHead>Estado</TableHead><TableHead className="pr-5 text-right"><span className="sr-only">Acciones</span></TableHead></TableRow></TableHeader>
        <TableBody>
          {loading ? <CustomersTableSkeleton />
          : error ? <TableRow><TableCell colSpan={5} className="h-40 text-center text-muted-foreground">No se pudieron cargar los clientes.</TableCell></TableRow>
          : !data?.data.length ? <TableRow><TableCell colSpan={5} className="h-40 text-center text-muted-foreground">{search ? "No hay clientes que coincidan con los filtros seleccionados." : "No hay clientes para el estado seleccionado."}</TableCell></TableRow>
          : data.data.map((customer) => <TableRow key={customer.id} className="group h-[60px] cursor-pointer focus-within:bg-muted/50" onClick={() => setSelectedId(customer.id)}>
            <TableCell className="py-3 pl-5 font-medium">{customer.external_reference ? `LC-${customer.external_reference}` : "—"}</TableCell>
            <TableCell className="py-3 whitespace-normal break-words"><button type="button" className="rounded-sm text-left font-medium outline-none transition-colors group-hover:text-tertiary focus-visible:ring-2 focus-visible:ring-tertiary focus-visible:ring-offset-4 focus-visible:ring-offset-background" aria-label={`Ver detalle de ${customer.name}`} aria-haspopup="dialog" onClick={(event) => { event.stopPropagation(); setSelectedId(customer.id); }}>{customer.name}</button></TableCell>
            <TableCell className="whitespace-normal break-words text-muted-foreground">{customer.phone || "Sin teléfono"}</TableCell>
            <TableCell><ProductStatusBadge status={customer.status === "ACTIVE" ? "active" : "inactive"} /></TableCell>
            <TableCell className="pr-4 text-right" onClick={(event) => event.stopPropagation()}>
              <DropdownMenu modal={false}><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Acciones de ${customer.name}`}><MoreVerticalIcon className="text-muted-foreground" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end" onCloseAutoFocus={(event) => { if (selectedId) event.preventDefault(); }}>
                  <DropdownMenuItem onSelect={() => setSelectedId(customer.id)}><EyeIcon aria-hidden="true" />Ver detalle</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>)}
        </TableBody>
      </Table>
      {loading ? <ProductsPaginationSkeleton /> : <TablePagination page={page} totalPages={totalPages} canGoBack={!error && page > 1} canGoForward={!error && !!pagination && page < pagination.totalPages} onPageChange={onPageChange} summary={!error && pagination ? `${first}–${last} de ${pagination.total} ${pagination.total === 1 ? "cliente" : "clientes"}` : `Página ${page}`} />}
    </div>
    {selectedId && <CustomerDetailDialog key={selectedId} id={selectedId} onClose={() => setSelectedId(null)} />}
  </>;
}
