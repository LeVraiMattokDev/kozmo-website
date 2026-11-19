#!/usr/bin/env node
// Runs tests/e2e/account.e2e.mjs against the real Kozmo Cloud service serving
// this site's static export, on a disposable database and loopback ports only.
//
// Needs the application repository (KOZMO_APP_DIR, default ../kozmo-app) for
// the Cloud service and its installed Playwright. Skips cleanly without it.
// Run `npm run build` first, or use `npm run test:e2e`, which builds.

import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, rmSync } from "node:fs";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const app = resolve(process.env.KOZMO_APP_DIR ?? join(root, "..", "kozmo-app"));
const SITE_PORT = 8011;
const CALLBACK_PORT = 8012;
const origin = `http://127.0.0.1:${SITE_PORT}`;

function skip(reason) {
  console.log(`Skipping the account end-to-end test: ${reason}`);
  process.exit(0);
}

if (!existsSync(join(app, "cloud", "__main__.py")))
  skip(`no Kozmo application repository at ${app} (set KOZMO_APP_DIR).`);
if (!existsSync(join(app, "node_modules", "playwright", "package.json")))
  skip(`Playwright is not installed in ${app}.`);
if (!existsSync(join(root, "out", "index.html"))) {
  console.error("Build the site first: npm run build");
  process.exit(1);
}

function portFree(port) {
  return new Promise((done) => {
    const probe = createServer();
    probe.once("error", () => done(false));
    probe.listen(port, "127.0.0.1", () => probe.close(() => done(true)));
  });
}
for (const port of [SITE_PORT, CALLBACK_PORT]) {
  if (!(await portFree(port))) {
    console.error(
      `Port ${port} on 127.0.0.1 is in use. Stop that process first.`,
    );
    process.exit(1);
  }
}

const work = mkdtempSync(join(tmpdir(), "kozmo-website-e2e-"));
const output = join(root, "test-results", "e2e");
rmSync(output, { recursive: true, force: true });
mkdirSync(output, { recursive: true });
const python = process.env.PYTHON ?? "python3";

// Only what the service needs: no provider keys, no real SMTP settings.
const env = {
  PATH: process.env.PATH,
  LANG: process.env.LANG ?? "C.UTF-8",
  HOME: process.env.HOME,
  TMPDIR: work,
  PYTHONDONTWRITEBYTECODE: "1",
  KOZMO_SMTP_HOST: "smtp.invalid",
  KOZMO_SMTP_FROM: "reset@example.invalid",
};
const outbox = join(work, "outbox.jsonl");
const database = join(work, "accounts.sqlite3");
const cloud = spawn(
  python,
  [
    join(root, "tests", "e2e", "cloud_server.py"),
    app,
    outbox,
    "--",
    "--db",
    database,
    "serve",
    "--dev",
    "--port",
    String(SITE_PORT),
    "--static-dir",
    join(root, "out"),
  ],
  { env, stdio: ["ignore", "pipe", "pipe"] },
);
let log = "";
cloud.stdout.on("data", (chunk) => (log += chunk));
cloud.stderr.on("data", (chunk) => (log += chunk));

let stopping = false;
function stop() {
  if (stopping) return;
  stopping = true;
  if (cloud.exitCode === null) cloud.kill("SIGTERM");
  rmSync(work, { recursive: true, force: true });
}
process.on("exit", stop);
for (const signal of ["SIGINT", "SIGTERM"])
  process.on(signal, () => {
    stop();
    process.exit(130);
  });

async function ready() {
  const deadline = Date.now() + 20_000;
  while (Date.now() < deadline) {
    if (cloud.exitCode !== null) break;
    try {
      const response = await fetch(`${origin}/api/me`);
      if (response.status === 401) return;
    } catch {
      // Not listening yet.
    }
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error(`Kozmo Cloud did not start.\n${log}`);
}

try {
  await ready();
} catch (error) {
  console.error(error.message);
  process.exit(1);
}
console.log(`Kozmo Cloud serving the export at ${origin}`);

const tests = spawn(
  process.execPath,
  [
    "--test",
    "--test-reporter=spec",
    join(root, "tests", "e2e", "account.e2e.mjs"),
  ],
  {
    stdio: "inherit",
    env: {
      ...process.env,
      E2E_ORIGIN: origin,
      E2E_CALLBACK_PORT: String(CALLBACK_PORT),
      E2E_APP: app,
      E2E_PYTHON: python,
      E2E_DB: database,
      E2E_OUTBOX: outbox,
      E2E_OUTPUT: output,
      E2E_NGINX: join(root, "deploy", "nginx.conf"),
    },
  },
);
const code = await new Promise((done) =>
  tests.on("exit", (status) => done(status ?? 1)),
);
if (code !== 0 && log.trim()) console.error(`Cloud service log:\n${log}`);
console.log(`Screenshots in ${output}`);
stop();
process.exit(code);
