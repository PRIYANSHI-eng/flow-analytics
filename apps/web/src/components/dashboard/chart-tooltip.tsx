interface Row {
  label: string;
  value: string;
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ payload?: unknown }>;
  title?: (datum: any) => string;
  rows: (datum: any) => Row[];
}

/** One tooltip for every chart: the exact values behind a mark (ui-ux-pro-max: tooltip-on-interact). */
export function ChartTooltip({ active, payload, title, rows }: ChartTooltipProps) {
  const datum = payload?.[0]?.payload;
  if (!active || !datum) return null;

  return (
    <div className="min-w-40 rounded-md border bg-popover px-3 py-2 text-sm text-popover-foreground">
      {title && <p className="mb-1 font-medium">{title(datum)}</p>}
      <dl className="space-y-0.5">
        {rows(datum).map((row) => (
          <div key={row.label} className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">{row.label}</dt>
            <dd className="figures">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/** Axis text: 13px is the smallest size on the page. */
export const axisTick = { fontSize: 13, fill: "var(--muted-foreground)" };
