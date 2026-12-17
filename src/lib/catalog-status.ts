import { ApiError } from "./api.ts";
import type { Status } from "../modules/products/products.types";

export function catalogId(value: number | string): number {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new ApiError("El servidor devolvió un identificador de catálogo no válido.", 502);
  }
  return id;
}

export function normalizeCatalogItem<T extends { status: string }>(item: T): Omit<T, "status"> & { status: Status } {
  const status = item.status.trim().toLowerCase();

  if (status !== "active" && status !== "inactive") {
    throw new ApiError("El servidor devolvió un estado no válido.", 502);
  }

  return { ...item, status };
}
