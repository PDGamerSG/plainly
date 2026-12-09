"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { History, ShieldAlert } from "lucide-react";
import { readRecentRaw, type RecentReport } from "@/lib/client/report-store";
import { useUiLang } from "@/lib/i18n";

const noop = () => () => {};

/** Reports opened earlier in this tab, so going back to the upload screen doesn't lose them. */
export function RecentReports() {
  const lang = useUiLang();
  const raw = useSyncExternalStore(noop, readRecentRaw, () => "[]");
  const items: RecentReport[] = JSON.parse(raw);
  if (!items.length) return null;
  return (
    <div className="mt-8">
      <p className="flex items-center gap-2 text-sm font-medium">
        <History className="size-4 text-muted-foreground" aria-hidden /> {lang === "hi" ? "इस टैब में हाल की रिपोर्टें" : "Recent reports in this tab"}
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {items.map((r) => (
          <li key={r.id}>
            <Link href={`/report/${r.id}`} className="flex items-center justify-between gap-3 rounded-lg border border-border bg-card px-3 py-2.5 text-sm hover:border-primary/50">
              <span className="min-w-0 truncate">{r.title}</span>
              {r.verdict === "likely_scam" ? (
                <ShieldAlert className="size-4 shrink-0 text-risk-high" aria-label="Likely scam" />
              ) : r.high > 0 ? (
                <span className="shrink-0 rounded bg-risk-high/10 px-1.5 text-xs text-risk-high">{r.high}</span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
