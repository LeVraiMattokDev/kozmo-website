import { isApiError } from "../account/api";
import { errorMessage } from "../account/errors";
import { StorageBlockedError } from "./requestKeys";

/**
 * A readable sentence for a failed operator request. Server messages are
 * plain text and are only ever rendered as text.
 */
export function adminErrorMessage(error: unknown): string {
  if (error instanceof StorageBlockedError) return error.message;
  if (!isApiError(error)) return "Something went wrong. Try again.";
  switch (error.code) {
    case "admin_required":
      return "Administrator access is required.";
    case "last_admin":
      return "Keep at least one active administrator. Promote another account first.";
    case "user_not_found":
      return "No account has this ID. Copy it from Users.";
    case "model_exists":
      return "A model with this OpenRouter ID already exists. Edit it instead.";
    case "model_unavailable":
      return "This model no longer exists. Reload the page.";
    case "promo_exists":
      return "A promo with this code already exists. If your last attempt lost its reply, it is in the list below.";
    case "promo_unavailable":
      return "This promo no longer exists. Reload the page.";
    case "idempotency_conflict":
      return "This request key was already used for a different request. Reload the page and try again.";
    case "insufficient_credits":
      return "The account does not have that many spendable credits.";
    case "wallet_limit":
      return "The wallet would go over its credit limit.";
    case "rate_changed":
      return "The conversion rate changed since you loaded it. Review the current rate and try again.";
    case "reservation_pending":
      return "This hold is still pending. Confirm that the original request can no longer finish, then try again.";
    case "reservation_finalized":
      return "This hold was already resolved. Reload the list.";
    case "reservation_not_found":
      return "This hold no longer exists. Reload the list.";
  }
  return errorMessage(error, "load");
}
