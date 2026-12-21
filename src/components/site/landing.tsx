"use client";

import Link from "next/link";
import {
  ArrowRight,
  Building2,
  Calculator,
  CalendarClock,
  Check,
  FileText,
  GitCompareArrows,
  HandCoins,
  HandHeart,
  HeartPulse,
  Home,
  Landmark,
  Languages,
  Lock,
  MailWarning,
  PenLine,
  Phone,
  ScanLine,
  Users,
} from "lucide-react";
import { HeroDocument } from "./hero-document";
import { InstantCheck } from "./instant-check";
import { CoverageStats, Faq, SampleGallery } from "./landing-extras";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useUiLang } from "@/lib/i18n";

const COPY = {
  en: {
    h1a: "Read the fine print.",
    sub: "Bills, leases, medical statements, government letters and that message asking you to “verify your account”. Plainly tells you what it means, what you owe, what is due when and what looks wrong. Then it writes the reply and lets you rehearse the call.",
    cta: "Analyze a document",
    sample: "Try a sample medical bill",
    free: "Free. No account. Names and numbers are masked on your device first.",
    statNote:
      "Fraud losses reported by US consumers in 2025, a record, according to the Federal Trade Commission. Most people never report, so the true figure is far higher.",
    problemTitle: "Paperwork is where people lose money quietly.",
    problem1:
      "Not only to scams. To billing errors nobody checked, auto-renewals nobody noticed, late fees from deadlines buried on page three, and appeals that were never filed because the letter was impossible to read. The people hit hardest are the ones with the least time, the least legal help, and often a different first language.",
    problem2: "Plainly gives everyone the friend who reads contracts for a living.",
    howTitle: "How it works",
    steps: [
      ["Drop in anything", "PDFs, phone photos of paper letters, screenshots or pasted text. Text is read on your device, including OCR for photos."],
      ["Private before it leaves", "Names, account numbers, card numbers, phone numbers, emails and ID numbers are masked on your device before any AI model sees the text."],
      ["Get what to do, and by when", "A plain summary, every deadline and amount with the exact line it came from, risk flags, a scam check and a ready reply letter."],
    ],
    readsTitle: "What it reads",
    readsSub: "Every finding points to the exact sentence it came from, so you can check it yourself.",
    features: [
      "Money math checked, with Wolfram|Alpha when connected",
      "Deadlines exported straight to your calendar",
      "Dispute, appeal and cancellation letters drafted for you",
      "Compare an old and new version, or a bill with your insurance statement",
      "Explained in 12 languages, read aloud and voice questions in 10 Indian languages",
      "Scam links and numbers checked against reports from other people",
    ],
    docTypes: [
      ["Medical bills & EOBs", "Duplicate charges, out-of-network surprises"],
      ["Leases & rentals", "Auto-renewals, fees, deposit terms"],
      ["Loans & credit offers", "Rate jumps, prepayment penalties"],
      ["Tax & government notices", "Response windows, what is being asked"],
      ["Subscriptions & contracts", "Cancellation traps, arbitration clauses"],
      ["Suspicious messages", "Phishing, fake invoices, pressure tactics"],
    ],
    whoTitle: "Who it's for",
    audiences: [
      ["People and families", "Anyone who has stared at a bill or contract and signed anyway. Caregivers handling paperwork for a parent."],
      ["Legal aid and nonprofits", "Caseworkers triage client documents faster and hand clients a clear checklist in their own language."],
      ["Banks, insurers and utilities", "Embed the analysis or an Explain-this button so customers understand statements before they call support."],
    ],
    practiceTitle: "Practice the hard part first",
    practiceBody: "Asking a hospital to fix a bill is mostly nerves. Plainly plays the billing office, pushes back once, and ticks off what you remembered to say. For scams, sort real messages from fake ones and see what gave each one away.",
    practiceCall: "Rehearse a call",
    practiceDrill: "Real or scam?",
    practiceWho: ["Billing office", "You"],
    practiceTalk: ["The system shows $3,768.00 due. Shall I take your card details?", "Not yet. The CT scan is on here twice. Please check that and hold the account while you do.", "I can put it on hold for 30 days while we review it."],
    practiceDone: ["Question the charge that appears twice", "Ask them to pause fees while they check"],
    ctaTitle: "Have a document open right now?",
    ctaSub: "It takes about ten seconds.",
    ctaBtn: "Analyze it",
  },
  hi: {
    h1a: "बारीक शर्तें पढ़िए,",
    sub: "बिल, किराए का अनुबंध, अस्पताल का बिल, सरकारी चिट्ठी, या “अपना खाता वेरिफ़ाई करें” वाला मैसेज। Plainly बताता है कि इसका मतलब क्या है, आपको कितना देना है, कब तक, और क्या गड़बड़ लगता है। फिर जवाब लिख देता है और फ़ोन कॉल का अभ्यास भी कराता है।",
    cta: "दस्तावेज़ समझें",
    sample: "अस्पताल के बिल का नमूना देखें",
    free: "मुफ़्त। कोई खाता नहीं। नाम और नंबर पहले आपके डिवाइस पर ही छिपाए जाते हैं।",
    statNote:
      "2025 में अमेरिका के लोगों ने धोखाधड़ी में इतने पैसे गँवाने की शिकायत की, जो अब तक का रिकॉर्ड है (फ़ेडरल ट्रेड कमीशन)। भारत में उसी साल साइबर धोखाधड़ी की 24 लाख से ज़्यादा शिकायतों में लगभग ₹22,495 करोड़ के नुकसान की बात दर्ज हुई। ज़्यादातर लोग शिकायत ही नहीं करते।",
    problemTitle: "कागज़ी काम में लोग चुपचाप पैसे गँवाते हैं।",
    problem1:
      "सिर्फ़ धोखाधड़ी में नहीं। बिल की गलतियों में जो किसी ने जाँचीं नहीं, अपने-आप रिन्यू होने वाले प्लान में, तीसरे पन्ने पर छिपी आखिरी तारीख की लेट फ़ीस में, और उन अपीलों में जो कभी हुईं ही नहीं क्योंकि चिट्ठी समझ नहीं आई। सबसे ज़्यादा नुकसान उन्हीं का होता है जिनके पास समय कम है, कानूनी मदद कम है, और जिनकी पहली भाषा अलग है।",
    problem2: "Plainly हर किसी को वह दोस्त देता है जो अनुबंध पढ़ना जानता है।",
    howTitle: "यह कैसे काम करता है",
    steps: [
      ["कुछ भी डालें", "PDF, चिट्ठी की फ़ोटो, स्क्रीनशॉट या पेस्ट किया टेक्स्ट। टेक्स्ट आपके डिवाइस पर ही पढ़ा जाता है, फ़ोटो से भी।"],
      ["भेजने से पहले निजता", "नाम, खाता नंबर, कार्ड नंबर, फ़ोन, ईमेल और पहचान नंबर आपके डिवाइस पर ही छिपा दिए जाते हैं, किसी AI के देखने से पहले।"],
      ["क्या करना है, कब तक", "आसान सारांश, हर तारीख और रकम उसी पंक्ति के साथ जहाँ से मिली, जोखिम की चेतावनियाँ, धोखाधड़ी जाँच और तैयार जवाबी चिट्ठी।"],
    ],
    readsTitle: "यह क्या-क्या पढ़ता है",
    readsSub: "हर बात उस वाक्य की ओर इशारा करती है जहाँ से वह मिली, ताकि आप खुद जाँच सकें।",
    features: [
      "पैसों का हिसाब दोबारा जाँचा जाता है",
      "आखिरी तारीखें सीधे आपके कैलेंडर में",
      "विवाद, अपील और रद्द करने की चिट्ठियाँ तैयार",
      "पुराने और नए अनुबंध की तुलना, या बिल और बीमा विवरण का मिलान",
      "12 भाषाओं में समझाता है; 10 भारतीय भाषाओं में सुनें और बोलकर पूछें",
      "धोखाधड़ी वाले लिंक और नंबर दूसरों की शिकायतों से मिलाए जाते हैं",
    ],
    docTypes: [
      ["अस्पताल के बिल और बीमा विवरण", "दोहरे शुल्क, नेटवर्क से बाहर के चार्ज"],
      ["किराए के अनुबंध", "अपने-आप रिन्यू, फ़ीस, सिक्योरिटी डिपॉज़िट"],
      ["लोन और क्रेडिट ऑफ़र", "ब्याज दर बढ़ना, जल्दी चुकाने पर जुर्माना"],
      ["टैक्स और सरकारी नोटिस", "जवाब की समय-सीमा, असल में क्या माँगा गया है"],
      ["सब्सक्रिप्शन और अनुबंध", "रद्द करने की मुश्किलें, मध्यस्थता की शर्तें"],
      ["संदिग्ध मैसेज", "फ़िशिंग, नकली बिल, जल्दबाज़ी का दबाव"],
    ],
    whoTitle: "यह किसके लिए है",
    audiences: [
      ["आम लोग और परिवार", "हर वह व्यक्ति जिसने बिल या अनुबंध देखा और बिना समझे साइन कर दिया। माता-पिता के कागज़ सँभालने वाले।"],
      ["कानूनी सहायता संस्थाएँ", "केसवर्कर दस्तावेज़ जल्दी छाँटते हैं और लोगों को उनकी भाषा में साफ़ चेकलिस्ट देते हैं।"],
      ["बैंक, बीमा और बिजली-पानी कंपनियाँ", "अपनी वेबसाइट पर विश्लेषण या “समझाइए” बटन लगाएँ, ताकि ग्राहक सपोर्ट को फ़ोन करने से पहले समझ लें।"],
    ],
    practiceTitle: "मुश्किल हिस्से का पहले अभ्यास करें",
    practiceBody: "अस्पताल से बिल ठीक करवाने में सबसे कठिन चीज़ झिझक है। Plainly बिलिंग ऑफ़िस बनता है, एक बार दबाव डालता है, और जो आपने कहा उस पर निशान लगाता जाता है। धोखे पहचानने के लिए असली और नकली मैसेज छाँटें और देखें कि पहचान किससे हुई।",
    practiceCall: "कॉल का अभ्यास करें",
    practiceDrill: "असली या धोखा?",
    practiceWho: ["बिलिंग ऑफ़िस", "आप"],
    practiceTalk: ["सिस्टम में $3,768.00 बाकी दिख रहे हैं। कार्ड की जानकारी ले लूँ?", "अभी नहीं। CT स्कैन इसमें दो बार लिखा है। कृपया जाँचें और तब तक खाता होल्ड पर रखें।", "जाँच होने तक मैं इसे 30 दिन के लिए होल्ड पर रख सकता हूँ।"],
    practiceDone: ["दो बार लिखे शुल्क पर सवाल करें", "जाँच तक लेट फ़ीस रोकने को कहें"],
    ctaTitle: "कोई दस्तावेज़ अभी आपके पास है?",
    ctaSub: "लगभग दस सेकंड लगते हैं।",
    ctaBtn: "समझिए",
  },
} as const;

