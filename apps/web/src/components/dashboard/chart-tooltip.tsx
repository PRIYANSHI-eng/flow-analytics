interface Row {
  label: string;
  value: string;
  color?: string;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
  title?: (datum: any) => string;
  rows: (datum: any) => Row[];
}

/** Shared tooltip for every chart, drawn with the theme's colours so it works in dark mode too. */
export function ChartTooltip({ active, payload, title, rows }: ChartTooltipProps) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;

  return (
    <div className="min-w-36 rounded-lg border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg shadow-black/5">
      {title && <p className="mb-1.5 font-medium">{title(datum)}</p>}
      <dl className="space-y-1">
        {rows(datum).map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4">
            <dt className="flex items-center gap-1.5 text-muted-foreground">
              {row.color && <span className="size-2 rounded-[2px]" style={{ background: row.color }} />}
              {row.label}
            </dt>
            <dd className="font-medium tabular-nums">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export const axisTick = { fontSize: 12, fill: "var(--muted-foreground)" };
