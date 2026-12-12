"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";
import type { VendorSpend } from "@/types";
import { formatCurrencyWhole } from "@/lib/utils";
import { Panel, PanelEmpty, PanelError, PanelSkeleton } from "./panel";

/**
 * Vendors as ruled rows (name, amount, share) with a thin share line under each name.
 * A list rather than a chart: long names such as "CPB SOFTWARE (GERMANY) GMBH" wrap instead of being cut.
 */
export function VendorSpendChart({ className }: { className?: string }) {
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

  const top = (data ?? []).slice(0, 6);
  const max = Math.max(...top.map((v) => v.totalSpend), 1);
  const share = (pct: number) => (pct > 0 && pct < 1 ? "under 1%" : `${pct.toFixed(0)}%`);

  return (
    <Panel title="Vendors paid most" description="Total paid to each vendor and its share of all spend." className={className}>
      {failed ? (
        <PanelError what="vendor list" />
      ) : !data ? (
        <PanelSkeleton />
      ) : data.length === 0 ? (
        <PanelEmpty>No vendors yet. They appear here with the first invoice.</PanelEmpty>
      ) : (
        <ol>
          {top.map((vendor) => (
            <li key={vendor.vendorId} className="border-b py-3 first:pt-0 last:border-b-0">
              <div className="flex items-baseline gap-4">
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{vendor.vendorName}</span>
                <span className="figures">{formatCurrencyWhole(vendor.totalSpend)}</span>
                <span className="figures w-16 text-right text-muted-foreground">{share(vendor.percentage)}</span>
              </div>
              <div className="mt-2 h-1 rounded-[1px] bg-muted" aria-hidden>
                <div className="h-full rounded-[1px] bg-primary" style={{ width: `${(vendor.totalSpend / max) * 100}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}
