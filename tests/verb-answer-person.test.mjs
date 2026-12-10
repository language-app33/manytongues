/*
 * A verb form's English shown with its person (0.842).
 *
 * بيحبو, asked for its meaning and missed, showed "Like" with "they" in
 * green under it. The owner asked for "They like", the green line kept
 * only for what the English does not say, and the same English as the
 * question the other way round.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import { englishSaid, labelBeside, langOf } from "../src/languages.ts";
import { ALT_SEP } from "../src/answers.ts";

const PS = langOf({ language: "ar-PS" });
/** @param {string} col @param {string} en @param {string} [row] */
const box = (col, en, row = "present") => ({ id: `k-${row}-${col}`, row, col, ar: "بيحبو", en });

test("a box's English gets its person in front", () => {
  assert.equal(englishSaid(box("they", "like"), PS), "they like");
  assert.equal(englishSaid(box("she", "Likes"), PS), "she likes");
  assert.equal(englishSaid(box("you-m", "likes"), PS), "you like");
  assert.equal(englishSaid(box("i", "liked", "past"), PS), "I liked");
});

test("English that names its person, or is no verb form, is shown as written", () => {
  assert.equal(englishSaid(box("they", "they like"), PS), "they like");
  assert.equal(englishSaid(box("they", "to like"), PS), "to like");
  assert.equal(englishSaid(box("they", "like", "nowhere"), PS), "like");
  assert.equal(englishSaid({ id: "s", en: "Like" }, PS), "Like");
});

test("every accepted meaning gets the person, one each", () => {
  const two = englishSaid(box("they", ["like", "love"].join(ALT_SEP)), PS);
  assert.match(two, /they like/);
  assert.match(two, /they love/);
});

test("the green line keeps only what the English does not say", () => {
  assert.equal(labelBeside("they", "they like"), "");
  assert.equal(labelBeside("you (masculine)", "you like"), "masculine");
  assert.equal(labelBeside("present · they", "they like"), "present");
  assert.equal(labelBeside("past", "I liked"), "past");
  /* A person the English does not start with stays whole. */
  assert.equal(labelBeside("they", "like"), "they");
  assert.equal(labelBeside("she", "he likes"), "she");
});

test("beside a question that says the bracket itself, the person's name is said", () => {
  assert.equal(labelBeside("you (masculine)", "you (m) like"), "");
  assert.equal(labelBeside("present · you (masculine)", "you (m) like"), "present");
});
