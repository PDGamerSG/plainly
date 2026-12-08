"use client";

import type { Analysis } from "@/lib/analysis/types";

export interface VaultEntry {
  id: string;
  savedAt: string;
  fileName?: string;
  text: string;
  analysis: Analysis;
}

const KEY = "plainly.vault.v1";

export function loadVault(): VaultEntry[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as VaultEntry[]) : [];
  } catch {
    return [];
  }
}

function persist(entries: VaultEntry[]) {
  window.localStorage.setItem(KEY, JSON.stringify(entries));
  window.dispatchEvent(new Event("plainly:vault"));
}

export function saveToVault(entry: Omit<VaultEntry, "id" | "savedAt">): VaultEntry {
  const entries = loadVault();
  const e: VaultEntry = { ...entry, id: crypto.randomUUID(), savedAt: new Date().toISOString() };
  persist([e, ...entries].slice(0, 100));
  return e;
}

export function removeFromVault(id: string) {
  persist(loadVault().filter((e) => e.id !== id));
}

export function clearVault() {
  persist([]);
}
