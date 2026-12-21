"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { InputPanel, type InputOptions } from "./input-panel";
import { ProcessingView, type Step } from "./processing-view";
import { Report } from "./report";
import { DocumentView } from "./document-view";
import type { Analysis, Evidence, Redaction } from "@/lib/analysis";
import { getSample, sampleText } from "@/lib/samples";
import { getScam } from "@/lib/scam-library";
import { ingestFile, ingestFiles, type IngestProgress, type OcrLang } from "@/lib/client/ingest";
import { VaultSaveError, saveToVault } from "@/lib/client/vault";
import { readUiLang } from "@/lib/i18n";
import { todayIso } from "@/lib/analysis";
import { MAX_CHARS } from "@/lib/analysis/request";
import { saveReport } from "@/lib/client/report-store";
import { takeShared } from "@/lib/client/shared";
import { analyzeOnDevice, explainWithAi, finishReport } from "@/lib/client/analyze";

/** Toasts fire outside render, so they read the saved interface language directly. */
const hi = () => readUiLang() === "hi";

export interface AnalysisSession {
  analysis: Analysis;
  /** Redacted text that the analysis refers to. */
  text: string;
  redactions: Redaction[];
  fileName?: string;
  options: InputOptions;
  /** The rules report is showing and the AI version has not arrived yet. */
  pendingAi?: boolean;
  /** The AI version was asked for and could not be had. */
  aiFailed?: boolean;
}

type State =
  | { kind: "idle" }
  | { kind: "processing"; steps: Step[]; ingest?: IngestProgress }
  | { kind: "result"; session: AnalysisSession };

const initialSteps = (withFile: boolean): Step[] => [
  ...(withFile ? [{ id: "read", label: "Reading your document", status: "active" as const }] : []),
  { id: "mask", label: "Masking personal details on this device", status: withFile ? "pending" : "active" },
  { id: "analyze", label: "Finding dates, money, risks and scam signs", status: "pending" },
];

/** Messages a host page can send to an embedded Plainly frame. */
interface EmbedMessage {
  type: "plainly:analyze";
  text: string;
  language?: string;
  readingLevel?: InputOptions["readingLevel"];
}

