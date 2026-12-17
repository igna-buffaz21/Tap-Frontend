import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowDownIcon,
  ArrowUpIcon,
  BoxesIcon,
  CheckIcon,
  ChevronDownIcon,
  DollarSignIcon,
  HistoryIcon,
  LoaderCircleIcon,
  PackageIcon,
  PlusIcon,
  SearchIcon,
  TriangleAlertIcon,
} from "lucide-react";
import { toast } from "sonner";
import { errorMessage } from "@/lib/api";
import { StockMovementDialog } from "../components/stock-movement-dialog";
import { StockRecordDialog } from "../components/stock-record-dialog";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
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
import { cn } from "@/lib/utils";
import { useSessionScope } from "@/modules/stock/use-stock-scope";

import { useStockService } from "../use-stock-service";
import type {
  BulkStockMovementType,
  CreateProductDto,
  Product,
  ProductCategory,
  ProductStock,
  ProductUnit,
  StockCardsStats,
  StockMovement,
  StockMovementReason,
  StockMovementsPagination,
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

const reasonOptions: { value: StockMovementReason; label: string }[] = [
  { value: "PURCHASE", label: "Compra" },
  { value: "SALE", label: "Venta" },
  { value: "INTERNAL_USE", label: "Uso interno" },
  { value: "LOSS", label: "Perdida" },
  { value: "DAMAGE", label: "Dano" },
  { value: "RETURN", label: "Devolucion" },
  { value: "MANUAL_ADJUSTMENT", label: "Ajuste manual" },
  { value: "OTHER", label: "Otro" },
];

const incomeReasonOptions = reasonOptions.filter((reason) =>
  ["PURCHASE", "MANUAL_ADJUSTMENT", "RETURN", "OTHER"].includes(reason.value)
);

const outcomeReasonOptions = reasonOptions.filter((reason) =>
  ["SALE", "INTERNAL_USE", "LOSS", "DAMAGE", "OTHER"].includes(reason.value)
);

type StockFilter = "all" | "low" | "out";

type ProductForm = {
  categoryId: string;
  name: string;
  unit: ProductUnit;
  costPrice: string;
  salePrice: string;
  minimumQuantity: string;
};

type MovementForm = {
  type: BulkStockMovementType;
  reason: StockMovementReason;
  quantities: Record<number, string>;
  unitCosts: Record<number, string>;
  notes?: string;
};

type ProductStockRow = {
  product: Product;
  category: ProductCategory | null;
  stock: ProductStock | null;
  quantity: number;
  minimumQuantity: number;
  isLowStock: boolean;
  isOutOfStock: boolean;
};

type MovementStep = 1 | 2 | 3;

const movementHistoryLimit = 10;

const emptyProductForm: ProductForm = {
  categoryId: "",
  name: "",
  unit: "unit",
  costPrice: "",
  salePrice: "",
  minimumQuantity: "",
};

const emptyMovementForm: MovementForm = {
  type: "IN",
  reason: "PURCHASE",
  quantities: {},
  unitCosts: {},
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

function getDefaultReason(type: BulkStockMovementType): StockMovementReason {
  if (type === "OUT") return "SALE";

  return "PURCHASE";
}

function getReasonOptions(type: BulkStockMovementType) {
  return type === "OUT" ? outcomeReasonOptions : incomeReasonOptions;
}

function getReasonLabel(reason: StockMovementReason) {
  return reasonOptions.find((item) => item.value === reason)?.label ?? reason;
}

function getMovementTypeLabel(type: StockMovement["type"]) {
  if (type === "OUT") return "Salida";
  if (type === "ADJUSTMENT") return "Ajuste";

  return "Ingreso";
}

function getMovementQuantityLabel(movement: StockMovement) {
  if (movement.type === "OUT") return `-${formatNumber(movement.quantity)}`;
  if (movement.type === "IN") return `+${formatNumber(movement.quantity)}`;

  return formatNumber(movement.quantity);
}

function getProjectedQuantity(row: ProductStockRow, form: MovementForm) {
  const quantity = Number(form.quantities[row.product.id]);

  if (!Number.isFinite(quantity)) return row.quantity;

  return form.type === "OUT" ? row.quantity - quantity : row.quantity + quantity;
}

function isInteractiveElement(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    Boolean(target.closest("button, a, input, select, textarea"))
  );
}

function StatCard({
  icon,
  label,
  value,
  helper,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  helper: ReactNode;
}) {
  return (
    <div className="rounded-lg border border-tertiary/15 bg-white p-4 shadow-sm dark:bg-card">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <div className="flex size-10 items-center justify-center rounded-lg bg-tertiary/10 text-tertiary">
          {icon}
        </div>
      </div>
      <p className="mt-3 text-2xl font-semibold text-foreground dark:text-white">
        {value}
      </p>
      <p className="mt-1 text-sm text-muted-foreground">{helper}</p>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <>
      {Array.from({ length: 4 }, (_, index) => (
        <div
          className="rounded-lg border border-tertiary/15 bg-white p-4 shadow-sm dark:bg-card"
          key={index}
        >
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="size-10 rounded-lg" />
          </div>
          <Skeleton className="mt-3 h-8 w-20" />
          <Skeleton className="mt-2 h-4 w-28" />
        </div>
      ))}
    </>
  );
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

export default function StockPage() {
  const stockService = useStockService();
  const pendingMovement = useRef(false);
  const pendingProduct = useRef(false);
  const [individualOpen, setIndividualOpen] = useState(false);
  const [stockRecordId, setStockRecordId] = useState<number | null>(null);
  const {
    branchId,
    isLoading: isScopeLoading,
    missingScopeMessage,
  } = useSessionScope();
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [stocks, setStocks] = useState<ProductStock[]>([]);
  const [stockStats, setStockStats] = useState<StockCardsStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<StockFilter>("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [isCreateProductOpen, setIsCreateProductOpen] = useState(false);
  const [productForm, setProductForm] =
    useState<ProductForm>(emptyProductForm);
  const [isSavingProduct, setIsSavingProduct] = useState(false);
  const [productError, setProductError] = useState<string | null>(null);
  const [isMovementOpen, setIsMovementOpen] = useState(false);
  const [movementStep, setMovementStep] = useState<MovementStep>(1);
  const [selectedProductIds, setSelectedProductIds] = useState<number[]>([]);
  const [movementForm, setMovementForm] =
    useState<MovementForm>(emptyMovementForm);
  const [isSavingMovement, setIsSavingMovement] = useState(false);
  const [movementError, setMovementError] = useState<string | null>(null);
  const [selectedMovementRow, setSelectedMovementRow] =
    useState<ProductStockRow | null>(null);
  const [productMovements, setProductMovements] = useState<StockMovement[]>([]);
  const [movementsPagination, setMovementsPagination] =
    useState<StockMovementsPagination | null>(null);
  const [isLoadingMovements, setIsLoadingMovements] = useState(false);
  const [isLoadingMoreMovements, setIsLoadingMoreMovements] = useState(false);
  const [movementsError, setMovementsError] = useState<string | null>(null);

  const loadStockData = useCallback(async (scopedBranchId: number) => {
    await Promise.resolve();

    try {
      setIsLoading(true);
      setError(null);

      const [categoriesData, productsData, stocksData, stockStatsData] =
        await Promise.all([
          stockService.getCategories(),
          stockService.getProducts(),
          stockService.getProductStocks({ branchId: scopedBranchId }),
          stockService.getStockCardsStats({ branchId: scopedBranchId }),
        ]);

      setCategories(categoriesData);
      setProducts(productsData);
      setStocks(stocksData);
      setStockStats(stockStatsData);
    } catch (err) {
      console.error("Error cargando stock:", err);
      setError("No pudimos cargar la informacion de stock.");
    } finally {
      setIsLoading(false);
    }
  }, [stockService]);

  useEffect(() => {
    if (isScopeLoading || !branchId) return;

    const timeoutId = window.setTimeout(() => {
      void loadStockData(branchId);
    }, 0);

    return () => window.clearTimeout(timeoutId);
  }, [branchId, isScopeLoading, loadStockData]);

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

  const rows = useMemo<ProductStockRow[]>(() => {
    return products.map((product) => {
      const stock = stockByProductId[product.id] ?? null;
      const quantity = stock?.quantity ?? 0;
      const minimumQuantity = stock?.minimumQuantity ?? 0;
      const isOutOfStock = quantity <= 0;
      const isLowStock =
        !isOutOfStock && minimumQuantity > 0 && quantity <= minimumQuantity;

      return {
        product,
        category: categoryById[product.categoryId] ?? null,
        stock,
        quantity,
        minimumQuantity,
        isLowStock,
        isOutOfStock,
      };
    });
  }, [categoryById, products, stockByProductId]);

  const filteredRows = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return rows.filter((row) => {
      const matchesSearch =
        !normalizedSearch ||
        row.product.name.toLowerCase().includes(normalizedSearch) ||
        row.category?.name.toLowerCase().includes(normalizedSearch);
      const matchesCategory =
        categoryFilter === "all" ||
        String(row.product.categoryId) === categoryFilter;
      const matchesStock =
        stockFilter === "all" ||
        (stockFilter === "low" && row.isLowStock) ||
        (stockFilter === "out" && row.isOutOfStock);

      return matchesSearch && matchesCategory && matchesStock;
    });
  }, [categoryFilter, rows, search, stockFilter]);

  const activeProducts = useMemo(
    () => products.filter((product) => product.status === "active"),
    [products]
  );

  const rowByProductId = useMemo(() => {
    return rows.reduce<Record<number, ProductStockRow>>((accumulator, row) => {
      accumulator[row.product.id] = row;
      return accumulator;
    }, {});
  }, [rows]);

  const selectedRows = useMemo(
    () =>
      selectedProductIds
        .map((productId) => rowByProductId[productId])
        .filter((row): row is ProductStockRow => Boolean(row)),
    [rowByProductId, selectedProductIds]
  );

  const mobileSelectedCategory =
    categoryFilter === "all" ? null : categoryById[Number(categoryFilter)];

  async function loadProductMovements(row: ProductStockRow, page: number) {
    if (!branchId) return;

    try {
      if (page === 1) {
        setIsLoadingMovements(true);
      } else {
        setIsLoadingMoreMovements(true);
      }
      setMovementsError(null);

      const response = await stockService.getStockMovementsPage({
        branchId,
        productId: row.product.id,
        page,
        limit: movementHistoryLimit,
      });

      setProductMovements((current) =>
        page === 1 ? response.data : [...current, ...response.data]
      );
      setMovementsPagination(response.pagination);
    } catch (err) {
      console.error("Error cargando movimientos de stock:", err);
      setMovementsError("No pudimos cargar los movimientos del producto.");
    } finally {
      setIsLoadingMovements(false);
      setIsLoadingMoreMovements(false);
    }
  }

  function openProductMovements(row: ProductStockRow) {
    setSelectedMovementRow(row);
    setProductMovements([]);
    setMovementsPagination(null);
    setMovementsError(null);
    void loadProductMovements(row, 1);
  }

  function closeProductMovements(open: boolean) {
    if (open) return;

    setSelectedMovementRow(null);
    setProductMovements([]);
    setMovementsPagination(null);
    setMovementsError(null);
  }

  function loadMoreProductMovements() {
    if (!selectedMovementRow || !movementsPagination) return;

    void loadProductMovements(selectedMovementRow, movementsPagination.page + 1);
  }

  function closeCreateProductDialog(open: boolean) {
    if (pendingProduct.current) return;
    setIsCreateProductOpen(open);

    if (open) return;

    setProductForm(emptyProductForm);
    setProductError(null);
  }

  function openMovementDialog(type: BulkStockMovementType, product?: Product) {
    const initialSelectedIds = product ? [product.id] : [];
    const initialUnitCosts =
      product && type === "IN"
        ? { [product.id]: product.costPrice > 0 ? String(product.costPrice) : "" }
        : {};

    setMovementForm({
      type,
      reason: getDefaultReason(type),
      quantities: product ? { [product.id]: "" } : {},
      unitCosts: initialUnitCosts,
    });
    setSelectedProductIds(initialSelectedIds);
    setMovementStep(1);
    setMovementError(null);
    setIsMovementOpen(true);
  }

  function closeMovementDialog(open: boolean) {
    if (pendingMovement.current) return;
    setIsMovementOpen(open);

    if (open) return;

    setMovementForm(emptyMovementForm);
    setSelectedProductIds([]);
    setMovementStep(1);
    setMovementError(null);
  }

  function toggleSelectedProduct(product: Product) {
    const productId = product.id;

    setSelectedProductIds((current) => {
      const isSelected = current.includes(productId);

      if (isSelected) {
        setMovementForm((form) => {
          const quantities = { ...form.quantities };
          const unitCosts = { ...form.unitCosts };
          delete quantities[productId];
          delete unitCosts[productId];

          return { ...form, quantities, unitCosts };
        });

        return current.filter((id) => id !== productId);
      }

      setMovementForm((form) => ({
        ...form,
        quantities: {
          ...form.quantities,
          [productId]: "",
        },
        unitCosts: {
          ...form.unitCosts,
          [productId]:
            form.type === "IN" && product.costPrice > 0
              ? String(product.costPrice)
              : "",
        },
      }));

      return [...current, productId];
    });
    setMovementError(null);
  }

  function updateMovementQuantity(productId: number, quantity: string) {
    setMovementForm((current) => ({
      ...current,
      quantities: {
        ...current.quantities,
        [productId]: quantity,
      },
    }));
    setMovementError(null);
  }

  function updateMovementUnitCost(productId: number, unitCost: string) {
    setMovementForm((current) => ({
      ...current,
      unitCosts: {
        ...current.unitCosts,
        [productId]: unitCost,
      },
    }));
    setMovementError(null);
  }

  function validateSelectedQuantities() {
    return selectedProductIds.every((productId) => {
      const quantity = Number(movementForm.quantities[productId]);
      const unitCost = Number(movementForm.unitCosts[productId]);
      const hasValidUnitCost =
        movementForm.type === "OUT" ||
        (Number.isFinite(unitCost) && unitCost >= 0);

      return Number.isFinite(quantity) && quantity > 0 && hasValidUnitCost;
    });
  }

  function goToNextMovementStep() {
    if (movementStep === 1 && selectedProductIds.length === 0) {
      setMovementError("Selecciona al menos un producto.");
      return;
    }

    if (movementStep === 2 && !validateSelectedQuantities()) {
      setMovementError(
        movementForm.type === "IN"
          ? "Completa cantidad y costo unitario validos para cada producto."
          : "Completa una cantidad mayor a cero para cada producto."
      );
      return;
    }

    setMovementError(null);
    setMovementStep((current) => (current === 1 ? 2 : 3));
  }

  function goToPreviousMovementStep() {
    setMovementError(null);
    setMovementStep((current) => (current === 3 ? 2 : 1));
  }

  async function handleCreateProduct(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingProduct.current) return;

    if (!branchId) return;

    const categoryId = Number(productForm.categoryId);

    if (!categoryId) {
      setProductError("Selecciona una categoria para el producto.");
      return;
    }

    const costPrice =
      productForm.costPrice.trim() === ""
        ? undefined
        : Number(productForm.costPrice);
    const salePrice =
      productForm.salePrice.trim() === ""
        ? undefined
        : Number(productForm.salePrice);
    const minimumQuantity =
      productForm.minimumQuantity.trim() === ""
        ? undefined
        : Number(productForm.minimumQuantity);

    if (
      (costPrice !== undefined &&
        (!Number.isFinite(costPrice) || costPrice < 0)) ||
      (salePrice !== undefined &&
        (!Number.isFinite(salePrice) || salePrice < 0)) ||
      (minimumQuantity !== undefined &&
        (!Number.isFinite(minimumQuantity) || minimumQuantity < 0))
    ) {
      setProductError("Ingresa valores validos para el producto.");
      return;
    }

    try {
      pendingProduct.current = true;
      setIsSavingProduct(true);
      setProductError(null);

      const payload: CreateProductDto = {
        category_id: categoryId,
        name: productForm.name.trim(),
        description: "",
        sku: "",
        unit: productForm.unit,
        branch_id: branchId,
        status: "active",
      };

      if (costPrice !== undefined) payload.cost_price = costPrice;
      if (salePrice !== undefined) payload.sale_price = salePrice;
      if (minimumQuantity !== undefined) {
        payload.minimum_quantity = minimumQuantity;
      }

      await stockService.createProduct(payload);
      setIsCreateProductOpen(false);
      setProductForm(emptyProductForm);
      await loadStockData(branchId);
      toast.success("Producto creado.");
    } catch (err) {
      console.error("Error creando producto:", err);
      setProductError(errorMessage(err));
    } finally {
      pendingProduct.current = false;
      setIsSavingProduct(false);
    }
  }

  async function handleCreateMovement() {
    if (pendingMovement.current) return;
    if (movementStep !== 3) return;

    if (!branchId) return;

    if (selectedProductIds.length === 0) {
      setMovementError("Selecciona al menos un producto.");
      return;
    }

    if (!validateSelectedQuantities()) {
      setMovementError(
        movementForm.type === "IN"
          ? "Completa cantidad y costo unitario validos para cada producto."
          : "Completa una cantidad mayor a cero para cada producto."
      );
      return;
    }

    try {
      pendingMovement.current = true;
      setIsSavingMovement(true);
      setMovementError(null);

      const response = await stockService.createBulkStockMovements({
        branchId,
        type: movementForm.type,
        reason: movementForm.reason,
        ...(movementForm.notes?.trim() ? { notes: movementForm.notes.trim() } : {}),
        items: selectedProductIds.map((productId) => {
          const item = {
            productId,
            quantity: Number(movementForm.quantities[productId]),
          };

          if (movementForm.type === "OUT") return item;

          return {
            ...item,
            unitCost: Number(movementForm.unitCosts[productId]),
          };
        }),
      });

      setIsMovementOpen(false);
      setMovementForm(emptyMovementForm);
      setSelectedProductIds([]);
      setMovementStep(1);
      await loadStockData(branchId);
      toast.success(
        movementForm.type === "OUT"
          ? `${formatNumber(response.count)} salidas registradas.`
          : `${formatNumber(response.count)} ingresos registrados.`
      );
    } catch (err) {
      console.error("Error registrando movimiento:", err);
      setMovementError(errorMessage(err));
    } finally {
      pendingMovement.current = false;
      setIsSavingMovement(false);
    }
  }

  return (
    <section className="flex min-w-0 flex-col gap-5">
      <div>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-foreground dark:text-white">
          Stock
        </h1>
        <p className="mt-1 hidden text-base text-muted-foreground md:block">
          Control de productos, existencias y movimientos de la sucursal.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button variant="outline" disabled={!branchId || activeProducts.length === 0} onClick={() => setIndividualOpen(true)}>Movimiento individual / Ajustar stock</Button>
        <Button variant="outline" disabled={!branchId || isLoading} onClick={() => { if (branchId) void loadStockData(branchId); }}>Actualizar</Button>
      </div>
      {individualOpen && branchId && <StockMovementDialog branchId={branchId} products={activeProducts} onClose={() => setIndividualOpen(false)} onSaved={() => { void loadStockData(branchId); }} />}
      {stockRecordId !== null && <StockRecordDialog key={stockRecordId} id={stockRecordId} kind="stock" onClose={() => setStockRecordId(null)} />}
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

      <div className="grid grid-cols-2 gap-3 md:hidden">
        {isLoading || isScopeLoading ? (
          Array.from({ length: 4 }, (_, index) => (
            <Skeleton className="h-28 rounded-lg" key={index} />
          ))
        ) : stockStats ? (
          <>
            <div className="flex min-h-28 flex-col justify-center rounded-lg border bg-white p-4 shadow-sm dark:border-white/15 dark:bg-card">
              <p className="text-3xl font-semibold text-foreground">
                {formatNumber(stockStats.totalProducts)}
              </p>
              <p className="mt-1 text-base text-muted-foreground dark:text-white">Productos</p>
            </div>
            <div className="flex min-h-28 flex-col justify-center rounded-lg border bg-white p-4 shadow-sm dark:border-white/15 dark:bg-card">
              <p className="text-3xl font-semibold text-foreground">
                {formatNumber(stockStats.lowStockProducts)}
              </p>
              <p className="mt-1 text-base text-muted-foreground dark:text-white">Stock bajo</p>
            </div>
            <div className="flex min-h-28 flex-col justify-center rounded-lg border bg-white p-4 shadow-sm dark:border-white/15 dark:bg-card">
              <p className="text-3xl font-semibold text-foreground">
                {formatNumber(stockStats.outOfStockProducts)}
              </p>
              <p className="mt-1 text-base text-muted-foreground dark:text-white">Sin stock</p>
            </div>
            <div className="flex min-h-28 flex-col justify-center rounded-lg border bg-white p-4 shadow-sm dark:border-white/15 dark:bg-card">
              <p className="text-2xl font-semibold text-foreground">
                {formatCurrency(stockStats.stockValue)}
              </p>
              <p className="mt-1 text-base text-muted-foreground dark:text-white">Valor stock</p>
            </div>
          </>
        ) : (
          <div className="col-span-2 rounded-lg border bg-white p-4 text-sm text-muted-foreground dark:bg-card">
            No hay estadisticas de stock para mostrar.
          </div>
        )}
      </div>

      <div className="hidden gap-4 md:grid md:grid-cols-2 xl:grid-cols-4">
        {isLoading || isScopeLoading ? (
          <StatsSkeleton />
        ) : stockStats ? (
          <>
            <StatCard
              icon={<PackageIcon className="size-5" />}
              label="Productos"
              value={formatNumber(stockStats.totalProducts)}
              helper="Registrados"
            />
            <StatCard
              icon={<TriangleAlertIcon className="size-5" />}
              label="Stock bajo"
              value={formatNumber(stockStats.lowStockProducts)}
              helper="Por debajo del minimo"
            />
            <StatCard
              icon={<BoxesIcon className="size-5" />}
              label="Sin stock"
              value={formatNumber(stockStats.outOfStockProducts)}
              helper="Sin unidades registradas"
            />
            <StatCard
              icon={<DollarSignIcon className="size-5" />}
              label="Valor stock"
              value={formatCurrency(stockStats.stockValue)}
              helper={<>Costo valorizado · Venta: {formatCurrency(stockStats.saleValue)}</>}
            />
          </>
        ) : (
          <div className="rounded-lg border p-4 text-base text-muted-foreground md:col-span-2 xl:col-span-4">
            No hay estadisticas de stock para mostrar.
          </div>
        )}
      </div>

      <div className="flex flex-col gap-3 md:hidden">
        <Button
          className="h-12 w-full rounded-lg bg-tertiary text-base text-white hover:bg-tertiary-deep"
          type="button"
          onClick={() => openMovementDialog("IN")}
          disabled={!branchId || activeProducts.length === 0}
        >
          <ArrowDownIcon className="size-4" />
          Ingresar stock
        </Button>

        <div className="grid grid-cols-2 gap-2">
          <Button
            className="h-10 rounded-lg text-base"
            type="button"
            variant={stockFilter === "all" ? "default" : "outline"}
            onClick={() => setStockFilter("all")}
          >
            Todos
          </Button>
          <Button
            className="h-10 rounded-lg text-base"
            type="button"
            variant={stockFilter === "low" ? "default" : "outline"}
            onClick={() => setStockFilter("low")}
          >
            Bajo
          </Button>
          <Button
            className="h-10 rounded-lg text-base"
            type="button"
            variant={stockFilter === "out" ? "default" : "outline"}
            onClick={() => setStockFilter("out")}
          >
            Sin stock
          </Button>
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="h-10 w-full rounded-lg bg-white py-0 text-base data-[size=default]:h-10 dark:bg-card">
              <SelectValue placeholder="Categoria">
                {mobileSelectedCategory?.name ?? "Categoria"}
              </SelectValue>
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {categories.map((category) => (
                <SelectItem value={String(category.id)} key={category.id}>
                  {category.name || `Categoria #${category.id}`}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-foreground dark:text-white">
            Productos
          </h2>
          <div className="relative mt-3">
            <SearchIcon className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="h-11 rounded-lg bg-white pl-9 text-base dark:bg-card"
              placeholder="Buscar producto"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
            />
          </div>
        </div>

        {isLoading || isScopeLoading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }, (_, index) => (
              <Skeleton className="h-36 rounded-lg" key={index} />
            ))}
          </div>
        ) : filteredRows.length > 0 ? (
          <div className="space-y-3">
            {filteredRows.map((row) => (
              <article
                className="rounded-lg border border-tertiary/15 bg-white p-4 shadow-sm dark:border-white/15 dark:bg-card"
                key={row.product.id}
              >
                <button
                  className="block w-full text-left"
                  type="button"
                  onClick={() => openProductMovements(row)}
                >
                  <p className="text-xl font-semibold leading-6 text-foreground dark:text-white">
                    {row.product.name || `Producto #${row.product.id}`}
                  </p>
                  <p className="mt-1 text-base text-muted-foreground">
                    {row.category?.name ?? `Categoria #${row.product.categoryId}`}
                  </p>
                </button>

                {row.stock && <Button variant="ghost" size="sm" onClick={() => setStockRecordId(row.stock!.id)}>Ver registro de stock</Button>}
                <div className="mt-5 grid grid-cols-[3.5rem_minmax(0,1fr)_3.5rem] items-center gap-4">
                  <Button
                    aria-label="Registrar salida"
                    className="size-14 rounded-lg bg-tertiary/5 text-xl font-semibold text-foreground hover:bg-tertiary/10 dark:bg-card dark:text-white dark:hover:bg-secondary"
                    size="icon"
                    type="button"
                    variant="outline"
                    onClick={() => openMovementDialog("OUT", row.product)}
                    disabled={!branchId}
                  >
                    -
                  </Button>
                  <div className="min-w-0 text-center">
                    <p
                      className={cn(
                        "text-4xl font-semibold leading-none",
                        row.isOutOfStock
                          ? "text-red-600 dark:text-red-400"
                          : row.isLowStock
                            ? "text-amber-500"
                            : "text-foreground dark:text-white"
                      )}
                    >
                      {formatNumber(row.quantity)}
                    </p>
                    <p className="mt-1 text-sm font-medium text-muted-foreground">
                      {getUnitAbbreviation(row.product.unit)}
                    </p>
                  </div>
                  <Button
                    aria-label="Ingresar stock"
                    className="size-14 rounded-lg bg-tertiary/5 text-xl font-semibold text-foreground hover:bg-tertiary/10 dark:bg-card dark:text-white dark:hover:bg-secondary"
                    size="icon"
                    type="button"
                    variant="outline"
                    onClick={() => openMovementDialog("IN", row.product)}
                    disabled={!branchId}
                  >
                    +
                  </Button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-tertiary/20 bg-white p-6 text-center text-sm text-muted-foreground dark:bg-card">
            No hay productos para mostrar.
          </div>
        )}
      </div>

      <div className="hidden rounded-lg border border-tertiary/15 bg-white shadow-sm dark:bg-card md:block">
        <div className="flex flex-col gap-4 border-b border-tertiary/15 p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="text-xl font-semibold text-foreground dark:text-white">
                Productos en stock
              </h2>
              <p className="text-sm text-muted-foreground">
                Inventario actual con alertas simples por producto.
              </p>
            </div>

            <div className="flex w-full flex-col gap-2 sm:flex-row lg:w-auto">
              <Button
                className="h-11 bg-tertiary px-4 text-base text-white hover:bg-tertiary-deep"
                type="button"
                onClick={() => setIsCreateProductOpen(true)}
                disabled={!branchId || isScopeLoading}
              >
                <PlusIcon />
                Crear producto
              </Button>
              <Button
                className="h-11 px-4 text-base"
                type="button"
                variant="outline"
                onClick={() => openMovementDialog("IN")}
                disabled={!branchId || activeProducts.length === 0}
              >
                <ArrowDownIcon className="size-4" />
                Ingresar mercaderia
              </Button>
              <Button
                className="h-11 px-4 text-base"
                type="button"
                variant="outline"
                onClick={() => openMovementDialog("OUT")}
                disabled={!branchId || activeProducts.length === 0}
              >
                <ArrowUpIcon className="size-4" />
                Registrar salida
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
              <div className="grid grid-cols-3 gap-2 sm:flex">
                <Button
                  className="h-11 px-4 text-base"
                  type="button"
                  variant={stockFilter === "all" ? "default" : "outline"}
                  onClick={() => setStockFilter("all")}
                >
                  Todos
                </Button>
                <Button
                  className="h-11 px-4 text-base"
                  type="button"
                  variant={stockFilter === "out" ? "default" : "outline"}
                  onClick={() => setStockFilter("out")}
                >
                  Sin stock
                </Button>
                <Button
                  className="h-11 px-4 text-base"
                  type="button"
                  variant={stockFilter === "low" ? "default" : "outline"}
                  onClick={() => setStockFilter("low")}
                >
                  Bajo stock
                </Button>
              </div>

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
          <TableSkeleton />
        ) : filteredRows.length > 0 ? (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Minimo</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="w-28 text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredRows.map((row) => (
                <TableRow
                  className="cursor-pointer"
                  key={row.product.id}
                  tabIndex={0}
                  onClick={() => openProductMovements(row)}
                  onKeyDown={(event) => {
                    if (isInteractiveElement(event.target)) return;

                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      openProductMovements(row);
                    }
                  }}
                >
                  <TableCell>
                    <p className="font-medium text-foreground dark:text-white">
                      {row.product.name || `Producto #${row.product.id}`}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {getUnitLabel(row.product.unit)}
                    </p>
                  </TableCell>
                  <TableCell>
                    {row.category?.name ?? `Categoria #${row.product.categoryId}`}
                  </TableCell>
                  <TableCell>
                    <span
                      className={
                        row.isOutOfStock
                          ? "font-semibold text-red-600 dark:text-red-400"
                          : row.isLowStock
                            ? "font-semibold text-amber-600 dark:text-amber-400"
                            : "font-semibold text-foreground dark:text-white"
                      }
                    >
                      {formatNumber(row.quantity)}{" "}
                      {getUnitAbbreviation(row.product.unit)}
                    </span>
                  </TableCell>
                  <TableCell>
                    {formatNumber(row.minimumQuantity)}{" "}
                    {getUnitAbbreviation(row.product.unit)}
                  </TableCell>
                  <TableCell>
                    {row.isOutOfStock ? (
                      <Badge className="border-red-200 bg-red-50 text-red-700 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200">
                        Sin stock
                      </Badge>
                    ) : row.isLowStock ? (
                      <Badge className="border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
                        Bajo stock
                      </Badge>
                    ) : (
                      <Badge className="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/70 dark:bg-emerald-950/40 dark:text-emerald-200">
                        Disponible
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center justify-end gap-1">
                      {row.stock && <Button variant="ghost" size="sm" onClick={(event) => { event.stopPropagation(); setStockRecordId(row.stock!.id); }}>Detalle</Button>}
                      <Button
                        aria-label="Registrar salida"
                        size="icon"
                        type="button"
                        variant="ghost"
                        onClick={(event) => {
                          event.stopPropagation();
                          openMovementDialog("OUT", row.product);
                        }}
                        disabled={!branchId}
                      >
                        <ArrowUpIcon className="size-4" />
                      </Button>
                      <Button
                        aria-label="Ingresar mercaderia"
                        size="icon"
                        type="button"
                        variant="ghost"
                        onClick={(event) => {
                          event.stopPropagation();
                          openMovementDialog("IN", row.product);
                        }}
                        disabled={!branchId}
                      >
                        <ArrowDownIcon className="size-4" />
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

      <Dialog
        open={Boolean(selectedMovementRow)}
        onOpenChange={closeProductMovements}
      >
        <DialogContent
          className="max-h-[90svh] overflow-y-auto sm:max-w-6xl"
          closeButtonClassName="top-3 right-3 size-11"
          closeIconClassName="size-6"
        >
          <DialogHeader>
            <div className="pr-10">
              <DialogTitle>
                {selectedMovementRow?.product.name ?? "Movimientos"}
              </DialogTitle>
              {selectedMovementRow && (
                <p className="mt-2 text-base text-muted-foreground">
                  {selectedMovementRow.category?.name ??
                    `Categoria #${selectedMovementRow.product.categoryId}`}{" "}
                  · {getUnitLabel(selectedMovementRow.product.unit)}
                </p>
              )}
            </div>
          </DialogHeader>

          {selectedMovementRow && (
            <div className="space-y-6">
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="rounded-lg border border-tertiary/15 p-4">
                  <p className="text-sm text-muted-foreground">Stock actual</p>
                  <p className="mt-1 text-3xl font-semibold text-foreground dark:text-white">
                    {formatNumber(selectedMovementRow.quantity)}{" "}
                    {getUnitAbbreviation(selectedMovementRow.product.unit)}
                  </p>
                </div>
                <div className="rounded-lg border border-tertiary/15 p-4">
                  <p className="text-sm text-muted-foreground">Cantidad minima</p>
                  <p className="mt-1 text-3xl font-semibold text-foreground dark:text-white">
                    {formatNumber(selectedMovementRow.minimumQuantity)}{" "}
                    {getUnitAbbreviation(selectedMovementRow.product.unit)}
                  </p>
                </div>
                <div className="rounded-lg border border-tertiary/15 p-4">
                  <p className="text-sm text-muted-foreground">Precio costo</p>
                  <p className="mt-1 text-3xl font-semibold text-foreground dark:text-white">
                    {formatCurrency(selectedMovementRow.product.costPrice)}
                  </p>
                </div>
                <div className="rounded-lg border border-tertiary/15 p-4">
                  <p className="text-sm text-muted-foreground">Precio venta</p>
                  <p className="mt-1 text-3xl font-semibold text-foreground dark:text-white">
                    {formatCurrency(selectedMovementRow.product.salePrice)}
                  </p>
                </div>
              </div>

              {movementsError && (
                <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-base text-red-950 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200">
                  {movementsError}
                </div>
              )}

              <div className="rounded-lg border border-tertiary/15 bg-white dark:bg-card">
                <div className="flex flex-col gap-3 border-b border-tertiary/15 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex size-10 items-center justify-center rounded-lg bg-tertiary/10 text-tertiary">
                      <HistoryIcon className="size-5" />
                    </div>
                    <div>
                      <h3 className="text-lg font-semibold text-foreground dark:text-white">
                        Historial de movimientos
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {movementsPagination
                          ? `${formatNumber(productMovements.length)} de ${formatNumber(
                              movementsPagination.total
                            )} movimientos`
                          : "Ultimos movimientos del producto"}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    Actualizado{" "}
                    {formatDateTime(selectedMovementRow.stock?.updatedAt ?? "")}
                  </p>
                </div>

                {isLoadingMovements ? (
                  <TableSkeleton />
                ) : productMovements.length > 0 ? (
                  <div className="max-h-[50svh] overflow-y-auto px-4 py-2">
                    <div className="relative ml-5 space-y-1 border-l border-tertiary/15 py-2 dark:border-border">
                      {productMovements.map((movement) => (
                        <div
                          className="relative grid gap-3 py-4 pl-8 md:grid-cols-[1.2fr_1fr_1fr_1.25fr_1.15fr] md:items-center"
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
                          <p className="text-sm font-semibold uppercase text-foreground dark:text-white">
                            {getMovementTypeLabel(movement.type)}
                          </p>
                          <p
                            className={
                              movement.type === "OUT"
                                ? "text-lg font-semibold text-red-600 dark:text-red-400"
                                : movement.type === "ADJUSTMENT"
                                  ? "text-lg font-semibold text-tertiary"
                                  : "text-lg font-semibold text-emerald-600 dark:text-emerald-400"
                            }
                          >
                            {getMovementQuantityLabel(movement)}{" "}
                            {getUnitAbbreviation(selectedMovementRow.product.unit)}
                          </p>
                          <div>
                            <p className="text-base font-medium text-foreground dark:text-white">
                              {getReasonLabel(movement.reason)}
                            </p>
                            <p className="mt-1 text-sm text-muted-foreground">
                              {formatNumber(movement.previousQuantity)} a{" "}
                              {formatNumber(movement.newQuantity)}{" "}
                              {getUnitAbbreviation(selectedMovementRow.product.unit)}
                            </p>
                          </div>
                          <p className="text-sm text-muted-foreground md:text-left">
                            {movement.createdByUserName ||
                              `Usuario #${movement.createdByUserId || "-"}`}
                          </p>
                          {movement.notes && (
                            <p className="rounded-lg bg-muted/50 px-3 py-2 text-sm text-muted-foreground md:col-span-5">
                              {movement.notes}
                            </p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="p-6 text-sm text-muted-foreground">
                    No hay movimientos para este producto.
                  </div>
                )}

                {movementsPagination &&
                  movementsPagination.page < movementsPagination.totalPages && (
                    <div className="flex justify-center border-t border-tertiary/15 p-4">
                      <Button
                        className="h-10 px-4"
                        type="button"
                        variant="outline"
                        onClick={loadMoreProductMovements}
                        disabled={isLoadingMoreMovements}
                      >
                        {isLoadingMoreMovements ? (
                          <LoaderCircleIcon className="size-4 animate-spin" />
                        ) : (
                          <ChevronDownIcon className="size-4" />
                        )}
                        Mostrar mas
                      </Button>
                    </div>
                  )}
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={isCreateProductOpen} onOpenChange={closeCreateProductDialog}>
        <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-xl">
          <DialogHeader>
            <DialogTitle>Crear producto</DialogTitle>
          </DialogHeader>

          <form className="space-y-5" onSubmit={handleCreateProduct}>
            {productError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-base text-red-950 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200">
                {productError}
              </div>
            )}

            {activeCategories.length === 0 && (
              <div className="rounded-lg border border-amber-300 bg-amber-50 p-4 text-base text-amber-900 dark:border-amber-900/70 dark:bg-amber-950/40 dark:text-amber-200">
                Necesitas una categoria activa para crear productos.
              </div>
            )}

            <div className="grid gap-4">
              <div className="space-y-2">
                <Label className="text-base" htmlFor="stock-product-name">
                  Nombre
                </Label>
                <Input
                  className="h-11 text-base"
                  id="stock-product-name"
                  placeholder="Agua mineral 500ml"
                  value={productForm.name}
                  onChange={(event) =>
                    setProductForm((current) => ({
                      ...current,
                      name: event.target.value,
                    }))
                  }
                  disabled={isSavingProduct}
                  required
                />
              </div>

              <div className="space-y-2">
                <Label className="text-base" htmlFor="stock-product-category">
                  Categoria
                </Label>
                <Select
                  value={productForm.categoryId}
                  onValueChange={(value) =>
                    setProductForm((current) => ({
                      ...current,
                      categoryId: value,
                    }))
                  }
                  disabled={isSavingProduct || activeCategories.length === 0}
                >
                  <SelectTrigger
                    className="h-11 w-full py-0 text-base data-[size=default]:h-11"
                    id="stock-product-category"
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

              <div className="grid gap-4">
                <div className="space-y-2">
                  <Label className="text-base" htmlFor="stock-product-unit">
                    Unidad
                  </Label>
                  <Select
                    value={productForm.unit}
                    onValueChange={(value) =>
                      setProductForm((current) => ({
                        ...current,
                        unit: value as ProductUnit,
                      }))
                    }
                    disabled={isSavingProduct}
                  >
                    <SelectTrigger
                      className="h-11 w-full py-0 text-base data-[size=default]:h-11"
                      id="stock-product-unit"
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
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label className="text-base" htmlFor="stock-product-cost">
                    Precio costo
                  </Label>
                  <Input
                    className="h-11 text-base"
                    id="stock-product-cost"
                    min="0"
                    placeholder="1200.50"
                    step="0.01"
                    type="number"
                    value={productForm.costPrice}
                    onChange={(event) =>
                      setProductForm((current) => ({
                        ...current,
                        costPrice: event.target.value,
                      }))
                    }
                    disabled={isSavingProduct}
                  />
                </div>

                <div className="space-y-2">
                  <Label className="text-base" htmlFor="stock-product-sale">
                    Precio venta
                  </Label>
                  <Input
                    className="h-11 text-base"
                    id="stock-product-sale"
                    min="0"
                    placeholder="1800"
                    step="0.01"
                    type="number"
                    value={productForm.salePrice}
                    onChange={(event) =>
                      setProductForm((current) => ({
                        ...current,
                        salePrice: event.target.value,
                      }))
                    }
                    disabled={isSavingProduct}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label className="text-base" htmlFor="stock-product-minimum">
                  Cantidad minima
                </Label>
                <Input
                  className="h-11 text-base"
                  id="stock-product-minimum"
                  min="0"
                  placeholder="3"
                  step="0.01"
                  type="number"
                  value={productForm.minimumQuantity}
                  onChange={(event) =>
                    setProductForm((current) => ({
                      ...current,
                      minimumQuantity: event.target.value,
                    }))
                  }
                  disabled={isSavingProduct}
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
                onClick={() => closeCreateProductDialog(false)}
                disabled={isSavingProduct}
              >
                Cancelar
              </Button>
              <Button
                className="h-11 px-4 text-base"
                type="submit"
                disabled={isSavingProduct || activeCategories.length === 0}
              >
                {isSavingProduct && (
                  <LoaderCircleIcon className="size-4 animate-spin" />
                )}
                Crear producto
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isMovementOpen} onOpenChange={closeMovementDialog}>
        <DialogContent
          className="max-h-[90svh] grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden p-0 sm:max-w-4xl"
          closeButtonClassName="top-3 right-3 size-11"
          closeIconClassName="size-6"
        >
          <DialogHeader className="px-6 pb-0 pt-6">
            <DialogTitle>
              {movementForm.type === "OUT"
                ? "Registrar salida"
                : "Ingresar mercaderia"}
            </DialogTitle>
            <p className="text-base font-semibold text-foreground dark:text-white">
              Paso {movementStep} de 3
            </p>
          </DialogHeader>

          <div className="min-h-0 space-y-5 overflow-y-auto px-6 pb-4">
            {movementStep === 3 && <div className="space-y-2"><Label htmlFor="bulk-notes">Notas (opcional)</Label><Input id="bulk-notes" value={movementForm.notes ?? ""} disabled={isSavingMovement} onChange={(event) => setMovementForm((current) => ({ ...current, notes: event.target.value }))} /></div>}
            {movementError && (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-base text-red-950 dark:border-red-900/70 dark:bg-red-950/40 dark:text-red-200">
                {movementError}
              </div>
            )}

            {movementStep === 1 && (
              <div className="space-y-4">
                <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground dark:text-white">
                      Seleccionar productos
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {selectedProductIds.length} seleccionados
                    </p>
                  </div>
                </div>

                {activeProducts.length > 0 ? (
                  <div className="grid max-h-[48svh] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
                    {activeProducts.map((product) => {
                      const row = rowByProductId[product.id];
                      const isSelected = selectedProductIds.includes(product.id);

                      return (
                        <button
                          className={
                            isSelected
                              ? "rounded-lg border border-tertiary bg-tertiary/10 p-4 text-left shadow-sm outline-none ring-2 ring-tertiary/20 transition dark:bg-tertiary/15"
                              : "rounded-lg border border-tertiary/15 bg-white p-4 text-left shadow-sm outline-none transition hover:border-tertiary/40 hover:bg-tertiary/5 dark:bg-card dark:hover:bg-accent"
                          }
                          disabled={isSavingMovement}
                          key={product.id}
                          type="button"
                          onClick={() => toggleSelectedProduct(product)}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="truncate font-semibold text-foreground dark:text-white">
                                {product.name || `Producto #${product.id}`}
                              </p>
                              <p className="mt-1 truncate text-xs text-muted-foreground">
                                {row?.category?.name ??
                                  `Categoria #${product.categoryId}`}
                              </p>
                            </div>
                            <span
                              className={
                                isSelected
                                  ? "flex size-7 items-center justify-center rounded-lg bg-tertiary text-white"
                                  : "flex size-7 items-center justify-center rounded-lg border border-tertiary/20 text-transparent"
                              }
                            >
                              <CheckIcon className="size-4" />
                            </span>
                          </div>
                          <div className="mt-4 flex items-center justify-between gap-3 text-sm">
                            <span className="text-muted-foreground">Stock</span>
                            <span className="font-semibold text-foreground dark:text-white">
                              {formatNumber(row?.quantity ?? 0)}{" "}
                              {getUnitAbbreviation(product.unit)}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="rounded-lg border p-6 text-sm text-muted-foreground">
                    No hay productos activos para seleccionar.
                  </div>
                )}
              </div>
            )}

            {movementStep === 2 && (
              <div className="space-y-4">
                <div>
                  <h3 className="text-lg font-semibold text-foreground dark:text-white">
                    Completar cantidades
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {movementForm.type === "IN"
                      ? "Ingresa cantidad y costo unitario por cada producto."
                      : "Ingresa una cantidad mayor a cero por cada producto."}
                  </p>
                </div>

                <div className="grid max-h-[48svh] gap-3 overflow-y-auto pr-1">
                  {selectedRows.map((row) => (
                    <div
                      className={
                        movementForm.type === "IN"
                          ? "grid gap-4 rounded-lg border border-tertiary/15 bg-white p-4 shadow-sm lg:grid-cols-[minmax(0,1fr)_150px_150px_170px_170px] lg:items-center dark:bg-card"
                          : "grid gap-4 rounded-lg border border-tertiary/15 bg-white p-4 shadow-sm lg:grid-cols-[minmax(0,1fr)_180px_180px_180px] lg:items-center dark:bg-card"
                      }
                      key={row.product.id}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground dark:text-white">
                          {row.product.name || `Producto #${row.product.id}`}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          Stock actual
                        </p>
                        <p className="mt-1 text-2xl font-semibold text-foreground dark:text-white">
                          {formatNumber(row.quantity)}{" "}
                          {getUnitAbbreviation(row.product.unit)}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-muted-foreground">
                          Nueva cantidad
                        </p>
                        <p className="mt-1 text-3xl font-semibold text-foreground dark:text-white">
                          {formatNumber(getProjectedQuantity(row, movementForm))}{" "}
                          {getUnitAbbreviation(row.product.unit)}
                        </p>
                      </div>
                      {movementForm.type === "IN" && (
                        <div className="space-y-2">
                          <Label
                            htmlFor={`stock-unit-cost-${row.product.id}`}
                          >
                            Costo unitario
                          </Label>
                          <Input
                            className="h-11 text-base"
                            id={`stock-unit-cost-${row.product.id}`}
                            min="0"
                            placeholder="1200.50"
                            step="0.01"
                            type="number"
                            value={
                              movementForm.unitCosts[row.product.id] ?? ""
                            }
                            onChange={(event) =>
                              updateMovementUnitCost(
                                row.product.id,
                                event.target.value
                              )
                            }
                            disabled={isSavingMovement}
                            required
                          />
                        </div>
                      )}
                      <div className="space-y-2">
                        <Label htmlFor={`stock-quantity-${row.product.id}`}>
                          Cantidad
                        </Label>
                        <Input
                          className="h-11 text-base"
                          id={`stock-quantity-${row.product.id}`}
                          min="0"
                          step="0.01"
                          type="number"
                          value={movementForm.quantities[row.product.id] ?? ""}
                          onChange={(event) =>
                            updateMovementQuantity(
                              row.product.id,
                              event.target.value
                            )
                          }
                          disabled={isSavingMovement}
                          required
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {movementStep === 3 && (
              <div className="space-y-4">
                <div className="space-y-3">
                  <Label className="text-base">Motivo</Label>
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {getReasonOptions(movementForm.type).map((reason) => {
                      const isSelected = movementForm.reason === reason.value;
                      const isPrimaryReason =
                        reason.value === getDefaultReason(movementForm.type);

                      return (
                        <Button
                          className={
                            isSelected
                              ? "h-auto min-h-12 min-w-0 justify-start whitespace-normal px-4 text-left text-base font-semibold"
                              : isPrimaryReason
                                ? "h-auto min-h-12 min-w-0 justify-start whitespace-normal border-tertiary/30 px-4 text-left text-base font-semibold"
                                : "h-auto min-h-12 min-w-0 justify-start whitespace-normal px-4 text-left text-base"
                          }
                          key={reason.value}
                          type="button"
                          variant={isSelected ? "default" : "outline"}
                          onClick={() =>
                            setMovementForm((current) => ({
                              ...current,
                              reason: reason.value,
                            }))
                          }
                          disabled={isSavingMovement}
                        >
                          {isSelected && <CheckIcon className="size-4" />}
                          {reason.label}
                        </Button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-3">
                  <div>
                    <h3 className="text-lg font-semibold text-foreground dark:text-white">
                      Resumen
                    </h3>
                    <p className="text-sm text-muted-foreground">
                      {selectedRows.length} productos para confirmar.
                    </p>
                  </div>

                  <div className="grid gap-3">
                    {selectedRows.map((row) => {
                      const quantity = Number(
                        movementForm.quantities[row.product.id]
                      );
                      const unit = getUnitAbbreviation(row.product.unit);
                      const projectedQuantity = getProjectedQuantity(
                        row,
                        movementForm
                      );

                      return (
                        <article
                          className="rounded-lg border border-tertiary/15 bg-white p-4 shadow-sm dark:bg-card"
                          key={row.product.id}
                        >
                          <p className="text-base font-semibold text-foreground dark:text-white">
                            {row.product.name || `Producto #${row.product.id}`}
                          </p>

                          <div className="mt-4 grid grid-cols-2 gap-3 text-sm">
                            <div className="rounded-lg bg-muted/40 p-3">
                              <p className="text-muted-foreground">
                                Stock actual
                              </p>
                              <p className="mt-1 text-lg font-semibold text-foreground dark:text-white">
                                {formatNumber(row.quantity)} {unit}
                              </p>
                            </div>
                            <div className="rounded-lg bg-muted/40 p-3">
                              <p className="text-muted-foreground">
                                {movementForm.type === "OUT"
                                  ? "Salen"
                                  : "Ingresan"}
                              </p>
                              <p className="mt-1 text-lg font-semibold text-foreground dark:text-white">
                                {formatNumber(quantity)} {unit}
                              </p>
                            </div>
                            {movementForm.type === "IN" && (
                              <div className="rounded-lg bg-muted/40 p-3">
                                <p className="text-muted-foreground">
                                  Costo unitario
                                </p>
                                <p className="mt-1 text-lg font-semibold text-foreground dark:text-white">
                                  {formatCurrency(
                                    Number(
                                      movementForm.unitCosts[row.product.id]
                                    )
                                  )}
                                </p>
                              </div>
                            )}
                            <div className="rounded-lg bg-tertiary/5 p-3 dark:bg-muted">
                              <p className="text-muted-foreground">
                                Nuevo stock
                              </p>
                              <p className="mt-1 text-lg font-semibold text-foreground dark:text-white">
                                {formatNumber(projectedQuantity)} {unit}
                              </p>
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

          <DialogFooter className="border-t bg-background px-6 py-4 sm:justify-center">
            <div className="grid w-full grid-cols-2 gap-3 sm:flex sm:flex-wrap sm:justify-center">
              <Button
                className="h-12 px-5 text-base font-semibold"
                type="button"
                variant="outline"
                onClick={() => closeMovementDialog(false)}
                disabled={isSavingMovement}
              >
                Cancelar
              </Button>
              {movementStep > 1 && (
                <Button
                  className="h-12 px-5 text-base font-semibold"
                  type="button"
                  variant="outline"
                  onClick={goToPreviousMovementStep}
                  disabled={isSavingMovement}
                >
                  Atrás
                </Button>
              )}
              {movementStep < 3 ? (
                <Button
                  className={cn(
                    "h-12 px-5 text-base font-semibold",
                    movementStep > 1 && "col-span-2"
                  )}
                  type="button"
                  onClick={goToNextMovementStep}
                  disabled={isSavingMovement || activeProducts.length === 0}
                >
                  Siguiente
                </Button>
              ) : (
                <Button
                  className="col-span-2 h-12 px-5 text-base font-semibold"
                  type="button"
                  onClick={handleCreateMovement}
                  disabled={isSavingMovement || activeProducts.length === 0}
                >
                  {isSavingMovement && (
                    <LoaderCircleIcon className="size-4 animate-spin" />
                  )}
                  Confirmar
                </Button>
              )}
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
