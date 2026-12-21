"use client";

import { useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Phone, Target } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeading } from "@/components/app-shell/app-sidebar";
import { analyzeWithRules, redact, todayIso } from "@/lib/analysis";
import { SAMPLES, SAMPLE_HI, sampleText } from "@/lib/samples";
import { cn } from "@/lib/utils";
import { useUiLang } from "@/lib/i18n";
import { Drill } from "./drill";
import { Rehearsal } from "./rehearsal";

const COPY = {
  en: {
    kicker: "Practice",
    title: "Get it wrong here, not on the real one",
    intro: "Spot scams among genuine messages, or rehearse a difficult phone call before you make it. No score is kept, and nothing here reaches a real company.",
    drill: "Real or scam?",
    call: "Rehearse a call",
    pick: "Who are you calling?",
    own: "Have your own bill or letter? Open it in Plainly, then choose Rehearse the call in its report.",
    study: "Why practice? In a study of 712 adults, interactive practice made people better at telling scam emails from real ones. Reading written tips made no difference.",
    source: "Robb and Wendel, 2021",
  },
  hi: {
    kicker: "अभ्यास",
    title: "गलती यहाँ कर लें, असली में नहीं",
    intro: "असली मैसेजों के बीच धोखे पहचानें, या मुश्किल फ़ोन कॉल का पहले अभ्यास करें। कोई स्कोर नहीं रखा जाता, और यहाँ की कोई बात किसी असली कंपनी तक नहीं जाती।",
    drill: "असली या धोखा?",
    call: "कॉल का अभ्यास",
    pick: "आप किसे फ़ोन कर रहे हैं?",
    own: "अपना बिल या चिट्ठी है? उसे Plainly में खोलें, फिर रिपोर्ट में कॉल का अभ्यास चुनें।",
    study: "अभ्यास क्यों? 712 वयस्कों के एक अध्ययन में अभ्यास करने वाले धोखे वाले और असली ईमेल बेहतर पहचान पाए। सिर्फ़ लिखी सलाह पढ़ने से कोई फ़र्क नहीं पड़ा।",
    source: "Robb और Wendel, 2021",
  },
};

const CALLS = ["medical-bill", "insurance-eob", "lease", "gym-contract", "kyc-sms"];

export function PracticeView() {
  const lang = useUiLang();
  const c = COPY[lang];
  const tab = useSearchParams().get("tab") === "call" ? "call" : "drill";

  return (
    <div>
      <PageHeading kicker={c.kicker} icon={Target} title={c.title} subtitle={c.intro} />
      <Tabs key={tab} defaultValue={tab}>
        <TabsList className="h-auto! max-w-full flex-wrap p-1">
          <TabsTrigger value="drill" className="min-h-8 px-3 sm:px-4">
            <Target aria-hidden /> {c.drill}
          </TabsTrigger>
          <TabsTrigger value="call" className="min-h-8 px-3 sm:px-4">
            <Phone aria-hidden /> {c.call}
          </TabsTrigger>
        </TabsList>
        <TabsContent value="drill" className="mt-4 text-base">
          <Drill />
        </TabsContent>
        <TabsContent value="call" className="mt-4 text-base">
          <CallTab />
        </TabsContent>
      </Tabs>
      <p className="mt-8 max-w-prose text-sm text-pretty text-muted-foreground">
        {c.study}{" "}
        <a
          className="underline underline-offset-2 hover:text-foreground"
          href="https://rdrc.wisc.edu/files/working-papers/WI21-03_Robb-Wendel_Final-Report_9.20.21-(1).pdf"
          target="_blank"
          rel="noreferrer"
        >
          {c.source}
        </a>
      </p>
    </div>
  );
}

/** Mounted only when its tab opens: the rules read today's date, which a prerendered page must not do. */
function CallTab() {
  const lang = useUiLang();
  const c = COPY[lang];
  const [id, setId] = useState(CALLS[0]);
  const analysis = useMemo(() => analyzeWithRules(redact(sampleText(SAMPLES.find((s) => s.id === id)!, todayIso())).text), [id]);
  return (
    <>
      <fieldset>
        <legend className="text-sm font-medium">{c.pick}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {CALLS.map((x) => {
            const s = SAMPLES.find((y) => y.id === x)!;
            return (
              <label
                key={x}
                className={cn(
                  "cursor-pointer rounded-lg border px-3 py-2 text-sm transition-colors has-focus-visible:ring-3 has-focus-visible:ring-ring/50",
                  id === x ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-input hover:bg-accent",
                )}
              >
                <input type="radio" name="practice-call" value={x} checked={id === x} onChange={() => setId(x)} className="sr-only" />
                {lang === "hi" ? (SAMPLE_HI[x]?.title ?? s.title) : s.title}
              </label>
            );
          })}
        </div>
      </fieldset>
      <div className="mt-4">
        <Rehearsal key={id} analysis={analysis} />
      </div>
      <p className="mt-3 text-sm text-muted-foreground">{c.own}</p>
    </>
  );
}
