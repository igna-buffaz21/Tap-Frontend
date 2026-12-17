import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  CheckIcon,
  ChevronDownIcon,
  LoaderCircleIcon,
  SearchIcon,
} from "lucide-react";

import { StockRecordDialog } from "../components/stock-record-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useSessionScope } from "@/modules/stock/use-stock-scope";

import { useStockService } from "../use-stock-service";
import type {
  Product,
  ProductCategory,
  StockMovement,
  StockMovementReason,
  StockMovementType,
  StockMovementsPagination,
} from "../stock.types";

type MovementTypeFilter = "all" | StockMovementType;

type UserFilterOption = {
  id: string;
  name: string;
};

const movementsLimit = 10;

const reasonLabels: Record<StockMovementReason, string> = {
  PURCHASE: "Compra",
  SALE: "Venta",
  INTERNAL_USE: "Uso interno",
  LOSS: "Perdida",
  DAMAGE: "Dano",
  RETURN: "Devolucion",
  MANUAL_ADJUSTMENT: "Ajuste manual",
  OTHER: "Otro",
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

function formatMovementDateTime(value: string) {
  if (!value) return "-";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return value;

  const today = new Date();
  const isToday =
    date.getDate() === today.getDate() &&
    date.getMonth() === today.getMonth() &&
    date.getFullYear() === today.getFullYear();
  const time = new Intl.DateTimeFormat("es-AR", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);

  if (isToday) return `Hoy ${time}`;

  return new Intl.DateTimeFormat("es-AR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

function getMovementTypeLabel(type: StockMovementType) {
  if (type === "OUT") return "Salida";
  if (type === "ADJUSTMENT") return "Ajuste";

  return "Ingreso";
}

function getMovementQuantityLabel(movement: StockMovement) {
  if (movement.type === "OUT") return `-${formatNumber(movement.quantity)}`;
  if (movement.type === "IN") return `+${formatNumber(movement.quantity)}`;

  return formatNumber(movement.quantity);
}

function getProductUnit(product: Product | undefined) {
  if (!product) return "un.";

  const labels: Record<Product["unit"], string> = {
    unit: "un.",
    kg: "kg",
    g: "g",
    l: "l",
    ml: "ml",
    box: "cajas",
    pack: "packs",
  };

  return labels[product.unit];
}

function getMovementUserName(movement: StockMovement) {
  return (
    movement.createdByUserName ||
    `Usuario #${movement.createdByUserId || "-"}`
  );
}

function MovementListSkeleton() {
  return (
    <div className="space-y-3 p-4">
      {Array.from({ length: 6 }, (_, index) => (
        <Skeleton className="h-20 w-full" key={index} />
      ))}
    </div>
  );
}

export default function MovementsPage() {
  const stockService = useStockService();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const {
    branchId,
    isLoading: isScopeLoading,
    missingScopeMessage,
  } = useSessionScope();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [movements, setMovements] = useState<StockMovement[]>([]);
  const [pagination, setPagination] =
    useState<StockMovementsPagination | null>(null);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);
  const [isLoadingMovements, setIsLoadingMovements] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [productFilter, setProductFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [userFilter, setUserFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState<MovementTypeFilter>("all");

  const productById = useMemo(() => {
    return products.reduce<Record<number, Product>>((accumulator, product) => {
      accumulator[product.id] = product;
      return accumulator;
    }, {});
  }, [products]);

  const categoryById = useMemo(() => {
    return categories.reduce<Record<number, ProductCategory>>(
      (accumulator, category) => {
        accumulator[category.id] = category;
        return accumulator;
      },
      {}
    );
  }, [categories]);

  const userById = useMemo(() => {
    const users: Record<string, UserFilterOption> = {};
    for (const movement of movements) {
      const id = String(movement.createdByUserId);
      users[id] = { id, name: getMovementUserName(movement) };
    }
    return users;
  }, [movements]);

  const userOptions = useMemo(() => {
    const options = { ...userById };

    movements.forEach((movement) => {
      const id = String(movement.createdByUserId || "");

      if (!id || options[id]) return;

      options[id] = {
        id,
        name: getMovementUserName(movement),
      };
    });

    return Object.values(options).sort((firstUser, secondUser) =>
      firstUser.name.localeCompare(secondUser.name)
    );
  }, [movements, userById]);

  const selectedProduct = useMemo(() => {
    if (productFilter === "all") return null;

    return productById[Number(productFilter)] ?? null;
  }, [productById, productFilter]);

  const filteredProducts = useMemo(() => {
    if (categoryFilter === "all") return products;

    return products.filter(
      (product) => String(product.categoryId) === categoryFilter
    );
  }, [categoryFilter, products]);

  const visibleMovements = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) return movements;

    return movements.filter((movement) => {
      const product = productById[movement.productId];
      const category = product ? categoryById[product.categoryId] : undefined;
      const userName =
        movement.createdByUserName ||
        userById[String(movement.createdByUserId)]?.name ||
        getMovementUserName(movement);

      return (
        product?.name.toLowerCase().includes(normalizedSearch) ||
        category?.name.toLowerCase().includes(normalizedSearch) ||
        userName.toLowerCase().includes(normalizedSearch) ||
        reasonLabels[movement.reason].toLowerCase().includes(normalizedSearch)
      );
    });
  }, [categoryById, movements, productById, search, userById]);

  const loadOptions = useCallback(async () => {
    await Promise.resolve();

    setIsLoadingOptions(true);

    const [productsResult, categoriesResult] =
      await Promise.allSettled([
        stockService.getProducts(),
        stockService.getCategories(),
      ]);

    if (productsResult.status === "fulfilled") {
      setProducts(productsResult.value);
    } else {
      console.error(
        "Error cargando productos para filtros:",
        productsResult.reason
      );
    }

    if (categoriesResult.status === "fulfilled") {
      setCategories(categoriesResult.value);
    } else {
      console.error(
        "Error cargando categorias para filtros:",
        categoriesResult.reason
      );
    }

    if (
      productsResult.status === "rejected" &&
      categoriesResult.status === "rejected"
    ) {
      setError("No pudimos cargar los filtros de movimientos.");
    }

    setIsLoadingOptions(false);
  }, [stockService]);

  const loadMovements = useCallback(
    async (page: number) => {
      if (!branchId) return;

      try {
        if (page === 1) {
          setIsLoadingMovements(true);
          setMovements([]);
        } else {
          setIsLoadingMore(true);
        }
        setError(null);

        const response = await stockService.getStockMovementsPage({
          branchId,
          page,
          limit: movementsLimit,
          productId:
            productFilter === "all" ? undefined : Number(productFilter),
          categoryId:
            categoryFilter === "all" ? undefined : Number(categoryFilter),
          userId: userFilter === "all" ? undefined : userFilter,
          type: typeFilter === "all" ? undefined : typeFilter,
        });

        setMovements((current) =>
          page === 1 ? response.data : [...current, ...response.data]
        );
        setPagination(response.pagination);
      } catch (err) {
        console.error("Error cargando movimientos:", err);
        setError("No pudimos cargar los movimientos.");
      } finally {
        setIsLoadingMovements(false);
        setIsLoadingMore(false);
      }
    },
    [branchId, categoryFilter, productFilter, typeFilter, userFilter, stockService]
  );

  useEffect(() => {
    if (isScopeLoading) return;

    const timeoutId = window.setTimeout(() => {
      void loadOptions();
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [branchId, isScopeLoading, loadOptions]);

  useEffect(() => {
    if (isScopeLoading || !branchId) return;

    const timeoutId = window.setTimeout(() => {
      void loadMovements(1);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [
    branchId,
    categoryFilter,
    isScopeLoading,
    loadMovements,
    productFilter,
    typeFilter,
    userFilter,
  ]);

  function handleCategoryFilterChange(value: string) {
    setCategoryFilter(value);

    if (
      value !== "all" &&
      selectedProduct &&
      String(selectedProduct.categoryId) !== value
    ) {
      setProductFilter("all");
    }
  }

  function loadMoreMovements() {
    if (!pagination || pagination.page >= pagination.totalPages) return;

    void loadMovements(pagination.page + 1);
  }

  function clearFilters() {
    setSearch("");
    setProductFilter("all");
    setCategoryFilter("all");
    setUserFilter("all");
    setTypeFilter("all");
  }

  const hasFilters =
    search.trim() ||
    productFilter !== "all" ||
    categoryFilter !== "all" ||
    userFilter !== "all" ||
    typeFilter !== "all";

  return (
    <section className="flex min-w-0 flex-col gap-5">
      {selectedId !== null && <StockRecordDialog key={selectedId} kind="movement" id={selectedId} onClose={() => setSelectedId(null)} />}
      <div>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground dark:text-white">
          Movimientos
        </h1>
        <p className="mt-1 text-base text-muted-foreground">
          Historial de ingresos, salidas y ajustes de stock.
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

      <div className="rounded-lg border border-tertiary/15 bg-white shadow-sm dark:bg-card">
        <div className="flex flex-col gap-4 border-b border-tertiary/15 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-foreground dark:text-white">
                Historial de movimientos
              </h2>
              <p className="text-sm text-muted-foreground">
                Ultimos movimientos primero, con filtros combinables.
              </p>
            </div>

            <Badge variant="outline">
              {pagination
                ? `${formatNumber(visibleMovements.length)} de ${formatNumber(
                    pagination.total
                  )}`
                : "Sin datos"}
            </Badge>
          </div>

          <div className="grid gap-2 xl:grid-cols-[minmax(220px,1.1fr)_repeat(4,minmax(150px,0.8fr))_auto] xl:items-center">
            <div className="relative">
              <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="h-11 pl-9 text-base"
                placeholder="Buscar producto, categoria, usuario o motivo"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>

            <Select
              value={productFilter}
              onValueChange={setProductFilter}
              disabled={isLoadingOptions}
            >
              <SelectTrigger className="h-11 w-full py-0 text-base data-[size=default]:h-11">
                <SelectValue placeholder="Producto" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los productos</SelectItem>
                {filteredProducts.map((product) => (
                  <SelectItem value={String(product.id)} key={product.id}>
                    {product.name || `Producto #${product.id}`}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select
              value={categoryFilter}
              onValueChange={handleCategoryFilterChange}
              disabled={isLoadingOptions}
            >
              <SelectTrigger className="h-11 w-full py-0 text-base data-[size=default]:h-11">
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

            <Select
              value={typeFilter}
              onValueChange={(value) =>
                setTypeFilter(value as MovementTypeFilter)
              }
            >
              <SelectTrigger className="h-11 w-full py-0 text-base data-[size=default]:h-11">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los tipos</SelectItem>
                <SelectItem value="IN">Ingresos</SelectItem>
                <SelectItem value="OUT">Salidas</SelectItem>
                <SelectItem value="ADJUSTMENT">Ajustes</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={userFilter}
              onValueChange={setUserFilter}
              disabled={isLoadingOptions}
            >
              <SelectTrigger className="h-11 w-full py-0 text-base data-[size=default]:h-11">
                <SelectValue placeholder="Usuario" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los usuarios</SelectItem>
                {userOptions.map((user) => (
                  <SelectItem value={user.id} key={user.id}>
                    {user.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Input aria-label="ID de usuario" placeholder="ID de usuario" type="number" min="1" step="1" className="h-11" value={userFilter === "all" ? "" : userFilter} onChange={(event) => setUserFilter(event.target.value || "all")} />
            <Button
              className="h-11 px-4 text-base"
              type="button"
              variant="outline"
              onClick={clearFilters}
              disabled={!hasFilters}
            >
              Limpiar
            </Button>
          </div>
        </div>

        {isLoadingMovements || isScopeLoading ? (
          <MovementListSkeleton />
        ) : visibleMovements.length > 0 ? (
          <div className="px-4 py-2">
            <div className="relative ml-5 space-y-1 border-l border-tertiary/15 py-2 dark:border-border">
              {visibleMovements.map((movement) => {
                const product = productById[movement.productId];
                const category = product
                  ? categoryById[product.categoryId]
                  : undefined;
                const user =
                  userById[String(movement.createdByUserId)] ?? undefined;
                const userName =
                  movement.createdByUserName ||
                  user?.name ||
                  `Usuario #${movement.createdByUserId || "-"}`;
                const unit = getProductUnit(product);

                return (
                  <div
                    className="relative grid gap-3 py-4 pl-8 md:grid-cols-[1.1fr_1.4fr_1fr_1fr_1fr_1.2fr] md:items-center"
                    key={movement.id}
                  >
                    <span
                      className={
                        movement.type === "OUT"
                          ? "absolute -left-[13px] top-1/2 flex size-6 -translate-y-1/2 rounded-full border-4 border-white bg-red-500 shadow-sm dark:border-card"
                          : movement.type === "ADJUSTMENT"
                            ? "absolute -left-[13px] top-1/2 flex size-6 -translate-y-1/2 rounded-full border-4 border-white bg-tertiary shadow-sm dark:border-card"
                            : "absolute -left-[13px] top-1/2 flex size-6 -translate-y-1/2 rounded-full border-4 border-white bg-emerald-500 shadow-sm dark:border-card"
                      }
                    />

                    <p className="text-base font-medium text-foreground dark:text-white">
                      {formatMovementDateTime(movement.createdAt)}
                    </p>

                    <div className="min-w-0">
                      <p className="truncate text-base font-semibold text-foreground dark:text-white">
                        {product?.name ?? `Producto #${movement.productId}`}
                      </p>
                      <p className="mt-1 truncate text-sm text-muted-foreground">
                        {category?.name ??
                          (product
                            ? `Categoria #${product.categoryId}`
                            : "Sin categoria")}
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      {movement.type === "OUT" ? (
                        <ArrowUpIcon className="size-4 text-red-600 dark:text-red-400" />
                      ) : movement.type === "ADJUSTMENT" ? (
                        <CheckIcon className="size-4 text-tertiary" />
                      ) : (
                        <ArrowDownIcon className="size-4 text-emerald-600 dark:text-emerald-400" />
                      )}
                      <p className="text-sm font-semibold uppercase text-foreground dark:text-white">
                        {getMovementTypeLabel(movement.type)}
                      </p>
                    </div>

                    <p
                      className={
                        movement.type === "OUT"
                          ? "text-lg font-semibold text-red-600 dark:text-red-400"
                          : movement.type === "ADJUSTMENT"
                            ? "text-lg font-semibold text-tertiary"
                            : "text-lg font-semibold text-emerald-600 dark:text-emerald-400"
                      }
                    >
                      {getMovementQuantityLabel(movement)} {unit}
                    </p>

                    <div>
                      <p className="text-base font-medium text-foreground dark:text-white">
                        {reasonLabels[movement.reason]}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        {formatNumber(movement.previousQuantity)} a{" "}
                        {formatNumber(movement.newQuantity)} {unit}
                      </p>
                      {movement.unitCost > 0 && (
                        <p className="mt-1 text-sm text-muted-foreground">
                          Costo {formatCurrency(movement.unitCost)}
                        </p>
                      )}
                    </div>

                    <div><p className="text-sm text-muted-foreground">{userName}</p><Button variant="ghost" size="sm" onClick={() => setSelectedId(movement.id)}>Ver detalle</Button></div>

                    {movement.notes && (
                      <p className="rounded-lg bg-muted/50 px-3 py-2 text-sm text-muted-foreground md:col-span-6">
                        {movement.notes}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="p-6 text-sm text-muted-foreground">
            No hay movimientos para mostrar.
          </div>
        )}

        {pagination && pagination.page < pagination.totalPages && (
          <div className="flex justify-center border-t border-tertiary/15 p-4">
            <Button
              className="h-11 px-4 text-base"
              type="button"
              variant="outline"
              onClick={loadMoreMovements}
              disabled={isLoadingMore}
            >
              {isLoadingMore ? (
                <LoaderCircleIcon className="size-4 animate-spin" />
              ) : (
                <ChevronDownIcon className="size-4" />
              )}
              Mostrar mas
            </Button>
          </div>
        )}
      </div>
    </section>
  );
}
