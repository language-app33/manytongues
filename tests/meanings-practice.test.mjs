// @ts-check
/*
 * One card per meaning, in practice: what a learner holding two cards
 * that share a side is asked, and what they are told.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildOnce } from "./helpers.mjs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const root = path.join(here, "..");

const built = await buildOnce(["ArabicTrainer.tsx"]);

const { enabledTypes, installIndexes, siblingsAsked, genderAsked, formAsked } = await import(path.join(built, "ArabicTrainer.js"));
const { DEFAULT_LANGUAGE, EX } = await import(path.join(root, "src", "languages.ts"));
const { clueFor } = await import(path.join(root, "src", "meanings.ts"));

const settings = { language: DEFAULT_LANGUAGE };

/**
 * A card with one form, a pronunciation and a recording.
 * @param {string} id @param {string} ar @param {string} en @param {number} created
 * @returns {any}
 */
const card = (id, ar, en, created) => ({
  id,
  lang: DEFAULT_LANGUAGE,
  tags: [],
  created,
  forms: [{ id, ar, en, lat: "sabir", lang: DEFAULT_LANGUAGE, s: {}, recs: [{ id: `${id}-clip` }] }],
});

const cactus = card("cactus", "صَبِر", "cactus", 1);
const patience = card("patience", "صَبِر", "patience", 2);
const book = card("book", "كتاب", "book", 3);
const lead = (/** @type {any} */ c) => c.forms[0];

/** The questions only about the word among a list of types. */
const aboutWord = (/** @type {string[]} */ types) =>
  types.map((t) => t.split("@")[0]).filter((t) => ["tr2ar", "rec2ar"].includes(t));

test("the word is read and spelt on the card made first, not on both", () => {
  installIndexes([cactus, patience, book], settings);
  assert.ok(aboutWord(enabledTypes(lead(cactus), settings)).length > 0, "the first card keeps them");
  assert.deepEqual(aboutWord(enabledTypes(lead(patience), settings)), [], "the second leaves them");
  assert.ok(
    enabledTypes(lead(patience), settings).some((/** @type {string} */ t) => t.startsWith("ar2en")),
    "and is still asked what it means",
  );
});

test("a learner with only one of the cards is asked everything on it", () => {
  installIndexes([patience, book], settings);
  assert.ok(aboutWord(enabledTypes(lead(patience), settings)).length > 0);
});

test("asked what صَبِر means, the other card is the one ruled out", () => {
  installIndexes([cactus, patience, book], settings);
  const sibs = siblingsAsked(cactus, lead(cactus), EX.ar2en, settings);
  assert.deepEqual(sibs.map((/** @type {any} */ s) => s.card.id), ["patience"]);
  assert.equal(clueFor(cactus, sibs, "en"), "More than one meaning — not patience");
  assert.equal(clueFor({ ...cactus, clue: "the plant" }, sibs, "en"), "the plant");
  /* Written from its meaning, nothing is unclear: "cactus" is one card. */
  assert.deepEqual(siblingsAsked(cactus, lead(cactus), EX.en2ar, settings), []);
});

test("asked to write 'right', the other word for it is the one ruled out", () => {
  const sahh = card("sahh", "صح", "right\u001F\ncorrect", 4);
  const yamin = card("yamin", "يمين", "right", 5);
  installIndexes([sahh, yamin, book], settings);
  const sibs = siblingsAsked(yamin, lead(yamin), EX.en2ar, settings);
  assert.deepEqual(sibs.map((/** @type {any} */ s) => s.card.id), ["sahh"]);
  assert.equal(clueFor(yamin, sibs, "ar"), "More than one answer for this — not صح");
});

test("asked to write 'my birthday', a card spelt the same but for its marks is not ruled out", () => {
  const mine = card("mine", "عيد ميلادي", "my birthday", 6);
  const marked = card("marked", "عيدْ ميلادي", "my birthday", 7);
  installIndexes([mine, marked, book], settings);
  /* Either is marked right for the other, so there is nothing to choose. */
  assert.deepEqual(siblingsAsked(mine, lead(mine), EX.en2ar, settings), []);
  assert.deepEqual(siblingsAsked(marked, lead(marked), EX.en2ar, settings), []);
});

test("asked to write 'my birthday', another card's answer sharing a word with it is not named", () => {
  /* The learner's report: "not يوم ميلادي" over عيد ميلادي showed half the answer. */
  const eid = card("eid", "عيد ميلادي", "my birthday", 8);
  const yoom = card("yoom", "يومْ ميلادي", "my birthday", 9);
  installIndexes([eid, yoom, book], settings);
  const sibs = siblingsAsked(eid, lead(eid), EX.en2ar, settings);
  assert.deepEqual(sibs.map((/** @type {any} */ s) => s.card.id), ["yoom"]);
  assert.equal(clueFor(eid, sibs, "ar", lead(eid)), "More than one answer for this");
  /* Answers with no word in common are still named. */
  const sahh = card("sahh", "صح", "right", 10);
  const yamin = card("yamin", "يمين", "right", 11);
  installIndexes([sahh, yamin, book], settings);
  const other = siblingsAsked(yamin, lead(yamin), EX.en2ar, settings);
  assert.equal(clueFor(yamin, other, "ar", lead(yamin)), "More than one answer for this — not صح");
});

