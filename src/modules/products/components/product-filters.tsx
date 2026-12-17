import { CatalogSearch } from "@/components/catalog/catalog-controls";
import { TableFilterSelect } from "@/components/catalog/table-controls";
import type { ProductCategory } from "@/modules/product-categories/product-categories.types";
import { type ProductFilters } from "../products-view";

export function ProductFiltersBar({ value, onChange, categories }: { value: ProductFilters; onChange: (value: ProductFilters) => void; categories: ProductCategory[] }) {
  return <div className="flex min-w-0 flex-col gap-1.5">
    <div className="flex min-w-0 flex-col justify-between gap-3 xl:flex-row xl:items-center">
      <CatalogSearch value={value.search} onChange={(search) => onChange({ ...value, search })} placeholder="Buscar por nombre, SKU o categoría..." />
      <div role="group" aria-label="Filtros de productos" className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:justify-end">
        <TableFilterSelect label="Filtrar por categoría" value={value.category} onChange={(category) => onChange({ ...value, category })} options={[["all", "Todas las categorías"], ["none", "Sin categoría"], ...categories.map((category): [string, string] => [String(category.id), category.name])]} />
        <TableFilterSelect label="Filtrar por precio de venta" value={value.amount} onChange={(amount) => onChange({ ...value, amount: amount as ProductFilters["amount"] })} options={[["all", "Todos los precios"], ["low", "Hasta $10.000"], ["medium", "$10.000 a $50.000"], ["high", "Desde $50.000"]]} />
        <TableFilterSelect label="Filtrar por estado" value={value.status} onChange={(status) => onChange({ ...value, status: status as ProductFilters["status"] })} options={[["all", "Todos los estados"], ["active", "Activo"], ["inactive", "Inactivo"]]} />
      </div>
    </div>
  </div>;
}
