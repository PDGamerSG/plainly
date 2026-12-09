"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "@/lib/boot-scripts";

export type ThemeMode = "dark" | "light";

const EVENT = "plainly:theme";

function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
}

const read = (): ThemeMode => (document.documentElement.classList.contains("dark") ? "dark" : "light");

/** Light is the default. The page root is outside React, so the theme lives on <html> and is read back from there. */
export function setThemeMode(mode: ThemeMode) {
  const root = document.documentElement;
  root.classList.toggle("dark", mode === "dark");
  root.style.colorScheme = mode;
  try {
    localStorage.setItem(THEME_KEY, mode);
  } catch {
    /* The theme is a preference; private windows may refuse storage. */
  }
  window.dispatchEvent(new Event(EVENT));
}

export function useThemeMode(): ThemeMode {
  return useSyncExternalStore(subscribe, read, () => "light");
}
