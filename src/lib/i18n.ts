"use client";

import { useSyncExternalStore } from "react";

/**
 * Interface language. The app's own buttons and labels switch between
 * English and Hindi; document explanations follow the "explain in"
 * language, which defaults to the interface language.
 */
export type UiLang = "en" | "hi";
const KEY = "plainly.uiLang";

const en = {
  "nav.analyze": "Analyze",
  "nav.compare": "Compare",
  "nav.vault": "Vault",
  "nav.how": "How it works",
  "nav.who": "Who it's for",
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
} as const;

export type MsgKey = keyof typeof en;

const hi: Record<MsgKey, string> = {
  "nav.analyze": "समझें",
  "nav.compare": "तुलना",
  "nav.vault": "मेरे दस्तावेज़",
  "nav.how": "कैसे काम करता है",
  "nav.who": "किसके लिए",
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

/** Runs before paint so the html lang attribute is right from the start. */
export const UI_LANG_SCRIPT = `try{if(localStorage.getItem("${KEY}")==="hi")document.documentElement.lang="hi"}catch(e){}`;

export function useUiLang(): UiLang {
  return useSyncExternalStore(subscribe, readUiLang, () => "en");
}

/** Translator for the current interface language. */
export function useT() {
  const lang = useUiLang();
  const dict = DICTS[lang];
  return (key: MsgKey) => dict[key] ?? en[key];
}
