import type { CSSProperties, ReactNode } from "react";
import { cn } from "@/lib/utils";
import { Skeleton } from "@/components/ui/skeleton";

interface PanelProps {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  /** Position in the page-load sequence, in ms */
  delay?: number;
}

/** A white surface with a hairline border: the one container used on every page. */
export function Panel({ title, description, action, children, className, delay = 0 }: PanelProps) {
  return (
    <section
      className={cn("rise flex min-w-0 flex-col rounded-xl border bg-card text-card-foreground", className)}
      style={{ "--rise-delay": `${delay}ms` } as CSSProperties}
    >
      <header className="flex flex-wrap items-start justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <h2 className="text-[15px] font-semibold leading-6">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
        {action}
      </header>
      <div className="flex-1 px-5 pb-5 pt-4">{children}</div>
    </section>
  );
}

export function PanelSkeleton({ height = 260 }: { height?: number }) {
  return <Skeleton className="w-full rounded-lg" style={{ height }} />;
}

/** Shown when a request fails: says what happened and what to do. */
export function PanelError({ what }: { what: string }) {
  return (
    <p className="flex h-full min-h-32 items-center justify-center rounded-lg border border-dashed px-4 text-center text-sm text-muted-foreground">
      Couldn&apos;t load {what}. Refresh the page to try again.
    </p>
  );
}

/** Shown when a chart has nothing to plot. */
export function PanelEmpty({ children }: { children: ReactNode }) {
  return (
    <p className="flex h-full min-h-32 items-center justify-center px-4 text-center text-sm text-muted-foreground">
      {children}
    </p>
  );
}
