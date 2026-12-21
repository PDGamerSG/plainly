"use client";

import { useEffect, useRef, useState } from "react";
import { Check, CircleDashed, Flag, NotebookPen } from "lucide-react";
import { RadioToggle, RadioToggleItem } from "@/components/ui/radio-toggle";
import { cn } from "@/lib/utils";
import { updateVaultEntry, useVault, type DocStatus } from "@/lib/client/vault";
import { withVaultToast } from "@/lib/client/vault-toast";
import { useUiLang } from "@/lib/i18n";

const T = {
  en: {
    title: "Your progress",
    sub: "Mark where you are. Paid and done documents drop out of the overview's totals and to-do list.",
    status: { open: "Still open", paid: "Paid", disputed: "Disputed", done: "Done" },
    notes: "Notes",
    notesHint: "Who you spoke to, what was agreed, a reference number…",
    saved: "Saved on this device",
  },
  hi: {
    title: "आपकी प्रगति",
    sub: "बताएँ कि आप कहाँ तक पहुँचे। भुगतान हुए और पूरे दस्तावेज़ सारांश के कुल और काम की सूची से हट जाते हैं।",
    status: { open: "अभी बाकी", paid: "भुगतान हुआ", disputed: "आपत्ति की", done: "पूरा" },
    notes: "नोट्स",
    notesHint: "किससे बात हुई, क्या तय हुआ, रेफ़रेंस नंबर…",
    saved: "इसी डिवाइस पर सेव",
  },
};

const ICON = { open: CircleDashed, paid: Check, disputed: Flag, done: Check } as const;

/** Status and notes for a saved document. Shown only once the report is in the vault. */
export function DocTracking({ id }: { id: string }) {
  const L = T[useUiLang()];
  const entry = useVault().find((e) => e.id === id);
  const [notes, setNotes] = useState(entry?.notes ?? "");
  const [dirty, setDirty] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Save notes shortly after typing stops, and when leaving the page.
  useEffect(() => {
    if (!dirty) return;
    timer.current = setTimeout(() => {
      if (withVaultToast(() => updateVaultEntry(id, { notes }))) setDirty(false);
    }, 600);
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [notes, dirty, id]);

  if (!entry) return null;
  const status: DocStatus = entry.status ?? "open";

  return (
    <section aria-labelledby="tracking-h" className="rounded-2xl border border-border bg-card p-5 print:hidden">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 id="tracking-h" className="text-[15px] font-semibold tracking-tight">{L.title}</h2>
          <p className="mt-0.5 text-[13px] text-muted-foreground text-pretty">{L.sub}</p>
        </div>
        <RadioToggle value={status} onValueChange={(s) => withVaultToast(() => updateVaultEntry(id, { status: s }))} className="inline-flex flex-wrap rounded-lg border border-border bg-background p-0.5" aria-label={L.title}>
          {(["open", "paid", "disputed", "done"] as const).map((s) => {
            const Icon = ICON[s];
            return (
              <RadioToggleItem
                key={s}
                value={s}
                className={cn(
                  "inline-flex h-8 items-center gap-1.5 rounded-md px-2.5 text-[13px] transition-colors",
                  status === s ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
                )}
              >
                <Icon className="size-3.5" aria-hidden /> {L.status[s]}
              </RadioToggleItem>
            );
          })}
        </RadioToggle>
      </div>
      <label className="mt-4 block">
        <span className="mb-1.5 flex items-center gap-1.5 text-[13px] font-medium">
          <NotebookPen className="size-3.5 text-muted-foreground" aria-hidden /> {L.notes}
        </span>
        <textarea
          value={notes}
          onChange={(e) => {
            setNotes(e.target.value);
            setDirty(true);
          }}
          onBlur={() => {
            if (dirty) {
              if (withVaultToast(() => updateVaultEntry(id, { notes }))) setDirty(false);
            }
          }}
          placeholder={L.notesHint}
          maxLength={4000}
          rows={3}
          className="w-full resize-y rounded-lg border border-border bg-background px-3 py-2 text-sm outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30"
        />
      </label>
      {entry.updatedAt && !dirty && (
        <p className="mt-1.5 text-xs text-muted-foreground">
          {L.saved} · {new Date(entry.updatedAt).toLocaleString(undefined, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}
        </p>
      )}
    </section>
  );
}
