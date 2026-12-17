import { useState } from "react";
import { MoreVerticalIcon, PencilIcon, PlusIcon, ScanLineIcon, XIcon } from "lucide-react";
import { ErrorNotice } from "@/components/catalog/catalog-controls";
import { TablePagination } from "@/components/catalog/table-controls";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useCollection } from "@/hooks/use-collection";
import { productCategoriesService } from "@/modules/product-categories/product-categories.service";
import { productsService } from "../products.service";
import type { Product } from "../products.types";
import { emptyProductFilters, filterProducts, productMoney, type ProductFilters } from "../products-view";
import { ProductDialog } from "../components/product-dialog";
import { ProductFiltersBar } from "../components/product-filters";
import { ProductStatusBadge } from "../components/product-status-badge";
import { ProductsPaginationSkeleton, ProductsTableColumns, ProductsTableSkeleton } from "../components/products-table-skeleton";
import { IdentifyProductDialog } from "../components/identify-product-dialog";
import type { EpcTag } from "@/modules/esp32/esp32.types";

const PAGE_SIZE = 15;

export default function ProductsPage() {
  const products = useCollection(productsService.list);
  const categories = useCollection(productCategoriesService.list);
  const [filters, setFilters] = useState<ProductFilters>({ ...emptyProductFilters });
  const [page, setPage] = useState(1);
  const [dialog, setDialog] = useState<{ product?: Product } | null>(null);
  const [message, setMessage] = useState("");
  const [identifyingProduct, setIdentifyingProduct] = useState<Product | null>(null);
  const [lastRead, setLastRead] = useState<{ productName: string; tag: EpcTag } | null>(null);
  const categoryNames = new Map(categories.items.map((category) => [category.id, category.name]));
  const rows = filterProducts(products.items, filters, categoryNames);
  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const visibleRows = rows.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const first = rows.length ? (currentPage - 1) * PAGE_SIZE + 1 : 0;
  const last = first ? first + visibleRows.length - 1 : 0;
  const loading = products.loading || categories.loading;
  const filtersActive = Object.entries(filters).some(([key, value]) => value !== emptyProductFilters[key as keyof ProductFilters]);
  const actionsDisabled = categories.loading || Boolean(categories.error);
  const categoryName = (product: Product) => product.category_id === null ? "Sin categoría" : categoryNames.get(product.category_id) ?? `Categoría #${product.category_id}`;

  return <section className="flex w-full min-w-0 flex-col gap-3">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="text-2xl font-semibold tracking-tight">Productos</h1><p className="mt-1 text-sm text-muted-foreground">Administrá el catálogo y los precios de tu negocio.</p></div>
      <div className="flex items-center gap-2">
        {filtersActive && <Button variant="ghost" size="sm" className="h-7 text-xs text-red-400 hover:text-red-300" onClick={() => { setFilters({ ...emptyProductFilters }); setPage(1); }}><XIcon aria-hidden="true" />Limpiar filtros</Button>}
        <Button onClick={() => { setMessage(""); setDialog({}); }} disabled={loading || Boolean(products.error) || Boolean(categories.error)}><PlusIcon aria-hidden="true" />Crear producto</Button>
      </div>
    </header>
    <ProductFiltersBar value={filters} onChange={(next) => { setFilters(next); setPage(1); }} categories={categories.items} />
    {products.error && <ErrorNotice message={products.error} onRetry={products.reload} />}
    {categories.error && <ErrorNotice message={`No se pudieron cargar las categorías. ${categories.error}`} onRetry={categories.reload} />}
    <div className="overflow-hidden rounded-xl border">
      {loading && <span role="status" className="sr-only">Cargando productos…</span>}
      <Table aria-label="Productos del negocio" aria-busy={loading} className="min-w-[880px] table-fixed">
        <ProductsTableColumns />
        <TableHeader className="bg-muted/80"><TableRow className="hover:bg-transparent"><TableHead className="h-11 pl-5">Producto</TableHead><TableHead className="text-left">Categoría</TableHead><TableHead className="text-left">Costo</TableHead><TableHead className="text-left">Venta</TableHead><TableHead className="text-left">Estado</TableHead><TableHead className="pr-5 text-right"><span className="sr-only">Acciones</span></TableHead></TableRow></TableHeader>
        <TableBody>
          {loading ? <ProductsTableSkeleton />
          : products.error ? <TableRow><TableCell colSpan={6} className="h-40 text-center text-muted-foreground">No se pudieron cargar los productos.</TableCell></TableRow>
          : visibleRows.length === 0 ? <TableRow><TableCell colSpan={6} className="h-40 text-center text-muted-foreground">{products.items.length ? "No hay productos que coincidan con los filtros seleccionados." : "Todavía no hay productos. Creá el primero para comenzar."}</TableCell></TableRow>
          : visibleRows.map((product) => <TableRow key={product.id} className="h-[60px] focus-within:bg-muted/50">
            <TableCell className="py-3 pl-5 whitespace-normal break-words"><p className="font-medium">{product.name}</p>{product.sku && <p className="mt-0.5 text-xs text-muted-foreground">{product.sku}</p>}</TableCell>
            <TableCell className="text-left whitespace-normal break-words text-muted-foreground">{categoryName(product)}</TableCell>
            <TableCell className="text-left tabular-nums">{product.cost_price === null ? "—" : productMoney.format(product.cost_price)}</TableCell>
            <TableCell className="text-left font-medium tabular-nums">{product.sale_price === null ? "—" : productMoney.format(product.sale_price)}</TableCell>
            <TableCell className="text-left"><ProductStatusBadge status={product.status} /></TableCell>
            <TableCell className="pr-4 text-right" onClick={(event) => event.stopPropagation()}>
              <DropdownMenu modal={false}><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={`Acciones de ${product.name}`}><MoreVerticalIcon className="text-muted-foreground" /></Button></DropdownMenuTrigger>
                <DropdownMenuContent align="end" onClick={(event) => event.stopPropagation()} onCloseAutoFocus={(event) => { if (dialog || identifyingProduct) event.preventDefault(); }}>
                  <DropdownMenuItem disabled={actionsDisabled} onSelect={() => { setMessage(""); setDialog({ product }); }}><PencilIcon aria-hidden="true" />Editar</DropdownMenuItem>
                  <DropdownMenuItem disabled={actionsDisabled} onSelect={() => { setLastRead(null); setMessage(""); setIdentifyingProduct(product); }}><ScanLineIcon aria-hidden="true" />Identificar</DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </TableCell>
          </TableRow>)}
        </TableBody>
      </Table>
      {loading ? <ProductsPaginationSkeleton /> : <TablePagination page={currentPage} totalPages={totalPages} canGoBack={!products.error && currentPage > 1} canGoForward={!products.error && currentPage < totalPages} onPageChange={setPage} summary={products.error ? "No se pudieron cargar los productos." : `${first}–${last} de ${rows.length} ${rows.length === 1 ? "producto" : "productos"}`} />}
    </div>
    {message && <p role="status" className="text-sm text-muted-foreground">{message}</p>}
    {lastRead && <div role="status" className="space-y-2 rounded-xl border border-emerald-900 bg-emerald-950 p-4">
      <p className="text-sm font-medium">Etiqueta asignada a {lastRead.productName}</p><code className="block break-all text-sm">{lastRead.tag.epc}</code><p className="text-xs text-muted-foreground">Identificador RFID UHF guardado correctamente.</p>
    </div>}
    {identifyingProduct && <IdentifyProductDialog product={identifyingProduct} onClose={() => setIdentifyingProduct(null)} onAssigned={(tag) => setLastRead({ productName: identifyingProduct.name, tag })} />}
    {dialog && <ProductDialog product={dialog.product} categories={categories.items} onClose={() => setDialog(null)} onSaved={(product) => { products.upsert(product); setMessage(dialog.product ? "Producto actualizado." : "Producto creado."); }} />}
  </section>;
}
