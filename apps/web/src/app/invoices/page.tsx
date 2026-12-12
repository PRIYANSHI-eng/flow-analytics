import { DashboardLayout, PageHeader } from "@/components/layout/dashboard-layout";
import { InvoicesTable } from "@/components/dashboard/invoices-table";

export default function InvoicesPage() {
  return (
    <DashboardLayout>
      <PageHeader title="Invoices" description="Search by invoice number or vendor, and sort by date or amount." />
      <InvoicesTable title="All invoices" delay={60} />
    </DashboardLayout>
  );
}
