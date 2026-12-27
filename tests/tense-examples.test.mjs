/*
 * The examples a verb's present, past and command are practised in (0.872):
 * written once for one person, read back for every other, with the pronoun
 * always written and one blank allowed beside the verb.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { must } from "./helpers.mjs";

import { ALT_SEP } from "../src/answers.ts";
import { LANGUAGES } from "../src/languages.ts";
import {
  blankFits, extraBlank, filledTense, pronounWordsOf, readTenseExample, rowCells, tenseExampleRows, tenseExamplesOf,
  tenseOthers, tenseSentence,
} from "../src/tense-examples.ts";
import { finishedWithoutExamples, skillTableOf, tenseIdOf, withTenses } from "../src/tense-skills.ts";
import { buildContextIndex, withWordIn } from "../src/context-index.ts";
import { canAsk } from "../src/offers.ts";
import { verbAfterSubject } from "../src/subject-english.ts";
import { renamedIn } from "../src/variables.ts";

/** @typedef {any} Any */

const ar = LANGUAGES["ar-PS"];
const he = LANGUAGES["he-IL"];
const spec = must(skillTableOf(ar), "Arabic's verb table");
const heSpec = must(skillTableOf(he), "Hebrew's verb table");

/** @param {string} row @param {string} col @param {string} word @param {string} en @param {string} [lat] */
const cell = (row, col, word, en, lat = "") => ({ id: `w-${row}-${col}`, ar: word, en, lat, row, col, s: {} });
/** @type {Any} */
const write = {
  id: "w", lang: "ar-PS", category: "verb", name: "to write", tags: [], created: 1,
  forms: [
    { id: "w", ar: "كتب", en: "he wrote", lat: "katab" },
    cell("present", "i", "بكتب", `I write${ALT_SEP}I am writing`, "baktob"),
    cell("present", "you-m", "بتكتب", `you (m) write${ALT_SEP}you (m) are writing`, "btoktob"),
    cell("present", "he", "بيكتب", `he writes${ALT_SEP}he is writing`, "byoktob"),
    cell("present", "she", "بتكتب", `she writes${ALT_SEP}she is writing`, "btoktob"),
    cell("present", "they", "بيكتبوا", "", "byoktobu"),
    cell("past", "he", "كتب", "he wrote", "katab"),
    cell("past", "she", "كتبت", "wrote", "katbat"),
    cell("command", "you-m", "اكتب", "write!", "oktob"),
    cell("command", "you-f", "اكتبي", "write! (to a woman)", "oktobi"),
  ],
};
const pronounCards = [["i", "أنا", "ana"], ["you-m", "إنت", "inta"], ["you-f", "إنتي", "inti"], ["he", "هو", "huwwe"], ["she", "هي", "hiyye"], ["they", "هم", "humme"]]
  .map(([person, word, lat]) => ({ id: `p-${person}`, lang: "ar-PS", category: "pronoun", person, tags: [], forms: [{ id: `p-${person}`, ar: word, en: person, lat, s: {} }] }));
const pronouns = pronounWordsOf(pronounCards);
const present = rowCells(write, "present", spec);

/** @param {Any} said @param {string} [row] */
const read = (said, row = "present") => readTenseExample(said, row, rowCells(write, row, spec), spec, pronouns);

test("the rows that take examples are those not practised in the subjunctive's", () => {
  assert.deepEqual(tenseExampleRows(spec), ["present", "past", "command"]);
  assert.deepEqual(tenseExampleRows(heSpec), ["present", "past", "future", "command"]);
  assert.deepEqual(tenseExampleRows(null), []);
});

test("a sentence for one person is read, and written out for the others", () => {
  const got = read({ ar: "هي بتكتب رسالة", lat: "hiyye btoktob risale", en: "She writes a letter" });
  assert.equal(got.trouble, "");
  const ex = must(got.ok, "read");
  assert.deepEqual(ex, {
    row: "present", ar: "{{pronoun}} {{verb}} رسالة", lat: "{{pronoun}} {{verb}} risale", en: "{{verb-who}} {{verb}} a letter", as: "she",
  });
  assert.deepEqual(tenseSentence(ex, present, spec, pronouns), { ar: "هي بتكتب رسالة", lat: "hiyye btoktob risale", en: "She writes a letter" });
  assert.deepEqual(tenseOthers(ex, present, spec, pronouns, 9).map((o) => `${o.ar} — ${o.en}`), [
    "أنا بكتب رسالة — I write a letter",
    "إنت بتكتب رسالة — You (m) write a letter",
    "هو بيكتب رسالة — He writes a letter",
    "هم بيكتبوا رسالة — They write a letter",
  ], "and a form with no English of its own says it as the others do");
});

