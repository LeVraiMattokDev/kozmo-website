import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { ApiError, request } from "../lib/account/api";
import { errorMessage, waitText } from "../lib/account/errors";
import { formatChange, transactionLabel } from "../lib/account/format";
import {
  claimKey,
  claimOutcomeUnknown,
  finishClaim,
  promoDigest,
  type ClaimStorage,
} from "../lib/account/promoClaim";
import {
  approvedRedirect,
  deniedRedirect,
  emailError,
  nameError,
  newPasswordError,
  parseNativeRequest,
  promoCodeError,
  readResetToken,
  safeReturnPath,
  signInHref,
} from "../lib/account/validation";
import {
  KOMET_ACCESSORIES,
  KOMET_BODIES,
  KOMET_FACES,
  KOMET_PALETTES,
  KometAvatar,
  describeKometLook,
  readKometLook,
} from "../packages/ui/src/KometAvatar";

const challenge = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM";
const state = "desktop-state_123.~";
const redirectUri = "http://127.0.0.1:53124/callback";
const nativeQuery = (overrides: Record<string, string> = {}) =>
  `?${new URLSearchParams({ challenge, state, redirect_uri: redirectUri, ...overrides })}`;

test("email checks mirror the server", () => {
  assert.equal(emailError(" Member@Example.ch "), null);
  assert.equal(emailError("first.last+tag@sub.example.ch"), null);
  assert.equal(emailError(""), "Enter your email address.");
  for (const bad of [
    "no-at",
    "a@",
    "a@-bad.ch",
    "a..b@example.ch",
    "é@example.ch",
    "a@ex ample.ch",
  ])
    assert.equal(emailError(bad), "Enter a valid email address.", bad);
  assert.equal(
    emailError(`${"a".repeat(65)}@example.ch`),
    "Enter a valid email address.",
  );
});

test("password and name rules mirror the server", () => {
  assert.equal(newPasswordError(""), "Choose a password.");
  assert.equal(newPasswordError("elevenchars"), "Use at least 12 characters.");
  assert.equal(newPasswordError("twelve chars"), null);
  assert.equal(
    newPasswordError("x".repeat(257)),
    "Use at most 256 characters.",
  );
  assert.equal(nameError("  Ada  "), null);
  assert.equal(nameError("x".repeat(121)), "Use at most 120 characters.");
  assert.equal(
    nameError("line\nbreak"),
    "Remove line breaks and control characters.",
  );
});

test("promo codes accept the server's alphabet only", () => {
  assert.equal(promoCodeError(" kozmo_2026-x "), null);
  assert.equal(promoCodeError(""), "Enter a promo code.");
  assert.match(promoCodeError("has space")!, /letters, digits/);
  assert.match(promoCodeError("x".repeat(65))!, /up to 64/);
});

test("desktop sign-in requests are read strictly", () => {
  const parsed = parseNativeRequest(nativeQuery());
  assert.deepEqual(parsed, { challenge, state, redirectUri, port: 53124 });
  assert.equal(
    parseNativeRequest(nativeQuery({ redirect_uri: "http://[::1]:9/a/b" }))
      ?.port,
    9,
  );
  const broken: Record<string, string>[] = [
    { redirect_uri: "https://127.0.0.1:53124/callback" },
    { redirect_uri: "http://localhost:53124/callback" },
    { redirect_uri: "http://127.0.0.1/callback" },
    { redirect_uri: "http://127.0.0.1:0/callback" },
    { redirect_uri: "http://127.0.0.1:70000/callback" },
    { redirect_uri: "http://127.0.0.1:53124/callback?x=1" },
    { redirect_uri: "http://user@127.0.0.1:53124/callback" },
    { redirect_uri: "http://127.0.0.1.evil.example:53124/" },
    { challenge: challenge.slice(0, -1) + "B" },
    { challenge: "short" },
    { state: "" },
    { state: "has space" },
  ];
  for (const overrides of broken)
    assert.equal(
      parseNativeRequest(nativeQuery(overrides)),
      null,
      JSON.stringify(overrides),
    );
  assert.equal(parseNativeRequest(`${nativeQuery()}&state=again`), null);
  assert.equal(
    parseNativeRequest("?state=x&redirect_uri=http://127.0.0.1:1/"),
    null,
  );
});

