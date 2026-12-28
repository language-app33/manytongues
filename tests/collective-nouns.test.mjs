// @ts-check
/*
 * Grapes and a grape on one card (0.888): عنب, the word for the kind, beside
 * عنبة, the word for one of it.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

import { EX, LANGUAGES, askLabel, lentLabel, normDimValue, GRAMMAR, pictureLabel, verbOf } from "../src/languages.ts";
import { readNounCard } from "../src/numbers/nouns.ts";
import { agreementOf } from "../src/languages.ts";
import { lentBy, nounNumberOf } from "../src/variables.ts";
import { personFor } from "../src/verbs.ts";
import { buildOnce, must } from "./helpers.mjs";

const { cardToItem, foldCourses } = await import(path.join(await buildOnce(["shared.tsx"]), "shared.js"));
const { changeNounKind, initialForms, kindGender, leadWith, nounBoxes, nounKindOf, nounKindsOf, nounLayoutOf, placeNounForms, stampNounForms } =
  await import(path.join(await buildOnce(["card-editor.tsx"]), "card-editor.js"));

const ar = LANGUAGES["ar-PS"];
/** @typedef {Record<string, any>} Form */
/** @param {string} word @param {string} en @param {string} number @param {string} [gender] @param {string} [id] @returns {Form} */
const form = (word, en, number, gender = "", id = "") =>
  Object.assign(id ? { id } : {}, { ar: word, en, lat: "", number, gender, human: "thing" });
/** @param {Form[]} forms */
const words = (forms) => forms.map((f) => [f.ar, f.number]);

/** @returns {Form[]} */
const GRAPE = () => [
  form("عنبة", "grape", "singular", "feminine"),
  form("عنبتين", "two grapes", "dual", "feminine", "f2"),
  form("عنبات", "grapes", "plural", "feminine", "f3"),
];
/** A whole card: grapes, a grape, two and several. */
/** @returns {Form[]} */
const GRAPES = () => [form("عنب", "grapes", "general", "masculine"), ...GRAPE().map((f, i) => ({ ...f, id: `f${i + 1}` }))];
/** @param {Form[]} forms */
const cardOf = (forms) => ({ id: "k", lang: "ar-PS", category: "noun", forms });

test("grapes is offered where the language makes one word from the other, and never of a person", () => {
  assert.deepEqual(nounKindsOf(ar, "thing"), ["countable", "collective", "uncountable"]);
  assert.deepEqual(nounKindsOf(ar, "animal"), ["countable", "collective", "uncountable"]);
  assert.deepEqual(nounKindsOf(ar, "person"), ["countable", "uncountable"]);
  assert.deepEqual(nounKindsOf(LANGUAGES["he-IL"], "thing"), ["countable", "uncountable"]);
  assert.equal(nounLayoutOf(LANGUAGES["vi-VN"] || LANGUAGES.vi, "noun", "thing"), "");
});

test("its boxes are In general, One, Two and Several, each with an example", () => {
  const boxes = nounBoxes(ar, "collective");
  assert.deepEqual(boxes.map((/** @type {any} */ b) => b.title), ["In general", "One", "Two", "Several"]);
  assert.ok(boxes.every((/** @type {any} */ b) => /^As in “/.test(b.help)));
  assert.equal(nounBoxes(ar, "single").some((/** @type {any} */ b) => b.number === "general"), false, "never a box on a card like a book");
});

test("a book made grapes keeps its three words as one, two and several", () => {
  const next = changeNounKind("collective", ar, GRAPE(), []);
  assert.equal(nounKindOf(ar, next.forms), "collective", "before a word is typed for the kind");
  const { at, extras } = placeNounForms(next.forms, nounBoxes(ar, "collective"), "collective");
  assert.deepEqual(Object.fromEntries(Object.entries(at).map(([k, i]) => [k, next.forms[i].ar])),
    { general: "", singular: "عنبة", dual: "عنبتين", plural: "عنبات" });
  assert.deepEqual(extras, []);
  assert.equal(next.forms[0].ar, "عنبة", "the word for one leads until there is one for the kind");
  /* And back, with nothing lost. */
  const back = changeNounKind("countable", ar, next.forms, next.cells, next.shelved);
  assert.deepEqual(words(back.forms), words(GRAPE()));
  assert.deepEqual(back.shelved.forms, []);
});

