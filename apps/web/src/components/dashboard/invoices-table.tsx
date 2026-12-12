"use client";

import { useEffect, useState } from "react";
import { AlertCircle, ArrowDown, ArrowUp, ArrowUpDown, Check, ChevronLeft, ChevronRight, Clock, Search } from "lucide-react";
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

// Status as an icon and a word, never colour alone (ui-ux-pro-max: color-not-decorative-only)
const statuses = {
  paid: { label: "Paid", icon: Check, className: "text-muted-foreground" },
  pending: { label: "Pending", icon: Clock, className: "text-foreground" },
  overdue: { label: "Overdue", icon: AlertCircle, className: "font-medium text-foreground" },
} satisfies Record<Invoice["status"], unknown>;

function formatAmount(invoice: Invoice) {
  try {
    return invoice.totalAmount.toLocaleString("en-US", { style: "currency", currency: invoice.currency || "EUR" });
  } catch {
    return `${invoice.currency} ${invoice.totalAmount.toLocaleString()}`;
  }
}

export function InvoicesTable({
  title = "Invoices",
  description,
  className,
}: {
  title?: string;
  description?: string;
  className?: string;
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
      className={className}
      title={title}
      description={description ?? (loadedOnce && !failed ? `${total.toLocaleString()} invoices, newest first.` : undefined)}
      action={
        <div className="w-full sm:w-72">
          <label htmlFor="invoice-search" className="mb-1.5 block text-[13px] font-medium text-muted-foreground">
            Find an invoice
          </label>
          <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <Input
            id="invoice-search"
            type="search"
            placeholder="Number or vendor"
            className="h-11 rounded-md border-input bg-background pl-9 text-base shadow-none transition-[border-color,box-shadow] duration-150 focus-visible:border-foreground focus-visible:ring-0"
            value={search}
            maxLength={100}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
          />
          </div>
        </div>
      }
    >
      {!loadedOnce ? (
        <div className="space-y-2">
          {[...Array(6)].map((_, i) => (
            <Skeleton key={i} className="h-11 w-full rounded-sm bg-muted" />
          ))}
        </div>
      ) : failed ? (
        <p className="rounded-md bg-muted px-5 py-10 text-[15px]">
          The invoices didn&apos;t load. Refresh the page to try again.
        </p>
      ) : (
        <>
          <div
            className={cn("border-y transition-opacity duration-200", loading && "opacity-60")}
            aria-busy={loading}
          >
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="pl-0">Invoice</TableHead>
                  <TableHead>Vendor</TableHead>
                  <TableHead className="hidden xl:table-cell">Customer</TableHead>
                  <TableHead aria-sort={ariaSort("date")}>
                    <button
                      type="button"
                      onClick={() => handleSort("date")}
                      className="-mx-1 inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-sm px-1 hover:text-foreground"
                    >
                      Date <SortIcon field="date" />
                    </button>
                  </TableHead>
                  <TableHead className="text-right" aria-sort={ariaSort("amount")}>
                    <button
                      type="button"
                      onClick={() => handleSort("amount")}
                      className="-mx-1 inline-flex min-h-11 cursor-pointer items-center gap-1 rounded-sm px-1 hover:text-foreground"
                    >
                      Amount <SortIcon field="amount" />
                    </button>
                  </TableHead>
                  <TableHead className="pr-0">Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {invoices.length === 0 ? (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={6} className="h-28 text-center text-muted-foreground">
                      {search ? `No invoice number or vendor matches “${search}”. Try part of a vendor name.` : "No invoices yet. They appear here once uploaded."}
                    </TableCell>
                  </TableRow>
                ) : (
                  invoices.map((invoice) => (
                    <TableRow key={invoice.id} className="hover:bg-muted/60">
                      <TableCell className="pl-0">{invoice.invoiceCode}</TableCell>
                      <TableCell className="max-w-48 truncate" title={invoice.vendorName}>
                        {invoice.vendorName}
                      </TableCell>
                      <TableCell className="hidden max-w-56 truncate text-muted-foreground xl:table-cell" title={invoice.customerName}>
                        {invoice.customerName || "—"}
                      </TableCell>
                      <TableCell className="figures text-muted-foreground">
                        {invoice.invoiceDate ? format(new Date(invoice.invoiceDate), "d MMM yyyy") : "—"}
                      </TableCell>
                      <TableCell className="figures text-right">
                        {formatAmount(invoice)}
                      </TableCell>
                      <TableCell className="pr-0">
                        <StatusLabel status={invoice.status} />
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4 flex items-center justify-between gap-4">
            <p className="figures text-[15px] text-muted-foreground" aria-live="polite">
              {total === 0 ? "No invoices to show" : `${first} to ${last} of ${total.toLocaleString()}`}
            </p>
            <div className="flex gap-2">
              <Button
                variant="secondary"
                size="icon"
                onClick={() => setPage(page - 1)}
                disabled={page === 1}
                aria-label="Previous page"
              >
                <ChevronLeft />
              </Button>
              <Button
                variant="secondary"
                size="icon"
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

function StatusLabel({ status }: { status: Invoice["status"] }) {
  const { label, icon: Icon, className } = statuses[status] ?? statuses.pending;
  return (
    <span className={cn("inline-flex items-center gap-1.5", className)}>
      <Icon className="size-4" aria-hidden />
      {label}
    </span>
  );
}
