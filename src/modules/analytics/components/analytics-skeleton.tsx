import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

const barHeights = [24, 40, 32, 58, 76, 48, 66, 92, 62, 46, 70, 52, 36, 56, 30];
const loadingClass = "[&_[data-slot=skeleton]]:motion-reduce:animate-none";

export function KpiSkeleton({ count = 6 }: { count?: number }) {
  return <div role="status" aria-label="Cargando indicadores" className={`grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 ${loadingClass}`}>
    <span className="sr-only">Cargando indicadores…</span>
    {Array.from({ length: count }, (_, index) => <Card key={index} aria-hidden="true" className="min-h-40 gap-0 rounded-2xl bg-linear-to-t from-muted/60 to-card ring-foreground/15 [--card-spacing:--spacing(5)]">
      <CardHeader className="gap-3">
        <div className="flex items-center justify-between gap-3"><Skeleton className="h-4 w-2/5" /><Skeleton className="h-6 w-16 rounded-full" /></div>
        <Skeleton className={`h-12 max-w-full ${index % 2 ? "w-36" : "w-48"}`} />
      </CardHeader>
      <CardContent className="pt-3"><Skeleton className="h-5 w-4/5" /></CardContent>
    </Card>)}
  </div>;
}

export function PlotSkeleton({ variant = "area" }: { variant?: "area" | "bars" | "horizontal" | "line" }) {
  return <div role="status" aria-label="Cargando gráfico" className={`flex h-full min-h-0 flex-col gap-3 pt-3 ${loadingClass}`}>
    <span className="sr-only">Cargando gráfico…</span>
    <div aria-hidden="true" className="flex min-h-0 flex-1 gap-4">
      <div className={`flex shrink-0 flex-col justify-between pb-1 ${variant === "horizontal" ? "w-24" : "w-10"}`}>
        {Array.from({ length: variant === "horizontal" ? 7 : 5 }, (_, index) => <Skeleton key={index} className="h-3 w-full" />)}
      </div>
      <div className="relative min-w-0 flex-1 border-b border-border/50">
        <div className="absolute inset-0 flex flex-col justify-between" >{Array.from({ length: 5 }, (_, index) => <div key={index} className="border-t border-border/40" />)}</div>
        {variant === "bars" ? <div className="absolute inset-0 flex items-end gap-2 px-2">{barHeights.map((height, index) => <Skeleton key={index} className="min-w-0 flex-1 rounded-b-none rounded-t-sm" style={{ height: `${height}%` }} />)}</div>
        : variant === "horizontal" ? <div className="absolute inset-0 flex flex-col justify-between py-1">{[92, 78, 66, 57, 46, 35, 24].map((width) => <Skeleton key={width} className="h-[9%] rounded-l-none" style={{ width: `${width}%` }} />)}</div>
        : <svg aria-hidden="true" viewBox="0 0 600 200" preserveAspectRatio="none" className="absolute inset-0 size-full animate-pulse motion-reduce:animate-none">
          {variant === "area" && <path d="M0 155 L40 130 L80 145 L120 95 L160 115 L200 65 L240 95 L280 80 L320 110 L360 45 L400 70 L440 40 L480 60 L520 25 L560 50 L600 20 V200 H0Z" className="fill-muted/50" />}
          <path d="M0 155 L40 130 L80 145 L120 95 L160 115 L200 65 L240 95 L280 80 L320 110 L360 45 L400 70 L440 40 L480 60 L520 25 L560 50 L600 20" fill="none" className="stroke-muted-foreground/20" strokeWidth="2" vectorEffect="non-scaling-stroke" />
        </svg>}
      </div>
    </div>
    <div aria-hidden="true" className="ml-14 flex justify-between gap-4">{Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-3 w-10" />)}</div>
  </div>;
}

export function ChartCardSkeleton({ height = "h-80", variant = "area" }: { height?: string; variant?: "area" | "bars" | "horizontal" }) {
  return <Card aria-busy="true" className={`min-w-0 ${loadingClass}`}>
    <CardHeader aria-hidden="true"><Skeleton className="h-5 w-52 max-w-full" /><Skeleton className="mt-1 h-4 w-80 max-w-[85%]" /></CardHeader>
    <CardContent><div className={height}><PlotSkeleton variant={variant} /></div></CardContent>
  </Card>;
}

export function CheckoutTimeSkeleton() {
  return <Card aria-busy="true" className={`min-w-0 ${loadingClass}`}>
    <CardHeader aria-hidden="true"><Skeleton className="h-5 w-40" /><Skeleton className="mt-1 h-4 w-80 max-w-[85%]" /></CardHeader>
    <CardContent className="space-y-6">
      <div aria-hidden="true" className="grid grid-cols-1 gap-4 sm:grid-cols-3">{[0, 1, 2].map((index) => <div key={index} className="rounded-xl border bg-muted/30 p-5"><Skeleton className="h-5 w-28 max-w-full" /><Skeleton className="mt-2 h-9 w-24 max-w-full" /></div>)}</div>
      <div className="h-px bg-border" />
      <div><Skeleton aria-hidden="true" className="mb-4 h-5 w-52 max-w-full" /><div className="h-72"><PlotSkeleton variant="line" /></div></div>
    </CardContent>
  </Card>;
}

export function AnalyticsSkeleton() {
  return <section aria-label="Cargando estadísticas" aria-busy="true" className={`flex w-full min-w-0 flex-col gap-6 ${loadingClass}`}>
    <header aria-hidden="true" className="flex flex-col justify-between gap-5 xl:flex-row xl:items-start">
      <div className="space-y-2"><Skeleton className="h-8 w-40" /><Skeleton className="h-5 w-96 max-w-full" /></div>
      <div className="flex flex-col gap-2 xl:items-end"><Skeleton className="h-10 w-60 rounded-lg" /><Skeleton className="h-4 w-40" /></div>
    </header>
    <KpiSkeleton />
    <ChartCardSkeleton />
    <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-2"><ChartCardSkeleton height="h-[26rem]" variant="horizontal" /><ChartCardSkeleton height="h-[26rem]" variant="bars" /></div>
    <CheckoutTimeSkeleton />
    <Skeleton aria-hidden="true" className="h-4 w-64 max-w-full" />
  </section>;
}
