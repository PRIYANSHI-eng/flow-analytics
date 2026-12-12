"use client";

import { useEffect, useState } from "react";
import { apiClient } from "@/lib/api-client";
import type { StatsOverview } from "@/types";
import { formatCurrency, plural } from "@/lib/utils";

const monthName = (month: string) =>
  new Date(`${month}-01T00:00:00Z`).toLocaleDateString("en-US", { month: "long", timeZone: "UTC" });

/**
 * The page's title band: the palette's one inverted field, teal with paper-coloured type.
 * The key figures sit in a sentence with their units instead of a strip of stat boxes
 * (design-taste-frontend copy-tells.md: "the strip of figures"). Its lines rise once on load.
 */
export function OverviewCards() {
  const [stats, setStats] = useState<StatsOverview | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    apiClient
      .getStats()
      .then(setStats)
      .catch((error) => {
        console.error("Failed to fetch stats:", error);
        setFailed(true);
      });
  }, []);

  const year = stats?.period?.year;

  return (
    <section
      aria-labelledby="overview-title"
      className="rounded-lg bg-primary px-6 py-9 text-primary-foreground sm:px-10 sm:py-12 lg:px-14 lg:py-14"
    >
      <div className="enter max-w-[46rem]">
        <h1 id="overview-title" className="text-[2.25rem] leading-[1.1] sm:text-[3rem]">
          {year ? `Invoice spend in ${year}` : "Invoice spend"}
        </h1>

        {failed ? (
          <p className="mt-5 text-lg">The figures didn&apos;t load. Refresh the page to try again.</p>
        ) : !stats ? (
          <div className="mt-6 space-y-3" aria-hidden>
            <div className="h-6 w-4/5 rounded-sm bg-primary-foreground/15" />
            <div className="h-6 w-3/5 rounded-sm bg-primary-foreground/15" />
          </div>
        ) : (
          <p className="figures mt-5 text-xl leading-relaxed sm:text-2xl sm:leading-relaxed">
            {formatCurrency(stats.totalSpend.current)} spent
            {stats.period ? ` through ${monthName(stats.period.month)}` : " this year"}, net of credit notes.{" "}
            {plural(stats.invoiceCount.current, "invoice")} on file in all, averaging{" "}
            {formatCurrency(stats.avgInvoiceValue.current)}.
          </p>
        )}

      </div>
    </section>
  );
}
