"use client";

import { useState } from "react";
import { Ban, CalendarClock } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { Analysis } from "@/lib/analysis";
import { buildIcs, downloadFile } from "@/lib/ics";
import { useUiLang } from "@/lib/i18n";
import { TrustedCheck } from "./trusted-check";

const SP = {
  en: {
    title: "What do you want to do?",
    no: "I won't reply or pay",
    wait: "Decide tomorrow",
    ask: "Ask someone I trust",
    noted: "Good. You can block the sender and delete it. If it might be real, contact the company on a number from your card or an old bill, never the one in the message.",
    waitLabel: "Look at this message again with fresh eyes",
    waited: "Reminder downloaded. Nothing real is lost by waiting a day.",
    paid: "Already paid or shared a code?",
    bank: "Call your bank now, then report it.",
    help: "Where to report",
  },
  hi: {
    title: "आप क्या करना चाहते हैं?",
    no: "न जवाब दूँगा/दूँगी, न पैसे",
    wait: "कल फ़ैसला करेंगे",
    ask: "भरोसेमंद व्यक्ति से पूछें",
    noted: "ठीक है। भेजने वाले को ब्लॉक करके मैसेज मिटा सकते हैं। अगर यह असली हो सकता है, तो कंपनी से अपने कार्ड या पुराने बिल पर लिखे नंबर पर बात करें, मैसेज वाले नंबर पर कभी नहीं।",
    waitLabel: "इस मैसेज को दोबारा शांति से देखें",
    waited: "रिमाइंडर डाउनलोड हो गया। एक दिन रुकने से कोई असली चीज़ नहीं खोती।",
    paid: "पैसे दे चुके हैं या कोड बता दिया?",
    bank: "अभी अपने बैंक को फ़ोन करें, फिर शिकायत करें।",
    help: "कहाँ शिकायत करें",
  },
};

/**
 * Ways out, right under a scam verdict. In a simulated banking app, fraudulent payments fell
 * from 22% to 4% with risk-matched warnings and buttons to cancel, wait or call (CeDEx 2023-08).
 */
export function StopPanel({ analysis }: { analysis: Analysis }) {
  const L = SP[useUiLang()];
  const [note, setNote] = useState("");

  const wait = () => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    const date = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
    downloadFile("plainly-tomorrow.ics", buildIcs([{ deadline: { id: "wait", date, label: L.waitLabel, severity: "low", evidence: { quote: analysis.title } }, docTitle: "Plainly" }]), "text/calendar");
    setNote(L.waited);
    toast.success(L.waited);
  };

  return (
    <section aria-labelledby="stop-h" className="rounded-xl border border-border bg-card p-4 sm:p-5 print:hidden">
      <h2 id="stop-h" className="font-medium">
        {L.title}
      </h2>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button size="lg" onClick={() => setNote(L.noted)}>
          <Ban aria-hidden /> {L.no}
        </Button>
        <Button size="lg" variant="outline" onClick={wait}>
          <CalendarClock aria-hidden /> {L.wait}
        </Button>
        <TrustedCheck analysis={analysis} label={L.ask} size="lg" />
      </div>
      <p role="status" className="text-sm text-pretty not-empty:mt-3">
        {note}
      </p>
      <p className="mt-3 text-sm text-muted-foreground">
        <span className="font-medium text-foreground">{L.paid}</span> {L.bank}{" "}
        <a href="#help" className="underline underline-offset-2 hover:text-foreground">
          {L.help}
        </a>
      </p>
    </section>
  );
}
