"use client";

import { toast } from "sonner";
import { VaultSaveError } from "./vault";

/** Runs a vault change and shows why it could not be saved. Returns false when nothing was changed. */
export function withVaultToast(change: () => unknown): boolean {
  try {
    change();
    return true;
  } catch (e) {
    if (!(e instanceof VaultSaveError)) throw e;
    toast.error(e.message, { id: "vault-save", duration: 10_000 });
    return false;
  }
}
