import { useState } from "react";
import { LoaderCircleIcon, PlusIcon, TrashIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { TestSaleInput } from "@/modules/sales/sales.types";

export function TapTestForm({ loading, locked, error, onSubmit, onReset }: {
  loading: boolean;
  locked: boolean;
  error: string | null;
  onSubmit: (items: TestSaleInput["items"]) => Promise<void>;
  onReset: () => void;
}) {
  const [items, setItems] = useState([1, 2, 3].map((id) => ({ key: id, productId: String(id), quantity: "1" })));
  const [nextKey, setNextKey] = useState(4);
  return <section className="tap-stage flex flex-1 flex-col items-center justify-center overflow-y-auto bg-background px-6 py-10">
    <form className="w-full max-w-lg space-y-6" onSubmit={(event) => {
      event.preventDefault();
      void onSubmit(items.map((item) => ({ product_id: Number(item.productId), quantity: Number(item.quantity) })));
    }} aria-busy={loading}>
      <div className="space-y-2 text-center">
        <h2 className="text-3xl font-semibold tracking-tight">Compra de prueba</h2>
        <p className="text-muted-foreground">Ingresá los productos para ir directamente al carrito y al QR de pago.</p>
        <p className="text-sm text-muted-foreground">Se usará la sucursal de tu cuenta. Esta prueba crea una venta y una orden real de Mercado Pago.</p>
      </div>
      <fieldset disabled={locked} className="space-y-3">
        <legend className="sr-only">Productos de la compra</legend>
        {items.map((item, index) => <div key={item.key} className="flex items-end gap-3">
          <label className="flex-1 space-y-2 text-sm font-medium">ID de producto
            <Input aria-label={`ID del producto ${index + 1}`} type="number" min="1" step="1" required value={item.productId} onChange={(event) => setItems(items.map((row) => row.key === item.key ? { ...row, productId: event.target.value } : row))} />
          </label>
          <label className="w-24 space-y-2 text-sm font-medium">Cantidad
            <Input aria-label={`Cantidad del producto ${index + 1}`} type="number" min="1" step="1" required value={item.quantity} onChange={(event) => setItems(items.map((row) => row.key === item.key ? { ...row, quantity: event.target.value } : row))} />
          </label>
          <Button type="button" variant="ghost" size="icon" disabled={items.length === 1} aria-label={`Quitar producto ${index + 1}`} onClick={() => setItems(items.filter((row) => row.key !== item.key))}><TrashIcon aria-hidden="true" /></Button>
        </div>)}
        <Button type="button" variant="outline" onClick={() => { setItems([...items, { key: nextKey, productId: "", quantity: "1" }]); setNextKey(nextKey + 1); }}><PlusIcon aria-hidden="true" />Agregar producto</Button>
      </fieldset>
      {error && <p role="alert" className="rounded-xl border border-destructive/25 bg-destructive/5 p-4 text-sm text-destructive">{error}</p>}
      <Button type="submit" className="w-full" disabled={loading}>{loading ? <><LoaderCircleIcon className="motion-safe:animate-spin" aria-hidden="true" />Preparando compra...</> : locked ? "Reintentar la misma compra" : "Generar carrito y QR"}</Button>
      {locked && !loading && <Button type="button" variant="outline" className="w-full" onClick={onReset}>Preparar otra compra</Button>}
    </form>
  </section>;
}
