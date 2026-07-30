import type { ReactNode } from "react";
import type { DashboardTheme } from "@/components/dashboard/settings-panel";

type DashboardShellProps = {
  children: ReactNode;
  theme?: DashboardTheme;
};

export function DashboardShell({ children, theme = "neon" }: DashboardShellProps) {
  const themeClass =
    theme === "contrast"
      ? "bg-black contrast-125"
      : theme === "midnight"
        ? "bg-black saturate-75"
        : "bg-black";

  return (
    <div className={`henry-command-ui jarvis-grid relative flex min-h-svh flex-col overflow-x-hidden text-zinc-100 ${themeClass}`}>
      <div className="pointer-events-none absolute inset-0 henry-command-backdrop" />
      <div className="relative z-10 flex min-h-svh flex-col">{children}</div>
    </div>
  );
}
