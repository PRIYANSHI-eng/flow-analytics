"use client";

import { ReactNode, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTitle } from "@/components/ui/sheet";
import { useTheme } from "@/contexts/theme-context";
import { cn } from "@/lib/utils";

// Plain one-word nouns, one per page (design-taste-frontend system.md, Nav)
const navigation = [
  { name: "Overview", href: "/" },
  { name: "Invoices", href: "/invoices" },
  { name: "Ask", href: "/chat" },
  { name: "Settings", href: "/settings" },
];

/** The dealt "stack" mark: three ledger lines, the last one short. */
function Mark() {
  return (
    <svg viewBox="0 0 24 24" className="size-6 shrink-0" aria-hidden>
      <rect x="3" y="5" width="18" height="3" rx="1" className="fill-foreground" />
      <rect x="3" y="10.5" width="18" height="3" rx="1" className="fill-foreground" />
      <rect x="3" y="16" width="11" height="3" rx="1" className="fill-foreground" />
    </svg>
  );
}

function Brand() {
  return (
    <Link href="/" className="flex min-h-11 shrink-0 items-center gap-2.5 rounded-sm">
      <Mark />
      <span className="text-xl tracking-[-0.03em]">Flow Analytics</span>
    </Link>
  );
}

function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const next = theme === "dark" ? "light" : "dark";
  return (
    <Button variant="ghost" size="icon" onClick={toggleTheme} aria-label={`Switch to ${next} theme`} title={`Switch to ${next} theme`}>
      {theme === "dark" ? <Sun /> : <Moon />}
    </Button>
  );
}

function NavLinks({ vertical, onNavigate }: { vertical?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <ul className={cn(vertical ? "flex flex-col" : "flex items-stretch gap-1 self-stretch")}>
      {navigation.map((item) => {
        const current = pathname === item.href;
        return (
          <li key={item.href} className={cn(!vertical && "flex")}>
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={current ? "page" : undefined}
              className={cn(
                "relative flex items-center text-[15px] font-medium transition-colors duration-150",
                vertical
                  ? "h-14 border-b px-1 text-lg"
                  : "px-3 after:absolute after:inset-x-3 after:bottom-0 after:h-0.5 after:bg-transparent",
                current
                  ? "text-foreground after:bg-foreground"
                  : "text-muted-foreground hover:text-foreground"
              )}
            >
              {item.name}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function DashboardLayout({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  const onChat = pathname === "/chat";

  return (
    <div className="min-h-screen bg-background">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>

      {/* One header, the same at every scroll depth: opaque, a hairline under it, nothing else sticky */}
      <header className="sticky top-0 z-30 border-b bg-background">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center gap-6 px-4 sm:px-6 lg:px-10">
          <Brand />

          <nav aria-label="Main" className="hidden h-full md:flex">
            <NavLinks />
          </nav>

          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
            {!onChat && (
              <Button asChild className="hidden sm:inline-flex">
                <Link href="/chat">Ask a question</Link>
              </Button>
            )}
            <Button
              variant="secondary"
              size="icon"
              className="md:hidden"
              onClick={() => setMenuOpen(true)}
              aria-label="Open menu"
              aria-expanded={menuOpen}
            >
              <Menu />
            </Button>
          </div>
        </div>
      </header>

      <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
        <SheetContent side="right" className="w-full max-w-none border-l-0 bg-background px-6 pt-16 sm:max-w-sm">
          <SheetTitle className="sr-only">Menu</SheetTitle>
          <nav aria-label="Main">
            <NavLinks vertical onNavigate={() => setMenuOpen(false)} />
          </nav>
          {!onChat && (
            <Button asChild className="mt-8 w-full">
              <Link href="/chat" onClick={() => setMenuOpen(false)}>
                Ask a question
              </Link>
            </Button>
          )}
        </SheetContent>
      </Sheet>

      <main id="main" className={cn("mx-auto w-full max-w-[1280px] px-4 pt-8 sm:px-6 lg:px-10 lg:pt-10", onChat ? "pb-6" : "pb-24")}>
        {children}
      </main>
    </div>
  );
}

/** A page's h1 and one line under it. */
export function PageHeader({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
      <div className="enter max-w-[62ch]">
        <h1 className="text-[2rem] leading-tight sm:text-[2.5rem]">{title}</h1>
        <p className="mt-2 text-muted-foreground">{description}</p>
      </div>
      {action}
    </div>
  );
}
