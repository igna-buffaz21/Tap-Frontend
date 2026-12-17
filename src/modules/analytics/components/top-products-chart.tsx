import { useId } from "react";
import { ChartAccentGradient } from "./chart-accent-gradient";
import { Bar, BarChart, CartesianGrid, LabelList, XAxis, YAxis } from "recharts";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { formatCount, formatMoney } from "../analytics-format";
import type { AnalyticsQueries } from "../use-analytics";
import { AnalyticsChartCard } from "./analytics-chart-card";
import { AnalyticsEmpty, AnalyticsError, ChartSkeleton } from "./analytics-feedback";

const config = { quantity_sold: { label: "Unidades vendidas", color: "var(--tertiary)" } } satisfies ChartConfig;

export function TopProductsChart({ query }: { query: AnalyticsQueries["topProducts"] }) {
  const gradientId = useId().replace(/:/g, "");
  const data = [...(query.data?.data ?? [])].sort((a, b) => b.quantity_sold - a.quantity_sold).slice(0, 10);
  return <AnalyticsChartCard title="Productos más vendidos" description="Los 10 productos con más unidades vendidas." height="h-[26rem]" skeletonVariant="horizontal" busy={query.status === "loading"}>
    {query.status === "loading" ? <ChartSkeleton />
    : query.status === "error" ? <AnalyticsError message={query.error!} retry={query.retry} />
    : !data.length ? <AnalyticsEmpty>No se registraron productos vendidos durante este período.</AnalyticsEmpty>
    : <ChartContainer config={config} className="h-full w-full aspect-auto" aria-label="Productos más vendidos por unidades">
      <BarChart accessibilityLayer data={data} layout="vertical" margin={{ left: 0, right: 40, top: 8 }}>
        <ChartAccentGradient id={gradientId} horizontal />
        <CartesianGrid horizontal={false} />
        <YAxis type="category" tick={{ fill: "var(--muted-foreground)" }} dataKey="product_name" width={115} axisLine={false} tickLine={false} tickMargin={8} interval={0} tickFormatter={(name: string) => name.length > 17 ? `${name.slice(0, 16)}…` : name} />
        <XAxis type="number" tick={{ fill: "var(--muted-foreground)" }} allowDecimals={false} axisLine={false} tickLine={false} tickFormatter={formatCount} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent className="max-w-72" labelFormatter={(_, payload) => <span className="whitespace-normal break-words">{payload[0].payload.product_name}</span>} formatter={(_value, _name, item) => <div className="grid w-full gap-1"><div className="flex justify-between gap-6"><span className="text-muted-foreground">Unidades vendidas</span><span className="font-medium">{formatCount(item.payload.quantity_sold)}</span></div><div className="flex justify-between gap-6"><span className="text-muted-foreground">Facturación</span><span className="font-medium">{formatMoney(item.payload.total_revenue)}</span></div></div>} />} />
        <Bar dataKey="quantity_sold" fill={`url(#${gradientId})`} radius={[0, 4, 4, 0]} maxBarSize={24} isAnimationActive={false}><LabelList dataKey="quantity_sold" position="right" className="fill-foreground text-xs" formatter={(value) => formatCount(Number(value))} /></Bar>
      </BarChart>
    </ChartContainer>}
  </AnalyticsChartCard>;
}
