// A one-time message carried to the next page in this tab, such as "your
// account was deleted" on the sign-in page. Only a fixed name is stored.

const STORAGE_KEY = "kozmo.notice";
const NOTICES = {
  "account-deleted":
    "Your account was deleted. Its sessions, wallet, Komet look and analytics signals are gone.",
} as const;

export type Notice = keyof typeof NOTICES;

export function setNotice(notice: Notice): void {
  try {
    globalThis.sessionStorage.setItem(STORAGE_KEY, notice);
  } catch {
    // The next page simply shows no message.
  }
}

/** Returns and clears the pending message, if any. */
export function takeNotice(): string | null {
  try {
    const value = globalThis.sessionStorage.getItem(STORAGE_KEY);
    globalThis.sessionStorage.removeItem(STORAGE_KEY);
    return value && value in NOTICES ? NOTICES[value as Notice] : null;
  } catch {
    return null;
  }
}
