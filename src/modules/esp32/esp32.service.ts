import { apiRequest, ApiError } from "@/lib/api";
import type { DoorState, ReadTagResponse, RunFlowResponse } from "./esp32.types";

export const esp32Service = {
  async setDoor(token: string, state: Exclude<DoorState, "unknown">, signal?: AbortSignal): Promise<unknown> {
    return apiRequest<unknown>("/esp32/door", token, {
      method: "POST",
      body: { state },
      signal,
    });
  },
  async runFlow(token: string, purchase: { branchId: number; key: string }, signal?: AbortSignal): Promise<RunFlowResponse> {
    if (!Number.isSafeInteger(purchase.branchId) || purchase.branchId <= 0) {
      throw new ApiError("Tu cuenta no tiene una sucursal válida asignada.", 400);
    }
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(purchase.key)) {
      throw new ApiError("No se pudo identificar la compra. Volvé a intentarlo.", 400);
    }
    try {
      return await apiRequest<RunFlowResponse>("/esp32/run-flow", token, {
        method: "POST",
        body: { branch_id: purchase.branchId },
        idempotencyKey: purchase.key,
        signal,
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        throw new ApiError("El lector está ocupado. Esperá unos segundos y volvé a intentar.", 409);
      }
      if (error instanceof ApiError && error.status === 503) {
        throw new ApiError("No se pudo completar el recorrido. Revisá la conexión del ESP32 y volvé a intentar.", 503);
      }
      throw error;
    }
  },
  async readTag(token: string, signal?: AbortSignal): Promise<ReadTagResponse> {
    try {
      return await apiRequest<ReadTagResponse>("/esp32/read-tag", token, {
        method: "POST",
        signal,
      });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        throw new ApiError("El lector está ocupado. Esperá unos segundos y volvé a intentar.", 409);
      }
      if (error instanceof ApiError && error.status === 503) {
        throw new ApiError("No se pudo realizar la lectura. Revisá la conexión del ESP32 y volvé a intentar.", 503);
      }
      throw error;
    }
  },
};
