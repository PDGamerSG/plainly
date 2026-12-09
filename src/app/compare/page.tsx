import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";
import { AppShell } from "@/components/app-shell/app-sidebar";
import { CompareModes } from "@/components/compare/compare-modes";

export const metadata: Metadata = {
  title: "Compare two versions",
  description: "See what changed between two versions of a contract, or check a medical bill against your insurance statement.",
};

export default function ComparePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <AppShell>
          <CompareModes />
        </AppShell>
      </main>
    </>
  );
}
