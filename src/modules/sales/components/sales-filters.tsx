import { useRef, useState } from "react";
import { CalendarDaysIcon, XIcon } from "lucide-react";
import { es } from "react-day-picker/locale";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverAnchor, PopoverContent } from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { TableFilterSelect as FilterSelect } from "@/components/catalog/table-controls";
import { ANALYTICS_TIME_ZONE } from "@/modules/analytics/analytics.config";
import { businessToday, calendarDate, dateKey, periodLabel, validFilter } from "@/modules/analytics/analytics-period";
import type { AnalyticsFilter, AnalyticsPeriod } from "@/modules/analytics/analytics.types";
import type { SalesFilters as FilterValues } from "../sales.types";

export function SalesFilters({ value, onChange }: { value: FilterValues; onChange: (filters: FilterValues) => void }) {
  const today = businessToday(ANALYTICS_TIME_ZONE);
  const [period, setPeriod] = useState<AnalyticsPeriod | "all">(value.period ?? "all");
  const [calendarOpen, setCalendarOpen] = useState(false);
  const openCalendarAfterSelect = useRef(false);
  const dateAnchor = useRef<HTMLDivElement>(null);
  const [selectedDate, setSelectedDate] = useState(value.from ?? value.date ?? today);
  const [amount, setAmount] = useState("all");
  const dateFilter: AnalyticsFilter = { period: "day", date: selectedDate };
  const validSelection = validFilter(dateFilter);
  const appliedPeriod: AnalyticsFilter | null = value.period === "custom" && value.from && value.to
    ? { period: "custom", from: value.from, to: value.to }
    : value.period && value.period !== "custom" && value.date ? { period: value.period, date: value.date } : null;

  function changePeriod(next: string) {
    const selected = next as AnalyticsPeriod | "all";
    setPeriod(selected);
    if (selected === "custom") {
      setSelectedDate(value.from ?? value.date ?? today);
      // Wait for the select to release its focus trap before opening the popover.
      openCalendarAfterSelect.current = true;
      return;
    }
    setCalendarOpen(false);
    openCalendarAfterSelect.current = false;
    onChange({ ...value, period: selected === "all" ? undefined : selected, date: selected === "all" ? undefined : today, from: undefined, to: undefined });
  }
  function changeAmount(next: string) {
    setAmount(next);
    const bounds: Record<string, { minAmount?: number; maxAmount?: number }> = {
      all: {}, low: { maxAmount: 10000 }, medium: { minAmount: 10000, maxAmount: 50000 }, high: { minAmount: 50000 },
    };
    onChange({ ...value, minAmount: undefined, maxAmount: undefined, ...bounds[next] });
  }
  function clear() {
    setCalendarOpen(false); setPeriod("all"); setAmount("all"); setSelectedDate(today); onChange({});
  }

  return <div className="flex min-w-0 flex-col items-stretch gap-1.5 sm:items-end">
    <div className="flex h-7 w-full items-center justify-end">
      {(Object.values(value).some((item) => item !== undefined) || period === "custom") && <Button variant="ghost" size="sm" className="h-7 text-xs text-red-400 hover:text-red-300" onClick={clear}><XIcon aria-hidden="true" />Limpiar filtros</Button>}
    </div>
    <div role="group" aria-label="Filtros de ventas" className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:justify-end">
      <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
        <PopoverAnchor asChild><div ref={dateAnchor} className="min-w-0 sm:w-auto">
          <FilterSelect label="Filtrar por fecha" value={period} onChange={changePeriod} onCloseAutoFocus={(event) => {
            if (!openCalendarAfterSelect.current) return;
            event.preventDefault();
            openCalendarAfterSelect.current = false;
            requestAnimationFrame(() => setCalendarOpen(true));
          }} options={[["all", "Todas las fechas"], ["day", "Día"], ["week", "Semana"], ["month", "Mes"], ["custom", "Fecha personalizada"]]} />
        </div></PopoverAnchor>
        <PopoverContent align="end" collisionPadding={12} onCloseAutoFocus={(event) => {
          event.preventDefault();
          dateAnchor.current?.querySelector<HTMLButtonElement>("button")?.focus();
        }} className="w-auto max-w-[calc(100vw-1.5rem)] gap-3 overflow-y-auto p-3 max-h-[var(--radix-popover-content-available-height)]" aria-label="Seleccionar fecha personalizada">
          <div className="px-1"><h3 className="font-medium">Fecha personalizada</h3><p className="mt-1 text-xs text-muted-foreground">Seleccioná el día que querés consultar.</p></div>
          <Calendar locale={es} weekStartsOn={1} mode="single" required numberOfMonths={1} defaultMonth={calendarDate(selectedDate || today)} selected={validSelection ? calendarDate(selectedDate) : undefined} onSelect={(selected) => {
            if (selected) setSelectedDate(dateKey(selected));
          }} />
          <p role="status" className="max-w-64 px-1 text-xs text-muted-foreground">{validSelection ? periodLabel(dateFilter) : "Seleccioná una fecha para aplicar el filtro."}</p>
          <div className="flex justify-end gap-2 border-t pt-3">
            <Button variant="ghost" size="sm" onClick={() => { setCalendarOpen(false); setPeriod(value.period ?? "all"); }}>Cancelar</Button>
            <Button size="sm" disabled={!validSelection} onClick={() => {
              if (!validSelection) return;
              onChange({ ...value, period: "custom", from: selectedDate, to: selectedDate, date: undefined });
              setCalendarOpen(false);
            }}>Aplicar fecha</Button>
          </div>
        </PopoverContent>
      </Popover>
      <FilterSelect label="Filtrar por monto" value={amount} onChange={changeAmount} options={[["all", "Todos los montos"], ["low", "Hasta $10.000"], ["medium", "$10.000 a $50.000"], ["high", "Desde $50.000"]]} />
      <FilterSelect label="Filtrar por estado" value={value.status ?? "all"} onChange={(next) => onChange({ ...value, status: next === "all" ? undefined : next as FilterValues["status"] })} options={[["all", "Todos los estados"], ["OPEN", "Abierta"], ["COMPLETED", "Completada"], ["CANCELLED", "Cancelada"]]} />
      <FilterSelect label="Ordenar ventas" value={value.order ?? "recent"} onChange={(next) => onChange({ ...value, sortBy: next === "recent" ? undefined : "total_amount", order: next === "recent" ? undefined : next as "asc" | "desc" })} options={[["recent", "Más recientes"], ["asc", "Menor a mayor monto"], ["desc", "Mayor a menor monto"]]} />
    </div>
    {period === "custom" && <div aria-live="polite" className="text-xs text-muted-foreground">
      <button type="button" className="inline-flex items-center gap-1.5 rounded-sm text-left outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-tertiary" onClick={() => setCalendarOpen(true)} aria-label="Editar fecha personalizada"><CalendarDaysIcon className="size-3.5" aria-hidden="true" />{appliedPeriod ? periodLabel(appliedPeriod) : "Seleccionar fecha personalizada"}</button>
    </div>}
  </div>;
}
