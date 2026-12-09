"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ShieldAlert, ShieldCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { SCAMS, type ScamRegion } from "@/lib/scam-library";
import { useUiLang } from "@/lib/i18n";

const COPY = {
  en: {
    title: "Scams to know about",
    intro: "The scams people report most in the US and India right now, how they work, and what to do. Got one of these? Check it in Plainly; it runs on your device.",
    all: "All", us: "United States", in: "India",
    signs: "Warning signs",
    act: "What to do",
    check: "Check this example",
    own: "Check a message you received",
    sources: "Based on FTC Consumer Sentinel reports for 2024-2025 and Indian cyber crime reporting (NCRP/I4C). Examples are fictional.",
  },
  hi: {
    title: "इन धोखों को पहचानें",
    intro: "अमेरिका और भारत में इस समय सबसे ज़्यादा शिकायत वाले धोखे, ये कैसे होते हैं और क्या करें। ऐसा कोई मैसेज आया है? Plainly में जाँचें; यह आपके डिवाइस पर ही चलता है।",
    all: "सभी", us: "अमेरिका", in: "भारत",
    signs: "चेतावनी के संकेत",
    act: "क्या करें",
    check: "यह उदाहरण जाँचें",
    own: "अपना आया मैसेज जाँचें",
    sources: "FTC Consumer Sentinel (2024-2025) और भारत की साइबर अपराध रिपोर्टों (NCRP/I4C) पर आधारित। उदाहरण काल्पनिक हैं।",
  },
};

export function ScamsView() {
  const lang = useUiLang();
  const c = COPY[lang];
  const [region, setRegion] = useState<ScamRegion | "all">("all");
  const list = SCAMS.filter((s) => region === "all" || s.region === region || s.region === "all");

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="max-w-2xl">
          <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">{c.title}</h1>
          <p className="mt-3 text-muted-foreground text-pretty">{c.intro}</p>
        </div>
        <Link href="/app" className={buttonVariants({ size: "lg" })}>
          {c.own} <ArrowRight aria-hidden />
        </Link>
      </div>

      <div className="mt-8 inline-flex rounded-lg border border-border bg-card p-0.5 text-sm" role="radiogroup" aria-label="Region">
        {(["all", "us", "in"] as const).map((r) => (
          <button
            key={r}
            role="radio"
            aria-checked={region === r}
            onClick={() => setRegion(r)}
            className={cn("rounded-md px-3 py-1.5", region === r ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {c[r]}
          </button>
        ))}
      </div>

      <ul className="mt-6 grid gap-4 md:grid-cols-2">
        {list.map((s) => (
          <li key={s.id} className="flex flex-col rounded-xl border border-border bg-card p-5">
            <div className="flex items-start justify-between gap-3">
              <h2 className="flex items-center gap-2 font-serif text-xl">
                <ShieldAlert className="size-5 shrink-0 text-risk-high" aria-hidden /> {s.title[lang]}
              </h2>
              <span className="shrink-0 rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">
                {s.region === "all" ? `${c.us} · ${c.in}` : c[s.region]}
              </span>
            </div>
            <p className="mt-2 text-sm text-pretty">{s.how[lang]}</p>
            <p className="mt-3 text-xs font-medium tracking-wide text-muted-foreground uppercase">{c.signs}</p>
            <ul className="mt-1 space-y-1 text-sm">
              {s.signs[lang].map((x) => (
                <li key={x} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-risk-high" aria-hidden /> {x}
                </li>
              ))}
            </ul>
            <p className="mt-3 flex gap-2 rounded-lg bg-safe/[0.07] p-3 text-sm text-pretty">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-safe" aria-hidden />
              <span>
                <span className="font-medium">{c.act}: </span>
                {s.act[lang]}
              </span>
            </p>
            <Link href={`/app?scam=${s.id}`} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "mt-4 self-start")}>
              {c.check} <ArrowRight aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-8 text-xs text-muted-foreground">{c.sources}</p>
    </div>
  );
}
