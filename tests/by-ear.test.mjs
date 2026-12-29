/*
 * Every third review by ear, and several voices in turn (0.878).
 *
 * A Learnt word was asked by writing alone, so it was hardly heard again.
 * After two reviews in writing the next is heard; it takes the place of a
 * written one, makes no pass, and puts the written one off by the gap it
 * already had. And a card with several recordings no longer plays the
 * first of them every time.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildOnce } from "./helpers.mjs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const built = await buildOnce(["ArabicTrainer.tsx"]);
const T = await import(path.join(built, "ArabicTrainer.js"));
const src = (/** @type {string} */ f) => import(path.join(here, "..", "src", f));
const { levelOf } = await src("languages.ts");
const { earTurn, heardInstead } = await src("scheduler.ts");
const { gradeInto } = await src("grade.ts");
const { takeTurns } = await src("takes.ts");

/* Nothing to say out loud: that is say-aloud.test.mjs. */
const settings = { language: "ar-PS", sayAloud: false };
const DAY = 86400000;
const state = (/** @type {Record<string, any>} */ over = {}) => ({
  phase: "review", step: 0, ease: 2.5, interval: 10, due: Date.now() - DAY,
  reps: 6, lapses: 0, right: 6, wrong: 0, skips: 0, near: 0, hints: 0,
  hist: [1, 1], passes: 2, updated: Date.now() - 20 * DAY, ...over,
});

/** A word that has climbed everything, its writing question as given. */
const word = (/** @type {string} */ id, /** @type {Record<string, any>} */ top, /** @type {any[]} */ recs = [{ id: "r1", speed: "" }]) => {
  const form = { id, ar: `كلمة${id}`, en: `word ${id}`, lat: `kalima ${id}`, lang: "ar-PS", recs, s: {} };
  const keys = T.laddered(form, settings);
  const high = Math.max(...keys.map(levelOf));
  /** @type {Record<string, any>} */
  const s = {};
  for (const k of keys) s[k] = levelOf(k) === high ? state(top) : state();
  return { id, tags: [], created: 1, lang: "ar-PS", kind: "word", forms: [{ ...form, s }] };
};
const deal = (/** @type {any[]} */ items, /** @type {Record<string, any>} */ over = {}) => {
  T.setAudibleClips(null);
  T.installIndexes(items, settings);
  return T.buildSession({ items, settings, inModule: () => true, ...over }).exercises;
};
const words = (/** @type {Record<string, any>} */ top, /** @type {any} */ recs = undefined) => ["a", "b", "c", "d"].map((id) => word(id, top, recs));

test("a Learnt word is heard once it has been written twice since it last was", () => {
  const asked = deal(words({ right: 8, heardAt: 6 }));
  assert.ok(asked.length);
  for (const q of asked) {
    assert.equal(q.type, "rec2en");
    assert.equal(q.standsFor, "en2ar");
  }
});

test("and written until then, before it is Learnt, or with no recording", () => {
  for (const items of [
    words({ right: 7, heardAt: 6 }),
    words({ right: 8, heardAt: 6, passes: 1 }),
    words({ right: 8, heardAt: 6 }, []),
  ]) {
    const asked = deal(items);
    assert.ok(asked.length);
    assert.ok(asked.every((/** @type {any} */ q) => q.type === "en2ar" && !q.standsFor), asked.map((/** @type {any} */ q) => q.type).join(" "));
  }
});

test("the number of questions is the same either way", () => {
  assert.equal(deal(words({ right: 8, heardAt: 6 })).length, deal(words({ right: 7, heardAt: 6 })).length);
});

test("words already Learnt start at different points of the round", () => {
  assert.deepEqual([6, 7, 8, 9].map((right) => earTurn(state({ right }))), [false, false, true, false]);
});

