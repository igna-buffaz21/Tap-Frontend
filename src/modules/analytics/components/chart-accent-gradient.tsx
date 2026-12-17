export function ChartAccentGradient({ id, horizontal = false, fade = false }: { id: string; horizontal?: boolean; fade?: boolean }) {
  return <defs>
    <linearGradient id={id} x1="0" y1="0" x2={horizontal ? "1" : "0"} y2={horizontal ? "0" : "1"}>
      <stop offset="0%" stopColor={horizontal ? "var(--tertiary-deep)" : "var(--tertiary)"} stopOpacity={fade ? 0.35 : 1} />
      <stop offset="100%" stopColor={horizontal ? "var(--tertiary)" : "var(--tertiary-deep)"} stopOpacity={fade ? 0.02 : 1} />
    </linearGradient>
  </defs>;
}
