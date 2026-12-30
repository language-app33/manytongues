/*
 * A link for somebody without an account to record through (0.914): what
 * they can reach, what a teacher decides, and that no student hears
 * anything before that.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { LINK_DAYS, MAX_WAITING, isOpen, isSound, newLink, withWaiting } from "../server/recording-links.js";
import { recordLink, recordTokenIn } from "../src/sign-in-link.ts";

const L = "ar-PS";
const sound = (/** @type {string} */ says) => {
  const b = Buffer.from(says);
  return { hash: createHash("sha256").update(b).digest("hex"), data: `data:audio/webm;codecs=opus;base64,${b.toString("base64")}` };
};

test("the address says which link, and nothing else is taken for one", () => {
  const { token } = newLink({ org: "o", deckId: "d", title: "t", lang: L, by: "x", all: false });
  assert.equal(recordTokenIn(new URL(recordLink("https://x.y", token)).search), token);
  assert.equal(recordTokenIn("?record=../../x"), "");
});

test("a link closes when told to, after its days, and when it is full", () => {
  const link = newLink({ org: "o", deckId: "d", title: "t", lang: L, by: "x", all: false });
  const slot = (/** @type {number} */ i) => /** @type {any} */ ({ key: `c/forms/${i}`, cardId: "c", part: "forms", at: i, ar: "x", en: "", lat: "", clips: [], voices: {} });
  assert.ok(isOpen(link));
  assert.ok(!isOpen({ ...link, closed: 1 }));
  assert.ok(!isOpen({ ...link, created: Date.now() - (LINK_DAYS + 1) * 86400000 }));
  let now = link;
  for (let i = 0; i < MAX_WAITING; i++) now = /** @type {any} */ (withWaiting(now, slot(i), { hash: "h", who: "A" })).link;
  assert.deepEqual(withWaiting(now, slot(MAX_WAITING), { hash: "h", who: "A" }), { error: "link-full" });
  const again = /** @type {any} */ (withWaiting(now, slot(3), { hash: "h2", who: "A" }));
  assert.equal(again.link.waiting.length, MAX_WAITING, "one made again takes the place of the one before");
  assert.equal(again.dropped.length, 1);
});

test("only a sound that is what it says is taken", () => {
  const s = sound("abc");
  assert.ok(isSound(s.data, s.hash));
  assert.ok(!isSound(s.data, "0".repeat(64)));
  assert.ok(!isSound(s.data.replace("audio/webm", "text/html"), s.hash));
});

