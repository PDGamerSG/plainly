"use client";

import { useSyncExternalStore } from "react";
import type { Analysis } from "@/lib/analysis/types";

import type { DocStatus } from "@/lib/doc-progress";
import { readUiLang } from "@/lib/i18n";
export type { DocStatus };

export interface VaultEntry {
  id: string;
  savedAt: string;
  fileName?: string;
  text: string;
  analysis: Analysis;
  status?: DocStatus;
  /** The person's own notes: who they called, what was agreed. */
  notes?: string;
  /** Set when status or notes change, so backups keep the newer copy. */
  updatedAt?: string;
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

const SAVE_ERROR = {
  full: {
    en: "This browser's storage is full, so this was not saved. Your saved documents are safe. Back up your vault, remove some documents, then try again.",
    hi: "इस ब्राउज़र की जगह भर गई है, इसलिए यह सेव नहीं हुआ। पहले से सेव दस्तावेज़ सुरक्षित हैं। बैकअप लें, कुछ दस्तावेज़ हटाएँ और फिर कोशिश करें।",
  },
  blocked: {
    en: "This browser does not let Plainly store documents, so this was not saved. Check private browsing or site settings.",
    hi: "यह ब्राउज़र Plainly को दस्तावेज़ रखने नहीं दे रहा, इसलिए यह सेव नहीं हुआ। प्राइवेट ब्राउज़िंग या साइट सेटिंग देखें।",
  },
};

/** The vault could not be written. Whatever was stored before is still there. The message is ready to show. */
export class VaultSaveError extends Error {
  constructor(readonly reason: keyof typeof SAVE_ERROR) {
    super(SAVE_ERROR[reason][readUiLang()]);
    this.name = "VaultSaveError";
  }
}

const isQuota = (e: unknown) => e instanceof Error && (e.name === "QuotaExceededError" || e.name === "NS_ERROR_DOM_QUOTA_REACHED");

/** Writes the whole vault or nothing: a failed setItem keeps the old value. */
function persist(entries: VaultEntry[]) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(entries));
  } catch (e) {
    throw new VaultSaveError(isQuota(e) ? "full" : "blocked");
  }
  window.dispatchEvent(new Event("plainly:vault"));
}

/** Saves a document; throws VaultSaveError when the browser has no room. Pass the report's id to keep one address for the report and its saved copy. */
export function saveToVault(entry: Omit<VaultEntry, "id" | "savedAt"> & { id?: string }): VaultEntry {
  const entries = loadVault();
  const e: VaultEntry = { ...entry, id: entry.id ?? crypto.randomUUID(), savedAt: new Date().toISOString() };
  persist([e, ...entries.filter((x) => x.id !== e.id)]);
  return e;
}

/** Records progress on a saved document: its status and the person's notes. */
export function updateVaultEntry(id: string, patch: Partial<Pick<VaultEntry, "status" | "notes">>) {
  persist(loadVault().map((e) => (e.id === id ? { ...e, ...patch, updatedAt: new Date().toISOString() } : e)));
}

/** Swaps in a better analysis of the same document, keeping its status and notes. */
export function replaceVaultAnalysis(id: string, analysis: Analysis, text: string) {
  persist(loadVault().map((e) => (e.id === id ? { ...e, analysis, text } : e)));
}

export function removeFromVault(id: string) {
  persist(loadVault().filter((e) => e.id !== id));
}

export function clearVault() {
  persist([]);
}

/** Add entries from a backup, keeping the newer copy when an id exists in both. Returns how many were added or updated. */
export function mergeIntoVault(incoming: VaultEntry[]): number {
  const byId = new Map(loadVault().map((e) => [e.id, e]));
  let changed = 0;
  for (const e of incoming) {
    const cur = byId.get(e.id);
    if (!cur || (cur.updatedAt ?? cur.savedAt) < (e.updatedAt ?? e.savedAt)) {
      byId.set(e.id, e);
      changed++;
    }
  }
  persist([...byId.values()].sort((a, b) => b.savedAt.localeCompare(a.savedAt)));
  return changed;
}

const EMPTY_VAULT: VaultEntry[] = [];
let vaultCache: { raw: string | null; entries: VaultEntry[] } = { raw: null, entries: EMPTY_VAULT };

function subscribeVault(cb: () => void) {
  window.addEventListener("plainly:vault", cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener("plainly:vault", cb);
    window.removeEventListener("storage", cb);
  };
}

function vaultSnapshot(): VaultEntry[] {
  const raw = window.localStorage.getItem(KEY);
  if (raw !== vaultCache.raw) vaultCache = { raw, entries: loadVault() };
  return vaultCache.entries;
}

/** Saved documents, kept in step with saves, removals and other tabs. Empty while prerendering. */
export function useVault(): VaultEntry[] {
  return useSyncExternalStore(subscribeVault, vaultSnapshot, () => EMPTY_VAULT);
}
