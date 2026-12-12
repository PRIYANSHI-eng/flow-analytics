"use client";

import { useEffect, useState } from "react";
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { apiClient } from "@/lib/api-client";
import type { InvoiceTrend } from "@/types";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { formatCurrency, formatCurrencyCompact, formatMonth, formatMonthShort, plural } from "@/lib/utils";
import { Panel, PanelEmpty, PanelError, PanelSkeleton } from "./panel";
import { ChartTooltip, axisTick } from "./chart-tooltip";

/**
 * Net spend per month. One measure on one axis; the invoice count lives in the tooltip.
 * Straight segments, not a smoothed curve: smoothing would invent a gradual rise between months.
 */
export function InvoiceTrendChart({ delay = 0, className }: { delay?: number; className?: string }) {
  const [data, setData] = useState<InvoiceTrend[] | null>(null);
  const [failed, setFailed] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    apiClient
      .getInvoiceTrends()
      .then(setData)
      .catch((error) => {
        console.error("Failed to fetch invoice trends:", error);
        setFailed(true);
      });
  }, []);

  const range = data?.length ? `${formatMonth(data[0].month)} – ${formatMonth(data[data.length - 1].month)}` : null;
  const hasCredit = data?.some((month) => month.totalSpend < 0);

  return (
    <Panel
      title="Monthly spend"
      description={
        range
          ? `Net invoice total per month, ${range}.${hasCredit ? " Credit notes can take a month below zero." : ""}`
          : "Net invoice total per month."
      }
      delay={delay}
      className={className}
    >
      {failed ? (
        <PanelError what="monthly spend" />
      ) : !data ? (
        <PanelSkeleton />
      ) : data.length === 0 ? (
        <PanelEmpty>No invoices yet.</PanelEmpty>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <AreaChart data={data} margin={{ top: 8, right: 4, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="spend-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--chart-1)" stopOpacity={0.16} />
                <stop offset="100%" stopColor="var(--chart-1)" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis
              dataKey="month"
              tickFormatter={formatMonthShort}
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              minTickGap={12}
              tickMargin={8}
            />
            <YAxis
              tickFormatter={formatCurrencyCompact}
              tick={axisTick}
              tickLine={false}
              axisLine={false}
              width={52}
            />
            <ReferenceLine y={0} stroke="var(--input)" />
            <Tooltip
              cursor={{ stroke: "var(--input)" }}
              content={({ active, payload }) => (
                <ChartTooltip
                  active={active}
                  payload={payload}
                  title={(d: InvoiceTrend) => formatMonth(d.month)}
                  rows={(d: InvoiceTrend) => [
                    { label: "Spend", value: formatCurrency(d.totalSpend), color: "var(--chart-1)" },
                    { label: "Invoices", value: plural(d.invoiceCount, "invoice") },
                  ]}
                />
              )}
            />
            <Area
              type="linear"
              dataKey="totalSpend"
              name="Spend"
              stroke="var(--chart-1)"
              strokeWidth={2}
              fill="url(#spend-fill)"
              dot={false}
              activeDot={{ r: 4, strokeWidth: 2, stroke: "var(--card)", fill: "var(--chart-1)" }}
              isAnimationActive={!reduced}
              animationDuration={900}
              animationEasing="ease-out"
            />
          </AreaChart>
        </ResponsiveContainer>
      )}
    </Panel>
  );
}
