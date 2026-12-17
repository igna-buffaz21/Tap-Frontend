import type { AnalyticsFilter } from "./analytics.types";

export function calendarDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day, 12);
}

export function dateKey(date: Date): string {
  return `${String(date.getFullYear()).padStart(4, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

export function validDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number(value.slice(0, 4)) >= 1000 && dateKey(calendarDate(value)) === value;
}

export function validFilter(filter: AnalyticsFilter): boolean {
  if (filter.period === "custom") return validDate(filter.from) && validDate(filter.to) && filter.from <= filter.to;
  return ["day", "week", "month"].includes(filter.period) && validDate(filter.date);
}

export function businessToday(timeZone: string, now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)!.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function periodRange(filter: AnalyticsFilter): { from: string; to: string } {
  if (filter.period === "custom") return { from: filter.from, to: filter.to };
  const start = calendarDate(filter.date);
  const end = calendarDate(filter.date);
  if (filter.period === "week") {
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    end.setTime(start.getTime());
    end.setDate(end.getDate() + 6);
  } else if (filter.period === "month") {
    start.setDate(1);
    end.setMonth(end.getMonth() + 1, 0);
  }
  return { from: dateKey(start), to: dateKey(end) };
}

export function movePeriod(filter: AnalyticsFilter, direction: -1 | 1): AnalyticsFilter {
  if (filter.period === "custom") return filter;
  const date = calendarDate(filter.date);
  if (filter.period === "month") { date.setDate(1); date.setMonth(date.getMonth() + direction); }
  else date.setDate(date.getDate() + direction * (filter.period === "week" ? 7 : 1));
  return { period: filter.period, date: dateKey(date) };
}

export function periodLabel(filter: AnalyticsFilter): string {
  if (filter.period === "month") {
    const label = new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric" }).format(calendarDate(filter.date));
    return label.charAt(0).toLocaleUpperCase("es") + label.slice(1);
  }
  const { from, to } = periodRange(filter);
  const formatter = new Intl.DateTimeFormat("es-AR", { day: "numeric", month: "long", year: "numeric" });
  return from === to ? formatter.format(calendarDate(from)) : formatter.formatRange(calendarDate(from), calendarDate(to));
}

export function analyticsParams(filter: AnalyticsFilter): URLSearchParams {
  if (!validFilter(filter)) throw new Error("Seleccioná un período válido y completá ambas fechas del rango.");
  return new URLSearchParams(filter.period === "custom"
    ? { period: filter.period, from: filter.from, to: filter.to }
    : { period: filter.period, date: filter.date });
}
