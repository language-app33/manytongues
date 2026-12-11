/*
 * Listening to one line of a song (0.848, the owner's 12 to 20).
 *
 * A timed line of a text's song is heard with its words hidden and asked
 * four ways, easiest first: what it means, which line it was, its words
 * put in order, and typed. Held here: only timed lines are asked (16a);
 * the clip runs from a second before the line to the next (15b); the four
 * come in turn (18a); a course without translation leaves out the one
 * that uses English (19a); and a pasted song's meanings are optional
 * there (20a).
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { must, buildOnce } from "./helpers.mjs";

import { dialogNeedMet, wordsOfLine, ORDER_SEP } from "../src/dialogs.ts";
import { offersFor } from "../src/offers.ts";
import { EX, LANGUAGES, HEARD_CHAIN, checkAnswer, heardInTurn, levelOf } from "../src/languages.ts";
import { allowedBy } from "../src/course-practice.ts";
import { lineClip } from "../src/song.ts";
import { canPublish } from "../src/text-cards.ts";

const vi = LANGUAGES["vi"];
const song = { clips: ["a".repeat(64)], name: "song", secs: 60 };

/** @param {[string, string, number[]?][]} said @param {Record<string, any>} [over] @returns {any} */
const text = (said, over = {}) => ({
  id: "T", lang: "vi", kind: "dialog", sceneKind: "text", tags: [], created: 1, song,
  forms: [{ id: "T", ar: "", en: "Morning", lat: "", lang: "vi", s: {} }],
  lines: said.map(([ar, en, at], i) => ({ id: `m${i}`, who: 0, ar, en, lat: "", recs: [], s: {}, ...(at ? { at } : {}) })),
  ...over,
});

const timed = () => text([
  ["Chào buổi sáng quê tôi.", "Good morning, my country.", [3]],
  ["Mặt trời lên trên núi.", "The sun came up over the mountain.", [7.5]],
  ["Tôi đi học.", "", [12]],
  ["Trời mưa.", "It is raining."],
]);

/** @param {any} card */
const placedUnits = (card) => [
  { unit: card.forms[0], isSub: false, scene: { card, at: -1 } },
  ...card.lines.map((/** @type {any} */ unit, /** @type {number} */ at) => ({ unit, isSub: true, scene: { card, at } })),
];

/** The listening questions one line can be asked. @param {any} card @param {number} at */
const heardAt = (card, at) =>
  offersFor({ units: [placedUnits(card)[at + 1]], lang: vi })
    .filter((o) => HEARD_CHAIN.includes(o.type) && o.ready)
    .map((o) => o.type);

test("only a timed line of a song is heard: untimed, or no song, nothing is asked (16a)", () => {
  const card = timed();
  assert.deepEqual(heardAt(card, 0), ["hear2en", "hear2line", "hear2order", "hear2ar"]);
  assert.deepEqual(heardAt(card, 3), [], "the fourth line has no mark");
  assert.deepEqual(heardAt({ ...card, song: undefined }, 0), [], "no song, no listening");
  assert.equal(dialogNeedMet("sung", null, card), true, "the text as a whole has a timed line");
  assert.equal(dialogNeedMet("sung", null, text([["Một hai ba.", "", [1]]])), false, "one line has nothing to be told from");
});

test("a line without a meaning is not asked what it means, and a short line is not put in order", () => {
  const card = timed();
  assert.deepEqual(heardAt(card, 2), ["hear2line", "hear2order", "hear2ar"], "Tôi đi học: no meaning, and three words are enough to order");
  const short = text([["Trời mưa.", "It rains.", [1]], ["Tôi đi học hôm nay.", "I go to school today.", [4]]]);
  assert.deepEqual(heardAt(short, 0), ["hear2en", "hear2line", "hear2ar"], "two words are not put in order");
});

test("the four stand above the line's meaning, easiest first, and come in turn (14a, 18a)", () => {
  assert.deepEqual(HEARD_CHAIN.map(levelOf), [2, 2, 3, 4]);
  assert.ok(levelOf("sen2en") < levelOf("hear2en"), "the meaning is learnt before it is heard");
  for (const t of HEARD_CHAIN) assert.equal(EX[t].bySentence, true, `${t} is asked of each line`);
  const all = ["sen2en", "hear2en", "hear2line", "gap2pick"];
  const solid = new Set(["sen2en"]);
  assert.deepEqual(heardInTurn(all, all, (k) => solid.has(k)), ["sen2en", "hear2en", "gap2pick"], "which line waits for the meaning");
  solid.add("hear2en");
  assert.deepEqual(heardInTurn(all, all, (k) => solid.has(k)), all, "and follows it");
  const noMeaning = ["hear2line", "gap2pick"];
  assert.deepEqual(heardInTurn(noMeaning, noMeaning, () => false), noMeaning, "where there is no meaning question, the climb starts at which line");
});

