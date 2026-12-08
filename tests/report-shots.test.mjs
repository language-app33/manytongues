/*
 * Screenshots and details on a report (0.838).
 *
 * What a copied report says about its screenshots, which numbers they carry
 * in the one picture copied with the text, and the lines the app adds about
 * where the report came from. And the two short lists a report tells —
 * the screens just before and the app's own hidden errors — which must stay
 * short, skip repeats and forget old errors.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

const { flagsToText, feedbackToText, shotPlan, shotsLine, MAX_COPIED_SHOTS } = await import("../src/flag-export.ts");
const { addMark, marksText, noteStep, noteError, stepsNow, errorsNow, forgetTrail, MAX_STEPS, MAX_ERRORS } = await import(
  "../src/report-trail.ts"
);

const names = {
  kind: (/** @type {string} */ k) => k,
  exercise: (/** @type {string} */ _l, /** @type {string} */ t) => t,
  course: () => "",
  deck: () => "",
  when: (/** @type {number} */ at) => `at ${at}`,
};

/** @param {Record<string, any>} [over] @returns {any} */
const flag = (over = {}) => ({
  id: "a1",
  kind: "data",
  note: "two lemons",
  handle: "sara",
  handleName: "Sara",
  cardId: "c1",
  exercise: "ar2en",
  subId: null,
  language: "ar-PS",
  prompt: "ليمون",
  meaning: "lemon",
  at: 5,
  verdict: "right",
  ...over,
});

test("the picture's numbers run across the copied reports, in their order", () => {
  const { numbers, refs } = shotPlan([{ id: "a", shots: 2 }, { id: "b" }, { id: "c", shots: 3 }]);
  assert.deepEqual(numbers, { a: [1, 2], c: [3, 4, 5] });
  assert.deepEqual(refs.map((r) => `${r.id}${r.n}#${r.number}`), ["a0#1", "a1#2", "c0#3", "c1#4", "c2#5"]);
});

test("the picture holds at most twelve; the rest are said to be in the app", () => {
  const many = Array.from({ length: 5 }, (_, i) => ({ id: `r${i}`, shots: 3 }));
  const { numbers, refs } = shotPlan(many);
  assert.equal(refs.length, MAX_COPIED_SHOTS);
  assert.match(shotsLine(many[3], numbers), /^3 screenshots: 10–12 in the picture copied with this text$/);
  assert.match(shotsLine(many[4], numbers), /in the app on this report \(not in the copied picture\)/);
});

test("a report split across the limit says which are in the picture", () => {
  const { numbers } = shotPlan([{ id: "a", shots: 3 }, { id: "b", shots: 2 }], 4);
  assert.equal(shotsLine({ id: "b", shots: 2 }, numbers), "2 screenshots: 4 in the picture copied with this text; the rest only in the app, on this report");
});

test("a report without screenshots says nothing about them", () => {
  assert.equal(shotsLine({ id: "a" }, {}), "");
  const text = flagsToText([flag()], { names, at: 9 });
  assert.doesNotMatch(text, /Screenshot/);
});

test("a copied card report carries its screenshots line and the app's details", () => {
  const f = flag({
    shots: 2,
    device: "Mozilla/5.0 (iPhone)",
    details: {
      phone: "screen 390×844, installed app, online",
      local: "Tue 8 Dec 23:48, Europe/London",
      steps: "23:46 Learning · home\n23:47 Practice: question 4 of 10",
      errors: "23:47 report-flag: no connection",
      history: "level 2 · review\nasked 7 times",
    },
  });
  const text = flagsToText([f], { names, at: 9, shots: shotPlan([f]).numbers });
  assert.match(text, /in the picture copied with this\ntext, numbered as each one below says/);
  assert.match(text, /Screenshots: 2 screenshots: 1, 2 in the picture copied with this text/);
  assert.match(text, /Phone: {7}screen 390×844, installed app, online/);
  assert.match(text, /Their time: {2}Tue 8 Dec 23:48, Europe\/London/);
  /* A list runs on under its label rather than breaking the column. */
  assert.match(text, /Steps: {7}23:46 Learning · home\n {13}23:47 Practice: question 4 of 10/);
  assert.match(text, /Errors: {6}23:47 report-flag: no connection/);
  assert.match(text, /Card so far: level 2 · review/);
  assert.match(text, /Device: {6}Mozilla\/5.0 \(iPhone\)/);
});

test("copied feedback carries them too", () => {
  /** @type {any} */
  const fb = { id: "b1", kind: "broken", note: "Continue does nothing", handle: "sara", handleName: "Sara", org: "o", screen: "Learning", at: 3, shots: 1, details: { steps: "23:40 Learning" } };
  const text = feedbackToText([fb], { names: { kind: (k) => k, space: () => "Main", when: (n) => `at ${n}` }, at: 4, shots: shotPlan([fb]).numbers });
  assert.match(text, /Screenshots: 1 screenshot: 1 in the picture copied with this text/);
  assert.match(text, /Steps: {7}23:40 Learning/);
});

test("a mark repeated is one mark, and a list keeps only its newest", () => {
  let list = addMark([], "Learning", 1, 3);
  list = addMark(list, "Learning", 2, 3);
  assert.equal(list.length, 1);
  for (const [i, w] of ["A", "B", "C", "D"].entries()) list = addMark(list, w, 10 + i, 3);
  assert.deepEqual(list.map((m) => m.what), ["B", "C", "D"]);
  assert.equal(addMark(list, "   ", 99, 3), list);
});

test("the steps and errors told are bounded, and old errors are forgotten", () => {
  forgetTrail();
  for (let i = 0; i < MAX_STEPS + 5; i++) noteStep(`screen ${i}`, i);
  assert.equal(stepsNow().length, MAX_STEPS);
  assert.equal(stepsNow()[0].what, "screen 5");
  const now = 60 * 60 * 1000;
  noteError("old", now - 20 * 60 * 1000);
  for (let i = 0; i < MAX_ERRORS + 2; i++) noteError(`e${i}`, now - i);
  const recent = errorsNow(now);
  assert.equal(recent.length, MAX_ERRORS);
  assert.ok(!recent.some((m) => m.what === "old"));
  assert.match(marksText([{ at: Date.UTC(2026, 11, 8, 23, 48), what: "x" }], "UTC"), /^23:48 x$/);
});
