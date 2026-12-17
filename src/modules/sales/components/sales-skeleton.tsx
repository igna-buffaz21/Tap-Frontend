import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

const reducedMotion = "[&_[data-slot=skeleton]]:motion-reduce:animate-none";
const referenceWidths = ["w-14", "w-16", "w-20"];
const amountWidths = ["w-20", "w-24", "w-16", "w-28"];

export function SalesTableColumns() {
  return <colgroup><col className="w-[24%]" /><col className="w-[28%]" /><col className="w-[24%]" /><col className="w-[24%]" /></colgroup>;
}

export function SalesListSkeleton({ rows = 15 }: { rows?: number }) {
  return <div role="status" aria-label="Cargando ventas" aria-busy="true" className={`overflow-hidden rounded-xl border ${reducedMotion}`}>
    <span className="sr-only">Cargando listado de ventas…</span>
    <Table aria-hidden="true" className="min-w-[560px] table-fixed">
      <SalesTableColumns />
      <TableHeader className="bg-muted/80"><TableRow className="hover:bg-transparent"><TableHead className="h-11 pl-5">Referencia</TableHead><TableHead>Fecha</TableHead><TableHead>Estado</TableHead><TableHead className="pr-5 text-right">Total</TableHead></TableRow></TableHeader>
      <TableBody>{Array.from({ length: rows }, (_, index) => <TableRow key={index} className="hover:bg-transparent">
        <TableCell className="py-4 pl-5"><Skeleton className={`h-5 max-w-full ${referenceWidths[index % referenceWidths.length]}`} /></TableCell>
        <TableCell><Skeleton className="h-5 w-32 max-w-full" /></TableCell>
        <TableCell><div className="flex h-5 w-fit max-w-full items-center gap-1.5 rounded-full border px-2"><Skeleton className="size-3.5 shrink-0 rounded-full" /><Skeleton className={`h-2.5 ${index % 3 ? "w-14" : "w-12"}`} /></div></TableCell>
        <TableCell className="pr-5"><Skeleton className={`ml-auto h-5 max-w-full ${amountWidths[index % amountWidths.length]}`} /></TableCell>
      </TableRow>)}</TableBody>
    </Table>
    <div aria-hidden="true" className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t px-4 py-4 sm:px-5">
      <Skeleton className="h-5 w-36" />
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3"><Skeleton className="h-5 w-28" /><div className="flex gap-2">{[0, 1, 2, 3].map((index) => <Skeleton key={index} className="size-7 rounded-md" />)}</div></div>
    </div>
  </div>;
}

export function SaleDetailSkeleton() {
  return <div role="status" aria-label="Cargando detalle de la venta" aria-busy="true" className={`grid min-w-0 gap-4 ${reducedMotion}`}>
    <span className="sr-only">Cargando datos, productos e importes de la venta…</span>
    <div aria-hidden="true" className="grid grid-cols-1 gap-4 rounded-xl border bg-muted/20 p-4 sm:grid-cols-2">
      {["Fecha", "Estado", "Cliente", "Duración de la compra"].map((label, index) => <div key={label} className="min-w-0"><p className="text-muted-foreground">{label}</p><Skeleton className={`mt-1 h-5 max-w-full ${index === 1 ? "w-24 rounded-full" : index === 2 ? "w-40" : "w-28"}`} /></div>)}
    </div>
    <div aria-hidden="true" className="min-w-0 overflow-hidden rounded-xl border">
      <Table className="min-w-[440px] table-fixed">
        <colgroup><col className="w-[40%]" /><col className="w-[16%]" /><col className="w-[22%]" /><col className="w-[22%]" /></colgroup>
        <TableHeader><TableRow className="hover:bg-transparent"><TableHead className="pl-4">Producto</TableHead><TableHead className="text-right">Cantidad</TableHead><TableHead className="text-right">Precio unitario</TableHead><TableHead className="pr-4 text-right">Subtotal</TableHead></TableRow></TableHeader>
        <TableBody>{[0, 1, 2].map((index) => <TableRow key={index} className="hover:bg-transparent">
          <TableCell className="py-4 pl-4"><Skeleton className={`h-5 max-w-full ${index === 1 ? "w-28" : "w-40"}`} /></TableCell>
          <TableCell><Skeleton className="ml-auto h-5 w-6" /></TableCell>
          <TableCell><Skeleton className="ml-auto h-5 w-16 max-w-full" /></TableCell>
          <TableCell className="pr-4"><Skeleton className="ml-auto h-5 w-20 max-w-full" /></TableCell>
        </TableRow>)}</TableBody>
      </Table>
    </div>
    <div aria-hidden="true" className="grid gap-3 rounded-xl bg-muted/30 p-4">
      {["Subtotal", "Descuento", "Total"].map((label, index) => <div key={label} className={`flex items-center justify-between gap-4 ${index === 2 ? "border-t pt-3 text-base font-semibold" : ""}`}><span>{label}</span><Skeleton className={`${index === 2 ? "h-6 w-28" : "h-5 w-24"}`} /></div>)}
    </div>
  </div>;
}