test("where the form is named, the line about other answers is not there too", () => {
  /* "feminine" and "More than one answer for this" under one word read as a
     contradiction (0.873). The teacher's own clue stays. */
  const darling = card("darling", "حَبيبِة", "darling", 10);
  const other = card("other", "حَبيبي", "darling", 11);
  installIndexes([darling, other], settings);
  const sibs = siblingsAsked(darling, lead(darling), EX.en2ar, settings);
  assert.equal(clueFor(darling, sibs, "ar", lead(darling), false), "More than one answer for this — not حَبيبي");
  assert.equal(clueFor(darling, sibs, "ar", lead(darling), true), "");
  assert.equal(clueFor({ ...darling, clue: "to a woman" }, sibs, "ar", lead(darling), true), "to a woman");
});

test("where the word's other gender is on another card, the question says which gender it wants", () => {
  const word = (/** @type {string} */ id, /** @type {string} */ ar, /** @type {string} */ en, more = {}, /** @type {any[]} */ also = []) => {
    const c = card(id, ar, en, 20);
    Object.assign(c.forms[0], more);
    c.category = "noun";
    also.forEach(([a, e, m], i) => c.forms.push({ ...lead(card(`${id}-${i + 1}`, a, e, 20)), ...m }));
    return c;
  };
  const asked = (/** @type {any[]} */ cards, spec = EX.en2ar) => {
    installIndexes(cards, settings);
    return cards.map((c) => genderAsked(c, lead(c), spec, settings));
  };
  const m = { gender: "masculine", number: "singular" };
  const f = { gender: "feminine", number: "singular" };
  /* The owner's report: "My dear", "not حبيبتي" under it. */
  assert.deepEqual(asked([word("a", "حَبيبي", "My dear", m), word("b", "حَبيبتي", "My dear", f)]), ["masculine", "feminine"]);
  /* Nobody wrote the gender down: the spelling says it. */
  assert.deepEqual(asked([word("a", "حبيبي", "My dear"), word("b", "حَبيبتي", "My dear")]), ["masculine", "feminine"]);
  assert.deepEqual(asked([word("a", "تعبان", "Tired"), word("b", "تعبانة", "Tired")]), ["masculine", "feminine"]);
  /* Only the other card says it, on a form that is not its first. */
  const both = word("both", "حَبيبي", "My dear", m, [["حَبيبتي", "My dear", f]]);
  assert.equal(asked([word("b", "حَبيبتي", "My dear"), both])[0], "feminine");
  assert.equal(asked([word("a", "حَبيبي", "My dear"), both])[0], "masculine");
  /* The answer is the English: nothing to add. */
  assert.deepEqual(asked([word("a", "حَبيبي", "My dear", m), word("b", "حَبيبتي", "My dear", f)], EX.ar2en), ["", ""]);
  /* Two words for one meaning keep "not …", two things of differing gender too. */
  assert.deepEqual(asked([word("a", "صح", "right"), word("b", "يمين", "right")]), ["", ""]);
  assert.deepEqual(asked([word("a", "سيارة", "car", f), word("b", "أوتوموبيل", "car", m)]), ["", ""]);
  /* Two people are told apart by it, whatever their letters. */
  assert.deepEqual(asked([word("a", "ابن عمي", "my cousin", m), word("b", "بنت عمي", "my cousin", f)]), ["masculine", "feminine"]);
});

test("another form of the asked word on a second card is never ruled out as another word", () => {
  const word = (/** @type {string} */ id, /** @type {[string, string, any?][]} */ forms) => {
    const c = card(id, forms[0][0], forms[0][1], 20);
    c.category = "noun";
    c.forms = forms.map(([a, e, m], i) => ({ ...lead(card(i ? `${id}-${i}` : id, a, e, 20)), ...m }));
    return c;
  };
  const asked = (/** @type {any[]} */ cards, spec = EX.en2ar) => {
    installIndexes(cards, settings);
    const got = formAsked(cards[0], lead(cards[0]), spec, settings);
    return { note: got.note, twins: got.twins.map((/** @type {any} */ u) => u.ar) };
  };
  /* سخن alone, and beside شوب on the card for "Hot", which does not say
     how they differ: either is right. */
  const hot = word("hot", [["شوب", "Hot"], ["سخن", "Hot"]]);
  assert.deepEqual(asked([word("h", [["سخن", "Hot"]]), hot]), { note: "", twins: ["شوب"] });
  /* Where the card does say, the question says it. */
  const sheep = word("sheep", [["خروف", "Sheep", { number: "singular" }], ["خراف", "Sheep", { number: "plural" }]]);
  assert.deepEqual(asked([word("s", [["خراف", "Sheep"]]), sheep]), { note: "plural", twins: [] });
  /* A different word is still a different word. */
  assert.deepEqual(asked([word("r", [["صح", "right"]]), word("y", [["يمين", "right"]])]), { note: "", twins: [] });
  assert.deepEqual(asked([word("h", [["سخن", "Hot"]]), hot], EX.ar2en), { note: "", twins: [] });
  /* "You have", to a man on one card and to a woman on the other. */
  const you = (/** @type {string} */ ar, /** @type {string} */ col) => /** @type {[string, string, any]} */ ([ar, "You have", { row: "attached", col }]);
  const toHer = word("f", [you("عندِك", "you-f")]);
  assert.deepEqual(asked([toHer, word("m", [you("عندَك", "you-m")])]), { note: "feminine", twins: [] });
  assert.deepEqual(asked([toHer, word("b", [you("عندَك", "you-m"), you("عندِك", "you-f")])]), { note: "feminine", twins: [] });
});
