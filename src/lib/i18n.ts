"use client";

import { useCallback, useSyncExternalStore } from "react";
import { UI_LANG_KEY as KEY } from "@/lib/boot-scripts";

/**
 * Interface language. The app's own buttons and labels switch between
 * English and Hindi; document explanations follow the "explain in"
 * language, which defaults to the interface language.
 */
export type UiLang = "en" | "hi";

const en = {
  "nav.overview": "Overview",
  "nav.analyze": "Analyze",
  "nav.compare": "Compare",
  "nav.vault": "Vault",
  "nav.how": "How it works",
  "nav.who": "Who it's for",
  "nav.scams": "Scams",
  "nav.guides": "Guides",
  "nav.practice": "Practice",
  "nav.open": "Open a document",
  "in.title": "What did they send you?",
  "in.sub": "A bill, contract, letter, or a message that feels off. We'll explain it and tell you what to do.",
  "in.drop": "Drop a PDF, photo or screenshot here",
  "in.private": "Text is read on your device. Nothing is uploaded until personal details are masked.",
  "in.choose": "Choose file",
  "in.photo": "Take a photo",
  "in.or": "or paste the text",
  "in.placeholder": "Paste an email, text message, contract clause or bill…",
  "in.paste": "Paste",
  "in.explain": "Explain this",
  "in.explainIt": "Explain it…",
  "in.in": "In",
  "in.ai": "Use AI when available",
  "in.samples": "No document handy? Try one of these:",
  "in.chars": "characters",
  "level.simple": "Simple",
  "level.standard": "Standard",
  "level.expert": "Detailed",
  "proc.title": "Reading the fine print…",
  "proc.read": "Reading your document",
  "proc.mask": "Masking personal details on this device",
  "proc.analyze": "Finding dates, money, risks and scam signs",
  "r.new": "New document",
  "r.listen": "Listen",
  "r.stop": "Stop",
  "r.calendar": "Calendar",
  "r.share": "Share",
  "r.print": "Print",
  "r.download": "Download",
  "toast.downloaded": "Report downloaded as a Markdown file.",
  "r.save": "Save",
  "r.saved": "Saved",
  "r.ask": "Ask someone",
  "r.bottom": "Bottom line",
  "r.questions": "Questions to ask them",
  "r.disclaimer":
    "Plainly explains documents in plain language. It is not legal, medical or financial advice. Check important decisions with a qualified professional or a free local legal aid service.",
  "tab.actions": "To do",
  "tab.flags": "Flags",
  "tab.dates": "Dates",
  "tab.money": "Money",
  "tab.scam": "Scam check",
  "tab.ask": "Ask",
  "tab.letter": "Reply letter",
  "tab.math": "Check the math",
  "tab.words": "Words",
  "tab.help": "Get help",
  "tab.privacy": "Privacy",
  "sev.high": "Important",
  "sev.medium": "Worth checking",
  "sev.low": "Good to know",
  "r.whatToDo": "What to do:",
  "r.rulesEngine": "Rules engine",
  "r.aiAndRules": "Rules + AI explanation",
  "r.copyQuestion": "Copy question",
  "r.noRisks": "No risky terms found among the patterns we check.",
  "r.noDates": "No dates or deadlines found.",
  "r.noMoney": "No amounts found.",
  "r.noScam": "No common scam signs found. Still, never share passwords or codes.",
  "r.noPii": "No personal details detected.",
  "r.privacyNote": "These details were masked in your browser before the text was analyzed. The originals never left this device.",
  "r.gcal": "Add to Google Calendar",
  "r.showInDoc": "Show in document",
  "r.colWhat": "What",
  "r.colType": "Type",
  "r.colAmount": "Amount",
  "r.minSaved": "min read saved",
  "toast.noDates": "No dates found to add.",
  "toast.calendar": "Calendar file downloaded. Open it to add the dates with reminders.",
  "toast.noSpeech": "Read aloud is not supported in this browser.",
  "toast.copiedSummary": "Summary copied. Personal details stay masked.",
  "toast.saved": "Saved to your vault on this device.",
  "toast.copied": "Copied",
  "scam.safe": "No strong scam signs",
  "scam.safeBody": "This reads like a normal document. Still, never share passwords or one-time codes.",
  "scam.careful": "Be careful",
  "scam.carefulBody": "Some warning signs. Confirm it through the organisation's official website or phone number before acting.",
  "scam.likely": "Likely a scam",
  "scam.likelyBody": "Several classic scam tactics. Do not click, reply, call or pay.",
  "scam.normal": "Looks normal",
  "scam.classic": "Classic scam",
  "doc.masked": "personal details masked",
  "doc.words": "words",
  "doc.risk": "Risk",
  "doc.date": "Date",
  "doc.due": "Amount due",
  "doc.scam": "Scam sign",
  "ask.aiNote": "Answers come only from this document, with quotes.",
  "ask.noAiNote": "Without an AI model connected, answers show the most relevant lines from the document.",
  "ask.placeholder": "Ask anything about this document…",
  "ask.related": "Here is what the document says that relates to your question:",
  "ask.notFound": "I couldn't find that in the document.",
  "ask.reading": "Reading the document…",
  "letter.suggested": "Suggested",
  "letter.name": "Your name",
  "letter.namePh": "Stays on your device unless AI is on",
  "letter.notes": "Anything to add?",
  "letter.notesPh": "e.g. I only had one CT scan that day",
  "letter.draft": "Draft the letter",
  "letter.copy": "Copy",
  "letter.save": "Save",
  "letter.copied": "Letter copied",
  "letter.ai": "Drafted with AI from your document. Fill in anything in [brackets] and check it before sending.",
  "letter.template": "Template filled from your document. Fill in anything in [brackets] and check it before sending.",
  "math.intro": "We recalculate the numbers ourselves.",
  "math.wolfram": "You can also verify each one with Wolfram|Alpha.",
  "math.noWolfram": "Connect Wolfram|Alpha to verify each calculation independently.",
  "math.none": "No calculations to check in this document.",
  "math.verify": "Verify with Wolfram|Alpha",
} as const;

