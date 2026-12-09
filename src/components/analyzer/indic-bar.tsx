"use client";

import { useEffect, useRef, useState } from "react";
import { Languages, Loader2, Pause, Volume2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Analysis } from "@/lib/analysis";
import { useStatus } from "./report-extras";
import { useUiLang } from "@/lib/i18n";

const IB = {
  en: { read: "Read or hear this in", lang: "Language", translate: "Translate", listen: "Listen", stop: "Stop", credit: "Translated and voiced by Sarvam AI. Personal details stay masked.", tFail: "Translation failed.", aFail: "Could not play audio." },
  hi: { read: "इसे पढ़ें या सुनें", lang: "भाषा", translate: "अनुवाद", listen: "सुनें", stop: "रोकें", credit: "Sarvam AI द्वारा अनुवाद और आवाज़। निजी जानकारी छिपी रहती है।", tFail: "अनुवाद नहीं हो सका।", aFail: "आवाज़ नहीं चल सकी।" },
};

/** Kept in sync with INDIC_LANGUAGES in lib/sarvam.ts (that file is server-only). */
const LANGS = [
  ["hi-IN", "हिन्दी · Hindi"],
  ["bn-IN", "বাংলা · Bengali"],
  ["ta-IN", "தமிழ் · Tamil"],
  ["te-IN", "తెలుగు · Telugu"],
  ["kn-IN", "ಕನ್ನಡ · Kannada"],
  ["ml-IN", "മലയാളം · Malayalam"],
  ["mr-IN", "मराठी · Marathi"],
  ["gu-IN", "ગુજરાતી · Gujarati"],
  ["pa-IN", "ਪੰਜਾਬੀ · Punjabi"],
  ["od-IN", "ଓଡ଼ିଆ · Odia"],
] as const;
type Lang = (typeof LANGS)[number][0];
const LABEL = Object.fromEntries(LANGS) as Record<Lang, string>;

function sourceText(a: Analysis) {
  const steps = a.actions.map((x, i) => `${i + 1}. ${x.text}`).join("\n");
  return `${a.bottomLine}\n\n${a.summary}\n\n${steps}`;
}

/**
 * Read the result in an Indian language, and hear it, through Sarvam.
 * Only shows when the server has a Sarvam key.
 */
export function IndicBar({ analysis, initial }: { analysis: Analysis; initial?: string }) {
  const status = useStatus();
  const L = IB[useUiLang()];
  const [lang, setLang] = useState<Lang>(() => (LANGS.find(([c]) => c.startsWith(`${initial}-`))?.[0] ?? "hi-IN") as Lang);
  const [translated, setTranslated] = useState<{ lang: Lang; text: string } | null>(null);
  const [busy, setBusy] = useState<"translate" | "speak" | null>(null);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const stopRef = useRef(false);

  useEffect(
    () => () => {
      stopRef.current = true;
      audioRef.current?.pause();
    },
    [],
  );

  if (!status?.sarvam) return null;

  const getText = async (): Promise<string> => {
    if (translated?.lang === lang) return translated.text;
    const res = await fetch("/api/translate", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text: sourceText(analysis),
        target: lang,
        source: LANGS.find(([c]) => c.startsWith(`${analysis.language}-`))?.[0] ?? "en-IN",
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Translation failed.");
    setTranslated({ lang, text: data.text });
    return data.text as string;
  };

  const doTranslate = async () => {
    setBusy("translate");
    try {
      await getText();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : L.tFail);
    } finally {
      setBusy(null);
    }
  };

  const listen = async () => {
    if (playing) {
      stopRef.current = true;
      audioRef.current?.pause();
      setPlaying(false);
      return;
    }
    setBusy("speak");
    try {
      const text = await getText();
      const res = await fetch("/api/speak", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text, language: lang }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Could not create audio.");
      stopRef.current = false;
      setPlaying(true);
      for (const clip of data.audios as string[]) {
        if (stopRef.current) break;
        const audio = new Audio(`data:audio/wav;base64,${clip}`);
        audioRef.current = audio;
        await new Promise<void>((resolve) => {
          audio.onended = () => resolve();
          audio.onerror = () => resolve();
          audio.onpause = () => resolve();
          void audio.play().catch(() => resolve());
        });
      }
    } catch (e) {
      toast.error(e instanceof Error ? e.message : L.aFail);
    } finally {
      setBusy(null);
      setPlaying(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border border-border bg-card p-3.5 print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <Languages className="size-4 text-primary" aria-hidden />
        <span className="text-sm font-medium">{L.read}</span>
        <Select value={lang} onValueChange={(v) => v && setLang(v as Lang)}>
          <SelectTrigger size="sm" className="w-48" aria-label={L.lang}>
            <SelectValue>{(v: Lang) => LABEL[v]}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {LANGS.map(([code, label]) => (
              <SelectItem key={code} value={code}>
                {label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="ml-auto flex gap-1.5">
          <Button size="sm" variant="outline" onClick={doTranslate} disabled={busy !== null}>
            {busy === "translate" ? <Loader2 className="animate-spin" aria-hidden /> : <Languages aria-hidden />} {L.translate}
          </Button>
          <Button size="sm" onClick={listen} disabled={busy !== null && !playing}>
            {busy === "speak" ? (
              <Loader2 className="animate-spin" aria-hidden />
            ) : playing ? (
              <Pause aria-hidden />
            ) : (
              <Volume2 aria-hidden />
            )}{" "}
            {playing ? L.stop : L.listen}
          </Button>
        </div>
      </div>
      {translated?.lang === lang && (
        <p lang={lang.slice(0, 2)} className="whitespace-pre-line text-[15px] leading-relaxed text-pretty">
          {translated.text}
        </p>
      )}
      <p className="text-xs text-muted-foreground">{L.credit}</p>
    </div>
  );
}
