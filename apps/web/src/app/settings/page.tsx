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

const planned = [
  { title: "Data export", desc: "Download invoices and charts as CSV or PDF." },
  { title: "Email alerts", desc: "Hear about overdue invoices without opening the dashboard." },
  { title: "Team access", desc: "Invite colleagues and choose what each person can see." },
  { title: "Custom branding", desc: "Use your company's logo and colours." },
];

export default function SettingsPage() {
  const { theme, toggleTheme } = useTheme();

  return (
    <DashboardLayout>
      <PageHeader title="Settings" description="Preferences are saved in this browser." />

      <div className="max-w-3xl space-y-5">
        <Panel title="Appearance" description="Choose how Flow Analytics looks." delay={60}>
          <div role="radiogroup" aria-label="Theme" className="inline-flex rounded-lg border bg-muted p-1">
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
                    "inline-flex cursor-pointer items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-ring",
                    selected ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Icon className="size-4" aria-hidden />
                  {label}
                </button>
              );
            })}
          </div>
        </Panel>

        <Panel title="Planned features" description="Not available in the demo yet." delay={120}>
          <ul className="divide-y">
            {planned.map((feature) => (
              <li key={feature.title} className="py-3 first:pt-0 last:pb-0">
                <p className="text-sm font-medium">{feature.title}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">{feature.desc}</p>
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </DashboardLayout>
  );
}
