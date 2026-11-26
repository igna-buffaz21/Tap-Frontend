import { useAuth } from "@clerk/react";
import { useMemo } from "react";
import { createStockService } from "./stock.service";

export function useStockService() {
  const { getToken } = useAuth();
  return useMemo(() => createStockService(getToken), [getToken]);
}
