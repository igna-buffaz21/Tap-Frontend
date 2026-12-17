import { ANALYTICS_TIME_ZONE } from "../analytics.config";
import { businessToday, calendarDate, periodLabel } from "../analytics-period";
import type { AnalyticsFilter } from "../analytics.types";

const periods = { day: "Día", week: "Semana", month: "Mes" } as const;

export function PeriodFilter({ value, onChange }: { value: AnalyticsFilter; onChange: (filter: AnalyticsFilter) => void }) {
  const mode = value.period === "custom" ? "day" : value.period;
  const label = value.period === "day" && value.date === businessToday(ANALYTICS_TIME_ZONE)
    ? `Hoy, ${new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long" }).format(calendarDate(value.date))}`
    : `${value.period === "week" ? "Semana: " : ""}${periodLabel(value)}`;

  function selectMode(period: keyof typeof periods) {
    onChange({ period, date: businessToday(ANALYTICS_TIME_ZONE) });
  }

  return <div className="flex w-full flex-col items-start gap-2 xl:w-auto xl:items-end">
      <fieldset aria-label="Tipo de período" className="inline-flex min-w-0 items-center rounded-lg border bg-muted/60 p-1">
        {(Object.keys(periods) as (keyof typeof periods)[]).map((period) => <label key={period} className="relative cursor-pointer">
          <input type="radio" name="analytics-period" value={period} checked={mode === period} onChange={() => selectMode(period)} className="peer sr-only" />
          <span className="block rounded-md px-4 py-1.5 text-sm font-medium text-muted-foreground transition-colors peer-checked:bg-linear-to-br peer-checked:from-tertiary-deep peer-checked:to-tertiary peer-checked:text-tertiary-foreground peer-checked:shadow-[0_2px_12px_color-mix(in_srgb,var(--tertiary)_25%,transparent)] peer-checked:ring-1 peer-checked:ring-white/15 peer-focus-visible:ring-2 peer-focus-visible:ring-tertiary peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background hover:text-foreground">{periods[period]}</span>
        </label>)}
      </fieldset>
      <p className="text-xs text-muted-foreground" aria-live="polite">{label}</p>
  </div>;
}
