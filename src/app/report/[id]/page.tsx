import { Suspense } from "react";
import type { Metadata } from "next";
import { ReportPage } from "@/components/analyzer/report-page";

export const metadata: Metadata = { title: "Your report", robots: { index: false } };

export default function Page() {
  return (
    <>
      <div className="flex flex-1 flex-col">
        <Suspense fallback={<div className="flex-1" />}>
          <ReportPage />
        </Suspense>
      </div>
    </>
  );
}
