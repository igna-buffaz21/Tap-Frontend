import { useState } from "react";
import { Loader2Icon, MoreVerticalIcon, PencilIcon, PlusIcon, PowerIcon, XIcon } from "lucide-react";
import { CatalogSearch, ErrorNotice } from "@/components/catalog/catalog-controls";
import { TableFilterSelect, TablePagination } from "@/components/catalog/table-controls";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCollection } from "@/hooks/use-collection";
import { useCatalogStatus } from "@/hooks/use-catalog-status";
import { ProductStatusBadge } from "@/modules/products/components/product-status-badge";
import { ProductsPaginationSkeleton } from "@/modules/products/components/products-table-skeleton";
import type { Status } from "@/modules/products/products.types";
import { productCategoriesService } from "../product-categories.service";
import type { ProductCategory } from "../product-categories.types";
import { CategoryDialog } from "../components/category-dialog";

const PAGE_SIZE = 15;

export default function CategoriesPage() {
  const categories = useCollection(productCategoriesService.list);
  const status = useCatalogStatus(productCategoriesService.setStatus, categories.upsert);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<Status | "all">("all");
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<{ category?: ProductCategory } | null>(null);
  const [message, setMessage] = useState("");
  const query = search.trim().toLocaleLowerCase("es");
  const rows = categories.items.filter((category) => category.name.toLocaleLowerCase("es").includes(query) && (statusFilter === "all" || category.status === statusFilter));
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const first = rows.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const last = first ? first + visibleRows.length - 1 : 0;
  const filtersActive = search !== "" || statusFilter !== "all";

  return <section className="flex w-full min-w-0 flex-col gap-3">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-semibold tracking-tight">Categorías</h1><p className="mt-1 text-sm text-muted-foreground">Organizá los productos de tu negocio.</p></div>
      <div className="flex items-center gap-2">
        {filtersActive && <Button variant="ghost" size="sm" className="h-7 text-xs text-red-400 hover:text-red-300" onClick={() => { setSearch(""); setStatusFilter("all"); setPage(1); }}><XIcon aria-hidden="true" />Limpiar filtros</Button>}
        <Button disabled={categories.loading || Boolean(categories.error)} onClick={() => { setMessage(""); setDialog({}); }}><PlusIcon aria-hidden="true" />Crear categoría</Button>
      </div>
    </header>
    <div className="flex min-w-0 flex-col justify-between gap-3 xl:flex-row xl:items-center">
      <CatalogSearch value={search} onChange={(value) => { setSearch(value); setPage(1); }} placeholder="Buscar categorías..." />
      <div role="group" aria-label="Filtros de categorías" className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:justify-end">
        <TableFilterSelect label="Filtrar por estado" value={statusFilter} onChange={(value) => { setStatusFilter(value as Status | "all"); setPage(1); }} options={[["all", "Todos los estados"], ["active", "Activa"], ["inactive", "Inactiva"]]} />
      </div>
    </div>
    {categories.error && <ErrorNotice message={categories.error} onRetry={categories.reload} />}
    {status.error && <ErrorNotice message={status.error} />}
    <div className="overflow-hidden rounded-xl border">
      {categories.loading && <span role="status" className="sr-only">Cargando categorías…</span>}
      <Table aria-label="Categorías del negocio" aria-busy={categories.loading} className="min-w-[480px] table-fixed">
        <colgroup><col className="w-[55%]" /><col /><col className="w-14" /></colgroup>
        <TableHeader className="bg-muted/80"><TableRow className="hover:bg-transparent"><TableHead className="h-11 pl-5">Nombre</TableHead><TableHead>Estado</TableHead><TableHead className="pr-5 text-right"><span className="sr-only">Acciones</span></TableHead></TableRow></TableHeader>
        <TableBody>
          {categories.loading ? Array.from({ length: PAGE_SIZE }, (_, index) => <TableRow key={index} aria-hidden="true" className="h-[60px] hover:bg-transparent [&_[data-slot=skeleton]]:motion-reduce:animate-none"><TableCell className="py-3 pl-5"><Skeleton className={`h-5 max-w-full ${index % 2 ? "w-36" : "w-44"}`} /></TableCell><TableCell><Skeleton className="h-5 w-20 max-w-full rounded-full" /></TableCell><TableCell className="pr-4"><Skeleton className="ml-auto size-7 rounded-md" /></TableCell></TableRow>)
          : categories.error ? <TableRow><TableCell colSpan={3} className="h-40 text-center text-muted-foreground">No se pudieron cargar las categorías.</TableCell></TableRow>
          : visibleRows.length === 0 ? <TableRow><TableCell colSpan={3} className="h-40 text-center text-muted-foreground">{categories.items.length ? "No hay categorías que coincidan con los filtros seleccionados." : "Todavía no hay categorías. Creá la primera para organizar tus productos."}</TableCell></TableRow>
          : visibleRows.map((category) => <TableRow key={category.id} className="h-[60px] focus-within:bg-muted/50">
            <TableCell className="py-3 pl-5 font-medium whitespace-normal break-words">{category.name}</TableCell>
            <TableCell><ProductStatusBadge status={category.status} labels={{ active: "Activa", inactive: "Inactiva" }} /></TableCell>
            <TableCell className="pr-4 text-right">
              <DropdownMenu modal={false}><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" disabled={status.pendingId !== null} aria-label={`Acciones de ${category.name}`}>{status.pendingId === category.id ? <Loader2Icon className="animate-spin" /> : <MoreVerticalIcon className="text-muted-foreground" />}</Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end" onCloseAutoFocus={(event) => { if (dialog) event.preventDefault(); }}>
                  <DropdownMenuItem onSelect={() => { setMessage(""); setDialog({ category }); }}><PencilIcon aria-hidden="true" />Editar</DropdownMenuItem>
                  <DropdownMenuItem onSelect={() => { setMessage(""); void status.changeStatus(category); }}><PowerIcon aria-hidden="true" />{category.status === "active" ? "Desactivar" : "Activar"}</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>)}
        </TableBody>
      </Table>
      {categories.loading ? <ProductsPaginationSkeleton /> : <TablePagination page={currentPage} totalPages={totalPages} canGoBack={!categories.error && currentPage > 1} canGoForward={!categories.error && currentPage < totalPages} onPageChange={setPage} summary={categories.error ? "No se pudieron cargar las categorías." : `${first}–${last} de ${rows.length} ${rows.length === 1 ? "categoría" : "categorías"}`} />}
    </div>
    {(message || status.message) && <p role="status" className="text-sm text-muted-foreground">{message || status.message}</p>}
    {dialog && <CategoryDialog category={dialog.category} onClose={() => setDialog(null)} onSaved={(category) => { categories.upsert(category); setMessage(dialog.category ? "Categoría actualizada." : "Categoría creada."); }} />}
  </section>;
}
