/**
 * Vault backups: a file the user keeps, optionally locked with a passphrase
 * (AES-256-GCM, key from PBKDF2-SHA256 with 310,000 iterations). Plainly has
 * no accounts, so this is how a vault moves to a new phone or browser.
 */

import { z } from "zod";
import { AnalysisSchema } from "@/lib/analysis/types";
import { DOC_STATUSES } from "@/lib/doc-progress";

const EntrySchema = z.object({
  id: z.string().min(1).max(100),
  savedAt: z.string().max(40),
  fileName: z.string().max(300).optional(),
  text: z.string().max(80_000),
  analysis: AnalysisSchema,
  // What the person marked and wrote. A bad value is dropped on its own, so the document still comes back.
  status: z.enum(DOC_STATUSES).optional().catch(undefined),
  notes: z.string().max(20_000).optional().catch(undefined),
  updatedAt: z.string().max(40).optional().catch(undefined),
});
export type BackupEntry = z.infer<typeof EntrySchema>;
const EntriesSchema = z.array(EntrySchema).max(5_000);

const PlainSchema = z.object({ format: z.literal("plainly-vault"), version: z.literal(1), encrypted: z.literal(false), entries: EntriesSchema });
const LockedSchema = z.object({
  format: z.literal("plainly-vault"),
  version: z.literal(1),
  encrypted: z.literal(true),
  salt: z.string(),
  iv: z.string(),
  data: z.string(),
});

const ITERATIONS = 310_000;
const b64 = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const unb64 = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

async function keyFrom(passphrase: string, salt: Uint8Array): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(passphrase), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey(
    { name: "PBKDF2", salt: salt as BufferSource, iterations: ITERATIONS, hash: "SHA-256" },
    base,
    { name: "AES-GCM", length: 256 },
    false,
    ["encrypt", "decrypt"],
  );
}

/** Large payloads overflow String.fromCharCode's argument limit; encode in chunks. */
function bytesToB64(bytes: Uint8Array): string {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
}

export async function createBackup(entries: BackupEntry[], passphrase?: string): Promise<string> {
  if (!passphrase) return JSON.stringify({ format: "plainly-vault", version: 1, encrypted: false, entries });
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await keyFrom(passphrase, salt);
  const plain = new TextEncoder().encode(JSON.stringify(entries));
  const data = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, key, plain));
  return JSON.stringify({ format: "plainly-vault", version: 1, encrypted: true, salt: b64(salt), iv: b64(iv), data: bytesToB64(data) });
}

export class BackupError extends Error {
  constructor(
    message: string,
    readonly code: "not_backup" | "needs_passphrase" | "wrong_passphrase" | "invalid",
  ) {
    super(message);
  }
}

export function isLocked(text: string): boolean {
  try {
    return LockedSchema.safeParse(JSON.parse(text)).success;
  } catch {
    return false;
  }
}

export async function readBackup(text: string, passphrase?: string): Promise<BackupEntry[]> {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new BackupError("This is not a Plainly backup file.", "not_backup");
  }
  const plain = PlainSchema.safeParse(json);
  if (plain.success) return plain.data.entries;
  const locked = LockedSchema.safeParse(json);
  if (!locked.success) throw new BackupError("This is not a Plainly backup file.", "not_backup");
  if (!passphrase) throw new BackupError("This backup is locked. Enter its passphrase.", "needs_passphrase");
  let decoded: unknown;
  try {
    const key = await keyFrom(passphrase, unb64(locked.data.salt));
    const bytes = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(locked.data.iv) as BufferSource }, key, unb64(locked.data.data) as BufferSource);
    decoded = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    throw new BackupError("That passphrase does not open this backup.", "wrong_passphrase");
  }
  const entries = EntriesSchema.safeParse(decoded);
  if (!entries.success) throw new BackupError("The backup is damaged or from an incompatible version.", "invalid");
  return entries.data;
}
