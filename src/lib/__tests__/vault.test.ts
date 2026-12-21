import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { getSample } from "@/lib/samples";
import { createBackup, readBackup } from "@/lib/client/backup";
import { VaultSaveError, loadVault, mergeIntoVault, saveToVault, updateVaultEntry, type VaultEntry } from "@/lib/client/vault";
import { summarizeDoc, totalAsked } from "@/lib/doc-progress";

const NOW = new Date("2026-12-09T12:00:00Z");
const analyze = (id: string) => analyzeWithRules(redact(getSample(id)!.text).text, { now: NOW });
const entry = (id: string, more: Partial<VaultEntry> = {}): VaultEntry => ({
  id,
  savedAt: "2026-12-09T10:00:00.000Z",
  text: "masked text",
  analysis: analyze("medical-bill"),
  ...more,
});

/** localStorage that refuses to hold more than `limit` characters, like a browser at its quota. */
function fakeStorage(limit = Infinity) {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      if (v.length > limit) throw new DOMException("full", "QuotaExceededError");
      data.set(k, v);
    },
    removeItem: (k: string) => void data.delete(k),
  };
}
function stubBrowser(limit?: number) {
  const localStorage = fakeStorage(limit);
  vi.stubGlobal("localStorage", localStorage);
  vi.stubGlobal("window", { localStorage, dispatchEvent: () => true });
}

beforeEach(() => stubBrowser());
afterEach(() => vi.unstubAllGlobals());

describe("backups keep progress", () => {
  it.each([undefined, "a long passphrase"])("restores status, notes and updatedAt (passphrase: %s)", async (pass) => {
    const paid = entry("a", { status: "paid", notes: "Called on Monday, ref 4471", updatedAt: "2026-12-10T09:00:00.000Z" });
    const [out] = await readBackup(await createBackup([paid], pass), pass);
    expect(out).toMatchObject({ status: "paid", notes: "Called on Monday, ref 4471", updatedAt: "2026-12-10T09:00:00.000Z" });
    mergeIntoVault([out]);
    expect(loadVault()[0].status).toBe("paid");
  }, 20_000);

  it("still reads older backups, and drops only a bad status", async () => {
    expect(await readBackup(await createBackup([entry("old")]))).toHaveLength(1);
    const odd = { ...entry("odd"), status: "archived", notes: "keep me" } as unknown as VaultEntry;
    const [out] = await readBackup(await createBackup([odd]));
    expect(out.status).toBeUndefined();
    expect(out.notes).toBe("keep me");
  });
});

describe("a full browser", () => {
  it("says so and keeps every saved document", () => {
    const size = JSON.stringify([entry("first")]).length;
    stubBrowser(size + 200);
    saveToVault({ id: "first", text: "masked text", analysis: analyze("medical-bill") });
    expect(() => saveToVault({ id: "second", text: "masked text", analysis: analyze("lease") })).toThrow(VaultSaveError);
    expect(() => mergeIntoVault([entry("third")])).toThrow(/storage is full/);
    expect(() => updateVaultEntry("first", { notes: "x".repeat(4000) })).toThrow(VaultSaveError);
    expect(loadVault().map((e) => e.id)).toEqual(["first"]);
  });

  it("does not drop the oldest document to make room for the 101st", () => {
    const analysis = analyze("kyc-sms");
    for (let i = 0; i < 101; i++) saveToVault({ id: `d${i}`, text: "t", analysis });
    expect(loadVault()).toHaveLength(101);
    expect(loadVault().at(-1)!.id).toBe("d0");
  });
});

describe("total asked for", () => {
  it("leaves out paid, done and scam documents", () => {
    const sum = (id: string, status?: VaultEntry["status"]) => summarizeDoc(analyze(id), status, "2026-12-09");
    const open = sum("medical-bill");
    expect(open.due).toBeDefined();
    expect(totalAsked([open])).toEqual({ totals: [[open.due!.currency, open.due!.amount]], docs: 1 });
    expect(totalAsked([open, sum("medical-bill", "paid"), sum("medical-bill", "done"), sum("kyc-sms")]).docs).toBe(1);
    expect(totalAsked([sum("medical-bill", "paid")])).toEqual({ totals: [], docs: 0 });
    expect(totalAsked([open, sum("medical-bill", "disputed")]).totals[0][1]).toBe(open.due!.amount * 2);
  });
});