test("a new card made grapes starts with an empty word for the kind", () => {
  const next = changeNounKind("collective", ar, [form("", "", "na")], []);
  assert.deepEqual(words(next.forms), [["", "general"]]);
  const back = changeNounKind("countable", ar, next.forms, next.cells, next.shelved);
  assert.deepEqual(words(back.forms), [["", "singular"]]);
});

test("the word for the kind leads the card once it is written, and each word keeps its endings", () => {
  const next = changeNounKind("collective", ar, GRAPE(), [{ of: "", row: "possessed", col: "my", ar: "عنبتي" }]);
  const typed = next.forms.map((/** @type {Form} */ f) => (f.number === "general" ? { ...f, ar: "عنب", en: "grapes" } : f));
  const led = leadWith(typed, next.cells);
  assert.deepEqual(led.forms.map((/** @type {Form} */ f) => f.ar).sort(), ["عنب", "عنبة", "عنبات", "عنبتين"].sort());
  assert.equal(led.forms[0].ar, "عنب");
  const one = must(led.forms.find((/** @type {Form} */ f) => f.ar === "عنبة"), "the word for one");
  assert.equal(led.cells[0].of, one.id, "my grape is still the end of a grape");
  /* A book again: the word for one leads and the word for the kind waits. */
  const back = changeNounKind("countable", ar, led.forms, led.cells);
  assert.equal(back.forms[0].ar, "عنبة");
  assert.equal(back.cells[0].of, "");
  assert.deepEqual(words(back.shelved.forms), [["عنب", "general"]]);
  const again = changeNounKind("collective", ar, back.forms, back.cells, back.shelved);
  assert.equal(again.forms[0].ar, "عنب", "and comes back with the choice");
  assert.equal(again.forms.length, 4);
});

test("grapes made water keeps the word for the kind and shelves the rest", () => {
  const water = changeNounKind("uncountable", ar, GRAPES(), []);
  assert.deepEqual(words(water.forms), [["عنب", "uncountable"]]);
  assert.equal(water.shelved.forms.length, 3);
  const back = changeNounKind("collective", ar, water.forms, water.cells, water.shelved);
  assert.deepEqual(words(back.forms), words(GRAPES()));
  /* A stored uncountable card made grapes: its word is the kind's. */
  const stored = changeNounKind("collective", ar, [form("خبز", "bread", "uncountable", "masculine")], []);
  assert.deepEqual(words(stored.forms), [["خبز", "general"]]);
  /* One made water from a book and then grapes is still the word for one. */
  const viaWater = changeNounKind("uncountable", ar, GRAPE(), []);
  const grapes = changeNounKind("collective", ar, viaWater.forms, viaWater.cells, viaWater.shelved);
  assert.equal(must(grapes.forms.find((/** @type {Form} */ f) => f.ar === "عنبة"), "one").number, "singular");
});

test("the word for the kind and the word for one have a gender each, which two and several follow", () => {
  const boxes = nounBoxes(ar, "collective");
  const forms = GRAPES().map((f) => (f.number === "dual" || f.number === "plural" ? { ...f, gender: "" } : f));
  const saved = stampNounForms(forms, boxes, "collective", "");
  assert.deepEqual(saved.map((/** @type {Form} */ f) => f.gender), ["masculine", "feminine", "feminine", "feminine"]);
  /* With no word for one, whichever of the others says. */
  const rest = GRAPES().filter((f) => f.number !== "singular");
  assert.equal(kindGender(rest, placeNounForms(rest, boxes, "collective").at, "singular"), "feminine");
});

