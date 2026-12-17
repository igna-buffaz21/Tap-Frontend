import { CartesianGrid, Line, LineChart, XAxis, YAxis } from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ChartContainer, ChartTooltip, ChartTooltipContent, type ChartConfig } from "@/components/ui/chart";
import { Separator } from "@/components/ui/separator";
import { CheckoutTimeSkeleton } from "./analytics-skeleton";
import { formatDuration, intervalLabel } from "../analytics-format";
import type { AnalyticsQueries } from "../use-analytics";
import { AnalyticsEmpty, AnalyticsError, AnalyticsInfo } from "./analytics-feedback";

const config = { average_seconds: { label: "Tiempo promedio", color: "var(--tertiary)" } } satisfies ChartConfig;

export function CheckoutTimeSection({ query, timeZone }: { query: AnalyticsQueries["checkoutTime"]; timeZone: string }) {
  const data = query.data;
  const metrics = [
    { label: "Tiempo promedio", value: data?.average_seconds ?? null },
    { label: "Tiempo mínimo", value: data?.min_seconds ?? null },
    { label: "Tiempo máximo", value: data?.max_seconds ?? null },
  ];
  if (query.status === "loading") return <CheckoutTimeSkeleton />;
  return <Card className="min-w-0">
    <CardHeader><CardTitle className="flex items-center gap-1"><h2>Tiempo de compra</h2><AnalyticsInfo label="Cómo se mide el tiempo de compra">Se mide desde la detección del carrito hasta la acreditación efectiva del pago.</AnalyticsInfo></CardTitle><CardDescription>Rendimiento operativo durante el período seleccionado.</CardDescription></CardHeader>
    <CardContent className="space-y-6">
      {query.status === "error" ? <div className="flex min-h-[28rem] items-center justify-center"><AnalyticsError message={query.error!} retry={query.retry} /></div> : <>
        <dl className="grid grid-cols-1 gap-4 sm:grid-cols-3">{metrics.map((metric) => <div key={metric.label} className="rounded-xl border bg-muted/30 p-5"><dt className="text-sm text-muted-foreground">{metric.label}</dt><dd className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">{formatDuration(metric.value)}</dd></div>)}</dl>
        <Separator />
        <div><h3 className="mb-4 text-sm font-medium">Evolución del tiempo promedio</h3><div className="h-72">
          {!data || data.sample_size === 0 || !data.evolution.some((item) => item.average_seconds !== null) ? <AnalyticsEmpty>No hay datos suficientes para calcular el tiempo de compra.</AnalyticsEmpty>
          : <ChartContainer config={config} className="h-full w-full aspect-auto" aria-label="Evolución del tiempo promedio de compra">
            <LineChart accessibilityLayer data={data.evolution} margin={{ left: 0, right: 12, top: 12 }}>
              <CartesianGrid vertical={false} />
              <XAxis dataKey="date" tick={{ fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} minTickGap={35} tickMargin={10} tickFormatter={(date: string) => intervalLabel(date, data.granularity, timeZone, true)} />
              <YAxis width={85} tick={{ fill: "var(--muted-foreground)" }} axisLine={false} tickLine={false} tickFormatter={formatDuration} domain={[0, "auto"]} />
              <ChartTooltip content={<ChartTooltipContent labelFormatter={(_, payload) => intervalLabel(payload[0].payload.date, data.granularity, timeZone)} formatter={(_value, _name, item) => <div className="grid w-full gap-1"><div className="flex justify-between gap-6"><span className="text-muted-foreground">Tiempo promedio</span><span className="font-medium">{formatDuration(item.payload.average_seconds)}</span></div></div>} />} />
              <Line type="linear" dataKey="average_seconds" stroke="var(--color-average_seconds)" strokeWidth={2.5} connectNulls={false} dot={{ r: 3, fill: "var(--color-average_seconds)" }} activeDot={{ r: 5 }} isAnimationActive={false} />
            </LineChart>
          </ChartContainer>}
        </div></div>
      </>}
    </CardContent>
  </Card>;
}
