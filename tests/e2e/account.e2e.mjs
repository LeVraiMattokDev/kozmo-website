// Drives the exported account pages against the real Kozmo Cloud service.
// Started by scripts/e2e.mjs, which provides the environment below.

import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash, randomBytes } from "node:crypto";
import { once } from "node:events";
import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { createRequire } from "node:module";
import { join } from "node:path";
import { after, afterEach, before, describe, it } from "node:test";

const env = process.env;
const require = createRequire(join(env.E2E_APP, "package.json"));
const { chromium, request } = require("playwright");
const { expect } = require("@playwright/test");

const origin = env.E2E_ORIGIN;
const callbackPort = Number(env.E2E_CALLBACK_PORT);
const password = "Fixture account password 1";
const newPassword = "Fixture account password 2";
const email = "member@example.invalid";
const adminEmail = "operator@example.invalid";
const promo = { code: "KOZMO_E2E_725", credits: 725, max_redemptions: 5 };
const model = {
  id: "fixture/text-small",
  name: "Fixture Text Model",
  input_rate: 1_000_000,
  output_rate: 2_000_000,
  max_tokens: 64,
  description: "Loopback test fixture",
  context_length: 4096,
  request_fee: 7,
};

// The Content-Security-Policy the account pages get in production.
const nginx = readFileSync(env.E2E_NGINX, "utf8");
const csp = /add_header Content-Security-Policy "([^"]+)" always;/.exec(
  nginx,
)?.[1];
assert.ok(csp, "deploy/nginx.conf must set a Content-Security-Policy");
const accountPath =
  /^\/(login|register|forgot-password|reset-password|account|pricing|komets|native|admin)(\/|$)/;
const consolePages = [
  ["/admin/", "Wallet totals"],
  ["/admin/finance/", "Global credits"],
  ["/admin/settlement/", "Credit conversion"],
  ["/admin/models/", "Model catalog"],
  ["/admin/promos/", "Create a promo code"],
  ["/admin/adjustments/", "Adjust a wallet"],
  ["/admin/users/", "User directory"],
  ["/admin/activity/", "Registrations"],
  ["/admin/analytics/", "Reporting accounts per day"],
];

let browser;
let callbackServer;
const callbacks = [];
const problems = [];

before(async () => {
  browser = await chromium.launch();
  callbackServer = createServer((incoming, response) => {
    const url = new URL(incoming.url, `http://127.0.0.1:${callbackPort}`);
    callbacks.push(url);
    response
      .writeHead(url.pathname === "/callback" ? 200 : 404, {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "no-store",
      })
      .end("Return to Kozmo to finish signing in.");
  });
  callbackServer.listen(callbackPort, "127.0.0.1");
  await once(callbackServer, "listening");
});

after(async () => {
  await browser?.close();
  await new Promise((done) => {
    callbackServer?.close(done);
    callbackServer?.closeAllConnections();
  });
});

async function newPage({ width = 1280 } = {}) {
  const context = await browser.newContext({
    baseURL: origin,
    viewport: { width, height: 900 },
    locale: "en-GB",
    serviceWorkers: "block",
  });
  await context.route("**/*", async (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (
      url.origin !== origin &&
      url.origin !== `http://127.0.0.1:${callbackPort}`
    ) {
      problems.push(`request outside the test origins: ${url.origin}`);
      return route.abort("blockedbyclient");
    }
    if (
      url.origin === origin &&
      req.resourceType() === "document" &&
      accountPath.test(url.pathname)
    ) {
      const response = await route.fetch({ maxRedirects: 0 });
      return route.fulfill({
        response,
        headers: { ...response.headers(), "content-security-policy": csp },
      });
    }
    return route.continue();
  });
  const page = await context.newPage();
  page.setDefaultTimeout(8_000);
  page.on("pageerror", (error) =>
    problems.push(`page error: ${error.message}`),
  );
  page.on("console", (message) => {
    if (/Content.Security.Policy|Refused to/i.test(message.text()))
      problems.push(`CSP: ${message.text()}`);
  });
  return { context, page };
}

function shot(page, name) {
  return page.screenshot({
    path: join(env.E2E_OUTPUT, `${name}.png`),
    fullPage: true,
  });
}

async function noHorizontalScroll(page) {
  const overflow = await page.evaluate(
    () =>
      document.documentElement.scrollWidth -
      document.documentElement.clientWidth,
  );
  assert.ok(overflow <= 0, `${page.url()} scrolls sideways by ${overflow}px`);
}

async function apiClient(headers = {}) {
  return request.newContext({
    baseURL: origin,
    extraHTTPHeaders: { Origin: origin, ...headers },
  });
}