test("the pronoun is put in where the teacher left it out, before the verb", () => {
  assert.equal(must(read({ ar: "كل يوم بيكتب رسالة", en: "Every day he writes a letter" }).ok, "read").ar, "كل يوم {{pronoun}} {{verb}} رسالة");
  assert.equal(filledTense(present[0], must(read({ ar: "كل يوم بيكتب رسالة", en: "Every day he writes a letter" }).ok, "read"), present, spec, pronouns)?.en, "Every day I write a letter");
  assert.match(read({ ar: "أنا بتكتب رسالة", en: "She writes a letter" }).trouble, /says “أنا”/);
});

test("the other way the table says the English is kept for every person", () => {
  const ex = must(read({ ar: "بيكتب رسالة", en: "He is writing a letter" }).ok, "read");
  assert.equal(ex.alt, 1);
  assert.equal(filledTense(present[0], ex, present, spec, pronouns)?.en, "I am writing a letter");
});

test("a past written without its person is read, and never given an s", () => {
  const past = rowCells(write, "past", spec);
  const ex = must(read({ ar: "كتبت رسالة مبارح", en: "She wrote a letter yesterday" }, "past").ok, "read");
  assert.equal(filledTense(past[0], ex, past, spec, pronouns)?.en, "He wrote a letter yesterday");
  assert.equal(verbAfterSubject("wrote", "he", false), "wrote");
  assert.equal(verbAfterSubject("write", "she", true), "writes");
  assert.equal(verbAfterSubject("were tired", "i", false), "was tired");
  assert.equal(verbAfterSubject("you (f) write", "you-f", true), "write");
});

test("a command names nobody in the script, and says whom it is to in English", () => {
  const cells = rowCells(write, "command", spec);
  const ex = must(read({ ar: "اكتب رسالة!", en: "Write a letter!" }, "command").ok, "read");
  assert.equal(ex.ar, "{{verb}} رسالة!");
  assert.deepEqual(cells.map((c) => filledTense(c, ex, cells, spec, pronouns)).map((f) => `${f?.ar} ${f?.en}`), [
    "اكتب رسالة! You (m): write a letter!", "اكتبي رسالة! You (f): write a letter!",
  ]);
  /* Read back as shown, it is the same example. */
  const again = read({ ar: "اكتبي رسالة!", en: "You (f): write a letter!" }, "command").ok;
  assert.equal(again && again.en, ex.en);
});

test("what cannot be read is said in words", () => {
  assert.match(read({ ar: "رسالة", en: "She writes a letter" }).trouble, /one of the forms above/);
  assert.match(read({ ar: "بتكتب رسالة", en: "" }).trouble, /in English/);
  assert.match(read({ ar: "بتكتب رسالة", en: "They write a letter" }).trouble, /says “They”/);
  assert.match(read({ ar: "بتكتب رسالة", en: "Writes a letter" }).trouble, /Say who/);
  assert.match(read({ ar: "بتكتب رسالة", en: "She scribbles a letter" }).trouble, /“writes” or “is writing”/);
  assert.match(readTenseExample({ ar: "بتكتب رسالة", en: "She writes a letter" }, "present", present, spec, {}).trouble, /Pronouns screen/);
  assert.equal(read({ ar: "", en: "" }).trouble, "", "nothing written is nothing wrong");
});

test("one blank may stand beside the verb, for a thing or a place", () => {
  const got = read({ ar: "هي بتكتب {{thing}}", en: "She writes a {{thing}}" });
  assert.equal(extraBlank(must(got.ok, "read")), "thing");
  assert.match(read({ ar: "هي بتكتب {{thing}}", en: "She writes a letter" }).trouble, /in the English too/);
  assert.match(read({ ar: "هي بتكتب {{thing}} في {{place}}", en: "She writes a {{thing}} in {{place}}" }).trouble, /one blank/);
  for (const no of ["verb", "pronoun", "pronoun-is", "adjective", "word", "number", "count-1-10"]) assert.equal(blankFits(no), false, no);
  assert.equal(blankFits("noun"), true);
  const card = { ...write, tenseExamples: [must(got.ok, "read")] };
  assert.equal(must(/** @type {Any} */ (renamedIn(card, "thing", "letters")), "renamed").tenseExamples[0].en, "{{verb-who}} {{verb}} a {{letters}}");
});

