"use client";

import { useState, useSyncExternalStore } from "react";
import { Copy, FileText, Mail, PhoneCall, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { todayIso, type Analysis } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";
import { callLogKey, callScript, formatLogForCopy, type CallLogEntry } from "@/lib/call-script";
import { callConfirmation, writtenDisputeRule } from "@/lib/letters";
import { useUiLang } from "@/lib/i18n";
import { ReportSection } from "./report-section";
import { Rehearsal } from "@/components/practice/rehearsal";

const CS = {
  en: {
    title: "Call script and log",
    rehearse: "Rehearse the call",
    rehearseWhy: "Say it out loud once before the real thing. People who question a bill often get it changed: in one US study, 74% of those who called about a suspected mistake had it corrected.",
    script: "Your script",
    intro: "Calling the billing office? Read this, then note who you spoke to. Calls without a name and a reference number are hard to prove later.",
    kinds: { open: "Start", point: "Raise", ask: "Ask", close: "Finish" },
    copy: "Copy script", copied: "Script copied",
    log: "Call log", date: "Date", who: "Who you spoke to", ref: "Reference number", notes: "What they said or agreed",
    add: "Add to log", empty: "No calls logged yet.", copyLog: "Copy log", logCopied: "Log copied", stored: "Saved on this device only.",
    write: "Put it in writing", writeWhy: "Send this the same day. It gives you a dated record of what was agreed.", subject: "Subject", letter: "Your message", email: "Open in email", copyLetter: "Copy", letterCopied: "Message copied", remove: "Delete",
    rule: {
      credit_card: "In the US, a call alone does not protect your rights on a credit card error. Also send a letter to the card issuer's billing inquiries address within 60 days of the first bill that shows it.",
      debt: "In the US, a debt collector must stop and prove the debt only if you dispute it in writing within 30 days of getting their notice.",
    },
  },
  hi: {
    title: "फ़ोन स्क्रिप्ट और कॉल रिकॉर्ड",
    rehearse: "कॉल का अभ्यास करें",
    rehearseWhy: "असली कॉल से पहले एक बार बोलकर देखें। बिल पर सवाल उठाने से अक्सर सुधार होता है: अमेरिका के एक अध्ययन में गलती के शक में फ़ोन करने वालों में 74% का बिल सुधारा गया।",
    script: "आपकी स्क्रिप्ट",
    intro: "बिलिंग ऑफ़िस को फ़ोन कर रहे हैं? यह पढ़ें, फिर लिख लें कि किससे बात हुई। नाम और संदर्भ नंबर के बिना बाद में कुछ साबित करना मुश्किल होता है।",
    kinds: { open: "शुरुआत", point: "बात रखें", ask: "पूछें", close: "समापन" },
    copy: "स्क्रिप्ट कॉपी करें", copied: "स्क्रिप्ट कॉपी हो गई",
    log: "कॉल रिकॉर्ड", date: "तारीख", who: "किससे बात हुई", ref: "संदर्भ नंबर", notes: "उन्होंने क्या कहा या क्या तय हुआ",
    add: "रिकॉर्ड में जोड़ें", empty: "अभी कोई कॉल दर्ज नहीं।", copyLog: "रिकॉर्ड कॉपी करें", logCopied: "रिकॉर्ड कॉपी हो गया", stored: "सिर्फ़ इसी डिवाइस पर सेव।",
    write: "लिखकर पक्का करें", writeWhy: "इसे उसी दिन भेजें। इससे तय हुई बात का तारीख के साथ सबूत रहता है। संदेश अंग्रेज़ी में है, ताकि कंपनी समझ सके।", subject: "विषय", letter: "आपका संदेश", email: "ईमेल में खोलें", copyLetter: "कॉपी करें", letterCopied: "संदेश कॉपी हो गया", remove: "हटाएँ",
    rule: {
      credit_card: "अमेरिका में क्रेडिट कार्ड की गलती पर सिर्फ़ फ़ोन करने से अधिकार सुरक्षित नहीं रहते। जिस बिल में गलती पहली बार दिखी, उसके 60 दिन के भीतर कार्ड कंपनी के बिलिंग पूछताछ वाले पते पर चिट्ठी भी भेजें।",
      debt: "अमेरिका में वसूली एजेंसी को रुककर कर्ज़ साबित तभी करना होता है जब आप नोटिस मिलने के 30 दिन के भीतर लिखकर आपत्ति करें।",
    },
  },
};

const subscribe = (cb: () => void) => {
  window.addEventListener("plainly:calls", cb);
  return () => window.removeEventListener("plainly:calls", cb);
};

function writeLog(key: string, entries: CallLogEntry[]) {
  localStorage.setItem(key, JSON.stringify(entries));
  window.dispatchEvent(new Event("plainly:calls"));
}

export function CallSection({ analysis, storeKey }: { analysis: Analysis; storeKey: string }) {
  const lang = useUiLang();
  const L = CS[lang];
  const steps = callScript(analysis, lang);
  const key = callLogKey(storeKey);
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key) ?? "[]", () => "[]");
  const entries: CallLogEntry[] = JSON.parse(raw);
  const [draft, setDraft] = useState({ date: todayIso(), who: "", reference: "", notes: "" });

  const add = () => {
    if (!draft.notes.trim() && !draft.reference.trim()) return;
    writeLog(key, [{ id: crypto.randomUUID(), ...draft }, ...entries]);
    setDraft({ date: todayIso(), who: "", reference: "", notes: "" });
  };

  return (
    <ReportSection id="call" title={L.title} icon={PhoneCall} count={entries.length}>
      <h3 className="font-medium">{L.rehearse}</h3>
      {analysis.docType === "medical_bill" && (
        <p className="mt-1 max-w-prose text-sm text-muted-foreground text-pretty">
          {L.rehearseWhy}{" "}
          <a
            className="underline underline-offset-2 hover:text-foreground"
            href="https://schaeffer.usc.edu/research/disparate-patient-advocacy-when-facing-unaffordable-and-problematic-medical-bills/"
            target="_blank"
            rel="noreferrer"
          >
            JAMA Health Forum, 2024
          </a>
        </p>
      )}
      <div className="mt-3 print:hidden">
        <Rehearsal analysis={analysis} />
      </div>
      <h3 className="mt-6 border-t border-border pt-5 font-medium">{L.script}</h3>
      <p className="mt-1 text-sm text-muted-foreground text-pretty">{L.intro}</p>
      <ol className="mt-4 space-y-2">
        {steps.map((s, i) => (
          <li key={i} className="flex gap-3 rounded-lg border border-border bg-background p-3 text-[15px]">
            <span
              className={cn(
                "h-fit shrink-0 rounded px-1.5 py-0.5 text-[10px] font-medium tracking-wide uppercase",
                s.kind === "point" ? "bg-risk-medium/15 text-risk-medium" : s.kind === "ask" ? "bg-brand/10 text-brand" : "bg-muted text-muted-foreground",
              )}
            >
              {L.kinds[s.kind]}
            </span>
            <span className="text-pretty">{s.text}</span>
          </li>
        ))}
      </ol>
      <Button
        variant="outline"
        size="sm"
        className="mt-3"
        onClick={() => {
          navigator.clipboard.writeText(steps.map((s) => `${L.kinds[s.kind]}: ${s.text}`).join("\n"));
          toast.success(L.copied);
        }}
      >
        <Copy aria-hidden /> {L.copy}
      </Button>

      <div className="mt-6 border-t border-border pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-medium">{L.log}</h3>
          {entries.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                navigator.clipboard.writeText(formatLogForCopy(entries));
                toast.success(L.logCopied);
              }}
            >
              <Copy aria-hidden /> {L.copyLog}
            </Button>
          )}
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <Input type="date" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} aria-label={L.date} className="bg-background" />
          <Input value={draft.who} onChange={(e) => setDraft({ ...draft, who: e.target.value })} placeholder={L.who} className="bg-background" />
          <Input value={draft.reference} onChange={(e) => setDraft({ ...draft, reference: e.target.value })} placeholder={L.ref} className="bg-background" />
        </div>
        <Textarea value={draft.notes} onChange={(e) => setDraft({ ...draft, notes: e.target.value })} placeholder={L.notes} className="mt-2 min-h-20 bg-background" />
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="text-xs text-muted-foreground">{L.stored}</span>
          <Button size="sm" onClick={add} disabled={!draft.notes.trim() && !draft.reference.trim()}>
            <Plus aria-hidden /> {L.add}
          </Button>
        </div>
        {entries.length === 0 ? (
          <p className="mt-3 text-sm text-muted-foreground">{L.empty}</p>
        ) : (
          <ul className="mt-4 space-y-2">
            {entries.map((e) => (
              <li key={e.id} className="group rounded-lg border border-border bg-background p-3 text-sm">
                <div className="flex items-start justify-between gap-2">
                  <p className="font-medium">
                    {formatDate(e.date)}
                    {e.who && <span className="font-normal text-muted-foreground"> · {e.who}</span>}
                    {e.reference && <span className="ml-2 rounded bg-muted px-1.5 py-0.5 font-mono text-xs">{e.reference}</span>}
                  </p>
                  <button
                    type="button"
                    onClick={() => writeLog(key, entries.filter((x) => x.id !== e.id))}
                    className="rounded p-1 text-muted-foreground opacity-0 group-hover:opacity-100 hover:bg-muted focus:opacity-100 [@media(hover:none)]:opacity-100"
                    aria-label={L.remove}
                  >
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
                {e.notes && <p className="mt-1 whitespace-pre-line text-pretty">{e.notes}</p>}
                <InWriting analysis={analysis} call={e} />
              </li>
            ))}
          </ul>
        )}
      </div>
    </ReportSection>
  );
}

