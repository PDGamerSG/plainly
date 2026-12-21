"use client";

import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { GUIDES } from "@/lib/guides";
import { useUiLang } from "@/lib/i18n";
import { PageHeading } from "@/components/app-shell/app-sidebar";

const COPY = {
  en: { kicker: "Step by step", title: "Guides", intro: "What to do, step by step, for the documents that cost people the most. General guidance, not legal advice.", us: "United States", in: "India", all: "Anywhere", jump: "Jump to" },
  hi: { kicker: "कदम-दर-कदम", title: "मार्गदर्शिकाएँ", intro: "उन दस्तावेज़ों के लिए क्या करें, कदम-दर-कदम, जिनसे लोगों का सबसे ज़्यादा नुकसान होता है। सामान्य जानकारी, कानूनी सलाह नहीं।", us: "अमेरिका", in: "भारत", all: "कहीं भी", jump: "सीधे जाएँ" },
};

export function GuidesView() {
  const lang = useUiLang();
  const c = COPY[lang];
  return (
    <div className="max-w-5xl">
      <PageHeading kicker={c.kicker} icon={BookOpen} title={c.title} subtitle={c.intro} />
      <nav className="flex flex-wrap gap-2 text-sm" aria-label={c.jump}>
        {GUIDES.map((g) => (
          <a key={g.id} href={`#${g.id}`} className="rounded-full border border-border bg-card px-3 py-1 hover:border-brand/50">
            {g.title[lang]}
          </a>
        ))}
      </nav>
      <div className="mt-10 space-y-8">
        {GUIDES.map((g) => (
          <article key={g.id} id={g.id} className="scroll-mt-20 rounded-2xl border border-border bg-card p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h2 className="flex items-center gap-2 font-display text-2xl tracking-tight">
                <BookOpen className="size-5 text-brand" aria-hidden /> {g.title[lang]}
              </h2>
              <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium tracking-wide text-muted-foreground uppercase">{c[g.region]}</span>
            </div>
            <p className="mt-2 text-muted-foreground text-pretty">{g.intro[lang]}</p>
            <ol className="mt-5 space-y-3">
              {g.steps.map((s, i) => (
                <li key={i} className="flex gap-3">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-primary font-mono text-xs text-primary-foreground">{i + 1}</span>
                  <div>
                    <p className="font-medium">{s.title[lang]}</p>
                    <p className="text-sm text-muted-foreground text-pretty">{s.detail[lang]}</p>
                  </div>
                </li>
              ))}
            </ol>
            <Link href={g.cta.href} className={cn(buttonVariants({ variant: "outline" }), "mt-5 h-auto min-h-8 max-w-full py-1.5 whitespace-normal")}>
              {g.cta.label[lang]} <ArrowRight aria-hidden />
            </Link>
          </article>
        ))}
      </div>
    </div>
  );
}
