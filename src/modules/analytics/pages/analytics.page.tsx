import { useState } from "react";
import { useAuth } from "@clerk/react";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuthUser } from "@/modules/auth/auth.context";
import { ANALYTICS_TIME_ZONE } from "../analytics.config";
import { businessToday } from "../analytics-period";
import { createAnalyticsCache } from "../analytics-query";
import type { AnalyticsFilter } from "../analytics.types";
import { CheckoutTimeSection } from "../components/checkout-time-section";
import { KpiSection } from "../components/kpi-section";
import { PeriodFilter } from "../components/period-filter";
import { RevenueChart } from "../components/revenue-chart";
import { SalesByHourChart } from "../components/sales-by-hour-chart";
import { TopProductsChart } from "../components/top-products-chart";
import { useAnalytics } from "../use-analytics";

export default function AnalyticsPage() {
  const user = useAuthUser();
  const { sessionId } = useAuth();
  const scope = JSON.stringify([user.business_id, user.id, sessionId]);
  return <AnalyticsDashboard key={scope} scope={scope} />;
}

function AnalyticsDashboard({ scope }: { scope: string }) {
  const [filter, setFilter] = useState<AnalyticsFilter>(() => ({ period: "month", date: businessToday(ANALYTICS_TIME_ZONE) }));
  const [cache] = useState(createAnalyticsCache);
  const queries = useAnalytics(filter, cache, scope);

  return <TooltipProvider delayDuration={200}><section className="flex w-full min-w-0 flex-col gap-6">
    <header className="flex flex-col justify-between gap-5 xl:flex-row xl:items-start">
      <div><h1 className="text-2xl font-semibold tracking-tight">Estadísticas</h1><p className="mt-1 text-sm text-muted-foreground">Visualizá el rendimiento comercial y operativo de tu negocio.</p></div>
      <PeriodFilter value={filter} onChange={setFilter} />
    </header>
    <KpiSection query={queries.overview} />
    <RevenueChart query={queries.revenue} timeZone={ANALYTICS_TIME_ZONE} noSales={queries.overview.status === "success" && queries.overview.data?.total_sales === 0} />
    <section aria-label="Rendimiento comercial" className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2"><TopProductsChart query={queries.topProducts} /><SalesByHourChart query={queries.salesByHour} /></section>
    <section aria-label="Rendimiento operativo"><CheckoutTimeSection query={queries.checkoutTime} timeZone={ANALYTICS_TIME_ZONE} /></section>
    <p className="text-xs text-muted-foreground">Zona horaria del negocio: {ANALYTICS_TIME_ZONE}.</p>
  </section></TooltipProvider>;
}