async function api(client, method, path, data) {
  const response = await client.fetch(path, { method, data });
  const body = await response.json();
  return { status: response.status(), body };
}

// The operator path the Cloud tests use: register, promote with the CLI, sign in.
let operator;
async function operatorClient() {
  if (operator) return operator;
  const client = await apiClient();
  const registered = await api(client, "POST", "/api/register", {
    email: adminEmail,
    password,
  });
  assert.equal(registered.status, 201);
  execFileSync(
    env.E2E_PYTHON,
    [
      "-m",
      "cloud",
      "--db",
      env.E2E_DB,
      "grant-admin",
      "--account-id",
      registered.body.id,
    ],
    {
      cwd: env.E2E_APP,
      env: { PATH: env.PATH, PYTHONDONTWRITEBYTECODE: "1" },
      timeout: 10_000,
    },
  );
  assert.equal(
    (await api(client, "POST", "/api/login", { email: adminEmail, password }))
      .status,
    200,
  );
  operator = client;
  return client;
}

function pkce() {
  const verifier = randomBytes(32).toString("base64url");
  return {
    verifier,
    challenge: createHash("sha256").update(verifier).digest("base64url"),
    state: randomBytes(32).toString("base64url"),
    redirectUri: `http://127.0.0.1:${callbackPort}/callback`,
  };
}

function authorizeUrl(attempt) {
  // The same parameter order as the desktop app's pkce.rs.
  const query = new URLSearchParams({
    challenge: attempt.challenge,
    state: attempt.state,
    redirect_uri: attempt.redirectUri,
  });
  return `/native/authorize/?${query}`;
}

