import { Navigate, Route, Routes } from "react-router-dom";
import { lazy, Suspense } from "react";
import { AnalyticsSkeleton } from "@/modules/analytics/components/analytics-skeleton";

import { APP_ROUTES } from "@/config/app.routes";
import LoginPage from "@/modules/auth/pages/login";
import { ProtectedRoute } from "@/modules/auth/components/protected-route";
import PanelLayout from "@/modules/panel/components/panel-layout";
import PanelHomePage from "@/modules/panel/pages/panel-home.page";
import ProductsPage from "@/modules/products/pages/products.page";
import CategoriesPage from "@/modules/product-categories/pages/categories.page";
import TapPage from "@/modules/tap/pages/tap.page";
import SalesPage from "@/modules/sales/pages/sales.page";
import CustomersPage from "@/modules/customers/pages/customers.page";
import StockPage from "@/modules/stock/pages/stock.page";
import StockProductsPage from "@/modules/stock/pages/products.page";
import StockCategoriesPage from "@/modules/stock/pages/categories.page";
import StockMovementsPage from "@/modules/stock/pages/movements.page";
import DoorControlPage from "@/modules/esp32/pages/door-control.page";

const AnalyticsPage = lazy(() => import("@/modules/analytics/pages/analytics.page"));

export default function App() {
  return (
    <Routes>
      <Route path={APP_ROUTES.tap.root} element={<TapPage />} />
      <Route path={`${APP_ROUTES.auth.login}/*`} element={<LoginPage />} />
      <Route element={<ProtectedRoute />}>
        <Route path={APP_ROUTES.panel.root} element={<PanelLayout />}>
          <Route index element={<PanelHomePage />} />
          <Route path={APP_ROUTES.panel.products} element={<ProductsPage />} />
          <Route path={APP_ROUTES.panel.categories} element={<CategoriesPage />} />
          <Route path={APP_ROUTES.panel.sales} element={<SalesPage />} />
          <Route path={APP_ROUTES.panel.customers} element={<CustomersPage />} />
          <Route path={APP_ROUTES.panel.analytics} element={<Suspense fallback={<AnalyticsSkeleton />}><AnalyticsPage /></Suspense>} />
          <Route path={APP_ROUTES.panel.door} element={<DoorControlPage />} />
          <Route path={APP_ROUTES.panel.stock} element={<StockPage />} />
          <Route path={APP_ROUTES.panel.stockProducts} element={<StockProductsPage />} />
          <Route path={APP_ROUTES.panel.stockCategories} element={<StockCategoriesPage />} />
          <Route path={APP_ROUTES.panel.stockMovements} element={<StockMovementsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to={APP_ROUTES.panel.root} replace />} />
    </Routes>
  );
}
