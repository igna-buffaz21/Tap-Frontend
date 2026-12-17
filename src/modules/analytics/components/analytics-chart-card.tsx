import { ChartCardSkeleton } from "./analytics-skeleton";
import type { ReactNode } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export function AnalyticsChartCard({ title, description, children, height = "h-80", busy, skeletonVariant }: {
  title: string; description: string; children: ReactNode; height?: string; busy: boolean; skeletonVariant?: "area" | "bars" | "horizontal";
}) {
  if (busy) return <ChartCardSkeleton height={height} variant={skeletonVariant} />;
  return <Card className="min-w-0" aria-busy={busy}>
    <CardHeader><CardTitle><h2>{title}</h2></CardTitle><CardDescription>{description}</CardDescription></CardHeader>
    <CardContent><div className={height}>{children}</div></CardContent>
  </Card>;
}
