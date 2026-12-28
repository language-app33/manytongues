/* Words to say out loud, put into a session (0.880). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { buildOnce } from "./helpers.mjs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const built = await buildOnce(["ArabicTrainer.tsx"]);
const T = await import(path.join(built, "ArabicTrainer.js"));
const { withSpeaking, SAY_KEY, SAY_GAP } = await import(path.join(here, "..", "src", "say-aloud.ts"));
const { TYPES, EX } = await import(path.join(here, "..", "src", "languages.ts"));

const list = (/** @type {number} */ n) => Array.from({ length: n }, (_, i) => ({ id: `c${i % Math.ceil(n / 2)}`, subId: null, type: "en2ar" }));
const said = (/** @type {any[]} */ l) => l.filter((q) => q.type === SAY_KEY);

test("one for every ten questions, three at most, and none in a short session", () => {
  for (const [n, want] of [[6, 0], [10, 1], [20, 2], [60, 3]]) {
    const got = withSpeaking(list(n), () => true, () => 0.5);
    assert.equal(said(got).length, want, `${n} questions`);
    assert.deepEqual(got.filter((/** @type {any} */ q) => q.type !== SAY_KEY), list(n), "the rest as dealt");
  }
});

test("said well after the last question about it, and never before one", () => {
  for (let seed = 0; seed < 40; seed++) {
    let r = seed;
    const got = withSpeaking(list(20), () => true, () => (r = (r * 16807 + 11) % 2147483647) / 2147483647);
    got.forEach((/** @type {any} */ q, /** @type {number} */ i) => {
      if (q.type !== SAY_KEY) return;
      const about = got.map((/** @type {any} */ x, /** @type {number} */ n) => (x.id === q.id && n !== i ? n : -1)).filter((/** @type {number} */ n) => n >= 0);
      assert.ok(about.every((/** @type {number} */ n) => n < i - SAY_GAP + 1), `${about} before ${i}`);
    });
  }
});

test("two drawn too near the end to fit together give way to one that does", () => {
  /* Twenty different words, the last two that could be said drawn first:
     one in twenty sessions came out a word short. */
  const each = Array.from({ length: 20 }, (_, i) => ({ id: `c${i}`, subId: null, type: "en2ar" }));
  let r = 1;
  assert.equal(said(withSpeaking(each, () => true, () => (r -= 0.01))).length, 2);
});

const settings = { language: "ar-PS" };
const DAY = 86400000;
const solid = () => ({
  phase: "review", step: 0, ease: 2.5, interval: 10, due: Date.now() - DAY, reps: 6, lapses: 0, right: 7, wrong: 0,
  skips: 0, near: 0, hints: 0, hist: [1, 1], passes: 2, heardAt: 6, updated: Date.now() - 20 * DAY,
});
const word = (/** @type {number} */ i, /** @type {boolean} */ known, /** @type {boolean} */ rec) => {
  const form = { id: `w${i}`, ar: `كلمة${"ابتثجحخدذرزسشصض"[i]}`, en: `word ${i}`, lat: `w${i}`, lang: "ar-PS", recs: rec ? [{ id: `r${i}`, speed: "" }] : [], s: {} };
  /** @type {Record<string, any>} */
  const s = {};
  if (known) for (const k of TYPES) s[k] = solid();
  return { id: `w${i}`, tags: [], created: 1, lang: "ar-PS", kind: "word", forms: [{ ...form, s }] };
};
const fifteen = (/** @type {boolean} */ known, rec = true) => Array.from({ length: 15 }, (_, i) => word(i, known, rec));
const deal = (/** @type {any[]} */ items, /** @type {any} */ st = settings, over = {}) => {
  T.setAudibleClips(null);
  T.installIndexes(items, st);
  return T.buildSession({ items, settings: st, inModule: () => true, ...over }).exercises;
};

test("a session of known, recorded words has two to say; new words and unrecorded ones do not", () => {
  assert.equal(said(deal(fifteen(true))).length, 2);
  assert.equal(said(deal(fifteen(false))).length, 0);
  assert.equal(said(deal(fifteen(true, false))).length, 0);
});

test("switched off, or on can't speak now, there is none, and one waiting goes with nothing in its place", () => {
  const items = fifteen(true);
  assert.equal(said(deal(items, { ...settings, sayAloud: false })).length, 0);
  assert.equal(said(deal(items, settings, { mode: "catchup" })).length, 0, "Catch up is what was due");
  const queue = deal(items);
  assert.equal(T.requeueUnaskable(queue, 0, items, settings).length, queue.length, "it stands while it can be said");
  T.setSpeakOffUntil(Date.now() + 1000 * 60);
  try {
    assert.equal(said(deal(items)).length, 0);
    const after = T.requeueUnaskable(queue, 0, items, settings);
    assert.equal(after.length, queue.length - said(queue).length);
    assert.equal(said(after).length, 0);
  } finally {
    T.setSpeakOffUntil(0);
  }
});

test("it is no exercise of a card's: nothing climbs it", () => {
  assert.equal(TYPES.includes(SAY_KEY), false);
  assert.ok(EX[SAY_KEY]);
  assert.equal(T.laddered(fifteen(true)[0].forms[0], settings).includes(SAY_KEY), false);
});
