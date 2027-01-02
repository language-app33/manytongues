/*
 * The public pages (0.939): what the plain address opens, that every page
 * is whole, that every link on them leads somewhere, the exercises a
 * visitor's card turns into, and that card waiting in the space they open.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, stat, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { buildOnce } from "./helpers.mjs";
import { pages, render, written } from "../site/pages.mjs";
import { answered, fresh, values, visitorLang } from "../public/site/site.js";
import { asksForApp, startIn, wantsHomepage } from "../src/front-door.ts";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-home-"));
const dist = path.join(dir, "dist");
await mkdir(path.join(dist, "site"), { recursive: true });
await writeFile(path.join(dist, "index.html"), "THE APP");
for (const p of pages()) await writeFile(path.join(dist, "site", p.file), render(p));
process.env.DATA_DIR = path.join(dir, "data");
process.env.DIST_DIR = dist;
process.env.ADMIN_KEY = "letmein";
const { createApp } = await import("../server/index.js");
const { setSender } = await import("../server/email.js");
setSender(async () => {});
const server = createApp();
await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
const origin = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`;
after(async () => {
  server.closeAllConnections();
  await new Promise((r) => server.close(() => r(undefined)));
  await rm(dir, { recursive: true, force: true });
});
const get = async (/** @type {string} */ at) => (await fetch(origin + at)).text();

test("the plain address is the homepage, and everything the app reads is the app", async () => {
  for (const at of ["/", "/home", "/?utm_source=x", "/?fbclid=1"]) assert.match(await get(at), /You stay the teacher/, at);
  for (const at of ["/?app", "/?start=teach", "/?join=k7m2", "/?record=abc", "/?module=m1", "/?open=teach", "/sara", "/sara/for"]) assert.equal(await get(at), "THE APP", at);
  for (const p of pages()) assert.ok((await get(p.path)).includes(`<title>${p.title}</title>`), p.path);
  assert.ok((await get("/about")).includes(`<meta property="og:image" content="${origin}/site/link.png">`));
});

test("the app hands over to the homepage only for a visitor in a browser", () => {
  const visitor = { host: "www.manytongues.co", path: "/", search: "", hash: "", signedIn: false, installed: false, online: true };
  assert.equal(wantsHomepage(visitor), true);
  assert.equal(wantsHomepage({ ...visitor, hash: "#try" }), true);
  for (const not of [{ signedIn: true }, { installed: true }, { online: false }, { host: "app.manytongues.co" }, { path: "/sara" }, { search: "?join=x" }, { hash: "#key=a-b-c" }]) {
    assert.equal(wantsHomepage({ ...visitor, ...not }), false, JSON.stringify(not));
  }
  assert.deepEqual(["?start=teach&lang=fr", "?start=signin", "?start=x", ""].map(startIn), ["teach", "signin", "", ""]);
  assert.equal(asksForApp("?utm_source=app"), false);
});

