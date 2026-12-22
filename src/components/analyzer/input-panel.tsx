"use client";

import { useRef, useState } from "react";
import { ArrowUpRight, Camera, FileUp, Lock, Sparkles, ClipboardPaste, Plus, X, ScanText, FileText, Files, ScanSearch } from "lucide-react";
import { PageHeading } from "@/components/app-shell/app-sidebar";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { RadioToggle, RadioToggleItem } from "@/components/ui/radio-toggle";
import { cn } from "@/lib/utils";
import { SAMPLES, SAMPLE_HI } from "@/lib/samples";
import { ACCEPT, OCR_LANGS, isImage, ocrLangFor, type OcrLang } from "@/lib/client/ingest";
import { LANGUAGES, MAX_CHARS } from "@/lib/analysis/request";
import type { ReadingLevel } from "@/lib/analysis";
import { readUiLang, useT, useUiLang, type MsgKey } from "@/lib/i18n";
import { RecentReports } from "./recent-reports";

const TRAY = {
  en: {
    ready: (n: number, sep: boolean) => `${n} ${sep ? (n === 1 ? "document" : "documents") : n === 1 ? "page" : "pages"} ready`,
    ocr: "Text in photo",
    add: "Add another page",
    how: "How to read these files",
    pages: "Pages of one letter",
    separate: "Separate documents",
    batch: (n: number) => `Analyze ${n} documents and save them`,
    one: "Read this page",
    all: (n: number) => `Read all ${n} pages`,
    remove: (n: number) => `Remove ${n}`,
  },
  hi: {
    ready: (n: number, sep: boolean) => `${n} ${sep ? "दस्तावेज़" : "पन्ने"} तैयार`,
    ocr: "फ़ोटो में भाषा",
    add: "एक और पन्ना जोड़ें",
    how: "इन फ़ाइलों को कैसे पढ़ें",
    pages: "एक ही चिट्ठी के पन्ने",
    separate: "अलग-अलग दस्तावेज़",
    batch: (n: number) => `${n} दस्तावेज़ समझें और सेव करें`,
    one: "यह पन्ना पढ़ें",
    all: (n: number) => `सभी ${n} पन्ने पढ़ें`,
    remove: (n: number) => `${n} हटाएँ`,
  },
};

export interface InputOptions {
  language: string;
  readingLevel: ReadingLevel;
  useAi: boolean;
}

interface Props {
  onSubmit: (input: { text?: string; files?: File[]; options: InputOptions; fileName?: string; ocrLang?: OcrLang; separate?: boolean }) => void;
}

const LEVELS: { id: ReadingLevel; label: MsgKey; hint: string }[] = [
  { id: "simple", label: "level.simple", hint: "Short sentences, no jargon" },
  { id: "standard", label: "level.standard", hint: "Clear and complete" },
  { id: "expert", label: "level.expert", hint: "Keeps the technical terms" },
];