async function signIn(page, address, secret) {
  await page.getByLabel("Email address", { exact: true }).fill(address);
  await page.getByLabel("Password", { exact: true }).fill(secret);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

describe(
  "account pages on the real Kozmo Cloud service",
  { concurrency: false },
  () => {
    let context;
    let page;

    before(async () => {
      ({ context, page } = await newPage());
    });
    afterEach(async (t) => {
      // Keep the last state of each step for review and for failures.
      const name = t.name.replace(/\W+/g, "-").slice(0, 60);
      await page
        ?.screenshot({ path: join(env.E2E_OUTPUT, `step-${name}.png`) })
        .catch(() => {});
    });
    after(() => context?.close());
    after(() => assert.deepEqual(problems, []));

    it("keeps credentials out of the URL when a form is sent before its script runs", async () => {
      const early = await browser.newContext({
        baseURL: origin,
        javaScriptEnabled: false,
      });
      try {
        const form = await early.newPage();
        for (const [path, secretField] of [
          ["/login/", "password"],
          ["/register/", "new-password"],
          ["/forgot-password/", null],
        ]) {
          await form.goto(path);
          await form.fill('input[name="email"]', email);
          const last = secretField
            ? `input[name="${secretField}"]`
            : 'input[name="email"]';
          if (secretField) await form.fill(last, password);
          const [sent] = await Promise.all([
            form.waitForRequest((item) => item.resourceType() === "document"),
            form.press(last, "Enter"),
          ]);
          assert.equal(sent.method(), "POST", path);
          assert.equal(new URL(sent.url()).search, "", path);
        }
      } finally {
        await early.close();
      }
    });

    it("creates an account, with inline validation first", async () => {
      await page.goto("/");
      const header = page.getByRole("navigation", { name: "User menu" });
      await expect(
        header.getByRole("link", { name: "Register", exact: true }),
      ).toBeVisible();
      await header.getByRole("link", { name: "Login", exact: true }).click();
      await expect(page).toHaveURL(`${origin}/login/`);
      await page.getByRole("link", { name: "Create an account" }).click();
      await expect(page).toHaveURL(`${origin}/register/`);

      const create = page.getByRole("button", { name: "Create account" });
      await create.click();
      await expect(page.getByText("Enter your email address.")).toBeVisible();
      await expect(
        page.getByLabel("Email address", { exact: true }),
      ).toBeFocused();
      await page
        .getByLabel("Email address", { exact: true })
        .fill("Member@Example.invalid ");
      await page.getByLabel("New password", { exact: true }).fill("short");
      await create.click();
      await expect(page.getByText("Use at least 12 characters.")).toBeVisible();

      await page.getByLabel("Display name (optional)").fill("Fixture Member");
      await page.getByLabel("New password", { exact: true }).fill(password);
      await shot(page, "register");
      await create.click();
      await expect(page).toHaveURL(`${origin}/account/`);
      await expect(
        page.getByRole("heading", { name: "Fixture Member" }),
      ).toBeVisible();
      await expect(page.getByText(email, { exact: true })).toBeVisible();
      await expect(
        header.getByRole("link", { name: "Account", exact: true }),
      ).toBeVisible();
      // Only administrators get the console link.
      await expect(header.getByRole("link", { name: "Admin" })).toHaveCount(0);

      const cookie = (await context.cookies()).find(
        (item) => item.name === "kozmo_session",
      );
      assert.ok(cookie?.httpOnly && cookie.sameSite === "Lax");
      const stored = await page.evaluate(() =>
        JSON.stringify({ ...localStorage, ...sessionStorage }),
      );
      assert.ok(!stored.includes(password) && !stored.includes(cookie.value));
      await shot(page, "account");
    });

    it("refuses an address that is already registered", async () => {
      const other = await newPage();
      await other.page.goto("/register/");
      await other.page.getByLabel("Email address", { exact: true }).fill(email);
      await other.page
        .getByLabel("New password", { exact: true })
        .fill(password);
      await other.page.getByRole("button", { name: "Create account" }).click();
      await expect(
        other.page
          .getByRole("main")
          .getByRole("alert")
          .filter({ hasText: "An account already uses that email address." }),
      ).toBeVisible();
      await other.context.close();
    });

    it("signs out and signs in again, ignoring an unsafe return path", async () => {
      await page.getByRole("button", { name: "Sign out", exact: true }).click();
      await expect(page).toHaveURL(`${origin}/login/`);
      await expect(
        page
          .getByRole("navigation", { name: "User menu" })
          .getByRole("link", { name: "Login", exact: true }),
      ).toBeVisible();
      assert.equal((await api(context.request, "GET", "/api/me")).status, 401);

      await page.goto("/login/?next=%2F%2Fevil.example%2F");
      await signIn(page, email, "Wrong password 123");
      await expect(page.getByRole("main").getByRole("alert")).toHaveText(
        "Email or password is incorrect.",
      );
      await shot(page, "sign-in-error");
      await page.getByLabel("Password", { exact: true }).fill(password);
      await page.getByRole("button", { name: "Sign in", exact: true }).click();
      await expect(page).toHaveURL(`${origin}/account/`);

      await page.getByRole("button", { name: "Sign out", exact: true }).click();
      await expect(page).toHaveURL(`${origin}/login/`);
      await page.goto("/login/?next=%2Faccount%2Fwallet%2F");
      await signIn(page, email, password);
      await expect(page).toHaveURL(`${origin}/account/wallet/`);
    });

    it("resets the password from the emailed link", async () => {
      await page.goto("/account/");
      await page.getByRole("button", { name: "Sign out", exact: true }).click();
      await expect(page).toHaveURL(`${origin}/login/`);
      await page.getByRole("link", { name: "Forgot your password?" }).click();
      await expect(page).toHaveURL(`${origin}/forgot-password/`);
      await page.getByLabel("Email address", { exact: true }).fill(email);
      await page.getByRole("button", { name: "Send reset link" }).click();
      await expect(
        page.getByRole("heading", { name: "Check your email" }),
      ).toBeFocused();

      let message;
      for (let tries = 0; tries < 50 && !message; tries++) {
        try {
          message = JSON.parse(
            readFileSync(env.E2E_OUTBOX, "utf8").trim().split("\n").at(-1),
          );
        } catch {
          await new Promise((done) => setTimeout(done, 100));
        }
      }
      assert.equal(message?.to, email);
      const link = /(http:\/\/\S+\/reset-password#token=\S+)/.exec(
        message.body,
      )?.[1];
      assert.ok(link, "the email contains the reset link");

      await page.goto(link);
      await expect(
        page.getByLabel("New password", { exact: true }),
      ).toBeVisible();
      assert.ok(
        !page.url().includes("token"),
        "the token is removed from the address bar",
      );
      await page.getByRole("button", { name: "Change password" }).click();
      await expect(page.getByText("Choose a password.")).toBeVisible();
      await page.getByLabel("New password", { exact: true }).fill(newPassword);
      await shot(page, "reset-password");
      await page.getByRole("button", { name: "Change password" }).click();
      await expect(
        page.getByRole("heading", { name: "Password changed" }),
      ).toBeFocused();

      // The link works once.
      await page.goto(link);
      await page.getByLabel("New password", { exact: true }).fill(newPassword);
      await page.getByRole("button", { name: "Change password" }).click();
      await expect(page.getByRole("main").getByRole("alert")).toContainText(
        "This reset link is invalid or has expired.",
      );

      await page.goto("/reset-password/");
      await expect(
        page.getByRole("heading", { name: "This link is incomplete" }),
      ).toBeVisible();

      await page.goto("/login/");
      await signIn(page, email, newPassword);
      await expect(page).toHaveURL(`${origin}/account/`);
    });

    it("redeems a promo code created by the operator", async () => {
      const admin = await operatorClient();
      assert.equal(
        (await api(admin, "POST", "/api/admin/promos", promo)).status,
        201,
      );
      assert.equal(
        (await api(admin, "POST", "/api/admin/models", model)).status,
        201,
      );

      await page.goto("/account/wallet/");
      const balance = page
        .locator(".stat-list > div")
        .filter({ hasText: "Spendable credits" })
        .locator("dd");
      await expect(balance).toHaveText("0");
      await page.getByRole("button", { name: "Redeem code" }).click();
      await expect(page.getByText("Enter a promo code.")).toBeVisible();
      await page
        .getByRole("textbox", { name: "Promo code" })
        .fill("NOT-A-REAL-CODE");
      await page.getByRole("button", { name: "Redeem code" }).click();
      await expect(page.getByRole("main").getByRole("alert")).toHaveText(
        "This code is not valid, has expired or has already been used.",
      );
      await page
        .getByRole("textbox", { name: "Promo code" })
        .fill(promo.code.toLowerCase());
      await page.getByRole("button", { name: "Redeem code" }).click();
      await expect(
        page.getByRole("status").filter({ hasText: "Added 725 credits" }),
      ).toBeVisible();
      await expect(balance).toHaveText("725");
      await expect(
        page.getByRole("rowheader", { name: "Promo redemption" }),
      ).toBeVisible();
      await shot(page, "wallet");

      await page.getByRole("textbox", { name: "Promo code" }).fill(promo.code);
      await page.getByRole("button", { name: "Redeem code" }).click();
      await expect(
        page.getByText("This claim already added 725 credits to your wallet."),
      ).toBeVisible();
      await expect(
        page.getByRole("rowheader", { name: "Promo redemption" }),
      ).toHaveCount(1);
    });

    it("lists model prices for a signed-in account only", async () => {
      await page.goto("/pricing/");
      await expect(page.getByText(model.name, { exact: true })).toBeVisible();
      await expect(page.getByText(model.id, { exact: true })).toBeVisible();
      await shot(page, "pricing");
      const anonymous = await newPage();
      await anonymous.page.goto("/pricing/");
      await expect(
        anonymous.page.getByText(
          "Sign in to see the models Kozmo Cloud offers",
        ),
      ).toBeVisible();
      await anonymous.context.close();
    });

    it("approves a desktop sign-in after signing in on the request page", async () => {
      const desktop = await newPage();
      const attempt = pkce();
      callbacks.length = 0;
      await desktop.page.goto(authorizeUrl(attempt));
      await expect(
        desktop.page.getByText(`Waiting on local port ${callbackPort}`),
      ).toBeVisible();
      await shot(desktop.page, "native-sign-in");
      await signIn(desktop.page, email, newPassword);
      await expect(
        desktop.page.getByRole("heading", { name: "Signed in as" }),
      ).toBeVisible();
      await expect(
        desktop.page.getByText(email, { exact: true }),
      ).toBeVisible();
      assert.equal(
        callbacks.length,
        0,
        "nothing reaches the desktop before approval",
      );
      await shot(desktop.page, "native-approve");
      await desktop.page
        .getByRole("button", { name: "Allow desktop sign-in" })
        .click();
      await expect(
        desktop.page.getByText("Return to Kozmo to finish signing in."),
      ).toBeVisible();

      assert.equal(callbacks.length, 1);
      const [callback] = callbacks;
      assert.equal(callback.pathname, "/callback");
      assert.equal(callback.searchParams.get("state"), attempt.state);
      const code = callback.searchParams.get("code");
      assert.match(code, /^[A-Za-z0-9_-]{43}$/);

      // Exchange the code exactly as the desktop app does.
      const anonymous = await request.newContext({ baseURL: origin });
      const token = await api(anonymous, "POST", "/api/native/token", {
        code,
        verifier: attempt.verifier,
        redirect_uri: attempt.redirectUri,
      });
      assert.equal(token.status, 200);
      const native = await request.newContext({
        baseURL: origin,
        extraHTTPHeaders: {
          Authorization: `Bearer ${token.body.access_token}`,
        },
      });
      assert.equal((await api(native, "GET", "/api/me")).body.email, email);
      await desktop.context.close();

      // Revoke it from the sessions page.
      await page.goto("/account/sessions/");
      const row = page
        .getByRole("row")
        .filter({ has: page.getByRole("rowheader", { name: "Desktop app" }) });
      await expect(row).toHaveCount(1);
      await shot(page, "sessions");
      await row.getByRole("button", { name: /Revoke session/ }).click();
      await expect(
        page.getByText("Desktop app session revoked."),
      ).toBeVisible();
      await expect(row).toHaveCount(0);
      assert.equal((await api(native, "GET", "/api/wallet")).status, 401);
      await native.dispose();
      await anonymous.dispose();
    });

    it("lets a signed-in user decline, and rejects broken requests", async () => {
      const attempt = pkce();
      callbacks.length = 0;
      await page.goto(authorizeUrl(attempt));
      await expect(
        page.getByRole("heading", { name: "Signed in as" }),
      ).toBeFocused();
      await page.getByRole("link", { name: "Cancel", exact: true }).click();
      await expect(page.getByText("Return to Kozmo")).toBeVisible();
      assert.deepEqual(Object.fromEntries(callbacks[0].searchParams), {
        state: attempt.state,
        error: "access_denied",
      });

      const broken = new URLSearchParams({
        challenge: attempt.challenge,
        state: attempt.state,
        redirect_uri: "https://evil.example/callback",
      });
      await page.goto(`/native/authorize/?${broken}`);
      await expect(
        page.getByRole("heading", { name: "This sign-in link is not valid" }),
      ).toBeVisible();
      await expect(page.getByRole("link", { name: "Cancel" })).toHaveCount(0);
      await shot(page, "native-invalid");
    });

    it("declines while signed out, and registers during a desktop sign-in", async () => {
      const fresh = await newPage();
      const declined = pkce();
      callbacks.length = 0;
      await fresh.page.goto(authorizeUrl(declined));
      await expect(
        fresh.page.getByRole("heading", { name: "Sign in to continue" }),
      ).toBeVisible();
      await fresh.page
        .getByRole("link", { name: "Cancel", exact: true })
        .click();
      await expect(fresh.page.getByText("Return to Kozmo")).toBeVisible();
      assert.deepEqual(Object.fromEntries(callbacks[0].searchParams), {
        state: declined.state,
        error: "access_denied",
      });

      const attempt = pkce();
      callbacks.length = 0;
      await fresh.page.goto(authorizeUrl(attempt));
      await fresh.page
        .getByRole("button", { name: "Create an account", exact: true })
        .click();
      await expect(
        fresh.page.getByRole("heading", { name: "Create a Kozmo account" }),
      ).toBeFocused();
      await fresh.page
        .getByLabel("Email address", { exact: true })
        .fill("desktop@example.invalid");
      await fresh.page
        .getByLabel("New password", { exact: true })
        .fill(password);
      await fresh.page.getByRole("button", { name: "Create account" }).click();
      await expect(
        fresh.page.getByRole("heading", { name: "Signed in as" }),
      ).toBeVisible();
      assert.equal(callbacks.length, 0, "registration alone approves nothing");
      await fresh.page
        .getByRole("button", { name: "Allow desktop sign-in" })
        .click();
      await expect(
        fresh.page.getByText("Return to Kozmo to finish signing in."),
      ).toBeVisible();
      assert.equal(callbacks[0].searchParams.get("state"), attempt.state);
      assert.match(callbacks[0].searchParams.get("code"), /^[\w-]{43}$/);
      await fresh.context.close();
    });

    it("saves a Komet look and handles an edit from another desktop", async () => {
      await page.goto("/komets/");
      await expect(page.getByText("No look saved yet.")).toBeVisible();
      await page.getByRole("radio", { name: "Flare" }).check();
      await page.getByRole("radio", { name: "Ada" }).check();
      await page.getByRole("radio", { name: "Jade" }).check();
      await page.getByRole("radio", { name: "Crown" }).check();
      await expect(
        page.getByRole("img", { name: "Preview: Flare, Ada, Jade, Crown" }),
      ).toBeVisible();
      await page.getByRole("button", { name: "Save to account" }).click();
      await expect(
        page.getByRole("status").filter({ hasText: "Saved to your account." }),
      ).toBeVisible();
      await shot(page, "komets");
      const saved = (await api(context.request, "GET", "/api/komet")).body;
      assert.deepEqual(saved.komet, {
        body: "flare",
        face: "research",
        palette: "jade",
        accessory: "crown",
      });
      assert.equal(saved.revision, 1);

      // Another device saves first; this page's revision is now stale.
      const other = await apiClient();
      await api(other, "POST", "/api/login", { email, password: newPassword });
      const changed = await api(other, "PUT", "/api/komet", {
        ...saved,
        komet: { ...saved.komet, accessory: "orbit" },
      });
      assert.equal(changed.status, 200);
      await other.dispose();
      await page.getByRole("radio", { name: "Ember" }).check();
      await page.getByRole("button", { name: "Save to account" }).click();
      await expect(page.getByRole("main").getByRole("alert")).toContainText(
        "changed on another device",
      );
      await expect(page.getByText("Flare, Ada, Jade, Orbit")).toBeVisible();
      await page.getByRole("button", { name: "Save to account" }).click();
      await expect(
        page.getByRole("status").filter({ hasText: "Saved to your account." }),
      ).toBeVisible();
      assert.equal(
        (await api(context.request, "GET", "/api/komet")).body.komet.palette,
        "ember",
      );
    });

    it("updates settings, exports the data and deletes the account", async () => {
      await page.goto("/account/settings/");
      await page.getByLabel("Display name (optional)").fill("Renamed Member");
      await page.getByRole("button", { name: "Save profile" }).click();
      await expect(page.getByText("Profile saved.")).toBeVisible();
      await page
        .getByLabel("Send usage analytics from the desktop app")
        .check();
      await page.getByRole("button", { name: "Save analytics choice" }).click();
      await expect(page.getByText("Usage analytics are on.")).toBeVisible();
      const me = (await api(context.request, "GET", "/api/me")).body;
      assert.equal(me.name, "Renamed Member");
      assert.equal(me.preferences.analytics, true);

      const [download] = await Promise.all([
        page.waitForEvent("download"),
        page.getByRole("button", { name: "Download account data" }).click(),
      ]);
      assert.equal(download.suggestedFilename(), "kozmo-account.json");
      const exported = JSON.parse(readFileSync(await download.path(), "utf8"));
      assert.equal(exported.profile.email, email);
      assert.equal(exported.komet.palette, "ember");
      await shot(page, "settings");

      const opener = page.getByRole("button", { name: "Delete account…" });
      const dialog = page.getByRole("dialog", {
        name: "Delete your Kozmo account?",
      });
      await opener.click();
      await expect(
        dialog.getByRole("textbox", { name: "Password", exact: true }),
      ).toBeFocused();
      await page.keyboard.press("Escape");
      await expect(dialog).toHaveCount(0);
      await expect(opener).toBeFocused();
      await opener.click();
      await dialog
        .getByRole("textbox", { name: "Password", exact: true })
        .fill("Wrong password 123");
      await dialog
        .getByRole("button", { name: "Permanently delete account" })
        .click();
      await expect(dialog.getByRole("alert")).toHaveText(
        "Password is incorrect.",
      );
      await shot(page, "delete-dialog");
      await dialog
        .getByRole("textbox", { name: "Password", exact: true })
        .fill(newPassword);
      await dialog
        .getByRole("button", { name: "Permanently delete account" })
        .click();
      await expect(page).toHaveURL(`${origin}/login/`);
      await expect(page.getByText("Your account was deleted.")).toBeVisible();
      assert.equal((await api(context.request, "GET", "/api/me")).status, 401);
      await expect(
        page
          .getByRole("navigation", { name: "User menu" })
          .getByRole("link", { name: "Login", exact: true }),
      ).toBeVisible();
    });

    it("fits every account page on a phone screen", async () => {
      const phone = await newPage({ width: 360 });
      async function check(path) {
        await phone.page.goto(path);
        await phone.page.waitForLoadState("networkidle");
        await noHorizontalScroll(phone.page);
        const name = new URL(path, origin).pathname
          .replace(/\W+/g, "-")
          .replace(/^-|-$/g, "");
        await shot(phone.page, `phone-${name}`);
      }
      for (const path of [
        "/login/",
        "/register/",
        "/forgot-password/",
        "/reset-password/",
      ])
        await check(path);
      await api(phone.context.request, "POST", "/api/register", {
        email: "phone@example.invalid",
        password,
      });
      for (const path of [
        "/account/",
        "/account/wallet/",
        "/account/sessions/",
        "/account/settings/",
        "/pricing/",
        "/komets/",
        authorizeUrl(pkce()),
      ])
        await check(path);
      await phone.context.close();
    });
  },
);

describe("operator console", { concurrency: false }, () => {
  const memberEmail = "console-member@example.invalid";
  let operatorPage;
  let memberPage;
  let memberApi;
  let memberId;
  let adminRequests = [];

  before(async () => {
    await operatorClient();
    operatorPage = await newPage();
    memberPage = await newPage();
    memberPage.page.on("request", (request) => {
      if (new URL(request.url()).pathname.startsWith("/api/admin/"))
        adminRequests.push(new URL(request.url()).pathname);
    });
    memberApi = memberPage.context.request;
    const registered = await api(memberApi, "POST", "/api/register", {
      email: memberEmail,
      password,
      name: "Console Member",
    });
    assert.equal(registered.status, 201);
    memberId = registered.body.id;
  });
  after(async () => {
    await operatorPage?.context.close();
    await memberPage?.context.close();
    assert.deepEqual(problems, []);
  });

  it("sends a signed-out visitor to sign in and back to the console", async () => {
    const { page } = operatorPage;
    await page.goto("/admin/models/");
    await expect(
      page.getByText("Sign in with an administrator account"),
    ).toBeVisible();
    await page.getByRole("link", { name: "Sign in", exact: true }).click();
    await expect(page).toHaveURL(`${origin}/login/?next=%2Fadmin%2Fmodels%2F`);
    await signIn(page, adminEmail, password);
    await expect(page).toHaveURL(`${origin}/admin/models/`);
    await expect(
      page.getByRole("heading", { name: "Model catalog", exact: true }),
    ).toBeVisible();
    await expect(
      page
        .getByRole("navigation", { name: "User menu" })
        .getByRole("link", { name: "Admin", exact: true }),
    ).toBeVisible();
  });

  it("adds a model and validates the form first", async () => {
    const { page } = operatorPage;
    await page.getByRole("button", { name: "Add model" }).click();
    const dialog = page.getByRole("dialog", { name: "Add a model" });
    await dialog.getByRole("button", { name: "Add model" }).click();
    await expect(
      dialog.getByText("Enter the OpenRouter model ID."),
    ).toBeVisible();
    await expect(
      dialog.getByLabel("OpenRouter model ID", { exact: true }),
    ).toBeFocused();
    for (const [label, value] of [
      ["OpenRouter model ID", "fixture/console-model"],
      ["Display name", "Console Model"],
      ["Input rate", "2,000"],
      ["Output rate", "4000"],
      ["Max output tokens", "128"],
      ["Context length (optional)", "64"],
    ])
      await dialog.getByLabel(label, { exact: true }).fill(value);
    await dialog.getByRole("button", { name: "Add model" }).click();
    await expect(
      dialog.getByText("Use a context length of at least the output limit."),
    ).toBeVisible();
    await dialog
      .getByLabel("Context length (optional)", { exact: true })
      .fill("8192");
    await dialog.getByLabel("Charge based on").selectOption("tokens");
    await shot(page, "console-model-dialog");
    await dialog.getByRole("button", { name: "Add model" }).click();
    await expect(page.getByText("Added Console Model.")).toBeVisible();
    await expect(dialog).toHaveCount(0);
    const listed = (await api(memberApi, "GET", "/api/models")).body.models;
    const created = listed.find((item) => item.id === "fixture/console-model");
    assert.equal(created?.input_rate, 2000);
    assert.equal(created?.billing_basis, "tokens");
  });

  it("creates a promo that a member redeems once", async () => {
    const { page } = operatorPage;
    await page.goto("/admin/promos/");
    await page.getByLabel("Credits per redemption").fill("40");
    await page.getByLabel("Total redemption limit").fill("2");
    await expect(
      page.getByText("This code can add up to 80 credits in total."),
    ).toBeVisible();
    await page.getByRole("button", { name: "Create promo" }).click();
    const code = page.locator(".admin-code");
    await expect(code).toHaveText(/^KOZMO-[0-9A-F]{24}$/);
    const value = await code.textContent();
    await shot(page, "console-promos");

    await memberPage.page.goto("/account/wallet/");
    await memberPage.page.getByLabel("Promo code", { exact: true }).fill(value);
    await memberPage.page.getByRole("button", { name: "Redeem code" }).click();
    await expect(
      memberPage.page.getByText("Added 40 credits to your wallet."),
    ).toBeVisible();
    await page.reload();
    await expect(
      page.getByRole("row").filter({ hasText: "1 of 2" }),
    ).toBeVisible();
  });

  it("does not credit twice when an adjustment reply is lost", async () => {
    const { page } = operatorPage;
    await page.goto(`/admin/adjustments/?account=${memberId}`);
    await expect(page.getByLabel("Account ID")).toHaveValue(memberId);
    await page.getByLabel("Credit adjustment").fill("15");
    await page.getByLabel("Reason").fill("Console e2e refund");
    await expect(
      page.getByText(`Applying adds 15 credits to account ${memberId}.`),
    ).toBeVisible();
    const keys = [];
    await page.route("**/api/admin/adjustments", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      keys.push(await route.request().headerValue("Idempotency-Key"));
      await route.fetch();
      await route.abort("failed");
    });
    await page.getByRole("button", { name: "Apply adjustment" }).click();
    await expect(
      page.getByText("Could not reach Kozmo Cloud. Try again."),
    ).toBeVisible();
    await page.unroute("**/api/admin/adjustments");
    assert.equal((await api(memberApi, "GET", "/api/wallet")).body.balance, 55);

    await page.reload();
    await page.getByLabel("Account ID").fill(memberId);
    await page.getByLabel("Credit adjustment").fill("15");
    await page.getByLabel("Reason").fill("Console e2e refund");
    const [retry] = await Promise.all([
      page.waitForRequest(
        (request) =>
          request.method() === "POST" &&
          request.url().endsWith("/api/admin/adjustments"),
      ),
      page.getByRole("button", { name: "Apply adjustment" }).click(),
    ]);
    assert.equal(await retry.headerValue("Idempotency-Key"), keys[0]);
    await expect(
      page.getByText(
        "Adjustment recorded. The account has 55 spendable credits.",
      ),
    ).toBeVisible();
    const wallet = (await api(memberApi, "GET", "/api/wallet")).body;
    assert.equal(wallet.balance, 55);
    assert.equal(
      wallet.transactions.filter((item) => item.kind === "adjustment").length,
      1,
    );
    const stored = await page.evaluate(() => JSON.stringify(sessionStorage));
    assert.ok(!stored.includes(memberId) && !stored.includes("refund"));
    await shot(page, "console-adjustments");
  });

  it("shows the code of a promo whose creation reply was lost", async () => {
    const { page } = operatorPage;
    await page.goto("/admin/promos/");
    const before = (
      await api(await operatorClient(), "GET", "/api/admin/promos")
    ).body.promos.length;
    const codes = [];
    await page.route("**/api/admin/promos", async (route) => {
      if (route.request().method() !== "POST") return route.continue();
      codes.push(route.request().postDataJSON().code);
      await route.fetch();
      await route.abort("failed");
    });
    await page.getByLabel("Credits per redemption").fill("9");
    await page.getByRole("button", { name: "Create promo" }).click();
    await expect(
      page.getByText("Could not reach Kozmo Cloud. Try again."),
    ).toBeVisible();
    await page.unroute("**/api/admin/promos");
    await page.getByRole("button", { name: "Create promo" }).click();
    await expect(page.locator(".admin-code")).toHaveText(codes[0]);
    await expect(page.getByText("Your earlier attempt created")).toBeVisible();
    await expect(page.locator(".form-error")).toHaveCount(0);
    const after = (
      await api(await operatorClient(), "GET", "/api/admin/promos")
    ).body.promos;
    assert.equal(after.length, before + 1);

    await memberPage.page.goto("/account/wallet/");
    await memberPage.page
      .getByLabel("Promo code", { exact: true })
      .fill(codes[0]);
    await memberPage.page.getByRole("button", { name: "Redeem code" }).click();
    await expect(
      memberPage.page.getByText("Added 9 credits to your wallet."),
    ).toBeVisible();
  });

  it("shows every console page to the operator at both widths", async () => {
    const { page } = operatorPage;
    for (const width of [360, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      for (const [path, heading] of consolePages) {
        await page.goto(path);
        await expect(
          page.getByRole("heading", { name: heading, exact: true }),
        ).toBeVisible();
        await page.waitForLoadState("networkidle");
        await noHorizontalScroll(page);
        await shot(
          page,
          `console-${width}-${path.replace(/\W+/g, "-").replace(/^-|-$/g, "") || "home"}`,
        );
      }
    }
    await page.setViewportSize({ width: 1280, height: 900 });
  });

  it("denies a member every console page without asking for admin data", async () => {
    const { page } = memberPage;
    adminRequests = [];
    for (const [path, heading] of consolePages) {
      await page.goto(path);
      await expect(
        page.getByText(
          /requires an administrator account|administrator access is required|needs administrator access/i,
        ),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", { name: heading, exact: true }),
      ).toHaveCount(0);
    }
    await expect(
      page
        .getByRole("navigation", { name: "User menu" })
        .getByRole("link", { name: "Admin" }),
    ).toHaveCount(0);
    // Only the activity report is asked for directly, and the service
    // refuses it; no other console page sends an admin request.
    assert.deepEqual(adminRequests, ["/api/admin/activity"]);
  });

  it("disables the member, which ends their session", async () => {
    const { page } = operatorPage;
    await page.goto("/admin/users/");
    await page
      .getByRole("button", { name: `Edit access for ${memberEmail}` })
      .click();
    const dialog = page.getByRole("dialog");
    await dialog.getByLabel("Access status").selectOption("disabled");
    await expect(dialog.getByText("will be signed out")).toBeVisible();
    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toHaveCount(0);
    assert.equal((await api(memberApi, "GET", "/api/me")).status, 200);
    await page
      .getByRole("button", { name: `Edit access for ${memberEmail}` })
      .click();
    await dialog.getByLabel("Access status").selectOption("disabled");
    await dialog.getByRole("button", { name: "Save access" }).click();
    await expect(
      page.getByText(`Access updated for ${memberEmail}.`),
    ).toBeVisible();
    assert.equal((await api(memberApi, "GET", "/api/me")).status, 401);
    await expect(
      page.getByRole("row").filter({ hasText: "Active → Disabled" }),
    ).toBeVisible();
  });
});
