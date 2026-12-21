"use client";

import { Suspense, useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useParams, usePathname } from "next/navigation";
import {
  Archive,
  ArrowUpRight,
  BookOpen,
  ChevronRight,
  FilePlus2,
  GitCompareArrows,
  History,
  LayoutDashboard,
  LockKeyhole,
  Menu,
  ScanSearch,
  Search,
  ShieldAlert,
  ShieldCheck,
  Target,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { loadVault } from "@/lib/client/vault";
import { readRecentRaw, type RecentReport } from "@/lib/client/report-store";
import { useT, useUiLang, type MsgKey } from "@/lib/i18n";
import { jumpTo, useActiveSection, type NavItem } from "@/components/analyzer/report-section";
import { Logo } from "@/components/site/logo";
import { LangSwitch, ThemeToggle } from "@/components/site/controls";
import { TextSize } from "@/components/site/text-size";
import { CommandMenu, openCommandMenu } from "./command-menu";

type NavDef = { href: string; key?: MsgKey; label?: { en: string; hi: string }; icon: typeof ScanSearch; match: (p: string) => boolean };

const NAV: NavDef[] = [
  { href: "/dashboard", label: { en: "Overview", hi: "सारांश" }, icon: LayoutDashboard, match: (p) => p.startsWith("/dashboard") },
  { href: "/app", key: "nav.analyze", icon: ScanSearch, match: (p) => p === "/app" || p.startsWith("/report") },
  { href: "/vault", key: "nav.vault", icon: Archive, match: (p) => p.startsWith("/vault") },
  { href: "/compare", key: "nav.compare", icon: GitCompareArrows, match: (p) => p.startsWith("/compare") },
  { href: "/scams", key: "nav.scams", icon: ShieldAlert, match: (p) => p.startsWith("/scams") },
  { href: "/practice", label: { en: "Practice", hi: "अभ्यास" }, icon: Target, match: (p) => p.startsWith("/practice") },
  { href: "/guides", key: "nav.guides", icon: BookOpen, match: (p) => p.startsWith("/guides") },
];

const S = {
  en: {
    new: "New document",
    workspace: "Workspace",
    report: "This report",
    recent: "Recent in this tab",
    me: "My documents",
    device: "Private to this device",
    safeTitle: "Private by design.",
    safe: "Names, numbers and IDs are masked on your device before anything is explained. Nothing is stored on a server.",
    how: "How it works",
    who: "Just you",
    noSign: "No sign-up needed",
    search: "Search or jump to…",
    menu: "Open navigation",
    close: "Close navigation",
    skip: "Skip to content",
    report1: "Report",
  },
  hi: {
    new: "नया दस्तावेज़",
    workspace: "कार्यक्षेत्र",
    report: "यह रिपोर्ट",
    recent: "इस टैब में हाल की",
    me: "मेरे दस्तावेज़",
    device: "सिर्फ़ इस डिवाइस पर",
    safeTitle: "निजता पहले।",
    safe: "नाम, नंबर और ID समझाने से पहले आपके डिवाइस पर ही छिपा दिए जाते हैं। सर्वर पर कुछ नहीं रखा जाता।",
    how: "यह कैसे काम करता है",
    who: "सिर्फ़ आप",
    noSign: "साइन-अप की ज़रूरत नहीं",
    search: "खोजें या कहीं भी जाएँ…",
    menu: "मेन्यू खोलें",
    close: "मेन्यू बंद करें",
    skip: "सामग्री पर जाएँ",
    report1: "रिपोर्ट",
  },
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

function navLabel(n: NavDef, t: (k: MsgKey) => string, lang: "en" | "hi") {
  return n.label ? n.label[lang] : t(n.key!);
}

/** The full-height sidebar: workspace, the current report's sections, recent reports and the privacy note. */
function Sidebar({ sections, open, onClose, closeRef }: { sections?: NavItem[]; open: boolean; onClose: () => void; closeRef: React.Ref<HTMLButtonElement> }) {
  const t = useT();
  const lang = useUiLang();
  const L = S[lang];
  const pathname = usePathname();
  const params = useParams<{ id?: string }>();
  const vaultCount = useSyncExternalStore(vaultSub, () => loadVault().length, () => 0);
  const recentRaw = useSyncExternalStore(noop, readRecentRaw, () => "[]");
  const recent: RecentReport[] = JSON.parse(recentRaw);
  const active = useActiveSection(sections?.map((s) => s.id) ?? []);

  return (
    <aside
      id="app-sidebar"
      aria-label={L.workspace}
      className={cn(
        "fixed inset-y-0 left-0 z-50 flex w-64 flex-col overflow-y-auto [&>*]:shrink-0 border-r border-border bg-sidebar px-3 pt-5 [scrollbar-width:thin] print:hidden lg:visible lg:translate-x-0",
        // Closed on a small screen it is also invisible, once it has slid out, so Tab cannot reach it.
        open
          ? "visible translate-x-0 [transition:translate_.2s_cubic-bezier(.23,1,.32,1)]"
          : "invisible -translate-x-full [transition:translate_.2s_cubic-bezier(.23,1,.32,1),visibility_0s_.2s]",
      )}
    >
      <div className="flex items-center justify-between px-1.5">
        <Logo />
        <button ref={closeRef} type="button" onClick={onClose} aria-label={L.close} className="grid size-8 place-items-center rounded-lg text-muted-foreground hover:bg-accent lg:hidden">
          <X className="size-4" aria-hidden />
        </button>
      </div>

      <Link
        href="/vault"
        onClick={onClose}
        className="mt-5 flex items-center gap-2.5 rounded-xl border border-border bg-card p-2.5 transition-colors hover:border-input hover:bg-accent"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-[10px] border border-border bg-card text-xs font-semibold text-secondary-foreground">
          {lang === "hi" ? "मे" : "MY"}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] leading-tight font-medium">{L.me}</span>
          <span className="block truncate text-xs leading-tight text-muted-foreground">
            {vaultCount > 0 ? `${vaultCount} ${lang === "hi" ? "सेव किए" : "saved"} · ` : ""}
            {L.device}
          </span>
        </span>
        <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
      </Link>

      <Link
        href="/app"
        onClick={onClose}
        className="mt-3 flex h-10 items-center justify-center gap-2 rounded-xl bg-primary text-sm font-medium text-primary-foreground transition-[background-color,transform] duration-150 hover:bg-brand/85 active:scale-[0.98]"
      >
        <FilePlus2 className="size-4" aria-hidden /> {L.new}
      </Link>

      <nav aria-label={L.workspace} className="mt-5">
        <p className="mb-1.5 px-2.5 text-xs text-muted-foreground">{L.workspace}</p>
        <ul className="grid gap-0.5">
          {NAV.map((n) => {
            const on = n.match(pathname);
            return (
              <li key={n.href}>
                <Link
                  href={n.href}
                  onClick={onClose}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 text-sm transition-[background-color,color,transform] duration-150 active:scale-[0.98]",
                    on ? "bg-brand/10 font-medium text-brand" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <n.icon className="size-[18px]" aria-hidden />
                  <span className="flex-1">{navLabel(n, t, lang)}</span>
                  {n.href === "/vault" && vaultCount > 0 && (
                    <span className="grid h-5 min-w-5 place-items-center rounded-full bg-current/12 px-1.5 text-xs font-medium tabular-nums">{vaultCount}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {sections && sections.length > 0 && (
        <nav aria-label={L.report} className="mx-2.5 mt-5 border-t border-border pt-4">
          <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            <span className="size-1.5 rounded-full bg-safe" aria-hidden /> {L.report}
          </p>
          <ul className="space-y-0.5 border-l border-border">
            {sections.map((s) => (
              <li key={s.id}>
                <a
                  href={`#${s.id}`}
                  onClick={(e) => {
                    jumpTo(e, s.id);
                    onClose();
                  }}
                  aria-current={active === s.id ? "true" : undefined}
                  className={cn(
                    "-ml-px flex items-center gap-2 border-l-2 py-1 pr-1 pl-3 text-[13px] transition-colors",
                    active === s.id ? "border-brand font-medium text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
                  )}
                >
                  <span className="flex-1 truncate">{s.label}</span>
                  {s.alert && <span className="size-1.5 rounded-full bg-risk-high" aria-hidden />}
                  {s.count !== undefined && s.count > 0 && <span className="text-xs text-muted-foreground tabular-nums">{s.count}</span>}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      )}

      {recent.length > 0 && (
        <nav aria-label={L.recent} className="mx-2.5 mt-5 border-t border-border pt-4">
          <p className="mb-1.5 flex items-center gap-1.5 text-xs text-muted-foreground">
            <History className="size-3" aria-hidden /> {L.recent}
          </p>
          <ul className="-mx-2.5 space-y-0.5">
            {recent.slice(0, 5).map((r) => (
              <li key={r.id}>
                <Link
                  href={`/report/${r.id}`}
                  onClick={onClose}
                  aria-current={params?.id === r.id ? "page" : undefined}
                  className={cn(
                    "flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors",
                    params?.id === r.id ? "bg-accent font-medium text-foreground" : "text-muted-foreground hover:bg-accent hover:text-foreground",
                  )}
                >
                  <span className="min-w-0 flex-1 truncate">{r.title}</span>
                  {r.verdict === "likely_scam" ? (
                    <ShieldAlert className="size-3.5 shrink-0 text-risk-high" aria-hidden />
                  ) : r.high > 0 ? (
                    <span className="shrink-0 text-xs text-risk-high tabular-nums">{r.high}</span>
                  ) : null}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      )}

      <div className="mt-auto pt-5">
        <div className="rounded-xl border border-border bg-card p-3.5">
          <ShieldCheck className="mb-2 size-[18px] text-brand" aria-hidden />
          <p className="text-[13px] font-medium">{L.safeTitle}</p>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{L.safe}</p>
        </div>
        <Link
          href="/privacy"
          onClick={onClose}
          className="mt-2 flex min-h-10 items-center gap-2.5 rounded-xl px-2.5 text-sm text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          <BookOpen className="size-4" aria-hidden /> <span className="flex-1">{L.how}</span>
          <ArrowUpRight className="size-3.5" aria-hidden />
        </Link>
        <div className="mt-2 flex items-center gap-2.5 border-t border-border px-1.5 py-3">
          <span className="grid size-8 place-items-center rounded-full border border-border bg-brand/10 text-xs font-semibold text-brand">
            {lang === "hi" ? "आप" : "ME"}
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] leading-tight font-medium">{L.who}</span>
            <span className="block text-xs leading-tight text-muted-foreground">{L.noSign}</span>
          </span>
          <LockKeyhole className="size-3.5 text-muted-foreground" aria-hidden />
        </div>
      </div>
    </aside>
  );
}

function crumb(pathname: string, t: (k: MsgKey) => string, lang: "en" | "hi") {
  if (pathname.startsWith("/report")) return S[lang].report1;
  const n = NAV.find((x) => x.match(pathname));
  return n ? navLabel(n, t, lang) : "";
}

function Topbar({ onMenu, open, menuRef, title }: { onMenu: () => void; open: boolean; menuRef: React.Ref<HTMLButtonElement>; title?: string }) {
  const t = useT();
  const lang = useUiLang();
  const L = S[lang];
  const pathname = usePathname();
  const here = crumb(pathname, t, lang);
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md print:hidden">
      <div className="flex h-14 items-center gap-3 px-4 sm:px-8">
        <button
          ref={menuRef}
          type="button"
          onClick={onMenu}
          aria-expanded={open}
          aria-label={L.menu}
          aria-controls="app-sidebar"
          className="-ml-1 grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground lg:hidden"
        >
          <Menu className="size-5" aria-hidden />
        </button>
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-2 text-[13px] text-muted-foreground">
          <Link href="/dashboard" className="hidden hover:text-foreground sm:inline">
            {L.workspace}
          </Link>
          <ChevronRight className="hidden size-3 opacity-60 sm:block" aria-hidden />
          <span className={cn("font-medium text-secondary-foreground", title && "hidden md:inline")}>{here}</span>
          {title && (
            <>
              <ChevronRight className="hidden size-3 opacity-60 md:block" aria-hidden />
              <span className="truncate font-medium text-secondary-foreground">{title}</span>
            </>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={openCommandMenu}
            className="hidden h-9 items-center gap-2 rounded-lg border border-border bg-card pr-1.5 pl-3 text-[13px] text-muted-foreground transition-colors hover:border-input hover:text-foreground md:flex"
          >
            <Search className="size-3.5" aria-hidden />
            <span className="w-36 text-left">{L.search}</span>
            <kbd className="rounded-md border border-border bg-background px-1.5 py-0.5 font-sans text-[11px]">⌘K</kbd>
          </button>
          <button
            type="button"
            onClick={openCommandMenu}
            aria-label={L.search}
            className="grid size-9 place-items-center rounded-lg text-muted-foreground hover:bg-accent hover:text-foreground md:hidden"
          >
            <Search className="size-[17px]" aria-hidden />
          </button>
          <LangSwitch />
          <TextSize className="hidden sm:inline-flex" />
          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}

function ShellInner({ sections, title, children }: { sections?: NavItem[]; title?: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const menuRef = useRef<HTMLButtonElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const L = S[useUiLang()];
  useEffect(() => {
    if (!open) return;
    const menu = menuRef.current;
    closeRef.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    // On a wide screen the sidebar is always there, so there is nothing to close.
    const wide = window.matchMedia("(min-width: 64rem)");
    const onWide = () => wide.matches && setOpen(false);
    wide.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
      menu?.focus({ preventScroll: true });
    };
  }, [open]);
  return (
    <div className="flex min-h-dvh flex-1 flex-col">
      <a
        href="#main"
        className="fixed top-[-80px] left-5 z-[100] rounded-xl bg-primary px-4 py-2.5 font-medium text-primary-foreground focus:top-3"
      >
        {L.skip}
      </a>
      {open && <button type="button" tabIndex={-1} aria-label={L.close} onClick={() => setOpen(false)} className="fixed inset-0 z-40 bg-black/50 backdrop-blur-[2px] lg:hidden" />}
      <Sidebar sections={sections} open={open} onClose={() => setOpen(false)} closeRef={closeRef} />
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64" inert={open}>
        <Topbar onMenu={() => setOpen(true)} open={open} menuRef={menuRef} title={title} />
        <main id="main" className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-6 pb-10 sm:px-8 sm:pt-8">
          {children}
        </main>
        <footer className="mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-4 text-xs text-muted-foreground sm:px-8 print:hidden">
          <span className="flex items-center gap-1.5">
            <LockKeyhole className="size-3" aria-hidden /> {L.safe.split(".")[0]}.
          </span>
          <span className="flex gap-4">
            <Link href="/privacy" className="hover:text-foreground">Privacy</Link>
            <Link href="/developers" className="hover:text-foreground">Developers</Link>
            <a href="https://github.com/PDGamerSG/plainly" className="hover:text-foreground">GitHub</a>
          </span>
        </footer>
      </div>
      <CommandMenu />
    </div>
  );
}

/** Page frame for the app: full-height sidebar, a top bar with search and preferences, and the page. */
export function AppShell({ sections, title, children }: { sections?: NavItem[]; title?: string; children: React.ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh flex-1 lg:pl-64">{children}</div>}>
      <ShellInner sections={sections} title={title}>
        {children}
      </ShellInner>
    </Suspense>
  );
}

/** The heading every app page opens with: a small kicker, a title, one line of context and the page's actions. */
export function PageHeading({
  kicker,
  icon: Icon,
  title,
  subtitle,
  actions,
}: {
  kicker?: string;
  icon?: typeof ScanSearch;
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-7 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        {kicker && (
          <p className="mb-2 flex items-center gap-1.5 text-xs text-muted-foreground">
            {Icon && <Icon className="size-3.5 text-brand" aria-hidden />}
            {kicker}
          </p>
        )}
        <h1 className="font-display text-[clamp(1.75rem,2.5vw,2.25rem)] leading-[1.15] text-balance">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-sm text-muted-foreground text-pretty">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2.5">{actions}</div>}
    </div>
  );
}
