// @ts-check
/*
 * Who a written sentence is said to (0.891): the teacher's pick, or what
 * the sentence says itself, and nothing where neither settles it.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { asksListener, heldPersons, listenersOf, saidToLine } from "../src/said-to.ts";
import { KIND_COUNTS, LANGUAGES, otherFormNote } from "../src/languages.ts";
import { fillText } from "../src/variables.ts";

const like = [
  { ar: "بِتْحِبّ", row: "present", col: "you-m" },
  { ar: "بِتْحِبّي", row: "present", col: "you-f" },
  { ar: "بِتحِبّو", row: "present", col: "you-pl" },
  { ar: "بِتْحِبّ", row: "present", col: "she" },
];
/** @param {string} ar @param {string} en @param {any} [more] */
const line = (ar, en, more = {}) =>
  saidToLine({ ar, en, lang: LANGUAGES[more.id || "ar-PS"], words: more.words || {}, verbs: more.verbs || like, picked: more.picked });

test("read off the verb, where it is on a card", () => {
  assert.equal(line("بتحبوا الجبنة؟", "Do you like cheese?"), "Said to several people");
  assert.equal(line("بتحبي الجبنة؟", "Do you like cheese?"), "Said to a woman");
  assert.equal(line("بتحب الجبنة؟", "Do you like cheese?"), "Said to a man");
  assert.equal(line("بتحبوا الجبنة؟", "Do you like cheese?", { verbs: [] }), "", "the verb is on no card");
});

test("or off the pronoun in it", () => {
  assert.equal(line("إنتو من وين؟", "Where are you from?", { verbs: [] }), "Said to several people");
});

test("silent where it is not needed or not clear", () => {
  assert.equal(line("بتحبوا الجبنة؟", "Do you all like cheese?"), "", "the English says it");
  assert.equal(line("بتحبوا الجبنة؟", "They like cheese"), "", "nobody is spoken to");
  assert.equal(line("بتحب الجبنة وبتحبك", "She likes cheese and you"), "", "the verb may be hers");
  assert.equal(line("بتحبوا مي؟ بتحبي قهوة؟", "Do you like water? Do you like coffee?"), "", "two people");
  assert.equal(asksListener("Is this yours?"), true);
  assert.equal(asksListener("Hello, y'all"), false);
});

test("the teacher's pick comes first", () => {
  assert.equal(line("بتحبوا الجبنة؟", "Do you like cheese?", { picked: "you-f" }), "Said to a woman");
  assert.equal(line("شكرا", "Thank you", { picked: "you-pl", verbs: [] }), "Said to several people");
  assert.equal(line("بتحبوا الجبنة؟", "Do you like cheese?", { picked: "nobody" }), "Said to several people");
});

test("nothing in a language whose verbs do not change", () => {
  assert.deepEqual(listenersOf(LANGUAGES.vi), []);
  assert.equal(line("Bạn thích phô mai không?", "Do you like cheese?", { id: "vi", picked: "you-m" }), "");
  assert.ok(listenersOf(LANGUAGES["he-IL"]).length > 1);
});

test("read from the cards of that language", () => {
  const pronoun = { lang: "ar-PS", category: "pronoun", person: "you-pl", forms: [{ id: "a", ar: "إنتو", en: "you" }] };
  assert.deepEqual(heldPersons([pronoun, { ...pronoun, lang: "he-IL" }], LANGUAGES["ar-PS"]).words, { "you-pl": ["إنتو"] });
});

test("a kind card's reply says both in words", () => {
  assert.equal(KIND_COUNTS.singular, "just one");
  assert.equal(otherFormNote("in general", "just one"), "Nearly. That is the word in general. This asks for just one.");
  assert.equal(otherFormNote("just one", "in general"), "Nearly. That is the word for just one. This asks for the word in general.");
});

test("a value with two meanings stands in a sentence as the first", () => {
  const value = /** @type {any} */ ({ ar: "بحب", en: "like\u001F\nlove" });
  assert.equal(fillText("I {{verb}} bread", { verb: value }, "en"), "I like bread");
  assert.equal(fillText("{{verb}} خبز", { verb: value }, "ar"), "بحب خبز");
});
