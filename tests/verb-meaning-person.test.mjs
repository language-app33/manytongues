// @ts-check
/*
 * A verb's form, out of its table, says who it is about.
 *
 * بتقدري was offered as "Can" beside "Have to", "Likes" and "Like": the
 * table it sits in says *you (f)*, and a tile on its own said nobody
 * (reported, 0.825). So wherever a question puts a verb form's meaning up,
 * the person goes in front of it, with the table's bracket where English
 * has one word for several persons.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { buildOnce } from "./helpers.mjs";

const here = path.dirname(new URL(import.meta.url).pathname);
const built = await buildOnce(["ArabicTrainer.tsx"]);
const { installIndexes, resolveQuestion } = await import(path.join(built, "ArabicTrainer.js"));
const { meaningOfCell } = await import(path.join(here, "..", "src", "verb-drills.ts"));
const { LANGUAGES } = await import(path.join(here, "..", "src", "languages.ts"));

const AR = LANGUAGES["ar-PS"];
const cell = (/** @type {string} */ id, /** @type {string} */ col, /** @type {string} */ ar, /** @type {string} */ en, row = "present") =>
  ({ id, ar, en, lat: id, row, col, clips: [], s: {} });

const canVerb = {
  id: "kcan", lang: "ar-PS", category: "verb", name: "to be able to", tags: ["Deck"], created: 1,
  ar: "قدر", en: "to be able to", lat: "qidir",
  subs: [
    cell("c-i", "i", "بقدر", "can"),
    cell("c-you-m", "you-m", "بتقدر", "can"),
    cell("c-you-f", "you-f", "بتقدري", "Can"),
    cell("c-he", "he", "بيقدر", "can"),
    cell("c-we", "we", "بنقدر", "can"),
    cell("c-you-pl", "you-pl", "بتقدروا", "can"),
  ],
};
const likeVerb = {
  id: "klike", lang: "ar-PS", category: "verb", name: "to like", tags: ["Deck"], created: 1,
  ar: "حب", en: "to like", lat: "habb",
  subs: [
    cell("l-i", "i", "بحب", "likes"),
    cell("l-he", "he", "بيحب", "Likes"),
    cell("l-you-f", "you-f", "بتحبي", "you like"),
    cell("l-she", "she", "بتحب", "she likes"),
  ],
};
const word = { id: "kbook", lang: "ar-PS", tags: ["Deck"], created: 1, ar: "كتاب", en: "book", lat: "kitaab" };

const sub = (/** @type {any} */ card, /** @type {string} */ id) => card.subs.find((/** @type {any} */ s) => s.id === id);
const said = (/** @type {any} */ card, /** @type {string} */ id) => meaningOfCell(sub(card, id), card, AR);

test("a bare meaning takes its person, with the table's bracket", () => {
  assert.equal(said(canVerb, "c-you-f"), "you (f) can");
  assert.equal(said(canVerb, "c-you-m"), "you (m) can");
  assert.equal(said(canVerb, "c-you-pl"), "you (pl) can");
  assert.equal(said(canVerb, "c-i"), "I can");
  assert.equal(said(canVerb, "c-we"), "we can");
  assert.equal(said(canVerb, "c-he"), "he can");
});

test("a verb said for he is said for the person it sits under", () => {
  assert.equal(said(likeVerb, "l-i"), "I like");
  assert.equal(said(likeVerb, "l-he"), "he likes");
});

test("a meaning that already says who keeps the teacher's words, with the bracket put in", () => {
  assert.equal(said(likeVerb, "l-you-f"), "you (f) like");
  assert.equal(said(likeVerb, "l-she"), "she likes");
});

test("anything that is not a verb's form is left as written", () => {
  assert.equal(meaningOfCell(word, word, AR), "book");
  assert.equal(meaningOfCell(canVerb, canVerb, AR), "to be able to");
});

test("choose the meaning puts the form up with its person", () => {
  const items = [canVerb, likeVerb, word];
  installIndexes(items, { language: "ar-PS" }, []);
  const r = resolveQuestion(items, { id: "kcan", subId: "c-you-f", type: "ar2pick" }, false, []);
  assert.ok(r, "the question resolves");
  assert.equal(r.unit.ar, "بتقدري");
  assert.equal(r.unit.en, "you (f) can");
  /* The card itself is not rewritten. */
  assert.equal(sub(canVerb, "c-you-f").en, "Can");
});

test("so does choose the word, where the meaning is the question", () => {
  const items = [canVerb, likeVerb, word];
  installIndexes(items, { language: "ar-PS" }, []);
  const r = resolveQuestion(items, { id: "klike", subId: "l-i", type: "en2pick" }, false, []);
  assert.ok(r, "the question resolves");
  assert.equal(r.unit.en, "I like");
});
