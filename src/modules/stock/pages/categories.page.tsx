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
  LoaderCircleIcon,
  PencilIcon,
  PlusIcon,
  RotateCcwIcon,
  SearchIcon,
  TagsIcon,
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

import { useStockService } from "../use-stock-service";
import type {
  CreateProductCategoryDto,
  Product,
  ProductCategory,
  ProductStatus,
  UpdateProductCategoryDto,
} from "../stock.types";

type CategoryStatusFilter = "all" | "active" | "inactive";

type CategoryForm = {
  name: string;
  description: string;
};

type CategoryRow = {
  category: ProductCategory;
  productsCount: number;
};

const emptyCategoryForm: CategoryForm = {
  name: "",
  description: "",
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("es-AR", {
    maximumFractionDigits: 0,
  }).format(value);
}

function formatDateTime(value: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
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

export default function CategoriesPage() {
  const stockService = useStockService();
  const isMobile = useIsMobile();
  const [detailCategoryId, setDetailCategoryId] = useState<number | null>(null);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] =
    useState<CategoryStatusFilter>("active");
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [categoryForm, setCategoryForm] =
    useState<CategoryForm>(emptyCategoryForm);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSavingForm, setIsSavingForm] = useState(false);
  const [editingCategory, setEditingCategory] =
    useState<ProductCategory | null>(null);
  const [statusCategoryId, setStatusCategoryId] = useState<number | null>(null);
  const [categoryToDeactivate, setCategoryToDeactivate] =
    useState<ProductCategory | null>(null);

  const loadCategoriesData = useCallback(async () => {
    await Promise.resolve();

    try {
      setIsLoading(true);
      setError(null);

      const [categoriesData, productsData] = await Promise.all([
        stockService.getCategories(),
        stockService.getProducts(),
      ]);

      setCategories(categoriesData);
      setProducts(productsData);
    } catch (err) {
      console.error("Error cargando categorias:", err);
      setError("No pudimos cargar las categorias.");
    } finally {
      setIsLoading(false);
    }
  }, [stockService]);

  useEffect(() => {
    const timeoutId = window.setTimeout(() => {
      void loadCategoriesData();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [loadCategoriesData]);

  const productsCountByCategoryId = useMemo(() => {
    return products.reduce<Record<number, number>>((accumulator, product) => {
      accumulator[product.categoryId] =
        (accumulator[product.categoryId] ?? 0) + 1;
      return accumulator;
    }, {});
  }, [products]);

  const rows = useMemo<CategoryRow[]>(() => {
    return categories.map((category) => ({
      category,
      productsCount: productsCountByCategoryId[category.id] ?? 0,
    }));
  }, [categories, productsCountByCategoryId]);

  const detailRow = rows.find((row) => row.category.id === detailCategoryId);

  const filteredRows = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return rows.filter((row) => {
      const matchesSearch =
        !normalizedSearch ||
        row.category.name.toLowerCase().includes(normalizedSearch) ||
        row.category.description.toLowerCase().includes(normalizedSearch);
      const matchesStatus =
        statusFilter === "all" || row.category.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [rows, search, statusFilter]);

  function openCreateDialog() {
    setEditingCategory(null);
    setCategoryForm(emptyCategoryForm);
    setFormError(null);
    setIsCreateOpen(true);
  }

  function openEditDialog(category: ProductCategory) {
    setEditingCategory(category);
    setCategoryForm({
      name: category.name,
      description: category.description,
    });
    setFormError(null);
  }

  function closeFormDialog(open: boolean) {
    if (open) return;

    setIsCreateOpen(false);
    setEditingCategory(null);
    setCategoryForm(emptyCategoryForm);
    setFormError(null);
  }

  async function handleSaveCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const name = categoryForm.name.trim();
    const description = categoryForm.description.trim();

    if (!name) {
      setFormError("Ingresa un nombre para la categoria.");
      return;
    }

    try {
      setIsSavingForm(true);
      setFormError(null);

      if (editingCategory) {
        const payload: UpdateProductCategoryDto = {
          name,
          description,
        };

        await stockService.updateCategory(editingCategory.id, payload);
        toast.success("Categoria actualizada.");
      } else {
        const payload: CreateProductCategoryDto = {
          name,
          description,
          status: "active",
        };

        await stockService.createCategory(payload);
        toast.success("Categoria creada.");
      }

      closeFormDialog(false);
      await loadCategoriesData();
    } catch (err) {
      console.error("Error guardando categoria:", err);
      setFormError("No pudimos guardar la categoria.");
    } finally {
      setIsSavingForm(false);
    }
  }

  async function handleStatusChange(
    category: ProductCategory,
    nextStatus: ProductStatus
  ) {
    try {
      setStatusCategoryId(category.id);

      await stockService.updateCategoryStatus(category.id, nextStatus);
      await loadCategoriesData();
      toast.success(
        nextStatus === "active"
          ? "Categoria reactivada."
          : "Categoria dada de baja."
      );
    } catch (err) {
      console.error("Error cambiando estado de categoria:", err);
      toast.error("No pudimos cambiar el estado de la categoria.");
    } finally {
      setStatusCategoryId(null);
    }
  }

  function closeDeactivateDialog(open: boolean) {
    if (open) return;

    setCategoryToDeactivate(null);
  }

  async function confirmDeactivateCategory() {
    if (!categoryToDeactivate) return;

    await handleStatusChange(categoryToDeactivate, "inactive");
    setCategoryToDeactivate(null);
  }

  const isFormOpen = isCreateOpen || Boolean(editingCategory);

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
          Categorias
        </h1>
        <p className="mt-1 hidden text-base text-muted-foreground md:block">
          Alta, baja y edicion de categorias para organizar tus productos.
        </p>
      </div>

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
                Listado de categorias
              </h2>
              <p className="text-sm text-muted-foreground">
                Informacion principal y estado operativo de cada categoria.
              </p>
            </div>

            <Button
              className="h-11 bg-tertiary px-4 text-base text-white hover:bg-tertiary-deep"
              type="button"
              onClick={openCreateDialog}
            >
              <PlusIcon />
              Crear categoria
            </Button>
          </div>

          <div className="flex flex-col gap-2 xl:flex-row xl:items-center xl:justify-between">
            <div className="relative w-full xl:max-w-sm">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-11 pl-9 text-base"
                placeholder="Buscar por nombre o descripcion"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <Select
              value={statusFilter}
              onValueChange={(value) =>
                setStatusFilter(value as CategoryStatusFilter)
              }
            >
              <SelectTrigger className="hidden h-11 w-full py-0 text-base data-[size=default]:h-11 sm:w-44 md:flex">
                <SelectValue placeholder="Estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Activas</SelectItem>
                <SelectItem value="inactive">Dadas de baja</SelectItem>
                <SelectItem value="all">Todas</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {isLoading ? (
          isMobile ? (
            <div className="divide-y divide-tertiary/15 border-y border-tertiary/15 dark:divide-white/10 dark:border-white/10">
              {Array.from({ length: 6 }, (_, index) => (
                <div className="flex items-center gap-3 px-4 py-5" key={index}>
                  <Skeleton className="size-12 shrink-0 rounded-lg" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-36" />
                    <Skeleton className="h-4 w-44" />
                    <Skeleton className="h-4 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : <TableSkeleton />
        ) : filteredRows.length > 0 ? isMobile ? (
          <div className="divide-y divide-tertiary/15 border-y border-tertiary/15 dark:divide-white/10 dark:border-white/10">
            {filteredRows.map((row) => (
              <button
                className="flex w-full items-center gap-3 px-4 py-5 text-left outline-none transition-opacity focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring active:opacity-70"
                key={row.category.id}
                type="button"
                onClick={() => setDetailCategoryId(row.category.id)}
              >
                <span className="flex size-12 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary" aria-hidden="true">
                  <TagsIcon className="size-6" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="truncate text-base leading-6 font-medium text-foreground dark:text-white">{row.category.name || `Categoria #${row.category.id}`}</p>
                  <p className="truncate text-sm leading-6 text-muted-foreground">{row.category.description || "Sin descripción"}</p>
                  <p className="text-sm leading-6 text-muted-foreground">{formatNumber(row.productsCount)} productos</p>
                </div>
                <span className="shrink-0 text-sm font-bold tracking-wide text-tertiary">VER</span>
              </button>
            ))}
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Categoria</TableHead>
                <TableHead>Descripcion</TableHead>
                <TableHead>Productos</TableHead>
                <TableHead>Actualizada</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="w-32 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.map((row) => (
                <TableRow key={row.category.id}>
                  <TableCell>
                    <p className="font-medium text-foreground dark:text-white">
                      {row.category.name || `Categoria #${row.category.id}`}
                    </p>
                  </TableCell>
                  <TableCell className="max-w-md">
                    <p className="truncate text-muted-foreground">
                      {row.category.description || "-"}
                    </p>
                  </TableCell>
                  <TableCell>
                    {formatNumber(row.productsCount)} productos
                  </TableCell>
                  <TableCell>{formatDateTime(row.category.updatedAt)}</TableCell>
                  <TableCell>
                    {row.category.status === "active" ? (
                      <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                        Activa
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
                        aria-label="Editar categoria"
                        size="icon"
                        type="button"
                        variant="ghost"
                        onClick={() => openEditDialog(row.category)}
                      >
                        <PencilIcon className="size-4" />
                      </Button>
                      <Button
                        aria-label={
                          row.category.status === "active"
                            ? "Dar de baja"
                            : "Reactivar"
                        }
                        size="icon"
                        type="button"
                        variant={
                          row.category.status === "active"
                            ? "destructive"
                            : "ghost"
                        }
                        onClick={() =>
                          row.category.status === "active"
                            ? setCategoryToDeactivate(row.category)
                            : handleStatusChange(row.category, "active")
                        }
                        disabled={statusCategoryId === row.category.id}
                      >
                        {statusCategoryId === row.category.id ? (
                          <LoaderCircleIcon className="size-4 animate-spin" />
                        ) : row.category.status === "active" ? (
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
            No hay categorias para mostrar.
          </div>
        )}
      </div>

      {isMobile ? (
        <Button
          aria-label="Crear categoría"
          className="fixed bottom-28 right-5 z-40 size-16 rounded-2xl bg-tertiary text-white shadow-lg shadow-tertiary/30 hover:bg-tertiary-deep"
          size="icon"
          type="button"
          onClick={openCreateDialog}
        >
          <PlusIcon className="size-7" />
        </Button>
      ) : null}

      <Dialog open={Boolean(detailRow)} onOpenChange={(open) => { if (!open) setDetailCategoryId(null); }}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl p-4 sm:p-6">
          <DialogHeader>
            <DialogTitle className="break-words">{detailRow?.category.name || "Detalle de categoría"}</DialogTitle>
            <DialogDescription>Información y productos de la categoría.</DialogDescription>
          </DialogHeader>
          {detailRow ? (
            <>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-5 text-sm">
                <div className="col-span-2 space-y-1">
                  <dt className="text-muted-foreground">Descripción</dt>
                  <dd className="break-words font-medium">{detailRow.category.description || "Sin descripción"}</dd>
                </div>
                {[
                  ["Productos", formatNumber(detailRow.productsCount)],
                  ["Estado", detailRow.category.status === "active" ? "Activa" : "Baja"],
                  ["Actualizada", formatDateTime(detailRow.category.updatedAt)],
                ].map(([label, value]) => (
                  <div className="min-w-0 space-y-1" key={label}>
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="break-words font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
              <DialogFooter className="grid grid-cols-2 sm:flex">
                <Button className="h-11" type="button" variant="outline" onClick={() => openEditDialog(detailRow.category)}>
                  <PencilIcon /> Editar
                </Button>
                <Button
                  className="h-11"
                  type="button"
                  variant={detailRow.category.status === "active" ? "destructive" : "outline"}
                  disabled={statusCategoryId === detailRow.category.id}
                  onClick={() => detailRow.category.status === "active"
                    ? setCategoryToDeactivate(detailRow.category)
                    : void handleStatusChange(detailRow.category, "active")}
                >
                  {statusCategoryId === detailRow.category.id ? <LoaderCircleIcon className="animate-spin" /> : detailRow.category.status === "active" ? <ArchiveIcon /> : <RotateCcwIcon />}
                  {detailRow.category.status === "active" ? "Dar de baja" : "Reactivar"}
                </Button>
              </DialogFooter>
            </>
          ) : null}
        </DialogContent>
      </Dialog>

      <Dialog open={isFormOpen} onOpenChange={closeFormDialog}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? "Editar categoria" : "Crear categoria"}
            </DialogTitle>
          </DialogHeader>

          <form className="space-y-5" onSubmit={handleSaveCategory}>
            {formError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-base text-red-950 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200">
                {formError}
              </div>
            )}

            <div className="grid gap-4">
              <div className="space-y-2">
                <Label className="text-base" htmlFor="category-name">
                  Nombre
                </Label>
                <Input
                  className="h-11 text-base"
                  id="category-name"
                  placeholder="Bebidas"
                  value={categoryForm.name}
                  onChange={(event) =>
                    setCategoryForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  disabled={isSavingForm}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="text-base" htmlFor="category-description">
                  Descripcion
                </Label>
                <Input
                  className="h-11 text-base"
                  id="category-description"
                  placeholder="Productos liquidos para venta interna"
                  value={categoryForm.description}
                  onChange={(event) =>
                    setCategoryForm((current) => ({
                      ...current,
                      description: event.target.value,
                    }))
                  }
                  disabled={isSavingForm}
                />
              </div>
            </div>

            <DialogFooter>
              <Button
                className="h-11 px-4 text-base"
                type="button"
                variant="outline"
                onClick={() => closeFormDialog(false)}
                disabled={isSavingForm}
              >
                Cancelar
              </Button>
              <Button
                className="h-11 px-4 text-base"
                type="submit"
                disabled={isSavingForm}
              >
                {isSavingForm && (
                  <LoaderCircleIcon className="size-4 animate-spin" />
                )}
                {editingCategory ? "Guardar cambios" : "Crear categoria"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(categoryToDeactivate)}
        onOpenChange={closeDeactivateDialog}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Dar de baja categoria</DialogTitle>
            <DialogDescription>
              Si das de baja esta categoria, quedara inactiva y no se podra
              usar para organizar nuevos productos. Esta accion es reversible.
            </DialogDescription>
          </DialogHeader>

          {categoryToDeactivate ? (
            <div className="rounded-lg border bg-muted/30 p-4">
              <p className="text-base font-semibold">
                {categoryToDeactivate.name}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                Podras volver a activarla desde el filtro de categorias dadas de
                baja.
              </p>
            </div>
          ) : null}

          <DialogFooter>
            <Button
              className="h-11 px-4 text-base"
              type="button"
              variant="outline"
              disabled={statusCategoryId === categoryToDeactivate?.id}
              onClick={() => setCategoryToDeactivate(null)}
            >
              Cancelar
            </Button>
            <Button
              className="h-11 px-4 text-base"
              type="button"
              variant="destructive"
              disabled={statusCategoryId === categoryToDeactivate?.id}
              onClick={confirmDeactivateCategory}
            >
              {statusCategoryId === categoryToDeactivate?.id && (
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
