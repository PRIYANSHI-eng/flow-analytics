"use client";

import { useEffect, useState } from "react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from "recharts";
import { apiClient } from "@/lib/api-client";
import type { CategorySpend } from "@/types";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { formatCurrency, formatCurrencyCompact, formatCurrencyWhole } from "@/lib/utils";
import { Panel, PanelEmpty, PanelError, PanelSkeleton } from "./panel";
import { ChartTooltip } from "./chart-tooltip";

const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-5)", "var(--chart-4)"];

/** Donut with the total in the middle and a labelled list, so no slice depends on colour alone. */
export function CategorySpendChart({ delay = 0, className }: { delay?: number; className?: string }) {
  const [data, setData] = useState<CategorySpend[] | null>(null);
  const [failed, setFailed] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    apiClient
      .getCategorySpend()
      .then(setData)
      .catch((error) => {
        console.error("Failed to fetch category spend:", error);
        setFailed(true);
      });
  }, []);

  // Categories with no spend would be invisible slices; leave them out
  const slices = (data ?? []).filter((c) => c.amount > 0).sort((a, b) => b.amount - a.amount);
  const total = slices.reduce((sum, c) => sum + c.amount, 0);

  return (
    <Panel title="Spend by category" description="Share of all invoice spend, per account." delay={delay} className={className}>
      {failed ? (
        <PanelError what="category spend" />
      ) : !data ? (
        <PanelSkeleton />
      ) : slices.length === 0 ? (
        <PanelEmpty>No categorised spend yet.</PanelEmpty>
      ) : (
        <div className="flex h-full flex-col items-center gap-5 sm:flex-row sm:gap-10 xl:flex-col xl:gap-5">
          <div className="relative size-44 shrink-0">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={slices as unknown as Record<string, unknown>[]}
                  dataKey="amount"
                  nameKey="category"
                  innerRadius="72%"
                  outerRadius="100%"
                  paddingAngle={slices.length > 1 ? 2 : 0}
                  cornerRadius={3}
                  stroke="none"
                  startAngle={90}
                  endAngle={-270}
                  isAnimationActive={!reduced}
                  animationDuration={900}
                  animationEasing="ease-out"
                >
                  {slices.map((slice, i) => (
                    <Cell key={slice.category} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  content={({ active, payload }) => (
                    <ChartTooltip
                      active={active}
                      payload={payload}
                      title={(d: CategorySpend) => d.category}
                      rows={(d: CategorySpend) => [
                        { label: "Spend", value: formatCurrency(d.amount) },
                        { label: "Share", value: `${((d.amount / total) * 100).toFixed(1)}%` },
                      ]}
                    />
                  )}
                />
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-lg font-semibold tabular-nums">{formatCurrencyCompact(total)}</span>
              <span className="text-xs text-muted-foreground">total</span>
            </div>
          </div>

          <ul className="w-full max-w-md space-y-2.5 text-sm">
            {slices.map((slice, i) => (
              <li key={slice.category} className="flex items-center gap-2.5">
                <span className="size-2.5 shrink-0 rounded-[3px]" style={{ background: COLORS[i % COLORS.length] }} aria-hidden />
                <span className="min-w-0 flex-1 truncate">{slice.category}</span>
                <span className="font-medium tabular-nums">{formatCurrencyWhole(slice.amount)}</span>
                <span className="w-12 text-right text-muted-foreground tabular-nums">
                  {((slice.amount / total) * 100).toFixed(0)}%
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
