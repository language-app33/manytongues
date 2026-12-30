/*
 * A level's count, as the records of a card keep it (0.833). What the count
 * asks is in progress-rules.test.mjs.
 *
 * And a card is asked the level it is working on, nothing under it; and a
 * session that could move nothing is asked about before it starts.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildOnce } from "./helpers.mjs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const built = await buildOnce(["ArabicTrainer.tsx"]);
const { buildSession, installIndexes, laddered } = await import(path.join(built, "ArabicTrainer.js"));
const { levelOf } = await import(path.join(here, "..", "src", "languages.ts"));
const { gradeInto } = await import(path.join(here, "..", "src", "grade.ts"));
const { solid, liftLevel, freshState, openTypes } = await import(path.join(here, "..", "src", "scheduler.ts"));
const { mergeData } = await import(path.join(here, "..", "src", "sync.ts"));
const { caughtUp, nextDueOf, untilWords } = await import(path.join(here, "..", "src", "session-mix.ts"));

const settings = { language: "ar-PS" };
const DAY = 86400000;

/* A plain word among enough others to be asked every way it can. */
const word = (/** @type {number} */ i) => ({
  id: `w${i}`, tags: [], created: i, lang: "ar-PS", kind: "word",
  forms: [{ id: `w${i}`, ar: `كلمة${i}`, en: `word ${i}`, lat: `kalima${i}`, lang: "ar-PS", s: {} }],
});
const ITEMS = Array.from({ length: 12 }, (_, i) => word(i + 1));
installIndexes(ITEMS, settings);
const KEYS = laddered(ITEMS[0].forms[0], settings);
const at = (/** @type {number} */ l) => KEYS.filter((/** @type {string} */ k) => levelOf(k) === l);

/* Answer the first card's question `key`, right or wrong, as the app marks it. */
const answer = (/** @type {any[]} */ items, /** @type {string} */ key, /** @type {boolean} */ right) =>
  gradeInto(items, [{ id: "w1", subId: null, rating: right ? "good" : "again", correct: right, advance: true }], {
    type: key, keysOf: (/** @type {any} */ u) => laddered(u, settings),
  }) || items;
const statesOf = (/** @type {any[]} */ items) => items[0].forms[0].s;
const open = (/** @type {any[]} */ items) => openTypes(KEYS, (/** @type {string} */ k) => statesOf(items)[k]);
const reached = (/** @type {any[]} */ items, /** @type {number} */ l) => open(items).some((/** @type {string} */ k) => levelOf(k) === l);

test("the tally is on every exercise of the level, so any one of them answers for it", () => {
  const [a, b] = at(1);
  let items = ITEMS;
  for (const k of [a, b, a, b]) items = answer(items, k, true);
  const s = statesOf(items);
  assert.ok(solid(s[a]) && solid(s[b]));
  assert.deepEqual(s[a].lv, s[b].lv);
});

test("a level done by the old rule is done under the new one", () => {
  const [a, b] = at(1);
  const old = { ...freshState(), phase: "review", hist: [1, 1], reps: 2, right: 2 };
  const items = [{ ...ITEMS[0], forms: [{ ...ITEMS[0].forms[0], s: { [a]: old, [b]: old } }] }, ...ITEMS.slice(1)];
  assert.ok(reached(items, 2), "read by the old rule while no tally is kept");
  const after = answer(items, a, true);
  assert.ok(reached(after, 2), "and still done once the tally is seeded from it");
});

test("a lift writes the levels under the next one done", () => {
  const lifted = liftLevel(KEYS, () => null, at(1)[0], { now: () => 1000 });
  for (const k of at(1)) {
    assert.ok(lifted[k] && lifted[k].lv && lifted[k].lv.ok, `${k} lifted done`);
  }
});

