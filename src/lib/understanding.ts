import type { Analysis, Evidence } from "@/lib/analysis/types";
import { amountDue, nextDeadline } from "@/lib/analysis/headline";
import { formatDate, formatMoney } from "@/lib/analysis/extract";

export interface Question {
  id: "amount" | "date" | "first" | "scam";
  prompt: string;
  options: string[];
  answer: string;
  /** The sentence that settles it, when one does. */
  evidence?: Evidence;
}

const Q = {
  en: {
    amount: "How much are they asking for?",
    date: "What date do you need to act by?",
    first: "What will you do first?",
    scam: "What will you do with this message?",
    noAmount: "Nothing right now",
    noDate: "There is no date",
    wait: "Wait for another letter",
    later: "Pay it now and ask questions later",
    leave: "Leave it alone, and check with the company on a number I already have",
    reply: "Reply and ask who they are",
    open: "Open the link to see if it is real",
  },
  hi: {
    amount: "वे कितने पैसे माँग रहे हैं?",
    date: "आपको किस तारीख तक कुछ करना है?",
    first: "आप सबसे पहले क्या करेंगे?",
    scam: "इस मैसेज का आप क्या करेंगे?",
    noAmount: "अभी कुछ नहीं",
    noDate: "कोई तारीख नहीं है",
    wait: "अगली चिट्ठी का इंतज़ार",
    later: "अभी भुगतान, सवाल बाद में",
    leave: "इसे छोड़ दूँगा/दूँगी, और कंपनी से उस नंबर पर पूछूँगा/पूछूँगी जो मेरे पास पहले से है",
    reply: "जवाब देकर पूछना कि वे कौन हैं",
    open: "लिंक खोलकर देखना कि असली है या नहीं",
  },
};

/** Puts the answer in a place that differs between documents but never moves on a reload. */
function arrange(options: string[], answer: string, seed: string): string[] {
  const rest = [...new Set(options)].filter((o) => o !== answer);
  let h = 0;
  for (const c of seed) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  rest.splice(h % (rest.length + 1), 0, answer);
  return rest;
}

/**
 * Up to three questions that let a reader say back what a document asks.
 * Every answer comes from the report, so nothing is sent anywhere to mark it.
 */
export function understandingQuestions(a: Analysis, today: string, lang: "en" | "hi" = "en"): Question[] {
  const L = Q[lang];
  if (a.scam.verdict === "likely_scam") {
    return [{ id: "scam", prompt: L.scam, options: arrange([L.reply, L.open], L.leave, a.title), answer: L.leave, evidence: a.scam.signals[0]?.evidence }];
  }
  const out: Question[] = [];

  const due = amountDue(a);
  if (due) {
    const answer = formatMoney(due.amount, due.currency);
    const others = a.money.filter((m) => m.id !== due.id && m.currency === due.currency && m.kind !== "rate" && m.amount > 0).map((m) => formatMoney(m.amount, m.currency));
    out.push({ id: "amount", prompt: L.amount, options: arrange([...new Set(others)].filter((o) => o !== answer).slice(0, 2).concat(L.noAmount), answer, a.title), answer, evidence: due.evidence });
  }

  const next = nextDeadline(a, today);
  if (next) {
    const answer = formatDate(next.date);
    const others = a.deadlines.filter((d) => d.date !== next.date).map((d) => formatDate(d.date));
    const dated = a.facts.find((f) => f.label === "Dated")?.value;
    out.push({ id: "date", prompt: L.date, options: arrange([...new Set([...(dated ? [dated] : []), ...others])].filter((o) => o !== answer).slice(0, 2).concat(L.noDate), answer, `${a.title}d`), answer, evidence: next.evidence });
  }

  const first = a.actions.find((x) => x.priority === "high") ?? a.actions[0];
  if (first) {
    const serious = a.risks.find((r) => r.severity === "high");
    out.push({ id: "first", prompt: L.first, options: arrange([L.wait, ...(due && serious ? [L.later] : [])], first.text, `${a.title}f`), answer: first.text, evidence: serious?.evidence });
  }
  return out;
}
