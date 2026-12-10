import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { InvoicesTable } from "@/components/dashboard/invoices-table";

export default function InvoicesPage() {
  return (
    <DashboardLayout>
      <div className="space-y-8">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
          <p className="text-muted-foreground mt-2">
            Search by invoice number or vendor, and sort by date or amount
          </p>
        </div>

        <InvoicesTable title="All Invoices" />
      </div>
    </DashboardLayout>
  );
}
