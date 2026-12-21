// @ts-check
/*
 * The endings word set (0.851).
 *
 * A teacher writes Arabic's endings once — ـي, ـك, ـها — as cards of their
 * own, and picks words to practise them on. The rules a learner meets them
 * by are in src/endings.ts, read here one at a time: which card is an
 * ending, which words are written, when an ending is learnt, when the
 * plural endings open, whether the first look has happened, and the order
 * the words' endings are met in.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LANGUAGES, attachedOf } from "../src/languages.ts";
import {
  endingLearnt, endingMeaning, endingsWritten, endsInChange, firstLookSeen, hasEndingsSet, introOrder,
  isEndingCard, isEndingsTable, isLater, laterOf, ownCells, pluralOpen, practisesEndings, rightAtThree,
} from "../src/endings.ts";
import { drillFits, drillTable, drillWording } from "../src/verb-drills.ts";
import { EX } from "../src/languages.ts";
import { personsOf } from "../src/verbs.ts";
import { must } from "./helpers.mjs";

const ar = must(LANGUAGES["ar-PS"], "Palestinian Arabic");
const he = must(LANGUAGES["he-IL"], "Hebrew");
const spec = must(attachedOf(ar), "Arabic's attached table");

/* كتاب with its endings written as cells of the attached table. */
const ENDINGS = { me: "كتابي", "you-m": "كتابك", "you-f": "كتابِك", him: "كتابه", her: "كتابها", us: "كتابنا", "you-pl": "كتابكم", them: "كتابهم" };
/** @returns {any} */
const book = (/** @type {Record<string, string>} */ cells = ENDINGS, extra = {}) => ({
  id: "kbook",
  lang: "ar-PS",
  category: "noun",
  forms: [
    { id: "kbook", ar: "كتاب", en: "book" },
    ...Object.entries(cells).map(([col, word]) => ({ id: `kbook-${col}`, ar: word, row: "attached", col })),
  ],
  ...extra,
});

test("Arabic has the endings set and Hebrew does not", () => {
  assert.equal(hasEndingsSet(ar), true);
  assert.equal(hasEndingsSet(he), false);
  assert.equal(isEndingsTable(spec), true);
  assert.equal(isEndingsTable(attachedOf(he)), false);
});

test("an ending is a card of the Ending kind that names its column", () => {
  assert.equal(isEndingCard({ category: "ending", person: "me" }), true);
  assert.equal(isEndingCard({ category: "ending" }), false);
  assert.equal(isEndingCard({ category: "pronoun", person: "i" }), false);
  assert.equal(practisesEndings({ withEndings: true }), true);
  assert.equal(practisesEndings({ withEndings: "yes" }), false);
});

test("the plural endings are the ones that open second", () => {
  assert.deepEqual([...laterOf(spec)], ["us", "you-pl", "you-pl-f", "them", "them-f"]);
  assert.equal(isLater(spec, "them"), true);
  assert.equal(isLater(spec, "me"), false);
});

test("an ending reads as what it owns and who it is: my, me — and her once", () => {
  const p = (/** @type {string} */ id) => must(personsOf(spec).find((x) => x.id === id), id);
  assert.equal(endingMeaning(p("me")), "my, me");
  assert.equal(endingMeaning(p("her")), "her");
});

test("a word's endings are written when every shown column has one", () => {
  assert.equal(ownCells(book(), spec).length, 8);
  assert.equal(endingsWritten(book(), spec), true);
  const { them: _gone, ...fewer } = ENDINGS;
  assert.equal(endingsWritten(book(fewer), spec), false);
  assert.equal(endingsWritten({ id: "x", forms: [{ id: "x", ar: "بيت" }] }, spec), false);
});

test("a word ending in ة is told apart, marks and all", () => {
  assert.equal(endsInChange("مدرسة", spec), true);
  assert.equal(endsInChange("مَدْرَسَةٌ", spec), true);
  assert.equal(endsInChange("كتاب", spec), false);
});

