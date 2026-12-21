// @ts-check
/*
 * The endings word set on a learner's device (0.851): what waits.
 *
 * With the set in hand, the endings come first as a pattern on a chosen
 * word, the ending cards after that first look, the plural endings once
 * the singular ones are learnt, and endings on any other noun only once
 * the set has introduced them. A learner without the set is as before.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { buildOnce } from "./helpers.mjs";

const built = await buildOnce(["ArabicTrainer.tsx"]);
const { quietUnits } = await import(path.join(built, "ArabicTrainer.js"));
const { TYPES } = await import("../src/languages.ts");
/* A word the learner knows: every question on it answered right twice
   running, so its endings are not held back for the word itself. */
const KNOWN = Object.fromEntries(TYPES.map((/** @type {string} */ t) => [t, { hist: [1, 1], right: 2, phase: "review", reps: 2 }]));
const settings = { language: "ar-PS" };

const COLS = { me: "ي", "you-m": "ك", "you-f": "كِ", him: "ه", her: "ها", us: "نا", "you-pl": "كم", them: "هم" };
/** A noun with its endings written; `seen` marks its pattern as seen. */
const noun = (/** @type {string} */ id, /** @type {string} */ ar, chosen = false, seen = false) => /** @type {any} */ ({
  id, tags: [], created: 1, lang: "ar-PS", kind: "word", category: "noun", ...(chosen ? { withEndings: true } : {}),
  forms: [
    { id, ar, en: ar, lang: "ar-PS", s: KNOWN },
    ...Object.entries(COLS).map(([col, end]) => ({
      id: `${id}-${col}`, ar: `${ar}${end}`, en: "", lang: "ar-PS", row: "attached", col,
      s: seen && col === "me" ? { vpattern: { right: 1, phase: "review", reps: 1 } } : {},
    })),
  ],
});
const endingCard = (/** @type {string} */ person) => /** @type {any} */ ({
  id: `e-${person}`, tags: [], created: 1, lang: "ar-PS", kind: "word", category: "ending", person,
  forms: [{ id: `e-${person}`, ar: `ـ${COLS[/** @type {keyof typeof COLS} */ (person)]}`, en: person, lang: "ar-PS", s: {} }],
});

test("before the first look, the ending cards wait, and so do endings on any other noun", () => {
  const items = [noun("kbook", "كتاب", true), noun("khouse", "بيت"), endingCard("me"), endingCard("us")];
  const quiet = quietUnits(items, settings);
  assert.ok(quiet.has("e-me"), "the ending card waits for the first look");
  assert.ok(quiet.has("e-us"), "and a plural one");
  assert.ok(quiet.has("khouse-me"), "an ending on a word nobody chose waits");
  assert.ok(quiet.has("kbook-us"), "a plural ending on the chosen word waits");
  assert.ok(!quiet.has("kbook-me"), "but the chosen word's singular endings are there to be looked at");
});

test("after the first look, the singular ending cards open, and the plural ones still wait", () => {
  const items = [noun("kbook", "كتاب", true, true), noun("khouse", "بيت"), endingCard("me"), endingCard("us")];
  const quiet = quietUnits(items, settings);
  assert.ok(!quiet.has("e-me"), "the singular ending is asked");
  assert.ok(quiet.has("e-us"), "the plural ending waits until the singular ones are learnt");
  assert.ok(quiet.has("khouse-us"), "and so do plural endings on any noun");
  assert.ok(!quiet.has("khouse-me"), "while a singular one on any noun is open now");
  /* Two new endings at a time on the chosen word, the one seen counted. */
  const open = Object.keys(COLS).filter((c) => !quiet.has(`kbook-${c}`));
  assert.ok(open.length >= 2 && open.length <= 3, open.join(" "));
});

test("the first look is on a word that does not end in ة, where there is one", () => {
  const items = [noun("kbook", "كتاب", true), noun("kschool", "مدرسة", true), endingCard("me")];
  const quiet = quietUnits(items, settings);
  assert.ok(quiet.has("kschool-me"), "the ة word waits");
  assert.ok(!quiet.has("kbook-me"), "while the other word is looked at");
});

test("a learner without the set is as before", () => {
  const items = [noun("kbook", "كتاب", true), noun("khouse", "بيت")];
  const plain = [noun("kbook", "كتاب"), noun("khouse", "بيت")];
  assert.deepEqual([...quietUnits(items, settings)].sort(), [...quietUnits(plain, settings)].sort());
});
