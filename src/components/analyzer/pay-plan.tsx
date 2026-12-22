"use client";

import { useMemo, useState } from "react";
import { amountDue } from "@/lib/analysis/headline";
import { CalendarRange, Copy } from "lucide-react";
import { toast } from "sonner";
import { readNumber } from "@/lib/read-number";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { RadioToggle, RadioToggleItem } from "@/components/ui/radio-toggle";
import { cn } from "@/lib/utils";
import { formatMoney, todayIso, type Analysis } from "@/lib/analysis";
import { addDays, formatDate } from "@/lib/analysis/extract";
import { planPayments } from "@/lib/payplan";
import { useDate, useUiLang } from "@/lib/i18n";

const PP = {
  en: {
    title: "Plan your payments",
    balance: "Balance",
    apr: "Interest (APR %)",
    planBy: "Plan by",
    months: "Months",
    perMonth: "Per month",
    nMonths: "Number of months",
    monthly: "Monthly payment",
    pay: (m: string, n: number, d: string) => `Pay ${m} a month for ${n} months, done by ${d}.`,
    interest: (i: string, t: string) => `Interest adds ${i}, so you pay ${t} in total.`,
    noInterest: (t: string) => `No interest, so you pay ${t} in total.`,
    ask: "Ask for it in writing: copy a short proposal to send them.",
    copy: "Copy proposal",
    copied: "Proposal copied",
  },
  hi: {
    title: "किस्तों की योजना",
    balance: "बकाया",
    apr: "ब्याज (सालाना %)",
    planBy: "योजना",
    months: "महीने",
    perMonth: "हर महीने",
    nMonths: "महीनों की संख्या",
    monthly: "मासिक किस्त",
    pay: (m: string, n: number, d: string) => `हर महीने ${m}, ${n} महीने तक। ${d} तक पूरा।`,
    interest: (i: string, t: string) => `ब्याज ${i} जुड़ेगा, यानी कुल ${t} देने होंगे।`,
    noInterest: (t: string) => `कोई ब्याज नहीं, कुल ${t}।`,
    ask: "लिखित में माँगें: उन्हें भेजने के लिए छोटा प्रस्ताव (अंग्रेज़ी में) कॉपी करें।",
    copy: "प्रस्ताव कॉपी करें",
    copied: "प्रस्ताव कॉपी हो गया",
  },
};

/** The amount due and the rate the document mentions, if any. */
function defaults(a: Analysis) {
  const due = amountDue(a);
  const rate = a.money.find((m) => m.currency === "%" && /\b(apr|interest|annual|per annum|p\.a\.)\b/i.test(m.evidence.quote));
  return { due, apr: rate && rate.amount < 100 ? rate.amount : 0 };
}

export function PayPlan({ analysis }: { analysis: Analysis }) {
  const day = useDate();
  const L = PP[useUiLang()];
  const d = useMemo(() => defaults(analysis), [analysis]);
  const [balance, setBalance] = useState(d.due ? String(d.due.amount) : "");
  const [apr, setApr] = useState(String(d.apr));
  const [mode, setMode] = useState<"monthly" | "months">("months");
  const [value, setValue] = useState("6");
  const currency = d.due?.currency ?? "USD";
  const start = useMemo(() => addDays(todayIso(), 30).slice(0, 8) + "01", []);

  const owed = readNumber(balance) ?? 0;

  const plan = useMemo(() => {
    const v = readNumber(value) ?? 0;
    if (!(owed > 0) || !(v > 0)) return null;
    return planPayments({
      balance: owed,
      apr: readNumber(apr) ?? 0,
      ...(mode === "monthly" ? { monthly: v } : { months: Math.min(Math.round(v), 120) }),
      start,
    });
  }, [owed, apr, mode, value, start]);

  if (!d.due) return null;
  const money = (n: number) => formatMoney(n, currency);
  const max = plan?.balances.length ? owed : 1;

  const proposal =
    plan?.ok &&
    `I would like to set up a payment plan for the balance of ${money(owed)}. I can pay ${money(plan.monthly)} per month for ${plan.months} months, starting ${formatDate(start)}. Please confirm in writing that no further late fees will be added and that the account will not be sent to collections while I keep to this plan.`;

  return (
    <section className="space-y-3 rounded-xl border border-border bg-card p-4">
      <h3 className="flex items-center gap-2 font-medium">
        <CalendarRange className="size-4 text-brand" aria-hidden /> {L.title}
      </h3>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="space-y-1 text-sm">
          <span className="text-muted-foreground">{L.balance}</span>
          <Input inputMode="decimal" value={balance} onChange={(e) => setBalance(e.target.value)} className="bg-background font-mono" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-muted-foreground">{L.apr}</span>
          <Input inputMode="decimal" value={apr} onChange={(e) => setApr(e.target.value)} className="bg-background font-mono" />
        </label>
        <div className="space-y-1 text-sm">
          <RadioToggle
            value={mode}
            onValueChange={(m) => {
              setMode(m);
              setValue(m === "months" ? "6" : String(Math.ceil(owed / 6) || ""));
            }}
            className="flex gap-1 text-muted-foreground"
            aria-label={L.planBy}
          >
            {(["months", "monthly"] as const).map((m) => (
              <RadioToggleItem
                key={m}
                value={m}
                className={cn("rounded px-1.5", mode === m ? "bg-brand/10 text-foreground" : "hover:text-foreground")}
              >
                {m === "months" ? L.months : L.perMonth}
              </RadioToggleItem>
            ))}
          </RadioToggle>
          <Input inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} className="bg-background font-mono" aria-label={mode === "months" ? L.nMonths : L.monthly} />
        </div>
      </div>

      {plan && !plan.ok && <p className="rounded-md bg-risk-medium/10 p-2.5 text-sm text-pretty">{plan.problem}</p>}
      {plan?.ok && (
        <>
          <p className="text-[15px] text-pretty">
            <strong>{L.pay(money(plan.monthly), plan.months, day(plan.payoffDate))}</strong>{" "}
            {plan.totalInterest > 0 ? L.interest(money(plan.totalInterest), money(plan.totalPaid)) : L.noInterest(money(plan.totalPaid))}
          </p>
          <div className="flex h-14 items-end gap-px" aria-hidden>
            {plan.balances.slice(0, 120).map((b, i) => (
              <span key={i} className="flex-1 rounded-t-sm bg-brand/70" style={{ height: `${Math.max(3, (b / max) * 100)}%` }} />
            ))}
          </div>
          {proposal && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
              <p className="max-w-xl text-xs text-muted-foreground text-pretty">{L.ask}</p>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  navigator.clipboard.writeText(proposal);
                  toast.success(L.copied);
                }}
              >
                <Copy aria-hidden /> {L.copy}
              </Button>
            </div>
          )}
        </>
      )}
    </section>
  );
}
