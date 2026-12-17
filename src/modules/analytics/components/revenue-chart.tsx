import { useId } from "react";
import { ChartAccentGradient } from "./chart-accent-gradient";
import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatMoney, intervalLabel } from "../analytics-format";
import type { AnalyticsQueries } from "../use-analytics";
import { AnalyticsChartCard } from "./analytics-chart-card";
import { AnalyticsEmpty, AnalyticsError, ChartSkeleton } from "./analytics-feedback";

const config = { amount: { label: "Facturación", color: "var(--tertiary)" } } satisfies ChartConfig;

export function RevenueChart({ query, timeZone, noSales }: { query: AnalyticsQueries["revenue"]; timeZone: string; noSales: boolean }) {
  const gradientId = useId().replace(/:/g, "");
  const response = query.data;
  const data = response?.data.map((item) => ({ ...item, amount: Number(item.revenue) })) ?? [];
  return <AnalyticsChartCard title="Evolución de la facturación" description="Ingresos acreditados a lo largo del período seleccionado." busy={query.status === "loading"}>
    {query.status === "loading" ? <ChartSkeleton />
    : query.status === "error" ? <AnalyticsError message={query.error!} retry={query.retry} />
    : !data.length || noSales ? <AnalyticsEmpty>No se registraron ventas durante este período.</AnalyticsEmpty>
    : response && <ChartContainer config={config} className="h-full w-full aspect-auto" aria-label="Evolución de la facturación">
      <AreaChart accessibilityLayer data={data} margin={{ left: 0, right: 12, top: 12 }}>
        <ChartAccentGradient id={gradientId} fade />
        <CartesianGrid vertical={false} />
        <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} minTickGap={35} tickMargin={10} tickFormatter={(date: string) => intervalLabel(date, response.granularity, timeZone, true)} />
        <YAxis width={86} tick={{ fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickMargin={8} tickFormatter={formatMoney} />
        <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, payload) => intervalLabel(payload[0].payload.date, response.granularity, timeZone)} formatter={(_value, _name, item) => <div className="flex w-full justify-between gap-6"><span className="text-muted-foreground">Facturación</span><span className="font-medium tabular-nums">{formatMoney(item.payload.revenue)}</span></div>} />} />
        <Area type="linear" dataKey="amount" stroke="var(--color-amount)" fill={`url(#${gradientId})`} strokeWidth={2.5} isAnimationActive={false} />
      </AreaChart>
    </ChartContainer>}
  </AnalyticsChartCard>;
}
