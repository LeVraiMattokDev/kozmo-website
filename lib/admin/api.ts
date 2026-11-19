// Same-origin client for the Kozmo Cloud operator routes (`/api/admin/...`).
// Every call goes through the account client, so the browser sends the
// HttpOnly session cookie and its own Origin header; nothing here is stored.
// Request shapes follow cloud/API.md, cloud/BILLING.md and cloud/ANALYTICS.md
// in the application repository.

import { request, type Model, type Role } from "../account/api";

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function uuidPath(prefix: string, id: string, suffix = "") {
  if (!UUID_PATTERN.test(id)) throw new Error("Invalid identifier.");
  return `${prefix}${id}${suffix}`;
}

function query(path: string, params: Record<string, string | number | null>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params))
    if (value !== null && value !== "") search.set(key, String(value));
  const text = search.toString();
  return text ? `${path}?${text}` : path;
}

// Identity administration.

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  disabled: boolean;
  created_at: number;
}

export interface AuditEntry {
  id: number;
  actor_id: string | null;
  user_id: string | null;
  action: string;
  previous_role: Role | null;
  role: Role | null;
  previous_disabled: boolean | null;
  disabled: boolean | null;
  created_at: number;
}

// Billing administration.

export interface ModelInput {
  id: string;
  name: string;
  input_rate: number;
  output_rate: number;
  max_tokens: number;
  active: boolean;
  description: string;
  context_length: number | null;
  capabilities: string[];
  request_fee: number;
  billing_basis: "provider_cost" | "tokens";
}

export interface Promo {
  id: string;
  credits: number;
  max_redemptions: number;
  max_redemptions_per_account: number;
  redemptions: number;
  expires_at: number | null;
  active: boolean;
  created_at: number;
  eligible_user_ids: string[] | null;
}

export interface PromoInput {
  credits: number;
  code: string;
  max_redemptions: number;
  max_redemptions_per_account: number;
  expires_at: number | null;
  eligible_user_ids: string[] | null;
}

export interface Adjustment {
  id: number;
  user_id: string | null;
  amount: number;
  reason: string | null;
  balance: number;
  actor_id: string | null;
  created_at: number;
}

export interface Rate {
  credits_per_usd: number;
  updated_at: number | null;
  updated_by: string | null;
}

export interface RateChange {
  id: number;
  previous_credits_per_usd: number;
  credits_per_usd: number;
  actor_id: string | null;
  reason: string;
  created_at: number;
}

export interface Limits {
  revision: number;
  daily: number;
  concurrent: number;
}

export interface Reservation {
  id: string;
  user_id: string | null;
  model: string;
  reserved: number;
  state: string;
  failure: string | null;
  provider_id: string | null;
  provider_status: number | null;
  provider_cost_usd: string | null;
  credits_per_usd: number;
  billing_basis: "provider_cost" | "tokens";
  prompt_tokens: number | null;
  completion_tokens: number | null;
  charged: number | null;
  rated_credits: number | null;
  balance: number | null;
  created_at: number;
  updated_at: number;
  resolved_by: string | null;
  resolution_reason: string | null;
}

export interface Resolution {
  charged: number;
  reason: string;
  provider_cost_usd?: string;
  confirm_abandoned?: boolean;
}

export interface ChatTotals {
  requests: Record<string, number>;
  charged: number;
  rated_credits: number;
  unbilled_credits: number;
  prompt_tokens: number;
  completion_tokens: number;
  openrouter_spend_usd: string;
  openrouter_cost_reports: number;
}

export interface Stats extends ChatTotals {
  wallets: number;
  balance: number;
  reserved: number;
  promo_credits: number;
  adjustment_credits: number;
  by_model: (ChatTotals & { model: string })[];
}

export const FINANCE_PERIODS = ["7", "30", "90"] as const;
export type FinancePeriod = (typeof FINANCE_PERIODS)[number];

export interface FinanceModelDay {
  date: string;
  model: string;
  requests: number;
  outcomes: Record<string, number>;
  errors: number;
  mean_settlement_seconds: number | null;
  upstream_usd: string;
  cost_reports: number;
  billed_accounts: number;
  average_upstream_usd: string | null;
}

export interface FinanceCredits {
  spendable_credits: string;
  held_credits: string;
  daily: {
    date: string;
    promo_credits: string;
    adjustment_credits: string;
    charged_credits: string;
  }[];
  totals: {
    promo_credits: string;
    adjustment_credits: string;
    charged_credits: string;
  };
}

export interface Finance {
  start: string;
  end: string;
  credits: FinanceCredits | null;
  models: FinanceModelDay[];
  next_after: string | null;
}

// Operations and analytics reports.

export const ACTIVITY_PERIODS = ["7", "30", "90"] as const;
export type ActivityPeriod = (typeof ACTIVITY_PERIODS)[number];

export interface Activity {
  daily: { date: string; registrations: number }[];
  sessions: { web: number; native: number };
  audit: {
    id: number;
    action: string;
    created_at: number;
    previous_role: Role | null;
    role: Role | null;
    previous_disabled: boolean | number | null;
    disabled: boolean | number | null;
  }[];
}