export function Workspace({ embedded = false }: { embedded?: boolean } = {}) {
  const [state, setState] = useState<State>({ kind: "idle" });
  const [active, setActive] = useState<Evidence | null>(null);
  const params = useSearchParams();
  const router = useRouter();
  const ran = useRef<string | null>(null);
  const [startedSample, setStartedSample] = useState<string | null>(null);

  const setStep = (id: string, status: Step["status"]) =>
    setState((s) =>
      s.kind === "processing" ? { ...s, steps: s.steps.map((st) => (st.id === id ? { ...st, status } : st)) } : s,
    );

  /** Several separate documents: analyze each, save all to the vault, then open the vault. */
  const runBatch = useCallback(
    async (files: File[], options: InputOptions, ocrLang?: OcrLang) => {
      const steps: Step[] = files.map((f, i) => ({ id: `doc-${i}`, label: f.name, status: i === 0 ? "active" : "pending" }));
      setState({ kind: "processing", steps });
      let saved = 0;
      const failed: string[] = [];
      let full: string | null = null;
      for (let i = 0; i < files.length; i++) {
        setStep(`doc-${i}`, "active");
        try {
          const read = await ingestFile(files[i], (p) => setState((s) => (s.kind === "processing" ? { ...s, ingest: { ...p, message: `${files[i].name}: ${p.message}` } } : s)), { ocrLang });
          const local = analyzeOnDevice(read.text, options);
          const r = options.useAi ? await explainWithAi(local) : local;
          saveToVault({ analysis: r.analysis, text: r.text, fileName: files[i].name });
          saved++;
          setStep(`doc-${i}`, "done");
        } catch (e) {
          if (e instanceof VaultSaveError) {
            // No room for this one means no room for the rest.
            full = e.message;
            break;
          }
          failed.push(files[i].name);
          setStep(`doc-${i}`, "done");
        }
      }
      if (saved) toast.success(hi() ? `${saved} दस्तावेज़ सेव हो गए।` : `Saved ${saved} ${saved === 1 ? "document" : "documents"} to your vault.`);
      if (full) toast.error(full, { duration: 10_000 });
      if (failed.length) toast.error(`${hi() ? "पढ़ा नहीं जा सका" : "Could not read"}: ${failed.join(", ")}`);
      if (saved) router.push("/vault");
      else setState({ kind: "idle" });
    },
    [router],
  );

  const run = useCallback(async (input: { text?: string; files?: File[]; options: InputOptions; fileName?: string; ocrLang?: OcrLang; separate?: boolean; fromLink?: boolean }) => {
    if (input.separate && input.files && input.files.length > 1) return runBatch(input.files, input.options, input.ocrLang);
    setActive(null);
    const hasFiles = Boolean(input.files?.length);
    setState({ kind: "processing", steps: initialSteps(hasFiles) });
    try {
      let raw = input.text ?? "";
      let fileName = input.fileName;
      if (input.files?.length) {
        const res = await ingestFiles(
          input.files,
          (p) => setState((s) => (s.kind === "processing" ? { ...s, ingest: p } : s)),
          { ocrLang: input.ocrLang },
        );
        raw = res.text;
        fileName = res.fileName;
        setStep("read", "done");
        setStep("mask", "active");
      }
      if ((raw.match(/\p{L}/gu)?.length ?? 0) < 12)
        throw new Error(hi() ? "इसमें पढ़ने लायक टेक्स्ट नहीं मिला। साफ़ फ़ोटो लें या टेक्स्ट पेस्ट करें।" : "We found almost no text to read. Try a sharper photo, or paste the text.");
      if (raw.trim().length > MAX_CHARS) throw new Error(hi() ? "यह दस्तावेज़ बहुत लंबा है। कृपया एक हिस्सा चुनें।" : "That document is too long. Try one section of it.");
      const session = analyzeOnDevice(raw, input.options, fileName);
      if (embedded) {
        setState({ kind: "result", session });
        if (session.pendingAi) {
          const next = await explainWithAi(session);
          setState((s) => (s.kind === "result" && s.session === session ? { kind: "result", session: next } : s));
        }
        return;
      }
      // Each analysis gets its own page with every section on it. It opens now; the AI wording follows.
      const id = saveReport(session);
      void finishReport(id);
      if (input.fromLink) router.replace(`/report/${id}`);
      else router.push(`/report/${id}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : hi() ? "यह दस्तावेज़ पढ़ने में कुछ गड़बड़ हुई।" : "Something went wrong reading that document.");
      setState({ kind: "idle" });
    }
  }, [runBatch, embedded, router]);

  // Embedded on a partner site: tell the host we are ready, then analyze what it sends.
  useEffect(() => {
    if (!embedded || window.parent === window) return;
    const onMessage = (e: MessageEvent) => {
      if (e.source !== window.parent) return;
      const m = e.data as Partial<EmbedMessage> | null;
      if (m?.type !== "plainly:analyze" || typeof m.text !== "string" || m.text.trim().length < 20) return;
      void run({
        text: m.text.slice(0, 60_000),
        fileName: "Shared from the page",
        options: {
          language: typeof m.language === "string" ? m.language : "en",
          readingLevel: m.readingLevel === "simple" || m.readingLevel === "expert" ? m.readingLevel : "standard",
          useAi: true,
        },
      });
    };
    window.addEventListener("message", onMessage);
    window.parent.postMessage({ type: "plainly:ready" }, "*");
    return () => window.removeEventListener("message", onMessage);
  }, [embedded, run]);

  // ?sample=medical-bill (or ?scam=toll from the scam library) opens it straight away.
  useEffect(() => {
    const scam = getScam(params.get("scam"));
    const id = params.get("sample") ?? (scam ? `scam:${scam.id}` : null);
    if (!id || ran.current === id) return;
    const doc = getSample(id);
    const sample = scam ? { text: scam.example, title: scam.title.en } : doc && { text: sampleText(doc, todayIso()), title: doc.title };
    if (!sample) return;
    const t = setTimeout(() => {
      ran.current = id;
      setStartedSample(id);
      void run({
        text: sample.text,
        fileName: `${sample.title} (sample)`,
        options: { language: readUiLang(), readingLevel: "standard", useAi: true },
        fromLink: true,
      });
    }, 0);
    return () => clearTimeout(t);
  }, [params, run]);

  // Shared from another app through the phone's share sheet.
  const shared = params.get("shared");
  useEffect(() => {
    if (!shared || embedded || ran.current === "shared") return;
    ran.current = "shared";
    const failed = () => {
      toast.error(hi() ? "शेयर किया गया दस्तावेज़ नहीं खुला। उसे यहाँ जोड़ें या पेस्ट करें।" : "That share didn't open. Add the file here or paste the text.");
      router.replace("/app");
    };
    if (shared !== "1") return failed();
    void takeShared().then((got) => {
      const options: InputOptions = { language: readUiLang(), readingLevel: "standard", useAi: true };
      if (got?.files.length) void run({ files: got.files, options, fromLink: true });
      else if (got?.text) void run({ text: got.text, options, fromLink: true });
      else failed();
    }, failed);
  }, [shared, embedded, run, router]);

  const reset = () => {
    setState({ kind: "idle" });
    setActive(null);
    if (params.get("sample") || params.get("scam")) router.replace("/app");
    ran.current = null;
    setStartedSample(null);
  };

  const scamParam = getScam(params.get("scam"));
  const sampleId = params.get("sample") ?? (scamParam ? `scam:${scamParam.id}` : null);
  const samplePending = state.kind === "idle" && sampleId && (scamParam || getSample(sampleId)) && startedSample !== sampleId;
  if (samplePending) return <ProcessingView steps={initialSteps(false)} />;
  if (state.kind === "idle") return <InputPanel onSubmit={run} />;
  if (state.kind === "processing") return <ProcessingView steps={state.steps} ingest={state.ingest} />;

  return (
    <div className="grid gap-6 xl:grid-cols-[minmax(0,1.2fr)_minmax(0,0.85fr)]">
      <Report session={state.session} onReset={reset} onFocusEvidence={setActive} activeEvidence={active} />
      <DocumentView session={state.session} active={active} onClear={() => setActive(null)} />
    </div>
  );
}
