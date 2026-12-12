import { DashboardLayout, PageHeader } from "@/components/layout/dashboard-layout";
import { OverviewCards } from "@/components/dashboard/overview-cards";
import { InvoiceTrendChart } from "@/components/dashboard/invoice-trend-chart";
import { VendorSpendChart } from "@/components/dashboard/vendor-spend-chart";
import { CategorySpendChart } from "@/components/dashboard/category-spend-chart";
import { CashOutflowChart } from "@/components/dashboard/cash-outflow-chart";
import { InvoicesTable } from "@/components/dashboard/invoices-table";

export default function DashboardPage() {
  return (
    <DashboardLayout>
      <PageHeader title="Spend overview" description="Invoice activity in the demo workspace, from sample data." />

      <div className="space-y-5">
        <OverviewCards />

        {/* Panels rise in reading order, about 60 ms apart */}
        <div className="grid gap-5 xl:grid-cols-3">
          <InvoiceTrendChart delay={80} className="xl:col-span-2" />
          <CategorySpendChart delay={140} />
        </div>

        <div className="grid gap-5 lg:grid-cols-2">
          <VendorSpendChart delay={200} />
          <CashOutflowChart delay={260} />
        </div>

        <InvoicesTable delay={320} />
      </div>
    </DashboardLayout>
  );
}
