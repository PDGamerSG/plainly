"use client";

import { useRef, useState } from "react";
import { DownloadCloud, KeyRound, Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BackupError, createBackup, isLocked, readBackup } from "@/lib/client/backup";
import { mergeIntoVault, type VaultEntry } from "@/lib/client/vault";
import { downloadFile } from "@/lib/ics";

/** Back up the vault to a file (optionally locked) and restore it on another device. */
export function BackupControls({ entries }: { entries: VaultEntry[] }) {
  const [mode, setMode] = useState<"backup" | "restore" | null>(null);
  const [pass, setPass] = useState("");
  const [pass2, setPass2] = useState("");
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const close = () => {
    setMode(null);
    setPass("");
    setPass2("");
    setPending(null);
  };

  const doBackup = async () => {
    if (pass && pass !== pass2) return toast.error("The two passphrases do not match.");
    setBusy(true);
    try {
      const text = await createBackup(entries, pass || undefined);
      downloadFile(`plainly-vault-${new Date().toISOString().slice(0, 10)}.json`, text, "application/json");
      toast.success(pass ? "Locked backup downloaded. Keep the passphrase safe: it cannot be recovered." : "Backup downloaded.");
      close();
    } finally {
      setBusy(false);
    }
  };

  const restore = async (text: string, passphrase?: string) => {
    setBusy(true);
    try {
      const incoming = await readBackup(text, passphrase);
      const n = mergeIntoVault(incoming);
      toast.success(n ? `Restored ${n} ${n === 1 ? "document" : "documents"}.` : "Everything in this backup is already in your vault.");
      close();
    } catch (e) {
      if (e instanceof BackupError && e.code === "needs_passphrase") {
        setPending(text);
        setMode("restore");
      } else toast.error(e instanceof Error ? e.message : "Could not read that backup.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="outline" onClick={() => setMode("backup")} disabled={!entries.length}>
        <DownloadCloud aria-hidden /> Back up
      </Button>
      <Button variant="outline" onClick={() => fileRef.current?.click()}>
        <UploadCloud aria-hidden /> Restore
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label="Choose a Plainly backup file"
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (f.size > 20 * 1024 * 1024) return toast.error("That file is too large to be a Plainly backup.");
          const text = await f.text();
          if (isLocked(text)) {
            setPending(text);
            setMode("restore");
          } else void restore(text);
        }}
      />

      <Dialog open={mode !== null} onOpenChange={(open) => !open && close()}>
        <DialogContent>
          {mode === "backup" ? (
            <>
              <DialogHeader>
                <DialogTitle>Back up your vault</DialogTitle>
                <DialogDescription>
                  Saves {entries.length} {entries.length === 1 ? "document" : "documents"} to a file you keep. Add a passphrase to lock it; without
                  one, anyone with the file can read it.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <Input type="password" autoComplete="new-password" placeholder="Passphrase (optional)" value={pass} onChange={(e) => setPass(e.target.value)} />
                {pass && (
                  <Input type="password" autoComplete="new-password" placeholder="Repeat passphrase" value={pass2} onChange={(e) => setPass2(e.target.value)} />
                )}
              </div>
              <DialogFooter>
                <Button onClick={doBackup} disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" aria-hidden /> : pass ? <KeyRound aria-hidden /> : <DownloadCloud aria-hidden />}
                  {pass ? "Download locked backup" : "Download backup"}
                </Button>
              </DialogFooter>
            </>
          ) : (
            <form
              className="contents"
              onSubmit={(e) => {
                e.preventDefault();
                if (pending) void restore(pending, pass);
              }}
            >
              <DialogHeader>
                <DialogTitle>Unlock backup</DialogTitle>
                <DialogDescription>This backup is locked. Enter the passphrase used when it was made.</DialogDescription>
              </DialogHeader>
              <Input type="password" autoComplete="current-password" placeholder="Passphrase" value={pass} onChange={(e) => setPass(e.target.value)} autoFocus />
              <DialogFooter>
                <Button type="submit" disabled={busy || !pass}>
                  {busy ? <Loader2 className="animate-spin" aria-hidden /> : <KeyRound aria-hidden />} Unlock and restore
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
