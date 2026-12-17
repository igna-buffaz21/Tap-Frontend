import type { ReactNode } from "react";
import { InfoIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PlotSkeleton } from "./analytics-skeleton";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function AnalyticsInfo({ label, children }: { label: string; children: ReactNode }) {
  return <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-xs" aria-label={label}><InfoIcon className="size-3.5" aria-hidden="true" /></Button></TooltipTrigger><TooltipContent className="max-w-72">{children}</TooltipContent></Tooltip>;
}

export function AnalyticsError({ message, retry }: { message: string; retry: () => void }) {
  return <div role="alert" className="flex min-h-32 flex-col items-center justify-center gap-3 p-4 text-center"><p className="text-sm text-destructive">{message}</p><Button variant="outline" size="sm" onClick={retry}>Reintentar</Button></div>;
}

export function AnalyticsEmpty({ children }: { children: ReactNode }) {
  return <div role="status" className="flex h-full min-h-48 items-center justify-center px-6 text-center text-sm text-muted-foreground">{children}</div>;
}

export function ChartSkeleton() {
  return <PlotSkeleton />;
}
