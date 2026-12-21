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

/*
 * Hebrew (0.852, the owner's 28a): a second list, for plural nouns, that
 * waits as a whole until the first list is learnt through.
 */
const he = { language: "he-IL" };
const HE_COLS = { me: "י", "you-m": "ך", "you-f": "ך", him: "ו", her: "ה", us: "נו", "you-pl": "כם", "you-pl-f": "כן", them: "ם", "them-f": "ן" };
const LATER = ["us", "you-pl", "you-pl-f", "them", "them-f"];
/* Asked right at level three: enough for an ending on a word. */
const WROTE = { vshift: { hist: [1, 1], right: 2, phase: "review", reps: 2 } };
/** A Hebrew noun with both tables written; `seen` marks the first list's pattern, `wrote` every cell. */
const heNoun = (/** @type {string} */ id, /** @type {string} */ ar, seen = false, wrote = false) => /** @type {any} */ ({
  id, tags: [], created: 1, lang: "he-IL", kind: "word", category: "noun", withEndings: true,
  forms: [
    { id, ar, en: ar, lang: "he-IL", s: KNOWN },
    { id: `${id}-pl`, ar: `${ar}ים`, en: `${ar}s`, lang: "he-IL", number: "plural", s: KNOWN },
    ...Object.entries(HE_COLS).map(([col, end]) => ({
      id: `${id}-${col}`, ar: `${ar}${end}`, en: "", lang: "he-IL", row: "attached", col,
      s: wrote ? { ...WROTE, vpattern: { right: 1, phase: "review", reps: 1 } } : seen && col === "me" ? { vpattern: { right: 1, phase: "review", reps: 1 } } : {},
    })),
    ...Object.entries(HE_COLS).map(([col, end]) => ({
      id: `${id}-pl-${col}`, ar: `${ar}י${end}`, en: "", lang: "he-IL", row: "attached", col, of: `${id}-pl`, s: {},
    })),
  ],
});
/* Every question on a card answered right, twice over: learnt. */
const LEARNT = Object.fromEntries(TYPES.map((/** @type {string} */ t) => [t, { hist: [1, 1], right: 2, phase: "review", reps: 2, passes: 2 }]));
const heEnding = (/** @type {string} */ person, learnt = false) => /** @type {any} */ ({
  id: `he-${person}`, tags: [], created: 1, lang: "he-IL", kind: "word", category: "ending", person,
  forms: [{ id: `he-${person}`, ar: "־י", en: person, lang: "he-IL", s: learnt ? LEARNT : {} }],
});
const firstList = (/** @type {boolean} */ learnt) => Object.keys(HE_COLS).map((c) => heEnding(c, learnt));

test("Hebrew: the plural-noun list waits while the first list is being learnt", () => {
  const items = [heNoun("sefer", "ספר", true), heNoun("bayit", "בית", true), ...firstList(false), heEnding("pl_me")];
  const quiet = quietUnits(items, he);
  assert.ok(!quiet.has("he-me"), "the first list's singular ending is asked");
  assert.ok(quiet.has("he-pl_me"), "the plural-noun list's ending card waits");
  assert.ok(quiet.has("sefer-pl-me"), "and so do the endings on the plural word");
  for (const col of LATER) assert.ok(quiet.has(`he-${col}`), `the first list's ${col} waits for the singular ones`);
});

test("Hebrew: once the first list is learnt through, the plural-noun list opens the same way", () => {
  const items = [heNoun("sefer", "ספר", true, true), heNoun("bayit", "בית", true, true), ...firstList(true), heEnding("pl_me"), heEnding("pl_us")];
  const quiet = quietUnits(items, he);
  assert.ok(!quiet.has("sefer-pl-me"), "a plural word's endings are there to be looked at first");
  assert.ok(!quiet.has("bayit-pl-me"), "on each chosen word");
  assert.ok(quiet.has("he-pl_me"), "the list's ending card waits for that first look, as the first list's did");
  assert.ok(quiet.has("he-pl_us"), "its plural endings wait their turn");
  assert.ok(quiet.has("sefer-pl-us"), "a plural ending on a plural word waits");
});
