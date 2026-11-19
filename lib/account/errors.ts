import { isApiError } from "./api";

export type ErrorContext =
  | "sign-in"
  | "register"
  | "forgot"
  | "reset"
  | "profile"
  | "delete"
  | "export"
  | "sessions"
  | "wallet"
  | "redeem"
  | "models"
  | "komet"
  | "native"
  | "load";

/** Turns a wait in seconds into short, rounded-up copy. */
export function waitText(seconds: number | null): string {
  if (seconds === null || seconds <= 1) return "in a moment";
  if (seconds < 60) return `in ${seconds} seconds`;
  const minutes = Math.ceil(seconds / 60);
  if (minutes < 60)
    return minutes === 1 ? "in a minute" : `in ${minutes} minutes`;
  const hours = Math.ceil(minutes / 60);
  return hours === 1 ? "in an hour" : `in ${hours} hours`;
}

/**
 * A readable sentence for a failed account request. Server messages are
 * plain text and are only ever rendered as text.
 */
export function errorMessage(error: unknown, context: ErrorContext): string {
  if (!isApiError(error)) return "Something went wrong. Try again.";
  const { code, status, retryAfter } = error;
  switch (code) {
    case "network":
      return context === "export"
        ? "The download was interrupted. Try again."
        : "Could not reach Kozmo Cloud. Try again.";
    case "rate_limited":
      return `Too many attempts. Try again ${waitText(retryAfter)}.`;
    case "invalid_credentials":
      return context === "sign-in"
        ? "Email or password is incorrect."
        : "Password is incorrect.";
    case "email_in_use":
      return "An account already uses that email address. Sign in instead.";
    case "authentication_required":
      return "Your session ended. Sign in again.";
    case "browser_session_required":
      return "Sign in through this browser to continue.";
    case "invalid_origin":
    case "invalid_host":
      return "This page is not on the Kozmo Cloud address. Open it from kozmo.ch.";
    case "database_busy":
    case "billing_busy":
      return "Kozmo Cloud is busy. Try again in a moment.";
    case "last_admin":
      return "This is the last administrator account, so it cannot be deleted.";
    case "promo_unavailable":
      return "This code is not valid, has expired or has already been used.";
    case "idempotency_conflict":
      return "This claim was already used for another code. Try again.";
    case "export_too_large":
      return "This account is too large to download here. Contact the service operator.";
    case "export_busy":
    case "export_timed_out":
    case "export_unavailable":
      return `The export could not be prepared. Try again ${waitText(retryAfter)}.`;
    case "session_not_found":
      return "That session has already ended.";
    case "komet_conflict":
      return "Your account look changed on another device. Review it before saving again.";
    case "komet_account_changed":
      return "You signed in to a different account. Reload the page.";
    case "komet_revision_exhausted":
      return "This account look can no longer be updated.";
    case "payload_too_large":
      return "That request is too large.";
    case "invalid_request":
      if (context === "reset")
        return "This reset link is invalid or has expired. Request a new one.";
      if (context === "native")
        return "This desktop sign-in request is not valid. Start again from the Kozmo app.";
      // Validation messages from the server are plain sentences.
      return error.message || "Check the form and try again.";
    case "unavailable":
      return "The account service is not available here.";
  }
  if (status >= 500) return "Kozmo Cloud had a problem. Try again later.";
  return error.message || "Something went wrong. Try again.";
}

/** True when the error means the browser has no valid session. */
export function isSignedOut(error: unknown): boolean {
  return isApiError(error) && error.code === "authentication_required";
}
