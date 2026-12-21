import type { Analysis, DocType } from "@/lib/analysis/types";

type Lang = "en" | "hi";
type Text = Record<Lang, string>;

/** Questions that only make sense when a flag was raised, keyed by the rule that raised it. */
const BY_RULE: Record<string, Text> = {
  out_of_network: { en: "Why was part of this not covered?", hi: "इसका कुछ हिस्सा बीमा में क्यों नहीं आया?" },
  contractual_writeoff: { en: "Which charges should I not have to pay?", hi: "कौन-से शुल्क मुझे नहीं देने चाहिए?" },
  court_summons: { en: "What do I have to do before the court date?", hi: "अदालत की तारीख से पहले मुझे क्या करना है?" },
  eviction: { en: "How long do I have before I must leave?", hi: "घर खाली करने से पहले मेरे पास कितना समय है?" },
  disconnection: { en: "How do I stop the service being cut off?", hi: "सेवा कटने से कैसे रोकूँ?" },
  collections: { en: "What happens if this goes to collections?", hi: "यह वसूली एजेंसी के पास गया तो क्या होगा?" },
  response_required: { en: "How long do I have to respond?", hi: "जवाब देने के लिए कितना समय है?" },
  rate_change: { en: "When can the rate go up, and to what?", hi: "दर कब और कितनी बढ़ सकती है?" },
  rent_increase: { en: "When does the rent go up?", hi: "किराया कब बढ़ेगा?" },
  early_termination: { en: "What does it cost to leave early?", hi: "समय से पहले छोड़ने पर कितना देना होगा?" },
  auto_renewal: { en: "How do I stop it renewing?", hi: "इसे अपने आप रिन्यू होने से कैसे रोकूँ?" },
  arbitration: { en: "Can I opt out of arbitration?", hi: "क्या मैं मध्यस्थता की शर्त से बाहर निकल सकता/सकती हूँ?" },
  repayment_clawback: { en: "What would I have to pay back if I leave?", hi: "छोड़ने पर मुझे क्या लौटाना होगा?" },
  non_compete: { en: "Where can't I work after this job?", hi: "इस नौकरी के बाद मैं कहाँ काम नहीं कर सकता/सकती?" },
  late_fee: { en: "What happens if I pay late?", hi: "देर से भुगतान करने पर क्या होगा?" },
};

/** Questions that fit any document of the type, whatever was found in it. */
const BY_TYPE: Partial<Record<DocType, Text[]>> & { other: Text[] } = {
  medical_bill: [
    { en: "What am I being charged for?", hi: "मुझसे किस चीज़ के पैसे लिए जा रहे हैं?" },
    { en: "Is there financial assistance?", hi: "क्या कोई आर्थिक मदद मिल सकती है?" },
    { en: "What did insurance pay?", hi: "बीमा ने कितना भुगतान किया?" },
  ],
  lease: [
    { en: "How do I get my deposit back?", hi: "मेरा सिक्योरिटी डिपॉज़िट कैसे वापस मिलेगा?" },
    { en: "What if I need to move out early?", hi: "जल्दी घर छोड़ना पड़े तो क्या होगा?" },
    { en: "What am I responsible for?", hi: "मेरी क्या-क्या ज़िम्मेदारियाँ हैं?" },
  ],
  loan_credit: [
    { en: "What fees could I be charged?", hi: "कौन-कौन सी फ़ीस लग सकती है?" },
    { en: "What will this cost me in total?", hi: "कुल मिलाकर मुझे कितना देना होगा?" },
    { en: "What happens if I miss a payment?", hi: "एक किस्त छूट गई तो क्या होगा?" },
  ],
  tax_government: [
    { en: "What if I disagree?", hi: "अगर मैं असहमत हूँ तो क्या करूँ?" },
    { en: "What happens if I ignore this?", hi: "इसे नज़रअंदाज़ किया तो क्या होगा?" },
    { en: "What do they want from me?", hi: "वे मुझसे क्या चाहते हैं?" },
  ],
  message: [
    { en: "Is this message genuine?", hi: "क्या यह मैसेज असली है?" },
    { en: "What should I do now?", hi: "अब मुझे क्या करना चाहिए?" },
  ],
  other: [
    { en: "What am I agreeing to?", hi: "मैं किस बात पर सहमति दे रहा/रही हूँ?" },
    { en: "Can I cancel this?", hi: "क्या मैं इसे रद्द कर सकता/सकती हूँ?" },
    { en: "What should I do first?", hi: "मुझे सबसे पहले क्या करना चाहिए?" },
  ],
};

/** The name of the charge a duplicate flag is about, read from the amount on the same line. */
function duplicateName(a: Analysis): string | undefined {
  for (const r of a.risks) {
    if (r.rule !== "duplicate_charge") continue;
    const line = a.money.find((m) => m.evidence.start !== undefined && m.evidence.start === r.evidence.start);
    if (line?.label) return line.label.length > 60 ? `${line.label.slice(0, 57).trimEnd()}…` : line.label;
  }
}

/** Up to four questions to try, built from what was found in this document. */
export function starterQuestions(a: Analysis, lang: Lang): string[] {
  const out: string[] = [];
  const dup = duplicateName(a);
  if (dup) out.push(lang === "hi" ? `“${dup}” दो बार क्यों लिखा है?` : `Why is “${dup}” listed twice?`);
  const rank = { high: 0, medium: 1, low: 2 } as const;
  const found = [...a.risks].sort((x, y) => rank[x.severity] - rank[y.severity]).flatMap((r) => BY_RULE[r.rule] ?? []);
  out.push(...found.slice(0, 2).map((q) => q[lang]));
  out.push(...(BY_TYPE[a.docType] ?? BY_TYPE.other).map((q) => q[lang]));
  return [...new Set(out)].slice(0, 4);
}
