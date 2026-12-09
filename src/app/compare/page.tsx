import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";
import { CompareView } from "@/components/compare/compare-view";

export const metadata: Metadata = {
  title: "Compare two versions",
  description: "See every changed number, clause and date between an old and new version of a lease, policy or contract.",
};

export default function ComparePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <CompareView />
      </main>
    </>
  );
}
