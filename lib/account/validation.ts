// Client-side checks that mirror the Kozmo Cloud account API (cloud/identity.py,
// cloud/billing.py and cloud/komet.py in the application repository). The
// server stays the authority; these checks only give earlier, clearer errors.

const EMAIL_ATOM = "[a-z0-9!#$%&'*+\\-/=?^_`{|}~]+";
const EMAIL_LOCAL = new RegExp(`^${EMAIL_ATOM}(?:\\.${EMAIL_ATOM})*$`);
const EMAIL_LABEL = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

export const PASSWORD_MIN = 12;
export const PASSWORD_MAX = 256;
export const NAME_MAX = 120;

/** Trims and lowercases an address the way the server stores it. */
export function normalizeEmail(value: string): string {
  return value.trim().toLowerCase();
}

export function emailError(value: string): string | null {
  const address = normalizeEmail(value);
  if (!address) return "Enter your email address.";
  // The server accepts ASCII addresses only.
  if (!/^[\x00-\x7f]*$/.test(address)) return "Enter a valid email address.";
  const at = address.indexOf("@");
  const local = at < 0 ? address : address.slice(0, at);
  const domain = at < 0 ? "" : address.slice(at + 1);
  if (
    at < 0 ||
    address.length > 254 ||
    local.length > 64 ||
    !EMAIL_LOCAL.test(local) ||
    !domain.split(".").every((label) => EMAIL_LABEL.test(label))
  ) {
    return "Enter a valid email address.";
  }
  return null;
}

/** Checks a password being chosen: 12 to 256 characters. */
export function newPasswordError(value: string): string | null {
  if (!value) return "Choose a password.";
  const length = [...value].length;
  if (length < PASSWORD_MIN) return `Use at least ${PASSWORD_MIN} characters.`;
  if (length > PASSWORD_MAX) return `Use at most ${PASSWORD_MAX} characters.`;
  if (/[\uD800-\uDFFF]/u.test(value)) return "Remove unsupported characters.";
  return null;
}

/** Checks a password being entered to sign in or confirm. */
export function currentPasswordError(value: string): string | null {
  if (!value) return "Enter your password.";
  if ([...value].length > PASSWORD_MAX) return "This password is too long.";
  return null;
}

export function nameError(value: string): string | null {
  const name = value.trim();
  if ([...name].length > NAME_MAX) return `Use at most ${NAME_MAX} characters.`;
  if (/[\u0000-\u001f\u007f-\u009f]/.test(name))
    return "Remove line breaks and control characters.";
  return null;
}

const PROMO = /^[A-Za-z0-9_-]{1,64}$/;

/** Promo codes are case-insensitive; the server trims and uppercases them. */
export function normalizePromoCode(value: string): string {
  return value.trim().toUpperCase();
}

export function promoCodeError(value: string): string | null {
  const code = value.trim();
  if (!code) return "Enter a promo code.";
  if (!PROMO.test(code))
    return "Promo codes use letters, digits, - and _ only, up to 64 characters.";
  return null;
}

// Desktop sign-in (API.md, "Native sign-in").
const CHALLENGE = /^[A-Za-z0-9_-]{42}[AEIMQUYcgkosw048]$/;
const STATE = /^[A-Za-z0-9._~-]{1,256}$/;
const REDIRECT =
  /^http:\/\/(?:127\.0\.0\.1|\[::1\]):([1-9][0-9]{0,4})(?:\/[A-Za-z0-9._~/-]*)?$/;

export interface NativeRequest {
  challenge: string;
  state: string;
  redirectUri: string;
  /** Port of the desktop app's loopback listener, shown to the user. */
  port: number;
}

export function isLoopbackRedirect(value: string): boolean {
  const match = value.length <= 2048 ? REDIRECT.exec(value) : null;
  return match !== null && Number(match[1]) <= 65535;
}

/**
 * Reads a desktop sign-in request from the page's query string. Returns null
 * unless every parameter is present once and valid.
 */
export function parseNativeRequest(search: string): NativeRequest | null {
  const params = new URLSearchParams(search);
  const one = (name: string) => {
    const values = params.getAll(name);
    return values.length === 1 ? values[0] : null;
  };
  const challenge = one("challenge");
  const state = one("state");
  const redirectUri = one("redirect_uri");
  if (
    challenge === null ||
    state === null ||
    redirectUri === null ||
    !CHALLENGE.test(challenge) ||
    !STATE.test(state) ||
    !isLoopbackRedirect(redirectUri)
  ) {
    return null;
  }
  return {
    challenge,
    state,
    redirectUri,
    port: Number(REDIRECT.exec(redirectUri)![1]),
  };
}

/** The address the desktop app expects when the user declines. */
export function deniedRedirect(request: NativeRequest): string {
  const query = new URLSearchParams({
    state: request.state,
    error: "access_denied",
  });
  return `${request.redirectUri}?${query}`;
}

/**
 * Accepts the server's approval redirect only if it returns to the exact
 * callback the desktop asked for, with exactly one code and the same state.
 */
export function approvedRedirect(
  request: NativeRequest,
  redirect: unknown,
): string | null {
  if (typeof redirect !== "string") return null;
  const prefix = `${request.redirectUri}?`;
  if (!redirect.startsWith(prefix)) return null;
  const query = new URLSearchParams(redirect.slice(prefix.length));
  const codes = query.getAll("code");
  const states = query.getAll("state");
  if (
    codes.length !== 1 ||
    !/^[A-Za-z0-9_-]{43}$/.test(codes[0]) ||
    states.length !== 1 ||
    states[0] !== request.state ||
    [...query.keys()].length !== 2
  ) {
    return null;
  }
  return redirect;
}

// Password reset links carry the token in the fragment: /reset-password#token=...
const RESET_TOKEN = /^[A-Za-z0-9_-]{43}$/;

export function readResetToken(hash: string): string | null {
  const values = new URLSearchParams(hash.replace(/^#/, "")).getAll("token");
  return values.length === 1 && RESET_TOKEN.test(values[0]) ? values[0] : null;
}

// Pages a sign-in may return to. Anything else falls back to the account page.
const RETURN_PATHS = [
  "/account/",
  "/account/wallet/",
  "/account/sessions/",
  "/account/settings/",
  "/pricing/",
  "/komets/",
  "/admin/",
  "/admin/finance/",
  "/admin/settlement/",
  "/admin/models/",
  "/admin/promos/",
  "/admin/adjustments/",
  "/admin/users/",
  "/admin/activity/",
  "/admin/analytics/",
] as const;

export const DEFAULT_RETURN_PATH = "/account/";

/** Validates a `next` value against the fixed list of same-origin pages. */
export function safeReturnPath(value: string | null | undefined): string {
  if (!value) return DEFAULT_RETURN_PATH;
  const path = value.endsWith("/") ? value : `${value}/`;
  return (RETURN_PATHS as readonly string[]).includes(path)
    ? path
    : DEFAULT_RETURN_PATH;
}

/** Builds a sign-in link that returns to the given page. */
export function signInHref(returnPath: string): string {
  const path = safeReturnPath(returnPath);
  return path === DEFAULT_RETURN_PATH
    ? "/login/"
    : `/login/?next=${encodeURIComponent(path)}`;
}
