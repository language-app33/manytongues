/*
 * The whole text with holes (Release C): the words a text's teacher chose
 * to hide, which of them each round hides (a third, two thirds, then all,
 * each round holding the one before), the text drawn with them numbered,
 * and how the two exercises mark an answer. See holesOf in src/dialogs.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { DIALOG_NEEDS, ORDER_SEP, WHOLE_SCENE, dialogNeedMet, holedLines, holesAnswer, holesOf, holesShown } from "../src/dialogs.ts";
import { EX, LANGUAGES, TYPES, checkAnswer } from "../src/languages.ts";

/** @param {Record<string, any>} [over] @param {any[]} [lines] @returns {any} */
const text = (over = {}, lines) => ({
  id: "T", sceneKind: "text", speakers: [], you: null, forms: [{ ar: "", en: "At home", lat: "" }],
  lines: lines || [
    { id: "a", ar: "أنا ساكن بالبيت، مع أختي.", en: "", lat: "", holes: [0, 1, 2, 9] },
    { id: "b", ar: "البيت كبير كثير", en: "", lat: "" },
    { id: "c", ar: "عنا جنينة وشجرة", en: "", lat: "", holes: [0, 1, 2] },
  ],
  ...over,
});

test("the words a teacher hid, in reading order; a place past the end and a line without holes give none", () => {
  assert.deepEqual(holesOf(text()), [
    { line: 0, at: 0, word: "أنا" }, { line: 0, at: 1, word: "ساكن" }, { line: 0, at: 2, word: "بالبيت" },
    { line: 2, at: 0, word: "عنا" }, { line: 2, at: 1, word: "جنينة" }, { line: 2, at: 2, word: "وشجرة" },
  ]);
  assert.deepEqual(holesOf({ ...text(), sceneKind: undefined, speakers: ["A", "B"] }), [], "only ever a text's");
});

test("six holes: two, then four, then six, each round holding the one before", () => {
  const card = text();
  const key = (/** @type {any[]} */ gs) => gs.map((g) => `${g.line} ${g.at}`);
  const [one, two, three] = [0, 1, 2].map((t) => holesShown(card, t));
  assert.deepEqual([one.length, two.length, three.length], [2, 4, 6]);
  assert.ok(key(one).every((k) => key(two).includes(k)), "the first round is in the second");
  assert.ok(key(two).every((k) => key(three).includes(k)), "and the second in the third");
  assert.deepEqual(key(three), key(holesOf(card)), "in reading order");
  assert.deepEqual(holesShown(card, 7).length, 6);
});

test("two holes are both hidden every round", () => {
  const card = text({}, [{ id: "a", ar: "أنا ساكن بالبيت", en: "", lat: "", holes: [0, 2] }]);
  for (const t of [0, 1, 2]) assert.equal(holesShown(card, t).length, 2);
});

test("the text with its holes numbered across lines, punctuation outside a hole", () => {
  const card = text();
  const pieces = holedLines(card, holesOf(card));
  assert.deepEqual(pieces[0], [
    { hole: 1, word: "أنا" }, { text: " " }, { hole: 2, word: "ساكن" }, { text: " " }, { hole: 3, word: "بالبيت" },
    { text: "، مع أختي." },
  ]);
  assert.deepEqual(pieces[1], [{ text: "البيت كبير كثير" }]);
  assert.equal(pieces[2][0].hole, 4, "numbered on across the lines");
  assert.equal(holesAnswer(holesOf(card)).split(ORDER_SEP).length, 6);
});

test("a text with holes, asked as a whole, needs them; nothing else does", () => {
  assert.ok(DIALOG_NEEDS.includes("holes"));
  const card = text();
  assert.equal(dialogNeedMet("holes", { card, at: WHOLE_SCENE }, card.forms[0]), true);
  assert.equal(dialogNeedMet("holes", { card, at: 0 }, card.lines[0]), false, "not of one sentence");
  assert.equal(dialogNeedMet("holes", null, text({}, [{ id: "a", ar: "أنا هون", en: "", lat: "" }])), false, "not without holes");
  assert.equal(dialogNeedMet("holes", null, { ...card, sceneKind: undefined, speakers: ["A", "B"] }), false, "not a conversation");
});

test("the two exercises are on the ladder, tiles before typing", () => {
  assert.ok(TYPES.includes("holes2pick") && TYPES.includes("holes2ar"));
  assert.ok(EX.holes2pick.level < EX.holes2ar.level);
  assert.deepEqual(EX.holes2pick.needs, ["dialog", "holes"]);
});

