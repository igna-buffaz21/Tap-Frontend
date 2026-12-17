import { useAuth } from "@clerk/react";
import { useId, useState, type FormEvent } from "react";
import { catalogDialogClassName } from "@/components/catalog/dialog-styles";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { CurrencyInput } from "@/components/ui/currency-input";
import { Choice, ErrorNotice, Field, SaveLabel } from "@/components/catalog/catalog-controls";
import { errorMessage } from "@/lib/api";
import type { ProductCategory } from "@/modules/product-categories/product-categories.types";
import { productsService } from "../products.service";
import type { Product, ProductUnit } from "../products.types";
import { productChanges, productCreatePayload, productDraft } from "../product-form";

const units = [
  { value: "unit", label: "Unidad" }, { value: "kg", label: "Kilogramo (kg)" },
  { value: "g", label: "Gramo (g)" }, { value: "l", label: "Litro (l)" },
  { value: "ml", label: "Mililitro (ml)" }, { value: "box", label: "Caja" }, { value: "pack", label: "Pack" },
];

export function ProductDialog({ product, categories, onClose, onSaved }: {
  product?: Product; categories: ProductCategory[]; onClose: () => void; onSaved: (product: Product) => void;
}) {
  const { getToken } = useAuth();
  const prefix = useId();
  const [draft, setDraft] = useState(() => productDraft(product));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const id = (field: string) => `${prefix}-${field}`;
  function change(field: keyof typeof draft, value: string) { setDraft((current) => ({ ...current, [field]: value })); }
  const unchanged = product ? Object.keys(productChanges(draft, product)).length === 0 : false;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!draft.name.trim()) { setError("Ingresá el nombre del producto."); return; }
    setSaving(true);
    setError(null);
    try {
      const token = await getToken();
      const result = product
        ? await productsService.update(token ?? "", product.id, productChanges(draft, product))
        : await productsService.create(token ?? "", productCreatePayload(draft));
      onSaved(result);
      onClose();
    } catch (error) { setError(errorMessage(error)); }
    finally { setSaving(false); }
  }

  return <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
    <DialogContent className={catalogDialogClassName} showCloseButton={!saving}>
      <DialogHeader className="gap-2"><DialogTitle className="text-2xl font-semibold tracking-tight">{product ? "Editar producto" : "Crear producto"}</DialogTitle><DialogDescription className="text-base leading-relaxed">{product ? "Actualizá los datos del producto." : "Completá los datos del producto. Solo el nombre es obligatorio."}</DialogDescription></DialogHeader>
      <form onSubmit={submit} className="grid gap-6">
        <fieldset disabled={saving} className="grid min-w-0 gap-5">
          <Field id={id("name")} label="Nombre *"><Input id={id("name")} required value={draft.name} onChange={(e) => change("name", e.target.value)} placeholder="Ej. Agua mineral 500 ml" /></Field>
          <div className="grid gap-4">
            <Field id={id("category")} label="Categoría"><Choice id={id("category")} value={draft.category} onChange={(value) => change("category", value)} options={[{ value: "none", label: "Sin categoría" }, ...categories.map((category) => ({ value: String(category.id), label: `${category.name}${category.status === "inactive" ? " (inactiva)" : ""}` }))]} /></Field>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="sm:col-span-2"><Field id={id("unit")} label="Unidad"><Choice id={id("unit")} value={draft.unit} onChange={(value) => change("unit", value as ProductUnit)} options={units} /></Field></div>
            <Field id={id("cost")} label="Precio de costo"><CurrencyInput id={id("cost")} value={draft.cost} onChange={(value) => change("cost", value)} /></Field>
            <Field id={id("price")} label="Precio de venta"><CurrencyInput id={id("price")} value={draft.price} onChange={(value) => change("price", value)} /></Field>
          </div>
        </fieldset>
        {error && <ErrorNotice message={error} />}
        <DialogFooter className="mx-0 mb-0 rounded-none border-0 bg-transparent p-0 pt-2"><Button type="button" variant="link" className="text-red-400 hover:text-red-300" disabled={saving} onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving || unchanged}><SaveLabel saving={saving} editing={Boolean(product)} /></Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
