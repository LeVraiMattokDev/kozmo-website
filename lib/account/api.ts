// Same-origin client for the Kozmo Cloud account API. The browser sends the
// HttpOnly session cookie and the Origin header itself; this module never sees
// or stores a credential.

export type Role = "user" | "admin";

export interface Profile {
  id: string;
  email: string;
  name: string;
  role: Role;
  preferences: Record<string, unknown>;
}

export interface Session {
  id: string;
  kind: "web" | "native";
  created_at: number;
  expires_at: number;
  current: boolean;
}

export type TransactionKind =
  "promo" | "adjustment" | "chat_reserve" | "chat_settle" | "chat_release";

export interface Transaction {
  id: number;
  kind: TransactionKind | string;
  amount: number;
  reserved_delta: number;
  balance: number;
  reserved: number;
  reference: string | null;
  created_at: number;
}

export interface Wallet {
  balance: number;
  reserved: number;
  transactions: Transaction[];
  next_before: number | null;
}

export interface Redemption {
  credited: number;
  balance: number;
  already_redeemed: boolean;
}

export interface Model {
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
  billing_basis: "provider_cost" | "tokens" | string;
}

export interface KometLook {
  body: string;
  face: string;
  palette: string;
  accessory: string;
}

export interface AccountKomet {
  account_id: string;
  komet: KometLook | null;
  revision: number;
}

/** A failed request: an API error reply, or `network` when none arrived. */
export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly retryAfter: number | null;

  constructor(
    status: number,
    code: string,
    message: string,
    retryAfter: number | null = null,
  ) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.retryAfter = retryAfter;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export interface RequestOptions {
  body?: unknown;
  headers?: Record<string, string>;
  signal?: AbortSignal;
}

type Fetch = typeof fetch;

function retryAfter(value: string | null): number | null {
  if (!value || !/^[0-9]{1,9}$/.test(value)) return null;
  return Number(value);
}

/**
 * Sends one request to `/api/...` on this origin and returns the parsed JSON
 * body. Throws ApiError for HTTP errors, unreadable replies and network
 * failures.
 */
export async function request<T>(
  method: "GET" | "POST" | "PATCH" | "PUT" | "DELETE",
  path: string,
  { body, headers = {}, signal }: RequestOptions = {},
  fetcher: Fetch = globalThis.fetch.bind(globalThis),
): Promise<T> {
  if (!path.startsWith("/api/")) throw new Error("Use a same-origin API path.");
  let response: Response;
  try {
    response = await fetcher(path, {
      method,
      headers: {
        Accept: "application/json",
        ...(body === undefined ? {} : { "Content-Type": "application/json" }),
        ...headers,
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
      referrerPolicy: "no-referrer",
      signal,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError(0, "network", "Could not reach Kozmo Cloud.");
  }
  let data: unknown = null;
  const type = response.headers.get("Content-Type") ?? "";
  if (/^application\/json\b/i.test(type)) {
    try {
      data = await response.json();
    } catch {
      if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
      data = null;
    }
  }
  if (!response.ok) {
    const reply = (data ?? {}) as { error?: unknown; code?: unknown };
    const code =
      typeof reply.code === "string" && /^[a-z][a-z0-9_]*$/.test(reply.code)
        ? reply.code
        : response.status === 404
          ? "unavailable"
          : "http_error";
    const message =
      typeof reply.error === "string" ? reply.error : "Request failed.";
    throw new ApiError(
      response.status,
      code,
      message,
      retryAfter(response.headers.get("Retry-After")),
    );
  }
  if (data === null || typeof data !== "object") {
    throw new ApiError(
      response.status,
      "invalid_response",
      "Kozmo Cloud sent an unexpected reply.",
    );
  }
  return data as T;
}

export const api = {
  me: (signal?: AbortSignal) => request<Profile>("GET", "/api/me", { signal }),
  register: (email: string, password: string, name: string) =>
    request<Profile>("POST", "/api/register", {
      body: name ? { email, password, name } : { email, password },
    }),
  login: (email: string, password: string) =>
    request<Profile>("POST", "/api/login", { body: { email, password } }),
  logout: () => request<{ ok: true }>("POST", "/api/logout", { body: {} }),
  updateProfile: (changes: {
    name?: string;
    preferences?: Record<string, unknown>;
  }) => request<Profile>("PATCH", "/api/me", { body: changes }),
  deleteAccount: (password: string) =>
    request<{ ok: true }>("DELETE", "/api/me", { body: { password } }),
  forgotPassword: (email: string) =>
    request<{ ok: true }>("POST", "/api/password/forgot", { body: { email } }),
  resetPassword: (token: string, password: string) =>
    request<{ ok: true }>("POST", "/api/password/reset", {
      body: { token, password },
    }),
  sessions: (signal?: AbortSignal) =>
    request<{ sessions: Session[] }>("GET", "/api/sessions", { signal }),
  revokeSession: (id: string) => {
    if (!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(id))
      throw new Error("Invalid session ID.");
    return request<{ ok: true }>("DELETE", `/api/sessions/${id}`);
  },
  wallet: (before?: number | null, signal?: AbortSignal) =>
    request<Wallet>(
      "GET",
      before
        ? `/api/wallet?before=${encodeURIComponent(before)}`
        : "/api/wallet",
      { signal },
    ),
  redeem: (code: string, idempotencyKey: string) =>
    request<Redemption>("POST", "/api/redeem", {
      body: { code },
      headers: { "Idempotency-Key": idempotencyKey },
    }),
  models: (signal?: AbortSignal) =>
    request<{ models: Model[] }>("GET", "/api/models", { signal }),
  komet: (signal?: AbortSignal) =>
    request<AccountKomet>("GET", "/api/komet", { signal }),
  saveKomet: (update: AccountKomet & { komet: KometLook }) =>
    request<AccountKomet>("PUT", "/api/komet", { body: update }),
  nativeAuthorize: (challenge: string, state: string, redirectUri: string) =>
    request<{ redirect_uri: string }>("POST", "/api/native/authorize", {
      body: { challenge, state, redirect_uri: redirectUri },
    }),
};

/** Downloads the account export as a Blob (browser sessions only). */
export async function downloadExport(
  fetcher: Fetch = globalThis.fetch.bind(globalThis),
): Promise<Blob> {
  let response: Response;
  try {
    response = await fetcher("/api/export", {
      credentials: "same-origin",
      cache: "no-store",
      redirect: "error",
    });
  } catch {
    throw new ApiError(0, "network", "Could not reach Kozmo Cloud.");
  }
  if (!response.ok) {
    let reply: { error?: unknown; code?: unknown } = {};
    try {
      reply = await response.json();
    } catch {
      // Keep the generic error below.
    }
    throw new ApiError(
      response.status,
      typeof reply.code === "string" ? reply.code : "http_error",
      typeof reply.error === "string" ? reply.error : "Request failed.",
      retryAfter(response.headers.get("Retry-After")),
    );
  }
  try {
    return await response.blob();
  } catch {
    throw new ApiError(0, "network", "The download was interrupted.");
  }
}
