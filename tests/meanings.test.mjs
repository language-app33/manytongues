/*
 * One card per meaning: which cards share a side, and what a question
 * says about it.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildOnce } from "./helpers.mjs";

import {
  answersAlike,
  buttonWord,
  clueFor,
  leavesWordToSibling,
  onlyAboutWord,
  siblingAnswerNote,
  siblingIndexOf,
  siblingsOf,
  sideOf,
  wordKey,
} from "../src/meanings.ts";

/**
 * @param {string} id @param {string} ar @param {string} en
 * @param {Record<string, any>} [extra]
 * @returns {any}
 */
const card = (id, ar, en, extra = {}) => ({
  id,
  lang: "ar-PS",
  tags: [],
  forms: [{ id: `${id}-f`, ar, en, lat: "" }],
  created: 1,
  ...extra,
});
const langOf = (/** @type {any} */ c) => c.lang;
const unit = (/** @type {any} */ c) => c.forms[0];

const cactus = card("cactus", "صَبِر", "cactus", { created: 1 });
const patience = card("patience", "صَبِر", "patience", { created: 2 });
const sahh = card("sahh", "صح", "right\u001F\ncorrect");
const yamin = card("yamin", "يمين", "right");
const kitab = card("kitab", "كتاب", "book");

test("a card sharing the word is a sibling when the word is shown, not the meaning", () => {
  const index = siblingIndexOf([cactus, patience, kitab], langOf);
  const word = siblingsOf(index, cactus, unit(cactus), "word", "ar-PS");
  assert.deepEqual(word.map((s) => s.card.id), ["patience"]);
  assert.deepEqual(siblingsOf(index, cactus, unit(cactus), "meaning", "ar-PS"), []);
});

test("a card sharing one accepted meaning is a sibling when the meaning is shown", () => {
  const index = siblingIndexOf([sahh, yamin, kitab], langOf);
  assert.deepEqual(siblingsOf(index, yamin, unit(yamin), "meaning", "ar-PS").map((s) => s.card.id), ["sahh"]);
  assert.deepEqual(siblingsOf(index, sahh, unit(sahh), "meaning", "ar-PS").map((s) => s.card.id), ["yamin"]);
  assert.deepEqual(siblingsOf(index, yamin, unit(yamin), "word", "ar-PS"), []);
});

test("only cards in play count: another language, a value, a switched-off form", () => {
  const hebrew = card("he", "ימין", "right", { lang: "he" });
  const value = card("val", "يمين", "right", { drill: false });
  const off = card("off", "شمال", "right");
  off.forms[0].ask = false;
  const index = siblingIndexOf([yamin, hebrew, value, off], langOf);
  assert.deepEqual(siblingsOf(index, yamin, unit(yamin), "meaning", "ar-PS"), []);
});

test("a card studied alone has no siblings, so nothing changes", () => {
  const index = siblingIndexOf([cactus, kitab], langOf);
  assert.deepEqual(siblingsOf(index, cactus, unit(cactus), "word", "ar-PS"), []);
  assert.equal(clueFor(cactus, [], "en"), "");
});

test("another form of the same card is never its sibling", () => {
  const twoForms = card("t", "معلم", "teacher");
  twoForms.forms.push({ id: "t-2", ar: "معلمة", en: "teacher", lat: "" });
  const index = siblingIndexOf([twoForms], langOf);
  assert.deepEqual(siblingsOf(index, twoForms, twoForms.forms[0], "meaning", "ar-PS"), []);
});

test("vowel marks tell words apart; spacing and end punctuation do not", () => {
  assert.notEqual(wordKey("صَبْر"), wordKey("صَبِر"));
  assert.equal(wordKey(" صح! "), wordKey("صح"));
});

test("the clue is the teacher's when written, otherwise the other answers ruled out", () => {
  const index = siblingIndexOf([cactus, patience], langOf);
  const sibs = siblingsOf(index, cactus, unit(cactus), "word", "ar-PS");
  assert.equal(clueFor(cactus, sibs, "en"), "More than one meaning — not patience");
  assert.equal(clueFor({ ...cactus, clue: "the plant" }, sibs, "en"), "the plant");
  const meaningSibs = siblingsOf(siblingIndexOf([sahh, yamin], langOf), yamin, unit(yamin), "meaning", "ar-PS");
  assert.equal(clueFor(yamin, meaningSibs, "ar"), "More than one answer for this — not صح");
});