export const ANALYTICS_PERIODS = ["7", "14", "30"] as const;
export type AnalyticsPeriod = (typeof ANALYTICS_PERIODS)[number];
export const ANALYTICS_EVENTS = [
  "app_opened",
  "session_completed",
  "session_failed",
] as const;
export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];

export interface AnalyticsReport {
  days: number;
  event: AnalyticsEvent | null;
  start: string;
  end: string;
  minimum_accounts: number;
  series: { date: string; event: string; accounts: number | null }[];
}

export interface DesktopReport {
  start: string;
  end: string;
  minimum_accounts: number;
  groups: Record<
    "provider" | "os" | "release" | "feature",
    { value: string; account_days: number }[]
  >;
}

type Signal = AbortSignal | undefined;

export const adminApi = {
  users: (after: string | null, signal?: Signal) =>
    request<{ users: AdminUser[]; next_cursor: string | null }>(
      "GET",
      query("/api/admin/users", { limit: 50, after }),
      { signal },
    ),
  updateUser: (id: string, changes: { role?: Role; disabled?: boolean }) =>
    request<AdminUser>("PATCH", uuidPath("/api/admin/users/", id), {
      body: changes,
    }),
  audit: (before: number | null, signal?: Signal) =>
    request<{ entries: AuditEntry[]; next_cursor: number | null }>(
      "GET",
      query("/api/admin/audit", { limit: 25, before }),
      { signal },
    ),

  models: (signal?: Signal) =>
    request<{ models: Model[] }>("GET", "/api/admin/models", { signal }),
  createModel: (model: ModelInput) =>
    request<{ model: Model }>("POST", "/api/admin/models", { body: model }),
  updateModel: (id: string, changes: Partial<Omit<ModelInput, "id">>) =>
    request<{ model: Model }>("PATCH", "/api/admin/models", {
      body: { id, ...changes },
    }),

  promos: (signal?: Signal) =>
    request<{ promos: Promo[] }>("GET", "/api/admin/promos", { signal }),
  createPromo: (promo: PromoInput) =>
    request<{ promo: Promo; code: string }>("POST", "/api/admin/promos", {
      body: promo,
    }),
  setPromoActive: (id: string, active: boolean) =>
    request<{ promo: Promo }>("PATCH", uuidPath("/api/admin/promos/", id), {
      body: { active },
    }),

  adjustments: (before: number | null, signal?: Signal) =>
    request<{ adjustments: Adjustment[]; next_before: number | null }>(
      "GET",
      query("/api/admin/adjustments", { limit: 25, before }),
      { signal },
    ),
  adjust: (
    adjustment: { user_id: string; amount: number; reason: string },
    idempotencyKey: string,
  ) =>
    request<{ adjustment: Adjustment }>("POST", "/api/admin/adjustments", {
      body: adjustment,
      headers: { "Idempotency-Key": idempotencyKey },
    }),

  rate: (signal?: Signal) =>
    request<Rate>("GET", "/api/admin/rates", { signal }),
  updateRate: (
    change: {
      credits_per_usd: number;
      reason: string;
      expected_credits_per_usd: number;
    },
    idempotencyKey: string,
  ) =>
    request<Rate>("PATCH", "/api/admin/rates", {
      body: change,
      headers: { "Idempotency-Key": idempotencyKey },
    }),
  rateHistory: (before: number | null, signal?: Signal) =>
    request<{ changes: RateChange[]; next_before: number | null }>(
      "GET",
      query("/api/admin/rates/history", { limit: 10, before }),
      { signal },
    ),
  limits: (signal?: Signal) =>
    request<Limits>("GET", "/api/admin/limits", { signal }),
  updateLimits: (limits: Limits) =>
    request<Limits>("PATCH", "/api/admin/limits", { body: limits }),
  reservations: (before: number | null, signal?: Signal) =>
    request<{ reservations: Reservation[]; next_before: number | null }>(
      "GET",
      query("/api/admin/reservations", { limit: 25, before }),
      { signal },
    ),
  resolveReservation: (id: string, resolution: Resolution) =>
    request<{ id: string; charged: number; balance: number | null }>(
      "POST",
      uuidPath("/api/admin/reservations/", id, "/resolve"),
      { body: resolution },
    ),

  stats: (signal?: Signal) =>
    request<Stats>("GET", "/api/admin/stats", { signal }),
  finance: (days: FinancePeriod, after: string | null, signal?: Signal) =>
    request<Finance>(
      "GET",
      query("/api/admin/finance", { days: days === "7" ? null : days, after }),
      { signal },
    ),
  activity: (days: ActivityPeriod, signal?: Signal) =>
    request<Activity>(
      "GET",
      query("/api/admin/activity", { days: days === "7" ? null : days }),
      { signal },
    ),
  analytics: (
    days: AnalyticsPeriod,
    event: AnalyticsEvent | null,
    signal?: Signal,
  ) =>
    request<AnalyticsReport>(
      "GET",
      query("/api/admin/analytics", {
        days: days === "7" ? null : days,
        event,
      }),
      { signal },
    ),
  desktop: (signal?: Signal) =>
    request<DesktopReport>("GET", "/api/admin/analytics/desktop", { signal }),
};
