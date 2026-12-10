/*
 * A word card written with or without its article (Release A).
 *
 * A card holds the plain word, كتاب. A learner who writes الكتاب has written
 * the word, with the article a sentence would give it, and is marked right
 * with a line saying how the card has it. The same holds the other way
 * round, for a card a teacher chose to keep with its article. Only on a
 * word card, and only where the answer is typed in the language's script:
 * checkAnswer itself is unchanged, and the trainer asks this as well only
 * of a word.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import { articleAnswer, checkAnswer } from "../src/languages.ts";

const PS = { language: "ar-PS" };
/** @param {string} ar @param {string} en @param {string} [lat] */
const card = (ar, en, lat = "") => ({ id: "c", ar, en, lat });

test("the word with the article, for a card without it, is right with a note", () => {
  assert.deepEqual(articleAnswer("الكتاب", card("كتاب", "book", "kitaab"), "en2ar", PS), {
    ok: true,
    reason: "article",
    shown: "كتاب",
  });
});

test("the word without the article, for a card with it, is right too", () => {
  const r = articleAnswer("كتاب", card("الكتاب", "the book"), "en2ar", PS);
  assert.equal(r && r.ok, true);
  assert.equal(r && r.shown, "الكتاب");
});

test("nothing to forgive, another word, or two words: not this", () => {
  assert.equal(articleAnswer("كتاب", card("كتاب", "book"), "en2ar", PS), null);
  assert.equal(articleAnswer("القلم", card("كتاب", "book"), "en2ar", PS), null);
  assert.equal(articleAnswer("الكتاب", card("كتاب كبير", "a big book"), "en2ar", PS), null);
  assert.equal(articleAnswer("في الكتاب", card("كتاب", "book"), "en2ar", PS), null);
});

test("only where the answer is typed in the script, and only in a language with an article", () => {
  assert.equal(articleAnswer("الكتاب", card("كتاب", "book"), "ar2en", PS), null);
  assert.equal(articleAnswer("sách", card("sách", "book"), "en2ar", { language: "vi" }), null);
});

test("Hebrew: the word with ה for a card without it is right", () => {
  const r = articleAnswer("הספר", card("ספר", "book"), "en2ar", { language: "he-IL" });
  assert.equal(r && r.ok, true);
  assert.equal(r && r.reason, "article");
});

test("checkAnswer itself still marks the article as wrong", () => {
  assert.equal(checkAnswer("الكتاب", card("كتاب", "book", "kitaab"), "en2ar", PS).ok, false);
});
