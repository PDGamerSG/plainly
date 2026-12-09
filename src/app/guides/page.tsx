import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";
import { AppShell } from "@/components/app-shell/app-sidebar";
import { SiteFooter } from "@/components/site/site-footer";
import { GuidesView } from "@/components/content/guides-view";

export const metadata: Metadata = {
  title: "Guides",
  description: "Step by step: dispute a medical bill, respond to a debt collector, cancel an auto-renewal, recover after paying a scammer, answer a tax notice, check a lease.",
};

export default function GuidesPage() {
  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <AppShell>
          <GuidesView />
        </AppShell>
      </main>
      <SiteFooter />
    </>
  );
}