test("on the server, from the link to a student's ear", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "manytongues-links-"));
  process.env.DATA_DIR = dir;
  process.env.ADMIN_KEY = "links-admin";
  const { createApp } = await import("../server/index.js");
  const server = createApp();
  await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
  after(async () => { await new Promise((r) => server.close(() => r(undefined))); await rm(dir, { recursive: true, force: true }); });
  const { port } = /** @type {import("node:net").AddressInfo} */ (server.address());
  const api = async (/** @type {string} */ action, /** @type {string} */ key, /** @type {any} */ body = {}, org = "") => {
    const r = await fetch(`http://127.0.0.1:${port}/api/courses?action=${action}`, { method: "POST", headers: { "content-type": "application/json", ...(key ? { "x-key": key } : {}), ...(org ? { "x-org": org } : {}) }, body: JSON.stringify(body) });
    return { status: r.status, json: await r.json() };
  };
  const owner = (await api("signup", "", { displayName: "Owner" })).json.key;
  await api("claim-admin", owner, { adminKey: "links-admin" });
  const course = (await api("create-course", owner, { title: "One", language: L })).json.course;
  const deck = (await api("create-deck", owner, { title: "Food", description: "", lang: L })).json.deck;
  await api("attach-deck", owner, { deckId: deck.id, courseId: course.id });
  const student = (await api("admin-create-user", owner, { displayName: "S", courseId: course.id, roles: ["student"] })).json.key;
  const OLD = "a".repeat(64);
  for (const f of [{ ar: "خبز", en: "bread", lat: "khobez" }, { ar: "جبنة", en: "cheese", lat: "jibne" }, { ar: "زيت", en: "oil", lat: "zeet", clips: [OLD] }]) {
    await api("save-card", owner, { card: { name: f.en, lang: L, category: "noun", forms: [f] }, decks: [deck.id] });
  }
  assert.equal((await api("record-link-new", student, { deckId: deck.id })).status, 403);
  assert.equal((await api("record-links", student)).status, 403);
  const made = (await api("record-link-new", owner, { deckId: deck.id, all: false })).json;
  const token = made.token;

  const asked = (await api("guest-words", "", { token })).json;
  assert.deepEqual(asked.words.map((/** @type {any} */ w) => w.en), ["bread", "cheese"], "only what is missing");
  assert.deepEqual(Object.keys(asked).sort(), ["by", "lang", "ok", "space", "title", "words"]);
  assert.equal((await api("guest-words", "", { token: "f".repeat(24) })).status, 404);
  const [bread, cheese] = asked.words;
  const one = sound("one"), two = sound("two"), bad = sound("bad");
  const send = (/** @type {any} */ over) => api("guest-take", "", { token, word: bread.key, who: "Amal", ...one, ...over });
  assert.equal((await send({ who: " " })).status, 400);
  assert.equal((await send({ hash: two.hash })).status, 400);
  assert.equal((await send({ word: "nope/forms/0" })).status, 409);
  assert.equal((await send(bad)).status, 200);
  assert.equal((await send({})).status, 200);
  assert.equal((await send({ word: cheese.key, ...two })).status, 200);
  assert.deepEqual((await api("guest-words", "", { token })).json.words, [], "not asked twice");

  const told = async () => JSON.stringify((await api("my-material", student)).json.cards);
  assert.ok(!(await told()).includes(one.hash), "nobody hears it yet");
  const { waiting } = (await api("record-links", owner)).json.links[0];
  assert.deepEqual(waiting.map((/** @type {any} */ w) => [w.en, w.who, w.hash]), [["bread", "Amal", one.hash], ["cheese", "Amal", two.hash]]);
  assert.equal((await api("record-link-take", owner, { token, id: waiting[0].id })).json.data, one.data);
  assert.equal((await api("record-link-take", student, { token, id: waiting[0].id })).status, 403);
  assert.equal((await api("record-link-decide", student, { token, ids: [waiting[0].id], keep: true })).status, 403);

  const kept = (await api("record-link-decide", owner, { token, ids: [waiting[0].id], keep: true })).json;
  assert.deepEqual([kept.cards.length, kept.failed], [1, ""]);
  assert.deepEqual(kept.cards[0].forms[0].voices, { [one.hash]: "Amal" });
  assert.ok((await told()).includes(one.hash));
  await api("record-link-decide", owner, { token, ids: [waiting[1].id], keep: false });
  assert.ok(!(await told()).includes(two.hash));
  assert.equal((await api("record-link-take", owner, { token, id: waiting[1].id })).status, 404, "a refused one is gone");
  assert.deepEqual((await api("guest-words", "", { token })).json.words.map((/** @type {any} */ w) => w.en), ["cheese"], "and its word asked for again");

  /* From another space, the link is not there. */
  const other = (await api("admin-create-org", owner, { name: "Other", slug: "other", adminName: "Dana" })).json.org;
  assert.deepEqual((await api("record-links", owner, {}, other.id)).json.links, []);
  assert.equal((await api("record-link-close", owner, { token }, other.id)).status, 404);

  assert.deepEqual((await api("record-link-close", owner, { token })).json.links, []);
  assert.equal((await api("guest-words", "", { token })).json.error, "link-closed");
  assert.equal((await send({ word: cheese.key, ...two })).status, 404);
});
