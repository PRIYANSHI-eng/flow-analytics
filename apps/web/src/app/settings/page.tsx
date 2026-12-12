"use client";

import { Moon, Sun } from "lucide-react";
import { DashboardLayout, PageHeader } from "@/components/layout/dashboard-layout";
import { Panel } from "@/components/dashboard/panel";
import { useTheme } from "@/contexts/theme-context";
import { cn } from "@/lib/utils";

const themes = [
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
] as const;

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <DashboardLayout>
      <PageHeader title="Settings" description="Preferences are saved in this browser only." />

      <div className="max-w-2xl space-y-14">
        <Panel title="Theme" description="Light suits daytime and print; dark is easier at night.">
          <div role="radiogroup" aria-label="Theme" className="inline-flex gap-1 rounded-md bg-muted p-1">
            {themes.map(({ value, label, icon: Icon }) => {
              const selected = theme === value;
              return (
                <button
                  key={value}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  onClick={() => !selected && toggleTheme()}
                  className={cn(
                    "press inline-flex h-11 cursor-pointer items-center gap-2 rounded-sm px-5 font-medium",
                    selected ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel title="Workspace" description="What this dashboard reads from.">
          <dl>
            <div className="flex gap-6 border-b py-3 first:pt-0">
              <dt className="w-32 shrink-0 text-muted-foreground">Data</dt>
              <dd>The demo workspace&apos;s invoices, loaded from the project&apos;s seed file</dd>
            </div>
            <div className="flex gap-6 border-b py-3">
              <dt className="w-32 shrink-0 text-muted-foreground">Currency</dt>
              <dd>Euro, as written on the invoices</dd>
            </div>
            <div className="flex gap-6 py-3">
              <dt className="w-32 shrink-0 text-muted-foreground">Questions</dt>
              <dd>Answered from the same invoices, 500 characters at most per question</dd>
            </div>
          </dl>
        </Panel>
      </div>
    </DashboardLayout>
  );
}