/** Turns a logged call into a short confirmation message, so there is a record of what was agreed. */
function InWriting({ analysis, call }: { analysis: Analysis; call: CallLogEntry }) {
  const L = CS[useUiLang()];
  const [mail, setMail] = useState<{ subject: string; body: string }>();
  const rule = writtenDisputeRule(analysis);
  if (!mail) {
    return (
      <Button variant="outline" size="sm" className="mt-3 print:hidden" onClick={() => setMail(callConfirmation(analysis, call))}>
        <FileText aria-hidden /> {L.write}
      </Button>
    );
  }
  return (
    <div className="mt-3 space-y-2 border-t border-border pt-3 print:hidden">
      <p className="text-muted-foreground text-pretty">{L.writeWhy}</p>
      {rule && <p className="font-medium text-pretty">{L.rule[rule]}</p>}
      <Input value={mail.subject} onChange={(e) => setMail({ ...mail, subject: e.target.value })} aria-label={L.subject} />
      <Textarea value={mail.body} onChange={(e) => setMail({ ...mail, body: e.target.value })} aria-label={L.letter} className="min-h-64" />
      <div className="flex flex-wrap gap-2">
        <a
          className={buttonVariants({ size: "sm" })}
          href={`mailto:?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(mail.body)}`}
        >
          <Mail aria-hidden /> {L.email}
        </a>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            navigator.clipboard.writeText(`${mail.subject}\n\n${mail.body}`);
            toast.success(L.letterCopied);
          }}
        >
          <Copy aria-hidden /> {L.copyLetter}
        </Button>
      </div>
    </div>
  );
}