test("every page is whole, and every link on it leads somewhere", async () => {
  const known = new Set(pages().map((p) => p.path).concat(["/help", "/privacy", "/terms"]));
  for (const p of pages()) {
    const html = render(p);
    const shown = html.replace(/ data-set="[^"]*"/g, "");
    assert.doesNotMatch(shown, /\[\[|\[[A-Z]+\]|Your photo|Taleb|\{\{|<if |<each |undefined|_blob|dc\.html/, p.path);
    for (const [, to] of html.matchAll(/ href="(\/[^"]*)"/g)) {
      if (to.startsWith("/?")) assert.ok(startIn(to.slice(1)), `${p.path} → ${to}`);
      else assert.ok(known.has(to) || await stat(new URL(`../public${to}`, import.meta.url)), `${p.path} → ${to}`);
    }
    for (const [, to] of html.matchAll(/ src="(\/[^"]*)"/g)) await stat(new URL(`../public${to}`, import.meta.url));
  }
  assert.match(render(pages()[0], { beta: true }), /noindex/);
  assert.doesNotMatch(render(pages()[0]), /noindex/);
  /* The worker leaves them all to the server. */
  const vite = await readFile(new URL("../vite.config.js", import.meta.url), "utf8");
  for (const at of ["home", "about", "for", "compare"]) assert.match(vite.slice(vite.indexOf("navigateFallbackDenylist")), new RegExp(`\\b${at}\\b`));
});

test("the examples follow the visitor's language, where it is taught", () => {
  assert.deepEqual([["fr-FR"], ["en-US", "fr"], ["iw"], ["ja"], []].map(visitorLang), ["fr", "fr", "he", "", ""]);
  assert.equal(values(fresh(), "", "fr").shown, "À demain");
  assert.equal(values(fresh(), "", "").lang, "Italian");
  assert.deepEqual([["", "fr"], ["", ""]].map(([page, seen]) => values(fresh(), page, seen).cardWord), ["pain", "pan"]);
});

test("choosing a language shows it, starting from the visitor's own", () => {
  const at = (/** @type {string} */ teach, /** @type {string} */ seen) => {
    const v = values({ ...fresh(), teach }, "", seen);
    assert.deepEqual(v.langs.filter((/** @type {any} */ l) => l.on === "true").map((/** @type {any} */ l) => l.name), [v.langName]);
    return [v.langName, v.langTo, v.langPic, v.teaches];
  };
  assert.deepEqual(at("", ""), ["French", "/for/french", "/site/fr.jpg", "French"]);
  assert.equal(at("", "vi")[0], "Vietnamese");
  assert.deepEqual(at("he", "vi"), ["Hebrew", "/for/hebrew", "/site/he.jpg", "Hebrew"]);
  for (const { id, name } of values(fresh(), "", "").langs) assert.match(values({ ...fresh(), teach: id }, "", "").langHead, new RegExp(name));
});

test("the boxes start empty over an example, and what they write takes its place", () => {
  const at = (/** @type {Partial<import("../public/site/site.js").State>} */ more) => values({ ...fresh(), ...more }, "", "it");
  const now = at({});
  assert.deepEqual([now.word, now.mean, now.shown, now.shownM, now.made], ["", "", "Ci vediamo domani", "See you tomorrow", false]);
  assert.deepEqual([at({ word: "sole" }).shownM, at({ word: "sole" }).made], ["Its meaning", false]);
  assert.deepEqual([at({ word: "sole", mean: "Sun" }).shown, at({ word: "sole", mean: "Sun" }).made], ["sole", true]);
  /* The exercise that needs both asks for the recording, then the picture. */
  assert.deepEqual([at({}), at({ rec: true }), at({ rec: true, pic: "x" })].map((v) => [v.noRec, v.picNext, v.both]), [[true, false, false], [false, true, false], [false, false, true]]);
});

test("a recording that is done says so, and recording again gives way to it", () => {
  const at = (/** @type {Partial<import("../public/site/site.js").State>} */ more) => {
    const v = values({ ...fresh(), ...more }, "", "");
    return [v.voiced, v.unvoiced, v.again, v.recTitle];
  };
  assert.deepEqual(at({}), [false, true, false, "Record yourself saying it"]);
  assert.deepEqual(at({ busy: true }), [false, true, false, "Recording. Tap to stop"]);
  assert.deepEqual(at({ rec: true }).slice(0, 3), [true, false, false]);
  assert.deepEqual(at({ rec: true, busy: true }), [false, true, true, "Recording. Tap to stop"]);
  /* With no microphone there is no voice to speak of. */
  assert.deepEqual(at({ rec: true, silent: true }).slice(0, 3), [false, true, false]);
});

test("the questions are closed until tapped, and the footer is on every page", () => {
  for (const p of pages({ beta: true })) {
    const html = render(p);
    assert.doesNotMatch(html, /<details[^>]* open/, p.path);
    assert.equal(html.split("<footer").length, 2, p.path);
  }
  assert.equal(render(pages()[0]).split("<details").length - 1, 3);
  for (const { file, html } of written()) assert.match(html, /<\/main>\n<footer[\s\S]*href="\/compare\/anki"[\s\S]*<\/footer>\n<\/body>/, file);
});

test("a visitor's card is answered as in the app", () => {
  /** @type {import("../public/site/site.js").State} */
  let s = { ...fresh(), word: "corazón", mean: "Heart" };
  const now = () => values(s, "es", "");
  const pick = (/** @type {string} */ k, /** @type {string} */ t) => { s = answered(s, k, now(), t); };
  pick("c1", now().c1[0].t);
  assert.equal(now().f1.say, "Not this one. Try again");
  pick("c1", "Heart");
  assert.equal(now().f1.say, "Correct");
  for (const [said, good] of /** @type {[string, boolean][]} */ ([["corazon", true], ["corazòn", false], ["Corazón!", true]])) {
    s = { ...s, a: { t5: { v: said } } };
    pick("t5", "");
    assert.equal(now().f5.say === "Correct", good, said);
  }
  for (const i of [0, 1, 2]) { s = answered(s, `pair:0:${i}`, now()); s = answered(s, `pair:1:${i}`, now()); }
  assert.equal(now().f3.say, "Correct");
  /* Whatever is typed, there is something to choose between. */
  for (const [word, mean] of [["", ""], ["zzz", "House"], ["casa", "House"], ["libro", "Sun"], ["Hola a todos", "Good night"]]) {
    for (const l of ["", "es"]) {
      const v = values({ ...fresh(), word, mean }, l, "");
      assert.equal(new Set(v.c1.map((/** @type {any} */ o) => o.t)).size, 3, `${word} ${mean} ${l}`);
    }
  }
});

test("the card made on the homepage is in the new space, with its recording", async () => {
  /** @type {Map<string, string>} */
  const kept = new Map([["manytongues:first-card", JSON.stringify({ word: "À demain", mean: "See you tomorrow", lang: "fr", own: false, teaches: "fr", voice: "data:audio/webm;base64,AAAA" })]]);
  Object.assign(globalThis, {
    window: { location: { origin, pathname: "/", search: "" } },
    localStorage: { getItem: (/** @type {string} */ k) => kept.get(k) ?? null, setItem: (/** @type {string} */ k, /** @type {string} */ v) => kept.set(k, v), removeItem: (/** @type {string} */ k) => kept.delete(k) },
  });
  const out = await buildOnce(["first-card.ts", "courses-api.ts"], { splitting: true });
  const First = await import(path.join(out, "first-card.js"));
  const API = await import(path.join(out, "courses-api.js"));
  const kept_ = First.keptCard();
  assert.deepEqual(["?start=teach&lang=vi", "?start=teach&lang=ar", "?start=teach&lang=xx", "?start=teach"].map((q) => First.likelyLang(q, kept_)), ["vi", "ar-PS", "", "fr"]);
  assert.equal(First.likelyLang("", null), "");
  /* The page's own example is not put in another language's course. */
  assert.deepEqual([First.suits(kept_, "fr"), First.suits(kept_, "ar-PS"), First.suits({ ...kept_, own: true }, "ar-PS"), First.suits(null, "fr")], [true, false, true, false]);
  const { key } = await API.signUpSpace({ displayName: "Claire", email: "claire@example.com", language: "fr", agreed: true, spaceName: "Claire's French", courseTitle: "French" });
  await First.placeFirstCard(First.keptCard(), "fr", key);
  assert.equal(kept.size, 0, "left on the device: it was not put in");
  API.setKey(key);
  const { courses } = await API.myCourses();
  const { decks } = await API.courseModules(courses[0].id);
  assert.deepEqual(decks.map((/** @type {any} */ d) => d.title), ["My first module"]);
  const { cards } = await API.moduleCards(decks[0].id);
  const [form] = cards[0].forms;
  assert.deepEqual([form.ar, form.en, form.clips.length, cards[0].status || "published"], ["À demain", "See you tomorrow", 1, "published"]);
  assert.equal((await API.getClip(form.clips[0])).data, "data:audio/webm;base64,AAAA");
});
