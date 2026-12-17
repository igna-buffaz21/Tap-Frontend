import { Link } from "react-router-dom";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FormEvent,
} from "react";
import {
  ArchiveIcon,
  ArrowLeftIcon,
  FileDownIcon,
  LoaderCircleIcon,
  PackageIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
} from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { APP_ROUTES } from "@/config/app.routes";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { useSessionScope } from "@/modules/stock/use-stock-scope";

import { useStockService } from "../use-stock-service";
import type {
  CreateProductDto,
  Product,
  ProductCategory,
  ProductStatus,
  ProductStock,
  ProductUnit,
  UpdateProductDto,
} from "../stock.types";

const unitOptions: { value: ProductUnit; label: string }[] = [
  { value: "unit", label: "Unidad" },
  { value: "kg", label: "Kilogramo" },
  { value: "g", label: "Gramo" },
  { value: "l", label: "Litro" },
  { value: "ml", label: "Mililitro" },
  { value: "box", label: "Caja" },
  { value: "pack", label: "Pack" },
];

type ProductStatusFilter = "all" | "active" | "inactive";

type ProductForm = {
  categoryId: string;
  name: string;
  unit: ProductUnit;
  costPrice: string;
  salePrice: string;
  minimumQuantity: string;
};

type EditProductForm = {
  categoryId: string;
  name: string;
  unit: ProductUnit;
  costPrice: string;
  salePrice: string;
};

type ProductRow = {
  product: Product;
  category: ProductCategory | null;
  quantity: number;
  minimumQuantity: number;
};

const emptyProductForm: ProductForm = {
  categoryId: "",
  name: "",
  unit: "unit",
  costPrice: "",
  salePrice: "",
  minimumQuantity: "",
};

const emptyEditProductForm: EditProductForm = {
  categoryId: "",
  name: "",
  unit: "unit",
  costPrice: "",
  salePrice: "",
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 2,
  }).format(value);
}

function formatCurrency(value: number) {
  return new Intl.NumberFormat("es-AR", {
    style: "currency",
    currency: "ARS",
    maximumFractionDigits: 2,
  }).format(value);
}

function getUnitLabel(unit: ProductUnit) {
  return unitOptions.find((item) => item.value === unit)?.label ?? unit;
}

function getUnitAbbreviation(unit: ProductUnit) {
  const labels: Record<ProductUnit, string> = {
    unit: "un.",
    kg: "kg",
    g: "g",
    l: "l",
    ml: "ml",
    box: "cajas",
    pack: "packs",
  };

  return labels[unit];
}

function TableSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton className="h-12 w-full" key={index} />
      ))}
    </div>
  );
}

