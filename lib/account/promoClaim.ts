// A promo claim keeps one Idempotency-Key until the server answers, so a
// retry after a lost reply (even after a reload) cannot credit twice. Only a
// SHA-256 digest of the code is kept in sessionStorage, never the code.

import { isApiError } from "./api";
import { normalizePromoCode } from "./validation";

export interface ClaimStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

const STORAGE_KEY = "kozmo.pendingPromoClaim";
const UUID = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

export async function promoDigest(
  code: string,
  subtle: SubtleCrypto = globalThis.crypto.subtle,
): Promise<string> {
  const bytes = new TextEncoder().encode(normalizePromoCode(code));
  const digest = new Uint8Array(await subtle.digest("SHA-256", bytes));
  return Array.from(digest, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}

function read(storage: ClaimStorage | null) {
  try {
    const raw = storage?.getItem(STORAGE_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as { digest?: unknown; key?: unknown };
    return typeof value.digest === "string" &&
      typeof value.key === "string" &&
      UUID.test(value.key)
      ? { digest: value.digest, key: value.key }
      : null;
  } catch {
    return null;
  }
}

/** Returns the pending key for this code, or starts a new claim. */
export function claimKey(
  digest: string,
  storage: ClaimStorage | null,
  newKey: () => string = () => globalThis.crypto.randomUUID(),
): string {
  const pending = read(storage);
  if (pending?.digest === digest) return pending.key;
  const key = newKey();
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify({ digest, key }));
  } catch {
    // The claim can still be retried with this key until the page closes.
  }
  return key;
}

/** Ends the pending claim once the server has given a final answer. */
export function finishClaim(storage: ClaimStorage | null): void {
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {
    // Nothing to clear.
  }
}

/**
 * True when the outcome of a claim is unknown, so the next attempt must
 * reuse its key: no reply, a server error, a busy database or a rate limit.
 */
export function claimOutcomeUnknown(error: unknown): boolean {
  if (!isApiError(error)) return true;
  return (
    error.code === "network" ||
    error.status >= 500 ||
    error.status === 429 ||
    error.code === "invalid_response"
  );
}

const memory = new Map<string, string>();
const memoryStorage: ClaimStorage = {
  getItem: (key) => memory.get(key) ?? null,
  setItem: (key, value) => void memory.set(key, value),
  removeItem: (key) => void memory.delete(key),
};

/** sessionStorage, or page memory when the browser blocks storage. */
export function sessionClaimStorage(): ClaimStorage {
  try {
    const storage = globalThis.sessionStorage;
    storage.setItem("kozmo.storageCheck", "1");
    storage.removeItem("kozmo.storageCheck");
    return storage;
  } catch {
    return memoryStorage;
  }
}