/* ---- a learner's progress ---- */

const fresh = () => ({});
/** @param {any} card */
const itemOf = (card) => cardToItem(/** @type {any} */ (card), "M", "c", "m", fresh);
/** @param {number} reps */
const answered = (reps) => ({ ar2en: { phase: "review", reps, right: reps, wrong: 0, updated: 1000, hist: [] } });

test("putting the word for the kind in front leaves learners' progress on the words they learnt", () => {
  const had = itemOf(cardOf(GRAPE()));
  had.forms[0].s = answered(7);
  had.forms[2].s = answered(3);

  /* The teacher opens the card, taps Grapes, types عنب and saves. */
  const next = changeNounKind("collective", ar, initialForms(/** @type {any} */ (cardOf(GRAPE())), null), []);
  const led = leadWith(next.forms.map((/** @type {Form} */ f) => (f.number === "general" ? { ...f, ar: "عنب", en: "grapes" } : f)), []);
  const saved = cardOf(led.forms);
  const out = foldCourses([had], [itemOf(saved)], {}).items[0];
  /** @param {any} item @param {string} word */
  const reps = (item, word) => (must(item.forms.find((/** @type {Form} */ f) => f.ar === word), word).s.ar2en || {}).reps || 0;
  assert.equal(out.forms[0].ar, "عنب");
  assert.deepEqual(["عنب", "عنبة", "عنبات"].map((w) => reps(out, w)), [0, 7, 3]);

  /* Opened and saved again, and then made a book again: still each its own. */
  out.forms[0].s = answered(2);
  const reopened = initialForms(/** @type {any} */ (saved), null);
  const still = foldCourses([out], [itemOf(cardOf(reopened))], {}).items[0];
  assert.deepEqual(["عنب", "عنبة", "عنبات"].map((w) => reps(still, w)), [2, 7, 3]);
  const book = changeNounKind("countable", ar, reopened, []);
  const back = foldCourses([still], [itemOf(cardOf(book.forms))], {});
  assert.deepEqual(["عنبة", "عنبات"].map((w) => reps(back.items[0], w)), [7, 3]);
  /* And grapes once more: عنب is given back what was set aside for it. */
  const again = changeNounKind("collective", ar, book.forms, book.cells, book.shelved);
  const last = foldCourses(back.items, [itemOf(cardOf(again.forms))], back.parked).items[0];
  assert.deepEqual(["عنب", "عنبة", "عنبات"].map((w) => reps(last, w)), [2, 7, 3]);
});

test("a word moved to In general keeps its progress, from the front or from behind", () => {
  for (const from of [0, 2]) {
    const had = itemOf(cardOf(GRAPE()));
    had.forms[from].s = answered(5);
    const next = changeNounKind("collective", ar, initialForms(/** @type {any} */ (cardOf(GRAPE())), null), []);
    const word = GRAPE()[from].ar;
    const moved = leadWith(next.forms.filter((/** @type {Form} */ f) => f.ar)
      .map((/** @type {Form} */ f) => (f.ar === word ? { ...f, number: "general" } : f)), []);
    assert.equal(moved.forms[0].ar, word);
    const out = foldCourses([had], [itemOf(cardOf(moved.forms))], {}).items[0];
    assert.equal(out.forms[0].s.ar2en.reps, 5, word);
    assert.ok(out.forms.slice(1).every((/** @type {Form} */ f) => !f.s.ar2en), "and nothing else is given it");
  }
});

/* ---- what learners are asked ---- */

