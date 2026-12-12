"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";
import type { CategorySpend } from "@/types";
import { formatCurrencyWhole } from "@/lib/utils";
import { Panel, PanelEmpty, PanelError, PanelSkeleton } from "./panel";

// Two tones of the one teal, then a hatch so a third category never relies on colour alone
const fills = [
  "var(--primary)",
  "var(--tint)",
  "repeating-linear-gradient(135deg, var(--tint) 0 3px, transparent 3px 7px)",
];

/**
 * Share of spend per category as one divided bar with the names written beside it.
 * There are only a few categories, so a donut would spend a whole panel on two slices.
 */
export function CategorySpendChart({ className }: { className?: string }) {
  const [data, setData] = useState<CategorySpend[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    apiClient
      .getCategorySpend()
      .then(setData)
      .catch((error) => {
        console.error("Failed to fetch category spend:", error);
        setFailed(true);
      });
  }, []);

  const shown = (data ?? []).filter((c) => c.amount > 0).sort((a, b) => b.amount - a.amount);
  const total = shown.reduce((sum, c) => sum + c.amount, 0);
  const empty = (data ?? []).filter((c) => c.amount <= 0).map((c) => c.category);
  const pct = (amount: number) => Math.round((amount / total) * 100);
  const fill = (i: number) => fills[Math.min(i, fills.length - 1)];

  return (
    <Panel
      title="Spend by category"
      description={total > 0 ? `${formatCurrencyWhole(total)} across all invoices.` : undefined}
      className={className}
    >
      {failed ? (
        <PanelError what="category split" />
      ) : !data ? (
        <PanelSkeleton height={120} />
      ) : shown.length === 0 ? (
        <PanelEmpty>No categorised spend yet.</PanelEmpty>
      ) : (
        <>
          <div
            className="flex h-10 gap-0.5 overflow-hidden rounded-sm"
            role="img"
            aria-label={shown.map((c) => `${c.category} ${pct(c.amount)}%`).join(", ")}
          >
            {shown.map((c, i) => (
              <div key={c.category} style={{ flexGrow: c.amount, background: fill(i) }} />
            ))}
          </div>

          <dl className="mt-5">
            {shown.map((c, i) => (
              <div key={c.category} className="flex items-baseline gap-3 border-b py-3 last:border-b-0">
                <span className="size-3 shrink-0 translate-y-px rounded-[2px]" style={{ background: fill(i) }} aria-hidden />
                <dt className="min-w-0 flex-1">{c.category}</dt>
                <dd className="figures">{formatCurrencyWhole(c.amount)}</dd>
                <dd className="figures w-11 text-right text-muted-foreground">{pct(c.amount)}%</dd>
              </div>
            ))}
          </dl>

          {empty.length > 0 && (
            <p className="mt-3 text-[15px] text-muted-foreground">No spend yet in {empty.join(", ")}.</p>
          )}
        </>
      )}
    </Panel>
  );
}
