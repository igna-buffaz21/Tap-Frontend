import { ANALYTICS_CURRENCY } from "./analytics.config";
import { calendarDate } from "./analytics-period";
import type { Granularity } from "./analytics.types";

const money = new Intl.NumberFormat("es-AR", { style: "currency", currency: ANALYTICS_CURRENCY });
const integers = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const seconds = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 1 });

export function formatMoney(value: string | number | null): string {
  // Intl accepts numeric strings without losing their decimal precision.
  return value === null ? "—" : money.format(value as number);
}
export function formatCount(value: number | null): string { return value === null ? "—" : integers.format(value); }
export function formatDuration(value: number | null): string {
  if (value === null) return "—";
  const rounded = Math.round(value * 10) / 10;
  if (rounded < 60) return `${seconds.format(rounded)} s`;
  const minutes = Math.floor(rounded / 60);
  const remainder = Math.round((rounded - minutes * 60) * 10) / 10;
  return remainder === 0 ? `${integers.format(minutes)} min` : `${integers.format(minutes)} min ${seconds.format(remainder)} s`;
}
export function formatHour(hour: number): string { return `${String(hour).padStart(2, "0")}:00`; }
export function formatHourRange(hour: number): string { return `${formatHour(hour)} – ${formatHour(hour + 1)}`; }

export function intervalLabel(value: string, granularity: Granularity, timeZone: string, axis = false): string {
  if (granularity === "hour") return new Intl.DateTimeFormat("es-AR", axis
    ? { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }
    : { timeZone, day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(value));
  const date = calendarDate(granularity === "month" ? `${value}-01` : value);
  return new Intl.DateTimeFormat("es-AR", granularity === "month"
    ? { month: axis ? "short" : "long", year: "numeric" }
    : { day: "numeric", month: axis ? "short" : "long", ...(axis ? {} : { year: "numeric" }) }).format(date);
}
