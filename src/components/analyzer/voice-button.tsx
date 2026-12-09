"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { readUiLang } from "@/lib/i18n";

const hi = () => readUiLang() === "hi";

const MAX_MS = 30_000;

/** Record a short spoken question and turn it into text with Sarvam. */
export function VoiceButton({ onText, disabled }: { onText: (text: string) => void; disabled?: boolean }) {
  const [state, setState] = useState<"idle" | "recording" | "sending">("idle");
  const recRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      recRef.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  const start = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      toast.error(hi() ? "इस ब्राउज़र में बोलकर पूछने की सुविधा नहीं है।" : "Voice input is not supported in this browser.");
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      toast.error(hi() ? "माइक्रोफ़ोन की अनुमति नहीं मिली।" : "Microphone access was blocked.");
      return;
    }
    const type = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, type ? { mimeType: type } : undefined);
    const parts: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
    rec.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      if (timerRef.current) clearTimeout(timerRef.current);
      setState("sending");
      try {
        const blob = new Blob(parts, { type: rec.mimeType || "audio/webm" });
        const ext = blob.type.includes("mp4") ? "m4a" : blob.type.includes("ogg") ? "ogg" : "webm";
        const form = new FormData();
        form.append("audio", blob, `question.${ext}`);
        const res = await fetch("/api/listen", { method: "POST", body: form });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error);
        if (!data.transcript?.trim()) throw new Error("Didn't catch that. Try again a little closer to the mic.");
        onText(data.transcript.trim());
      } catch (e) {
        toast.error(e instanceof Error && e.message ? e.message : hi() ? "रिकॉर्डिंग समझ नहीं आई।" : "Could not understand the recording.");
      } finally {
        setState("idle");
      }
    };
    recRef.current = rec;
    rec.start();
    setState("recording");
    timerRef.current = setTimeout(() => rec.state === "recording" && rec.stop(), MAX_MS);
  };

  const stop = () => recRef.current?.state === "recording" && recRef.current.stop();

  return (
    <Button
      type="button"
      size="lg"
      variant={state === "recording" ? "destructive" : "outline"}
      className="h-10"
      onClick={state === "recording" ? stop : start}
      disabled={disabled || state === "sending"}
      aria-label={state === "recording" ? "Stop recording" : "Ask by voice"}
      title="Ask by voice, in English or an Indian language"
    >
      {state === "sending" ? <Loader2 className="animate-spin" aria-hidden /> : state === "recording" ? <Square aria-hidden /> : <Mic aria-hidden />}
    </Button>
  );
}