export default function ProductsPage() {
  const stockService = useStockService();
  const isMobile = useIsMobile();
  const {
    branchId,
    isLoading: isScopeLoading,
    missingScopeMessage,
  } = useSessionScope();
  const [detailSelection, setDetailSelection] = useState<{ productId: number; branchId: number } | null>(null);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stocks, setStocks] = useState<ProductStock[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<ProductStatusFilter>("active");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] =
    useState<ProductForm>(emptyProductForm);
  const [createError, setCreateError] = useState<string | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editForm, setEditForm] =
    useState<EditProductForm>(emptyEditProductForm);
  const [editError, setEditError] = useState<string | null>(null);
  const [isSavingEdit, setIsSavingEdit] = useState(false);
  const [statusProductId, setStatusProductId] = useState<number | null>(null);
  const [productToDeactivate, setProductToDeactivate] =
    useState<Product | null>(null);

  const loadProductsData = useCallback(async (scopedBranchId: number) => {
    await Promise.resolve();

    try {
      setIsLoading(true);
      setError(null);

      const [categoriesData, productsData, stocksData] = await Promise.all([
        stockService.getCategories(),
        stockService.getProducts(),
        stockService.getProductStocks({ branchId: scopedBranchId }),
      ]);

      setCategories(categoriesData);
      setProducts(productsData);
      setStocks(stocksData);
    } catch (err) {
      console.error("Error cargando productos:", err);
      setError("No pudimos cargar los productos.");
    } finally {
      setIsLoading(false);
    }
  }, [stockService]);

  useEffect(() => {
    if (isScopeLoading || !branchId) return;

    const timeoutId = window.setTimeout(() => {
      void loadProductsData(branchId);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [branchId, isScopeLoading, loadProductsData]);

  const activeCategories = useMemo(
    () => categories.filter((category) => category.status === "active"),
    [categories]
  );

  const categoryById = useMemo(() => {
    return categories.reduce<Record<number, ProductCategory>>(
      (accumulator, category) => {
        accumulator[category.id] = category;
        return accumulator;
      },
      {}
    );
  }, [categories]);

  const stockByProductId = useMemo(() => {
    return stocks.reduce<Record<number, ProductStock>>((accumulator, stock) => {
      accumulator[stock.productId] = stock;
      return accumulator;
    }, {});
  }, [stocks]);

  const rows = useMemo<ProductRow[]>(() => {
    return products.map((product) => {
      const stock = stockByProductId[product.id] ?? null;

      return {
        product,
        category: categoryById[product.categoryId] ?? null,
        quantity: stock?.quantity ?? 0,
        minimumQuantity: stock?.minimumQuantity ?? 0,
      };
    });
  }, [categoryById, products, stockByProductId]);

  const detailRow = detailSelection?.branchId === branchId
    ? rows.find((row) => row.product.id === detailSelection.productId)
    : undefined;

  const filteredRows = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return rows.filter((row) => {
      const matchesSearch =
        !normalizedSearch ||
        row.product.name.toLowerCase().includes(normalizedSearch) ||
        row.category?.name.toLowerCase().includes(normalizedSearch);
      const matchesStatus =
        statusFilter === "all" || row.product.status === statusFilter;
      const matchesCategory =
        categoryFilter === "all" ||
        String(row.product.categoryId) === categoryFilter;

      return matchesSearch && matchesStatus && matchesCategory;
    });
  }, [categoryFilter, rows, search, statusFilter]);

  async function exportProductsPdf() {
    if (isExporting || isLoading || isScopeLoading || !branchId || error || filteredRows.length === 0) return;

    setIsExporting(true);
    try {
      const { createProductsPdf } = await import("../productsPdf");
      const pdf = createProductsPdf(filteredRows.map((row) => row.product), categories);
      await pdf.save("productos.pdf", { returnPromise: true });
    } catch (err) {
      console.error("Error exportando productos:", err);
      toast.error("No pudimos exportar los productos a PDF.");
    } finally {
      setIsExporting(false);
    }
  }

  function closeCreateDialog(open: boolean) {
    setIsCreateOpen(open);

    if (open) return;

    setCreateForm(emptyProductForm);
    setCreateError(null);
  }

  function openEditDialog(product: Product) {
    setEditingProduct(product);
    setEditForm({
      categoryId: String(product.categoryId),
      name: product.name,
      unit: product.unit,
      costPrice: product.costPrice > 0 ? String(product.costPrice) : "",
      salePrice: product.salePrice > 0 ? String(product.salePrice) : "",
    });
    setEditError(null);
  }

  function closeEditDialog(open: boolean) {
    if (open) return;

    setEditingProduct(null);
    setEditForm(emptyEditProductForm);
    setEditError(null);
  }

  function parseOptionalPositiveValue(value: string) {
    if (value.trim() === "") return undefined;

    const numericValue = Number(value);

    return Number.isFinite(numericValue) && numericValue >= 0
      ? numericValue
      : null;
  }

  async function handleCreateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!branchId) return;

    const categoryId = Number(createForm.categoryId);

    if (!categoryId) {
      setCreateError("Selecciona una categoria para el producto.");
      return;
    }

    const costPrice = parseOptionalPositiveValue(createForm.costPrice);
    const salePrice = parseOptionalPositiveValue(createForm.salePrice);
    const minimumQuantity = parseOptionalPositiveValue(
      createForm.minimumQuantity
    );

    if (
      costPrice === null ||
      salePrice === null ||
      minimumQuantity === null
    ) {
      setCreateError("Ingresa valores validos para el producto.");
      return;
    }

    try {
      setIsCreating(true);
      setCreateError(null);

      const payload: CreateProductDto = {
        category_id: categoryId,
        name: createForm.name.trim(),
        description: "",
        sku: "",
        unit: createForm.unit,
        branch_id: branchId,
        status: "active",
      };

      if (costPrice !== undefined) payload.cost_price = costPrice;
      if (salePrice !== undefined) payload.sale_price = salePrice;
      if (minimumQuantity !== undefined) {
        payload.minimum_quantity = minimumQuantity;
      }

      await stockService.createProduct(payload);
      setIsCreateOpen(false);
      setCreateForm(emptyProductForm);
      await loadProductsData(branchId);
      toast.success("Producto creado.");
    } catch (err) {
      console.error("Error creando producto:", err);
      setCreateError("No pudimos crear el producto.");
    } finally {
      setIsCreating(false);
    }
  }

  async function handleEditProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingProduct || !branchId) return;

    const categoryId = Number(editForm.categoryId);

    if (!categoryId) {
      setEditError("Selecciona una categoria para el producto.");
      return;
    }

    const costPrice = parseOptionalPositiveValue(editForm.costPrice);
    const salePrice = parseOptionalPositiveValue(editForm.salePrice);

    if (costPrice === null || salePrice === null) {
      setEditError("Ingresa valores validos para el producto.");
      return;
    }

    try {
      setIsSavingEdit(true);
      setEditError(null);

      const payload: UpdateProductDto = {
        category_id: categoryId,
        name: editForm.name.trim(),
        description: editingProduct.description,
        sku: editingProduct.sku,
        unit: editForm.unit,
      };

      if (costPrice !== undefined) payload.cost_price = costPrice;
      if (salePrice !== undefined) payload.sale_price = salePrice;

      await stockService.updateProduct(editingProduct.id, payload);
      setEditingProduct(null);
      setEditForm(emptyEditProductForm);
      await loadProductsData(branchId);
      toast.success("Producto actualizado.");
    } catch (err) {
      console.error("Error actualizando producto:", err);
      setEditError("No pudimos actualizar el producto.");
    } finally {
      setIsSavingEdit(false);
    }
  }

  async function handleStatusChange(product: Product, nextStatus: ProductStatus) {
    if (!branchId) return;

    try {
      setStatusProductId(product.id);

      await stockService.updateProductStatus(product.id, nextStatus);
      await loadProductsData(branchId);
      toast.success(
        nextStatus === "active" ? "Producto reactivado." : "Producto dado de baja."
      );
    } catch (err) {
      console.error("Error cambiando estado de producto:", err);
      toast.error("No pudimos cambiar el estado del producto.");
    } finally {
      setStatusProductId(null);
    }
  }

  function closeDeactivateDialog(open: boolean) {
    if (open) return;

    setProductToDeactivate(null);
  }

  async function confirmDeactivateProduct() {
    if (!productToDeactivate) return;

    await handleStatusChange(productToDeactivate, "inactive");
    setProductToDeactivate(null);
  }

  return (
    <section className={cn("flex flex-col gap-5", isMobile && "mx-auto w-full max-w-md pb-20")}>
      <Button className="h-10 w-fit px-4 text-base md:hidden" variant="outline" asChild>
        <Link to={APP_ROUTES.panel.stock}>
          <ArrowLeftIcon />
          Volver
        </Link>
      </Button>
      <div>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground dark:text-white">
          Productos
        </h1>
        <p className="mt-1 hidden text-base text-muted-foreground md:block">
          Alta, baja y edicion de productos del negocio.
        </p>
      </div>

      {!branchId && !isScopeLoading && (
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-base text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
          {missingScopeMessage}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-base text-red-950 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200">
          {error}
        </div>
      )}

      <div className={cn(isMobile ? "-mx-4" : "rounded-lg border border-tertiary/15 bg-white shadow-sm dark:bg-card")}>
        <div className="flex flex-col gap-4 border-b border-tertiary/15 p-4">
          <div className="hidden flex-col gap-3 md:flex lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-foreground dark:text-white">
                Listado de productos
              </h2>
              <p className="text-sm text-muted-foreground">
                Informacion principal y estado operativo de cada producto.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                className="h-11 bg-tertiary px-4 text-base text-white hover:bg-tertiary-deep"
                type="button"
                onClick={() => setIsCreateOpen(true)}
                disabled={!branchId || isScopeLoading}
              >
                <PlusIcon />
                Crear producto
              </Button>
              <Button
                className="h-11 px-4 text-base"
                type="button"
                variant="outline"
                onClick={() => void exportProductsPdf()}
                disabled={!branchId || isScopeLoading || isLoading || isExporting || Boolean(error) || filteredRows.length === 0}
              >
                {isExporting ? <LoaderCircleIcon className="animate-spin" /> : <FileDownIcon />}
                {isExporting ? "Exportando…" : "Exportar a PDF"}
              </Button>
            </div>
          </div>

          <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative w-full xl:max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-11 pl-9 text-base"
                placeholder="Buscar por nombre o categoria"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <Select
                value={statusFilter}
                onValueChange={(value) =>
                  setStatusFilter(value as ProductStatusFilter)
                }
              >
                <SelectTrigger className="hidden h-11 w-full py-0 text-base data-[size=default]:h-11 sm:w-40 md:flex">
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">Activos</SelectItem>
                  <SelectItem value="inactive">Dados de baja</SelectItem>
                  <SelectItem value="all">Todos</SelectItem>
                </SelectContent>
              </Select>

              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="h-11 w-full py-0 text-base data-[size=default]:h-11 sm:w-48">
                  <SelectValue placeholder="Categoria" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las categorias</SelectItem>
                  {categories.map((category) => (
                    <SelectItem value={String(category.id)} key={category.id}>
                      {category.name || `Categoria #${category.id}`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
        </div>

        {isLoading || isScopeLoading ? (
          isMobile ? (
            <div className="divide-y divide-tertiary/15 border-y border-tertiary/15 dark:divide-white/10 dark:border-white/10">
              {Array.from({ length: 6 }, (_, index) => (
                <div className="space-y-2 px-4 py-5" key={index}>
                  <Skeleton className="h-5 w-36" />
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-4 w-48" />
                </div>
              ))}
            </div>
          ) : <TableSkeleton />
        ) : filteredRows.length > 0 ? isMobile ? (
          <div className="divide-y divide-tertiary/15 border-y border-tertiary/15 dark:divide-white/10 dark:border-white/10">
            {filteredRows.map((row) => (
              <button
                className="flex w-full items-center gap-3 px-4 py-5 text-left outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:opacity-70"
                key={row.product.id}
                type="button"
                onClick={() => {
                  if (branchId) setDetailSelection({ productId: row.product.id, branchId });
                }}
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary" aria-hidden="true">
                  <PackageIcon className="size-6" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="truncate text-base leading-6 font-medium text-foreground dark:text-white">{row.product.name || `Producto #${row.product.id}`}</p>
                  <p className="truncate text-sm leading-6 text-muted-foreground">{row.category?.name ?? `Categoria #${row.product.categoryId}`}</p>
                  <p className="text-sm leading-6 text-muted-foreground">Stock: {formatNumber(row.quantity)} {getUnitAbbreviation(row.product.unit)}</p>
                  <p className="text-sm leading-6 font-medium tabular-nums">Precio: {formatCurrency(row.product.salePrice)}</p>
                </div>
                <span className="shrink-0 text-sm font-bold tracking-wide text-tertiary">VER</span>
              </button>
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>Precio venta</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Precio costo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="w-32 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.map((row) => (
                <TableRow key={row.product.id}>
                  <TableCell>
                    <p className="font-medium text-foreground dark:text-white">
                      {row.product.name || `Producto #${row.product.id}`}
                    </p>
                  </TableCell>
                  <TableCell className="font-bold">{formatCurrency(row.product.salePrice)}</TableCell>
                  <TableCell>
                    {row.category?.name ?? `Categoria #${row.product.categoryId}`}
                  </TableCell>
                  <TableCell>
                    {formatNumber(row.quantity)}{" "}
                    {getUnitAbbreviation(row.product.unit)}
                  </TableCell>
                  <TableCell>{formatCurrency(row.product.costPrice)}</TableCell>
                  <TableCell>
                    {row.product.status === "active" ? (
                      <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                        Activo
                      </Badge>
                    ) : (
                      <Badge className="border-slate-200 bg-slate-50 text-slate-700 dark:border-slate-900/70 dark:bg-slate-950/40 dark:text-slate-200">
                        Baja
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        aria-label="Editar producto"
                        size="icon"
                        type="button"
                        variant="ghost"
                        onClick={() => openEditDialog(row.product)}
                      >
                        <PencilIcon className="size-4" />
                      </Button>
                      <Button
                        aria-label={
                          row.product.status === "active"
                            ? "Dar de baja"
                            : "Reactivar"
                        }
                        size="icon"
                        type="button"
                        variant={
                          row.product.status === "active"
                            ? "destructive"
                            : "ghost"
                        }
                        onClick={() =>
                          row.product.status === "active"
                            ? setProductToDeactivate(row.product)
                            : handleStatusChange(row.product, "active")
                        }
                        disabled={statusProductId === row.product.id}
                      >
                        {statusProductId === row.product.id ? (
                          <LoaderCircleIcon className="size-4 animate-spin" />
                        ) : row.product.status === "active" ? (
                          <ArchiveIcon className="size-4" />
                        ) : (
                          <RotateCcwIcon className="size-4" />
                        )}
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div className="p-6 text-sm text-muted-foreground">
            No hay productos para mostrar.
          </div>
        )}
      </div>

      {isMobile ? (
        <Button
          aria-label="Crear producto"
          className="fixed bottom-28 right-5 z-40 size-16 rounded-2xl bg-tertiary text-white shadow-lg shadow-tertiary/30 hover:bg-tertiary-deep"
          disabled={!branchId || isScopeLoading}
          size="icon"
          type="button"
          onClick={() => setIsCreateOpen(true)}
        >
          <PlusIcon className="size-7" />
        </Button>
      ) : null}

      <Dialog open={Boolean(detailRow)} onOpenChange={(open) => { if (!open) setDetailSelection(null); }}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="break-words">{detailRow?.product.name || "Detalle del producto"}</DialogTitle>
            <DialogDescription>Información del producto y stock de la sucursal.</DialogDescription>
          </DialogHeader>
          {detailRow ? (
            <>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-5 text-sm">
                {[
                  ["Categoría", detailRow.category?.name ?? `Categoria #${detailRow.product.categoryId}`],
                  ["Unidad", getUnitLabel(detailRow.product.unit)],
                  ["Stock", `${formatNumber(detailRow.quantity)} ${getUnitAbbreviation(detailRow.product.unit)}`],
                  ["Stock mínimo", `${formatNumber(detailRow.minimumQuantity)} ${getUnitAbbreviation(detailRow.product.unit)}`],
                  ["Precio de costo", formatCurrency(detailRow.product.costPrice)],
                  ["Precio de venta", formatCurrency(detailRow.product.salePrice)],
                  ["Estado", detailRow.product.status === "active" ? "Activo" : "Baja"],
                ].map(([label, value]) => (
                  <div className="min-w-0 space-y-1" key={label}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="break-words font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              <DialogFooter className="grid grid-cols-2 sm:flex">
                <Button className="h-11" type="button" variant="outline" onClick={() => openEditDialog(detailRow.product)}>
                  <PencilIcon /> Editar
                </Button>
                <Button
                  className="h-11"
                  type="button"
                  variant={detailRow.product.status === "active" ? "destructive" : "outline"}
                  disabled={statusProductId === detailRow.product.id}
                  onClick={() => detailRow.product.status === "active"
                    ? setProductToDeactivate(detailRow.product)
                    : void handleStatusChange(detailRow.product, "active")}
                >
                  {statusProductId === detailRow.product.id ? <LoaderCircleIcon className="animate-spin" /> : detailRow.product.status === "active" ? <ArchiveIcon /> : <RotateCcwIcon />}
                  {detailRow.product.status === "active" ? "Dar de baja" : "Reactivar"}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={isCreateOpen} onOpenChange={closeCreateDialog}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Crear producto</DialogTitle>
          </DialogHeader>

          <form className="space-y-5" onSubmit={handleCreateProduct}>
            {createError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-base text-red-950 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200">
                {createError}
              </div>
            )}

            {activeCategories.length === 0 && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-base text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
                Necesitas una categoria activa para crear productos.
              </div>
            )}

            <div className="grid gap-4">
              <div className="space-y-2">
                <Label className="text-base" htmlFor="product-name">
                  Nombre
                </Label>
                <Input
                  className="h-11 text-base"
                  id="product-name"
                  placeholder="Agua mineral 500ml"
                  value={createForm.name}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  disabled={isCreating}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="text-base" htmlFor="product-category">
                  Categoria
                </Label>
                <Select
                  value={createForm.categoryId}
                  onValueChange={(value) =>
                    setCreateForm((current) => ({
                      ...current,
                      categoryId: value,
                    }))
                  }
                  disabled={isCreating || activeCategories.length === 0}
                >
                  <SelectTrigger
                    className="h-11 w-full py-0 text-base data-[size=default]:h-11"
                    id="product-category"
                  >
                    <SelectValue placeholder="Seleccionar categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeCategories.map((category) => (
                      <SelectItem value={String(category.id)} key={category.id}>
                        {category.name || `Categoria #${category.id}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-base" htmlFor="product-unit">
                  Unidad
                </Label>
                <Select
                  value={createForm.unit}
                  onValueChange={(value) =>
                    setCreateForm((current) => ({
                      ...current,
                      unit: value as ProductUnit,
                    }))
                  }
                  disabled={isCreating}
                >
                  <SelectTrigger
                    className="h-11 w-full py-0 text-base data-[size=default]:h-11"
                    id="product-unit"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {unitOptions.map((unit) => (
                      <SelectItem value={unit.value} key={unit.value}>
                        {unit.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-base" htmlFor="product-cost">
                    Precio costo
                  </Label>
                  <Input
                    className="h-11 text-base"
                    id="product-cost"
                    min="0"
                    placeholder="1200.50"
                    step="0.01"
                    type="number"
                    value={createForm.costPrice}
                    onChange={(event) =>
                      setCreateForm((current) => ({
                        ...current,
                        costPrice: event.target.value,
                      }))
                    }
                    disabled={isCreating}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-base" htmlFor="product-sale">
                    Precio venta
                  </Label>
                  <Input
                    className="h-11 text-base"
                    id="product-sale"
                    min="0"
                    placeholder="1800"
                    step="0.01"
                    type="number"
                    value={createForm.salePrice}
                    onChange={(event) =>
                      setCreateForm((current) => ({
                        ...current,
                        salePrice: event.target.value,
                      }))
                    }
                    disabled={isCreating}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-base" htmlFor="product-minimum">
                  Cantidad minima
                </Label>
                <Input
                  className="h-11 text-base"
                  id="product-minimum"
                  min="0"
                  placeholder="3"
                  step="0.01"
                  type="number"
                  value={createForm.minimumQuantity}
                  onChange={(event) =>
                    setCreateForm((current) => ({
                      ...current,
                      minimumQuantity: event.target.value,
                    }))
                  }
                  disabled={isCreating}
                />
                <p className="text-sm text-muted-foreground">
                  El producto se marcara con bajo stock cuando llegue a esa
                  cantidad.
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button
                className="h-11 px-4 text-base"
                type="button"
                variant="outline"
                onClick={() => closeCreateDialog(false)}
                disabled={isCreating}
              >
                Cancelar
              </Button>
              <Button
                className="h-11 px-4 text-base"
                type="submit"
                disabled={isCreating || activeCategories.length === 0}
              >
                {isCreating && (
                  <LoaderCircleIcon className="size-4 animate-spin" />
                )}
                Crear producto
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(editingProduct)} onOpenChange={closeEditDialog}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Editar producto</DialogTitle>
          </DialogHeader>

          <form className="space-y-5" onSubmit={handleEditProduct}>
            {editError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-base text-red-950 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200">
                {editError}
              </div>
            )}

            <div className="grid gap-4">
              <div className="space-y-2">
                <Label className="text-base" htmlFor="edit-product-name">
                  Nombre
                </Label>
                <Input
                  className="h-11 text-base"
                  id="edit-product-name"
                  value={editForm.name}
                  onChange={(event) =>
                    setEditForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  disabled={isSavingEdit}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="text-base" htmlFor="edit-product-category">
                  Categoria
                </Label>
                <Select
                  value={editForm.categoryId}
                  onValueChange={(value) =>
                    setEditForm((current) => ({
                      ...current,
                      categoryId: value,
                    }))
                  }
                  disabled={isSavingEdit || activeCategories.length === 0}
                >
                  <SelectTrigger
                    className="h-11 w-full py-0 text-base data-[size=default]:h-11"
                    id="edit-product-category"
                  >
                    <SelectValue placeholder="Seleccionar categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {activeCategories.map((category) => (
                      <SelectItem value={String(category.id)} key={category.id}>
                        {category.name || `Categoria #${category.id}`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label className="text-base" htmlFor="edit-product-unit">
                  Unidad
                </Label>
                <Select
                  value={editForm.unit}
                  onValueChange={(value) =>
                    setEditForm((current) => ({
                      ...current,
                      unit: value as ProductUnit,
                    }))
                  }
                  disabled={isSavingEdit}
                >
                  <SelectTrigger
                    className="h-11 w-full py-0 text-base data-[size=default]:h-11"
                    id="edit-product-unit"
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {unitOptions.map((unit) => (
                      <SelectItem value={unit.value} key={unit.value}>
                        {unit.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-base" htmlFor="edit-product-cost">
                    Precio costo
                  </Label>
                  <Input
                    className="h-11 text-base"
                    id="edit-product-cost"
                    min="0"
                    placeholder="1200.50"
                    step="0.01"
                    type="number"
                    value={editForm.costPrice}
                    onChange={(event) =>
                      setEditForm((current) => ({
                        ...current,
                        costPrice: event.target.value,
                      }))
                    }
                    disabled={isSavingEdit}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-base" htmlFor="edit-product-sale">
                    Precio venta
                  </Label>
                  <Input
                    className="h-11 text-base"
                    id="edit-product-sale"
                    min="0"
                    placeholder="1800"
                    step="0.01"
                    type="number"
                    value={editForm.salePrice}
                    onChange={(event) =>
                      setEditForm((current) => ({
                        ...current,
                        salePrice: event.target.value,
                      }))
                    }
                    disabled={isSavingEdit}
                  />
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                className="h-11 px-4 text-base"
                type="button"
                variant="outline"
                onClick={() => closeEditDialog(false)}
                disabled={isSavingEdit}
              >
                Cancelar
              </Button>
              <Button
                className="h-11 px-4 text-base"
                type="submit"
                disabled={isSavingEdit || activeCategories.length === 0}
              >
                {isSavingEdit && (
                  <LoaderCircleIcon className="size-4 animate-spin" />
                )}
                Guardar cambios
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(productToDeactivate)}
        onOpenChange={closeDeactivateDialog}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dar de baja producto</DialogTitle>
            <DialogDescription>
              Si das de baja este producto, quedara inactivo y no se podran
              registrar movimientos de stock sobre el. Esta accion es
              reversible.
            </DialogDescription>
          </DialogHeader>

          {productToDeactivate ? (
            <div className="rounded-lg border bg-muted/30 p-4">
              <p className="text-base font-semibold">
                {productToDeactivate.name}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Podras volver a activarlo desde el filtro de productos dados de
                baja.
              </p>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              className="h-11 px-4 text-base"
              type="button"
              variant="outline"
              disabled={statusProductId === productToDeactivate?.id}
              onClick={() => setProductToDeactivate(null)}
            >
              Cancelar
            </Button>
            <Button
              className="h-11 px-4 text-base"
              type="button"
              variant="destructive"
              disabled={statusProductId === productToDeactivate?.id}
              onClick={confirmDeactivateProduct}
            >
              {statusProductId === productToDeactivate?.id && (
                <LoaderCircleIcon className="size-4 animate-spin" />
              )}
              Dar de baja
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
