// Form checks for the operator console. They mirror cloud/billing.py,
// cloud/limits.py and cloud/identity.py in the application repository; the
// server stays the authority and these checks only give earlier, clearer
// errors. Numbers are read from text digit by digit, so a value is either an
// exact integer in range or an error, never a rounded float.

import type { ModelInput, PromoInput, Resolution } from "./api";
import { UUID_PATTERN } from "./api";

export const MAX_CREDITS = 1_000_000_000_000;
export const MAX_RATE = 1_000_000_000;
export const MAX_OUTPUT_TOKENS = 393_216;
export const MAX_CONTEXT_TOKENS = 10_000_000;
export const MAX_REDEMPTIONS = 1_000_000;
export const MAX_EXPIRY = 253_402_300_799;

export type Errors<K extends string> = Partial<Record<K, string>>;
export type Checked<T, K extends string> =
  { ok: true; value: T } | { ok: false; errors: Errors<K> };

const group = (value: number) => value.toLocaleString("en-US");
const length = (value: string) => [...value].length;

// Digits, or digits grouped in threes by one kind of separator: "1,000",
// "1 000" or "1_000". "1,5" or "12 34" is refused, not read as 15 or 1234.
const GROUPED =
  /^[+-]?(?:[0-9]+|[0-9]{1,3}(?:,[0-9]{3})+|[0-9]{1,3}(?:[ \u00a0\u202f][0-9]{3})+|[0-9]{1,3}(?:_[0-9]{3})+)$/;

/**
 * Reads a whole number typed by a person. Accepts an optional sign (when
 * `signed`), digits, and commas or spaces between groups of three digits,
 * nothing else.
 */
export function readInteger(
  text: string,
  { min, max, signed = false }: { min: number; max: number; signed?: boolean },
): number | null {
  const typed = text.trim().replace(/^\u2212/, "-");
  if (!GROUPED.test(typed)) return null;
  const compact = typed.replace(/[, \u00a0\u202f_]/g, "");
  const pattern = signed ? /^[+-]?[0-9]{1,16}$/ : /^\+?[0-9]{1,16}$/;
  if (!pattern.test(compact)) return null;
  const value = Number(compact);
  if (!Number.isSafeInteger(value) || value < min || value > max) return null;
  return value === 0 ? 0 : value;
}

function integerField(
  text: string,
  label: string,
  min: number,
  max: number,
  signed = false,
): { value: number | null; error?: string } {
  if (!text.trim()) return { value: null, error: `Enter ${label}.` };
  const value = readInteger(text, { min, max, signed });
  if (value === null)
    return {
      value: null,
      error: `Enter a whole number from ${group(min)} to ${group(max)}.`,
    };
  return { value };
}

function textField(
  text: string,
  max: number,
  { required, label }: { required: boolean; label: string },
): { value: string; error?: string } {
  if (length(text) > max)
    return { value: text, error: `Use at most ${group(max)} characters.` };
  const value = text.trim();
  if (!value && required) return { value, error: `Enter ${label}.` };
  if (/[\uD800-\uDFFF]/u.test(value))
    return { value, error: "Remove unsupported characters." };
  return { value };
}

// Models (BILLING.md, admin routes).

const MODEL_SLUG =
  /^[a-z0-9][a-z0-9_.-]*\/[a-z0-9][a-z0-9_.-]*(?::[a-z0-9][a-z0-9_.-]*)?$/;
const CAPABILITY = /^[a-z][a-z0-9_-]{0,31}$/;

export function modelIdError(value: string): string | null {
  const id = value.trim();
  if (!id) return "Enter the OpenRouter model ID.";
  if (
    id.length > 160 ||
    !MODEL_SLUG.test(id) ||
    ["openrouter/auto", "openrouter/free"].includes(id.split(":")[0])
  )
    return "Use a direct OpenRouter slug in lowercase, such as provider/model.";
  return null;
}

export interface ModelForm {
  id: string;
  name: string;
  description: string;
  inputRate: string;
  outputRate: string;
  requestFee: string;
  maxTokens: string;
  contextLength: string;
  capabilities: string;
  billingBasis: string;
  active: boolean;
}

export type ModelField = Exclude<keyof ModelForm, "active">;

