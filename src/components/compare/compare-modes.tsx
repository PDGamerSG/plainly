"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import { CompareView } from "./compare-view";
import { MatchView } from "./match-view";
import { useUiLang } from "@/lib/i18n";
import { GitCompareArrows } from "lucide-react";
import { PageHeading } from "@/components/app-shell/app-sidebar";

const CM = {
  en: {
    versions: "Old vs new version", bill: "Bill vs insurance statement", what: "What to compare", title: "Does the bill match?", kicker: "Compare",
    vTitle: "What changed between versions?", vSub: "Paste or upload the old and the new version. Every change is listed, with the ones that cost you more or take rights away first.",
    bSub: "Put a medical bill next to your insurer's statement. Plainly matches each line and shows where the bill asks for more than you owe.",
  },
  hi: {
    versions: "पुराना बनाम नया", bill: "बिल बनाम बीमा विवरण", what: "किसकी तुलना करें", title: "क्या बिल सही है?", kicker: "तुलना",
    vTitle: "दोनों संस्करणों में क्या बदला?", vSub: "पुराना और नया संस्करण डालें। हर बदलाव दिखेगा, और जो ज़्यादा पैसे लेते हैं या अधिकार छीनते हैं वे सबसे पहले।",
    bSub: "मेडिकल बिल को बीमा कंपनी के विवरण के साथ रखें। Plainly हर लाइन मिलाकर दिखाता है कि बिल कहाँ ज़्यादा माँग रहा है।",
  },
};

export function CompareModes() {
  const [mode, setMode] = useState<"versions" | "bill">("versions");
  const L = CM[useUiLang()];
  return (
    <div className="flex flex-1 flex-col">
      <PageHeading
        kicker={L.kicker}
        icon={GitCompareArrows}
        title={mode === "versions" ? L.vTitle : L.title}
        subtitle={mode === "versions" ? L.vSub : L.bSub}
      />
      <div className="inline-flex self-start rounded-lg border border-border bg-card p-0.5 text-sm" role="tablist" aria-label={L.what}>
        {[
          { id: "versions" as const, label: L.versions },
          { id: "bill" as const, label: L.bill },
        ].map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={mode === t.id}
            onClick={() => setMode(t.id)}
            className={cn("rounded-md px-3 py-1.5", mode === t.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground")}
          >
            {t.label}
          </button>
        ))}
      </div>
      {mode === "versions" ? (
        <CompareView />
      ) : (
        <>
          <div className="mt-6">
            <MatchView />
          </div>
        </>
      )}
    </div>
  );
}