test("a sibling answered the same way is no ambiguity", () => {
  const a = { id: "a", ar: "صَبِر", en: "cactus", lat: "sabir" };
  const b = { id: "b", ar: "صَبِر", en: "patience", lat: "sabir" };
  assert.equal(answersAlike(a, b, "lat"), true);
  assert.equal(answersAlike(a, b, "en"), false);
});

test("which side a prompt shows", () => {
  assert.equal(sideOf("ar"), "word");
  assert.equal(sideOf("audio"), "word");
  assert.equal(sideOf("en"), "meaning");
  assert.equal(sideOf("images"), null);
  assert.equal(sideOf("context"), null);
});

test("questions only about the word are left to the card made first", () => {
  const index = siblingIndexOf([cactus, patience], langOf);
  assert.equal(leavesWordToSibling(index, cactus, unit(cactus), "ar-PS"), false);
  assert.equal(leavesWordToSibling(index, patience, unit(patience), "ar-PS"), true);
  assert.equal(onlyAboutWord({ promptField: "ar", answerField: "lat" }), true);
  assert.equal(onlyAboutWord({ promptField: "audio", answerField: "ar" }), true);
  assert.equal(onlyAboutWord({ promptField: "ar", answerField: "en" }), false);
  assert.equal(onlyAboutWord({ promptField: "en", answerField: "ar" }), false);
});

test("the note for giving the other card's answer", () => {
  assert.equal(
    siblingAnswerNote("word", { card: patience, unit: unit(patience) }, "en"),
    "Yes, it also means “patience”. Now the other meaning.",
  );
  assert.equal(siblingAnswerNote("meaning", { card: sahh, unit: unit(sahh) }, "ar"), "Yes, صح means that too. Now the other one.");
});

/* ------------------------------------------------------------------
   For the teacher
   ------------------------------------------------------------------ */

import path from "node:path";
import {
  anotherMeaningOf,
  anotherWordDraft,
  cardsLike,
  cardsSharingChange,
  duplicateOf,
  holdsRecordings,
  carryWordChanges,
  meaningsOnCard,
  sharedWith,
  splitByMeaning,
  wordChanges,
} from "../src/meanings.ts";

/** @returns {any} */
const teacherCard = () => ({
  id: "c1",
  lang: "ar-PS",
  ref: "sabir",
  clue: "the plant",
  decks: ["d1"],
  category: "noun",
  forms: [
    { id: "", ar: "صَبِر", en: "cactus", lat: "sabir", clips: ["a"], images: ["pic"] },
    { id: "pl", ar: "صبر", en: "cacti", lat: "subur", clips: ["b"] },
  ],
});

test("another meaning keeps the word, its forms and recordings, and empties what it means", () => {
  const copy = /** @type {any} */ (anotherMeaningOf(teacherCard()));
  assert.equal(copy.id, "");
  assert.equal(copy.ref, undefined, "the ID belongs to the original");
  assert.equal(copy.clue, undefined, "so does the clue");
  assert.equal(copy.decks, undefined, "and it starts in no deck");
  assert.equal(copy.category, "noun");
  assert.deepEqual(copy.forms.map((/** @type {any} */ f) => [f.ar, f.lat, f.en, f.clips, f.images]), [
    ["صَبِر", "sabir", "", ["a"], undefined],
    ["صبر", "subur", "", ["b"], undefined],
  ]);
});

test("a duplicate keeps everything written, and leaves the recordings and the ID (0.930)", () => {
  const copy = /** @type {any} */ (duplicateOf({
    ...teacherCard(), status: "published", rev: 4, owner: "t1", person: "i", review: { ok: [] },
    forms: [{ ...teacherCard().forms[0], voices: { a: "Rana" }, answers: [{ ar: "صَبِر", clips: ["x"] }] }, teacherCard().forms[1]],
  }));
  assert.deepEqual(copy, {
    id: "", lang: "ar-PS", clue: "the plant", decks: ["d1"], category: "noun",
    forms: [
      { id: "", ar: "صَبِر", en: "cactus", lat: "sabir", images: ["pic"], answers: [{ ar: "صَبِر" }] },
      { id: "pl", ar: "صبر", en: "cacti", lat: "subur" },
    ],
  });
});