const STEP_ICONS = [ScanLine, Lock, CalendarClock];
const FEATURE_ICONS = [Calculator, CalendarClock, PenLine, GitCompareArrows, Languages, Users];
const DOC_ICONS = [HeartPulse, Home, HandCoins, Landmark, FileText, MailWarning];
const AUDIENCE_ICONS = [Users, HandHeart, Building2];

export function Landing() {
  const c = COPY[useUiLang()];
  return (
    <main className="flex-1">
      <section className="mx-auto max-w-6xl px-4 pt-14 pb-16 sm:px-6 md:pt-20">
        <div className="grid items-center gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_27rem]">
          <div>
            <h1 className="font-display text-[clamp(2.6rem,6vw,4.25rem)] leading-[1.02] text-balance">
              {c.h1a} <span className="mark">Plainly.</span>
            </h1>
            <p className="mt-6 max-w-xl text-lg text-pretty text-muted-foreground">{c.sub}</p>
            <div className="mt-8 flex flex-wrap gap-2.5">
              <Link href="/app" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
                {c.cta} <ArrowRight aria-hidden />
              </Link>
              <Link href="/app?sample=medical-bill" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-5")}>
                {c.sample}
              </Link>
            </div>
            <p className="mt-3 text-sm text-muted-foreground">{c.free}</p>
          </div>
          <InstantCheck />
        </div>
        <div className="mt-16">
          <HeroDocument />
        </div>
      </section>

      <CoverageStats />

      <section className="border-y border-border/70 bg-card/60">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-16 sm:px-6 md:grid-cols-3">
          <div className="md:col-span-1">
            <p className="font-display text-6xl tracking-tight">$15.9B</p>
            <p className="mt-2 text-sm text-muted-foreground">{c.statNote}</p>
          </div>
          <div className="space-y-4 md:col-span-2">
            <h2 className="font-display text-3xl tracking-tight text-balance">{c.problemTitle}</h2>
            <p className="text-muted-foreground text-pretty">{c.problem1}</p>
            <p className="text-muted-foreground text-pretty">{c.problem2}</p>
          </div>
        </div>
      </section>

      <section id="how" className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6">
        <h2 className="font-display text-4xl tracking-tight">{c.howTitle}</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {c.steps.map(([title, body], i) => {
            const Icon = STEP_ICONS[i];
            return (
              <li key={title} className="rounded-xl border border-border bg-card p-6">
                <div className="flex items-center gap-3">
                  <span className="grid size-9 place-items-center rounded-lg bg-primary text-primary-foreground">
                    <Icon className="size-4.5" aria-hidden />
                  </span>
                  <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-medium">{title}</h3>
                <p className="mt-2 text-sm text-muted-foreground text-pretty">{body}</p>
              </li>
            );
          })}
        </ol>

        <div className="mt-16 grid gap-10 md:grid-cols-[1fr_1.4fr]">
          <div className="space-y-3">
            <h3 className="font-display text-2xl tracking-tight">{c.readsTitle}</h3>
            <p className="text-muted-foreground">{c.readsSub}</p>
            <ul className="space-y-2 pt-2 text-sm">
              {c.features.map((f, i) => {
                const Icon = FEATURE_ICONS[i];
                return (
                  <li key={f} className="flex gap-2">
                    <Icon className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
                    {i === 3 ? (
                      <Link href="/compare" className="underline-offset-2 hover:underline">
                        {f}
                      </Link>
                    ) : (
                      f
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {c.docTypes.map(([label, note], i) => {
              const Icon = DOC_ICONS[i];
              return (
                <li key={label} className="flex gap-3 rounded-lg border border-border bg-card p-4">
                  <Icon className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden />
                  <div>
                    <p className="font-medium">{label}</p>
                    <p className="text-sm text-muted-foreground">{note}</p>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="border-y border-border/70 bg-card/60">
        <div className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-10 px-4 py-20 sm:px-6 lg:grid-cols-2">
          <div>
            <h2 className="font-display text-4xl tracking-tight text-balance">{c.practiceTitle}</h2>
            <p className="mt-4 max-w-prose text-muted-foreground text-pretty">{c.practiceBody}</p>
            <div className="mt-6 flex flex-wrap gap-2.5">
              <Link href="/practice?tab=call" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
                <Phone aria-hidden /> {c.practiceCall}
              </Link>
              <Link href="/practice" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-5")}>
                {c.practiceDrill}
              </Link>
            </div>
          </div>
          <figure className="rounded-2xl border border-border bg-background p-4 sm:p-6">
            <ol className="flex flex-col gap-3">
              {c.practiceTalk.map((line, i) => (
                <li key={i} className={cn("max-w-[85%]", i === 1 ? "self-end" : "self-start")}>
                  <span className="sr-only">{c.practiceWho[i === 1 ? 1 : 0]}: </span>
                  <p className={cn("rounded-2xl px-3.5 py-2 text-[15px] text-pretty", i === 1 ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-bl-md bg-muted")}>{line}</p>
                </li>
              ))}
            </ol>
            <figcaption className="mt-5 space-y-1.5 border-t border-border pt-4 text-sm">
              {c.practiceDone.map((d) => (
                <span key={d} className="flex items-center gap-2">
                  <Check className="size-4 shrink-0 text-safe" aria-hidden /> {d}
                </span>
              ))}
            </figcaption>
          </figure>
        </div>
      </section>

      <SampleGallery />

      <section id="who" className="scroll-mt-20 border-t border-border/70 bg-secondary/50">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
          <h2 className="font-display text-4xl tracking-tight">{c.whoTitle}</h2>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {c.audiences.map(([title, body], i) => {
              const Icon = AUDIENCE_ICONS[i];
              return (
                <div key={title} className="space-y-3">
                  <Icon className="size-6 text-brand" aria-hidden />
                  <h3 className="text-lg font-medium">{title}</h3>
                  <p className="text-sm text-muted-foreground text-pretty">{body}</p>
                </div>
              );
            })}
          </div>
          <div className="mt-14 flex flex-wrap items-center justify-between gap-6 rounded-xl border border-border bg-card p-6 sm:p-8">
            <div>
              <p className="font-display text-2xl tracking-tight">{c.ctaTitle}</p>
              <p className="mt-1 text-muted-foreground">{c.ctaSub}</p>
            </div>
            <Link href="/app" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5")}>
              {c.ctaBtn} <ArrowRight aria-hidden />
            </Link>
          </div>
        </div>
      </section>
      <Faq />
    </main>
  );
}
