"use client";

import { useState } from "react";
import { ArrowLeft, Lock, Scale, ShieldAlert, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { analyzeWithRules, formatMoney, redact } from "@/lib/analysis";
import { matchBillToEob, type BillMatch } from "@/lib/billmatch";
import { MATCH_SAMPLE } from "@/lib/compare-samples";
import { SideInput, type Side } from "./compare-view";
import { useUiLang } from "@/lib/i18n";

const MV = {
  en: {
    intro: "Your insurer's Explanation of Benefits says what you owe. Check that the bill from your doctor or hospital asks for the same.",
    bill: "Bill from the doctor or hospital",
    eob: "Insurance statement (EOB)",
    check: "Check the bill",
    sample: "Try a sample",
    local: "Runs entirely in your browser.",
    need: "Add both the bill and the insurance statement.",
    edit: "Edit documents",
    over: (d: string) => `The bill asks for ${d} more than your insurer says you owe.`,
    match: "The bill matches what your insurer says you owe.",
    under: "The bill asks for less than the insurance statement shows. Check for a later bill.",
    unknown: "We could not find both totals. Check the amounts below by hand.",
    asks: "Bill asks for", owes: "Insurer says you owe", diff: "Difference",
    means: "What this usually means",
    noPay: "The bill shows no insurance payment, but the insurer says it paid. The bill was probably sent before the claim was processed.",
    network: "The provider is in your network, so it agreed to accept the insurer's allowed amount. You should not be billed the difference.",
    dont: "Do not pay the bill yet. Call the billing office, quote your insurance statement, and ask for a corrected bill.",
    agree: "The totals agree. You can still ask about a payment plan or financial assistance.",
    lines: "Line by line", service: "Service", billed: "Billed", notOn: "not on statement",
    analyze: "Analyze the bill and draft a dispute letter",
    foot: "A rough check from the numbers on both documents. Out-of-network providers and some services can bill more; confirm with your insurer.",
  },
  hi: {
    intro: "बीमा कंपनी का विवरण (EOB) बताता है कि आपको कितना देना है। जाँचें कि डॉक्टर या अस्पताल का बिल भी उतना ही माँगता है।",
    bill: "डॉक्टर या अस्पताल का बिल",
    eob: "बीमा विवरण (EOB)",
    check: "बिल जाँचें",
    sample: "नमूना देखें",
    local: "सब कुछ आपके ब्राउज़र में ही होता है।",
    need: "बिल और बीमा विवरण, दोनों डालें।",
    edit: "दस्तावेज़ बदलें",
    over: (d: string) => `बिल आपसे बीमा कंपनी के बताए से ${d} ज़्यादा माँग रहा है।`,
    match: "बिल उतना ही माँगता है जितना बीमा कंपनी कहती है।",
    under: "बिल बीमा विवरण से कम माँगता है। बाद में आने वाले बिल पर नज़र रखें।",
    unknown: "दोनों कुल रकमें नहीं मिलीं। नीचे की रकमें खुद जाँचें।",
    asks: "बिल में माँगा गया", owes: "बीमा के अनुसार आपको देना है", diff: "अंतर",
    means: "इसका आम तौर पर मतलब",
    noPay: "बिल में बीमा का कोई भुगतान नहीं दिखता, पर बीमा कंपनी कहती है उसने भुगतान किया। शायद बिल दावा निपटने से पहले भेजा गया।",
    network: "यह डॉक्टर/अस्पताल आपके नेटवर्क में है, यानी उसने बीमा की तय रकम मानी है। आपसे बाकी का अंतर नहीं लिया जाना चाहिए।",
    dont: "अभी बिल न भरें। बिलिंग ऑफ़िस को फ़ोन करें, बीमा विवरण का हवाला दें और सुधरा हुआ बिल माँगें।",
    agree: "कुल रकमें मेल खाती हैं। आप फिर भी किस्तों या आर्थिक मदद के बारे में पूछ सकते हैं।",
    lines: "एक-एक सेवा", service: "सेवा", billed: "बिल में", notOn: "विवरण में नहीं",
    analyze: "बिल समझें और आपत्ति की चिट्ठी बनाएँ",
    foot: "दोनों दस्तावेज़ों की रकमों से मोटी जाँच। नेटवर्क से बाहर वाले डॉक्टर और कुछ सेवाएँ ज़्यादा ले सकती हैं; अपनी बीमा कंपनी से पुष्टि करें।",
  },
};
const useMV = () => MV[useUiLang()];

/** Compare a provider's bill with the insurer's Explanation of Benefits. */
export function MatchView() {
  const L = useMV();
  const [bill, setBill] = useState<Side>({ text: "", name: "" });
  const [eob, setEob] = useState<Side>({ text: "", name: "" });
  const [result, setResult] = useState<BillMatch | null>(null);

  const run = (b: Side, e: Side) => {
    if (b.text.trim().length < 40 || e.text.trim().length < 40) {
      toast.error(L.need);
      return;
    }
    const rb = redact(b.text);
    const re = redact(e.text);
    setResult(matchBillToEob(analyzeWithRules(rb.text), rb.text, analyzeWithRules(re.text), re.text));
    window.scrollTo({ top: 0 });
  };

  if (result) return <MatchResult m={result} onBack={() => setResult(null)} />;

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-14 sm:px-6">
      <p className="mx-auto max-w-xl text-center text-muted-foreground text-pretty">
        {L.intro}
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <SideInput label={L.bill} side={bill} onChange={setBill} />
        <SideInput label={L.eob} side={eob} onChange={setEob} />
      </div>
      <div className="mt-5 flex flex-col items-center gap-3">
        <div className="flex flex-wrap justify-center gap-2">
          <Button size="lg" onClick={() => run(bill, eob)}>
            <Scale aria-hidden /> {L.check}
          </Button>
          <Button
            size="lg"
            variant="outline"
            onClick={() => {
              const b = { text: MATCH_SAMPLE.bill.text, name: MATCH_SAMPLE.bill.name };
              const e = { text: MATCH_SAMPLE.eob.text, name: MATCH_SAMPLE.eob.name };
              setBill(b);
              setEob(e);
              run(b, e);
            }}
          >
            <Sparkles aria-hidden /> {L.sample}
          </Button>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="size-3" aria-hidden /> {L.local}
        </p>
      </div>
    </div>
  );
}

