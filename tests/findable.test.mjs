/*
 * Found by search engines and AIs (0.942): which addresses are listed, which
 * are kept out, what a robot is told, and that what the language pages say
 * the app does is what it does.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { CHECKED, LESSONS } from "../site/lessons.mjs";
import { NAMES } from "../public/site/site.js";
import { OFFICIAL, notFound, pages, render, robots, sitemap } from "../site/pages.mjs";
import { checkAr, checkHe, checkLatin, checkViet } from "../src/languages.ts";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-find-"));
const dist = path.join(dir, "dist");
await mkdir(path.join(dist, "site"), { recursive: true });
await writeFile(path.join(dist, "index.html"), "THE APP");
await writeFile(path.join(dist, "robots.txt"), robots());
await writeFile(path.join(dist, "sitemap.xml"), sitemap());
await writeFile(path.join(dist, "site", "not-found.html"), notFound());
for (const at of ["help", "privacy", "terms"]) await writeFile(path.join(dist, `${at}.html`), await readFile(new URL(`../public/${at}.html`, import.meta.url)));
for (const p of pages()) await writeFile(path.join(dist, "site", p.file), render(p));
process.env.DATA_DIR = path.join(dir, "data");
process.env.DIST_DIR = dist;
const { createApp } = await import("../server/index.js");
const server = createApp();
await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
const origin = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`;
after(async () => {
  server.closeAllConnections();
  await new Promise((r) => server.close(() => r(undefined)));
  await rm(dir, { recursive: true, force: true });
});

test("every listed page is there, may be listed, and names its official address", async () => {
  const listed = [...sitemap().matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1].slice(OFFICIAL.length));
  assert.ok(listed.length >= pages().length + 3);
  for (const at of listed) {
    const res = await fetch(origin + at);
    const html = await res.text();
    assert.equal(res.status, 200, at);
    assert.equal(res.headers.get("x-robots-tag"), null, at);
    assert.ok(html.includes(`<link rel="canonical" href="${OFFICIAL}${at}">`), at);
    assert.match(html, /<meta name="description" content="[^"]{20,}">/, at);
  }
  assert.equal(new Set(pages().map((p) => p.title)).size, pages().length);
});

test("the app and its spaces stay out of searches, and a wrong address says so", async () => {
  for (const at of ["/sara", "/?start=teach", "/index.html"]) {
    const res = await fetch(origin + at);
    assert.deepEqual([res.status, res.headers.get("x-robots-tag"), await res.text()], [200, "noindex", "THE APP"], at);
  }
  for (const at of ["/for/klingon", "/for", "/compare/x", "/llms.txt", "/wp-login.php", "/assets/gone.js"]) {
    const res = await fetch(origin + at);
    assert.equal(res.status, 404, at);
    assert.match(await res.text(), /Page not found/, at);
  }
});

test("robots are let in, and beta is not listed", async () => {
  const res = await fetch(`${origin}/robots.txt`);
  assert.match(res.headers.get("content-type") || "", /text\/plain/);
  assert.equal(await res.text(), `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${OFFICIAL}/sitemap.xml\n`);
  assert.doesNotMatch(robots({ beta: true }), /Sitemap/);
});

test("the facts given to search engines can be read", () => {
  const read = (/** @type {string} */ html) => JSON.parse((html.match(/ld\+json">(.*?)<\/script>/) || ["", "{}"])[1])["@graph"];
  const [site, app] = read(render(pages()[0]));
  assert.deepEqual([site["@type"], app.offers.price, app.about.length], ["WebSite", "0", 8]);
  assert.deepEqual(read(render(pages()[1]))[0].about, [{ "@type": "Language", name: "Arabic" }]);
});

test("each language page has its own lesson, on beta until a speaker has checked it", () => {
  assert.deepEqual(Object.keys(LESSONS).sort(), Object.keys(NAMES).sort());
  for (const [id, l] of Object.entries(LESSONS)) {
    assert.deepEqual([l.phrases.length, l.asked.length], [6, 3], id);
    const shown = (/** @type {boolean} */ beta) => pages({ beta }).find((p) => p.lang === id)?.body.includes(l.asked[0][0]);
    assert.deepEqual([shown(true), shown(false)], [true, CHECKED.includes(id)], id);
  }
});

test("what those pages say is marked right or wrong, is", () => {
  const S = /** @type {any} */ ({});
  for (const [said, card, own] of [["bahnhof", "Bahnhof", "äöü"], ["lacqua", "l'acqua", ""], ["cómo estás", "¿Cómo estás?", "ñ"]]) assert.equal(checkLatin(said, card, own).ok, true, said);
  assert.equal(checkLatin("bahnhof", "der Bahnhof", "äöü").ok, false);
  assert.deepEqual([checkViet("dưa", "dứa", S).ok, checkViet("dừa", "dứa", S).ok], [true, false]);
  assert.deepEqual([checkAr("قهوة", "قَهْوة", S).ok, checkAr("قُهوة", "قَهْوة", S).ok], [true, false]);
  assert.equal(checkHe("כמה", "כַּמָּה", S).ok, true);
});
