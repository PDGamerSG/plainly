import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell/app-sidebar";
import { DashboardView } from "@/components/dashboard/dashboard-view";

export const metadata: Metadata = {
  title: "Overview",
  description: "Every saved document at a glance: what you owe, the dates that matter and what still needs doing.",
};

export default function DashboardPage() {
  return (
    <div className="flex flex-1 flex-col">
      <AppShell>
        <Suspense fallback={<div className="flex-1" />}>
          <DashboardView />
        </Suspense>
      </AppShell>
    </div>
  );
}
