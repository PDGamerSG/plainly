"use client";

import Link from "next/link";
import { Logo } from "./logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { TextSize } from "./text-size";
import { setUiLang, useT, useUiLang, type MsgKey } from "@/lib/i18n";

const links: { href: string; key: MsgKey }[] = [
  { href: "/app", key: "nav.analyze" },
  { href: "/compare", key: "nav.compare" },
  { href: "/scams", key: "nav.scams" },
  { href: "/guides", key: "nav.guides" },
  { href: "/vault", key: "nav.vault" },
];

function LangSwitch() {
  const lang = useUiLang();
  return (
    <div className="inline-flex rounded-lg border border-border bg-background p-0.5 text-xs" role="radiogroup" aria-label="Language / भाषा">
      {(
        [
          ["en", "EN", "English"],
          ["hi", "हि", "हिन्दी"],
        ] as const
      ).map(([code, short, name]) => (
        <button
          key={code}
          type="button"
          role="radio"
          aria-checked={lang === code}
          aria-label={name}
          title={name}
          onClick={() => setUiLang(code)}
          className={cn(
            "grid h-7 min-w-7 place-items-center rounded-md px-1.5 font-medium",
            lang === code ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {short}
        </button>
      ))}
    </div>
  );
}

export function SiteHeader() {
  const t = useT();
  return (
    <header className="sticky top-0 z-40 print:hidden border-b border-border/70 bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <Logo />
        <nav className="hidden items-center gap-1 text-sm lg:flex" aria-label="Main">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              className="rounded-md px-3 py-1.5 whitespace-nowrap text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
            >
              {t(l.key)}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-1.5">
          <LangSwitch />
          <TextSize className="hidden sm:inline-flex" />
          <Link href="/app" className={cn(buttonVariants({ size: "sm" }), "whitespace-nowrap")}>
            {t("nav.open")}
          </Link>
        </div>
      </div>
    </header>
  );
}
