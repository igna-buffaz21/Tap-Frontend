import { useRef, useState, type FormEvent } from "react";
import { toast } from "sonner";
import { ErrorNotice, Field, Choice } from "@/components/catalog/catalog-controls";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage } from "@/lib/api";
import type { Product, StockMovementReason, StockMovementType } from "../stock.types";
import { useStockService } from "../use-stock-service";

export function StockMovementDialog({ branchId, products, onClose, onSaved }: {
  branchId: number; products: Product[]; onClose: () => void; onSaved: () => void;
}) {
  const service = useStockService();
  const [productId, setProductId] = useState("");
  const [type, setType] = useState<StockMovementType>("ADJUSTMENT");
  const [quantity, setQuantity] = useState("");
  const [unitCost, setUnitCost] = useState("");
  const [reason, setReason] = useState("MANUAL_ADJUSTMENT");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const pending = useRef(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (pending.current) return;
    const value = Number(quantity);
    if (!productId || !quantity.trim() || !Number.isFinite(value) || value < 0 || (type !== "ADJUSTMENT" && value === 0)) {
      setError(type === "ADJUSTMENT" ? "Seleccioná un producto e ingresá el stock final, que puede ser cero." : "Seleccioná un producto e ingresá una cantidad mayor a cero.");
      return;
    }
    if (unitCost.trim() && (!Number.isFinite(Number(unitCost)) || Number(unitCost) < 0)) {
      setError("Ingresá un costo unitario válido.");
      return;
    }
    pending.current = true;
    setSaving(true);
    setError(null);
    try {
      await service.createStockMovement({
        branch_id: branchId, product_id: Number(productId), type, quantity: value,
        ...(unitCost.trim() ? { unit_cost: Number(unitCost) } : {}),
        ...(reason ? { reason: reason as StockMovementReason } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
      toast.success("Movimiento registrado.");
      onSaved();
      onClose();
    } catch (error) {
      setError(errorMessage(error));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  return <Dialog open onOpenChange={(open) => { if (!open && !pending.current) onClose(); }}>
    <DialogContent className="max-h-[90svh] overflow-y-auto sm:max-w-lg" showCloseButton={!saving}>
      <DialogHeader><DialogTitle>Movimiento individual</DialogTitle><DialogDescription>Ingresá, retirá o ajustá las existencias de un producto.</DialogDescription></DialogHeader>
      <form onSubmit={submit} className="grid gap-5">
        <fieldset disabled={saving} className="grid min-w-0 gap-4">
          <Field id="movement-product" label="Producto"><Choice id="movement-product" value={productId} onChange={setProductId} options={products.map((product) => ({ value: String(product.id), label: product.name }))} /></Field>
          <Field id="movement-type" label="Operación"><Choice id="movement-type" value={type} onChange={(value) => { setType(value as StockMovementType); setReason(value === "ADJUSTMENT" ? "MANUAL_ADJUSTMENT" : value === "IN" ? "PURCHASE" : "SALE"); }} options={[{ value: "IN", label: "Ingreso" }, { value: "OUT", label: "Salida" }, { value: "ADJUSTMENT", label: "Ajustar stock final" }]} /></Field>
          <Field id="movement-quantity" label={type === "ADJUSTMENT" ? "Stock final contado" : "Cantidad"} hint={type === "ADJUSTMENT" ? "Este valor reemplaza las existencias actuales. Puede ser 0." : undefined}><Input id="movement-quantity" required type="number" min="0" step="any" value={quantity} onChange={(event) => setQuantity(event.target.value)} /></Field>
          <Field id="movement-cost" label="Costo unitario (opcional)"><Input id="movement-cost" type="number" min="0" step="any" value={unitCost} onChange={(event) => setUnitCost(event.target.value)} /></Field>
          <Field id="movement-reason" label="Motivo"><Choice id="movement-reason" value={reason || "none"} onChange={(value) => setReason(value === "none" ? "" : value)} options={[{ value: "none", label: "Sin motivo" }, { value: "PURCHASE", label: "Compra" }, { value: "SALE", label: "Venta" }, { value: "INTERNAL_USE", label: "Uso interno" }, { value: "LOSS", label: "Pérdida" }, { value: "DAMAGE", label: "Daño" }, { value: "RETURN", label: "Devolución" }, { value: "MANUAL_ADJUSTMENT", label: "Ajuste manual" }, { value: "OTHER", label: "Otro" }]} /></Field>
          <Field id="movement-notes" label="Notas (opcional)"><Textarea id="movement-notes" value={notes} onChange={(event) => setNotes(event.target.value)} /></Field>
        </fieldset>
        {error && <ErrorNotice message={error} />}
        <DialogFooter><Button type="button" variant="outline" disabled={saving} onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving}>{saving ? "Registrando..." : "Registrar movimiento"}</Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