export function readCapabilities(text: string): string[] {
  return text
    .split(/[,\s]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function checkModel(form: ModelForm): Checked<ModelInput, ModelField> {
  const errors: Errors<ModelField> = {};
  const idError = modelIdError(form.id);
  if (idError) errors.id = idError;
  const name = textField(form.name, 120, {
    required: true,
    label: "a display name",
  });
  if (name.error) errors.name = name.error;
  const description = textField(form.description, 2000, {
    required: false,
    label: "a description",
  });
  if (description.error) errors.description = description.error;
  const input = integerField(form.inputRate, "an input rate", 1, MAX_RATE);
  if (input.error) errors.inputRate = input.error;
  const output = integerField(form.outputRate, "an output rate", 1, MAX_RATE);
  if (output.error) errors.outputRate = output.error;
  const fee = form.requestFee.trim()
    ? integerField(form.requestFee, "a request fee", 0, MAX_CREDITS)
    : { value: 0 };
  if (fee.error) errors.requestFee = fee.error;
  const maxTokens = integerField(
    form.maxTokens,
    "the output limit",
    1,
    MAX_OUTPUT_TOKENS,
  );
  if (maxTokens.error) errors.maxTokens = maxTokens.error;
  let context: number | null = null;
  if (form.contextLength.trim()) {
    const read = integerField(
      form.contextLength,
      "a context length",
      1,
      MAX_CONTEXT_TOKENS,
    );
    if (read.error) errors.contextLength = read.error;
    else context = read.value;
  }
  if (context !== null && maxTokens.value !== null && context < maxTokens.value)
    errors.contextLength = "Use a context length of at least the output limit.";
  const capabilities = readCapabilities(form.capabilities);
  if (
    capabilities.length > 16 ||
    capabilities.some((item) => !CAPABILITY.test(item)) ||
    new Set(capabilities).size !== capabilities.length
  )
    errors.capabilities =
      "List up to 16 different words, such as text, vision or tools.";
  if (form.billingBasis !== "provider_cost" && form.billingBasis !== "tokens")
    errors.billingBasis = "Choose how requests are charged.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      id: form.id.trim(),
      name: name.value,
      description: description.value,
      input_rate: input.value!,
      output_rate: output.value!,
      request_fee: fee.value!,
      max_tokens: maxTokens.value!,
      context_length: context,
      capabilities: capabilities.length ? capabilities : ["text"],
      billing_basis: form.billingBasis as ModelInput["billing_basis"],
      active: form.active,
    },
  };
}

/** Only the fields that differ, for a model update. */
export function modelChanges(
  before: Omit<ModelInput, "id">,
  after: ModelInput,
): Partial<Omit<ModelInput, "id">> {
  const changes: Partial<Omit<ModelInput, "id">> = {};
  for (const key of Object.keys(after) as (keyof ModelInput)[]) {
    if (key === "id") continue;
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key]))
      (changes as Record<string, unknown>)[key] = after[key];
  }
  return changes;
}

// Promo codes.

const PROMO_CODE = /^[A-Za-z0-9_-]{1,64}$/;

export interface PromoForm {
  credits: string;
  maxRedemptions: string;
  perAccount: string;
  code: string;
  expires: string;
  eligible: string;
}

export type PromoField = keyof PromoForm;

/** Reads a `datetime-local` value in the browser's time zone. */
export function readLocalDateTime(value: string): number | null {
  if (
    !/^[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}(?::[0-9]{2})?$/.test(value)
  )
    return null;
  const time = new Date(value).getTime();
  return Number.isFinite(time) ? Math.floor(time / 1000) : null;
}

export function readAccountIds(text: string): string[] {
  return text
    .split(/[\s,;]+/)
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean);
}

export function checkPromo(
  form: PromoForm,
  now: number,
): Checked<Omit<PromoInput, "code"> & { code: string | null }, PromoField> {
  const errors: Errors<PromoField> = {};
  const credits = integerField(form.credits, "the credits", 1, MAX_CREDITS);
  if (credits.error) errors.credits = credits.error;
  const total = form.maxRedemptions.trim()
    ? integerField(form.maxRedemptions, "a limit", 1, MAX_REDEMPTIONS)
    : { value: 1 };
  if (total.error) errors.maxRedemptions = total.error;
  const perAccount = form.perAccount.trim()
    ? integerField(
        form.perAccount,
        "a limit",
        1,
        total.value ?? MAX_REDEMPTIONS,
      )
    : { value: 1 };
  if (perAccount.error)
    errors.perAccount =
      total.value !== null
        ? `Enter a whole number from 1 to the total limit (${group(total.value)}).`
        : perAccount.error;
  const code = form.code.trim();
  if (code && !PROMO_CODE.test(code))
    errors.code =
      "Use 1 to 64 letters, digits, hyphens or underscores, without spaces.";
  let expiresAt: number | null = null;
  if (form.expires.trim()) {
    expiresAt = readLocalDateTime(form.expires.trim());
    if (expiresAt === null || expiresAt < 0 || expiresAt > MAX_EXPIRY)
      errors.expires = "Enter a valid date and time.";
    else if (expiresAt <= now) errors.expires = "Choose a time in the future.";
  }
  let eligible: string[] | null = null;
  if (form.eligible.trim()) {
    eligible = readAccountIds(form.eligible);
    if (!eligible.length || eligible.length > 100)
      errors.eligible = "List 1 to 100 account IDs, or leave this empty.";
    else if (eligible.some((id) => !UUID_PATTERN.test(id)))
      errors.eligible = "Each account ID is a UUID, such as the ones in Users.";
    else if (new Set(eligible).size !== eligible.length)
      errors.eligible = "Remove the repeated account IDs.";
  }
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      credits: credits.value!,
      max_redemptions: total.value!,
      max_redemptions_per_account: perAccount.value!,
      code: code ? code.toUpperCase() : null,
      expires_at: expiresAt,
      eligible_user_ids: eligible ? [...eligible].sort() : null,
    },
  };
}

