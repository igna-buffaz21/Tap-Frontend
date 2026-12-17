import { ClockIcon, CoinsIcon, PackageIcon, ReceiptTextIcon, ShoppingBagIcon, WalletIcon } from "lucide-react";
import { KpiSkeleton } from "./analytics-skeleton";
import { MetricCard } from "@/components/metric-card";
import { Card } from "@/components/ui/card";
import { formatCount, formatDuration, formatMoney } from "../analytics-format";
import type { AnalyticsQueries } from "../use-analytics";
import { AnalyticsError, AnalyticsInfo } from "./analytics-feedback";

export function KpiSection({ query, variant = "overview" }: { query: AnalyticsQueries["overview"]; variant?: "overview" | "today" }) {
  const data = query.data;
  const today = variant === "today";
  const metrics = [
    { title: today ? "Facturación total de hoy" : "Facturación total", value: formatMoney(data?.total_revenue ?? null), icon: WalletIcon, trend: 12.5, description: today ? "Ingresos acreditados hoy." : "Ingresos del período seleccionado.", daily: true },
    { title: "Ventas realizadas", value: formatCount(data?.total_sales ?? null), icon: ShoppingBagIcon, trend: 8.2, description: "Compras con pago acreditado.", daily: true },
    { title: "Ticket promedio", value: formatMoney(data?.average_ticket ?? null), icon: ReceiptTextIcon, trend: -3.4, description: "Importe promedio por venta." },
    { title: "Productos vendidos", value: formatCount(data?.total_products_sold ?? null), icon: PackageIcon, trend: 15.8, description: today ? "Unidades vendidas hoy." : "Unidades vendidas en el período.", daily: true },
    { title: "Tiempo promedio de compra", value: formatDuration(data?.average_checkout_seconds ?? null), icon: ClockIcon, trend: -6.7, description: "Desde la detección hasta el pago." },
    { title: "Ganancia bruta", value: formatMoney(data?.gross_profit ?? null), icon: CoinsIcon, trend: 4.5, description: "Ingresos menos costos históricos.", info: data?.gross_profit === null ? "No se dispone de costos históricos suficientes para calcular la ganancia bruta." : undefined },
  ];
  const visibleMetrics = today ? metrics.filter((metric) => metric.daily) : metrics;
  if (query.status === "loading") return <KpiSkeleton count={visibleMetrics.length} />;
  return <section aria-label={today ? "Indicadores de hoy" : "Indicadores generales"}>
    {query.status === "error" ? <Card className={today ? "min-h-[32rem] justify-center sm:min-h-[21rem] xl:min-h-40" : "min-h-[65rem] justify-center sm:min-h-[32rem] xl:min-h-[21rem]"}><AnalyticsError message={query.error!} retry={query.retry} /></Card>
    : <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {visibleMetrics.map(({ title, value, icon, description, info, trend }) => <MetricCard key={title} title={title} value={value} trend={trend} icon={icon} description={description} info={info && <AnalyticsInfo label="Información sobre la ganancia bruta">{info}</AnalyticsInfo>} />)}
    </div>}
  </section>;
}
