"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, CartesianGrid, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiClient } from "@/lib/api-client";
import type { CashOutflow } from "@/types";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { formatCurrency, formatCurrencyCompact, plural } from "@/lib/utils";
import { Panel, PanelEmpty, PanelError, PanelSkeleton } from "./panel";
import { ChartTooltip, axisTick } from "./chart-tooltip";

/** Spend per invoice-size band. Bars show euros; the number above each is the invoice count. */
export function CashOutflowChart({ delay = 0, className }: { delay?: number; className?: string }) {
  const [data, setData] = useState<CashOutflow[] | null>(null);
  const [failed, setFailed] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    apiClient
      .getCashOutflow()
      .then(setData)
      .catch((error) => {
        console.error("Failed to fetch cash outflow:", error);
        setFailed(true);
      });
  }, []);

  return (
    <Panel
      title="Spend by invoice size"
      description="Bars show spend in each amount range; the number above is how many invoices."
      delay={delay}
      className={className}
    >
      {failed ? (
        <PanelError what="spend by invoice size" />
      ) : !data ? (
        <PanelSkeleton />
      ) : data.length === 0 ? (
        <PanelEmpty>No invoices yet.</PanelEmpty>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={data} margin={{ top: 24, right: 4, left: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="range" tick={axisTick} tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickFormatter={formatCurrencyCompact} tick={axisTick} tickLine={false} axisLine={false} width={52} />
            <Tooltip
              cursor={{ fill: "var(--muted)", opacity: 0.6 }}
              content={({ active, payload }) => (
                <ChartTooltip
                  active={active}
                  payload={payload}
                  title={(d: CashOutflow) => d.range}
                  rows={(d: CashOutflow) => [
                    { label: "Spend", value: formatCurrency(d.amount), color: "var(--chart-1)" },
                    { label: "Invoices", value: plural(d.count, "invoice") },
                  ]}
                />
              )}
            />
            <Bar
              dataKey="amount"
              name="Spend"
              fill="var(--chart-1)"
              radius={[4, 4, 0, 0]}
              maxBarSize={56}
              isAnimationActive={!reduced}
              animationDuration={800}
              animationEasing="ease-out"
            >
              <LabelList
                dataKey="count"
                position="top"
                offset={8}
                className="fill-muted-foreground text-xs tabular-nums"
                formatter={(value: unknown) => (typeof value === "number" && value > 0 ? value.toLocaleString() : "")}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      )}
    </Panel>
  );
}
