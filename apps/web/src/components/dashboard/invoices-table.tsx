"use client";

import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Search } from "lucide-react";
import { format } from "date-fns";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { apiClient } from "@/lib/api-client";
import type { Invoice } from "@/types";
import { cn } from "@/lib/utils";
import { Panel } from "./panel";

type SortField = "date" | "amount";

const statusStyles: Record<Invoice["status"], string> = {
  paid: "text-positive",
  pending: "text-chart-3",
  overdue: "text-negative",
};

function formatAmount(invoice: Invoice) {
  try {
    return invoice.totalAmount.toLocaleString("en-US", { style: "currency", currency: invoice.currency || "EUR" });
  } catch {
    return `${invoice.currency} ${invoice.totalAmount.toLocaleString()}`;
  }
}

export function InvoicesTable({
  title = "Recent invoices",
  description,
  delay = 0,
}: {
  title?: string;
  description?: string;
  delay?: number;
}) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadedOnce, setLoadedOnce] = useState(false);
  const [failed, setFailed] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState<SortField>("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  const pageSize = 10;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    const debounce = setTimeout(async () => {
      setLoading(true);
      try {
        const response = await apiClient.getInvoices({ page, pageSize, search: search || undefined, sortBy, sortOrder });
        setInvoices(response.invoices);
        setTotal(response.total);
        setFailed(false);
      } catch (error) {
        console.error("Failed to fetch invoices:", error);
        setFailed(true);
      } finally {
        setLoading(false);
        setLoadedOnce(true);
      }
    }, 250);

    return () => clearTimeout(debounce);
  }, [page, search, sortBy, sortOrder]);

  const handleSort = (field: SortField) => {
    if (sortBy === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortBy(field);
      setSortOrder("desc");
    }
    setPage(1);
  };

  const ariaSort = (field: SortField) =>
    sortBy === field ? (sortOrder === "asc" ? "ascending" : "descending") : "none";

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortBy !== field) return <ArrowUpDown className="size-3.5 opacity-50" aria-hidden />;
    return sortOrder === "asc" ? <ArrowUp className="size-3.5" aria-hidden /> : <ArrowDown className="size-3.5" aria-hidden />;
  };

  const first = total === 0 ? 0 : (page - 1) * pageSize + 1;
  const last = Math.min(page * pageSize, total);

  return (
    <Panel
      title={title}
      description={description ?? (loadedOnce && !failed ? `${total.toLocaleString()} invoices` : undefined)}
      delay={delay}
      action={
        <div className="relative w-full sm:w-64">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            type="search"
            aria-label="Search invoices by number or vendor"
            placeholder="Search number or vendor"
            className="h-9 bg-background pl-9"
            value={search}
            maxLength={100}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
        </div>
      }
    >
      {!loadedOnce ? (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : failed ? (
        <p className="rounded-lg border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
          Couldn&apos;t load invoices. Refresh the page to try again.
        </p>
      ) : (
        <>
          <div
            className={cn("-mx-5 border-y transition-opacity duration-200", loading && "opacity-60")}
            aria-busy={loading}
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-5">Invoice</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead className="hidden xl:table-cell">Customer</TableHead>
                  <TableHead aria-sort={ariaSort("date")}>
                    <button
                      type="button"
                      onClick={() => handleSort("date")}
                      className="-mx-1 inline-flex cursor-pointer items-center gap-1 rounded px-1 py-0.5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      Date <SortIcon field="date" />
                    </button>
                  </TableHead>
                  <TableHead className="text-right" aria-sort={ariaSort("amount")}>
                    <button
                      type="button"
                      onClick={() => handleSort("amount")}
                      className="-mx-1 inline-flex cursor-pointer items-center gap-1 rounded px-1 py-0.5 hover:text-foreground focus-visible:outline-2 focus-visible:outline-ring"
                    >
                      Amount <SortIcon field="amount" />
                    </button>
                  </TableHead>
                  <TableHead className="pr-5">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="h-28 text-center text-muted-foreground">
                      {search ? `No invoices match “${search}”. Try a vendor name or part of an invoice number.` : "No invoices yet."}
                    </TableCell>
                  </TableRow>
                ) : (
                  invoices.map((invoice) => (
                    <TableRow key={invoice.id} className="hover:bg-muted/40">
                      <TableCell className="pl-5 font-medium">{invoice.invoiceCode}</TableCell>
                      <TableCell className="max-w-48 truncate" title={invoice.vendorName}>
                        {invoice.vendorName}
                      </TableCell>
                      <TableCell className="hidden max-w-56 truncate text-muted-foreground xl:table-cell" title={invoice.customerName}>
                        {invoice.customerName || "—"}
                      </TableCell>
                      <TableCell className="text-muted-foreground tabular-nums">
                        {invoice.invoiceDate ? format(new Date(invoice.invoiceDate), "d MMM yyyy") : "—"}
                      </TableCell>
                      <TableCell className={cn("text-right font-medium tabular-nums", invoice.totalAmount < 0 && "text-negative")}>
                        {formatAmount(invoice)}
                      </TableCell>
                      <TableCell className="pr-5">
                        <span className={cn("inline-flex items-center gap-1.5 text-sm font-medium", statusStyles[invoice.status])}>
                          <span className="size-1.5 rounded-full bg-current" aria-hidden />
                          <span className="text-foreground">
                            {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
                          </span>
                        </span>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            <p className="text-sm text-muted-foreground tabular-nums" aria-live="polite">
              {total === 0 ? "No results" : `Showing ${first}–${last} of ${total.toLocaleString()}`}
            </p>
            <div className="flex gap-2">
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                aria-label="Previous page"
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => setPage(page + 1)}
                disabled={page >= totalPages}
                aria-label="Next page"
              >
                <ChevronRight />
              </Button>
            </div>
          </div>
        </>
      )}
    </Panel>
  );
}