/** A random code for promos without a custom one, made before the request. */
export function randomPromoCode(
  random: (bytes: Uint8Array) => Uint8Array = (bytes) =>
    globalThis.crypto.getRandomValues(bytes),
): string {
  const bytes = random(new Uint8Array(12));
  return `KOZMO-${Array.from(bytes, (byte) =>
    byte.toString(16).padStart(2, "0"),
  )
    .join("")
    .toUpperCase()}`;
}

// Wallet adjustments.

export interface AdjustmentForm {
  userId: string;
  amount: string;
  reason: string;
}

export type AdjustmentField = keyof AdjustmentForm;

export function checkAdjustment(
  form: AdjustmentForm,
): Checked<
  { user_id: string; amount: number; reason: string },
  AdjustmentField
> {
  const errors: Errors<AdjustmentField> = {};
  const userId = form.userId.trim().toLowerCase();
  if (!userId) errors.userId = "Enter the account ID.";
  else if (!UUID_PATTERN.test(userId))
    errors.userId = "Enter the account ID from Users, a UUID.";
  let amount: number | null = null;
  if (!form.amount.trim()) errors.amount = "Enter the number of credits.";
  else {
    amount = readInteger(form.amount, {
      min: -MAX_CREDITS,
      max: MAX_CREDITS,
      signed: true,
    });
    if (amount === null)
      errors.amount = `Enter a whole number from −${group(MAX_CREDITS)} to ${group(MAX_CREDITS)}.`;
    else if (amount === 0) errors.amount = "Enter a number other than 0.";
  }
  const reason = textField(form.reason, 500, {
    required: true,
    label: "a reason",
  });
  if (reason.error) errors.reason = reason.error;
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { user_id: userId, amount: amount!, reason: reason.value },
  };
}

// Credit conversion and quotas.

export function checkRate(
  rate: string,
  reason: string,
): Checked<{ credits_per_usd: number; reason: string }, "rate" | "reason"> {
  const errors: Errors<"rate" | "reason"> = {};
  const value = integerField(rate, "a rate", 1, MAX_RATE);
  if (value.error) errors.rate = value.error;
  const why = textField(reason, 500, { required: true, label: "a reason" });
  if (why.error) errors.reason = why.error;
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: { credits_per_usd: value.value!, reason: why.value },
  };
}

export function checkLimits(
  daily: string,
  concurrent: string,
): Checked<{ daily: number; concurrent: number }, "daily" | "concurrent"> {
  const errors: Errors<"daily" | "concurrent"> = {};
  const day = integerField(daily, "a daily limit", 0, 10_000);
  if (day.error) errors.daily = day.error;
  const open = integerField(concurrent, "a limit", 1, 32);
  if (open.error) errors.concurrent = open.error;
  if (Object.keys(errors).length) return { ok: false, errors };
  return { ok: true, value: { daily: day.value!, concurrent: open.value! } };
}

// Reservation settlement.

const USD = /^(?:0|[1-9][0-9]{0,6})(?:\.[0-9]{1,30})?$/;

export interface ResolveForm {
  charged: string;
  reason: string;
  cost: string;
  confirmAbandoned: boolean;
}

export function checkResolution(
  form: ResolveForm,
  { reserved, pending }: { reserved: number; pending: boolean },
): Checked<Resolution, "charged" | "reason" | "cost" | "confirmAbandoned"> {
  const errors: Errors<"charged" | "reason" | "cost" | "confirmAbandoned"> = {};
  const charged = integerField(form.charged, "a charge", 0, reserved);
  if (charged.error)
    errors.charged = `Enter a whole number from 0 to the ${group(reserved)} held credits.`;
  const reason = textField(form.reason, 500, {
    required: true,
    label: "the evidence you checked",
  });
  if (reason.error) errors.reason = reason.error;
  const cost = form.cost.trim();
  if (cost && !USD.test(cost))
    errors.cost = "Enter a US dollar amount such as 0.0042, without a sign.";
  if (pending && !form.confirmAbandoned)
    errors.confirmAbandoned =
      "Confirm that the original request can no longer finish.";
  if (Object.keys(errors).length) return { ok: false, errors };
  return {
    ok: true,
    value: {
      charged: charged.value!,
      reason: reason.value,
      ...(cost ? { provider_cost_usd: cost } : {}),
      ...(pending ? { confirm_abandoned: true } : {}),
    },
  };
}
