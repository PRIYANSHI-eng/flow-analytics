"use client";

import { useEffect, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight, FileText, Receipt, Upload, Wallet } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { StatsOverview } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { useCountUp } from "@/hooks/use-count-up";
import { cn, formatCurrency, formatMonth } from "@/lib/utils";

interface Figure {
  label: string;
  value: number;
  format: (value: number) => string;
  change: number | null;
  note: string;
  icon: LucideIcon;
}

// Hairlines between cells: 2 columns on small screens, 4 in a row on large ones
const cellBorders = [
  "",
  "border-l",
  "border-t lg:border-t-0 lg:border-l",
  "border-l border-t lg:border-t-0",
];

const formatCount = (value: number) => Math.round(value).toLocaleString();

// One decimal only where it matters: 4.3%, but 14% and 100%
const formatChange = (change: number) => {
  const size = Math.abs(change);
  return size < 10 ? size.toFixed(1) : size.toFixed(0);
};

export function OverviewCards() {
  const [stats, setStats] = useState<StatsOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiClient
      .getStats()
      .then(setStats)
      .catch((error) => console.error("Failed to fetch stats:", error))
      .finally(() => setLoading(false));
  }, []);

  const period = stats?.period;
  const comparison = period ? `vs ${formatMonth(period.previousMonth)}` : "vs last month";

  const figures: Figure[] = stats
    ? [
        {
          label: period ? `Spent in ${period.year}` : "Spent this year",
          value: stats.totalSpend.current,
          format: formatCurrency,
          change: stats.totalSpend.change,
          note: period ? `Through ${formatMonth(period.month)}` : "Year to date",
          icon: Wallet,
        },
        {
          label: "Invoices",
          value: stats.invoiceCount.current,
          format: formatCount,
          change: stats.invoiceCount.change,
          note: "All time",
          icon: FileText,
        },
        {
          label: "Documents",
          value: stats.documentUploads.current,
          format: formatCount,
          change: stats.documentUploads.change,
          note: "All time",
          icon: Upload,
        },
        {
          label: "Average invoice",
          value: stats.avgInvoiceValue.current,
          format: formatCurrency,
          change: stats.avgInvoiceValue.change,
          note: "All time",
          icon: Receipt,
        },
      ]
    : [];

  return (
    <section aria-label="Key figures" className="rise overflow-hidden rounded-xl border bg-card">
      {loading ? (
        <div className="grid grid-cols-2 lg:grid-cols-4">
          {cellBorders.map((borders, i) => (
            <div key={i} className={cn("space-y-3 p-5", borders)}>
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-8 w-32" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      ) : !stats ? (
        <p className="p-5 text-sm text-muted-foreground">
          Couldn&apos;t load the key figures. Refresh the page to try again.
        </p>
      ) : (
        <dl className="grid grid-cols-2 lg:grid-cols-4">
          {figures.map((figure, i) => (
            <FigureCell key={figure.label} figure={figure} comparison={comparison} className={cellBorders[i]} />
          ))}
        </dl>
      )}
    </section>
  );
}

function FigureCell({ figure, comparison, className }: { figure: Figure; comparison: string; className: string }) {
  const animated = useCountUp(figure.value);
  const Icon = figure.icon;
  const up = figure.change !== null && figure.change >= 0;

  return (
    <div className={cn("flex min-w-0 flex-col gap-2 p-4 sm:p-5", className)}>
      <dt className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
        <Icon className="size-4 shrink-0" aria-hidden />
        <span className="truncate">{figure.label}</span>
      </dt>
      <dd className="text-xl font-semibold tracking-tight tabular-nums sm:text-[1.75rem] sm:leading-9">
        {/* Screen readers get the final number, not every frame of the count */}
        <span aria-hidden>{figure.format(animated)}</span>
        <span className="sr-only">{figure.format(figure.value)}</span>
      </dd>
      <dd className="flex flex-wrap items-center gap-x-1.5 text-xs text-muted-foreground">
        {figure.change !== null ? (
          <>
            <span className={cn("inline-flex items-center font-medium tabular-nums", up ? "text-positive" : "text-negative")}>
              {up ? <ArrowUpRight className="size-3.5" aria-hidden /> : <ArrowDownRight className="size-3.5" aria-hidden />}
              {up ? "+" : "−"}
              {formatChange(figure.change)}%
            </span>
            <span>{comparison}</span>
          </>
        ) : (
          <span>{figure.note}</span>
        )}
      </dd>
    </div>
  );
}