test("Hebrew's two ways of saying I are told apart", () => {
  const cells = [cell("present", "i", "כותב", "I write"), cell("present", "i-f", "כותבת", "I write"), cell("present", "she", "כותבת", "she writes")];
  const said = { i: { ar: "אני", lat: "" }, she: { ar: "היא", lat: "" } };
  const ex = must(readTenseExample({ ar: "אני כותבת מכתב", en: "I (f) write a letter" }, "present", cells, heSpec, said, "Hebrew").ok, "read");
  assert.equal(ex.as, "i-f");
  assert.deepEqual(cells.map((c) => filledTense(c, ex, cells, heSpec, said)).map((f) => `${f?.ar} ${f?.en}`), [
    "אני כותב מכתב I (m) write a letter", "אני כותבת מכתב I (f) write a letter", "היא כותבת מכתב She writes a letter",
  ]);
});

test("three a tense are kept, and nothing that is not one", () => {
  const ex = { row: "past", ar: "{{verb}}", en: "x" };
  assert.equal(tenseExamplesOf({ tenseExamples: [ex, ex, ex, ex, { ...ex, row: "present" }, null, { ar: "x", en: "y" }] }).length, 4);
  assert.deepEqual(tenseExamplesOf({ tenseExamples: "no" }), []);
});

/* ---- where they are asked ---- */

const plainEx = { row: "present", ar: "{{pronoun}} {{verb}} رسالة", en: "{{verb-who}} {{verb}} a letter", as: "she" };
const thingEx = { row: "present", ar: "بالبيت {{pronoun}} {{verb}} {{thing}}", en: "At home {{verb-who}} {{verb}} a {{thing}}", as: "she" };

test("each person is met in every example, and a tense with none is asked as before", () => {
  const index = buildContextIndex(/** @type {Any} */ ([{ ...write, tenseExamples: [plainEx, thingEx] }, ...pronounCards]), ar);
  const she = index.get("w-present-she") || [];
  assert.equal(she.length, 2);
  const plain = must(she.find((c) => c.id === "w~present0"), "the plain one");
  assert.deepEqual([plain.ar, plain.en, plain.slot, plain.span], ["هي بتكتب رسالة", "She writes a letter", 1, 1]);
  assert.equal(index.get("w-past-she"), undefined);
  const unit = /** @type {Any} */ (write.forms[4]);
  assert.equal(canAsk({ unit, scene: null, contexts: she, mates: 9 }, "ex2en", ar), true);
  assert.equal(canAsk({ unit, scene: null, contexts: [], mates: 9 }, "ex2en", ar), false);
  assert.equal(canAsk({ unit, scene: null, contexts: she, mates: 9 }, "ar2en", ar), true, "and the form is still asked as a word");
});

test("a blank is filled with a word, and the gap stays on the verb", () => {
  const index = buildContextIndex(/** @type {Any} */ ([{ ...write, tenseExamples: [thingEx] }, ...pronounCards]), ar);
  const c = must((index.get("w-present-she") || [])[0], "context");
  const got = must(withWordIn(c, /** @type {Any} */ ({ id: "k", ar: `كتاب${ALT_SEP}كتب`, en: `book${ALT_SEP}a volume`, lat: "" }), ar), "filled");
  assert.deepEqual([got.id, got.ar, got.en, got.slot], ["w~present0~k", "بالبيت هي بتكتب كتاب", "At home she writes a book", 2]);
  const he = must((index.get("w-present-he") || [])[0], "his");
  assert.equal(must(withWordIn(he, /** @type {Any} */ ({ id: "k", ar: "كتاب", en: "book", lat: "" }), ar), "his filled").id, got.id, "the same sentence for another person has the same id");
});

test("a tense finished before it had examples is left finished", () => {
  const card = /** @type {Any} */ (withTenses({ ...write, tenseExamples: [plainEx] }, ar));
  const done = { phase: "review", right: 2, reps: 2, hist: [1, 1], interval: 9 };
  /** @param {Any} from @param {Any} s @param {Any} [own] */
  const withStates = (from, s, own) => ({ ...from, forms: from.forms.map((/** @type {Any} */ f) => (f.row === "present" ? { ...f, s } : f.id === tenseIdOf("w", "present") ? { ...f, s: { ...f.s, ...own } } : f)) });
  assert.equal(finishedWithoutExamples(card, spec, "present", ar), false, "new");
  assert.equal(finishedWithoutExamples(withStates(card, { ar2en: done }), spec, "present", ar), false, "still being learnt");
  const finished = withStates(card, { en2ar: done });
  assert.equal(finishedWithoutExamples(finished, spec, "present", ar), true);
  assert.equal(buildContextIndex([finished, .../** @type {Any} */ (pronounCards)], ar).get("w-present-she"), undefined);
  assert.equal(finishedWithoutExamples(withStates(card, { en2ar: done }, { ex2en: done }), spec, "present", ar), false, "learnt with its examples, it keeps them");
});
