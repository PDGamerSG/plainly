"use client";

import { useState } from "react";
import { HandHeart } from "lucide-react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { FPL_YEAR, assistanceTier, percentOfPoverty, povertyGuideline } from "@/lib/fpl";

const usd = (n: number) => new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(n);

/** Rough check against US poverty guidelines for hospital financial assistance. Nothing leaves the browser. */
export function AssistanceCheck() {
  const [size, setSize] = useState("2");
  const [income, setIncome] = useState("");
  const n = Math.max(1, Math.round(Number(size) || 1));
  const inc = Number(income.replace(/[,$\s]/g, ""));
  const pct = inc > 0 ? percentOfPoverty(inc, n) : null;
  const tier = pct === null ? null : assistanceTier(pct);

  return (
    <section className="space-y-3 rounded-xl border border-primary/30 bg-primary/[0.04] p-4">
      <h3 className="flex items-center gap-2 font-medium">
        <HandHeart className="size-4 text-primary" aria-hidden /> Could the hospital reduce or cancel this bill?
      </h3>
      <p className="text-sm text-muted-foreground text-pretty">
        Nonprofit hospitals in the US must have a financial assistance policy. Many give free care to households at or below twice the
        poverty line, and discounts above that, but many patients are never told. Check where you stand; nothing you type leaves this page.
      </p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-sm">
          <span className="text-muted-foreground">People in your household</span>
          <Input inputMode="numeric" value={size} onChange={(e) => setSize(e.target.value)} className="bg-background font-mono" />
        </label>
        <label className="space-y-1 text-sm">
          <span className="text-muted-foreground">Yearly household income (USD)</span>
          <Input inputMode="decimal" value={income} onChange={(e) => setIncome(e.target.value)} placeholder="e.g. 38000" className="bg-background font-mono" />
        </label>
      </div>
      {pct !== null && tier && (
        <div
          className={cn(
            "rounded-lg p-3 text-sm text-pretty",
            tier === "free_likely" ? "bg-safe/10" : tier === "discount_likely" ? "bg-primary/10" : "bg-muted",
          )}
        >
          <p className="font-medium">
            Your income is about {pct}% of the {FPL_YEAR} poverty guideline ({usd(povertyGuideline(n))} for {n} {n === 1 ? "person" : "people"}).
          </p>
          <p className="mt-1">
            {tier === "free_likely"
              ? "Many nonprofit hospitals give free care at this income. Apply for financial assistance before paying anything."
              : tier === "discount_likely"
                ? "Many hospitals give discounted care at this income. Apply for financial assistance and ask for the discount schedule."
                : "You may still qualify if the bill is large compared with your income. Ask about hardship or catastrophic assistance."}
          </p>
          <p className="mt-1 text-muted-foreground">
            Use the Reply letter tab and choose &ldquo;Apply for hospital financial assistance&rdquo; to ask for the policy and application.
          </p>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        Each hospital sets its own limits. Guidelines shown are for the 48 contiguous states and DC; Alaska and Hawaii are higher.
      </p>
    </section>
  );
}
