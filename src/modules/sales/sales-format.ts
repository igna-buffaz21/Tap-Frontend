export const saleMoney = new Intl.NumberFormat("es-AR", { style: "currency", currency: "ARS" });
const dateTime = new Intl.DateTimeFormat("es-AR", { dateStyle: "short", timeStyle: "short" });
export function saleDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateTime.format(date);
}
export function saleStatus(status: string) {
  return ({ OPEN: "Abierta", COMPLETED: "Completada", CANCELLED: "Cancelada", PENDING: "Pendiente" } as Record<string, string>)[status] ?? status;
}
