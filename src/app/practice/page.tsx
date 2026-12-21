import { Suspense } from "react";
import type { Metadata } from "next";
import { AppShell } from "@/components/app-shell/app-sidebar";
import { PracticeView } from "@/components/practice/practice-view";

export const metadata: Metadata = {
  title: "Practice",
  description: "Tell scams from genuine messages, and rehearse a difficult phone call about a bill, lease or claim before you make it.",
};

export default function PracticePage() {
  return (
    <div className="flex flex-1 flex-col">
      <AppShell>
        <Suspense>
          <PracticeView />
        </Suspense>
      </AppShell>
    </div>
  );
}
