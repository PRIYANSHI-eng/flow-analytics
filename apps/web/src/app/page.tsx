import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { OverviewCards } from "@/components/dashboard/overview-cards";
import { InvoiceTrendChart } from "@/components/dashboard/invoice-trend-chart";
import { VendorSpendChart } from "@/components/dashboard/vendor-spend-chart";
import { CategorySpendChart } from "@/components/dashboard/category-spend-chart";
import { CashOutflowChart } from "@/components/dashboard/cash-outflow-chart";
import { InvoicesTable } from "@/components/dashboard/invoices-table";

// The title band, then the data in reading order: when, on what, with whom, how big, every invoice.
// Nothing fades or rises on load or scroll; only the band's lines enter once.
export default function DashboardPage() {
  return (
    <DashboardLayout>
      <OverviewCards />

      <div className="mt-12 grid gap-x-12 gap-y-14 lg:grid-cols-12">
        <InvoiceTrendChart className="lg:col-span-7" />
        <CategorySpendChart className="lg:col-span-5" />
        <VendorSpendChart className="lg:col-span-7" />
        <CashOutflowChart className="lg:col-span-5" />
        <InvoicesTable className="lg:col-span-12" />
      </div>
    </DashboardLayout>
  );
}
