"use client";

import { useEffect, useState } from "react";
import { Bar, BarChart, Cell, LabelList, ResponsiveContainer, Tooltip, XAxis, YAxis, ReferenceLine } from "recharts";
import { apiClient } from "@/lib/api-client";
import type { InvoiceTrend } from "@/types";
import { formatCurrency, formatCurrencyWhole, formatMonth, formatMonthShort, plural } from "@/lib/utils";
import { Panel, PanelEmpty, PanelError, PanelSkeleton } from "./panel";
import { ChartTooltip, axisTick } from "./chart-tooltip";

/**
 * Net spend per month as still bars: discrete months, so no line joining them.
 * Most months are empty, so the months with spend carry their value on the bar (direct labels),
 * and a credit-note month drops below the zero line in the lighter tone.
 */
export function InvoiceTrendChart({ className }: { className?: string }) {
  const [data, setData] = useState<InvoiceTrend[] | null>(null);
  const [failed, setFailed] = useState(false);
  // On a phone the bars sit too close for every label: only the largest month keeps one
  const [narrow, setNarrow] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(max-width: 639px)");
    const update = () => setNarrow(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    apiClient
      .getInvoiceTrends()
      .then(setData)
      .catch((error) => {
        console.error("Failed to fetch invoice trends:", error);
        setFailed(true);
      });
  }, []);

  const range = data?.length ? `${formatMonth(data[0].month)} to ${formatMonth(data[data.length - 1].month)}` : null;
  const active = data?.filter((m) => m.totalSpend !== 0).length ?? 0;
  const largest = data?.length ? Math.max(...data.map((m) => Math.abs(m.totalSpend))) : 0;
  const summary = data?.length
    ? `Net spend per month, ${range}. ${active} of ${data.length} months have invoices.`
    : "Net spend per month.";

  return (
    <Panel title="Spend by month" description={summary} className={className}>
      {failed ? (
        <PanelError what="monthly spend" />
      ) : !data ? (
        <PanelSkeleton />
      ) : data.length === 0 ? (
        <PanelEmpty>No invoices yet. Monthly spend appears here once the first one is added.</PanelEmpty>
      ) : (
        <div role="img" aria-label={`Bar chart. ${summary}`}>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data} margin={{ top: 28, right: 16, left: 16, bottom: 0 }} barCategoryGap="22%">
              <XAxis
                dataKey="month"
                tickFormatter={formatMonthShort}
                tick={axisTick}
                tickLine={false}
                axisLine={false}
                interval="preserveStartEnd"
                minTickGap={8}
                tickMargin={10}
              />
              <YAxis hide domain={["dataMin", "dataMax"]} />
              <ReferenceLine y={0} stroke="var(--input)" />
              <Tooltip
                cursor={{ fill: "var(--muted)" }}
                content={({ active, payload }) => (
                  <ChartTooltip
                    active={active}
                    payload={payload}
                    title={(d: InvoiceTrend) => formatMonth(d.month)}
                    rows={(d: InvoiceTrend) => [
                      { label: d.totalSpend < 0 ? "Net credit" : "Spend", value: formatCurrency(d.totalSpend) },
                      { label: "Invoices", value: plural(d.invoiceCount, "invoice") },
                    ]}
                  />
                )}
              />
              <Bar dataKey="totalSpend" name="Spend" radius={[3, 3, 0, 0]} isAnimationActive={false} minPointSize={2}>
                {data.map((m) => (
                  <Cell key={m.month} fill={m.totalSpend < 0 ? "var(--tint)" : m.totalSpend === 0 ? "var(--border)" : "var(--primary)"} />
                ))}
                <LabelList
                  dataKey="totalSpend"
                  content={(props) => {
                    const value = Number(props.value);
                    if (!value || (narrow && Math.abs(value) !== largest)) return null;
                    const x = Number(props.x) + Number(props.width) / 2;
                    const y = Number(props.y);
                    const height = Number(props.height);
                    // Above the bar for spend; above the zero line for a credit month, clear of the month name
                    const top = Math.min(y, y + height);
                    return (
                      <text x={x} y={top - 8} textAnchor="middle" className="figures fill-foreground text-[13px]">
                        {formatCurrencyWhole(value)}
                      </text>
                    );
                  }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </Panel>
  );
}
