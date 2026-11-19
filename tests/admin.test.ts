import test from "node:test";
import assert from "node:assert/strict";
import { webcrypto } from "node:crypto";
import { ApiError } from "../lib/account/api";
import type { ClaimStorage } from "../lib/account/promoClaim";
import { safeReturnPath, signInHref } from "../lib/account/validation";
import { adminApi } from "../lib/admin/api";
import { adminErrorMessage } from "../lib/admin/errors";
import {
  describeAccessChange,
  desktopValueLabel,
  formatDecimal,
  formatExact,
  formatSignedDecimal,
  formatSignedExact,
  formatUsd,
} from "../lib/admin/format";
import {
  StorageBlockedError,
  finishPending,
  pendingKey,
  requestDigest,
} from "../lib/admin/requestKeys";
import {
  checkAdjustment,
  checkLimits,
  checkModel,
  checkPromo,
  checkRate,
  checkResolution,
  modelChanges,
  randomPromoCode,
  readInteger,
  type ModelForm,
} from "../lib/admin/validation";

const member = "2e760722-0c42-4b20-a230-d7fe61251cc5";

function memoryStorage(): ClaimStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

test("whole numbers are read exactly or refused", () => {
  assert.equal(readInteger("1,000", { min: 1, max: 5000 }), 1000);
  assert.equal(readInteger(" 42 ", { min: 1, max: 100 }), 42);
  assert.equal(readInteger("−5", { min: -10, max: 10, signed: true }), -5);
  assert.equal(readInteger("-0", { min: -1, max: 1, signed: true }), 0);
  for (const bad of ["1.5", "1e3", "0x10", "", "-5", "abc", "12 34x"])
    assert.equal(readInteger(bad, { min: 0, max: 10_000 }), null, bad);
  assert.equal(readInteger("10001", { min: 0, max: 10_000 }), null);
  assert.equal(readInteger("1 000 000", { min: 0, max: 2e6 }), 1_000_000);
  assert.equal(
    readInteger("-1,000", { min: -2000, max: 0, signed: true }),
    -1000,
  );
  // A decimal comma or a stray space is refused, not read as a larger number.
  for (const bad of ["1,5", "1,00", "12 34", "1,0000", "5,", ",5", "1 000,000"])
    assert.equal(
      readInteger(bad, { min: -1e12, max: 1e12, signed: true }),
      null,
      bad,
    );
  assert.equal(
    readInteger("99999999999999999", { min: 0, max: Number.MAX_VALUE }),
    null,
  );
});

const modelForm: ModelForm = {
  id: "fixture/console-created",
  name: "Console model",
  description: "",
  inputRate: "1000",
  outputRate: "2000",
  requestFee: "",
  maxTokens: "32",
  contextLength: "4096",
  capabilities: "text, Vision",
  billingBasis: "tokens",
  active: true,
};

test("model forms mirror the catalog rules", () => {
  const checked = checkModel(modelForm);
  assert.ok(checked.ok);
  assert.deepEqual(checked.value, {
    id: "fixture/console-created",
    name: "Console model",
    description: "",
    input_rate: 1000,
    output_rate: 2000,
    request_fee: 0,
    max_tokens: 32,
    context_length: 4096,
    capabilities: ["text", "vision"],
    billing_basis: "tokens",
    active: true,
  });
  const bad = checkModel({
    ...modelForm,
    id: "openrouter/auto",
    inputRate: "0",
    maxTokens: "500000",
    contextLength: "16",
    capabilities: "text, text",
    billingBasis: "flat",
  });
  assert.ok(!bad.ok);
  assert.deepEqual(Object.keys(bad.errors).sort(), [
    "billingBasis",
    "capabilities",
    "id",
    "inputRate",
    "maxTokens",
  ]);
  const shortContext = checkModel({ ...modelForm, contextLength: "16" });
  assert.ok(!shortContext.ok);
  assert.match(shortContext.errors.contextLength!, /at least the output/);
  assert.ok(!checkModel({ ...modelForm, id: "Fixture/Upper" }).ok);
});

test("model edits send only the changed fields", () => {
  const checked = checkModel({ ...modelForm, active: false });
  assert.ok(checked.ok);
  const before = { ...checked.value, active: true } as Record<string, unknown>;
  delete before.id;
  assert.deepEqual(
    modelChanges(before as Parameters<typeof modelChanges>[0], checked.value),
    { active: false },
  );
});

