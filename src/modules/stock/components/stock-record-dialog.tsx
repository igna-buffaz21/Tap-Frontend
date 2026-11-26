import { useEffect, useState } from "react";
import { ErrorNotice } from "@/components/catalog/catalog-controls";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { errorMessage } from "@/lib/api";
import type { ProductStock, StockMovement } from "../stock.types";
import { useStockService } from "../use-stock-service";

export function StockRecordDialog({ id, kind, onClose }: { id: number; kind: "stock" | "movement"; onClose: () => void }) {
  const service = useStockService();
  const [data, setData] = useState<ProductStock | StockMovement | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [revision, setRevision] = useState(0);
  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const record = kind === "stock" ? await service.getProductStock(id) : await service.getStockMovement(id);
        if (!cancelled) setData(record);
      } catch (error) {
        if (!cancelled) setError(errorMessage(error));
      }
    }
    void load();
    return () => { cancelled = true; };
  }, [id, kind, service, revision]);
  const labels: Record<string, string> = {
    id: "Registro", branchId: "Sucursal", productId: "Producto", quantity: "Cantidad",
    minimumQuantity: "Stock mínimo", updatedAt: "Última actualización", type: "Tipo", unitCost: "Costo unitario",
    previousQuantity: "Stock anterior", newQuantity: "Stock final", reason: "Motivo", notes: "Notas",
    createdByUserId: "ID del usuario", createdByUserName: "Registrado por", createdAt: "Fecha",
  };
  return <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
    <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg">
      <DialogHeader><DialogTitle>{kind === "stock" ? "Registro de stock" : "Movimiento"} #{id}</DialogTitle><DialogDescription>Información actualizada del registro seleccionado.</DialogDescription></DialogHeader>
      {error ? <ErrorNotice message={error} onRetry={() => { setError(null); setRevision((value) => value + 1); }} /> : !data ? <p role="status">Cargando detalle...</p>
      : <dl className="grid gap-3">{Object.entries(data).filter(([key]) => key !== "businessId").map(([key, value]) => <div key={key} className="flex flex-wrap justify-between gap-2 border-b pb-2"><dt className="text-muted-foreground">{labels[key] ?? key}</dt><dd className="break-words">{key.endsWith("At") && value ? new Date(String(value)).toLocaleString("es-AR") : String(value ?? "—") || "—"}</dd></div>)}</dl>}
      <DialogFooter><Button variant="outline" onClick={onClose}>Cerrar</Button></DialogFooter>
    </DialogContent>
  </Dialog>;
}
