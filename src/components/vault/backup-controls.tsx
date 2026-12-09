"use client";

import { todayIso } from "@/lib/analysis/extract";

import { useRef, useState } from "react";
import { DownloadCloud, KeyRound, Loader2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { BackupError, createBackup, isLocked, readBackup } from "@/lib/client/backup";
import { mergeIntoVault, type VaultEntry } from "@/lib/client/vault";
import { downloadFile } from "@/lib/ics";
import { useUiLang } from "@/lib/i18n";

const BC = {
  en: {
    mismatch: "The two passphrases do not match.",
    lockedDone: "Locked backup downloaded. Keep the passphrase safe: it cannot be recovered.",
    done: "Backup downloaded.",
    restored: (n: number) => `Restored ${n} ${n === 1 ? "document" : "documents"}.`,
    already: "Everything in this backup is already in your vault.",
    readFail: "Could not read that backup.",
    choose: "Choose a Plainly backup file",
    tooBig: "That file is too large to be a Plainly backup.",
    backup: "Back up",
    restore: "Restore",
    title: "Back up your vault",
    desc: (n: number) => `Saves ${n} ${n === 1 ? "document" : "documents"} to a file you keep. Add a passphrase to lock it; without one, anyone with the file can read it.`,
    passOpt: "Passphrase (optional)",
    repeat: "Repeat passphrase",
    dlLocked: "Download locked backup",
    dl: "Download backup",
    unlockTitle: "Unlock backup",
    unlockDesc: "This backup is locked. Enter the passphrase used when it was made.",
    pass: "Passphrase",
    unlock: "Unlock and restore",
  },
  hi: {
    mismatch: "दोनों पासफ़्रेज़ मेल नहीं खाते।",
    lockedDone: "लॉक किया बैकअप डाउनलोड हो गया। पासफ़्रेज़ सँभालकर रखें: यह वापस नहीं मिल सकता।",
    done: "बैकअप डाउनलोड हो गया।",
    restored: (n: number) => `${n} दस्तावेज़ वापस आ गए।`,
    already: "इस बैकअप का सब कुछ पहले से आपके दस्तावेज़ों में है।",
    readFail: "यह बैकअप पढ़ा नहीं जा सका।",
    choose: "Plainly बैकअप फ़ाइल चुनें",
    tooBig: "यह फ़ाइल Plainly बैकअप होने के लिए बहुत बड़ी है।",
    backup: "बैकअप",
    restore: "वापस लाएँ",
    title: "अपने दस्तावेज़ों का बैकअप",
    desc: (n: number) => `${n} दस्तावेज़ एक फ़ाइल में सेव होंगे जो आपके पास रहेगी। लॉक करने के लिए पासफ़्रेज़ डालें; उसके बिना फ़ाइल कोई भी पढ़ सकता है।`,
    passOpt: "पासफ़्रेज़ (वैकल्पिक)",
    repeat: "पासफ़्रेज़ दोबारा",
    dlLocked: "लॉक किया बैकअप डाउनलोड करें",
    dl: "बैकअप डाउनलोड करें",
    unlockTitle: "बैकअप खोलें",
    unlockDesc: "यह बैकअप लॉक है। बनाते समय डाला गया पासफ़्रेज़ लिखें।",
    pass: "पासफ़्रेज़",
    unlock: "खोलें और वापस लाएँ",
  },
};

/** Back up the vault to a file (optionally locked) and restore it on another device. */
export function BackupControls({ entries }: { entries: VaultEntry[] }) {
  const L = BC[useUiLang()];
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
    if (pass && pass !== pass2) return toast.error(L.mismatch);
    setBusy(true);
    try {
      const text = await createBackup(entries, pass || undefined);
      downloadFile(`plainly-vault-${todayIso()}.json`, text, "application/json");
      toast.success(pass ? L.lockedDone : L.done);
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
      toast.success(n ? L.restored(n) : L.already);
      close();
    } catch (e) {
      if (e instanceof BackupError && e.code === "needs_passphrase") {
        setPending(text);
        setMode("restore");
      } else toast.error(e instanceof Error ? e.message : L.readFail);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button variant="outline" onClick={() => setMode("backup")} disabled={!entries.length}>
        <DownloadCloud aria-hidden /> {L.backup}
      </Button>
      <Button variant="outline" onClick={() => fileRef.current?.click()}>
        <UploadCloud aria-hidden /> {L.restore}
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="sr-only"
        aria-label={L.choose}
        onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = "";
          if (!f) return;
          if (f.size > 20 * 1024 * 1024) return toast.error(L.tooBig);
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
                <DialogTitle>{L.title}</DialogTitle>
                <DialogDescription>
                  {L.desc(entries.length)}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-2">
                <Input type="password" autoComplete="new-password" placeholder={L.passOpt} value={pass} onChange={(e) => setPass(e.target.value)} />
                {pass && (
                  <Input type="password" autoComplete="new-password" placeholder={L.repeat} value={pass2} onChange={(e) => setPass2(e.target.value)} />
                )}
              </div>
              <DialogFooter>
                <Button onClick={doBackup} disabled={busy}>
                  {busy ? <Loader2 className="animate-spin" aria-hidden /> : pass ? <KeyRound aria-hidden /> : <DownloadCloud aria-hidden />}
                  {pass ? L.dlLocked : L.dl}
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
                <DialogTitle>{L.unlockTitle}</DialogTitle>
                <DialogDescription>{L.unlockDesc}</DialogDescription>
              </DialogHeader>
              <Input type="password" autoComplete="current-password" placeholder={L.pass} value={pass} onChange={(e) => setPass(e.target.value)} autoFocus />
              <DialogFooter>
                <Button type="submit" disabled={busy || !pass}>
                  {busy ? <Loader2 className="animate-spin" aria-hidden /> : <KeyRound aria-hidden />} {L.unlock}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
