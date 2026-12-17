import { Fragment } from "react";
import { Link, useLocation } from "react-router-dom";
import { APP_ROUTES } from "@/config/app.routes";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";

type Crumb = { label: string; to: string };
const panel = APP_ROUTES.panel;
const stock: Crumb = { label: "Stock", to: panel.stock };
const products: Crumb = { label: "Productos", to: panel.products };
const sections: Record<string, Crumb[]> = {
  [panel.root]: [{ label: "Inicio", to: panel.root }],
  [panel.products]: [products],
  [panel.categories]: [products, { label: "Categorías", to: panel.categories }],
  [panel.sales]: [{ label: "Ventas", to: panel.sales }],
  [panel.customers]: [{ label: "Clientes", to: panel.customers }],
  [panel.analytics]: [{ label: "Estadísticas", to: panel.analytics }],
  [panel.door]: [{ label: "Control de puerta", to: panel.door }],
  [panel.stock]: [stock, { label: "Existencias", to: panel.stock }],
  [panel.stockProducts]: [stock, { label: "Productos", to: panel.stockProducts }],
  [panel.stockCategories]: [stock, { label: "Categorías", to: panel.stockCategories }],
  [panel.stockMovements]: [stock, { label: "Movimientos", to: panel.stockMovements }],
};

export function PanelBreadcrumb() {
  const { pathname } = useLocation();
  const crumbs = [{ label: "Panel administrador", to: panel.root }, ...(sections[pathname.replace(/\/$/, "")] ?? [])];

  return <Breadcrumb aria-label="Ubicación en el panel" className="min-w-0">
    <BreadcrumbList className="gap-x-2 gap-y-1 text-sm font-medium sm:gap-x-3 sm:text-base">
      {crumbs.map((crumb, index) => <Fragment key={`${crumb.to}-${index}`}>
        {index > 0 && <BreadcrumbSeparator className="text-muted-foreground/60" />}
        <BreadcrumbItem>
          {index === crumbs.length - 1
            ? <BreadcrumbPage className="font-semibold tracking-tight">{crumb.label}</BreadcrumbPage>
            : <BreadcrumbLink asChild className="text-foreground/65 hover:text-tertiary"><Link to={crumb.to}>{crumb.label}</Link></BreadcrumbLink>}
        </BreadcrumbItem>
      </Fragment>)}
    </BreadcrumbList>
  </Breadcrumb>;
}
