import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell/app-sidebar";
import { GuidesView } from "@/components/content/guides-view";

export const metadata: Metadata = {
  title: "Guides",
  description: "Step by step: dispute a medical bill, respond to a debt collector, cancel an auto-renewal, recover after paying a scammer, answer a tax notice, check a lease.",
};

export default function GuidesPage() {
  return (
    <>
      <div className="flex flex-1 flex-col">
        <AppShell>
          <GuidesView />
        </AppShell>
      </div>
    </>
  );
}
