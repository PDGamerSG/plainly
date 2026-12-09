"use client";

import Link from "next/link";
import { Logo } from "./logo";
import { useUiLang } from "@/lib/i18n";

const COPY = {
  en: {
    note: "Plainly explains documents. It is not a lawyer, doctor or financial adviser. For decisions with serious consequences, check with a qualified professional.",
    product: "Product",
    analyze: "Analyze a document",
    compare: "Compare or check a bill",
    scams: "Scams to know about",
    guides: "Step-by-step guides",
    vault: "Deadline vault",
    api: "API and widget for teams",
    trust: "Trust",
    privacy: "How your data is handled",
    source: "Source code",
  },
  hi: {
    note: "Plainly दस्तावेज़ समझाता है। यह वकील, डॉक्टर या वित्तीय सलाहकार नहीं है। गंभीर नतीजों वाले फ़ैसलों से पहले किसी जानकार से सलाह लें।",
    product: "सेवाएँ",
    analyze: "दस्तावेज़ समझें",
    compare: "तुलना या बिल जाँच",
    scams: "इन धोखों को पहचानें",
    guides: "कदम-दर-कदम मार्गदर्शन",
    vault: "मेरे दस्तावेज़ और तारीखें",
    api: "संस्थाओं के लिए API और बटन",
    trust: "भरोसा",
    privacy: "आपकी जानकारी कैसे सँभाली जाती है",
    source: "सोर्स कोड",
  },
};

export function SiteFooter() {
  const c = COPY[useUiLang()];
  return (
    <footer className="mt-auto border-t border-border/70 print:hidden">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 text-sm sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
        <div className="space-y-3">
          <Logo />
          <p className="max-w-sm text-muted-foreground">{c.note}</p>
        </div>
        <div className="space-y-2">
          <p className="font-medium">{c.product}</p>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link className="hover:text-foreground" href="/app">{c.analyze}</Link></li>
            <li><Link className="hover:text-foreground" href="/compare">{c.compare}</Link></li>
            <li><Link className="hover:text-foreground" href="/scams">{c.scams}</Link></li>
            <li><Link className="hover:text-foreground" href="/guides">{c.guides}</Link></li>
            <li><Link className="hover:text-foreground" href="/vault">{c.vault}</Link></li>
            <li><Link className="hover:text-foreground" href="/developers">{c.api}</Link></li>
          </ul>
        </div>
        <div className="space-y-2">
          <p className="font-medium">{c.trust}</p>
          <ul className="space-y-1.5 text-muted-foreground">
            <li><Link className="hover:text-foreground" href="/privacy">{c.privacy}</Link></li>
            <li><a className="hover:text-foreground" href="https://github.com/PDGamerSG/plainly">{c.source}</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}