test("right at level three or above: writing it, not only recognising it", () => {
  assert.equal(rightAtThree({ vwho: { right: 3 } }), false);
  assert.equal(rightAtThree({ vshift: { right: 1 } }), true);
  assert.equal(rightAtThree({ vshift: { right: 0, hist: [0, 1] } }), true);
  assert.equal(rightAtThree(null), false);
});

test("an ending is learnt with its card and two words — or as many as there are", () => {
  const right = { vshift: { right: 1 } };
  const cell = (/** @type {string} */ card, s = /** @type {any} */ (right), word = "x") => ({ card, ar: word, s });
  /* Two words or more written: two right. */
  assert.equal(endingLearnt({ learntCard: true, cells: [cell("a"), cell("b", {}), cell("c", {})] }), false);
  assert.equal(endingLearnt({ learntCard: true, cells: [cell("a"), cell("b"), cell("c", {})] }), true);
  /* Its own card learnt, always. */
  assert.equal(endingLearnt({ learntCard: false, cells: [cell("a"), cell("b")] }), false);
  /* One word written: that one. */
  assert.equal(endingLearnt({ learntCard: true, cells: [cell("a", {}), cell("b", right, "")] }), false);
  assert.equal(endingLearnt({ learntCard: true, cells: [cell("a")] }), true);
  /* None: the card alone. */
  assert.equal(endingLearnt({ learntCard: true, cells: [] }), true);
});

test("the plural endings open once every singular one is learnt", () => {
  assert.equal(pluralOpen([{ learnt: true }, { learnt: false }]), false);
  assert.equal(pluralOpen([{ learnt: true }, { learnt: true }]), true);
  assert.equal(pluralOpen([]), true);
});

test("the first look is seen once the pattern has been answered", () => {
  assert.equal(firstLookSeen([{ s: {} }, { s: { vpattern: { right: 0 } } }]), false);
  assert.equal(firstLookSeen([{ s: {} }, { s: { vpattern: { right: 1 } } }]), true);
});

test("endings are met from word to word, least seen first", () => {
  const cells = ["A", "B", "C"].flatMap((card) => ["x", "y"].map((col) => ({ id: `${card}${col}`, card, col })));
  assert.deepEqual(introOrder(cells).map((c) => c.id), ["Ax", "By", "Cx", "Ay", "Bx", "Cy"]);
  /* What has been met keeps its count: with A·x met, B and C come next. */
  const after = introOrder(cells, (c) => c.id === "Ax").map((c) => c.id);
  assert.notEqual(after[0][0], "A");
  assert.equal(after.length, 5);
});

test("the practices on endings: on a chosen word only, and never Fill the row", () => {
  const chosen = book(ENDINGS, { withEndings: true });
  const cell = must(chosen.forms.find((/** @type {any} */ f) => f.id === "kbook-her"), "her");
  assert.equal(drillTable(ar, cell), spec);
  for (const type of ["vpattern", "vread", "vwho", "vshift"]) assert.equal(drillFits(chosen, cell, type, ar), true, type);
  assert.equal(drillFits(chosen, cell, "vrow", ar), false);
  /* A word nobody chose: none of them. */
  const plain = book();
  const its = must(plain.forms.find((/** @type {any} */ f) => f.id === "kbook-her"), "her");
  for (const type of ["vpattern", "vread", "vwho", "vshift", "vrow"]) assert.equal(drillFits(plain, its, type, ar), false, type);
  /* Hebrew's table offers none. */
  const heCell = /** @type {any} */ ({ id: "h1", ar: "ספרי", row: "attached", col: "me" });
  assert.equal(drillTable(he, heCell), null);
});

test("the practices on endings are named for endings", () => {
  const who = drillWording(EX.vwho, spec, "vwho");
  assert.equal(who.label, "Whose is it?");
  assert.equal(drillWording(EX.vshift, spec, "vshift").instruction, "Now for:");
  assert.equal(drillWording(EX.vpattern, spec, "vpattern").instruction, "See how the ending changes the word");
  /* A verb keeps its own words. */
  assert.equal(drillWording(EX.vwho, null, "vwho"), EX.vwho);
});
