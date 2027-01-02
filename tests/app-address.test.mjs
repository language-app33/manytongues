/*
 * The website and the app at an address each (0.972): which request goes
 * where, what the public pages are told, and the card brought across.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { request } from "node:http";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { notFound, pages, render } from "../site/pages.mjs";
import { cardIn } from "../src/card-handover.ts";
import { homepageHref } from "../src/front-door.ts";
import { appAddress, standing, websiteFor } from "../server/addresses.js";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-address-"));
const dist = path.join(dir, "dist");
await mkdir(path.join(dist, "site"), { recursive: true });
await writeFile(path.join(dist, "index.html"), "THE APP");
await writeFile(path.join(dist, "sw.js"), "THE WORKER");
await writeFile(path.join(dist, "version.json"), "{}");
await writeFile(path.join(dist, "site", "not-found.html"), notFound());
await writeFile(path.join(dist, "help.html"), await readFile(new URL("../public/help.html", import.meta.url)));
for (const p of pages()) await writeFile(path.join(dist, "site", p.file), render(p));
const APP = "https://app.manytongues.co", SITE = "https://www.manytongues.co";
process.env.DATA_DIR = path.join(dir, "data");
process.env.DIST_DIR = dist;
process.env.APP_ADDRESS = `${APP}/`;
const { createApp } = await import("../server/index.js");
const server = createApp();
await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
const { port } = /** @type {import("node:net").AddressInfo} */ (server.address());
after(async () => {
  server.closeAllConnections();
  await new Promise((r) => server.close(() => r(undefined)));
  await rm(dir, { recursive: true, force: true });
});

/** @param {string} host @param {string} at @returns {Promise<{ status: number, to: string, headers: import("node:http").IncomingHttpHeaders, body: string }>} */
const ask = (host, at) => new Promise((resolve, reject) => {
  request({ host: "127.0.0.1", port, path: at, headers: { host } }, (res) => {
    let body = "";
    res.on("data", (d) => { body += d; });
    res.on("end", () => resolve({ status: res.statusCode || 0, to: res.headers.location || "", headers: res.headers, body }));
  }).on("error", reject).end();
});
const www = (/** @type {string} */ at) => ask("www.manytongues.co", at);
const app = (/** @type {string} */ at) => ask("app.manytongues.co", at);

test("the website's address sends on everything that is the app's", async () => {
  for (const at of ["/sara", "/sara?join=k7m2", "/?join=k7m2", "/?record=abc", "/?start=teach&lang=fr", "/?app", "/sara/for"]) {
    const res = await www(at);
    assert.deepEqual([res.status, res.to], [302, APP + at], at);
  }
  assert.equal((await www("/index.html")).to, `${APP}/`);
  /* Any other name the server has is the website too. */
  assert.equal((await ask("x.up.railway.app", "/sara")).to, `${APP}/sara`);
});

test("the website's own pages stay, and point at the app", async () => {
  for (const p of pages()) {
    const res = await www(p.path);
    assert.equal(res.status, 200, p.path);
    assert.ok(res.body.includes(`data-app="${APP}"`), p.path);
    assert.doesNotMatch(res.body, /href="\/\?start=/, p.path);
    assert.ok(res.body.includes(`href="${APP}/?start=`), p.path);
  }
  /* The script in the homepage is still the one its rule allows. */
  const home = await www("/");
  const script = (home.body.match(/<script>([\s\S]*?)<\/script>/) || [])[1];
  assert.ok(String(home.headers["content-security-policy"]).includes(createHash("sha256").update(script).digest("base64")));
  assert.equal((await www("/help")).status, 200);
  for (const at of ["/for/klingon", "/wp-login.php", "/%zz"]) assert.equal((await www(at)).status, 404, at);
});

test("the app's address is always the app", async () => {
  for (const at of ["/", "/?utm_source=x", "/?start=teach", "/sara"]) {
    const res = await app(at);
    assert.deepEqual([res.status, res.body, res.headers["x-robots-tag"]], [200, "THE APP", "noindex"], at);
  }
  assert.equal((await app("/for/french?a=1")).to, `${SITE}/for/french?a=1`);
  assert.equal((await app("/home")).to, `${SITE}/`);
  const help = await app("/help");
  assert.deepEqual([help.status, help.headers["x-robots-tag"]], [200, "noindex"]);
});

test("a browser that had the app at the website's address is freed of it", async () => {
  assert.equal((await app("/sw.js")).body, "THE WORKER");
  const old = await www("/sw.js");
  assert.match(old.body, /unregister/);
  assert.match(String(old.headers["content-type"]), /javascript/);
  /* An app still open there can send what it holds. */
  assert.equal((await www("/api/version")).status, 200);
});

test("the address is read with care", () => {
  const said = console.error;
  console.error = () => {};
  assert.deepEqual([undefined, "", " ", "app.manytongues.co", "https://www.manytongues.co", "ftp://app.x.co"].map(appAddress), ["", "", "", "", "", ""]);
  console.error = said;
  assert.equal(appAddress("https://app.manytongues.co/x"), APP);
  assert.deepEqual([standing("", "app.x.co"), standing(APP, "APP.manytongues.co"), standing(APP, undefined)], ["both", "app", "website"]);
  assert.equal(websiteFor("http://app.localhost:3000"), "http://localhost:3000");
  assert.equal(homepageHref({ protocol: "https:", host: "app.manytongues.co" }), `${SITE}/`);
  assert.equal(homepageHref({ protocol: "https:", host: "www.manytongues.co" }), "/");
});

test("the card in a link is read, and nonsense is not", () => {
  const card = { word: "À demain", mean: "Tomorrow & after", lang: "fr", own: true, teaches: "fr" };
  const voice = "data:audio/webm;codecs=opus;base64,AA+/==";
  const hash = `#card=${encodeURIComponent(JSON.stringify(card))}`;
  assert.deepEqual(JSON.parse(cardIn(`${hash}&voice=${voice}`) || ""), { ...card, voice });
  assert.deepEqual(JSON.parse(cardIn(hash) || ""), { ...card, voice: "" });
  assert.equal(cardIn("#card="), "");
  for (const bad of ["", "#key=a", "#card=%zz", "#card=nope", "#card=1"]) assert.equal(cardIn(bad), null, bad);
});
