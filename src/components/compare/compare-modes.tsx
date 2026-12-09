"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { CompareView } from "./compare-view";
import { MatchView } from "./match-view";

export function CompareModes() {
  const [mode, setMode] = useState<"versions" | "bill">("versions");
  return (
    <div className="flex flex-1 flex-col">
      <div className="mx-auto mt-8 inline-flex rounded-lg border border-border bg-card p-0.5 text-sm" role="tablist" aria-label="What to compare">
        {[
          { id: "versions" as const, label: "Old vs new version" },
          { id: "bill" as const, label: "Bill vs insurance statement" },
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
          <h1 className="mt-8 text-center font-serif text-4xl tracking-tight sm:text-5xl">Does the bill match?</h1>
          <div className="mt-3">
            <MatchView />
          </div>
        </>
      )}
    </div>
  );
}
