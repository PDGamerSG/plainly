"use client";

import { ProsePage } from "./prose-page";
import { useUiLang } from "@/lib/i18n";

const PRIVACY = {
  en: {
    title: "How your data is handled",
    intro: "People bring Plainly their most sensitive paperwork: medical bills, tax letters, bank messages. The design starts from that.",
    sections: [
      {
        h: "On your device first",
        items: [
          "PDFs are read with pdf.js and photos are read with Tesseract OCR, both running in your browser. The file itself is never uploaded.",
          "Before any text leaves your device, Plainly masks names after greetings and labels, email addresses (the domain is kept, because it helps spot phishing), phone numbers, card numbers (checked with the Luhn algorithm), Social Security numbers, Aadhaar numbers (checked with the Verhoeff algorithm), PAN, IBAN, account and reference numbers, and street addresses.",
          "The server masks the text a second time, in case a client skipped the first pass.",
          "When you share a message or file to the installed app, it is received on your device and deleted from the hand-over cache once Plainly has read it. If the app cannot receive it on the device, the browser sends it to our server, which discards it unread and asks you to add it again.",
        ],
      },
      {
        h: "On the server",
        items: [
          "Plainly stores nothing about you. There are no accounts and no document database.",
          "If an AI model is connected, the masked text is sent to that provider to write the explanation. Rules findings, dates and amounts are computed by Plainly itself, and AI text that mentions a number not in your document is replaced.",
          "In a practice call, what you say is masked and sent to the AI provider, when one is connected, so the reply can answer it. The call is not stored.",
          "Wolfram|Alpha, when connected, receives only arithmetic such as 3768 - 2310, never document text.",
          "Sarvam AI, when connected, receives the masked summary you choose to translate or hear, and any voice question you record.",
          "Community scam reports are sent only when you press “Report to warn others”. They contain the link and sender domains, the warning signs found, and phone numbers as one-way fingerprints with the last four digits. Comparing documents and checking a bill against an insurance statement run entirely in your browser.",
        ],
      },
      {
        h: "The vault",
        items: [
          "Saved documents live in your browser's local storage. Clearing site data removes them. They are not synced anywhere.",
          "Backups are files you download. With a passphrase they are encrypted in your browser (AES-256-GCM) before they are saved.",
        ],
      },
      {
        h: "Limits",
        items: [
          "Automatic masking catches common formats but is not perfect. Look at the masked document panel before you rely on it for something very sensitive. Plainly explains documents; it is not legal, medical or financial advice.",
        ],
      },
    ],
  },
  hi: {
    title: "आपकी जानकारी कैसे सँभाली जाती है",
    intro: "लोग Plainly को अपने सबसे निजी कागज़ दिखाते हैं: अस्पताल के बिल, टैक्स की चिट्ठियाँ, बैंक के मैसेज। इसकी बनावट वहीं से शुरू होती है।",
    sections: [
      {
        h: "पहले आपके डिवाइस पर",
        items: [
          "PDF और फ़ोटो आपके ब्राउज़र में ही पढ़े जाते हैं (pdf.js और Tesseract OCR से)। फ़ाइल कभी अपलोड नहीं होती।",
          "कोई भी टेक्स्ट आपके डिवाइस से जाने से पहले Plainly नाम, ईमेल (डोमेन रखा जाता है क्योंकि वह धोखाधड़ी पहचानने में मदद करता है), फ़ोन नंबर, कार्ड नंबर (Luhn जाँच के साथ), आधार (Verhoeff जाँच के साथ), PAN, SSN, IBAN, खाता और संदर्भ नंबर और पते छिपा देता है।",
          "सर्वर पर टेक्स्ट दोबारा छिपाया जाता है, ताकि पहली बार कुछ छूट गया हो तो भी बचाव रहे।",
          "जब आप किसी और ऐप से मैसेज या फ़ाइल Plainly को शेयर करते हैं, तो वह आपके डिवाइस पर ही ली जाती है और पढ़ने के बाद मिटा दी जाती है। अगर डिवाइस पर लेना संभव न हो, तो ब्राउज़र उसे हमारे सर्वर को भेजता है, जो उसे बिना पढ़े हटा देता है और दोबारा जोड़ने को कहता है।",
        ],
      },
      {
        h: "सर्वर पर",
        items: [
          "Plainly आपके बारे में कुछ भी जमा नहीं करता। कोई खाता नहीं, दस्तावेज़ों का कोई डेटाबेस नहीं।",
          "AI जुड़ा हो तो छिपाया हुआ टेक्स्ट ही उस सेवा को भेजा जाता है। तारीखें, रकम और जोखिम Plainly खुद निकालता है, और AI का जो वाक्य दस्तावेज़ में न मौजूद किसी संख्या का ज़िक्र करे, उसे बदल दिया जाता है।",
          "अभ्यास कॉल में आपकी बात छिपाकर AI सेवा को भेजी जाती है (अगर वह जुड़ी हो), ताकि जवाब उसी पर हो। कॉल कहीं जमा नहीं होती।",
          "Wolfram|Alpha को सिर्फ़ हिसाब (जैसे 3768 - 2310) भेजा जाता है, दस्तावेज़ का टेक्स्ट नहीं।",
          "Sarvam AI को वही छिपाया हुआ सारांश जाता है जिसे आप अनुवाद करवाना या सुनना चुनते हैं, और आपका बोला हुआ सवाल।",
          "धोखाधड़ी की शिकायत तभी भेजी जाती है जब आप “शिकायत करें” दबाते हैं। उसमें लिंक और भेजने वाले के डोमेन, चेतावनी-संकेत और फ़ोन नंबर का एक-तरफ़ा कोड (आखिरी चार अंकों के साथ) होता है। दस्तावेज़ों की तुलना और बिल-बीमा का मिलान पूरी तरह आपके ब्राउज़र में होता है।",
        ],
      },
      {
        h: "मेरे दस्तावेज़",
        items: [
          "सेव किए दस्तावेज़ आपके ब्राउज़र की लोकल स्टोरेज में रहते हैं। साइट का डेटा मिटाने पर वे भी मिट जाते हैं। कहीं सिंक नहीं होते।",
          "बैकअप एक फ़ाइल है जो आप डाउनलोड करते हैं। पासफ़्रेज़ देने पर वह आपके ब्राउज़र में ही एन्क्रिप्ट (AES-256-GCM) होकर सेव होती है।",
        ],
      },
      {
        h: "सीमाएँ",
        items: [
          "अपने-आप छिपाने की सुविधा आम फ़ॉर्मेट पकड़ लेती है, पर पूरी तरह सटीक नहीं है। बहुत संवेदनशील काम से पहले छिपाया हुआ दस्तावेज़ ज़रूर देख लें। Plainly दस्तावेज़ समझाता है; यह कानूनी, चिकित्सा या वित्तीय सलाह नहीं है।",
        ],
      },
    ],
  },
};

export function PrivacyContent() {
  const c = PRIVACY[useUiLang()];
  return (
    <ProsePage title={c.title} intro={c.intro}>
      {c.sections.map((sec) => (
        <section key={sec.h}>
          <h2>{sec.h}</h2>
          {sec.items.length === 1 ? (
            <p>{sec.items[0]}</p>
          ) : (
            <ul>
              {sec.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </ProsePage>
  );
}