test("declining and approving return only to the desktop's callback", () => {
  const request = parseNativeRequest(nativeQuery())!;
  assert.equal(
    deniedRedirect(request),
    `${redirectUri}?state=desktop-state_123.%7E&error=access_denied`,
  );
  const code = "c".repeat(43);
  const good = `${redirectUri}?code=${code}&state=${encodeURIComponent(state)}`;
  assert.equal(approvedRedirect(request, good), good);
  for (const bad of [
    `http://127.0.0.1:1/callback?code=${code}&state=${state}`,
    `${redirectUri}/x?code=${code}&state=${state}`,
    `${redirectUri}?code=${code}&state=other`,
    `${redirectUri}?code=${code}&code=${code}&state=${state}`,
    `${redirectUri}?code=${code}&state=${state}&next=https://evil.example`,
    `${redirectUri}?code=short&state=${state}`,
    "https://evil.example/",
    42,
  ])
    assert.equal(approvedRedirect(request, bad), null, String(bad));
});

test("reset tokens come from the fragment only", () => {
  const token = "A".repeat(43);
  assert.equal(readResetToken(`#token=${token}`), token);
  assert.equal(readResetToken(`#token=${token}&token=${token}`), null);
  assert.equal(readResetToken("#token=short"), null);
  assert.equal(readResetToken(""), null);
});

test("return paths are limited to a fixed list of pages", () => {
  assert.equal(safeReturnPath("/account/wallet/"), "/account/wallet/");
  assert.equal(safeReturnPath("/komets"), "/komets/");
  for (const unsafe of [
    null,
    "",
    "//evil.example/",
    "https://evil.example/account/",
    "/\\evil.example",
    "/account/../admin/",
    "/account/wallet/?x=1",
    "javascript:alert(1)",
  ])
    assert.equal(safeReturnPath(unsafe), "/account/", String(unsafe));
  assert.equal(signInHref("/pricing/"), "/login/?next=%2Fpricing%2F");
  assert.equal(signInHref("/account/"), "/login/");
});

function fakeFetch(
  respond: (url: string, init: RequestInit) => Response | Promise<Response>,
) {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetcher = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return respond(url, init);
  }) as typeof fetch;
  return { calls, fetcher };
}

const json = (
  status: number,
  body: unknown,
  headers: Record<string, string> = {},
) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });

test("the client sends same-origin JSON and never a credential", async () => {
  const { calls, fetcher } = fakeFetch(() => json(200, { ok: true }));
  await request(
    "POST",
    "/api/login",
    { body: { email: "a@b.ch", password: "p" } },
    fetcher,
  );
  const [{ url, init }] = calls;
  assert.equal(url, "/api/login");
  assert.equal(init.credentials, "same-origin");
  assert.equal(init.cache, "no-store");
  const headers = init.headers as Record<string, string>;
  assert.equal(headers["Content-Type"], "application/json");
  assert.equal(headers.Authorization, undefined);
  await request("GET", "/api/me", {}, fetcher);
  assert.equal(
    (calls[1].init.headers as Record<string, string>)["Content-Type"],
    undefined,
  );
  await assert.rejects(
    request("GET", "https://evil.example/api/me", {}, fetcher),
  );
});

test("the client turns failures into typed errors", async () => {
  const limited = fakeFetch(() =>
    json(
      429,
      { error: "Too many attempts.", code: "rate_limited" },
      { "Retry-After": "90" },
    ),
  );
  await assert.rejects(
    request("POST", "/api/login", {}, limited.fetcher),
    (error: ApiError) => {
      assert.equal(error.code, "rate_limited");
      assert.equal(error.retryAfter, 90);
      assert.equal(
        errorMessage(error, "sign-in"),
        "Too many attempts. Try again in 2 minutes.",
      );
      return true;
    },
  );
  const offline = fakeFetch(() =>
    Promise.reject(new TypeError("Failed to fetch")),
  );
  await assert.rejects(
    request("GET", "/api/me", {}, offline.fetcher),
    (error: ApiError) => {
      assert.equal(error.code, "network");
      assert.equal(
        errorMessage(error, "wallet"),
        "Could not reach Kozmo Cloud. Try again.",
      );
      return true;
    },
  );
  const html = fakeFetch(
    () => new Response("<h1>Not found</h1>", { status: 404 }),
  );
  await assert.rejects(request("GET", "/api/me", {}, html.fetcher), {
    code: "unavailable",
  });
  const odd = fakeFetch(() => new Response("ok", { status: 200 }));
  await assert.rejects(request("GET", "/api/me", {}, odd.fetcher), {
    code: "invalid_response",
  });
});

