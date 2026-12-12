"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { apiClient } from "@/lib/api-client";
import type { VendorSpend } from "@/types";
import { formatCurrencyWhole } from "@/lib/utils";
import { Panel, PanelEmpty, PanelError, PanelSkeleton } from "./panel";

/**
 * A ranked list with inline bars rather than a chart: long vendor names
 * (e.g. "CPB SOFTWARE (GERMANY) GMBH") stay readable and nothing is cut off.
 */
export function VendorSpendChart({ delay = 0, className }: { delay?: number; className?: string }) {
  const [data, setData] = useState<VendorSpend[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    apiClient
      .getTopVendors(10)
      .then(setData)
      .catch((error) => {
        console.error("Failed to fetch vendor spend:", error);
        setFailed(true);
      });
  }, []);

  // Six rows keep this panel level with its neighbour; the shares still come from all vendors
  const top = (data ?? []).slice(0, 6);
  const max = Math.max(...top.map((v) => v.totalSpend), 1);
  const share = (pct: number) => (pct > 0 && pct < 1 ? "<1%" : `${pct.toFixed(0)}%`);

  return (
    <Panel title="Top vendors" description="The six vendors paid the most, with each one's share of total spend." delay={delay} className={className}>
      {failed ? (
        <PanelError what="top vendors" />
      ) : !data ? (
        <PanelSkeleton />
      ) : data.length === 0 ? (
        <PanelEmpty>No vendor spend yet.</PanelEmpty>
      ) : (
        <ol className="space-y-3">
          {top.map((vendor, i) => (
            <li key={vendor.vendorId} className="text-sm">
              <div className="mb-1.5 flex items-baseline gap-3">
                <span className="min-w-0 flex-1 truncate" title={vendor.vendorName}>
                  {vendor.vendorName}
                </span>
                <span className="font-medium tabular-nums">{formatCurrencyWhole(vendor.totalSpend)}</span>
                <span className="w-10 text-right text-xs text-muted-foreground tabular-nums">
                  {share(vendor.percentage)}
                </span>
              </div>
              <div className="h-1.5 rounded-full bg-muted" aria-hidden>
                <div
                  className="grow-x h-full rounded-full bg-chart-1"
                  style={
                    {
                      width: `${Math.max(0, (vendor.totalSpend / max) * 100)}%`,
                      "--grow-delay": `${delay + 150 + i * 40}ms`,
                    } as CSSProperties
                  }
                />
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
