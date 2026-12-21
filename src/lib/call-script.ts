/**
 * A short phone script built from an analysis: what to say, what to ask,
 * and how to close so the call leaves a record. Templates in English and
 * Hindi; quotes and questions come from the analysis itself.
 */

import type { Analysis } from "@/lib/analysis";
import { amountDue } from "@/lib/analysis/headline";
import { formatMoney } from "@/lib/analysis";
import { formatDate } from "@/lib/analysis/extract";

export interface ScriptStep {
  kind: "open" | "point" | "ask" | "close";
  text: string;
}

const T = {
  en: {
    open: (who: string, dated?: string) =>
      `Hello, I'm calling about my account [account or reference number]${who ? ` with ${who}` : ""}${dated ? `, from the letter dated ${dated}` : ""}.`,
    dup: (q: string) => `I see a charge listed more than once: “${q}”. Can you remove the duplicate and send a corrected bill?`,
    point: (title: string, q: string) => `About “${q}”: ${title.toLowerCase()}. Can you explain what this means and whether it can be changed?`,
    hold: "While this is being reviewed, can you put the account on hold so no late fees are added and it isn't sent to collections?",
    plan: (amt: string) => `If I do owe ${amt}, can we set up an interest-free payment plan? What monthly amount would you accept?`,
    assist: "Do you have a financial assistance or hardship program, and how do I apply?",
    scamOpen: "[Call the number on your card, an old bill or the official website. Never the number in the message.] Hello, I want to check a message I was sent.",
    scamClose: "If it is not from you, where can I report it? Is there anything I should do to protect my account?",
    scam: "I received a message that claims to be from you. Can you confirm whether it is genuine? I have not clicked any link or shared any codes.",
    close: "Can you send what we agreed to me in writing? May I have your name and a reference number for this call?",
  },
  hi: {
    open: (who: string, dated?: string) =>
      `नमस्ते, मैं अपने खाते [खाता या संदर्भ नंबर]${who ? ` (${who})` : ""} के बारे में फ़ोन कर रहा/रही हूँ${dated ? `, ${dated} की चिट्ठी के बारे में` : ""}।`,
    dup: (q: string) => `मुझे एक शुल्क एक से ज़्यादा बार लिखा दिख रहा है: “${q}”। क्या आप दोहरा शुल्क हटाकर सुधरा बिल भेज सकते हैं?`,
    point: (title: string, q: string) => `“${q}” के बारे में: ${title}। क्या आप बता सकते हैं इसका क्या मतलब है और क्या इसे बदला जा सकता है?`,
    hold: "जब तक इसकी जाँच हो रही है, क्या आप खाता रोक सकते हैं ताकि लेट फ़ीस न जुड़े और मामला कलेक्शन में न जाए?",
    plan: (amt: string) => `अगर मुझे ${amt} देने ही हैं, तो क्या बिना ब्याज की किस्तें हो सकती हैं? आप हर महीने कितनी रकम मानेंगे?`,
    assist: "क्या आपके पास आर्थिक मदद या कठिनाई में राहत की कोई योजना है, और आवेदन कैसे करूँ?",
    scamOpen: "[कार्ड, पुराने बिल या आधिकारिक वेबसाइट पर लिखे नंबर पर फ़ोन करें। मैसेज वाले नंबर पर कभी नहीं।] नमस्ते, मुझे एक मैसेज आया है, जिसके बारे में पूछना है।",
    scamClose: "अगर यह आपका नहीं है, तो इसकी शिकायत कहाँ करूँ? अपना खाता सुरक्षित रखने के लिए मुझे क्या करना चाहिए?",
    scam: "मुझे आपके नाम से एक मैसेज आया है। क्या आप बता सकते हैं कि यह असली है? मैंने कोई लिंक नहीं खोला और कोई कोड नहीं बताया।",
    close: "हमने जो तय किया, क्या आप उसे लिखित में भेज सकते हैं? क्या मुझे आपका नाम और इस कॉल का संदर्भ नंबर मिल सकता है?",
  },
};

export function callScript(a: Analysis, lang: "en" | "hi" = "en"): ScriptStep[] {
  const L = T[lang];
  const who = a.facts.find((f) => f.label === "From")?.value ?? "";
  const dated = a.facts.find((f) => f.label === "Dated")?.value;
  // For a scam the call goes to the real organisation, never to the sender named in the message.
  if (a.scam.verdict === "likely_scam") return [{ kind: "open", text: L.scamOpen }, { kind: "point", text: L.scam }, { kind: "close", text: L.scamClose }];

  const steps: ScriptStep[] = [{ kind: "open", text: L.open(who, dated) }];

  // Bill rows have dot leaders ("CT scan ....... $2,310.00"); read them aloud as plain text.
  const short = (q: string) => {
    const c = q.replace(/[.·_]{3,}/g, " ").replace(/\s{2,}/g, " ").trim();
    return c.length > 110 ? `${c.slice(0, 107)}…` : c;
  };
  for (const r of a.risks.filter((r) => r.severity === "high").slice(0, 3)) {
    steps.push({ kind: "point", text: r.rule === "duplicate_charge" ? L.dup(short(r.evidence.quote)) : L.point(r.title, short(r.evidence.quote)) });
  }
  for (const q of a.questions.slice(0, 2)) steps.push({ kind: "ask", text: q });

  const due = amountDue(a);
  if (due) {
    steps.push({ kind: "ask", text: L.hold });
    steps.push({ kind: "ask", text: L.plan(formatMoney(due.amount, due.currency)) });
    if (["medical_bill", "utility_bill"].includes(a.docType)) steps.push({ kind: "ask", text: L.assist });
  }
  steps.push({ kind: "close", text: L.close });
  return steps;
}

export interface CallLogEntry {
  id: string;
  date: string;
  who: string;
  reference: string;
  notes: string;
}

export const callLogKey = (reportKey: string) => `plainly.calls.${reportKey}`;

export function formatLogForCopy(entries: CallLogEntry[]): string {
  return entries.map((e) => `${formatDate(e.date)} | ${e.who || "-"} | ref ${e.reference || "-"}\n${e.notes}`).join("\n\n");
}