test("heard and right, the writing question waits the gap it had, and nothing else on it moves", () => {
  const now = Date.now();
  const clock = { now: () => now, random: () => 0.5 };
  const items = [word("a", { right: 8, heardAt: 6 })];
  const mark = { id: "a", subId: null, rating: "good", correct: true, advance: true, insteadOf: "en2ar" };
  const how = { type: "rec2en", clock, keysOf: (/** @type {any} */ f) => T.laddered(f, settings) };
  const was = items[0].forms[0].s;
  const got = gradeInto(items, [mark], how)[0].forms[0].s;
  assert.deepEqual(got.en2ar, { ...was.en2ar, heardAt: 8, due: now + 10 * DAY, updated: now });
  assert.equal(got.rec2en.right, was.rec2en.right + 1);
  /* Missed, it is still waiting. */
  const missed = gradeInto(items, [{ ...mark, rating: "again", correct: false }], how)[0].forms[0].s;
  assert.deepEqual(missed.en2ar, was.en2ar);
  assert.equal(heardInstead(state({ interval: 0 }), clock).due, now + DAY);
});

test("where the recording can't be played after all, the word is written", () => {
  const items = words({ right: 8, heardAt: 6 });
  const asked = deal(items);
  assert.deepEqual(T.requeueUnaskable(asked, 0, items, settings), asked, "left alone while it can be heard");
  T.setListenOffUntil(Date.now() + 60000);
  try {
    const after = T.requeueUnaskable(asked, 0, items, settings);
    assert.equal(after.length, asked.length);
    assert.ok(after.every((/** @type {any} */ q) => q.type === "en2ar" && !q.standsFor));
    assert.ok(deal(items).every((/** @type {any} */ q) => q.type === "en2ar"));
  } finally {
    T.setListenOffUntil(0);
  }
});

test("the recording after an answer obeys the setting and can't listen right now", () => {
  const unit = word("a", {}).forms[0];
  T.setAudibleClips(null);
  assert.equal(T.playsAfter(settings, unit), true);
  assert.equal(T.playsAfter({ ...settings, hearAfter: false }, unit), false);
  T.setListenOffUntil(Date.now() + 60000);
  assert.equal(T.playsAfter(settings, unit), false);
  T.setListenOffUntil(0);
});

test("an answer shows no recordings on can't listen right now", () => {
  const recs = [{ id: "a1" }];
  assert.deepEqual(T.answerRecs(recs), recs);
  T.setListenOffUntil(Date.now() + 60000);
  try {
    assert.deepEqual(T.answerRecs(recs), []);
    assert.deepEqual(T.withoutRecs([{ id: "l0", recs }]), [{ id: "l0", recs: [] }], "nor do a scene's lines");
  } finally {
    T.setListenOffUntil(0);
  }
  assert.deepEqual(T.answerRecs(recs), recs, "and they come back when it ends");
});

test("several people take turns, each once before anyone is heard again", () => {
  const recs = [{ id: "m1" }, { id: "m2" }, { id: "t1" }, { id: "ms", speed: "slow" }, { id: "ts", speed: "slow" }];
  const voices = { m1: "Mai", m2: "Mai", ms: "Mai", t1: "Tuan", ts: "Tuan" };
  const said = [0, 1, 2, 3, 4].map((n) => takeTurns(recs, voices, n).map((/** @type {any} */ r) => r.id).join(" "));
  assert.deepEqual(said, ["m1 ms", "t1 ts", "m2 ms", "t1 ts", "m1 ms"], "and the slow one is by the same person");
});

test("with nobody named, each recording takes its turn; one alone is always itself", () => {
  const recs = [{ id: "a", speed: "" }, { id: "b", speed: "" }, { id: "s", speed: "slow" }];
  assert.deepEqual([0, 1, 2].map((n) => takeTurns(recs, {}, n)[0].id), ["a", "b", "a"]);
  assert.deepEqual(takeTurns([{ id: "s", speed: "slow" }], {}, 5), [{ id: "s", speed: "slow" }]);
  assert.deepEqual(takeTurns([], {}, 5), []);
});
