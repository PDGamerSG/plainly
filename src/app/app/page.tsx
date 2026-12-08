import { Suspense } from "react";
import type { Metadata } from "next";
import { SiteHeader } from "@/components/site/site-header";
import { Workspace } from "@/components/analyzer/workspace";

export const metadata: Metadata = { title: "Analyze a document" };

export default function AnalyzePage() {
  return (
    <>
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <Suspense fallback={<div className="flex-1" />}>
          <Workspace />
        </Suspense>
      </main>
    </>
  );
}