test("a duplicated scene keeps its lines, without its song; a picked line stays as its sentence says it", () => {
  const scene = /** @type {any} */ ({
    id: "s1", lang: "ar-PS", sceneKind: "text", speakers: ["A"], you: null, song: { clips: ["m"] },
    forms: [{ ar: "", en: "At home", lat: "" }],
    lines: [
      { id: "l1", ar: "أ", en: "a", lat: "a", clips: ["c"], at: [1.5], holes: [0] },
      { id: "l2", ar: "ب", en: "b", lat: "b", clips: ["d"], from: "sen1" },
    ],
  });
  const copy = /** @type {any} */ (duplicateOf(scene));
  assert.equal(copy.song, undefined);
  assert.deepEqual(copy.lines, [{ id: "l1", ar: "أ", en: "a", lat: "a", holes: [0] }, scene.lines[1]]);
  assert.equal(holdsRecordings(scene), true);
  assert.equal(holdsRecordings(/** @type {any} */ ({ ...copy, lines: [copy.lines[0]] })), false);
});

test("another word for the meaning starts with the meaning only", () => {
  assert.deepEqual(anotherWordDraft(teacherCard(), teacherCard().forms[0]), { en: "cactus" });
});

test("the cards sharing a word or a meaning, as the teacher types", () => {
  const cards = [card("p", "صَبِر", "patience"), card("s", "صح", "right"), card("k", "كتاب", "book")];
  const both = sharedWith(cards, { id: "", lang: "ar-PS" }, { id: "", ar: "صَبِر", en: "right", lat: "" });
  assert.deepEqual(both.word.map((c) => c.id), ["p"]);
  assert.deepEqual(both.meaning.map((c) => c.id), ["s"]);
  assert.deepEqual(sharedWith(cards, { id: "p", lang: "ar-PS" }, cards[0].forms[0]).word, [], "never itself");
});

test("a spelling fix is offered to the cards still saying the old thing, and carried there", () => {
  const before = teacherCard();
  const after = before.forms.map((/** @type {any} */ f, /** @type {number} */ i) => (i === 0 ? { ...f, ar: "صَبْر" } : f));
  const changes = wordChanges(before, after);
  assert.deepEqual(changes.map((c) => c.to), [{ ar: "صَبْر" }]);
  const copy = { ...anotherMeaningOf(before), id: "c2", forms: anotherMeaningOf(before).forms.map((/** @type {any} */ f) => ({ ...f, en: "patience" })) };
  const unrelated = card("k", "كتاب", "book");
  assert.deepEqual(cardsSharingChange([before, copy, unrelated], { id: "c1", lang: "ar-PS" }, changes).map((c) => c.id), ["c2"]);
  const moved = /** @type {any} */ (carryWordChanges(copy, changes));
  assert.equal(moved.forms[0].ar, "صَبْر");
  assert.equal(moved.forms[0].en, "patience", "what it means is untouched");
  assert.equal(carryWordChanges(unrelated, changes), null);
});

test("a copy with the same meaning is not asked about, only another meaning is (0.810)", () => {
  const before = teacherCard();
  const after = before.forms.map((/** @type {any} */ f, /** @type {number} */ i) => (i === 0 ? { ...f, ar: "صَبْر" } : f));
  const changes = wordChanges(before, after);
  const meaning = { ...before, id: "c2", forms: before.forms.map((/** @type {any} */ f) => ({ ...f, en: "patience" })) };
  const twin = { ...before, id: "c3", forms: before.forms.map((/** @type {any} */ f) => ({ ...f, en: "Cactus" })) };
  const unsaid = { ...before, id: "c4", forms: before.forms.map((/** @type {any} */ f) => ({ ...f, en: "" })) };
  const ids = cardsSharingChange([before, meaning, twin, unsaid], { id: "c1", lang: "ar-PS" }, changes, after).map((c) => c.id);
  assert.deepEqual(ids, ["c2", "c4"], "the twin is a copy; a card with no meaning may be another");
});

test("a new card looks like one already made: same word without vowel marks, one meaning in common (0.810)", () => {
  const have = [card("s", "شَمْس", "sun\u001F\nthe sun"), card("n", "شَمس", "Shams"), card("k", "كتاب", "book")];
  const self = { id: "", lang: "ar-PS" };
  const like = (/** @type {string} */ ar, /** @type {string} */ en) => cardsLike(have, self, /** @type {any} */ ({ id: "", ar, en, lat: "" })).map((c) => c.id);
  assert.deepEqual(like("شمس", "Sun"), ["s"], "vowel marks and capitals aside");
  assert.deepEqual(like("شَمْس", "the sun"), ["s"], "one of several meanings is enough");
  assert.deepEqual(like("شمس", "star"), [], "the same word with another meaning is not a copy");
  assert.deepEqual(like("شمس", ""), [], "nothing until the meaning is written");
  assert.deepEqual(cardsLike(have, { id: "s", lang: "ar-PS" }, have[0].forms[0]), [], "never itself");
});

