import type { Session, Transaction } from "./api";

const integer = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export function formatCredits(value: number): string {
  return integer.format(value);
}

/** A signed credit change, such as "+725" or "−12". */
export function formatChange(value: number): string {
  if (value === 0) return "0";
  return `${value > 0 ? "+" : "−"}${integer.format(Math.abs(value))}`;
}

export function formatCount(value: number): string {
  return integer.format(value);
}

const dateTime = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const dateOnly = new Intl.DateTimeFormat("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
});

/** Formats a Unix time in seconds in the reader's time zone. */
export function formatDateTime(seconds: number): string {
  return dateTime.format(new Date(seconds * 1000));
}

export function formatDate(seconds: number): string {
  return dateOnly.format(new Date(seconds * 1000));
}

/** ISO 8601 for a <time dateTime> attribute. */
export function isoTime(seconds: number): string {
  return new Date(seconds * 1000).toISOString();
}

const KINDS: Record<string, string> = {
  promo: "Promo redemption",
  adjustment: "Adjustment",
  chat_reserve: "Credits held for a message",
  chat_settle: "Message charged",
  chat_release: "Hold returned",
};

export function transactionLabel(transaction: Pick<Transaction, "kind">) {
  return KINDS[transaction.kind] ?? "Other change";
}

export function sessionLabel(session: Pick<Session, "kind">): string {
  return session.kind === "native" ? "Desktop app" : "Browser";
}

export function billingBasisLabel(basis: string): string {
  return basis === "tokens" ? "Token rates" : "Provider cost";
}

export function plural(count: number, one: string, many: string): string {
  return `${formatCount(count)} ${count === 1 ? one : many}`;
}