test("error copy covers each account failure", () => {
  const error = (code: string, status = 400) =>
    new ApiError(status, code, "Server text.");
  assert.equal(
    errorMessage(error("invalid_credentials", 401), "sign-in"),
    "Email or password is incorrect.",
  );
  assert.equal(
    errorMessage(error("invalid_credentials", 401), "delete"),
    "Password is incorrect.",
  );
  assert.match(
    errorMessage(error("invalid_request"), "reset"),
    /invalid or has expired/,
  );
  assert.match(
    errorMessage(error("invalid_request"), "native"),
    /Start again from the Kozmo app/,
  );
  assert.equal(
    errorMessage(error("invalid_request"), "profile"),
    "Server text.",
  );
  assert.match(
    errorMessage(error("komet_conflict", 409), "komet"),
    /another device/,
  );
  assert.equal(
    errorMessage(error("internal_error", 500), "load"),
    "Kozmo Cloud had a problem. Try again later.",
  );
  assert.equal(waitText(null), "in a moment");
  assert.equal(waitText(30), "in 30 seconds");
  assert.equal(waitText(3600), "in an hour");
});

function memoryStorage(): ClaimStorage & { data: Map<string, string> } {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (key) => data.get(key) ?? null,
    setItem: (key, value) => void data.set(key, value),
    removeItem: (key) => void data.delete(key),
  };
}

test("a promo claim keeps its key until the server answers", async () => {
  const storage = memoryStorage();
  let next = 0;
  const newKey = () => `00000000-0000-4000-8000-00000000000${next++}`;
  const digest = await promoDigest(" kozmo ");
  assert.equal(digest, await promoDigest("KOZMO"));
  assert.ok(![...storage.data.values()].join("").includes("KOZMO"));
  const first = claimKey(digest, storage, newKey);
  assert.equal(claimKey(digest, storage, newKey), first);
  assert.ok(
    ![...storage.data.values()].join("").toUpperCase().includes("KOZMO"),
  );
  assert.notEqual(claimKey(await promoDigest("OTHER"), storage, newKey), first);
  finishClaim(storage);
  assert.equal(storage.data.size, 0);
  assert.equal(claimOutcomeUnknown(new ApiError(0, "network", "")), true);
  assert.equal(
    claimOutcomeUnknown(new ApiError(503, "billing_busy", "")),
    true,
  );
  assert.equal(
    claimOutcomeUnknown(new ApiError(404, "promo_unavailable", "")),
    false,
  );
});

test("wallet entries read as plain changes", () => {
  assert.equal(formatChange(725), "+725");
  assert.equal(formatChange(-1200), "−1,200");
  assert.equal(transactionLabel({ kind: "promo" }), "Promo redemption");
  assert.equal(transactionLabel({ kind: "future_kind" }), "Other change");
});

test("Komet looks accept only the shared choices", () => {
  const look = {
    body: "flare",
    face: "research",
    palette: "jade",
    accessory: "crown",
  };
  assert.deepEqual(readKometLook(look), look);
  assert.equal(readKometLook({ ...look, accessory: "hat" }), null);
  assert.equal(readKometLook({ ...look, body: "toString" }), null);
  assert.equal(readKometLook(null), null);
  assert.equal(
    describeKometLook(readKometLook(look)!),
    "Flare, Ada, Jade, Crown",
  );
});

test("the avatar draws the body and face as one even-odd path", () => {
  const markup = renderToStaticMarkup(
    createElement(KometAvatar, {
      look: { body: "orb", face: "code", palette: "ember", accessory: "orbit" },
      title: "Orb",
    }),
  );
  assert.ok(
    markup.includes(`d="${KOMET_BODIES.orb.path} ${KOMET_FACES.code.path}"`),
  );
  assert.ok(markup.includes('fill-rule="evenodd"'));
  assert.ok(markup.includes(`stroke="${KOMET_PALETTES.ember.color}"`));
  assert.ok(markup.includes('<circle cx="241" cy="161" r="9"'));
  assert.ok(markup.includes('role="img"'));
});

// When the application repository sits next to this one, check the shared spec.
const spec = join(
  import.meta.dirname,
  "..",
  "..",
  "kozmo-app",
  "docs",
  "komet-avatars.md",
);
test(
  "avatar geometry matches the application's specification",
  { skip: !existsSync(spec) },
  () => {
    const doc = readFileSync(spec, "utf8");
    for (const [id, body] of Object.entries(KOMET_BODIES))
      assert.ok(doc.includes(`\`${body.path}\``), `body ${id}`);
    for (const [id, palette] of Object.entries(KOMET_PALETTES))
      assert.ok(doc.includes(`\`${palette.color}\``), `palette ${id}`);
    for (const [id, face] of Object.entries(KOMET_FACES))
      assert.match(
        doc,
        new RegExp(`\`${id}\`\\s*\\|\\s*${face.label}\\b`),
        `face ${id}`,
      );
    for (const [id, accessory] of Object.entries(KOMET_ACCESSORIES))
      if (accessory.art)
        assert.ok(doc.includes(accessory.art.path), `accessory ${id}`);
  },
);
