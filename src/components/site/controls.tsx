"use client";

import { Moon, Sun } from "lucide-react";
import { RadioToggle, RadioToggleItem } from "@/components/ui/radio-toggle";
import { cn } from "@/lib/utils";
import { setUiLang, useUiLang } from "@/lib/i18n";
import { setThemeMode, useThemeMode } from "@/lib/theme";

/** English / Hindi switch for the interface language. */
export function LangSwitch({ className }: { className?: string }) {
  const lang = useUiLang();
  return (
    <RadioToggle value={lang} onValueChange={setUiLang} className={cn("inline-flex rounded-lg border border-border bg-card p-0.5 text-xs", className)} aria-label="Language / भाषा">
      {(
        [
          ["en", "EN", "English"],
          ["hi", "हि", "हिन्दी"],
        ] as const
      ).map(([code, short, name]) => (
        <RadioToggleItem
          key={code}
          value={code}
          aria-label={name}
          title={name}
          className={cn(
            "grid h-7 min-w-7 place-items-center rounded-md px-1.5 font-medium transition-colors",
            lang === code ? "bg-foreground text-background" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {short}
        </RadioToggleItem>
      ))}
    </RadioToggle>
  );
}

/** Light is the default; the choice is remembered on this device. */
export function ThemeToggle({ className }: { className?: string }) {
  const mode = useThemeMode();
  const next = mode === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => setThemeMode(next)}
      aria-label={mode === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      title={mode === "dark" ? "Light mode" : "Dark mode"}
      className={cn(
        "grid size-9 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
        className,
      )}
    >
      {mode === "dark" ? <Sun className="size-[17px]" aria-hidden /> : <Moon className="size-[17px]" aria-hidden />}
    </button>
  );
}
