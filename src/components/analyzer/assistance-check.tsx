"use client";

import { useState } from "react";
import { HandHeart } from "lucide-react";
import { readNumber } from "@/lib/read-number";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FPL_YEAR, assistanceTier, percentOfPoverty, povertyGuideline } from "@/lib/fpl";
import { useUiLang } from "@/lib/i18n";

const AC = {
  en: {
    title: "Could the hospital reduce or cancel this bill?",
    intro: "Nonprofit hospitals in the US must have a financial assistance policy. Many give free care to households at or below twice the poverty line, and discounts above that, but many patients are never told. Check where you stand; nothing you type leaves this page.",
    people: "People in your household",
    income: "Yearly household income (USD)",
    pct: (p: number, y: number, g: string, n: number) => `Your income is about ${p}% of the ${y} poverty guideline (${g} for ${n} ${n === 1 ? "person" : "people"}).`,
    free: "Many nonprofit hospitals give free care at this income. Apply for financial assistance before paying anything.",
    discount: "Many hospitals give discounted care at this income. Apply for financial assistance and ask for the discount schedule.",
    other: "You may still qualify if the bill is large compared with your income. Ask about hardship or catastrophic assistance.",
    letter: "Use the Reply letter tab and choose “Apply for hospital financial assistance” to ask for the policy and application.",
    note: "Each hospital sets its own limits. Guidelines shown are for the 48 contiguous states and DC; Alaska and Hawaii are higher.",
  },
  hi: {
    title: "क्या अस्पताल यह बिल कम या माफ़ कर सकता है?",
    intro: "अमेरिका के गैर-लाभकारी अस्पतालों के पास आर्थिक मदद की नीति होना ज़रूरी है। कई अस्पताल गरीबी रेखा के दोगुने तक की आय वाले परिवारों का इलाज मुफ़्त करते हैं और उससे ऊपर छूट देते हैं, पर कई मरीज़ों को बताया ही नहीं जाता। अपनी स्थिति देखें; आप जो लिखते हैं वह इस पेज से बाहर नहीं जाता।",
    people: "परिवार में लोग",
    income: "परिवार की सालाना आय (USD)",
    pct: (p: number, y: number, g: string, n: number) => `आपकी आय ${y} की गरीबी रेखा का लगभग ${p}% है (${n} लोगों के लिए ${g})।`,
    free: "इस आय पर कई गैर-लाभकारी अस्पताल मुफ़्त इलाज देते हैं। कुछ भी भरने से पहले आर्थिक मदद के लिए आवेदन करें।",
    discount: "इस आय पर कई अस्पताल छूट देते हैं। आर्थिक मदद के लिए आवेदन करें और छूट की सूची माँगें।",
    other: "अगर बिल आपकी आय के मुकाबले बड़ा है, तो फिर भी मदद मिल सकती है। कठिनाई या भारी खर्च वाली सहायता के बारे में पूछें।",
    letter: "“जवाबी चिट्ठी” टैब में “अस्पताल से आर्थिक मदद का आवेदन” चुनें और नीति व आवेदन माँगें।",
    note: "हर अस्पताल की अपनी सीमाएँ होती हैं। ये आँकड़े 48 राज्यों और DC के लिए हैं; अलास्का और हवाई में ज़्यादा हैं।",
  },
};

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

/** Rough check against US poverty guidelines for hospital financial assistance. Nothing leaves the browser. */
export function AssistanceCheck() {
  const L = AC[useUiLang()];
  const [size, setSize] = useState("2");
  const [income, setIncome] = useState("");
  const n = Math.max(1, Math.round(Number(size) || 1));
  const inc = readNumber(income);
  const pct = inc === null ? null : percentOfPoverty(inc, n);
  const tier = pct === null ? null : assistanceTier(pct);

  return (
    <section className="space-y-3 rounded-xl border border-brand/30 bg-brand/[0.04] p-4">
      <h3 className="flex items-center gap-2 font-medium">
        <HandHeart className="size-4 text-brand" aria-hidden /> {L.title}
      </h3>
      <p className="text-sm text-muted-foreground text-pretty">
        {L.intro}
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="text-muted-foreground">{L.people}</span>
          <Input inputMode="numeric" value={size} onChange={(e) => setSize(e.target.value)} className="bg-background font-mono" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-muted-foreground">{L.income}</span>
          <Input inputMode="decimal" value={income} onChange={(e) => setIncome(e.target.value)} placeholder="e.g. 38000" className="bg-background font-mono" />
        </label>
      </div>
      {pct !== null && tier && (
        <div
          className={cn(
            "rounded-lg p-3 text-sm text-pretty",
            tier === "free_likely" ? "bg-safe/10" : tier === "discount_likely" ? "bg-brand/10" : "bg-muted",
          )}
        >
          <p className="font-medium">
            {L.pct(pct, FPL_YEAR, usd(povertyGuideline(n)), n)}
          </p>
          <p className="mt-1">
            {tier === "free_likely"
              ? L.free
              : tier === "discount_likely"
                ? L.discount
                : L.other}
          </p>
          <p className="mt-1 text-muted-foreground">
            {L.letter}
          </p>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        {L.note}
      </p>
    </section>
  );
}
