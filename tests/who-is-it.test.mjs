// @ts-check
/*
 * "Who is it?" (0.852, the owner's 29a): a pronoun the Pronouns screen
 * wrote is asked its choose-the-meaning question as who it is, and the
 * wrong answers are the other pronouns most like it in writing.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { buildOnce } from "./helpers.mjs";

const built = await buildOnce(["ArabicTrainer.tsx"]);
const { asksWhoItIs, whoIsItWording, pronounLookAlikes } = await import(path.join(built, "ArabicTrainer.js"));
const { LANGUAGES, exOf } = await import("../src/languages.ts");
const ar = LANGUAGES["ar-PS"];
const he = LANGUAGES["he-IL"];
const vi = LANGUAGES.vi;

/** A pronoun card as the Pronouns screen writes it. */
const pronoun = (/** @type {string} */ lang, /** @type {string} */ person, /** @type {string} */ word, /** @type {string} */ en) => /** @type {any} */ ({
  id: `p-${lang}-${person}`, lang, kind: "word", category: "pronoun", person, tags: [], created: 1,
  forms: [{ id: `p-${lang}-${person}`, ar: word, en, lat: "", lang, s: {} }],
});
const AR = [
  pronoun("ar-PS", "i", "أنا", "I"),
  pronoun("ar-PS", "you-m", "إنتَ", "you (m)"),
  pronoun("ar-PS", "you-f", "إنتِ", "you (f)"),
  pronoun("ar-PS", "he", "هو", "he"),
  pronoun("ar-PS", "she", "هي", "she"),
  pronoun("ar-PS", "we", "إحنا", "we"),
  pronoun("ar-PS", "you-pl", "إنتو", "you (pl)"),
  pronoun("ar-PS", "they", "هم", "they"),
];
const settings = { language: "ar-PS" };
const lead = (/** @type {any} */ card) => card.forms[0];

test("a pronoun from the Pronouns screen is asked who it is; any other word is not", () => {
  assert.equal(asksWhoItIs(AR[2], ar), true);
  assert.equal(asksWhoItIs(pronoun("he-IL", "they-f", "הן", "they (f)"), he), true);
  assert.equal(asksWhoItIs({ id: "n", category: "noun", person: "i" }, ar), false);
  assert.equal(asksWhoItIs({ id: "p", category: "pronoun" }, ar), false);
  /* Vietnamese has no verb table for a pronoun to be a column of. */
  assert.equal(asksWhoItIs({ id: "v", category: "pronoun", person: "i" }, vi), false);
});

test("the choose-the-meaning question on a pronoun reads \"Who is it?\"", () => {
  const pick = exOf("ar2pick", ar);
  const asked = whoIsItWording(pick, AR[2], ar, "ar2pick");
  assert.equal(asked.question, "Who is it?");
  assert.equal(asked.instruction, "Who is it?");
  assert.equal(asked.picks, "meaning");
  /* Another question on it, or the same one on another word, keeps its words. */
  assert.equal(whoIsItWording(exOf("ar2en", ar), AR[2], ar, "ar2en"), exOf("ar2en", ar));
  assert.equal(whoIsItWording(pick, { id: "n", category: "noun" }, ar, "ar2pick"), pick);
});

test("the wrong answers are the other pronouns most like it", () => {
  const you = AR[2];
  const wrong = pronounLookAlikes(lead(you), you, AR, ar, settings);
  assert.equal(wrong.length, 3);
  const words = wrong.map((/** @type {any} */ u) => u.ar);
  assert.ok(words.includes("إنتَ") && words.includes("إنتو"), words.join(" "));
  assert.ok(!words.includes("إنتِ"), "never itself");
});

test("never a pronoun spelt the same, nor a column that is not shown", () => {
  /* Hebrew's אתה / את told apart, and a teacher's two spellings of one word. */
  const he1 = [
    pronoun("he-IL", "you-m", "אתה", "you (m)"),
    pronoun("he-IL", "you-f", "את", "you (f)"),
    pronoun("he-IL", "she", "היא", "she"),
    pronoun("he-IL", "he", "הוא", "he"),
    pronoun("he-IL", "they-f", "הן", "they (f)"),
    pronoun("he-IL", "they", "הם", "they (m)"),
  ];
  const same = pronoun("he-IL", "we", "את", "we");
  const wrong = pronounLookAlikes(lead(he1[1]), he1[1], he1.concat([same]), he, { language: "he-IL" });
  assert.ok(!wrong.some((/** @type {any} */ u) => u.ar === "את"), "one spelt the same would be a second right answer");
  /* Arabic's women-only plural is off until the tick is on. */
  const offCol = pronoun("ar-PS", "they-f", "هن", "they (f)");
  const ar2 = pronounLookAlikes(lead(AR[7]), AR[7], AR.concat([offCol]), ar, settings);
  assert.ok(!ar2.some((/** @type {any} */ u) => u.ar === "هن"));
});

/*
 * Pronouns singular first (0.852, the owner's 30a).
 */
const { quietUnits } = await import(path.join(built, "ArabicTrainer.js"));
const { TYPES } = await import("../src/languages.ts");
const LEARNT = Object.fromEntries(TYPES.map((/** @type {string} */ t) => [t, { hist: [1, 1], right: 2, phase: "review", reps: 2, passes: 2 }]));
const learnt = (/** @type {any} */ card) => ({ ...card, forms: [{ ...card.forms[0], s: LEARNT }] });
const PLURAL = ["p-ar-PS-we", "p-ar-PS-you-pl", "p-ar-PS-they"];

test("the plural pronouns wait while a singular one is not yet learnt", () => {
  const quiet = quietUnits(AR, settings);
  for (const id of PLURAL) assert.ok(quiet.has(id), id);
  assert.ok(!quiet.has("p-ar-PS-she"), "a singular pronoun is asked");
  /* All but one singular learnt: still waiting. */
  const most = AR.map((c, i) => (i < 4 ? learnt(c) : c));
  assert.ok(quietUnits(most, settings).has("p-ar-PS-we"));
});

test("once every singular pronoun is learnt, the plural ones open", () => {
  const all = AR.map((c, i) => (i < 5 ? learnt(c) : c));
  const quiet = quietUnits(all, settings);
  for (const id of PLURAL) assert.ok(!quiet.has(id), id);
});

test("a plural pronoun already met stays open, and with no singular one nothing waits", () => {
  const met = AR.map((c) => (c.person === "we" ? { ...c, forms: [{ ...c.forms[0], s: { ar2pick: { hist: [1], right: 1, phase: "learning", reps: 1 } } }] } : c));
  const quiet = quietUnits(met, settings);
  assert.ok(!quiet.has("p-ar-PS-we"), "started on, so kept");
  assert.ok(quiet.has("p-ar-PS-they"));
  const onlyPlural = AR.filter((c) => ["we", "you-pl", "they"].includes(c.person));
  const none = quietUnits(onlyPlural, settings);
  for (const id of PLURAL) assert.ok(!none.has(id), id);
});
