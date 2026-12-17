import { ChevronLeftIcon, ChevronRightIcon, ChevronsLeftIcon, ChevronsRightIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export function TableFilterSelect({ label, value, onChange, options, onCloseAutoFocus }: {
  label: string; value: string; onChange: (value: string) => void; options: [string, string][]; onCloseAutoFocus?: (event: Event) => void;
}) {
  return <Select value={value} onValueChange={onChange}>
    <SelectTrigger aria-label={label} className="w-full bg-background sm:w-auto sm:min-w-40"><SelectValue /></SelectTrigger>
    <SelectContent onCloseAutoFocus={onCloseAutoFocus}>{options.map(([key, text]) => <SelectItem key={key} value={key}>{text}</SelectItem>)}</SelectContent>
  </Select>;
}

export function TablePagination({ page, totalPages, summary, onPageChange, canGoBack, canGoForward }: {
  page: number; totalPages: number; summary: string; onPageChange: (page: number) => void; canGoBack: boolean; canGoForward: boolean;
}) {
  return <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t px-4 py-4 sm:px-5">
    <p role="status" className="text-sm text-muted-foreground">{summary}</p>
    <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
      <p className="text-sm font-medium tabular-nums">Página {page} de {totalPages}</p>
      <div className="flex gap-2">
        <Button variant="outline" size="icon-sm" aria-label="Primera página" disabled={!canGoBack} onClick={() => onPageChange(1)}><ChevronsLeftIcon /></Button>
        <Button variant="outline" size="icon-sm" aria-label="Página anterior" disabled={!canGoBack} onClick={() => onPageChange(page - 1)}><ChevronLeftIcon /></Button>
        <Button variant="outline" size="icon-sm" aria-label="Página siguiente" disabled={!canGoForward} onClick={() => onPageChange(page + 1)}><ChevronRightIcon /></Button>
        <Button variant="outline" size="icon-sm" aria-label="Última página" disabled={!canGoForward} onClick={() => onPageChange(totalPages)}><ChevronsRightIcon /></Button>
      </div>
    </div>
  </div>;
}
