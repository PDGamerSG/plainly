"use client";

import { Suspense, useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import { Archive, BookOpen, FilePlus2, GitCompareArrows, History, ScanSearch, ShieldAlert, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { loadVault } from "@/lib/client/vault";
import { readRecentRaw, type RecentReport } from "@/lib/client/report-store";
import { useT, useUiLang, type MsgKey } from "@/lib/i18n";
import { jumpTo, useActiveSection, type NavItem } from "@/components/analyzer/report-section";

const NAV: { href: string; key: MsgKey; icon: typeof ScanSearch; match: (p: string) => boolean }[] = [
  { href: "/app", key: "nav.analyze", icon: ScanSearch, match: (p) => p === "/app" || p.startsWith("/report") },
  { href: "/compare", key: "nav.compare", icon: GitCompareArrows, match: (p) => p.startsWith("/compare") },
  { href: "/vault", key: "nav.vault", icon: Archive, match: (p) => p.startsWith("/vault") },
  { href: "/scams", key: "nav.scams", icon: ShieldAlert, match: (p) => p.startsWith("/scams") },
  { href: "/guides", key: "nav.guides", icon: BookOpen, match: (p) => p.startsWith("/guides") },
];

const S = {
  en: { new: "New document", workspace: "Workspace", report: "This report", recent: "Recent in this tab", privacy: "Masked on your device. Nothing stored on a server." },
  hi: { new: "नया दस्तावेज़", workspace: "कार्यक्षेत्र", report: "यह रिपोर्ट", recent: "इस टैब में हाल की", privacy: "आपके डिवाइस पर ही छिपाया जाता है। सर्वर पर कुछ नहीं रखा जाता।" },
};

const vaultSub = (cb: () => void) => {
  window.addEventListener("plainly:vault", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("plainly:vault", cb);
    window.removeEventListener("storage", cb);
  };
};
const noop = () => () => {};

/** Left sidebar for the app pages: where to go, the current report's sections, and recent reports. */
export function AppSidebar({ sections }: { sections?: NavItem[] }) {
  const t = useT();
  const L = S[useUiLang()];
  const pathname = usePathname();
  const params = useParams<{ id?: string }>();
  const vaultCount = useSyncExternalStore(vaultSub, () => loadVault().length, () => 0);
  const recentRaw = useSyncExternalStore(noop, readRecentRaw, () => "[]");
  const recent: RecentReport[] = JSON.parse(recentRaw);
  const active = useActiveSection(sections?.map((s) => s.id) ?? []);

  return (
    <aside className="hidden print:hidden lg:block" aria-label={L.workspace}>
      <div className="sticky top-[4.5rem] flex max-h-[calc(100dvh-5.5rem)] flex-col gap-6 overflow-y-auto pr-1 pb-4 [scrollbar-width:thin]">
        <Link
          href="/app"
          className="flex items-center justify-center gap-2 rounded-xl bg-primary px-3 py-2.5 text-sm font-medium text-primary-foreground transition-opacity hover:opacity-90"
        >
          <FilePlus2 className="size-4" aria-hidden /> {L.new}
        </Link>

        <nav aria-label={L.workspace}>
          <p className="px-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{L.workspace}</p>
          <ul className="mt-1.5 space-y-0.5">
            {NAV.map((n) => {
              const on = n.match(pathname);
              return (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-sm transition-colors",
                      on ? "bg-primary/10 font-medium text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <n.icon className="size-4" aria-hidden />
                    <span className="flex-1">{t(n.key)}</span>
                    {n.href === "/vault" && vaultCount > 0 && <span className="rounded-full bg-muted px-1.5 font-mono text-[11px] text-muted-foreground">{vaultCount}</span>}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {sections && sections.length > 0 && (
          <nav aria-label={L.report}>
            <p className="px-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">{L.report}</p>
            <ul className="mt-1.5 space-y-0.5 border-l border-border">
              {sections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    onClick={(e) => jumpTo(e, s.id)}
                    aria-current={active === s.id ? "true" : undefined}
                    className={cn(
                      "-ml-px flex items-center gap-2 border-l-2 py-1 pr-2 pl-3 text-sm transition-colors",
                      active === s.id ? "border-primary font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <span className="flex-1 truncate">{s.label}</span>
                    {s.alert && <span className="size-1.5 rounded-full bg-risk-high" aria-hidden />}
                    {s.count !== undefined && s.count > 0 && <span className="font-mono text-[11px] text-muted-foreground">{s.count}</span>}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        )}

        {recent.length > 0 && (
          <nav aria-label={L.recent}>
            <p className="flex items-center gap-1.5 px-2 text-[11px] font-medium tracking-wider text-muted-foreground uppercase">
              <History className="size-3" aria-hidden /> {L.recent}
            </p>
            <ul className="mt-1.5 space-y-0.5">
              {recent.slice(0, 6).map((r) => (
                <li key={r.id}>
                  <Link
                    href={`/report/${r.id}`}
                    aria-current={params?.id === r.id ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors",
                      params?.id === r.id ? "bg-muted font-medium text-foreground" : "text-muted-foreground hover:bg-muted hover:text-foreground",
                    )}
                  >
                    <span className="min-w-0 flex-1 truncate">{r.title}</span>
                    {r.verdict === "likely_scam" ? (
                      <ShieldAlert className="size-3.5 shrink-0 text-risk-high" aria-hidden />
                    ) : r.high > 0 ? (
                      <span className="shrink-0 font-mono text-[11px] text-risk-high">{r.high}</span>
                    ) : null}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        )}

        <p className="mt-auto flex items-start gap-1.5 px-2 text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-safe" aria-hidden /> {L.privacy}
        </p>
      </div>
    </aside>
  );
}

/** Page frame for the app: sidebar on large screens, content beside it. */
export function AppShell({ sections, children }: { sections?: NavItem[]; children: React.ReactNode }) {
  return (
    <div className="mx-auto grid w-full max-w-[1500px] flex-1 gap-6 px-4 sm:px-6 lg:grid-cols-[220px_minmax(0,1fr)]">
      <Suspense fallback={<div className="hidden lg:block" />}>
        <AppSidebar sections={sections} />
      </Suspense>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
