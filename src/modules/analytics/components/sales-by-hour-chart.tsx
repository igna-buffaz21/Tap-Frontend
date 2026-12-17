import { useId } from "react";
import { ChartAccentGradient } from "./chart-accent-gradient";
import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatCount, formatHour, formatHourRange } from "../analytics-format";
import type { AnalyticsQueries } from "../use-analytics";
import { AnalyticsChartCard } from "./analytics-chart-card";
import { AnalyticsEmpty, AnalyticsError, ChartSkeleton } from "./analytics-feedback";

const config = { total_sales: { label: "Ventas", color: "var(--tertiary)" } } satisfies ChartConfig;

export function SalesByHourChart({ query }: { query: AnalyticsQueries["salesByHour"] }) {
  const gradientId = useId().replace(/:/g, "");
  const data = (query.data?.data ?? []).filter((item) => item.hour >= 8 && item.hour <= 22);
  return <AnalyticsChartCard title="Ventas por franja horaria" description="Cantidad de pagos acreditados de 08:00 a 22:00, en hora local del negocio." height="h-[26rem]" skeletonVariant="bars" busy={query.status === "loading"}>
    {query.status === "loading" ? <ChartSkeleton />
    : query.status === "error" ? <AnalyticsError message={query.error!} retry={query.retry} />
    : !data.length || data.every((item) => item.total_sales === 0) ? <AnalyticsEmpty>No se registraron ventas de 08:00 a 22:00 durante este período.</AnalyticsEmpty>
    : <ChartContainer config={config} className="h-full w-full aspect-auto" aria-label="Ventas por hora de 08:00 a 22:00">
      <BarChart accessibilityLayer data={data} margin={{ left: 0, right: 8, top: 12 }}>
        <ChartAccentGradient id={gradientId} />
        <CartesianGrid vertical={false} />
        <XAxis dataKey="hour" axisLine={false} tickLine={false} tickMargin={12} interval="preserveStartEnd" minTickGap={20} height={40} tick={{ fontSize: 11, fill: "var(--muted-foreground)" }} tickFormatter={formatHour} />
        <YAxis width={40} tick={{ fill: "var(--muted-foreground)" }} allowDecimals={false} axisLine={false} tickLine={false} tickFormatter={formatCount} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent labelFormatter={(_, payload) => formatHourRange(payload[0].payload.hour)} formatter={(value) => <div className="flex w-full justify-between gap-6"><span className="text-muted-foreground">Ventas</span><span className="font-medium">{formatCount(Number(value))}</span></div>} />} />
        <Bar dataKey="total_sales" fill={`url(#${gradientId})`} radius={[3, 3, 0, 0]} isAnimationActive={false} />
      </BarChart>
    </ChartContainer>}
  </AnalyticsChartCard>;
}