test("promo forms check limits, codes, expiry and targets", () => {
  const now = 1_800_000_000;
  const checked = checkPromo(
    {
      credits: "100",
      maxRedemptions: "3",
      perAccount: "",
      code: " kozmo-beta-100 ",
      expires: "",
      eligible: `${member.toUpperCase()}\n`,
    },
    now,
  );
  assert.ok(checked.ok);
  assert.deepEqual(checked.value, {
    credits: 100,
    max_redemptions: 3,
    max_redemptions_per_account: 1,
    code: "KOZMO-BETA-100",
    expires_at: null,
    eligible_user_ids: [member],
  });
  const bad = checkPromo(
    {
      credits: "0",
      maxRedemptions: "2",
      perAccount: "3",
      code: "has space",
      expires: "2020-01-01T00:00",
      eligible: `${member} ${member}`,
    },
    now,
  );
  assert.ok(!bad.ok);
  assert.deepEqual(Object.keys(bad.errors).sort(), [
    "code",
    "credits",
    "eligible",
    "expires",
    "perAccount",
  ]);
  const code = randomPromoCode((bytes) => bytes.fill(171));
  assert.equal(code, `KOZMO-${"AB".repeat(12)}`);
  assert.match(randomPromoCode(), /^KOZMO-[0-9A-F]{24}$/);
});

test("adjustments need an account, a nonzero amount and a reason", () => {
  const checked = checkAdjustment({
    userId: ` ${member.toUpperCase()} `,
    amount: "-1,250",
    reason: "  Refund  ",
  });
  assert.ok(checked.ok);
  assert.deepEqual(checked.value, {
    user_id: member,
    amount: -1250,
    reason: "Refund",
  });
  const bad = checkAdjustment({
    userId: "not-a-uuid",
    amount: "0",
    reason: "x".repeat(501),
  });
  assert.ok(!bad.ok);
  assert.deepEqual(Object.keys(bad.errors).sort(), [
    "amount",
    "reason",
    "userId",
  ]);
  assert.ok(
    !checkAdjustment({ userId: member, amount: "1000000000001", reason: "a" })
      .ok,
  );
});

test("rates, quotas and hold resolutions follow the service ranges", () => {
  assert.deepEqual(checkRate("1,200,000", "Price change"), {
    ok: true,
    value: { credits_per_usd: 1_200_000, reason: "Price change" },
  });
  assert.ok(!checkRate("0", "").ok);
  assert.deepEqual(checkLimits("0", "32"), {
    ok: true,
    value: { daily: 0, concurrent: 32 },
  });
  assert.ok(!checkLimits("10001", "0").ok);
  const resolved = checkResolution(
    { charged: "3", reason: "Checked", cost: "0.0042", confirmAbandoned: true },
    { reserved: 10, pending: true },
  );
  assert.deepEqual(resolved, {
    ok: true,
    value: {
      charged: 3,
      reason: "Checked",
      provider_cost_usd: "0.0042",
      confirm_abandoned: true,
    },
  });
  const refused = checkResolution(
    { charged: "11", reason: "", cost: "-1", confirmAbandoned: false },
    { reserved: 10, pending: true },
  );
  assert.ok(!refused.ok);
  assert.deepEqual(Object.keys(refused.errors).sort(), [
    "charged",
    "confirmAbandoned",
    "cost",
    "reason",
  ]);
});

test("amounts are shown exactly as the service states them", () => {
  assert.equal(
    formatDecimal("12345678901234567890"),
    "12,345,678,901,234,567,890",
  );
  assert.equal(
    formatDecimal("-1234.000000000000000000000000000001"),
    "−1,234.000000000000000000000000000001",
  );
  assert.equal(formatSignedDecimal("5"), "+5");
  assert.equal(formatSignedDecimal("-0"), "0");
  assert.equal(formatSignedDecimal("-12"), "−12");
  assert.equal(formatUsd("0.000123"), "US$0.000123");
  assert.equal(formatUsd(null), "None");
  assert.equal(formatExact(1_000_000_000_000), "1,000,000,000,000");
  assert.equal(formatExact(2 ** 53), "Too large to show exactly");
  assert.equal(formatSignedExact(-5), "−5");
  assert.equal(formatSignedExact(105), "+105");
});

test("report values and access changes read as plain words", () => {
  assert.equal(desktopValueLabel("provider", "claude"), "Claude Code");
  assert.equal(desktopValueLabel("provider", "codex"), "Codex");
  assert.equal(desktopValueLabel("os", "macos"), "macOS");
  assert.equal(desktopValueLabel("release", "0.16"), "Kozmo 0.16");
  assert.equal(desktopValueLabel("provider", "unknown-cli"), "unknown-cli");
  assert.equal(
    describeAccessChange({
      previous_role: "user",
      role: "admin",
      previous_disabled: 0,
      disabled: 0,
    }),
    "Member → Administrator",
  );
  assert.equal(
    describeAccessChange({
      previous_role: "user",
      role: "user",
      previous_disabled: false,
      disabled: true,
    }),
    "Active → Disabled",
  );
});