function MatchResult({ m, onBack }: { m: BillMatch; onBack: () => void }) {
  const L = useMV();
  const money = (n?: number) => (n === undefined ? "?" : formatMoney(n, m.currency));
  const headline =
    m.verdict === "overbilled"
      ? L.over(money(m.difference))
      : m.verdict === "matches"
        ? L.match
        : m.verdict === "underbilled"
          ? L.under
          : L.unknown;

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 pb-10 sm:px-6">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft aria-hidden /> {L.edit}
      </Button>
      <header className="space-y-4">
        <h2 className={cn("font-serif text-3xl leading-tight text-balance sm:text-4xl", m.verdict === "overbilled" && "text-risk-high")}>
          {headline}
        </h2>
        <dl className="flex flex-wrap gap-px overflow-hidden rounded-xl border border-border bg-border">
          <div className="min-w-[10rem] flex-1 bg-card px-4 py-3">
            <dt className="text-xs text-muted-foreground">{L.asks}</dt>
            <dd className="font-serif text-2xl">{money(m.billDue)}</dd>
          </div>
          <div className="min-w-[10rem] flex-1 bg-card px-4 py-3">
            <dt className="text-xs text-muted-foreground">{L.owes}</dt>
            <dd className="font-serif text-2xl">{money(m.eobOwe)}</dd>
          </div>
          {m.difference !== undefined && (
            <div className="min-w-[10rem] flex-1 bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">{L.diff}</dt>
              <dd className={cn("font-serif text-2xl", m.verdict === "overbilled" && "text-risk-high")}>{money(m.difference)}</dd>
            </div>
          )}
        </dl>
      </header>

      {(m.verdict === "overbilled" || m.missingInsurancePayment) && (
        <section className="space-y-2 rounded-xl border border-risk-high/30 bg-risk-high/[0.05] p-4 text-sm">
          <h3 className="flex items-center gap-2 font-medium">
            <ShieldAlert className="size-4 text-risk-high" aria-hidden /> {L.means}
          </h3>
          <ul className="list-disc space-y-1 pl-5 text-pretty">
            {m.missingInsurancePayment && (
              <li>{L.noPay}</li>
            )}
            {m.inNetwork && m.verdict === "overbilled" && (
              <li>{L.network}</li>
            )}
            <li>{L.dont}</li>
          </ul>
        </section>
      )}
      {m.verdict === "matches" && (
        <p className="flex items-center gap-2 rounded-xl border border-safe/30 bg-safe/[0.06] p-4 text-sm">
          <ShieldCheck className="size-4 text-safe" aria-hidden /> {L.agree}
        </p>
      )}

      {m.lines.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-serif text-2xl">{L.lines}</h3>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">{L.service}</th>
                  <th className="px-3 py-2 text-right font-medium">{L.billed}</th>
                  <th className="px-3 py-2 text-right font-medium">{L.owes}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card">
                {m.lines.map((l, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2">{l.label}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">{money(l.billed)}</td>
                    <td className={cn("px-3 py-2 text-right font-mono tabular-nums", l.youOwe !== undefined && l.billed !== undefined && l.billed > l.youOwe && "text-risk-high")}>
                      {l.youOwe === undefined ? L.notOn : money(l.youOwe)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <div className="flex flex-wrap gap-2">
        <Link href="/app" className={buttonVariants({ variant: "outline" })}>
          {L.analyze}
        </Link>
      </div>
      <p className="border-t border-border pt-4 text-xs text-muted-foreground">
        {L.foot}
      </p>
    </div>
  );
}