export type MsgKey = keyof typeof en;

const hi: Record<MsgKey, string> = {
  "nav.overview": "सारांश",
  "nav.analyze": "समझें",
  "nav.compare": "तुलना",
  "nav.vault": "मेरे दस्तावेज़",
  "nav.how": "कैसे काम करता है",
  "nav.who": "किसके लिए",
  "nav.scams": "धोखे",
  "nav.guides": "मार्गदर्शन",
  "nav.practice": "अभ्यास",
  "nav.open": "दस्तावेज़ खोलें",
  "in.title": "आपको क्या भेजा गया है?",
  "in.sub": "कोई बिल, अनुबंध, चिट्ठी या संदिग्ध मैसेज। हम बताएँगे कि इसका मतलब क्या है और आपको क्या करना है।",
  "in.drop": "PDF, फ़ोटो या स्क्रीनशॉट यहाँ डालें",
  "in.private": "टेक्स्ट आपके फ़ोन या कंप्यूटर पर ही पढ़ा जाता है। निजी जानकारी छिपाए बिना कुछ भी अपलोड नहीं होता।",
  "in.choose": "फ़ाइल चुनें",
  "in.photo": "फ़ोटो लें",
  "in.or": "या टेक्स्ट पेस्ट करें",
  "in.placeholder": "ईमेल, मैसेज, अनुबंध या बिल का टेक्स्ट यहाँ पेस्ट करें…",
  "in.paste": "पेस्ट करें",
  "in.explain": "समझाइए",
  "in.explainIt": "कैसे समझाएँ…",
  "in.in": "भाषा",
  "in.ai": "उपलब्ध हो तो AI का उपयोग करें",
  "in.samples": "कोई दस्तावेज़ नहीं है? इनमें से कोई आज़माएँ:",
  "in.chars": "अक्षर",
  "level.simple": "आसान",
  "level.standard": "सामान्य",
  "level.expert": "विस्तार से",
  "proc.title": "बारीक शर्तें पढ़ी जा रही हैं…",
  "proc.read": "आपका दस्तावेज़ पढ़ा जा रहा है",
  "proc.mask": "इसी डिवाइस पर निजी जानकारी छिपाई जा रही है",
  "proc.analyze": "तारीखें, रकम, जोखिम और धोखाधड़ी के संकेत खोजे जा रहे हैं",
  "r.new": "नया दस्तावेज़",
  "r.listen": "सुनें",
  "r.stop": "रोकें",
  "r.calendar": "कैलेंडर",
  "r.share": "शेयर करें",
  "r.print": "प्रिंट",
  "r.download": "डाउनलोड",
  "toast.downloaded": "रिपोर्ट Markdown फ़ाइल में डाउनलोड हो गई।",
  "r.save": "सेव करें",
  "r.saved": "सेव हो गया",
  "r.ask": "किसी से पूछें",
  "r.bottom": "सबसे ज़रूरी बात",
  "r.questions": "उनसे पूछने के सवाल",
  "r.disclaimer":
    "Plainly दस्तावेज़ों को आसान भाषा में समझाता है। यह कानूनी, चिकित्सा या वित्तीय सलाह नहीं है। ज़रूरी फ़ैसलों से पहले किसी जानकार या मुफ़्त कानूनी सहायता केंद्र से सलाह लें।",
  "tab.actions": "करना है",
  "tab.flags": "चेतावनियाँ",
  "tab.dates": "तारीखें",
  "tab.money": "पैसा",
  "tab.scam": "धोखाधड़ी जाँच",
  "tab.ask": "पूछें",
  "tab.letter": "जवाबी चिट्ठी",
  "tab.math": "हिसाब जाँचें",
  "tab.words": "शब्द",
  "tab.help": "मदद",
  "tab.privacy": "निजता",
  "sev.high": "ज़रूरी",
  "sev.medium": "जाँच लें",
  "sev.low": "जानकारी के लिए",
  "r.whatToDo": "क्या करें:",
  "r.rulesEngine": "नियम-इंजन",
  "r.aiAndRules": "नियम + AI व्याख्या",
  "r.copyQuestion": "सवाल कॉपी करें",
  "r.noRisks": "हमारी जाँच वाले पैटर्न में कोई जोखिम वाली शर्त नहीं मिली।",
  "r.noDates": "कोई तारीख या समय-सीमा नहीं मिली।",
  "r.noMoney": "कोई रकम नहीं मिली।",
  "r.noScam": "धोखाधड़ी के आम संकेत नहीं मिले। फिर भी पासवर्ड या OTP कभी साझा न करें।",
  "r.noPii": "कोई निजी जानकारी नहीं मिली।",
  "r.privacyNote": "विश्लेषण से पहले ये जानकारियाँ आपके ब्राउज़र में ही छिपा दी गईं। असली जानकारी इस डिवाइस से बाहर नहीं गई।",
  "r.gcal": "Google कैलेंडर में जोड़ें",
  "r.showInDoc": "दस्तावेज़ में दिखाएँ",
  "r.colWhat": "किसका",
  "r.colType": "प्रकार",
  "r.colAmount": "रकम",
  "r.minSaved": "मिनट पढ़ने का समय बचा",
  "toast.noDates": "जोड़ने के लिए कोई तारीख नहीं मिली।",
  "toast.calendar": "कैलेंडर फ़ाइल डाउनलोड हो गई। इसे खोलकर तारीखें याद-दिलाने के साथ जोड़ें।",
  "toast.noSpeech": "इस ब्राउज़र में पढ़कर सुनाने की सुविधा नहीं है।",
  "toast.copiedSummary": "सारांश कॉपी हो गया। निजी जानकारी छिपी रहती है।",
  "toast.saved": "इस डिवाइस पर आपके दस्तावेज़ों में सेव हो गया।",
  "toast.copied": "कॉपी हो गया",
  "scam.safe": "धोखाधड़ी के बड़े संकेत नहीं",
  "scam.safeBody": "यह एक सामान्य दस्तावेज़ जैसा लगता है। फिर भी पासवर्ड या OTP कभी साझा न करें।",
  "scam.careful": "सावधान रहें",
  "scam.carefulBody": "कुछ चेतावनी के संकेत हैं। कुछ करने से पहले संस्था की आधिकारिक वेबसाइट या फ़ोन नंबर से पुष्टि करें।",
  "scam.likely": "शायद धोखाधड़ी है",
  "scam.likelyBody": "धोखाधड़ी के कई जाने-पहचाने तरीके। लिंक न खोलें, जवाब न दें, फ़ोन न करें, पैसे न भेजें।",
  "scam.normal": "सामान्य",
  "scam.classic": "पक्की धोखाधड़ी",
  "doc.masked": "निजी जानकारियाँ छिपाई गईं",
  "doc.words": "शब्द",
  "doc.risk": "जोखिम",
  "doc.date": "तारीख",
  "doc.due": "देय रकम",
  "doc.scam": "धोखाधड़ी संकेत",
  "ask.aiNote": "जवाब सिर्फ़ इसी दस्तावेज़ से, उद्धरण के साथ।",
  "ask.noAiNote": "AI जुड़ा न होने पर जवाब में दस्तावेज़ की सबसे मिलती-जुलती पंक्तियाँ दिखती हैं।",
  "ask.placeholder": "इस दस्तावेज़ के बारे में कुछ भी पूछें…",
  "ask.related": "आपके सवाल से जुड़ी बातें दस्तावेज़ में यह हैं:",
  "ask.notFound": "यह बात दस्तावेज़ में नहीं मिली।",
  "ask.reading": "दस्तावेज़ पढ़ा जा रहा है…",
  "letter.suggested": "सुझाव",
  "letter.name": "आपका नाम",
  "letter.namePh": "AI बंद हो तो आपके डिवाइस पर ही रहता है",
  "letter.notes": "कुछ और जोड़ना है?",
  "letter.notesPh": "जैसे: उस दिन मेरा सिर्फ़ एक CT स्कैन हुआ था",
  "letter.draft": "चिट्ठी तैयार करें",
  "letter.copy": "कॉपी",
  "letter.save": "सेव",
  "letter.copied": "चिट्ठी कॉपी हो गई",
  "letter.ai": "आपके दस्तावेज़ से AI ने तैयार की। [कोष्ठक] वाली जगहें भरें और भेजने से पहले जाँच लें।",
  "letter.template": "आपके दस्तावेज़ से भरा गया नमूना। [कोष्ठक] वाली जगहें भरें और भेजने से पहले जाँच लें।",
  "math.intro": "हम सारे हिसाब खुद दोबारा करते हैं।",
  "math.wolfram": "आप हर हिसाब Wolfram|Alpha से भी जाँच सकते हैं।",
  "math.noWolfram": "हर हिसाब अलग से जाँचने के लिए Wolfram|Alpha जोड़ें।",
  "math.none": "इस दस्तावेज़ में जाँचने के लिए कोई हिसाब नहीं है।",
  "math.verify": "Wolfram|Alpha से जाँचें",
};

