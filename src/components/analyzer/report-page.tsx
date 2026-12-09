"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { FileQuestion } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { Evidence } from "@/lib/analysis";
import { readReportRaw } from "@/lib/client/report-store";
import { useUiLang } from "@/lib/i18n";
import { Report } from "./report";
import { DocumentView } from "./document-view";
import type { AnalysisSession } from "./workspace";

const noop = () => () => {};

export function ReportPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const lang = useUiLang();
  const raw = useSyncExternalStore(noop, () => readReportRaw(id), () => undefined);
  const session = useMemo(() => (raw ? (JSON.parse(raw) as AnalysisSession & { fromVault?: boolean }) : null), [raw]);
  const [active, setActive] = useState<Evidence | null>(null);

  if (raw === undefined) return <div className="flex-1" />;
  if (!session) {
    return (
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center">
        <FileQuestion className="size-8 text-muted-foreground" aria-hidden />
        <p className="font-serif text-2xl">{lang === "hi" ? "यह रिपोर्ट इस डिवाइस पर नहीं है" : "This report isn't on this device"}</p>
        <p className="text-sm text-muted-foreground text-pretty">
          {lang === "hi"
            ? "रिपोर्ट सिर्फ़ उसी ब्राउज़र टैब में रहती हैं जहाँ बनाई गईं, जब तक आप उन्हें सेव न करें।"
            : "Reports stay only in the browser tab that made them, unless you save them to your vault."}
        </p>
        <Link href="/app" className={buttonVariants()}>
          {lang === "hi" ? "दस्तावेज़ समझें" : "Analyze a document"}
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.9fr)]">
      <Report
        session={session}
        onReset={() => router.push(session.fromVault ? "/vault" : "/app")}
        resetLabel={session.fromVault ? (lang === "hi" ? "मेरे दस्तावेज़ों पर लौटें" : "Back to vault") : undefined}
        fromVault={session.fromVault}
        onFocusEvidence={setActive}
        activeEvidence={active}
        reportId={id}
      />
      <DocumentView session={session} active={active} onClear={() => setActive(null)} />
    </div>
  );
}