test("a pending request keeps its key until the service answers", async () => {
  const storage = memoryStorage();
  const subtle = webcrypto.subtle as unknown as SubtleCrypto;
  const action = await requestDigest(
    ["admin", "adjustment", { user_id: member, amount: 5, reason: "Refund" }],
    subtle,
  );
  const other = await requestDigest(
    ["admin", "adjustment", { user_id: member, amount: 6, reason: "Refund" }],
    subtle,
  );
  assert.notEqual(action, other);
  let next = 0;
  const keys = [
    "11111111-1111-4111-8111-111111111111",
    "22222222-2222-4222-8222-222222222222",
    "33333333-3333-4333-8333-333333333333",
  ];
  const options = { now: 1000, newKey: () => keys[next++] };
  const first = pendingKey(action, storage, options);
  assert.equal(pendingKey(action, storage, options), first);
  // A different action in between does not lose the first one's key.
  const second = pendingKey(other, storage, options);
  assert.notEqual(second, first);
  assert.equal(pendingKey(action, storage, options), first);

  const stored = [...storage.data.values()].join();
  assert.ok(!stored.includes(member) && !stored.includes("Refund"));

  finishPending(action, storage, 1000);
  assert.equal(pendingKey(action, storage, options), keys[2]);
  // Entries expire after a day.
  assert.equal(
    pendingKey(other, storage, { now: 1000 + 86_400, newKey: () => keys[0] }),
    keys[0],
  );
});

test("a blocked tab storage stops the request before it is sent", () => {
  assert.throws(() => pendingKey("a".repeat(64), null), StorageBlockedError);
  const dropping: ClaimStorage = {
    getItem: () => null,
    setItem: () => undefined,
    removeItem: () => undefined,
  };
  assert.throws(
    () => pendingKey("a".repeat(64), dropping),
    StorageBlockedError,
  );
  const throwing: ClaimStorage = {
    getItem: () => {
      throw new Error("denied");
    },
    setItem: () => undefined,
    removeItem: () => undefined,
  };
  assert.throws(
    () => pendingKey("a".repeat(64), throwing),
    StorageBlockedError,
  );
  assert.match(adminErrorMessage(new StorageBlockedError()), /storage/);
});

test("the operator client calls only fixed same-origin paths", async () => {
  const calls: { url: string; init: RequestInit }[] = [];
  const original = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  }) as typeof fetch;
  try {
    await adminApi.users(member);
    await adminApi.finance("30", "2026-11-18~fixture/model");
    await adminApi.analytics("14", null);
    await adminApi.activity("7");
    await adminApi.adjust({ user_id: member, amount: 5, reason: "r" }, "key-1");
    await adminApi.setPromoActive(member, false);
  } finally {
    globalThis.fetch = original;
  }
  assert.deepEqual(
    calls.map((call) => call.url),
    [
      `/api/admin/users?limit=50&after=${member}`,
      "/api/admin/finance?days=30&after=2026-11-18%7Efixture%2Fmodel",
      "/api/admin/analytics?days=14",
      "/api/admin/activity",
      "/api/admin/adjustments",
      `/api/admin/promos/${member}`,
    ],
  );
  const adjust = calls[4].init;
  assert.equal(adjust.method, "POST");
  assert.equal(
    (adjust.headers as Record<string, string>)["Idempotency-Key"],
    "key-1",
  );
  assert.equal(adjust.credentials, "same-origin");
  assert.equal(adjust.cache, "no-store");
  assert.throws(() => adminApi.updateUser("../me", { disabled: true }));
  assert.throws(() =>
    adminApi.resolveReservation("x/../y", { charged: 0, reason: "r" }),
  );
});

test("console pages are allowed return paths after sign-in", () => {
  assert.equal(safeReturnPath("/admin/promos"), "/admin/promos/");
  assert.equal(signInHref("/admin/"), "/login/?next=%2Fadmin%2F");
  assert.equal(safeReturnPath("/admin/../account/"), "/account/");
  assert.equal(safeReturnPath("/admin/unknown/"), "/account/");
});

test("operator errors explain the service's refusals", () => {
  assert.equal(
    adminErrorMessage(new ApiError(0, "network", "x")),
    "Could not reach Kozmo Cloud. Try again.",
  );
  assert.match(
    adminErrorMessage(new ApiError(409, "last_admin", "x")),
    /at least one active administrator/,
  );
  assert.equal(
    adminErrorMessage(
      new ApiError(
        400,
        "invalid_request",
        "credits must be an integer from 1 to 1000000000000.",
      ),
    ),
    "credits must be an integer from 1 to 1000000000000.",
  );
});
