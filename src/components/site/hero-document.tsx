import { AlertTriangle, CalendarClock, CircleDollarSign } from "lucide-react";

/**
 * Static illustration of an annotated document for the landing hero.
 * Fictional provider and amounts.
 */
export function HeroDocument() {
  return (
    <div className="relative mx-auto mt-6 w-full max-w-md px-2 sm:mt-0 sm:px-0" aria-hidden>
      <div className="paper relative rotate-[-1.2deg] rounded-xl border border-border p-7 shadow-[0_1px_0_#0000000a,0_24px_48px_-24px_#1c1b1840]">
        <div className="flex items-start justify-between">
          <div>
            <p className="font-serif text-lg">Riverside Community Hospital</p>
            <p className="text-xs text-muted-foreground">Statement of account · Patient #•••••42</p>
          </div>
          <p className="rounded bg-muted px-2 py-0.5 font-mono text-[10px] text-muted-foreground">PAGE 1/3</p>
        </div>
        <div className="mt-6 space-y-[11px] text-[13px] leading-[17px]">
          <p>Emergency dept. visit, level 4 ........ $1,840.00</p>
          <p>
            <span className="mark">CT scan, head w/o contrast ....... $2,310.00</span>
          </p>
          <p>
            <span className="mark">CT scan, head w/o contrast ....... $2,310.00</span>
          </p>
          <p>Lab panel, comprehensive ................. $412.00</p>
          <p className="text-muted-foreground">Insurance adjustment ....................... -$3,104.00</p>
          <p className="pt-1 font-medium">
            Amount due: <span className="mark">$3,768.00 by March 14</span>
          </p>
          <p className="text-muted-foreground">
            Balances unpaid after 90 days <span className="mark">may be referred to collections</span>.
          </p>
        </div>
      </div>

      <div className="absolute -top-10 right-0 w-56 animate-in fade-in slide-in-from-bottom-2 rounded-lg border border-border bg-card p-3 text-xs shadow-lg duration-500 sm:-right-10">
        <p className="flex items-center gap-1.5 font-medium text-risk-high">
          <AlertTriangle className="size-3.5" /> Possible duplicate charge
        </p>
        <p className="mt-1 text-muted-foreground">CT scan billed twice on the same day. Ask for an itemized bill.</p>
      </div>

      <div className="absolute top-1/2 left-0 hidden w-48 animate-in fade-in slide-in-from-bottom-2 rounded-lg border border-border bg-card p-3 text-xs shadow-lg delay-150 duration-500 fill-mode-both sm:-left-12 sm:block">
        <p className="flex items-center gap-1.5 font-medium text-primary">
          <CircleDollarSign className="size-3.5" /> You may owe $1,458
        </p>
        <p className="mt-1 text-muted-foreground">If the duplicate is removed.</p>
      </div>

      <div className="absolute -bottom-8 right-2 w-52 sm:right-6 animate-in fade-in slide-in-from-bottom-2 rounded-lg border border-border bg-card p-3 text-xs shadow-lg delay-300 duration-500 fill-mode-both">
        <p className="flex items-center gap-1.5 font-medium">
          <CalendarClock className="size-3.5 text-risk-medium" /> Due March 14
        </p>
        <p className="mt-1 text-muted-foreground">Added to your calendar with a reminder 5 days before.</p>
      </div>
    </div>
  );
}
