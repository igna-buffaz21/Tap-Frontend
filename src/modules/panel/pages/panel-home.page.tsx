import { useState } from "react";
import { useAuth } from "@clerk/react";
import { useAuthUser } from "@/modules/auth/auth.context";
import { ANALYTICS_TIME_ZONE } from "@/modules/analytics/analytics.config";
import { businessToday, periodLabel } from "@/modules/analytics/analytics-period";
import { createAnalyticsCache } from "@/modules/analytics/analytics-query";
import type { AnalyticsFilter } from "@/modules/analytics/analytics.types";
import { KpiSection } from "@/modules/analytics/components/kpi-section";
import { useAnalyticsQuery } from "@/modules/analytics/use-analytics";

export default function PanelHomePage() {
  const user = useAuthUser();
  const { sessionId } = useAuth();
  const scope = JSON.stringify([user.business_id, user.id, sessionId]);

  return <PanelHomeSummary key={scope} name={user.name} scope={scope} />;
}

function PanelHomeSummary({ name, scope }: { name: string; scope: string }) {
  const [filter] = useState<AnalyticsFilter>(() => ({ period: "day", date: businessToday(ANALYTICS_TIME_ZONE) }));
  const [cache] = useState(createAnalyticsCache);
  const overview = useAnalyticsQuery("overview", filter, cache, scope);

  return <section className="flex w-full min-w-0 flex-col gap-8">
    <header><h1 className="text-3xl font-semibold tracking-tight">¡Bienvenido{name.trim() ? `, ${name.trim()}` : ""}!</h1></header>
    <div className="space-y-4">
      <div><h2 className="text-xl font-medium tracking-tight">Hoy vamos así:</h2><p className="mt-1 text-sm text-muted-foreground">{periodLabel(filter)}</p></div>
      <KpiSection query={overview} variant="today" />
    </div>
  </section>;
}