const DICTS: Record<UiLang, Record<MsgKey, string>> = { en, hi };

function subscribe(cb: () => void) {
  window.addEventListener("plainly:uilang", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("plainly:uilang", cb);
    window.removeEventListener("storage", cb);
  };
}

export function readUiLang(): UiLang {
  if (typeof window === "undefined") return "en";
  return localStorage.getItem(KEY) === "hi" ? "hi" : "en";
}

export function setUiLang(lang: UiLang) {
  localStorage.setItem(KEY, lang);
  document.documentElement.lang = lang;
  window.dispatchEvent(new Event("plainly:uilang"));
}


export function useUiLang(): UiLang {
  return useSyncExternalStore(subscribe, readUiLang, () => "en");
}

/** Translator for the current interface language. */
export function useT() {
  const lang = useUiLang();
  // Stable per language, so components can list it as a hook dependency.
  return useCallback((key: MsgKey) => DICTS[lang][key] ?? en[key], [lang]);
}

/** Hindi names for reply letter kinds (ids from lib/letters.ts). */
export const LETTER_LABELS_HI: Record<string, string> = {
  itemized_bill: "विस्तृत बिल माँगें",
  dispute_charge: "किसी शुल्क पर आपत्ति",
  payment_plan: "किस्तों या आर्थिक मदद का अनुरोध",
  appeal: "फ़ैसले के ख़िलाफ़ अपील",
  cancel: "रद्द करने या नोटिस देने की चिट्ठी",
  debt_validation: "कर्ज़ का सबूत माँगें",
  clarify_terms: "साइन करने से पहले सवाल",
  report_scam: "धोखाधड़ी की शिकायत",
  financial_assistance: "अस्पताल से आर्थिक मदद का आवेदन",
  credit_dispute: "क्रेडिट रिपोर्ट की गलती पर आपत्ति",
};

