import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const root = join(import.meta.dirname, "..");
const read = (path: string) => readFileSync(join(root, path), "utf8");

function files(dir: string, extensions: string[]): string[] {
  return readdirSync(join(root, dir)).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(join(root, path)).isDirectory())
      return files(path, extensions);
    return extensions.some((ext) => name.endsWith(ext)) ? [path] : [];
  });
}

const sources = [
  ...files("app", [".tsx", ".ts"]),
  ...files("components", [".tsx", ".ts"]),
  "lib/metadata.ts",
];
const docSlugs = [
  ...read("components/DocsContent.tsx").matchAll(/slug: "([^"]+)"/g),
].map((match) => match[1]);
const staticPages = files("app", ["page.tsx"])
  .map((path) => relative("app", path).replace(/page\.tsx$/, ""))
  .filter((path) => !path.includes("["))
  .map((path) => `/${path}`);
const pages = new Set([
  ...staticPages,
  ...docSlugs
    .filter((slug) => slug !== "getting-started")
    .map((slug) => `/docs/${slug}/`),
]);

test("documentation starts with getting started and has unique slugs", () => {
  assert.equal(docSlugs[0], "getting-started");
  assert.equal(new Set(docSlugs).size, docSlugs.length);
  assert.ok(docSlugs.length >= 8);
});

test("internal links point to pages that exist", () => {
  for (const path of sources) {
    for (const [, href] of read(path).matchAll(
      /href[=:]\s*\{?\s*"(\/[^"]*)"/g,
    )) {
      const [page] = href.split("#");
      if (page.startsWith("/shots/") || page.startsWith("/brand/")) continue;
      assert.ok(pages.has(page), `${path} links to missing page ${href}`);
    }
  }
});

// Kozmo has no account any more: those pages, their service and its proxy are gone,
// and every address that used to exist is sent to a living page.
const nginx = read("deploy/nginx.conf");
const retiredPages = [
  "/login/",
  "/register/",
  "/forgot-password/",
  "/reset-password/",
  "/account/",
  "/account/wallet/",
  "/account/sessions/",
  "/account/settings/",
  "/native/authorize/",
  "/pricing/",
  "/komets/",
  "/admin/",
  "/admin/finance/",
  "/admin/users/",
  "/demo/",
  "/docs/agent-tools/",
  "/docs/browser/",
  "/docs/subscriptions/",
  "/docs/install/",
  "/docs/connection/",
  "/docs/local/",
  "/docs/docker/",
  "/docs/architecture/",
  "/docs/providers/",
  "/docs/sessions/",
  "/docs/source-control/",
  "/docs/review/",
  "/docs/komets/",
  "/docs/automations/",
  "/docs/inbox/",
  "/docs/kozmo-cloud/",
  "/docs/usage/",
  "/docs/remote-sessions/",
  "/docs/mobile/",
];
const redirects = [
  ...[...nginx.matchAll(/location = (\S+) \{ return 301 (\S+); \}/g)].map(
    ([, from, to]) => ({ match: (path: string) => path === from, to }),
  ),
  ...[...nginx.matchAll(/location ~ (\S+) \{\s*return 301 (\S+);\s*\}/g)].map(
    ([, pattern, to]) => {
      const regex = new RegExp(pattern);
      return { match: (path: string) => regex.test(path), to };
    },
  ),
];

test("every retired address redirects to a living page", () => {
  for (const path of retiredPages) {
    assert.ok(!pages.has(path), `${path} is still a page`);
    const found = redirects.filter((redirect) => redirect.match(path));
    assert.equal(found.length, 1, `${path} has ${found.length} redirects`);
    assert.ok(pages.has(found[0].to), `${path} redirects to ${found[0].to}`);
  }
  for (const redirect of redirects)
    assert.ok(pages.has(redirect.to), `a redirect goes to ${redirect.to}`);
  for (const page of pages)
    assert.ok(
      !redirects.some((redirect) => redirect.match(page)),
      `${page} is a page and also redirected`,
    );
});

test("nothing calls or proxies the retired account service", () => {
  assert.doesNotMatch(nginx, /proxy_pass/);
  assert.match(nginx, /location \/api\/ \{[^}]*return 410;/);
  for (const path of sources)
    assert.doesNotMatch(read(path), /["'`]\/api\//, `${path} calls /api/`);
  assert.doesNotMatch(read("public/robots.txt"), /Disallow/);
});

test("the sitemap lists every public page once", () => {
  const listed = [
    ...read("public/sitemap.xml").matchAll(
      /<loc>https:\/\/kozmo\.ch([^<]+)<\/loc>/g,
    ),
  ].map((match) => match[1]);
  assert.equal(new Set(listed).size, listed.length);
  assert.deepEqual(new Set(listed), pages);
});

test("screenshots are present and all of them are used", () => {
  const figure = read("components/ProductFigure.tsx");
  const referenced = [...figure.matchAll(/file: "([^"]+)"/g)].map(
    (match) => match[1],
  );
  const shipped = readdirSync(join(root, "public/shots"));
  for (const file of referenced)
    assert.ok(existsSync(join(root, "public/shots", file)), `missing ${file}`);
  assert.deepEqual(new Set(shipped), new Set(referenced));
  const used = sources.flatMap((path) =>
    [...read(path).matchAll(/shot="([A-Za-z]+)"/g)].map((match) => match[1]),
  );
  for (const key of figure.matchAll(/^  ([A-Za-z]+): \{$/gm))
    assert.ok(used.includes(key[1]), `screenshot ${key[1]} is never shown`);
});

test("the copy does not describe retired products", () => {
  // The coding-agent GUI that came before the bots, and its cloud service.
  const retired =
    /\b(sessions?|worktrees?|Komets?|Kozmo Cloud|credits?|wallet|phone companion|companion app|Tauri|automations?|inbox|Cursor|Antigravity|Devin|Grok|MonoCode|Nomi|Atlas)\b/i;
  for (const path of [
    ...sources,
    "README.md",
    "deploy/README.md",
    "scripts/generate-social.mjs",
    "packages/ui/src/index.tsx",
    "packages/ui/src/BotAvatar.tsx",
  ]) {
    const match = read(path).match(retired);
    assert.equal(match, null, `${path} mentions "${match?.[0]}"`);
  }
});