test("questions say in general, just one, two and several on such a card", () => {
  const item = itemOf(cardOf(GRAPES()));
  const said = ["in general", "just one", "two", "several"];
  assert.deepEqual(item.forms.map((/** @type {Form} */ f) => askLabel(f, item, ar)), said);
  assert.deepEqual(item.forms.map((/** @type {Form} */ f) => pictureLabel(f, item, ar)), said);
  /* In a sentence, only where the English is another form's as well. */
  assert.deepEqual(item.forms.map((/** @type {Form} */ f) => lentLabel(f, item, ar)), ["in general", "", "", "several"]);
  /* And a card like a book says what it always did. */
  const book = itemOf(cardOf(GRAPE()));
  assert.deepEqual(book.forms.map((/** @type {Form} */ f) => askLabel(f, book, ar)), ["singular", "dual", "plural"]);
});

test("written in English, heard or read, the general word is named in the question and the others are not", async () => {
  const { kindNamed } = await import(path.join(await buildOnce(["ArabicTrainer.tsx"]), "ArabicTrainer.js"));
  const item = itemOf(cardOf(GRAPES()));
  const asked = (/** @type {string} */ type, /** @type {any} */ card = item) => card.forms.map((/** @type {Form} */ f) => kindNamed(f, card, EX[type]));
  assert.deepEqual(asked("rec2en"), [true, false, false, false]);
  assert.deepEqual(asked("ar2en"), [true, false, false, false]);
  assert.deepEqual(asked("en2ar"), [true, true, false, false], "into the script, the word for one is named as well");
  assert.deepEqual(asked("ar2pick"), [false, false, false, false], "not where the answers are there to choose from");
  assert.deepEqual(asked("rec2en", itemOf(cardOf(GRAPE()))), [false, false, false], "nor on a card like a book");
});

test("the word for the kind is agreed with as a singular of its own gender", () => {
  const adjective = must(agreementOf(ar, "adjective"), "the adjective table");
  const [general, one] = GRAPES();
  assert.equal(must(personFor(adjective, one), "عنبة زاكية").id, must(personFor(adjective, { number: "singular", gender: "feminine", human: "thing" }), "f").id);
  /* The masculine is the adjective's own word, so no column of the table. */
  assert.equal((personFor(adjective, general) || {}).id, (personFor(adjective, { number: "singular", gender: "masculine", human: "thing" }) || {}).id);
  assert.equal(must(personFor(must(verbOf(ar), "verbs"), general), "he").id, "he");
  /* A word for one with no gender said does not borrow the kind's. */
  const unsaid = cardOf(GRAPES().map((f) => (f.number === "general" ? f : { ...f, gender: "" })));
  const lent = lentBy(/** @type {any} */ (unsaid), ["gender"]);
  assert.deepEqual(lent.map((l) => (l.value.grammar || {}).gender || ""), ["masculine", "", "", ""]);
});

test("grapes are, and fish is", () => {
  const card = cardOf(GRAPES());
  assert.equal(nounNumberOf(/** @type {any} */ (card), /** @type {any} */ (card.forms[0])), "plural");
  const fish = cardOf([form("سمك", "fish", "general", "masculine"), form("سمكة", "a fish", "singular", "feminine", "f1")]);
  assert.equal(nounNumberOf(/** @type {any} */ (fish), /** @type {any} */ (fish.forms[0])), "");
});

test("counting uses one, two and several, and never the word for the kind", () => {
  const noun = must(must(readNounCard(cardOf(GRAPES())), "read").noun, "counted");
  assert.deepEqual([noun.sg, noun.dual, noun.pl, noun.gender, noun.en], ["عنبة", "عنبتين", "عنبات", "f", "grape"]);
  const few = must(readNounCard(cardOf(GRAPES().slice(0, 2))), "read");
  assert.deepEqual(few.missing, ["plural"], "without a several it is not counted");
  assert.equal(readNounCard(cardOf(GRAPES().slice(0, 1))), null, "nor is anything missing from the word for the kind alone");
});

test("a file may call it general, in general or collective", () => {
  for (const said of ["general", "In general", "collective"]) assert.equal(normDimValue(GRAMMAR.number, said), "general", said);
});
