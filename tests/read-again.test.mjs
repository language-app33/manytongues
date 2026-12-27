/* Finished texts to read again, and the quick round (0.878). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildOnce } from "./helpers.mjs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const built = await buildOnce(["ArabicTrainer.tsx"]);
const T = await import(path.join(built, "ArabicTrainer.js"));
const { TYPES } = await import(path.join(here, "..", "src", "languages.ts"));
const { quickAsk, quickPool } = await import(path.join(here, "..", "src", "quick-round.ts"));

const settings = { language: "ar-PS" };
const solid = (/** @type {Record<string, any>} */ over = {}) => ({
  phase: "review", step: 0, ease: 2.5, interval: 10, due: Date.now() + 86400000, reps: 6, lapses: 0, right: 6, wrong: 0,
  skips: 0, near: 0, hints: 0, hist: [1, 1], passes: 2, updated: 1000, ...over,
});
const all = (/** @type {Record<string, any>} */ over = {}) => Object.fromEntries(TYPES.map((/** @type {string} */ k) => [k, solid(over)]));

/** @returns {any} */
const scene = (/** @type {string} */ id, /** @type {any} */ s1, /** @type {any} */ s2, /** @type {any} */ over = {}) => ({
  id, kind: "dialog", tags: [], created: 1, lang: "ar-PS",
  forms: [{ id, ar: "", en: `Scene ${id}`, lat: "", lang: "ar-PS", s: s1 }],
  lines: [
    { id: `${id}-1`, ar: "مرحبا", en: "hello", lat: "marhaba", lang: "ar-PS", who: 0, recs: [], s: s1 },
    { id: `${id}-2`, ar: "كيف حالك", en: "how are you", lat: "kiif", lang: "ar-PS", who: 1, recs: [], s: s2 },
  ],
  ...over,
});
const finished = (/** @type {any[]} */ items) => {
  T.installIndexes(items, settings);
  return T.textsFinished(items, settings).map((/** @type {any} */ t) => t.id);
};

test("a conversation is finished when all of it is cleared, and not before", () => {
  assert.deepEqual(finished([scene("a", all(), all())]), ["a"]);
  const half = scene("a", all(), all());
  half.forms[0].s = {};
  assert.deepEqual(finished([half]), [], "read line by line, and not yet whole");
  assert.deepEqual(finished([scene("a", {}, {})]), []);
});

test("one slip does not take it off Home; the latest practised is first", () => {
  const slipped = all({ phase: "relearning", hist: [1, 0, 0], passes: 1 });
  assert.deepEqual(finished([scene("a", all(), slipped)]), ["a"]);
  assert.deepEqual(finished([scene("a", all(), all()), scene("b", all({ updated: 5000 }), all())]), ["b", "a"]);
});

/** @returns {any} */
const word = (/** @type {number} */ i, /** @type {any} */ over = {}, /** @type {any} */ st = {}) => ({
  id: `w${i}`, kind: "word", tags: [], created: 1, lang: "ar-PS",
  forms: [{ id: `w${i}`, ar: `كلمة${"ابتثجحخدذرز"[i]}`, en: `word ${i}`, lat: "k", lang: "ar-PS", recs: [{ id: `r${i}`, speed: "" }], s: all(st), ...over }],
});
const quick = (/** @type {any[]} */ items) => {
  T.setAudibleClips(null);
  T.installIndexes(items, settings);
  return T.quickWordsOf(items, settings).map((/** @type {any} */ w) => w.id);
};

test("a quick round draws on Learnt words with a recording, one to a meaning", () => {
  const items = [word(0), word(1, {}, { passes: 1 }), word(2, { recs: [] }), word(3, { s: {} }), word(4), word(5, { en: "word 4" }), scene("a", all(), all())];
  assert.deepEqual(quick(items), ["w0", "w4"]);
});

test("each question has four different meanings, the right one among them, and no word again at once", () => {
  const pool = quickPool(Array.from({ length: 9 }, (_, i) => ({ id: `w${i}`, en: `m${i}` })));
  /** @type {string[]} */
  const asked = [];
  for (let i = 0; i < 200; i++) {
    const q = quickAsk(pool, asked);
    assert.ok(q);
    assert.equal(new Set(q.options.map((/** @type {any} */ o) => o.id)).size, 4);
    assert.ok(q.options.includes(q.word));
    assert.ok(!asked.slice(-5).includes(q.word.id));
    asked.push(q.word.id);
  }
  assert.equal(quickAsk(pool.slice(0, 3), []), null);
});
