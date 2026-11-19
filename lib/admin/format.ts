// Display helpers for the operator console. Amounts are shown exactly as the
// API states them: decimal strings are only regrouped, never parsed into
// floating point, and integers beyond JavaScript's exact range are flagged.

import { formatCount } from "../account/format";

const DECIMAL = /^(-?)([0-9]+)(?:\.([0-9]+))?$/;

/** Adds thousands separators to a decimal string without converting it. */
export function formatDecimal(value: string): string {
  const match = DECIMAL.exec(value);
  if (!match) return value;
  const [, sign, whole, fraction] = match;
  const grouped = whole.replace(/\B(?=([0-9]{3})+(?![0-9]))/g, ",");
  return `${sign ? "−" : ""}${grouped}${fraction ? `.${fraction}` : ""}`;
}

/** A signed decimal string, such as "+725" or "−12". */
export function formatSignedDecimal(value: string): string {
  if (!DECIMAL.test(value) || /^-?0+(?:\.0+)?$/.test(value)) return "0";
  return value.startsWith("-")
    ? formatDecimal(value)
    : `+${formatDecimal(value)}`;
}

/** A US dollar amount from the API's exact decimal string. */
export function formatUsd(value: string | null): string {
  if (value === null) return "None";
  return `US$${formatDecimal(value)}`;
}

/** A whole number from the API, refusing to print a rounded value. */
export function formatExact(value: number): string {
  if (!Number.isSafeInteger(value)) return "Too large to show exactly";
  return formatCount(value);
}

/** A signed whole number, such as "+5" or "−12". */
export function formatSignedExact(value: number): string {
  if (!Number.isSafeInteger(value)) return "Too large to show exactly";
  if (value === 0) return "0";
  return `${value > 0 ? "+" : "−"}${formatCount(Math.abs(value))}`;
}

/** ISO dates from the reports ("2026-11-18") in the site's date style. */
export function formatIsoDate(value: string): string {
  const match = /^([0-9]{4})-([0-9]{2})-([0-9]{2})$/.exec(value);
  if (!match) return value;
  const date = new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])),
  );
  return new Intl.DateTimeFormat("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

/** Desktop integration names, matching the desktop app's agent guide. */
const PROVIDERS: Record<string, string> = {
  antigravity: "Antigravity",
  claude: "Claude Code",
  codex: "Codex",
  cursor: "Cursor CLI",
  devin: "Devin CLI",
  fx: "fx",
  grok: "Grok Build",
  hermes: "Hermes",
  omp: "omp",
  opencode: "OpenCode",
  pi: "Pi",
};

const OPERATING_SYSTEMS: Record<string, string> = {
  linux: "Linux",
  macos: "macOS",
  windows: "Windows",
};

const FEATURES: Record<string, string> = {
  manual_compaction: "Manual compaction",
  turn_with_attachments: "Turn with attachments",
};

const EVENTS: Record<string, string> = {
  app_opened: "App opened",
  session_completed: "Turn completed",
  session_failed: "Turn failed",
};

export type DesktopGroup = "provider" | "os" | "release" | "feature";

export function desktopValueLabel(group: DesktopGroup, value: string) {
  if (group === "provider") return PROVIDERS[value] ?? value;
  if (group === "os") return OPERATING_SYSTEMS[value] ?? value;
  if (group === "feature") return FEATURES[value] ?? value;
  return `Kozmo ${value}`;
}

export function eventLabel(event: string): string {
  return EVENTS[event] ?? event;
}

export function roleLabel(role: string | null): string {
  if (role === "admin") return "Administrator";
  if (role === "user") return "Member";
  return "Unknown";
}

export function accessLabel(disabled: boolean | number | null): string {
  if (disabled === null) return "Unknown";
  return disabled ? "Disabled" : "Active";
}

const AUDIT_ACTIONS: Record<string, string> = {
  update_user: "Changed by an administrator",
  grant_admin: "Granted from the command line",
};

export function auditActionLabel(action: string): string {
  return AUDIT_ACTIONS[action] ?? action;
}

/** What an access change did, such as "Member → Administrator". */
export function describeAccessChange(entry: {
  previous_role: string | null;
  role: string | null;
  previous_disabled: boolean | number | null;
  disabled: boolean | number | null;
}): string {
  const parts: string[] = [];
  if (entry.previous_role !== entry.role)
    parts.push(`${roleLabel(entry.previous_role)} → ${roleLabel(entry.role)}`);
  if (Boolean(entry.previous_disabled) !== Boolean(entry.disabled))
    parts.push(
      `${accessLabel(entry.previous_disabled)} → ${accessLabel(entry.disabled)}`,
    );
  return parts.length ? parts.join(", ") : "No change";
}

const RESERVATION_STATES: Record<string, string> = {
  pending: "Pending",
  unknown: "Outcome unknown",
  settled: "Settled",
  released: "Released",
  reconciled: "Reconciled",
};

export function reservationStateLabel(state: string): string {
  return RESERVATION_STATES[state] ?? state;
}

/** Seconds as short copy, such as "4.2 s". */
export function formatSeconds(value: number | null): string {
  if (value === null) return "None";
  return `${value.toLocaleString("en-US", { maximumFractionDigits: 1 })} s`;
}

/** A short form of a UUID for dense tables; the full value stays available. */
export function shortId(id: string): string {
  return id.length > 8 ? `${id.slice(0, 8)}…` : id;
}
