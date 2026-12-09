"use client";

import { useEffect, useState } from "react";
import { asciiDigits } from "@/lib/llm/numbers";

const cache = new Map<string, string>();

/** Join items as numbered lines so one translate call covers them all. */
export function packItems(items: string[]): string {
  return items.map((t, i) => `${i + 1}. ${t.replace(/\s+/g, " ").trim()}`).join("\n");
}

/** Split a translated numbered list back into items; null if the numbering did not survive. */
export function unpackItems(text: string, count: number): string[] | null {
  const out: string[] = new Array(count).fill("");
  const re = /^\s*([0-9०-९]+)[.)।]\s*(.*)$/gm;
  let seen = 0;
  for (const m of text.matchAll(re)) {
    const n = Number(asciiDigits(m[1]));
    if (n >= 1 && n <= count && !out[n - 1]) {
      out[n - 1] = m[2].trim();
      seen++;
    }
  }
  return seen === count && out.every(Boolean) ? out : null;
}

/**
 * Translate short UI-adjacent texts (glossary definitions, help descriptions)
 * into Hindi with Sarvam when the interface is Hindi. Returns the originals
 * until a translation arrives, and keeps them if translation fails.
 */
export function useAutoTranslate(items: string[], enabled: boolean): string[] {
  const key = items.join("\u0001");
  const [result, setResult] = useState<{ key: string; items: string[] } | null>(null);

  useEffect(() => {
    if (!enabled || !items.length) return;
    const cached = items.map((t) => cache.get(t));
    if (cached.every((c) => c !== undefined)) {
      const t = setTimeout(() => setResult({ key, items: cached as string[] }), 0);
      return () => clearTimeout(t);
    }
    let live = true;
    fetch("/api/translate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ text: packItems(items), target: "hi-IN", source: "en-IN" }),
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { text: string }) => {
        const out = unpackItems(d.text, items.length);
        if (!out || !live) return;
        items.forEach((t, i) => cache.set(t, out[i]));
        setResult({ key, items: out });
      })
      .catch(() => {});
    return () => {
      live = false;
    };
    // items is represented by key
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  return enabled && result?.key === key ? result.items : items;
}
