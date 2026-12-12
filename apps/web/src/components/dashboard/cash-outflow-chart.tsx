"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";
import type { CashOutflow } from "@/types";
import { formatCurrencyWhole } from "@/lib/utils";
import { Panel, PanelEmpty, PanelError, PanelSkeleton } from "./panel";

/** "€0-€1k" -> "Up to €1k", "€10k+" -> "Over €10k": the range in words. */
function rangeLabel(range: string) {
  const parts = range.replace(/\s/g, "").split(/[-–]/);
  if (range.trim().endsWith("+")) return `Over ${range.replace("+", "").trim()}`;
  if (parts.length === 2 && /^€?0$/.test(parts[0])) return `Up to ${parts[1]}`;
  if (parts.length === 2) return `${parts[0]} to ${parts[1]}`;
  return range;
}

/**
 * Invoices grouped by size, as a table: count and spend side by side,
 * each with its number written out and a share line for spend.
 */
export function CashOutflowChart({ className }: { className?: string }) {
  const [data, setData] = useState<CashOutflow[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    apiClient
      .getCashOutflow()
      .then(setData)
      .catch((error) => {
        console.error("Failed to fetch cash outflow:", error);
        setFailed(true);
      });
  }, []);

  const max = Math.max(...(data ?? []).map((r) => r.amount), 1);

  return (
    <Panel title="Spend by invoice size" description="How many invoices fall in each amount range, and what they add up to." className={className}>
      {failed ? (
        <PanelError what="invoice size table" />
      ) : !data ? (
        <PanelSkeleton />
      ) : data.length === 0 ? (
        <PanelEmpty>No invoices yet.</PanelEmpty>
      ) : (
        <table className="w-full text-left">
          <thead>
            <tr className="border-b text-[13px] font-medium text-muted-foreground">
              <th scope="col" className="pb-2 font-medium">Invoice amount</th>
              <th scope="col" className="pb-2 text-right font-medium">Invoices</th>
              <th scope="col" className="pb-2 pl-6 text-right font-medium">Spend</th>
            </tr>
          </thead>
          <tbody>
            {data.map((row) => (
              <tr key={row.range} className="border-b last:border-b-0">
                <th scope="row" className="py-3 font-normal">{rangeLabel(row.range)}</th>
                <td className="figures py-3 text-right">{row.count.toLocaleString()}</td>
                <td className="py-3 pl-6">
                  <div className="flex items-center justify-end gap-3">
                    <div className="hidden h-1 w-24 rounded-[1px] bg-muted sm:block" aria-hidden>
                      <div className="ml-auto h-full rounded-[1px] bg-primary" style={{ width: `${(row.amount / max) * 100}%` }} />
                    </div>
                    <span className={row.amount === 0 ? "figures text-muted-foreground" : "figures"}>
                      {formatCurrencyWhole(row.amount)}
                    </span>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}
