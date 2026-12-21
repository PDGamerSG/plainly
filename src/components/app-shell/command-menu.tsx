"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  BookOpen,
  FileText,
  GitCompareArrows,
  Home,
  Languages,
  LayoutDashboard,
  Moon,
  ScanSearch,
  ShieldAlert,
  Sun,
  Target,
  Type,
} from "lucide-react";
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command";
import { SAMPLES, SAMPLE_HI } from "@/lib/samples";
import { loadVault, type VaultEntry } from "@/lib/client/vault";
import { readRecentRaw, type RecentReport } from "@/lib/client/report-store";
import { setUiLang, useUiLang } from "@/lib/i18n";
import { setThemeMode, useThemeMode } from "@/lib/theme";
import { TEXT_SIZE_KEY } from "@/lib/boot-scripts";

const EVENT = "plainly:command";

/** Opens the palette from anywhere: the top bar's search box, or a button on a page. */
export function openCommandMenu() {
  window.dispatchEvent(new Event(EVENT));
}

const PAGES = [
  { href: "/dashboard", en: "Overview", hi: "सारांश", icon: LayoutDashboard, keys: "dashboard home deadlines" },
  { href: "/app", en: "Analyze a document", hi: "दस्तावेज़ समझें", icon: ScanSearch, keys: "upload paste new explain" },
  { href: "/vault", en: "Vault", hi: "मेरे दस्तावेज़", icon: Archive, keys: "saved documents" },
  { href: "/compare", en: "Compare two versions", hi: "दो संस्करणों की तुलना", icon: GitCompareArrows, keys: "diff contract bill insurance" },
  { href: "/scams", en: "Scam library", hi: "धोखों की सूची", icon: ShieldAlert, keys: "fraud phishing kyc" },
  { href: "/practice", en: "Practice", hi: "अभ्यास", icon: Target, keys: "rehearse call scam quiz drill train" },
  { href: "/guides", en: "Guides", hi: "गाइड", icon: BookOpen, keys: "help how rights" },
  { href: "/", en: "Home page", hi: "होम पेज", icon: Home, keys: "landing" },
];

function setTextSize(id: string) {
  localStorage.setItem(TEXT_SIZE_KEY, id);
  document.documentElement.style.fontSize = id === "100" ? "" : `${id}%`;
  window.dispatchEvent(new Event("plainly:textsize"));
}

export function CommandMenu() {
  const router = useRouter();
  const lang = useUiLang();
  const mode = useThemeMode();
  const [open, setOpen] = useState(false);
  const [vault, setVault] = useState<VaultEntry[]>([]);
  const [recent, setRecent] = useState<RecentReport[]>([]);

  useEffect(() => {
    const show = () => {
      // Read the stores on open, so the list matches what was saved since the page loaded.
      setVault(loadVault());
      setRecent(JSON.parse(readRecentRaw()) as RecentReport[]);
      setOpen(true);
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        show();
      }
    };
    window.addEventListener(EVENT, show);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener(EVENT, show);
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };
  const run = (fn: () => void) => {
    setOpen(false);
    fn();
  };
  const hi = lang === "hi";

  return (
    <CommandDialog
      open={open}
      onOpenChange={setOpen}
      title={hi ? "खोजें" : "Search Plainly"}
      description={hi ? "पेज, दस्तावेज़ और सेटिंग खोजें" : "Find a page, a document or a setting"}
      className="sm:max-w-xl"
    >
      <Command filter={(value, search) => (search.trim().split(/\s+/).every((w) => value.toLowerCase().includes(w.toLowerCase())) ? 1 : 0)}>
        <CommandInput placeholder={hi ? "पेज, सेव किए दस्तावेज़, नमूने खोजें…" : "Search pages, saved documents, samples…"} />
        <CommandList>
          <CommandEmpty>{hi ? "कुछ नहीं मिला।" : "Nothing matches."}</CommandEmpty>
          <CommandGroup heading={hi ? "पेज" : "Go to"}>
            {PAGES.map((p) => (
              <CommandItem key={p.href} value={`${p.en} ${p.hi} ${p.keys}`} onSelect={() => go(p.href)}>
                <p.icon aria-hidden /> {hi ? p.hi : p.en}
              </CommandItem>
            ))}
          </CommandGroup>
          {recent.length > 0 && (
            <CommandGroup heading={hi ? "इस टैब में हाल की रिपोर्ट" : "Recent reports"}>
              {recent.slice(0, 6).map((r) => (
                <CommandItem key={r.id} value={`recent ${r.title} ${r.id}`} onSelect={() => go(`/report/${r.id}`)}>
                  <FileText aria-hidden /> <span className="truncate">{r.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          {vault.length > 0 && (
            <CommandGroup heading={hi ? "सेव किए दस्तावेज़" : "Saved documents"}>
              {vault.slice(0, 12).map((v) => (
                <CommandItem key={v.id} value={`saved ${v.analysis.title} ${v.fileName ?? ""} ${v.id}`} onSelect={() => go(`/report/${v.id}`)}>
                  <Archive aria-hidden /> <span className="truncate">{v.analysis.title}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
          <CommandGroup heading={hi ? "नमूना दस्तावेज़ आज़माएँ" : "Try a sample"}>
            {SAMPLES.map((s) => (
              <CommandItem key={s.id} value={`sample ${s.title} ${SAMPLE_HI[s.id]?.title ?? ""}`} onSelect={() => go(`/app?sample=${s.id}`)}>
                <FileText aria-hidden /> {hi ? (SAMPLE_HI[s.id]?.title ?? s.title) : s.title}
              </CommandItem>
            ))}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading={hi ? "सेटिंग" : "Preferences"}>
            <CommandItem value="theme dark light mode" onSelect={() => run(() => setThemeMode(mode === "dark" ? "light" : "dark"))}>
              {mode === "dark" ? <Sun aria-hidden /> : <Moon aria-hidden />}
              {mode === "dark" ? (hi ? "लाइट मोड" : "Switch to light mode") : hi ? "डार्क मोड" : "Switch to dark mode"}
            </CommandItem>
            <CommandItem value="language hindi english भाषा" onSelect={() => run(() => setUiLang(hi ? "en" : "hi"))}>
              <Languages aria-hidden /> {hi ? "Switch to English" : "हिन्दी में देखें"}
            </CommandItem>
            {(
              [
                ["100", hi ? "सामान्य अक्षर" : "Normal text"],
                ["112.5", hi ? "बड़े अक्षर" : "Larger text"],
                ["125", hi ? "सबसे बड़े अक्षर" : "Largest text"],
              ] as const
            ).map(([id, label]) => (
              <CommandItem key={id} value={`text size ${label}`} onSelect={() => run(() => setTextSize(id))}>
                <Type aria-hidden /> {label}
                <CommandShortcut>{id}%</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
