"use client";

import { useState } from "react";
import { createPortal } from "react-dom";
import { Printer, StickyNote } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { todayIso, type Analysis } from "@/lib/analysis";
import { formatMoney } from "@/lib/analysis/extract";
import { sheetContent } from "@/lib/sheet";
import { useDate, useUiLang } from "@/lib/i18n";

const SH = {
  en: {
    open: "One-page sheet",
    title: "One page for the fridge",
    desc: "The few things that matter, in large print. Print it for yourself or for someone you help.",
    print: "Print this page",
    amount: "Amount asked for",
    by: "Act by",
    todo: "What to do",
    say: "What to say on the phone",
    stop: "Stop. This looks like a scam.",
    helper: "Someone I can ask",
    phone: "Phone",
    ref: "Reference number",
    foot: (d: string) => `Made with Plainly on ${d}. It explains a document and is not legal, medical or financial advice. Check it against the original.`,
  },
  hi: {
    open: "एक पन्ने का सार",
    title: "सामने चिपकाने के लिए एक पन्ना",
    desc: "सिर्फ़ ज़रूरी बातें, बड़े अक्षरों में। अपने लिए या जिसकी मदद कर रहे हैं उसके लिए प्रिंट करें।",
    print: "यह पन्ना प्रिंट करें",
    amount: "माँगी गई रकम",
    by: "इस तारीख तक करें",
    todo: "क्या करना है",
    say: "फ़ोन पर क्या कहें",
    stop: "रुकें। यह धोखाधड़ी लगती है।",
    helper: "किससे पूछ सकते हैं",
    phone: "फ़ोन",
    ref: "संदर्भ नंबर",
    foot: (d: string) => `Plainly से ${d} को बनाया गया। यह दस्तावेज़ समझाता है, कानूनी, चिकित्सा या वित्तीय सलाह नहीं है। मूल दस्तावेज़ से मिला लें।`,
  },
};

/** Prints only the sheet: globals.css hides the rest of the page while the attribute is set. */
function printSheet() {
  const root = document.documentElement;
  root.dataset.print = "sheet";
  window.addEventListener("afterprint", () => delete root.dataset.print, { once: true });
  window.print();
}

/** A large-print page with the amount, the date, three steps and one line to say on the phone. */
export function OnePageSheet({ analysis }: { analysis: Analysis }) {
  const L = SH[useUiLang()];
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button variant="outline" size="sm" onClick={() => setOpen(true)} title={L.open}>
        <StickyNote aria-hidden /> <span className="sr-only @3xl:not-sr-only">{L.open}</span>
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>{L.title}</DialogTitle>
            <DialogDescription>{L.desc}</DialogDescription>
          </DialogHeader>
          <div className="overflow-y-auto rounded-lg border border-border bg-white p-6 text-black" tabIndex={0} role="region" aria-label={L.title}>
            <Sheet analysis={analysis} />
          </div>
          <Button onClick={printSheet}>
            <Printer aria-hidden /> {L.print}
          </Button>
        </DialogContent>
      </Dialog>
      {open &&
        createPortal(
          <div id="print-sheet" aria-hidden className="hidden bg-white text-black">
            <Sheet analysis={analysis} />
          </div>,
          document.body,
        )}
    </>
  );
}

function Sheet({ analysis }: { analysis: Analysis }) {
  const day = useDate();
  const lang = useUiLang();
  const L = SH[lang];
  const today = todayIso();
  const s = sheetContent(analysis, today, lang);
  return (
    <div className="space-y-5 text-lg leading-snug">
      <p className="text-base">{s.title}</p>
      {s.scam && <p className="border-4 border-black p-3 text-3xl font-bold">{L.stop}</p>}
      <p className="text-2xl font-semibold text-pretty">{s.bottomLine}</p>
      {(s.due || s.deadline) && (
        <dl className="grid grid-cols-2 gap-4 border-y-2 border-black py-4">
          {s.due && (
            <div>
              <dt className="text-base">{L.amount}</dt>
              <dd className="text-3xl font-bold tabular-nums">{formatMoney(s.due.amount, s.due.currency)}</dd>
            </div>
          )}
          {s.deadline && (
            <div>
              <dt className="text-base">{L.by}</dt>
              <dd className="text-3xl font-bold">{day(s.deadline.date)}</dd>
            </div>
          )}
        </dl>
      )}
      {s.steps.length > 0 && (
        <div>
          <p className="text-xl font-bold">{L.todo}</p>
          <ul className="mt-2 space-y-3">
            {s.steps.map((step) => (
              <li key={step} className="flex gap-3">
                <span aria-hidden className="mt-0.5 size-6 shrink-0 border-2 border-black" />
                <span className="text-pretty">{step}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {s.say && (
        <div>
          <p className="text-xl font-bold">{L.say}</p>
          <p className="mt-1 text-pretty">&ldquo;{s.say}&rdquo;</p>
        </div>
      )}
      <div className="grid grid-cols-2 gap-x-6 gap-y-7 pt-3 text-base">
        {[L.helper, L.phone, ...(s.scam ? [] : [L.ref])].map((line) => (
          <p key={line} className="border-b border-black pb-6">
            {line}
          </p>
        ))}
      </div>
      <p className="text-sm">{L.foot(day(today))}</p>
    </div>
  );
}