test("marking: tiles exactly, typing as each word would be marked", () => {
  const PS = { language: "ar-PS" };
  const holes = holesOf(text()).slice(0, 3);
  const item = { id: "u", ar: holesAnswer(holes), en: "", lat: "", holes };
  const right = holes.map((g) => g.word);
  assert.equal(checkAnswer(right.join(ORDER_SEP), item, "holes2pick", PS).ok, true);
  assert.equal(checkAnswer([right[1], right[0], right[2]].join(ORDER_SEP), item, "holes2pick", PS).ok, false, "one tile wrong");
  assert.equal(checkAnswer(right.slice(0, 2).join(ORDER_SEP), item, "holes2pick", PS).ok, false, "too few");
  assert.equal(checkAnswer(right.join(ORDER_SEP), item, "holes2ar", PS).ok, true);
  const slip = [right[0], "ساكم", right[2]].join(ORDER_SEP);
  const alone = checkAnswer("ساكم", { id: "w", ar: "ساكن", en: "", lat: "" }, "en2ar", PS);
  const r = checkAnswer(slip, item, "holes2ar", PS);
  assert.equal(r.ok, false);
  assert.equal(r.reason, alone.reason, "the reason that word alone would get");
  assert.equal(checkAnswer(right.join(ORDER_SEP), { ...item, holes: undefined }, "holes2pick", PS).ok, false, "no holes, never right");
});

/* ---- the question, as the trainer casts it ---- */
import path from "node:path";
import { buildOnce, must } from "./helpers.mjs";
import { offersFor } from "../src/offers.ts";

const built = await buildOnce(["ArabicTrainer.tsx"]);
const { installIndexes, resolveQuestion } = await import(path.join(built, "ArabicTrainer.js"));
const PS = { language: "ar-PS", strict: false, types: {}, kinds: {} };

/** @param {Record<string, any>} s @returns {any} */
const asked = (s) => text({ lang: "ar-PS", kind: "dialog", tags: [], created: 1, forms: [{ id: "T", ar: "", en: "At home", lat: "", lang: "ar-PS", s }] });
/** @param {number} n */
const tally = (n) => ({ right: n, wrong: 0, near: 0, skips: 0 });

test("from tiles, two holes, then four, then six; typed, always six", () => {
  const counts = [0, 1, 2].map((n) => {
    const card = asked(n ? { holes2pick: tally(n) } : {});
    installIndexes([card], PS);
    const r = must(resolveQuestion([card], { id: "T", subId: null, type: "holes2pick" }, false, []), "the question");
    assert.equal(r.unit.id, "T", "progress goes to the text");
    return r.unit.holes.length;
  });
  assert.deepEqual(counts, [2, 4, 6]);
  const card = asked({});
  installIndexes([card], PS);
  const typed = must(resolveQuestion([card], { id: "T", subId: null, type: "holes2ar" }, false, []), "typed");
  assert.equal(typed.unit.holes.length, 6);
  assert.equal(checkAnswer(typed.unit.ar, typed.unit, "holes2ar", PS).ok, true, "its own answer is right");
});

/** @param {any} card */
const placedUnits = (card) => [
  { unit: card.forms[0], isSub: false, scene: { card, at: -1 } },
  ...card.lines.map((/** @type {any} */ unit, /** @type {number} */ at) => ({ unit, isSub: true, scene: { card, at } })),
];

test("offered only for a text whose teacher hid words, and never for a conversation", () => {
  /* Ready to be dealt; a text with no holes lists them as waiting for words
     to hide, which its teacher can add. */
  const types = (/** @type {any} */ card) =>
    offersFor({ units: placedUnits(card), lang: LANGUAGES["ar-PS"] }).filter((o) => o.ready).map((o) => o.type);
  const card = asked({});
  assert.ok(types(card).includes("holes2pick") && types(card).includes("holes2ar"));
  const plain = text({}, [{ id: "a", ar: "أنا ساكن بالبيت", en: "", lat: "" }]);
  assert.ok(!types(plain).includes("holes2pick") && !types(plain).includes("holes2ar"), "no holes, no exercise");
  const talk = { ...card, sceneKind: undefined, speakers: ["A", "B"], you: 0 };
  assert.ok(!types(talk).includes("holes2pick") && !types(talk).includes("holes2ar"), "not a conversation");
});
