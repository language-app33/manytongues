/*
 * What is recorded and what is missing, and a recording put on the word it
 * is of without the card being opened (0.913).
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { MAX_TAKES, withTake } from "../src/record-on.ts";
import { countOf, isMissing, slotsOfCard } from "../src/recorded.ts";
import { NO_VOICES } from "../src/speakers.ts";

const A = "a".repeat(64), B = "b".repeat(64), C = "c".repeat(64);
const L = "ar-PS";

test("a card is counted by its forms, its answers and its lines", () => {
  const verb = { id: "v", lang: L, forms: [{ ar: "كتب", clips: [A] }, { ar: "كتبت" }, { ar: "كتبنا", ask: false }, { ar: "" }] };
  assert.deepEqual(countOf(verb), { done: 1, of: 2 }, "never asked and not written are not missing");
  const two = { id: "w", lang: L, forms: [{ ar: "كيف حالك / كيفك", clips: [A], answers: [{ text: "كيف حالك", clips: [A] }, { text: "كيفك" }] }] };
  assert.deepEqual(slotsOfCard(two).map((s) => [s.ar, s.answer, s.clips.length]), [["كيف حالك", 0, 1], ["كيفك", 1, 0]]);
  const old = { ...two, forms: [{ ...two.forms[0], answers: [{ text: "كيف حالك" }, { text: "كيفك" }] }] };
  assert.deepEqual(countOf(old), { done: 1, of: 1 }, "recorded before answers had their own: for all of them");
  const talk = { id: "d", lang: L, kind: "dialog", forms: [{ ar: "At the shop" }], lines: [{ ar: "مرحبا" }, { ar: "أهلا", slowClips: [B] }, { ar: "x", from: "s1" }, { ar: "اسمي {{name}}" }] };
  assert.deepEqual(countOf(talk), { done: 1, of: 2 }, "not a line kept on its own card, nor one with a blank");
});

test("missing from one voice is not missing from all", () => {
  const v = { ...NO_VOICES, people: [{ name: "Amal", was: ["Aml"] }] };
  const [s] = slotsOfCard({ id: "v", forms: [{ ar: "كتب", clips: [A], voices: { [A]: "Aml" } }] });
  assert.deepEqual([isMissing(s, v), isMissing(s, v, "Amal"), isMissing(s, v, "Sami")], [false, false, true]);
});

test("a recording goes on the word it is of, wherever that is now", () => {
  const card = { id: "c", forms: [{ ar: "new one" }, { ar: "كتب", clips: [A], voices: { [A]: "Amal" } }] };
  const slot = /** @type {const} */ ({ part: "forms", at: 0, ar: "كتب" });
  const next = /** @type {any} */ (withTake(card, slot, { hash: B, who: "Sami" }));
  assert.deepEqual(next.forms[1], { ar: "كتب", clips: [A, B], voices: { [A]: "Amal", [B]: "Sami" } });
  assert.deepEqual(card.forms[1].clips, [A], "the card it was given is left alone");
  const again = /** @type {any} */ (withTake(next, slot, { hash: C, who: "Sami", over: B }));
  assert.deepEqual([again.forms[1].clips, again.forms[1].voices], [[A, C], { [A]: "Amal", [C]: "Sami" }]);
  assert.equal(withTake(card, { ...slot, ar: "gone" }, { hash: B }), null);
  let many = /** @type {any} */ (card);
  for (let i = 0; i < 20; i++) many = withTake(many, slot, { hash: String(i).padStart(64, "0") });
  assert.equal(many.forms[1].clips.length, MAX_TAKES);
});

test("one of several answers gets its own, and the form holds them all", () => {
  const card = { forms: [{ ar: "a / b", clips: [A], answers: [{ text: "a", clips: [A] }, { text: "b" }] }] };
  const next = /** @type {any} */ (withTake(card, { part: "forms", at: 0, answer: 1, ar: "b" }, { hash: B, who: "Amal" }));
  assert.deepEqual(next.forms[0].answers, [{ text: "a", clips: [A] }, { text: "b", clips: [B] }]);
  assert.deepEqual(next.forms[0].clips.slice().sort(), [A, B]);
  const again = /** @type {any} */ (withTake(next, { part: "forms", at: 0, answer: 1, ar: "b" }, { hash: C, over: B }));
  assert.deepEqual(again.forms[0].clips.slice().sort(), [A, C]);
  assert.equal(again.forms[0].voices, undefined);
});

test("on the server: students hear it at once, and unpublished changes stay unpublished", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "manytongues-run-"));
  process.env.DATA_DIR = dir;
  process.env.ADMIN_KEY = "run-admin";
  const { createApp } = await import("../server/index.js");
  const server = createApp();
  await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
  after(async () => { await new Promise((r) => server.close(() => r(undefined))); await rm(dir, { recursive: true, force: true }); });
  const { port } = /** @type {import("node:net").AddressInfo} */ (server.address());
  const api = async (/** @type {string} */ action, /** @type {string} */ key, /** @type {any} */ body = {}) => {
    const r = await fetch(`http://127.0.0.1:${port}/api/courses?action=${action}`, { method: "POST", headers: { "content-type": "application/json", ...(key ? { "x-key": key } : {}) }, body: JSON.stringify(body) });
    return { status: r.status, json: await r.json() };
  };
  const owner = (await api("signup", "", { displayName: "Owner" })).json.key;
  await api("claim-admin", owner, { adminKey: "run-admin" });
  const course = (await api("create-course", owner, { title: "One", language: L })).json.course;
  const deck = (await api("create-deck", owner, { title: "Food", description: "", lang: L })).json.deck;
  await api("attach-deck", owner, { deckId: deck.id, courseId: course.id });
  const student = (await api("admin-create-user", owner, { displayName: "S", courseId: course.id, roles: ["student"] })).json.key;
  const form = { ar: "خبز", en: "bread", lat: "khobez" };
  const card = (await api("save-card", owner, { card: { name: "bread", lang: L, category: "noun", forms: [form] }, decks: [deck.id] })).json.card;
  await api("save-card", owner, { card: { ...card, forms: [{ ...form, en: "loaf" }] }, decks: [deck.id], into: "changes" });
  const slot = { part: "forms", at: 0, ar: "خبز" };
  const put = (/** @type {any} */ take, key = owner, s = slot) => api("record-card", key, { cardId: card.id, slot: s, take });
  assert.equal((await put({ hash: A }, student)).status, 403);
  assert.equal((await put({ hash: "nope" })).status, 400);
  assert.equal((await put({ hash: A }, owner, { ...slot, ar: "gone" })).json.error, "word-gone");
  const r = await put({ hash: A, who: "Amal" });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.deepEqual([r.json.card.forms[0].en, r.json.card.forms[0].clips, r.json.card.changes], ["loaf", [A], "draft"]);
  const told = JSON.stringify((await api("my-material", student)).json.cards);
  assert.match(told, new RegExp(A));
  assert.doesNotMatch(told, /loaf/);
  await api("card-status", owner, { cardId: card.id, to: "published" });
  const later = JSON.stringify((await api("my-material", student)).json.cards);
  assert.ok(later.includes("loaf") && later.includes(A), "publishing later keeps it");
});