/** Starter questions in Hindi, by document type. */
export const STARTERS_HI: Record<string, string[]> = {
  default: ["देर से भुगतान करने पर क्या होगा?", "क्या मैं इसे रद्द कर सकता/सकती हूँ?", "मैं किस बात पर सहमति दे रहा/रही हूँ?"],
  medical_bill: ["CT स्कैन दो बार क्यों लिखा है?", "तय तारीख तक न भरा तो क्या होगा?", "क्या कोई आर्थिक मदद मिल सकती है?"],
  lease: ["मेरा सिक्योरिटी डिपॉज़िट कैसे वापस मिलेगा?", "जल्दी घर छोड़ना पड़े तो क्या होगा?", "किराया कब बढ़ेगा?"],
  loan_credit: ["शुरुआती ऑफ़र के बाद ब्याज दर क्या होगी?", "कौन-कौन सी फ़ीस लग सकती है?", "मध्यस्थता की शर्त से कैसे बाहर निकलें?"],
  tax_government: ["अगर मैं असहमत हूँ तो क्या करूँ?", "जवाब देने के लिए कितना समय है?", "इसे नज़रअंदाज़ किया तो क्या होगा?"],
  message: ["क्या यह सच में मेरे बैंक से है?", "अब मुझे क्या करना चाहिए?"],
};
