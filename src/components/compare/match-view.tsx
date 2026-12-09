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

/** Compare a provider's bill with the insurer's Explanation of Benefits. */
export function MatchView() {
  const [bill, setBill] = useState<Side>({ text: "", name: "" });
  const [eob, setEob] = useState<Side>({ text: "", name: "" });
  const [result, setResult] = useState<BillMatch | null>(null);

  const run = (b: Side, e: Side) => {
    if (b.text.trim().length < 40 || e.text.trim().length < 40) {
      toast.error("Add both the bill and the insurance statement.");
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
        Your insurer&apos;s Explanation of Benefits says what you owe. Check that the bill from your doctor or hospital asks for the same.
      </p>
      <div className="mt-6 grid gap-4 md:grid-cols-2">
        <SideInput label="Bill from the doctor or hospital" side={bill} onChange={setBill} />
        <SideInput label="Insurance statement (EOB)" side={eob} onChange={setEob} />
      </div>
      <div className="mt-5 flex flex-col items-center gap-3">
        <div className="flex flex-wrap justify-center gap-2">
          <Button size="lg" onClick={() => run(bill, eob)}>
            <Scale aria-hidden /> Check the bill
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
            <Sparkles aria-hidden /> Try a sample
          </Button>
        </div>
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Lock className="size-3" aria-hidden /> Runs entirely in your browser.
        </p>
      </div>
    </div>
  );
}

function MatchResult({ m, onBack }: { m: BillMatch; onBack: () => void }) {
  const money = (n?: number) => (n === undefined ? "?" : formatMoney(n, m.currency));
  const headline =
    m.verdict === "overbilled"
      ? `The bill asks for ${money(m.difference)} more than your insurer says you owe.`
      : m.verdict === "matches"
        ? "The bill matches what your insurer says you owe."
        : m.verdict === "underbilled"
          ? "The bill asks for less than the insurance statement shows. Check for a later bill."
          : "We could not find both totals. Check the amounts below by hand.";

  return (
    <div className="mx-auto w-full max-w-4xl space-y-8 px-4 pb-10 sm:px-6">
      <Button variant="ghost" size="sm" onClick={onBack}>
        <ArrowLeft aria-hidden /> Edit documents
      </Button>
      <header className="space-y-4">
        <h2 className={cn("font-serif text-3xl leading-tight text-balance sm:text-4xl", m.verdict === "overbilled" && "text-risk-high")}>
          {headline}
        </h2>
        <dl className="flex flex-wrap gap-px overflow-hidden rounded-xl border border-border bg-border">
          <div className="min-w-[10rem] flex-1 bg-card px-4 py-3">
            <dt className="text-xs text-muted-foreground">Bill asks for</dt>
            <dd className="font-serif text-2xl">{money(m.billDue)}</dd>
          </div>
          <div className="min-w-[10rem] flex-1 bg-card px-4 py-3">
            <dt className="text-xs text-muted-foreground">Insurer says you owe</dt>
            <dd className="font-serif text-2xl">{money(m.eobOwe)}</dd>
          </div>
          {m.difference !== undefined && (
            <div className="min-w-[10rem] flex-1 bg-card px-4 py-3">
              <dt className="text-xs text-muted-foreground">Difference</dt>
              <dd className={cn("font-serif text-2xl", m.verdict === "overbilled" && "text-risk-high")}>{money(m.difference)}</dd>
            </div>
          )}
        </dl>
      </header>

      {(m.verdict === "overbilled" || m.missingInsurancePayment) && (
        <section className="space-y-2 rounded-xl border border-risk-high/30 bg-risk-high/[0.05] p-4 text-sm">
          <h3 className="flex items-center gap-2 font-medium">
            <ShieldAlert className="size-4 text-risk-high" aria-hidden /> What this usually means
          </h3>
          <ul className="list-disc space-y-1 pl-5 text-pretty">
            {m.missingInsurancePayment && (
              <li>The bill shows no insurance payment, but the insurer says it paid. The bill was probably sent before the claim was processed.</li>
            )}
            {m.inNetwork && m.verdict === "overbilled" && (
              <li>The provider is in your network, so it agreed to accept the insurer&apos;s allowed amount. You should not be billed the difference.</li>
            )}
            <li>Do not pay the bill yet. Call the billing office, quote your insurance statement, and ask for a corrected bill.</li>
          </ul>
        </section>
      )}
      {m.verdict === "matches" && (
        <p className="flex items-center gap-2 rounded-xl border border-safe/30 bg-safe/[0.06] p-4 text-sm">
          <ShieldCheck className="size-4 text-safe" aria-hidden /> The totals agree. You can still ask about a payment plan or financial assistance.
        </p>
      )}

      {m.lines.length > 0 && (
        <section className="space-y-3">
          <h3 className="font-serif text-2xl">Line by line</h3>
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <thead className="bg-muted/60 text-left text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 font-medium">Service</th>
                  <th className="px-3 py-2 text-right font-medium">Billed</th>
                  <th className="px-3 py-2 text-right font-medium">Insurer says you owe</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border bg-card">
                {m.lines.map((l, i) => (
                  <tr key={i}>
                    <td className="px-3 py-2">{l.label}</td>
                    <td className="px-3 py-2 text-right font-mono tabular-nums">{money(l.billed)}</td>
                    <td className={cn("px-3 py-2 text-right font-mono tabular-nums", l.youOwe !== undefined && l.billed !== undefined && l.billed > l.youOwe && "text-risk-high")}>
                      {l.youOwe === undefined ? "not on statement" : money(l.youOwe)}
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
          Analyze the bill and draft a dispute letter
        </Link>
      </div>
      <p className="border-t border-border pt-4 text-xs text-muted-foreground">
        A rough check from the numbers on both documents. Out-of-network providers and some services can bill more; confirm with your insurer.
      </p>
    </div>
  );
}
