import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

interface PanelProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * A section of the page: a hairline, a heading with a noun in it, one line under it, then the data.
 * No box, no shadow and no entrance: content stands on the ground (design-taste-frontend cards.md:
 * never text in a box in a box; motion.md: nothing fades in as the page loads or scrolls).
 */
export function Panel({ title, description, action, children, className }: PanelProps) {
  return (
    <section className={cn("flex min-w-0 flex-col border-t pt-5", className)}>
      <header className="mb-5 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="min-w-0 max-w-[62ch]">
          <h2 className="text-[1.375rem] leading-tight">{title}</h2>
          {description && <p className="mt-1 text-[15px] text-muted-foreground">{description}</p>}
        </div>
        {action}
      </header>
      <div className="flex-1">{children}</div>
    </section>
  );
}

export function PanelSkeleton({ height = 240 }: { height?: number }) {
  return <Skeleton className="w-full rounded-md bg-muted" style={{ height }} />;
}

/** A request failed: say what and what to do. */
export function PanelError({ what }: { what: string }) {
  return (
    <p className="flex min-h-32 items-center rounded-md bg-muted px-5 text-[15px]">
      {`The ${what} didn't load. Refresh the page to try again.`}
    </p>
  );
}

/** Nothing to show yet. */
export function PanelEmpty({ children }: { children: ReactNode }) {
  return <p className="flex min-h-32 items-center rounded-md bg-muted px-5 text-[15px]">{children}</p>;
}