test("a word you have is noticed with or without its article, when the plain word is asked for", async () => {
  const { LANGUAGES, plainWordOf } = await import("../src/languages.ts");
  const ar = LANGUAGES["ar-PS"];
  const plain = (/** @type {string} */ w) => plainWordOf(w, ar);
  const book = card("k", "كتاب", "book");
  const theBook = card("t", "الكتاب", "the book");
  const self = { id: "", lang: "ar-PS" };
  const lead = (/** @type {string} */ a, /** @type {string} */ en) => /** @type {any} */ ({ id: "", ar: a, en, lat: "" });
  assert.deepEqual(cardsLike([book], self, lead("الكتاب", "the book"), plain).map((c) => c.id), ["k"]);
  assert.deepEqual(cardsLike([theBook], self, lead("كتاب", "book"), plain).map((c) => c.id), ["t"]);
  assert.deepEqual(cardsLike([book], self, lead("الكتاب", "the book")).map((c) => c.id), [], "not without it, as before");
});

test("a card with two meanings is offered for splitting, and split into one card each", () => {
  const two = { ...teacherCard(), forms: [{ id: "", ar: "صَبِر", en: "cactus\u001F\npatience", lat: "sabir", images: ["pic"] }] };
  assert.deepEqual(meaningsOnCard(two), ["cactus", "patience"]);
  assert.deepEqual(meaningsOnCard({ ...two, together: true }), [], "not once the teacher said to keep it");
  assert.deepEqual(meaningsOnCard({ ...two, sentence: true }), [], "nor a sentence");
  const { kept, made } = splitByMeaning(two);
  assert.equal(kept.forms[0].en, "cactus");
  assert.deepEqual(kept.forms[0].images, ["pic"]);
  assert.equal(made.length, 1);
  assert.equal(made[0].id, "");
  assert.equal(made[0].splitFrom, "c1");
  assert.equal(made[0].forms[0].en, "patience");
  assert.equal(made[0].forms[0].images, undefined);
  assert.deepEqual(made[0].decks, ["d1"], "in the same decks");
});

test("a learner's device starts a split card where the original stood", async () => {
  const built = await buildOnce(["shared.tsx"]);
  const { cardToItem, foldCourses } = await import(path.join(built, "shared.js"));
  const original = cardToItem({ id: "orig1", lang: "ar-PS", forms: [{ ar: "صَبِر", en: "cactus" }] }, "Deck", "c", "d", () => ({}));
  const learnt = { phase: "review", step: 0, ease: 2.5, interval: 9, due: 1, reps: 4, lapses: 0, right: 4, wrong: 0, skips: 0, near: 0, hints: 0, hist: [1, 1] };
  original.forms[0].s = { ar2en: learnt };
  const split = cardToItem({ id: "new1", lang: "ar-PS", splitFrom: "orig1", forms: [{ ar: "صَبِر", en: "patience" }] }, "Deck", "c", "d", () => ({}));
  const keptOriginal = cardToItem({ id: "orig1", lang: "ar-PS", forms: [{ ar: "صَبِر", en: "cactus" }] }, "Deck", "c", "d", () => ({}));
  const { items } = foldCourses([original], [keptOriginal, split]);
  const arrived = items.find((/** @type {any} */ i) => i.id === split.id);
  assert.equal(arrived.forms[0].s.ar2en.interval, 9);
  const stays = items.find((/** @type {any} */ i) => i.id === original.id);
  assert.equal(stays.forms[0].s.ar2en.interval, 9, "and the original keeps its own");
});

test("a button names the first word written, cut short when it is long", () => {
  assert.equal(buttonWord("صَبِر"), "صَبِر");
  assert.equal(buttonWord("book\u001F\nnotebook"), "book");
  assert.equal(buttonWord(""), "");
  assert.equal(buttonWord(undefined), "");
  const long = buttonWord("to take something out of the cupboard carefully");
  assert.ok(long.endsWith("…") && [...long].length <= 24, long);
});
