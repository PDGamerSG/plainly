"use client";

import { useSyncExternalStore } from "react";
import { TEXT_SIZE_KEY as KEY } from "@/lib/boot-scripts";
import { RadioToggle, RadioToggleItem } from "@/components/ui/radio-toggle";
import { cn } from "@/lib/utils";

const SIZES = [
  { id: "100", label: "A", title: "Normal text" },
  { id: "112.5", label: "A", title: "Larger text" },
  { id: "125", label: "A", title: "Largest text" },
] as const;


function subscribe(cb: () => void) {
  window.addEventListener("plainly:textsize", cb);
  return () => window.removeEventListener("plainly:textsize", cb);
}
const read = () => localStorage.getItem(KEY) ?? "100";

/** Outside the component: it changes the page root, which React does not own. */
function applyTextSize(id: string) {
  localStorage.setItem(KEY, id);
  document.documentElement.style.fontSize = id === "100" ? "" : `${id}%`;
  window.dispatchEvent(new Event("plainly:textsize"));
}

export function TextSize({ className }: { className?: string }) {
  const current = useSyncExternalStore(subscribe, read, () => "100");
  return (
    <RadioToggle value={current} onValueChange={applyTextSize} className={cn("inline-flex items-end rounded-lg border border-border bg-background p-0.5", className)} aria-label="Text size">
      {SIZES.map((s, i) => (
        <RadioToggleItem
          key={s.id}
          value={s.id}
          title={s.title}
          aria-label={s.title}
          className={cn(
            "grid h-7 w-7 place-items-center rounded-md font-display leading-none transition-colors",
            ["text-xs", "text-sm", "text-base"][i],
            current === s.id ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {s.label}
        </RadioToggleItem>
      ))}
    </RadioToggle>
  );
}
