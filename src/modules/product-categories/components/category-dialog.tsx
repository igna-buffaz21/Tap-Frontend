import { useAuth } from "@clerk/react";
import { useId, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { ErrorNotice, Field, SaveLabel } from "@/components/catalog/catalog-controls";
import { errorMessage } from "@/lib/api";
import { catalogDialogClassName } from "@/components/catalog/dialog-styles";
import type { ProductCategory } from "../product-categories.types";
import { productCategoriesService } from "../product-categories.service";
import { categoryCreatePayload } from "../category-form";

export function CategoryDialog({ category, onClose, onSaved }: { category?: ProductCategory; onClose: () => void; onSaved: (category: ProductCategory) => void }) {
  const { getToken } = useAuth();
  const prefix = useId();
  const [name, setName] = useState(category?.name ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const unchanged = category ? name.trim() === category.name : false;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    if (!name.trim()) { setError("Ingresá el nombre de la categoría."); return; }
    setSaving(true);
    setError(null);
    try {
      const token = await getToken();
      const result = category
        ? await productCategoriesService.update(token ?? "", category.id, { name: name.trim() })
        : await productCategoriesService.create(token ?? "", categoryCreatePayload(name));
      onSaved(result);
      onClose();
    } catch (error) { setError(errorMessage(error)); }
    finally { setSaving(false); }
  }

  return <Dialog open onOpenChange={(open) => { if (!open && !saving) onClose(); }}>
    <DialogContent className={catalogDialogClassName} showCloseButton={!saving}>
      <DialogHeader className="gap-2"><DialogTitle className="text-2xl font-semibold tracking-tight">{category ? "Editar categoría" : "Crear categoría"}</DialogTitle><DialogDescription className="text-base leading-relaxed">{category ? "Actualizá los datos de la categoría." : "Agrupá tus productos. Solo el nombre es obligatorio."}</DialogDescription></DialogHeader>
      <form onSubmit={submit} className="grid gap-6">
        <fieldset disabled={saving} className="grid min-w-0 gap-5">
          <Field id={`${prefix}-name`} label="Nombre *"><Input id={`${prefix}-name`} required value={name} onChange={(e) => setName(e.target.value)} placeholder="Ej. Bebidas" /></Field>
        </fieldset>
        {error && <ErrorNotice message={error} />}
        <DialogFooter className="mx-0 mb-0 rounded-none border-0 bg-transparent p-0 pt-2"><Button type="button" variant="link" className="text-red-400 hover:text-red-300" disabled={saving} onClick={onClose}>Cancelar</Button><Button type="submit" disabled={saving || unchanged}><SaveLabel saving={saving} editing={Boolean(category)} /></Button></DialogFooter>
      </form>
    </DialogContent>
  </Dialog>;
}
