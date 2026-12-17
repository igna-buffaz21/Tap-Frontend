import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { TrendingDownIcon, TrendingUpIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

export function MetricCard({ title, value, description, icon: Icon, loading = false, info, trend }: {
  title: string;
  value: string;
  description: string;
  icon: LucideIcon;
  loading?: boolean;
  info?: ReactNode;
  /** Static demo percentage until period comparisons are available. */
  trend?: number;
}) {
  const TrendIcon = trend !== undefined && trend < 0 ? TrendingDownIcon : TrendingUpIcon;
  return <Card className="dark min-h-40 gap-0 rounded-2xl bg-linear-to-t from-muted/60 to-card text-card-foreground ring-foreground/15 [--card-spacing:--spacing(5)]">
    <CardHeader className="gap-x-3 gap-y-3">
      <CardDescription className="flex items-center gap-1 text-sm font-medium text-muted-foreground">{title}{info}</CardDescription>
      <CardAction className="row-span-1"><Badge variant="outline" className="gap-1 rounded-full border-foreground/15 bg-transparent px-2.5 py-1 text-xs font-semibold tabular-nums text-card-foreground/90" title={trend !== undefined ? "Variación de ejemplo" : undefined}>
        {trend !== undefined ? <><TrendIcon className={`size-3.5 ${trend < 0 ? "text-red-400" : "text-emerald-400"}`} aria-hidden="true" /><span>{trend >= 0 ? "+" : ""}{trend}%</span></> : <Icon className="size-3.5" aria-hidden="true" />}
      </Badge></CardAction>
      <CardTitle className="col-span-full min-w-0 text-[2.125rem] leading-tight font-semibold tracking-tight tabular-nums [overflow-wrap:anywhere] sm:text-[2.5rem]">{loading ? <Skeleton className="h-12 w-44 max-w-full" /> : value}</CardTitle>
    </CardHeader>
    <CardContent className="pt-3"><p className="text-sm leading-5 text-muted-foreground">{description}</p></CardContent>
  </Card>;
}
