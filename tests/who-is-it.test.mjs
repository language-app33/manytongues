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
const T = await import(path.join(built, "ArabicTrainer.js"));
const { asksWhoItIs, whoIsItWording, pronounLookAlikes } = T;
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

/*
 * "Who is it?" heard (0.853): the recording played, who it is picked from
 * the same four. Only on a pronoun the Pronouns screen wrote.
 */
const { offersFor } = await import("../src/offers.ts");
const { typeOf } = await import("../src/languages.ts");
const REC = [{ id: "r1", label: "", speed: "", mime: "", size: 0, dur: 0 }];
const heard = (/** @type {any} */ card) => ({ ...card, forms: [{ ...card.forms[0], recs: REC }] });

test("a recorded pronoun is asked \"Who is it?\" heard; a recorded noun is not", () => {
  const noun = /** @type {any} */ ({
    id: "n-book", lang: "ar-PS", kind: "word", category: "noun", tags: [], created: 1,
    forms: [{ id: "n-book", ar: "كتاب", en: "book", lat: "", lang: "ar-PS", recs: REC, s: {} }],
  });
  const items = AR.map(heard).concat([noun]);
  T.installIndexes(items, settings, []);
  const asked = (/** @type {any} */ card) => new Set(T.laddered(card.forms[0], settings).map(typeOf));
  assert.ok(asked(items[2]).has("rec2who"), "you (f), recorded");
  assert.ok(asked(items[2]).has("ar2pick"), "beside the read one");
  assert.ok(!asked(noun).has("rec2who"), "a noun is asked Listen → English instead");
  assert.ok(asked(noun).has("rec2en"));
  /* Without a recording it waits for one, as every listening question does. */
  T.installIndexes(AR, settings, []);
  assert.ok(!new Set(T.laddered(AR[2].forms[0], settings).map(typeOf)).has("rec2who"));
});

test("the teacher sees it offered on a pronoun only, waiting for a recording", () => {
  const list = (/** @type {any} */ card, /** @type {any} */ unit) =>
    offersFor({ units: [{ unit, isSub: false, scene: null }], lang: ar, card, matesFor: () => 7 });
  const on = list(AR[2], lead(AR[2])).find((/** @type {any} */ o) => o.type === "rec2who");
  assert.ok(on && !on.ready, "listed, not ready without a recording");
  const ready = list(AR[2], { ...lead(AR[2]), recs: REC }).find((/** @type {any} */ o) => o.type === "rec2who");
  assert.ok(ready && ready.ready);
  const noun = { id: "n", category: "noun" };
  assert.equal(list(noun, { id: "n", ar: "كتاب", en: "book", recs: REC }).some((/** @type {any} */ o) => o.type === "rec2who"), false);
});

test("heard, it is asked as \"Who is it?\", with the pronouns most like it to choose from", () => {
  const spec = exOf("rec2who", ar);
  assert.equal(spec.question, "Who is it?");
  assert.equal(spec.promptField, "audio");
  assert.equal(spec.picks, "meaning");
  /* The same wrong answers the read one offers. */
  const wrong = pronounLookAlikes(lead(AR[2]), AR[2], AR, ar, settings).map((/** @type {any} */ u) => u.ar);
  assert.ok(wrong.includes("إنتَ") && wrong.includes("إنتو"));
});
