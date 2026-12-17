import { useRef } from "react";
import { Input } from "@/components/ui/input";
import { formatCurrencyInput, parseCurrencyInput, parsePastedCurrency } from "@/lib/currency-input";

export function CurrencyInput({ id, value, onChange }: { id: string; value: string; onChange: (value: string) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const display = formatCurrencyInput(value);

  function update(text: string, caret: number) {
    const next = parseCurrencyInput(text);
    if (next === null) return;
    const prefix = parseCurrencyInput(text.slice(0, caret));
    const charactersBeforeCaret = formatCurrencyInput(prefix ?? "").replace(/\./g, "").length;
    onChange(next);
    requestAnimationFrame(() => {
      const field = input.current;
      if (!field) return;
      let count = 0;
      let position = 0;
      while (position < field.value.length && count < charactersBeforeCaret) {
        if (field.value[position] !== ".") count++;
        position++;
      }
      field.setSelectionRange(position, position);
    });
  }

  return <div className="relative">
    <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-lg font-medium text-muted-foreground">$</span>
    <Input ref={input} id={id} type="text" inputMode="decimal" autoComplete="off" value={display} placeholder="0,00" className="h-12 pl-9 pr-4 text-lg tabular-nums md:text-lg" onChange={(event) => update(event.target.value, event.target.selectionStart ?? event.target.value.length)} onKeyDown={(event) => {
      if (event.key !== "." || event.ctrlKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      const start = event.currentTarget.selectionStart ?? display.length;
      const end = event.currentTarget.selectionEnd ?? start;
      update(`${display.slice(0, start)},${display.slice(end)}`, start + 1);
    }} onPaste={(event) => {
      event.preventDefault();
      const pasted = parsePastedCurrency(event.clipboardData.getData("text"));
      if (pasted === null) return;
      const start = event.currentTarget.selectionStart ?? display.length;
      const end = event.currentTarget.selectionEnd ?? start;
      const inserted = formatCurrencyInput(pasted);
      update(`${display.slice(0, start)}${inserted}${display.slice(end)}`, start + inserted.length);
    }} />
  </div>;
}
