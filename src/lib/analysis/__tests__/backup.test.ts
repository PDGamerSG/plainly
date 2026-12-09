import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "..";
import { getSample } from "@/lib/samples";
import { BackupError, createBackup, isLocked, readBackup } from "@/lib/client/backup";

const entry = () => {
  const r = redact(getSample("lease")!.text);
  return { id: "e1", savedAt: "2026-12-09T10:00:00.000Z", fileName: "lease.pdf", text: r.text, analysis: analyzeWithRules(r.text) };
};

describe("vault backups", () => {
  it("round-trips an open backup", async () => {
    const out = await readBackup(await createBackup([entry()]));
    expect(out[0].analysis.title).toBe(entry().analysis.title);
  });

  it("locks with a passphrase and refuses the wrong one", async () => {
    const text = await createBackup([entry()], "correct horse battery staple");
    expect(isLocked(text)).toBe(true);
    expect(text).not.toContain("MAPLE COURT");
    await expect(readBackup(text)).rejects.toMatchObject({ code: "needs_passphrase" });
    await expect(readBackup(text, "wrong")).rejects.toBeInstanceOf(BackupError);
    const out = await readBackup(text, "correct horse battery staple");
    expect(out).toHaveLength(1);
  }, 20_000);

  it("rejects files that are not backups", async () => {
    await expect(readBackup("{}")).rejects.toMatchObject({ code: "not_backup" });
    await expect(readBackup("not json")).rejects.toMatchObject({ code: "not_backup" });
  });
});
