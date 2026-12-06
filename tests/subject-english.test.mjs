/*
 * A verb's English with its subject put back (0.824).
 *
 * بتحب, asked for its meaning, is *she likes* and *you (m) like*. Its
 * boxes said "Likes", and "She likes" and "You like" were marked wrong.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import { checkAnswer } from "../src/languages.ts";
import { withSubject } from "../src/subject-english.ts";
import path from "node:path";
import { buildOnce } from "./helpers.mjs";

/* The trainer is JSX, so it is bundled the way the other tests do. */
const built = await buildOnce(["ArabicTrainer.tsx"]);
const { twinsOf } = await import(path.join(built, "ArabicTrainer.js"));

const PS = { language: "ar-PS" };
/** @param {string} col @param {string} en @param {string} [row] */
const box = (col, en, row = "present") => ({ id: `k-${row}-${col}`, row, col, ar: "بتحب", en });
/** @param {string} typed @param {Record<string, any>} item */
const ok = (typed, item) => checkAnswer(typed, item, "ar2en", PS).ok;

test("the two reports: a subject in front of a box's English is right", () => {
  const you = box("you-m", "Likes");
  const she = box("she", "Likes");
  assert.equal(ok("Likes", she), true);
  assert.equal(ok("She likes", she), true);
  assert.equal(ok("You like", you), true);
  /* Either box answers for the other, as the app marks a word spelt the
     same against every box it reads as. */
  const twins = twinsOf({ unit: you, kin: [she], promptField: "ar", told: false });
  assert.deepEqual(twins.map((/** @type {any} */ t) => t.id), [she.id]);
  assert.equal(ok("She likes", twins[0]), true);
});

test("the wrong person is still wrong", () => {
  const she = box("she", "Likes");
  assert.equal(ok("He likes", she), false);
  assert.equal(ok("I like", she), false);
  assert.equal(ok("They like", she), false);
  /* And the right person with the wrong ending is not let through. */
  assert.equal(ok("You likes", box("you-m", "Likes")), false);
});

test("the verb agrees with the subject, whichever way the box wrote it", () => {
  assert.equal(withSubject("likes", "you-m"), "you like");
  assert.equal(withSubject("like", "she"), "she likes");
  assert.equal(withSubject("watches TV", "i"), "I watch TV");
  assert.equal(withSubject("studies", "they"), "they study");
  assert.equal(withSubject("has a car", "we"), "we have a car");
  assert.equal(withSubject("goes", "he"), "he goes");
  assert.equal(withSubject("is tired", "you-f"), "you are tired");
  assert.equal(withSubject("is tired", "i"), "I am tired");
  assert.equal(withSubject("was there", "they"), "they were there");
  assert.equal(withSubject("liked", "she"), "she liked");
  assert.equal(withSubject("can swim", "she"), "she can swim");
  assert.equal(withSubject("doesn't like", "you-pl"), "you don't like");
});

test("a meaning that names its subject, or is not a verb, is left alone", () => {
  assert.equal(withSubject("she likes", "she"), "");
  assert.equal(withSubject("I like", "i"), "");
  assert.equal(withSubject("to like", "she"), "");
  assert.equal(withSubject("likes", "nobody"), "");
});

test("only on a box of the verb's own table", () => {
  /* A sentence, or a row the verb table does not have, says its own English. */
  assert.equal(ok("She likes", { id: "s", ar: "بتحب", en: "Likes" }), false);
  assert.equal(ok("She likes", box("she", "Likes", "nowhere")), false);
});

test("a box written with its subject is marked as before", () => {
  const she = box("she", "she likes");
  assert.equal(ok("she likes", she), true);
  assert.equal(ok("likes", she), false);
});