test("a course without translation leaves out the meaning, and the rest stay (19a)", () => {
  const supported = ["gap2pick", "hear2en", "hear2line", "hear2order", "hear2ar"];
  const none = allowedBy({ mode: "none", off: [] }, supported);
  assert.ok(!none.includes("hear2en"), "no English");
  for (const t of ["hear2line", "hear2order", "hear2ar"]) assert.ok(none.includes(t), `${t} still asked`);
  assert.deepEqual(allowedBy({ mode: "with", off: [] }, supported), supported);
  const custom = allowedBy({ mode: "custom", off: ["hear2ar"] }, supported);
  assert.ok(!custom.includes("hear2ar") && custom.includes("hear2order"), "each kind has its own switch (18a)");
});

test("the clip runs from a second before the line to the next line's start (15b)", () => {
  const lines = [{ at: [3, 40] }, { at: [7.5] }, {}, { at: [12] }];
  assert.deepEqual(lineClip(lines, 0), { from: 2, to: 7.5 }, "a chorus plays its first time");
  assert.deepEqual(lineClip(lines, 1), { from: 6.5, to: 12 });
  assert.deepEqual(lineClip(lines, 3), { from: 11, to: 40 });
  assert.equal(lineClip(lines, 2), null, "untimed");
  assert.deepEqual(lineClip([{ at: [0.4] }], 0), { from: 0, to: null }, "never before the start; the last line plays to the end");
});

test("a heard line is marked: the line chosen, its meaning chosen, its words in order, and typed", async () => {
  const built = await buildOnce(["ArabicTrainer.tsx"]);
  const { installIndexes, resolveQuestion } = await import(path.join(built, "ArabicTrainer.js"));
  const settings = { language: "vi", strict: false, types: {}, kinds: {} };
  const card = timed();
  installIndexes([card], settings);
  /** @param {string} type */
  const ask = (type) => must(resolveQuestion([card], { id: "T", subId: "m1", type }, false, []), type).unit;
  const line = ask("hear2line");
  assert.equal(line.id, "m1", "progress goes to the line");
  assert.equal(line.sentenceAt, 1);
  assert.equal(checkAnswer("Mặt trời lên trên núi.", line, "hear2line", settings).ok, true);
  assert.equal(checkAnswer("Tôi đi học.", line, "hear2line", settings).ok, false);
  const meaning = ask("hear2en");
  assert.equal(checkAnswer("The sun came up over the mountain.", meaning, "hear2en", settings).ok, true);
  assert.equal(checkAnswer("It is raining.", meaning, "hear2en", settings).ok, false);
  const order = ask("hear2order");
  const words = wordsOfLine(order.ar);
  assert.deepEqual(words, ["Mặt", "trời", "lên", "trên", "núi."]);
  assert.equal(checkAnswer(words.join(ORDER_SEP), order, "hear2order", settings).ok, true);
  assert.equal(checkAnswer(words.slice().reverse().join(ORDER_SEP), order, "hear2order", settings).ok, false);
  assert.equal(checkAnswer(words.slice(0, 4).join(ORDER_SEP), order, "hear2order", settings).ok, false, "every word, not some");
  const typed = ask("hear2ar");
  assert.equal(checkAnswer("Mặt trời lên trên núi.", typed, "hear2ar", settings).ok, true);
  assert.equal(checkAnswer("Mặt trời lên", typed, "hear2ar", settings).ok, false);
});

test("a pasted song's meanings are optional in a course without translation (20a)", () => {
  const draft = /** @type {any} */ ({
    name: "Morning", song: null, texts: [], words: [{ id: "w1", ar: "núi", en: "", seen: "núi", lat: "" }],
    lines: [{ id: "l1", ar: "Mặt trời lên trên núi.", en: "", lat: "", holes: [], times: 1 }],
  });
  assert.equal(canPublish(draft, vi), false, "anywhere else a meaning is needed");
  assert.equal(canPublish(draft, vi, true), true, "without translation it is not");
  assert.equal(canPublish({ ...draft, name: "" }, vi, true), false, "a name still is");
});
