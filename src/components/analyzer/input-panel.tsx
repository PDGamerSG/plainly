"use client";

import { useRef, useState } from "react";
import { Camera, FileUp, Lock, Sparkles, ClipboardPaste } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { SAMPLES } from "@/lib/samples";
import { ACCEPT } from "@/lib/client/ingest";
import { LANGUAGES, MAX_CHARS } from "@/lib/analysis/request";
import type { ReadingLevel } from "@/lib/analysis";

export interface InputOptions {
  language: string;
  readingLevel: ReadingLevel;
  useAi: boolean;
}

interface Props {
  onSubmit: (input: { text?: string; file?: File; options: InputOptions; fileName?: string }) => void;
}

const LEVELS: { id: ReadingLevel; label: string; hint: string }[] = [
  { id: "simple", label: "Simple", hint: "Short sentences, no jargon" },
  { id: "standard", label: "Standard", hint: "Clear and complete" },
  { id: "expert", label: "Detailed", hint: "Keeps the technical terms" },
];

export function InputPanel({ onSubmit }: Props) {
  const [text, setText] = useState("");
  const [dragging, setDragging] = useState(false);
  const [options, setOptions] = useState<InputOptions>({ language: "en", readingLevel: "standard", useAi: true });
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);

  const submitFile = (file?: File | null) => {
    if (file) onSubmit({ file, options });
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="space-y-2 text-center">
        <h1 className="font-serif text-4xl tracking-tight sm:text-5xl">What did they send you?</h1>
        <p className="text-muted-foreground">
          A bill, contract, letter, or a message that feels off. We&apos;ll explain it and tell you what to do.
        </p>
      </div>

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragging(false);
          submitFile(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "mt-8 rounded-2xl border-2 border-dashed border-input bg-card p-6 transition-colors sm:p-8",
          dragging && "border-primary bg-accent/40",
        )}
      >
        <div className="flex flex-col items-center gap-4 text-center">
          <span className="grid size-12 place-items-center rounded-full bg-secondary">
            <FileUp className="size-5 text-primary" aria-hidden />
          </span>
          <div>
            <p className="font-medium">Drop a PDF, photo or screenshot here</p>
            <p className="text-sm text-muted-foreground">Text is read on your device. Nothing is uploaded until personal details are masked.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <Button onClick={() => fileRef.current?.click()}>
              <FileUp aria-hidden /> Choose file
            </Button>
            <Button variant="outline" onClick={() => camRef.current?.click()}>
              <Camera aria-hidden /> Take a photo
            </Button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept={ACCEPT}
            className="sr-only"
            aria-label="Choose a document file"
            onChange={(e) => submitFile(e.target.files?.[0])}
          />
          <input
            ref={camRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            aria-label="Take a photo of a document"
            onChange={(e) => submitFile(e.target.files?.[0])}
          />
        </div>

        <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
          <span className="h-px flex-1 bg-border" /> or paste the text <span className="h-px flex-1 bg-border" />
        </div>

        <label htmlFor="doc-text" className="sr-only">
          Document text
        </label>
        <Textarea
          id="doc-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Paste an email, text message, contract clause or bill…"
          className="min-h-36 resize-y bg-background font-mono text-[13px] leading-relaxed"
          maxLength={MAX_CHARS}
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground">
            {text.length > 0 ? `${text.length.toLocaleString()} characters` : " "}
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
              <ClipboardPaste aria-hidden /> Paste
            </Button>
            <Button disabled={text.trim().length < 20} onClick={() => onSubmit({ text, options })}>
              Explain this
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-4 rounded-xl border border-border bg-card/60 p-4 sm:grid-cols-[1fr_auto] sm:items-end">
        <fieldset className="space-y-2">
          <legend className="text-sm font-medium">Explain it…</legend>
          <div className="inline-flex rounded-lg border border-border bg-background p-0.5" role="radiogroup">
            {LEVELS.map((l) => (
              <button
                key={l.id}
                type="button"
                role="radio"
                aria-checked={options.readingLevel === l.id}
                title={l.hint}
                onClick={() => setOptions((o) => ({ ...o, readingLevel: l.id }))}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm transition-colors",
                  options.readingLevel === l.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {l.label}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap items-end gap-4">
          <label className="space-y-2 text-sm">
            <span className="block font-medium">In</span>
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
            <Sparkles className="size-3.5 text-primary" aria-hidden /> Use AI when available
          </label>
        </div>
      </div>

      <div className="mt-10">
        <p className="text-sm font-medium">No document handy? Try one of these:</p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {SAMPLES.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onSubmit({ text: s.text, options, fileName: `${s.title} (sample)` })}
              className="group rounded-lg border border-border bg-card p-3 text-left transition-colors hover:border-primary/50 hover:bg-accent/30"
            >
              <p className="font-medium">{s.title}</p>
              <p className="text-sm text-muted-foreground">{s.blurb}</p>
            </button>
          ))}
        </div>
      </div>

      <p className="mt-10 flex items-center justify-center gap-2 text-xs text-muted-foreground">
        <Lock className="size-3.5" aria-hidden /> Names, account numbers, cards, phone numbers and emails are masked before analysis.
      </p>
    </div>
  );
}
