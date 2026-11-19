// Idempotency keys for operator actions that move money. A key is kept until
// the server gives a final answer, so retrying after a lost reply, even after
// a reload, resolves to the same ledger entry instead of a second one.
//
// Only a SHA-256 fingerprint of the operator, the operation and its fields is
// stored beside each key, in this tab's sessionStorage. Account IDs, amounts
// and reasons are never stored as readable text. When the browser blocks tab
// storage the action is refused before any request is sent, because a retry
// could not then be recognised.

import type { ClaimStorage } from "../account/promoClaim";

const STORAGE_KEY = "kozmo.pendingAdminRequests";
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;
const DIGEST = /^[0-9a-f]{64}$/;
/** Pending entries are dropped after a day or beyond this many. */
const MAX_AGE_SECONDS = 86_400;
const MAX_ENTRIES = 20;

interface Pending {
  digest: string;
  key: string;
  at: number;
}

export class StorageBlockedError extends Error {
  constructor() {
    super(
      "This browser is blocking site storage for this tab, so a retry could not be recognised. Allow site data for this page and reload it.",
    );
    this.name = "StorageBlockedError";
  }
}

/** A fingerprint of everything that makes two requests the same action. */
export async function requestDigest(
  parts: readonly unknown[],
  subtle: SubtleCrypto = globalThis.crypto.subtle,
): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(parts));
  const digest = new Uint8Array(await subtle.digest("SHA-256", bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

function read(storage: ClaimStorage, now: number): Pending[] {
  let raw: string | null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    throw new StorageBlockedError();
  }
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return value.filter(
      (item): item is Pending =>
        typeof item === "object" &&
        item !== null &&
        typeof item.digest === "string" &&
        DIGEST.test(item.digest) &&
        typeof item.key === "string" &&
        UUID.test(item.key) &&
        typeof item.at === "number" &&
        now - item.at < MAX_AGE_SECONDS,
    );
  } catch {
    return [];
  }
}

function write(storage: ClaimStorage, entries: Pending[]) {
  try {
    if (entries.length)
      storage.setItem(STORAGE_KEY, JSON.stringify(entries.slice(-MAX_ENTRIES)));
    else storage.removeItem(STORAGE_KEY);
  } catch {
    throw new StorageBlockedError();
  }
}

/**
 * Returns the pending key for this action, or saves a new one first. Throws
 * StorageBlockedError when the key cannot be kept.
 */
export function pendingKey(
  digest: string,
  storage: ClaimStorage | null,
  {
    now = Math.floor(Date.now() / 1000),
    newKey = () => globalThis.crypto.randomUUID(),
  }: { now?: number; newKey?: () => string } = {},
): string {
  if (!storage) throw new StorageBlockedError();
  const entries = read(storage, now);
  const found = entries.find((entry) => entry.digest === digest);
  if (found) return found.key;
  const key = newKey();
  write(storage, [...entries, { digest, key, at: now }]);
  // Read back, so a browser that drops writes silently is caught too.
  if (read(storage, now).every((entry) => entry.key !== key))
    throw new StorageBlockedError();
  return key;
}

/** Forgets the action's key once the server has given a final answer. */
export function finishPending(
  digest: string,
  storage: ClaimStorage | null,
  now = Math.floor(Date.now() / 1000),
): void {
  if (!storage) return;
  try {
    write(
      storage,
      read(storage, now).filter((entry) => entry.digest !== digest),
    );
  } catch {
    // Nothing more to clear; the entry expires on its own.
  }
}

/** This tab's sessionStorage, or null when the browser blocks it. */
export function tabStorage(): ClaimStorage | null {
  try {
    const storage = globalThis.sessionStorage;
    storage.setItem("kozmo.storageCheck", "1");
    storage.removeItem("kozmo.storageCheck");
    return storage;
  } catch {
    return null;
  }
}
