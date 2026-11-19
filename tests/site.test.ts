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
  assert.ok(docSlugs.length >= 10);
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

// Account pages are client-rendered, kept out of search results and the sitemap.
const privatePages = new Set(
  files("app", ["page.tsx"])
    .filter((path) => read(path).includes("privatePageMetadata("))
    .map((path) => `/${relative("app", path).replace(/page\.tsx$/, "")}`),
);

test("account pages are private and the rest stay public", () => {
  for (const page of [
    "/login/",
    "/register/",
    "/forgot-password/",
    "/reset-password/",
    "/account/",
    "/account/wallet/",
    "/account/sessions/",
    "/account/settings/",
    "/pricing/",
    "/native/authorize/",
    "/admin/",
    "/admin/finance/",
    "/admin/settlement/",
    "/admin/models/",
    "/admin/promos/",
    "/admin/adjustments/",
    "/admin/users/",
    "/admin/activity/",
    "/admin/analytics/",
  ])
    assert.ok(privatePages.has(page), `${page} must use privatePageMetadata`);
  assert.ok(!privatePages.has("/komets/"));
  const robots = read("public/robots.txt");
  assert.match(robots, /^Disallow: \/api\/$/m);
  assert.match(robots, /^Disallow: \/admin\/$/m);
  // The console gets the account pages' headers, and is never stored.
  const nginx = read("deploy/nginx.conf");
  const consoleBlock = /location ~ \^\/admin\(\/\|\$\) \{([^}]+)\}/.exec(
    nginx,
  )?.[1];
  assert.ok(consoleBlock, "deploy/nginx.conf protects /admin/");
  for (const header of [
    "Content-Security-Policy",
    "X-Frame-Options DENY",
    "Referrer-Policy no-referrer",
    'Cache-Control "no-store"',
  ])
    assert.ok(consoleBlock.includes(header), `/admin/ sends ${header}`);
});

test("the sitemap lists every public page once", () => {
  const listed = [
    ...read("public/sitemap.xml").matchAll(
      /<loc>https:\/\/kozmo\.ch([^<]+)<\/loc>/g,
    ),
  ].map((match) => match[1]);
  assert.equal(new Set(listed).size, listed.length);
  assert.deepEqual(
    new Set(listed),
    new Set([...pages].filter((page) => !privatePages.has(page))),
  );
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

test("the copy does not describe the retired product", () => {
  const retired =
    /\b(Kozmo Core|Nomi|Atlas|Chromium|Ollama|Gemini CLI|Docker|bots?|browser demo)\b/i;
  for (const path of [...sources, "README.md"]) {
    const match = read(path).match(retired);
    assert.equal(match, null, `${path} mentions "${match?.[0]}"`);
  }
});
