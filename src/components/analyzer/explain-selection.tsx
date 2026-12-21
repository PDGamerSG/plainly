"use client";

import { useEffect, useRef, useState } from "react";
import { Lightbulb, Loader2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { findTerms } from "@/lib/glossary";
import { MAX_PASSAGE, explainQuestion } from "@/lib/ask";
import { useUiLang } from "@/lib/i18n";
import { useStatus } from "./report-extras";

const ES = {
  en: {
    button: "Explain this",
    title: "What this part means",
    offline: "Words in this part, explained:",
    none: "Connect an AI model for sentence explanations. No glossary terms were found in this part.",
    fail: "Could not explain this part right now. Try again in a moment, or select a shorter part.",
  },
  hi: {
    button: "इसे समझाएँ",
    title: "इस हिस्से का मतलब",
    offline: "इस हिस्से के कठिन शब्द:",
    none: "वाक्य समझाने के लिए AI जोड़ें। इस हिस्से में शब्दावली का कोई शब्द नहीं मिला।",
    fail: "अभी यह हिस्सा समझाया नहीं जा सका। थोड़ी देर बाद फिर कोशिश करें, या छोटा हिस्सा चुनें।",
  },
};

/**
 * Select any text in the document to get a plain-language explanation of it.
 * Uses the document Q&A endpoint, which answers only from the document.
 */
export function ExplainSelection({ container, text, language }: { container: React.RefObject<HTMLElement | null>; text: string; language: string }) {
  const lang = useUiLang();
  const L = ES[lang];
  const status = useStatus();
  const [sel, setSel] = useState<{ quote: string; x: number; y: number } | null>(null);
  const [result, setResult] = useState<{ quote: string; body: string; busy: boolean } | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = container.current;
    if (!el) return;
    const onUp = () => {
      setTimeout(() => {
        const s = window.getSelection();
        const quote = s?.toString().replace(/\s+/g, " ").trim() ?? "";
        if (!s || s.rangeCount === 0 || quote.length < 8 || quote.length > MAX_PASSAGE || !el.contains(s.anchorNode)) {
          setSel(null);
          return;
        }
        const rect = s.getRangeAt(0).getBoundingClientRect();
        const host = el.getBoundingClientRect();
        // Kept inside the visible part of the box: a selection that starts on the first line has no room above it.
        const top = Math.max(rect.top - host.top - 8, 40);
        setSel({ quote, x: Math.min(Math.max(rect.left - host.left + rect.width / 2, 60), host.width - 60), y: top + el.scrollTop });
      }, 0);
    };
    el.addEventListener("mouseup", onUp);
    el.addEventListener("touchend", onUp);
    return () => {
      el.removeEventListener("mouseup", onUp);
      el.removeEventListener("touchend", onUp);
    };
  }, [container]);

  const explain = async (quote: string) => {
    setSel(null);
    setResult({ quote, body: "", busy: true });
    try {
      const res = await fetch("/api/ask", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, question: explainQuestion(quote, lang), language }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error();
      if (data.source === "ai") {
        setResult({ quote, body: data.answer, busy: false });
        return;
      }
      throw new Error("offline");
    } catch {
      const terms = findTerms(quote);
      // Say a model is missing only when it is. Otherwise the request itself failed.
      const why = status && !status.ai ? L.none : L.fail;
      setResult({
        quote,
        busy: false,
        body: terms.length ? `${L.offline}\n${terms.map((t) => `• ${t.term}: ${t.definition}`).join("\n")}` : why,
      });
    }
  };

  return (
    <>
      {sel && (
        <div className="pointer-events-none absolute z-10" style={{ left: sel.x, top: sel.y, transform: "translate(-50%, -100%)" }}>
          <Button size="sm" className="pointer-events-auto shadow-lg" onMouseDown={(e) => e.preventDefault()} onClick={() => explain(sel.quote)}>
            <Lightbulb aria-hidden /> {L.button}
          </Button>
        </div>
      )}
      {result && (
        <div ref={boxRef} className="sticky bottom-0 z-10 -mx-5 -mb-4 border-t border-border bg-card/95 px-4 py-3 text-sm shadow-[0_-8px_24px_-12px_#0003] backdrop-blur" role="status" aria-live="polite">
          <div className="flex items-start justify-between gap-2">
            <p className="flex items-center gap-1.5 font-medium">
              <Lightbulb className="size-4 text-brand" aria-hidden /> {L.title}
            </p>
            <button type="button" onClick={() => setResult(null)} aria-label="Close" className="rounded p-0.5 text-muted-foreground hover:bg-muted">
              <X className="size-4" />
            </button>
          </div>
          <p className="mt-1 line-clamp-2 font-mono text-xs text-muted-foreground">&ldquo;{result.quote}&rdquo;</p>
          {result.busy ? (
            <p className="mt-2 flex items-center gap-2 text-muted-foreground">
              <Loader2 className="size-4 animate-spin" aria-hidden />
            </p>
          ) : (
            <p className="mt-2 whitespace-pre-line text-pretty">{result.body}</p>
          )}
        </div>
      )}
    </>
  );
}
