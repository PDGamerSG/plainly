"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { toast } from "sonner";
import { InputPanel, type InputOptions } from "./input-panel";
import { ProcessingView, type Step } from "./processing-view";
import { Report } from "./report";
import { DocumentView } from "./document-view";
import { analyzeWithRules, redact, type Analysis, type Evidence, type Redaction } from "@/lib/analysis";
import { todayIso } from "@/lib/analysis/extract";
import { getSample } from "@/lib/samples";
import { getScam } from "@/lib/scam-library";
import { ingestFile, ingestFiles, type IngestProgress, type OcrLang } from "@/lib/client/ingest";
import { saveToVault } from "@/lib/client/vault";
import { readUiLang } from "@/lib/i18n";
import { saveReport } from "@/lib/client/report-store";

/** Toasts fire outside render, so they read the saved interface language directly. */
const hi = () => readUiLang() === "hi";

/** Mask locally, then analyze on the server, falling back to the in-browser rules engine. */
async function analyzeText(raw: string, options: InputOptions) {
  const { text, redactions } = redact(raw);
  try {
    const res = await fetch("/api/analyze", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        text,
        redactionCount: redactions.length,
        language: options.language,
        readingLevel: options.readingLevel,
        useAi: options.useAi,
        today: todayIso(),
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error ?? "Analysis failed.");
    return { analysis: data.analysis as Analysis, text: (data.text as string) ?? text, redactions, warning: data.warning as string | undefined, local: false };
  } catch (err) {
    if (err instanceof Error && /too long|more text/i.test(err.message)) throw err;
    return { analysis: analyzeWithRules(text, { redactionCount: redactions.length }), text, redactions, warning: undefined, local: true };
  }
}

export interface AnalysisSession {
  analysis: Analysis;
  /** Redacted text that the analysis refers to. */
  text: string;
  redactions: Redaction[];
  fileName?: string;
  options: InputOptions;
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
      for (let i = 0; i < files.length; i++) {
        setStep(`doc-${i}`, "active");
        try {
          const read = await ingestFile(files[i], (p) => setState((s) => (s.kind === "processing" ? { ...s, ingest: { ...p, message: `${files[i].name}: ${p.message}` } } : s)), { ocrLang });
          const r = await analyzeText(read.text, options);
          saveToVault({ analysis: r.analysis, text: r.text, fileName: files[i].name });
          saved++;
          setStep(`doc-${i}`, "done");
        } catch {
          failed.push(files[i].name);
          setStep(`doc-${i}`, "done");
        }
      }
      if (saved) toast.success(hi() ? `${saved} दस्तावेज़ सेव हो गए।` : `Saved ${saved} ${saved === 1 ? "document" : "documents"} to your vault.`);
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
      await new Promise((r) => setTimeout(r, 250));
      setStep("mask", "done");
      setStep("analyze", "active");
      const r = await analyzeText(raw, input.options);
      if (r.warning) toast.warning(r.warning);
      if (r.local) toast.info(hi() ? "इसी डिवाइस पर अपने नियम-इंजन से समझाया गया।" : "Analyzed on this device with the built-in rules engine.");
      const { analysis, redactions } = r;
      const finalText = r.text;
      setStep("analyze", "done");
      const session: AnalysisSession = { analysis, text: finalText, redactions, fileName, options: input.options };
      if (embedded) {
        setState({ kind: "result", session });
        return;
      }
      // Each analysis gets its own page with every section on it.
      const id = saveReport(session);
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
    const sample = scam ? { text: scam.example, title: scam.title.en } : getSample(id);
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
    <div className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]">
      <Report session={state.session} onReset={reset} onFocusEvidence={setActive} activeEvidence={active} />
      <DocumentView session={state.session} active={active} onClear={() => setActive(null)} />
    </div>
  );
}
