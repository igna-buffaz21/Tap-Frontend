/** Keep the API value unformatted; use Argentine separators only for display. */
export function formatCurrencyInput(value: string): string {
  if (!value) return "";
  const [integer, fraction] = value.split(".");
  const grouped = (integer || "0").replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  return fraction === undefined ? grouped : `${grouped},${fraction}`;
}

export function parseCurrencyInput(value: string): string | null {
  const raw = value.replace(/\./g, "").replace(",", ".");
  if (!/^\d*(\.\d*)?$/.test(raw)) return null;
  if (!raw) return "";
  const [integer, fraction] = raw.split(".");
  const normalized = (integer || "0").replace(/^0+(?=\d)/, "");
  return fraction === undefined ? normalized : `${normalized}.${fraction}`;
}

export function parsePastedCurrency(value: string): string | null {
  const cleaned = value.replace(/(?:ARS|\$|\s)/gi, "");
  const comma = cleaned.lastIndexOf(",");
  const dot = cleaned.lastIndexOf(".");
  // Accept pasted amounts in either 1.234,56 or 1,234.56 notation.
  if (dot > comma && (comma >= 0 || /^\d+\.\d{1,2}$/.test(cleaned))) {
    return parseCurrencyInput(cleaned.replace(/,/g, "").replace(/\.(?=[^.]*$)/, ","));
  }
  return parseCurrencyInput(cleaned);
}