export function InputPanel({ onSubmit }: Props) {
  const [text, setText] = useState("");
  const [dragging, setDragging] = useState(false);
  const t = useT();
  const tooShort = text.trim().length < 20;
  const uiLang = useUiLang();
  // This panel only renders in the browser, so the saved interface language is readable here.
  const [options, setOptions] = useState<InputOptions>(() => ({ language: readUiLang(), readingLevel: "standard", useAi: true }));
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);

  const [pages, setPages] = useState<File[]>([]);
  const [ocrLang, setOcrLang] = useState<OcrLang | null>(null);
  const lang = ocrLang ?? ocrLangFor(options.language);

  const [separate, setSeparate] = useState<boolean | null>(null);
  /** With several PDFs or text files the default is separate documents; photos default to pages of one letter. */
  const isSeparate = separate ?? pages.some((f) => !isImage(f));

  /**
   * A single PDF or text file goes straight in. Photos, and any group of
   * files, collect in a tray: read as pages of one letter, or as separate
   * documents that are each analyzed and saved to the vault.
   */
  const addFiles = (list?: FileList | File[] | null) => {
    const files = [...(list ?? [])];
    if (!files.length) return;
    if (files.length === 1 && !isImage(files[0]) && pages.length === 0) {
      onSubmit({ files, options, ocrLang: lang });
      return;
    }
    setPages((p) => [...p, ...files].slice(0, 10));
  };

  return (
    <div>
      <PageHeading kicker={uiLang === "hi" ? "दस्तावेज़ समझें" : "Analyze a document"} icon={ScanSearch} title={t("in.title")} subtitle={t("in.sub")} />

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "rounded-2xl border border-dashed border-input bg-card p-6 transition-colors sm:p-8",
          dragging && "border-brand bg-accent/40",
        )}
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="grid size-12 place-items-center rounded-xl border border-border bg-background">
            <FileUp className="size-5 text-brand" aria-hidden />
          </span>
          <div>
            <p className="font-medium">{t("in.drop")}</p>
            <p className="text-sm text-muted-foreground">{t("in.private")}</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => fileRef.current?.click()}>
              <FileUp aria-hidden /> {t("in.choose")}
            </Button>
            <Button variant="outline" onClick={() => camRef.current?.click()}>
              <Camera aria-hidden /> {t("in.photo")}
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            aria-label="Choose a document file"
            multiple
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={camRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            aria-label="Take a photo of a document"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          {pages.length > 0 && (
            <PageTray
              pages={pages}
              ocrLang={lang}
              onOcrLang={setOcrLang}
              onRemove={(i) => {
                releasePreview(pages[i]);
                setPages((p) => p.filter((_, k) => k !== i));
              }}
              onAdd={() => camRef.current?.click()}
              separate={isSeparate}
              onSeparate={setSeparate}
              onRead={() => {
                onSubmit({ files: pages, options, ocrLang: lang, separate: pages.length > 1 && isSeparate });
                pages.forEach(releasePreview);
                setPages([]);
                setSeparate(null);
              }}
            />
          )}
        </div>

        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> {t("in.or")} <span className="h-px flex-1 bg-border" />
        </div>

        <label htmlFor="doc-text" className="sr-only">
          Document text
        </label>
        <Textarea
          id="doc-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t("in.placeholder")}
          className="min-h-36 resize-y bg-background font-mono text-[13px] leading-relaxed"
          maxLength={MAX_CHARS}
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p id="doc-text-hint" className="text-xs text-muted-foreground">
            {text.length === 0 ? " " : tooShort ? t("in.short") : `${text.length.toLocaleString()} ${t("in.chars")}`}
          </p>
          <div className="flex gap-2">
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                try {
                  setText(await navigator.clipboard.readText());
                } catch {
                  /* clipboard permission denied: the user can paste manually */
                }
              }}
            >
              <ClipboardPaste aria-hidden /> {t("in.paste")}
            </Button>
            <Button disabled={tooShort} aria-describedby="doc-text-hint" onClick={() => onSubmit({ text, options })}>
              {t("in.explain")}
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-4 grid gap-4 rounded-2xl border border-border bg-card p-5 sm:grid-cols-[1fr_auto] sm:items-end">
        <fieldset className="min-w-0 space-y-2">
          <legend className="text-sm font-medium">{t("in.explainIt")}</legend>
          <RadioToggle
            value={options.readingLevel}
            onValueChange={(readingLevel) => setOptions((o) => ({ ...o, readingLevel }))}
            className="inline-flex max-w-full flex-wrap rounded-lg border border-border bg-background p-0.5"
            aria-label={t("in.explainIt")}
          >
            {LEVELS.map((l) => (
              <RadioToggleItem
                key={l.id}
                value={l.id}
                title={l.hint}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm transition-colors",
                  options.readingLevel === l.id ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {t(l.label)}
              </RadioToggleItem>
            ))}
          </RadioToggle>
        </fieldset>
        <div className="flex flex-wrap items-end gap-4">
          <label className="space-y-2 text-sm">
            <span className="block font-medium">{t("in.in")}</span>
            <select
              value={options.language}
              onChange={(e) => setOptions((o) => ({ ...o, language: e.target.value }))}
              className="h-9 rounded-lg border border-border bg-background px-2 text-sm"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </label>
          <label className="flex h-9 items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={options.useAi}
              onChange={(e) => setOptions((o) => ({ ...o, useAi: e.target.checked }))}
              className="size-4 accent-[var(--primary)]"
            />
            <Sparkles className="size-3.5 text-brand" aria-hidden /> {t("in.ai")}
          </label>
        </div>
      </div>

      <RecentReports />
      </div>

      <aside className="overflow-hidden rounded-2xl border border-border bg-card" aria-labelledby="samples-h">
        <div className="px-5 pt-5">
          <h2 id="samples-h" className="text-[15px] font-semibold tracking-tight">{t("in.samples")}</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">
            {uiLang === "hi" ? "काल्पनिक दस्तावेज़, ताकि आप बिना अपना कुछ डाले देख सकें।" : "Fictional documents, so you can see a full report without sharing anything."}
          </p>
        </div>
        <ul className="mt-3 border-t border-border">
          {SAMPLES.map((s) => (
            <li key={s.id} className="border-b border-border/70 last:border-b-0">
              <button
                type="button"
                onClick={() => onSubmit({ text: s.text, options, fileName: `${s.title} (sample)` })}
                className="group flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-accent"
              >
                <FileText className="size-4 shrink-0 text-muted-foreground group-hover:text-brand" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{uiLang === "hi" ? (SAMPLE_HI[s.id]?.title ?? s.title) : s.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{uiLang === "hi" ? (SAMPLE_HI[s.id]?.blurb ?? s.blurb) : s.blurb}</span>
                </span>
                <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      </aside>
      </div>

      <p className="mt-8 flex items-center gap-2 text-xs text-muted-foreground">
        <Lock className="size-3.5" aria-hidden /> Names, account numbers, cards, phone numbers and emails are masked before analysis.
      </p>
    </div>
  );
}

/** One preview URL per photo, released when the photo leaves the tray. */
const previews = new WeakMap<File, string>();
function previewUrl(f: File): string {
  let u = previews.get(f);
  if (!u) {
    u = URL.createObjectURL(f);
    previews.set(f, u);
  }
  return u;
}
function releasePreview(f: File) {
  const u = previews.get(f);
  if (u) URL.revokeObjectURL(u);
  previews.delete(f);
}

function PageTray({
  pages,
  ocrLang,
  onOcrLang,
  onRemove,
  onAdd,
  onRead,
  separate,
  onSeparate,
}: {
  pages: File[];
  ocrLang: OcrLang;
  onOcrLang: (l: OcrLang) => void;
  onRemove: (i: number) => void;
  onAdd: () => void;
  onRead: () => void;
  separate: boolean;
  onSeparate: (v: boolean) => void;
}) {
  const urls = pages.map((f) => (isImage(f) ? previewUrl(f) : null));
  const noun = separate ? "document" : "page";
  const L = TRAY[useUiLang()];

  return (
    <div className="mt-6 space-y-3 border-t border-border pt-5 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-medium">
          {L.ready(pages.length, separate)}
        </p>
        <label className="flex items-center gap-2 text-sm text-muted-foreground">
          {L.ocr}
          <select
            value={ocrLang}
            onChange={(e) => onOcrLang(e.target.value as OcrLang)}
            className="h-8 rounded-lg border border-border bg-background px-2 text-sm text-foreground"
          >
            {OCR_LANGS.map((l) => (
              <option key={l.code} value={l.code}>
                {l.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <ol className="flex gap-2 overflow-x-auto pb-1">
        {pages.map((f, i) => (
          <li key={`${f.name}-${i}`} className="relative shrink-0">
            {urls[i] ? (
              // eslint-disable-next-line @next/next/no-img-element -- local blob preview
              <img src={urls[i]!} alt={`${noun} ${i + 1}`} className="h-24 w-[4.5rem] rounded-md border border-border object-cover" />
            ) : (
              <span className="flex h-24 w-[4.5rem] flex-col items-center justify-center gap-1 rounded-md border border-border bg-background px-1 text-center">
                <FileText className="size-5 text-brand" aria-hidden />
                <span className="line-clamp-2 text-[10px] break-all text-muted-foreground">{f.name}</span>
              </span>
            )}
            <span className="absolute bottom-1 left-1 rounded bg-foreground/80 px-1 font-mono text-[10px] text-background">{i + 1}</span>
            <button
              type="button"
              onClick={() => onRemove(i)}
              aria-label={L.remove(i + 1)}
              className="absolute -top-1.5 -right-1.5 grid size-5 place-items-center rounded-full bg-foreground text-background"
            >
              <X className="size-3" />
            </button>
          </li>
        ))}
        {pages.length < 10 && (
          <li className="shrink-0">
            <button
              type="button"
              onClick={onAdd}
              className="grid h-24 w-[4.5rem] place-items-center rounded-md border border-dashed border-input text-muted-foreground hover:border-brand/60 hover:text-foreground"
              aria-label={L.add}
            >
              <Plus className="size-5" />
            </button>
          </li>
        )}
      </ol>
      {pages.length > 1 && (
        <RadioToggle
          value={separate ? "separate" : "pages"}
          onValueChange={(v) => onSeparate(v === "separate")}
          className="inline-flex max-w-full flex-wrap rounded-lg border border-border bg-background p-0.5 text-sm"
          aria-label={L.how}
        >
          {[
            { v: false, id: "pages", label: L.pages },
            { v: true, id: "separate", label: L.separate },
          ].map((o) => (
            <RadioToggleItem
              key={o.id}
              value={o.id}
              className={cn(
                "rounded-md px-3 py-1.5 transition-colors",
                separate === o.v ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
              )}
            >
              {o.label}
            </RadioToggleItem>
          ))}
        </RadioToggle>
      )}
      <div>
        <Button onClick={onRead} className="w-full sm:w-auto">
          {separate && pages.length > 1 ? <Files aria-hidden /> : <ScanText aria-hidden />}
          {separate && pages.length > 1
            ? L.batch(pages.length)
            : pages.length === 1
              ? L.one
              : L.all(pages.length)}
        </Button>
      </div>
    </div>
  );
}
