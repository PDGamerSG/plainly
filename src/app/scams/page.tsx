import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell/app-sidebar";
import { ScamsView } from "@/components/content/scams-view";

export const metadata: Metadata = {
  title: "Scams to know about",
  description: "The most reported scams in the US and India, how to spot them and what to do: fake tolls, KYC texts, digital arrest calls, task jobs, loan app threats and more.",
};

export default function ScamsPage() {
  return (
    <>
      <div className="flex flex-1 flex-col">
        <AppShell>
          <ScamsView />
        </AppShell>
      </div>
    </>
  );
}
