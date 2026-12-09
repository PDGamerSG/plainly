"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { CompareView } from "./compare-view";
import { MatchView } from "./match-view";
import { useUiLang } from "@/lib/i18n";

const CM = {
  en: { versions: "Old vs new version", bill: "Bill vs insurance statement", what: "What to compare", title: "Does the bill match?" },
  hi: { versions: "पुराना बनाम नया", bill: "बिल बनाम बीमा विवरण", what: "किसकी तुलना करें", title: "क्या बिल सही है?" },
};

export function CompareModes() {
  const [mode, setMode] = useState<"versions" | "bill">("versions");
  const L = CM[useUiLang()];
  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto mt-8 inline-flex rounded-lg border border-border bg-card p-0.5 text-sm" role="tablist" aria-label={L.what}>
        {[
          { id: "versions" as const, label: L.versions },
          { id: "bill" as const, label: L.bill },
        ].map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={mode === t.id}
            onClick={() => setMode(t.id)}
            className={cn("rounded-md px-3 py-1.5", mode === t.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
          >
            {t.label}
          </button>
        ))}
      </div>
      {mode === "versions" ? (
        <CompareView />
      ) : (
        <>
          <h1 className="mt-8 text-center font-serif text-4xl tracking-tight sm:text-5xl">{L.title}</h1>
          <div className="mt-3">
            <MatchView />
          </div>
        </>
      )}
    </div>
  );
}
