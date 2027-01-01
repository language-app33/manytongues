/*
 * Fill in cards (0.959): which boxes the picked cards can hold and how many
 * lack each, what one card is asked, and the sentences to read at the end.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { buildOnce } from "./helpers.mjs";
import { LANGUAGES } from "../src/languages.ts";
import { cardSentences } from "../src/review.ts";

const { boxesFor, boxesForNew, canBeAsked, entriesOf, laidOut, partsAsked, readyCard, reviewsFor, sentencesIn } =
  await import(path.join(await buildOnce(["fill-in.ts"]), "fill-in.js"));
const ar = LANGUAGES["ar-PS"];
/** @param {any} x @returns {any} */
const any = (x) => x;
const langOf = () => ar;
const noun = (/** @type {string} */ id, /** @type {any[]} */ more = [], lead = {}) => any({
  id, lang: "ar-PS", category: "noun",
  forms: [{ ar: "كتاب", en: id, lat: "", number: "singular", gender: "masculine", human: "thing", ...lead }, ...more],
});
const plural = { id: "p", ar: "كتب", en: "books", lat: "kutub", number: "plural", gender: "masculine", human: "thing" };
const eat = (/** @type {any} */ more = {}) => any({ id: "eat", lang: "ar-PS", sentence: true, forms: [{ ar: "باكل {{noun}}", en: "I eat {{noun}}", lat: "" }], ...more });
const box = (/** @type {any[]} */ list, /** @type {string} */ id) => list.find((b) => b.id === id);

test("each box says how many of the cards lack it", () => {
  const boxes = boxesFor([noun("a", [], { clips: ["h"] }), noun("b", [plural]), eat()], langOf);
  assert.equal(box(boxes, "ar").missing, 0);
  assert.equal(box(boxes, "lat").missing, 3);
  assert.equal(box(boxes, "rec").of, 2, "a sentence with a blank has no one voice");
  assert.equal(box(boxes, "rec").missing, 1);
  assert.equal(box(boxes, "form:plural").note, "Missing on 1 noun");
  const big = any({ id: "big", lang: "ar-PS", category: "adjective", forms: [{ ar: "كبير", en: "big", lat: "" }] });
  assert.equal(box(boxesFor([noun("a"), big], langOf), "form:plural").note, "Missing on 2 cards", "one tick, whatever kind of word it is of");
  assert.equal(box(boxes, "kind").of, 2, "a sentence is no kind of word");
});

test("a ticked part is asked of every written form, and a form's box opens that form", () => {
  const asked = (/** @type {any} */ card, /** @type {string[]} */ ...ticks) => Object.fromEntries(entriesOf(laidOut(card, ar))
    .map((/** @type {any} */ e) => [e.title, partsAsked(e, new Set(ticks)).join()]).filter((/** @type {any} */ [, p]) => p));
  assert.deepEqual(asked(noun("a", [plural]), "rec"), { Singular: "rec", Plural: "rec" });
  assert.deepEqual(asked(noun("a"), "rec"), { Singular: "rec" });
  assert.deepEqual(asked(noun("a"), "form:plural"), { Plural: "ar,lat,en" });
  assert.deepEqual(asked(noun("a"), "form:plural", "rec"), { Singular: "rec", Plural: "ar,lat,en,rec" });
});

test("a verb is asked its tenses, and a card that can hold none of the ticks is left out", () => {
  const verb = any({ id: "v", lang: "ar-PS", category: "verb", name: "eat", forms: [{ ar: "أكل", en: "he ate", lat: "" }, { id: "c", row: "past", col: "he", ar: "أكل", en: "he ate", lat: "" }] });
  const boxes = boxesFor([verb], langOf);
  assert.ok(boxes.some((/** @type {any} */ b) => b.id.startsWith("form:") && b.missing === 1), "a tense not written");
  assert.equal(box(boxes, "form:past").missing, 0);
  assert.equal(canBeAsked(verb, ar, new Set(["form:plural"])), false);
  assert.equal(canBeAsked(eat(), ar, new Set(["rec"])), false);
  assert.equal(canBeAsked(eat(), ar, new Set(["en"])), true);
});

test("the sentences at the end: all of a picked sentence card's, and of another's only those with a picked word", () => {
  const words = [noun("a"), noun("b", [], { ar: "خبز" })];
  const run = (/** @type {any} */ frame, /** @type {string[]} */ ...picked) => {
    const cards = [...words, frame];
    return reviewsFor(cards, new Map([["eat", cardSentences(frame, cards, ar)]]), new Set(picked));
  };
  const gated = eat({ review: { ok: [], no: [] } });
  assert.equal(sentencesIn(run(gated, "eat")), 2);
  assert.equal(sentencesIn(run(gated, "a")), 1);
  assert.equal(run(gated, "elsewhere").length, 0);
  const key = run(gated, "a")[0].parts[0].list[0].key;
  assert.equal(run(eat({ review: { ok: [key], no: [] } }), "a").length, 0, "one approved does not come back");
  /* Never reviewed: saving any of it hides the rest from students, so all
     of it is read. */
  const old = run(eat(), "a");
  assert.equal(old[0].legacy, true);
  assert.equal(sentencesIn(old), 2);
});

test("a new card is offered the boxes of every kind of word, and waits as a draft with its word alone", () => {
  const blank = any({ id: "", lang: "ar-PS", category: "", forms: [{ ar: "", en: "", lat: "" }] });
  const boxes = boxesForNew(blank, ar);
  assert.equal(box(boxes, "ar"), undefined, "its own word is always asked");
  for (const id of ["lat", "en", "rec", "img", "kind", "description", "groups", "form:plural", "form:past"]) assert.ok(box(boxes, id), id);
  assert.match(box(boxes, "form:plural").note, /Noun.*Adjective/);
  const vi = LANGUAGES.vi;
  const fr = LANGUAGES.fr;
  assert.equal(boxesForNew({ ...blank, lang: "fr" }, fr).some((/** @type {any} */ b) => b.id.startsWith("form:")), false, "a language of plain cards has no other forms");
  assert.equal(box(boxesForNew({ ...blank, lang: "fr" }, fr), "groups"), undefined, "nor sentences to put a group in");
  const ready = (/** @type {any} */ form, lang = ar) => readyCard(any({ forms: [{ ar: "كتاب", ...form }] }), lang);
  assert.equal(ready({}), false);
  for (const form of [{ en: "book" }, { desc: "شيء" }, { images: ["h"] }, { clips: ["h"] }, { slowClips: ["h"] }, { lat: "kitaab" }]) assert.equal(ready(form), true, JSON.stringify(form));
  assert.equal(ready({ ar: " ", en: "book" }), false, "a meaning with no word is no card");
  assert.equal(ready({ lat: "a note" }, vi), false, "a note nobody is asked");
});
