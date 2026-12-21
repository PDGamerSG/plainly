import type { DocType } from "@/lib/analysis/types";

export const DOC_TYPE_HI: Record<DocType, string> = {
  medical_bill: "मेडिकल बिल",
  insurance: "बीमा",
  lease: "किराया अनुबंध",
  loan_credit: "लोन या क्रेडिट",
  utility_bill: "बिल (बिजली, फ़ोन…)",
  tax_government: "टैक्स या सरकारी",
  employment: "नौकरी",
  subscription_contract: "सदस्यता अनुबंध",
  legal_notice: "कानूनी नोटिस",
  message: "मैसेज या ईमेल",
  other: "दस्तावेज़",
};

const MONTHS: Record<string, string> = {
  January: "जनवरी", February: "फ़रवरी", March: "मार्च", April: "अप्रैल", May: "मई", June: "जून",
  July: "जुलाई", August: "अगस्त", September: "सितंबर", October: "अक्टूबर", November: "नवंबर", December: "दिसंबर",
};
const DATE = new RegExp(`\\b(${Object.keys(MONTHS).join("|")}) (\\d{1,2}), (\\d{4})\\b`, "g");

/** "January 14, 2027" becomes "14 जनवरी 2027". Text in English is returned as it is. */
export const localDates = (text: string, lang: "en" | "hi") => (lang === "hi" ? text.replace(DATE, (_, m, d, y) => `${d} ${MONTHS[m]} ${y}`) : text);

/** Names of the facts the engine writes in English. */
export const FACT_HI: Record<string, string> = { From: "भेजने वाला", Dated: "तारीख" };
