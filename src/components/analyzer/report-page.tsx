"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { FileQuestion } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import type { Evidence } from "@/lib/analysis";
import { readReportRaw, subscribeReports } from "@/lib/client/report-store";
import { finishReport } from "@/lib/client/analyze";
import { useUiLang } from "@/lib/i18n";
import { Report, useReportNav } from "./report";
import { AppShell } from "@/components/app-shell/app-sidebar";
import { DocumentView } from "./document-view";
import type { AnalysisSession } from "./workspace";

export function ReportPage() {
  const param = useParams<{ id: string }>().id;
  // Without a connection the service worker answers with the page stored as /report/offline; the address has the real id.
  const id = param === "offline" && typeof window !== "undefined" ? window.location.pathname.split("/")[2] : param;
  // Opened from the vault: the tab may also hold its own copy of the report under the same id.
  const viaVault = useSearchParams().get("from") === "vault";
  const router = useRouter();
  const lang = useUiLang();
  const raw = useSyncExternalStore(subscribeReports, () => readReportRaw(id), () => undefined);
  const session = useMemo(() => {
    if (!raw) return null;
    const s = JSON.parse(raw) as AnalysisSession & { fromVault?: boolean };
    return viaVault ? { ...s, fromVault: true } : s;
  }, [raw, viaVault]);
  const [active, setActive] = useState<Evidence | null>(null);

  // After a reload the request that was writing the AI version is gone, so ask again.
  const pending = Boolean(session?.pendingAi);
  useEffect(() => {
    if (pending) void finishReport(id);
  }, [pending, id]);

  if (raw === undefined) return <div className="flex-1" />;
  if (!session) {
    return (
      <AppShell>
      <div className="mx-auto flex max-w-md flex-1 flex-col items-center justify-center gap-3 px-4 py-24 text-center">
        <FileQuestion className="size-8 text-muted-foreground" aria-hidden />
        <p className="font-display text-2xl">{lang === "hi" ? "यह रिपोर्ट इस डिवाइस पर नहीं है" : "This report isn't on this device"}</p>
        <p className="text-sm text-muted-foreground text-pretty">
          {lang === "hi"
            ? "रिपोर्ट सिर्फ़ उसी ब्राउज़र टैब में रहती हैं जहाँ बनाई गईं, जब तक आप उन्हें सेव न करें।"
            : "Reports stay only in the browser tab that made them, unless you save them to your vault."}
        </p>
        <Link href="/app" className={buttonVariants()}>
          {lang === "hi" ? "दस्तावेज़ समझें" : "Analyze a document"}
        </Link>
      </div>
      </AppShell>
    );
  }

  return (
    <ReportLayout
      session={session}
      id={id}
      active={active}
      setActive={setActive}
      onReset={() => router.push(session.fromVault ? "/vault" : "/app")}
      resetLabel={session.fromVault ? (lang === "hi" ? "मेरे दस्तावेज़ों पर लौटें" : "Back to vault") : undefined}
    />
  );
}

function ReportLayout({
  session,
  id,
  active,
  setActive,
  onReset,
  resetLabel,
}: {
  session: AnalysisSession & { fromVault?: boolean };
  id: string;
  active: Evidence | null;
  setActive: (e: Evidence | null) => void;
  onReset: () => void;
  resetLabel?: string;
}) {
  const nav = useReportNav(session);
  return (
    <AppShell sections={nav} title={session.analysis.title}>
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.85fr)]">
        <Report
          session={session}
          onReset={onReset}
          resetLabel={resetLabel}
          fromVault={session.fromVault}
          onFocusEvidence={setActive}
          activeEvidence={active}
          reportId={id}
        />
        <DocumentView session={session} active={active} onClear={() => setActive(null)} />
      </div>
    </AppShell>
  );
}