test("two devices answering different exercises of a level keep the freshest tally on both", () => {
  const [a, b] = at(1);
  const st = (/** @type {number} */ n, /** @type {number} */ when) => ({
    ...freshState(), updated: when, lv: { l: 1, n, seen: [a, b], miss: 0, ok: n >= 2, at: when },
  });
  const one = { ...ITEMS[0], updated: 1, forms: [{ ...ITEMS[0].forms[0], s: { [a]: st(4, 200), [b]: st(3, 100) } }] };
  const two = { ...ITEMS[0], updated: 1, forms: [{ ...ITEMS[0].forms[0], s: { [a]: st(2, 50), [b]: st(3, 150) } }] };
  const merged = mergeData({ items: [one], settings }, { items: [two], settings });
  const s = merged.items[0].forms[0].s;
  assert.equal(s[a].lv.n, 4);
  assert.equal(s[b].lv.n, 4, "the other exercise carries the freshest tally too");
});

/* ---- asked the level it is working on ---- */

test("a card past its first level is asked nothing on it", () => {
  const [a, b] = at(1);
  const done = { ...freshState(), phase: "review", interval: 1, due: Date.now() - DAY, hist: [1, 1], reps: 2, right: 2, updated: Date.now() - DAY,
    lv: { l: 1, n: 4, seen: [a, b], miss: 0, ok: true, at: Date.now() - DAY } };
  const items = ITEMS.map((it) => ({ ...it, forms: [{ ...it.forms[0], s: { [a]: done, [b]: done } }] }));
  installIndexes(items, settings);
  const qs = buildSession({ items, settings, inModule: () => true }).exercises;
  assert.ok(qs.length > 0);
  const low = qs.filter((/** @type {any} */ q) => levelOf(q.type) === 1);
  assert.deepEqual(low.map((/** @type {any} */ q) => q.type), [], "no question from the level already passed");
});

/* ---- all caught up ---- */

test("a pool of Cleared and Learnt cards none of which is due is caught up", () => {
  const now = 1_000_000;
  const card = (/** @type {string} */ standing, /** @type {number} */ due) => ({ card: null, id: standing + due, standing, due, lastSeen: 1, overdue: false, askedFor: false });
  assert.ok(caughtUp([card("learnt", now + DAY), card("cleared", now + 2 * DAY)], now));
  assert.ok(!caughtUp([card("learnt", now + DAY), card("cleared", now - 1)], now), "a review due");
  assert.ok(!caughtUp([card("learnt", now + DAY), card("learning", now + DAY)], now), "a card in learning");
  assert.ok(!caughtUp([card("learnt", now + DAY), card("new", 0)], now), "a new card");
  assert.ok(!caughtUp([], now), "nothing at all is not caught up");
  assert.equal(nextDueOf([card("learnt", now + DAY), card("cleared", now + 2 * DAY)]), now + DAY);
});

test("when the next review falls, said plainly", () => {
  const now = 1_000_000;
  assert.equal(untilWords(now + 20 * 60000, now), "in under an hour");
  assert.equal(untilWords(now + 3 * 3600000, now), "in 3 hours");
  assert.equal(untilWords(now + DAY, now), "tomorrow");
  assert.equal(untilWords(now + 4 * DAY, now), "in 4 days");
});

test("a session over a learnt module says it is caught up, and still deals if asked", () => {
  const top = () => ({ ...freshState(), phase: "review", interval: 10, due: Date.now() + 3 * DAY, hist: [1, 1], reps: 6, right: 6, passes: 2, updated: Date.now() - 5 * DAY });
  const items = ITEMS.map((it) => ({ ...it, forms: [{ ...it.forms[0], s: Object.fromEntries(KEYS.map((/** @type {string} */ k) => [k, top()])) }] }));
  installIndexes(items, settings);
  const got = buildSession({ items, settings, inModule: () => true });
  assert.equal(got.caughtUp, true);
  assert.ok(got.nextDue > Date.now() + 2 * DAY);
  assert.ok(got.exercises.length > 0, "the session is still there for Practise anyway");
});
