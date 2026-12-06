// @ts-check
/*
 * A deck's quality — see src/module-quality.ts.
 *
 * Every number here was worked out by hand from the owner's rules before
 * the test was run: 45 points for words met in sentences (three for the
 * word itself since 0.820, one for each other form, half the card each),
 * 10 for no word the course doesn't teach, 5 for sentences well made, 5
 * for a unit's earlier words coming back, 5 for each of seven smaller
 * checks, and the points of a check with nothing to measure shared among
 * the rest.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { moduleQuality, fixesShown, formIn, formsToMeet, qualityShown, qualityTone, unknownFinder, untaughtShare, untaughtText, wantsSentences } from "../src/module-quality.ts";
import { LANGUAGES } from "../src/languages.ts";
import { ALT_SEP } from "../src/answers.ts";
import { must } from "./helpers.mjs";

const ar = LANGUAGES["ar-PS"];
const vi = LANGUAGES["vi"];
const he = LANGUAGES["he-IL"];

/** @param {any} q @param {string} key */
const checkOf = (q, key) => q.checks.find((/** @type {any} */ c) => c.key === key);
/** @param {any} q @param {string} id */
const rowOf = (q, id) => q.words.find((/** @type {any} */ w) => w.id === id);
/** @param {number} a @param {number} b @param {string} [what] */
const near = (a, b, what) => assert.ok(Math.abs(a - b) < 1e-9, `${what || ""} ${a} ≠ ${b}`);

/* ---- what is asked to be in sentences ---- */

test("each form a student is asked is counted once: the word itself wants three sentences, the rest one", () => {
  const card = {
    id: "book", lang: "ar-PS", category: "noun",
    forms: [
      { id: "book", ar: "كتاب", en: "book" },
      { id: "books", ar: "كتب", en: "books" },
      { id: "same", ar: "كتب", en: "books, spelt again" },
      { id: "off", ar: "كتيب", en: "booklet", ask: false },
      { id: "empty", ar: "", en: "nothing written" },
    ],
  };
  assert.deepEqual(formsToMeet(card), [{ ar: "كتاب", need: 3 }, { ar: "كتب", need: 1 }]);
});

test("names, and cards there only to fill blanks, are not asked to be in sentences", () => {
  assert.equal(wantsSentences({ id: "a", category: "noun", forms: [{ ar: "باب", en: "door" }] }, ar), true);
  assert.equal(wantsSentences({ id: "b", category: "person", forms: [{ ar: "سارة", en: "Sarah" }] }, ar), false);
  assert.equal(wantsSentences({ id: "c", category: "place", forms: [{ ar: "نابلس", en: "Nablus" }] }, ar), false);
  assert.equal(wantsSentences({ id: "d", fills: ["name"], drill: false, forms: [{ ar: "رامي", en: "Rami" }] }, ar), false);
  assert.equal(wantsSentences({ id: "e", forms: [{ ar: "سكّر الباب من فضلك", en: "close the door please" }] }, ar), false,
    "a phrase is a sentence, not a word");
});

/* ---- a deck worked out whole ---- */

test("a small deck, scored by hand", () => {
  const coffee = { id: "w1", lang: "vi", category: "noun",
    forms: [{ id: "w1", ar: "cà phê", en: "coffee", lat: "", clips: ["h1"], images: ["i1"] }] };
  const drink = { id: "s1", lang: "vi", uses: ["w1"],
    forms: [{ id: "s1", ar: "tôi uống cà phê", en: "I drink coffee", lat: "", clips: ["h2"] }] };
  const known = [coffee, drink,
    { id: "k1", lang: "vi", category: "pronoun", forms: [{ ar: "tôi", en: "I" }] },
    { id: "k2", lang: "vi", category: "verb", forms: [{ ar: "uống", en: "to drink" }] }];
  const q = moduleQuality([coffee, drink], { lang: vi, pool: known, known });
  /* The word is in one sentence of the three it wants: a third of 45.
     The one sentence is linked: 5. Recordings, pictures, no repeats,
     nothing long: 5 each. No conversation: 0. Pronunciation, review and
     earlier words have nothing to measure in a Vietnamese deck with no
     blanks, so the 70 points left share the 70 beside the conversation and
     the untaught words. No untaught word: all of their 25 (0.823).
     25 + (15 + 5 + 20) × 70 / 70. */
  near(checkOf(q, "words").share, 1 / 3);
  assert.equal(checkOf(q, "untaught").share, 1);
  assert.equal(checkOf(q, "sentences").share, 1);
  assert.equal(checkOf(q, "earlier").applies, false, "a deck, not a unit");
  assert.equal(checkOf(q, "pronunciation").applies, false, "Vietnamese is written in Latin letters");
  assert.equal(checkOf(q, "reviewed").applies, false, "nothing has a blank");
  assert.equal(checkOf(q, "scene").share, 0);
  assert.equal(q.score, Math.round(25 + (40 * 70) / 70));
  assert.equal(q.fixes[0].key, "words", "the change worth most comes first");
  assert.match(q.fixes[0].title, /^Use 1 word in more sentences/);
  assert.ok(q.fixes.some((f) => f.key === "scene"));
});

test("a deck with nothing to learn from is not scored, and a deck of words alone scores low", () => {
  assert.equal(moduleQuality([], { lang: ar, pool: [] }).score, null);
  const names = [{ id: "n", category: "person", forms: [{ ar: "سارة", en: "Sarah" }] }];
  assert.equal(moduleQuality(names, { lang: ar, pool: names }).score, null);
  const door = { id: "d", lang: "ar-PS", category: "noun",
    forms: [{ ar: "باب", en: "door", lat: "baab", clips: ["c"], images: ["i"] }] };
  const q = moduleQuality([door], { lang: ar, pool: [door] });
  assert.equal(checkOf(q, "words").applies, true);
  assert.equal(checkOf(q, "sentences").applies, true, "no sentences is not spared, it is nothing earned");
  /* Recordings, pictures, pronunciation, no repeats: 20 of 70 — review,
     length and earlier words have nothing to measure. With no sentence,
     nothing is earned for untaught words either. */
  assert.equal(checkOf(q, "untaught").share, 0);
  assert.equal(q.score, Math.round((20 * 70) / 70));
  assert.ok(q.fixes.some((f) => f.key === "sentences"));
});

/* ---- what counts as a word being in a sentence ---- */

test("a confirmed link counts, for the form the sentence holds; an unconfirmed one does not", () => {
  const book = { id: "book", lang: "ar-PS", category: "noun",
    forms: [{ id: "book", ar: "كتاب", en: "book" }, { id: "books", ar: "كتب", en: "books" }] };
  const one = { id: "s1", lang: "ar-PS", uses: ["book"], forms: [{ ar: "عندي كتاب", en: "I have a book" }] };
  const two = { id: "s2", lang: "ar-PS", uses: ["book"], forms: [{ ar: "الكتب هون", en: "the books are here" }] };
  const three = { id: "s3", lang: "ar-PS", forms: [{ ar: "وين الكتاب", en: "where is the book" }] };
  const pool = [book, one, two, three];
  const q = moduleQuality(pool, { lang: ar, pool, pending: true });
  assert.deepEqual(rowOf(q, "book").forms, [{ ar: "كتاب", need: 3, met: 1 }, { ar: "كتب", need: 1, met: 1 }],
    "the plural is met in the sentence that has the plural; the unconfirmed sentence counts for nothing");
  near(rowOf(q, "book").share, 2 / 3);
  const confirm = q.fixes.find((f) => f.key === "confirm");
  assert.ok(confirm, "the link nobody has confirmed is offered");
  assert.match(confirm.title, /^Confirm 1 word found in a sentence/);
  /* Confirming it takes the word itself from one sentence to two: a sixth
     of the card, of 45, scaled to the 70 points the checks besides the
     conversation and the untaught words share (0.823). */
  const total = q.checks.filter((c) => c.applies && c.key !== "scene" && c.key !== "untaught").reduce((t, c) => t + c.weight, 0);
  near(confirm.gain, (45 * (1 / 6) * 70) / total);

  const elsewhere = moduleQuality([book], { lang: ar, pool });
  assert.equal(rowOf(elsewhere, "book").share, 0, "a sentence in another deck does not count");
});

/* A verb behind a blank, agreeing with the pronoun beside it. */
const pronoun = (/** @type {string} */ person, /** @type {string} */ word, /** @type {string} */ en, /** @type {Record<string, string>} */ picks = {}, created = 1) => ({
  id: `p-${person}`, lang: "ar-PS", category: "pronoun", person, created,
  forms: [{ id: `p-${person}`, ar: word, en, lat: en, ...picks }],
});
const speak = {
  id: "speak", lang: "ar-PS", category: "verb", created: 6,
  forms: [
    { id: "speak", ar: "حكى", en: "to speak", lat: "haka" },
    { id: "v-pres-i", row: "present", col: "i", ar: "بحكي", en: "speak", lat: "bahki" },
    { id: "v-pres-he", row: "present", col: "he", ar: "بيحكي", en: "speaks", lat: "biyihki" },
    { id: "v-pres-she", row: "present", col: "she", ar: "بتحكي", en: "speaks", lat: "btihki" },
    { id: "v-pres-they", row: "present", col: "they", ar: "بيحكوا", en: "speak", lat: "biyihku" },
    { id: "v-past-i", row: "past", col: "i", ar: "حكيت", en: "spoke", lat: "hakeet" },
    { id: "v-past-he", row: "past", col: "he", ar: "حكى", en: "spoke", lat: "haka" },
    { id: "v-past-she", row: "past", col: "she", ar: "حكت", en: "spoke", lat: "hakat" },
  ],
};
const pronouns = [
  pronoun("i", "أنا", "I", {}, 1),
  pronoun("he", "هو", "he", { number: "singular", gender: "masculine" }, 2),
  pronoun("she", "هي", "she", { number: "singular", gender: "feminine" }, 3),
  pronoun("they", "هم", "they", { number: "plural" }, 4),
];
const speaking = (/** @type {any} */ tenses, /** @type {any} */ review) => ({
  id: "s", lang: "ar-PS", sentence: true, created: 9, ...(review ? { review } : {}),
  forms: [{ id: "s", ar: "{{pronoun}} {{verb}} عربي", en: "{{pronoun}} {{verb}} Arabic", lat: "{{pronoun}} {{verb}} arabi",
    ...(tenses ? { tenses: { verb: tenses } } : {}) }],
});

test("one sentence with a blank that takes every form covers all of them", () => {
  const frame = speaking(null, null);
  const pool = [...pronouns, speak, frame];
  const q = moduleQuality([speak, frame], { lang: ar, pool });
  /* Every person of both tenses stands in it once; the he-past is the
     verb's own word, which wants three. A third of a half, plus every
     other form: 1/6 + 0.5. */
  const row = rowOf(q, "speak");
  assert.equal(row.forms.length, 7, "the he-past and the card's own word are one");
  assert.ok(row.forms.every((/** @type {any} */ f) => f.met === 1), JSON.stringify(row.forms));
  near(row.share, 2 / 3);
});

test("a blank that takes only some forms covers exactly those", () => {
  const frame = speaking(["present"], null);
  const pool = [...pronouns, speak, frame];
  const row = rowOf(moduleQuality([speak, frame], { lang: ar, pool }), "speak");
  const met = Object.fromEntries(row.forms.map((/** @type {any} */ f) => [f.ar, f.met]));
  assert.deepEqual(met, { "حكى": 0, "بحكي": 1, "بيحكي": 1, "بتحكي": 1, "بيحكوا": 1, "حكيت": 0, "حكت": 0 });
  /* Four of the six other forms: 0.5 × 4/6. */
  assert.ok(Math.abs(row.share - 1 / 3) < 1e-9);
});

test("a blank counts only in the sentences review lets through", () => {
  const frame = speaking(["present"], { ok: [] });
  const pool = [...pronouns, speak, frame];
  const q = moduleQuality([speak, frame], { lang: ar, pool });
  assert.equal(rowOf(q, "speak").share, 0, "reviewed, and nothing approved: nothing is asked");
  assert.equal(checkOf(q, "reviewed").share, 0, "and the card is waiting for review");
});

test("a verb's own examples are sentences for the forms they show", () => {
  const want = {
    id: "eat", lang: "ar-PS", category: "verb",
    forms: [
      { id: "eat", ar: "أكل", en: "to eat" },
      { id: "sub-i", row: "subjunctive", col: "i", ar: "آكل", en: "eat" },
      { id: "sub-she", row: "subjunctive", col: "she", ar: "تاكل", en: "eat" },
    ],
    examples: [{ ar: "لازم {{verb}}", en: "{{verb-who}} must {{verb-plain}}" }],
  };
  const row = rowOf(moduleQuality([want], { lang: ar, pool: [want] }), "eat");
  const met = Object.fromEntries(row.forms.map((/** @type {any} */ f) => [f.ar, f.met]));
  assert.deepEqual(met, { "أكل": 0, "آكل": 1, "تاكل": 1 });
});

/* ---- sentences well made ---- */

test("a sentence loses its points for a word no deck of the course teaches, or for teaching no word", () => {
  const door = { id: "door", lang: "ar-PS", category: "noun", forms: [{ ar: "باب", en: "door" }] };
  const shut = { id: "shut", lang: "ar-PS", category: "verb", forms: [{ ar: "سكّر", en: "close" }] };
  const good = { id: "g", lang: "ar-PS", uses: ["door"], forms: [{ ar: "سكّر الباب", en: "close the door" }] };
  const odd = { id: "o", lang: "ar-PS", uses: ["door"], forms: [{ ar: "افتح الباب", en: "open the door" }] };
  const bare = { id: "b", lang: "ar-PS", forms: [{ ar: "سكّر الباب", en: "close the door" }] };
  const known = [door, shut];
  const q = moduleQuality([door, good, odd, bare], { lang: ar, pool: known, known });
  near(checkOf(q, "sentences").share, 2 / 3, "one is linked to no word");
  near(checkOf(q, "untaught").share, 0.6, "and one uses a word the course doesn't teach: 10 of its 25 (0.823)");
  const unknown = q.fixes.find((f) => f.key === "unknown");
  assert.ok(unknown);
  assert.match(unknown.title, /^1 sentence uses words the course doesn.t teach/);
  assert.match(unknown.text, /No module in the course has a card for: افتح\./);
  assert.ok(q.fixes.some((f) => f.key === "unlinked"));
});

test("the untaught suggestion says what counts as taught: a unit, a deck in a course, a deck in no course (0.828)", () => {
  const door = { id: "door", lang: "ar-PS", category: "noun", forms: [{ ar: "باب", en: "door" }] };
  const odd = { id: "o", lang: "ar-PS", uses: ["door"], forms: [{ ar: "افتح الباب", en: "open the door" }] };
  const fix = (/** @type {any} */ taughtBy) =>
    must(moduleQuality([door, odd], { lang: ar, pool: [door], known: [door], taughtBy }).fixes.find((f) => f.key === "unknown"), taughtBy);
  assert.equal(fix("unit").title, "1 sentence uses words not taught yet");
  assert.match(fix("unit").text, /^Not taught in this unit or an earlier one: افتح\./);
  assert.equal(fix("deck").title, "1 sentence uses words the deck doesn't teach");
  assert.match(fix("deck").text, /^This deck has no card for: افتح\./);
  assert.equal(fix(undefined).title, "1 sentence uses words the course doesn't teach");
  assert.match(fix("course").text, /^No module in the course has a card for: افتح\./);
});

test("a word begun from the untaught suggestion stays in it until two new sentences use its card (0.828)", () => {
  const door = { id: "door", lang: "ar-PS", category: "noun", forms: [{ ar: "باب", en: "door" }] };
  const open = { id: "open", lang: "ar-PS", category: "verb", forms: [{ ar: "افتح", en: "open" }] };
  const first = { id: "s1", lang: "ar-PS", uses: ["door", "open"], forms: [{ ar: "افتح الباب", en: "open the door" }] };
  const again = { id: "s2", lang: "ar-PS", uses: ["open"], forms: [{ ar: "افتح باب", en: "open a door" }] };
  const third = { id: "s3", lang: "ar-PS", uses: ["open"], forms: [{ ar: "باب افتح", en: "a door, open it" }] };
  const following = [{ word: "افتح", from: ["s1"] }];
  const score = (/** @type {any[]} */ cards) => {
    const known = cards.filter((c) => c.category);
    return moduleQuality(cards, { lang: ar, pool: known, known, pending: true, following });
  };
  const begun = score([door, open, first]);
  assert.deepEqual(begun.following, [{ word: "افتح", id: "open", written: 0 }], "the sentence it was found in does not count");
  const unknown = must(begun.fixes.find((f) => f.key === "unknown"), "unknown");
  assert.equal(unknown.title, "Write sentences for 1 new word");
  assert.deepEqual(must(score([door, open, first, again]).following, "one written")[0].written, 1);
  const done = score([door, open, first, again, third]);
  assert.equal(done.following, undefined, "two written: done");
  assert.ok(!done.fixes.some((f) => f.key === "unknown"));
  assert.equal(moduleQuality([door, open, first], { lang: ar, pool: [door, open], known: [door, open], following }).following, undefined,
    "only for the open module");
});

test("a sentence whose blank nothing fills is no well-made sentence (0.600)", () => {
  const sarah = { id: "sarah", lang: "ar-PS", category: "person", fills: ["name"], drill: false, created: 1,
    forms: [{ id: "sarah", ar: "سارة", en: "Sarah", lat: "saara" }] };
  const here = { id: "here", lang: "ar-PS", category: "adverb", forms: [{ ar: "هون", en: "here" }] };
  const frame = (/** @type {any} */ review) => ({ id: "f", lang: "ar-PS", sentence: true, created: 9, ...(review ? { review } : {}),
    forms: [{ id: "f", ar: "{{name}} هون", en: "{{name}} is here", lat: "{{name}} hoon" }] });
  const fixOf = (/** @type {any} */ q) => q.fixes.find((/** @type {any} */ f) => f.key === "starved");

  /* A card fits, and nobody has reviewed: asked as it always was. */
  const fed = moduleQuality([here, frame(null)], { lang: ar, pool: [sarah, here, frame(null)] });
  assert.equal(checkOf(fed, "sentences").share, 1);
  assert.equal(fixOf(fed), undefined);

  /* No card says it fills the blank: no student is ever shown it. */
  const empty = moduleQuality([here, frame(null)], { lang: ar, pool: [here, frame(null)] });
  assert.equal(checkOf(empty, "sentences").share, 0);
  const fix = must(fixOf(empty), "the fix for a blank nothing fills");
  assert.match(fix.title, /^Fill the blank in 1 sentence$/);
  assert.deepEqual(fix.cards, ["f"]);
  near(fix.gain, 5 * (70 / must(empty.checks.filter((/** @type {any} */ c) => c.applies && c.key !== "scene" && c.key !== "untaught")
    .reduce((/** @type {number} */ t, /** @type {any} */ c) => t + c.weight, 0), "weights")), "all of the sentences part");

  /* A card fits, and review has let none of its sentences through. */
  const struck = moduleQuality([here, frame({ ok: [] })], { lang: ar, pool: [sarah, here, frame({ ok: [] })] });
  assert.equal(checkOf(struck, "sentences").share, 0);
  assert.ok(fixOf(struck));

  /* A plain sentence beside it keeps its own share. */
  const plain = { id: "p", lang: "ar-PS", sentence: true, uses: ["here"], forms: [{ ar: "هون", en: "here" }] };
  const mixed = moduleQuality([here, frame(null), plain], { lang: ar, pool: [here, frame(null), plain] });
  near(checkOf(mixed, "sentences").share, 1 / 2);
});

test("a blank nothing fills, in a sentence with untaught words, is one fix and not two (0.600)", () => {
  const frame = { id: "f", lang: "ar-PS", sentence: true,
    forms: [{ id: "f", ar: "{{name}} في البيت", en: "{{name}} is at home" }] };
  const q = moduleQuality([frame], { lang: ar, pool: [frame] });
  assert.equal(checkOf(q, "sentences").share, 0);
  const keys = q.fixes.map((/** @type {any} */ f) => f.key);
  assert.ok(keys.includes("starved-unknown"), keys.join(" "));
  assert.ok(!keys.includes("starved") && !keys.includes("unknown"), keys.join(" "));
});

test("every sentence with untaught words is listed for the warning, with its words (0.586)", () => {
  const door = { id: "door", lang: "ar-PS", category: "noun", forms: [{ ar: "باب", en: "door" }] };
  const shut = { id: "shut", lang: "ar-PS", category: "verb", forms: [{ ar: "سكّر", en: "close" }] };
  const good = { id: "g", lang: "ar-PS", uses: ["door"], forms: [{ ar: "سكّر الباب", en: "close the door" }] };
  const odd = { id: "o", lang: "ar-PS", uses: ["door"], forms: [{ ar: "افتح الباب", en: "open the door" }] };
  const known = [door, shut];
  const q = moduleQuality([door, good, odd], { lang: ar, pool: known, known });
  assert.deepEqual(q.untaught, [{ id: "o", text: "افتح الباب", words: ["افتح"] }]);
});

test("a conversation's line with untaught words says which line it is, so an Add can link it there (0.816)", () => {
  const door = { id: "door", lang: "ar-PS", category: "noun", forms: [{ ar: "باب", en: "door" }] };
  const scene = { id: "sc", lang: "ar-PS", speakers: ["A", "B"],
    lines: [{ ar: "باب", en: "door", who: 0, uses: ["door"] }, { ar: "افتح الباب", en: "open the door", who: 1, uses: ["door"] }] };
  const q = moduleQuality([door, scene], { lang: ar, pool: [door], known: [door] });
  assert.deepEqual(q.untaught, [{ id: "sc", text: "افتح الباب", words: ["افتح"], line: 1 }]);
});

test("small words that hold a sentence together are never unknown", () => {
  const find = unknownFinder([{ id: "b", category: "noun", forms: [{ ar: "بيت", en: "house" }] }], ar);
  assert.deepEqual(find("في البيت"), [], "في is a preposition, البيت is the house");
  assert.deepEqual(find("{{name}} في البيت"), [], "and a blank is filled with something");
  assert.deepEqual(find("في البيت الكبير"), ["الكبير"]);
});

/* ---- the smaller checks ---- */

test("the smaller checks each count their own share", () => {
  const word = (/** @type {string} */ id, /** @type {string} */ w, /** @type {string} */ en, extra = {}) =>
    ({ id, lang: "ar-PS", category: "noun", forms: [{ ar: w, en, ...extra }] });
  const a = word("a", "باب", "door", { lat: "baab", clips: ["c"] });
  const b = word("b", "باب", "door");
  const c = word("c", "بيت", "house", { images: ["i"] });
  const long = { id: "l", lang: "ar-PS", uses: ["a"], forms: [{ ar: Array(14).fill("باب").join(" "), en: "doors" }] };
  const scene = { id: "sc", lang: "ar-PS", speakers: ["A", "B"], lines: [{ ar: "باب", en: "door", who: 0 }, { ar: "بيت", en: "house", who: 1 }] };
  const module = [a, b, c, long, scene];
  const q = moduleQuality(module, { lang: ar, pool: module });
  near(checkOf(q, "repeats").share, 1 - 1 / 3, "two cards for door: one of three is a repeat");
  near(checkOf(q, "pictures").share, 1 / 3);
  /* Units: three word forms, the long sentence, two lines. One recorded,
     one with its pronunciation. */
  near(checkOf(q, "recordings").share, 1 - 5 / 6);
  near(checkOf(q, "pronunciation").share, 1 - 5 / 6);
  near(checkOf(q, "long").share, 2 / 3, "the fourteen-word sentence is long; the lines are not");
  assert.equal(checkOf(q, "scene").share, 1);
});

test("the colours change at 80 and 50", () => {
  assert.equal(qualityTone(80), "good");
  assert.equal(qualityTone(79), "fair");
  assert.equal(qualityTone(50), "fair");
  assert.equal(qualityTone(49), "poor");
});

/* ---- the lookup the list of decks relies on ---- */

test("looking a word up by its key answers what the matcher answers", () => {
  /** @type {[any, string[], string[]][]} */
  const cases = [
    [ar, ["الكتاب", "وبالكتاب", "كتابها", "كتب", "باب", "البيت", "مكتبة"], ["كتاب", "كتب", "باب", "بيت", "مكتب"]],
    [vi, ["cà phê", "ma", "má", "Má"], ["cà phê", "ma", "má"]],
    [he, ["הספר", "וספר", "ספרים", "בית"], ["ספר", "בית", "ספרים"]],
  ];
  for (const [lang, tokens, words] of cases) {
    const keyed = lang.context.keyed;
    for (const t of tokens) {
      for (const w of words) {
        assert.equal(keyed.token(t).includes(keyed.word(w)), lang.context.matches(t, w), `${lang.id}: ${t} / ${w}`);
      }
    }
  }
});

/* ---- which form a linked sentence holds ---- */

/** @param {string} id @param {string[]} forms @param {string} [category] */
const wordCard = (id, forms, category = "adjective") => ({
  id, lang: "ar-PS", category, forms: forms.map((w, i) => ({ id: i ? `${id}-${i}` : id, ar: w, en: `${id} ${i}` })),
});
/** @param {string} id @param {string | string[]} said @param {string[]} uses */
const sentenceCard = (id, said, uses) => ({
  id, lang: "ar-PS", uses,
  forms: (Array.isArray(said) ? said : [said]).map((w, i) => ({ id: i ? `${id}-${i}` : id, ar: w, en: id })),
});
/** @param {any} q @param {string} id */
const metOf = (q, id) => Object.fromEntries(rowOf(q, id).forms.map((/** @type {any} */ f) => [f.ar, f.met]));

test("a feminine made with ة credits the feminine, not the masculine inside it", () => {
  const understand = wordCard("understand", ["فاهم", "فاهمة"]);
  const sorry = sentenceCard("s1", "آسفة، مش فاهمة.", ["understand"]);
  const module = [understand, sorry];
  assert.deepEqual(metOf(moduleQuality(module, { lang: ar, pool: module }), "understand"), { "فاهم": 0, "فاهمة": 1 });

  const plain = sentenceCard("s2", "مش فاهم", ["understand"]);
  const module2 = [understand, plain];
  assert.deepEqual(metOf(moduleQuality(module2, { lang: ar, pool: module2 }), "understand"), { "فاهم": 1, "فاهمة": 0 });
});

test("each of a masculine and feminine pair is credited from its own sentence", () => {
  const tired = wordCard("tired", ["تعبان", "تعبانة"]);
  const she = sentenceCard("she", "هي تعبانة", ["tired"]);
  const he = sentenceCard("he", "هو تعبان", ["tired"]);
  const module = [tired, she, he];
  assert.deepEqual(metOf(moduleQuality(module, { lang: ar, pool: module }), "tired"), { "تعبان": 1, "تعبانة": 1 });
});

test("a card with only the masculine is still credited from a sentence with the feminine", () => {
  const tired = wordCard("tired", ["تعبان"]);
  const she = sentenceCard("she", "هي تعبانة", ["tired"]);
  const module = [tired, she];
  assert.deepEqual(metOf(moduleQuality(module, { lang: ar, pool: module }), "tired"), { "تعبان": 1 });
});

test("a word with a possessive or a prefix glued to it still credits the plain form", () => {
  const book = wordCard("book", ["كتاب", "كتب"], "noun");
  const job = wordCard("job", ["وظيفة", "وظائف"], "noun");
  const want = wordCard("want", ["بدي", "بدك", "بده"], "verb");
  const yours = sentenceCard("s1", "وين كتابك؟", ["book"]);
  const hers = sentenceCard("s2", "أخذت كتابها معها", ["book"]);
  const theJob = sentenceCard("s3", "الوظيفة صعبة", ["job"]);
  const andYou = sentenceCard("s4", "وبدك قهوة؟", ["want"]);
  const module = [book, job, want, yours, hers, theJob, andYou];
  const q = moduleQuality(module, { lang: ar, pool: module });
  assert.deepEqual(metOf(q, "book"), { "كتاب": 2, "كتب": 0 });
  assert.deepEqual(metOf(q, "job"), { "وظيفة": 1, "وظائف": 0 });
  assert.deepEqual(metOf(q, "want"), { "بدي": 0, "بدك": 1, "بده": 0 });
});

test("the word a blank took is matched to the form spelt like it, marks aside", () => {
  const forms = [{ ar: "فاهم" }, { ar: "فاهمة" }];
  assert.equal(formIn("فاهمَة", forms, ar), forms[1]);
  assert.equal(formIn("فاهِم", forms, ar), forms[0]);
});

/* ---- a form with several accepted answers ---- */

test("a sentence with two accepted answers is read answer by answer, as one sentence", () => {
  const fine = wordCard("fine", ["تمام"], "adjective");
  const all = { id: "all", lang: "ar-PS", category: "pronoun", forms: [{ ar: "كلشي", en: "everything" }] };
  const it = { id: "it", lang: "ar-PS", category: "pronoun", forms: [{ ar: "كله", en: "all of it" }] };
  const both = sentenceCard("s", ["كلشي تمام", "كله تمام"].join(ALT_SEP), ["fine"]);
  const known = [fine, all, it, both];
  const q = moduleQuality([fine, both], { lang: ar, pool: known, known });
  assert.equal(checkOf(q, "sentences").share, 1, "no untaught word, and linked");
  assert.ok(!q.fixes.some((f) => f.key === "unknown" || f.key === "both"), JSON.stringify(q.fixes));
  assert.deepEqual(metOf(q, "fine"), { "تمام": 1 }, "found in both answers, and counted once");
});

test("each answer of a word teaches a word for other sentences", () => {
  const howAreYou = { id: "how", lang: "ar-PS", category: "expression",
    forms: [{ ar: ["كيف حالَك؟", "كيفَك؟"].join(ALT_SEP), en: "how are you" }] };
  const find = unknownFinder([howAreYou], ar);
  assert.deepEqual(find("كيفك"), []);
  assert.deepEqual(find("كيف حالك"), []);
});

test("a word form with several answers is met by a sentence holding any one of them", () => {
  const howAreYou = { id: "how", lang: "ar-PS", category: "expression",
    forms: [{ ar: ["كيف حالَك؟", "كيفَك؟"].join(ALT_SEP), en: "how are you" }] };
  const hi = sentenceCard("s", "مرحبا، كيفك اليوم؟", ["how"]);
  const module = [howAreYou, hi];
  const q = moduleQuality(module, { lang: ar, pool: module });
  assert.equal(rowOf(q, "how").forms[0].met, 1);
});

test("a card is too long when any of its answers is", () => {
  const short = "سكّر الباب";
  const long = Array(14).fill("باب").join(" ");
  const door = wordCard("door", ["باب"], "noun");
  const card = sentenceCard("s", [short, long].join(ALT_SEP), ["door"]);
  const q = moduleQuality([door, card], { lang: ar, pool: [door, card] });
  assert.equal(checkOf(q, "long").share, 0, "one sentence, and it is too long");
  assert.match(must(q.fixes.find((f) => f.key === "long"), "the long fix").title, /^Shorten 1 long sentence/);
});

/* ---- every version of a sentence card ---- */

test("every version of a sentence card is read, and one card is still one sentence", () => {
  const want = wordCard("want", ["بدي", "بدك", "بده"], "verb");
  const book = wordCard("book", ["كتاب"], "noun");
  const card = sentenceCard("s", ["بدي كتاب", "بدك كتاب؟"], ["want", "book"]);
  const module = [want, book, card];
  const q = moduleQuality(module, { lang: ar, pool: module });
  assert.deepEqual(metOf(q, "want"), { "بدي": 1, "بدك": 1, "بده": 0 }, "the second version credits بدك");
  assert.deepEqual(metOf(q, "book"), { "كتاب": 1 }, "كتاب in both versions is in one sentence");
});

test("a card is flawed, unrecorded or unspelt when any of its versions is", () => {
  const want = wordCard("want", ["بدي"], "verb");
  const book = wordCard("book", ["كتاب"], "noun");
  const card = { id: "s", lang: "ar-PS", uses: ["want"], forms: [
    { id: "s", ar: "بدي كتاب", en: "I want a book", lat: "biddi ktaab", clips: ["c"] },
    { id: "s-1", ar: "بدي كتاب جديد", en: "I want a new book" },
  ] };
  const known = [want, book, card];
  const q = moduleQuality([want, book, card], { lang: ar, pool: known, known });
  near(checkOf(q, "untaught").share, 0.6, "جديد is in the second version, and nothing teaches it: the first such sentence");
  assert.match(must(q.fixes.find((f) => f.key === "unknown"), "the unknown fix").text, /جديد/);
  /* Units: the two word forms and the one sentence. */
  near(checkOf(q, "recordings").share, 0, "the words have none, and the sentence's second version none");
  const recorded = { ...card, forms: card.forms.map((f) => ({ ...f, clips: ["c"], lat: "x" })) };
  const q2 = moduleQuality([want, book, recorded], { lang: ar, pool: known, known });
  near(checkOf(q2, "recordings").share, 1 / 3);
  near(checkOf(q2, "pronunciation").share, 1 / 3);
});

/* ---- each fix worth what it alone would add ---- */

test("sentences with two flaws are a fix of their own, and neither single fix claims them", () => {
  const vw = (/** @type {string} */ id, /** @type {string} */ w, extra = {}) =>
    ({ id, lang: "vi", category: "noun", forms: [{ id, ar: w, en: id, clips: ["c"], images: ["i"], ...extra }] });
  const coffee = vw("w1", "cà phê");
  const vs = (/** @type {string} */ id, /** @type {string} */ w, /** @type {string[]} */ uses) =>
    ({ id, lang: "vi", uses, forms: [{ id, ar: w, en: id, clips: ["c"] }] });
  const good = [vs("s1", "tôi uống cà phê", ["w1"]), vs("s2", "tôi thích cà phê", ["w1"])];
  const bad = [vs("b1", "tôi ăn phở", []), vs("b2", "tôi ăn cơm", [])];
  const scene = { id: "sc", lang: "vi", speakers: ["A", "B"],
    lines: [{ ar: "tôi uống cà phê", en: "I drink coffee", who: 0, uses: ["w1"], clips: ["c"] }] };
  const taught = [vw("k1", "tôi"), vw("k2", "uống"), vw("k3", "thích")];
  const module = [coffee, ...good, ...bad, scene];
  const score = (/** @type {any[]} */ cards, /** @type {any[]} */ more = []) => {
    const known = [...cards, ...taught, ...more];
    return moduleQuality(cards, { lang: vi, pool: known, known });
  };
  const q = score(module);
  assert.ok(!q.fixes.some((f) => f.key === "unlinked"), "linking alone mends nothing");
  assert.ok(!q.fixes.some((f) => f.key === "unknown"), "teaching the words alone mends nothing");
  const both = must(q.fixes.find((f) => f.key === "both"), "the fix for both");
  assert.match(both.title, /^Link 2 sentences and teach their new words/);
  assert.match(both.text, /add cards for: ăn, phở, cơm\./);

  /* Since 0.820 untaught words are a part of their own, so each half of
     the fix is worth its own points; still offered as one fix. */
  const linked = module.map((c) => (c.id === "b1" || c.id === "b2" ? { ...c, uses: ["w1"] } : c));
  assert.ok(must(score(linked).score, "score") > must(q.score, "score"), "linking them alone raises the score");
  const words = ["ăn", "phở", "cơm"].map((w, i) => vw(`t${i}`, w));
  assert.ok(must(score(module, words).score, "score") > must(q.score, "score"), "and so does teaching their words alone");
  const mended = score(linked, words);
  assert.equal(mended.score, 100);
  /* The raw gain: 2 of 5 sentences' share of the 5, scaled to 70 of 70,
     and what two such sentences of five cost of the untaught part's 25
     (0.823: 10 for the first, and a quarter of the other 15 for the
     second, one of the four sentences after the first). */
  near(both.gain, (5 * 2 / 5) * 70 / 70 + 10 + 15 / 4);
});

/* ---- a line picked from a sentence of the deck ---- */

test("a line picked from a sentence card of the deck is not a second sentence", () => {
  const book = wordCard("book", ["كتاب"], "noun");
  const have = sentenceCard("have", "عندي كتاب", ["book"]);
  const scene = { id: "sc", lang: "ar-PS", speakers: ["A", "B"],
    lines: [{ ar: "عندي كتاب", en: "have", who: 0, from: "have", uses: ["book"] }, { ar: "تمام", en: "fine", who: 1 }] };
  const module = [book, have, scene];
  const q = moduleQuality(module, { lang: ar, pool: module });
  assert.deepEqual(metOf(q, "book"), { "كتاب": 1 }, "still 1 of the 2 it wants");
  assert.equal(checkOf(q, "scene").share, 1, "and the conversation still counts as one");

  const alone = moduleQuality([book, scene], { lang: ar, pool: module });
  assert.deepEqual(metOf(alone, "book"), { "كتاب": 1 }, "without the card in the deck, the line is the sentence");
});

/* ---- a conversation switched off ----
   A safeguard: the editor cannot switch a conversation off, so only a
   hand-made import or a card from before 0.179 could arrive like this.
   See docs/AUDIT-what-teachers-can-make.md. */

test("a conversation switched off is no sentences and no conversation", () => {
  const book = wordCard("book", ["كتاب"], "noun");
  const have = sentenceCard("have", "عندي كتاب", ["book"]);
  const scene = { id: "sc", lang: "ar-PS", speakers: ["A", "B"],
    lines: [{ ar: "وين الكتاب؟", en: "where is the book", who: 0, uses: ["book"] }] };
  const on = moduleQuality([book, have, scene], { lang: ar, pool: [book, have, scene] });
  const off = moduleQuality([book, have, { ...scene, drill: false }], { lang: ar, pool: [book, have, scene] });
  assert.deepEqual(metOf(on, "book"), { "كتاب": 2 });
  assert.deepEqual(metOf(off, "book"), { "كتاب": 1 });
  assert.equal(checkOf(on, "scene").share, 1);
  assert.equal(checkOf(off, "scene").share, 0);
  assert.ok(must(off.score, "a score") < must(on.score, "a score"));
});

/* ---- a line with no words ---- */

test("a line or card with no letters in it is not a sentence", () => {
  const book = wordCard("book", ["كتاب"], "noun");
  const lines = [{ ar: "عندي كتاب", en: "I have a book", who: 0, uses: ["book"] }];
  const scene = { id: "sc", lang: "ar-PS", speakers: ["A", "B"], lines };
  const dotted = { ...scene, lines: [...lines, { ar: ".", en: ".", who: 1 }] };
  const dot = sentenceCard("dot", "…", []);
  const plain = moduleQuality([book, scene], { lang: ar, pool: [book, scene] });
  const withDot = moduleQuality([book, dotted, dot], { lang: ar, pool: [book, dotted, dot] });
  assert.equal(withDot.score, plain.score);
  assert.deepEqual(withDot.checks, plain.checks);
  assert.deepEqual(withDot.fixes, plain.fixes);
});

/* ---- the conversation's own 5 points ---- */

test("where every check applies, the score is the points earned: 25 for untaught words, 5 for a conversation, the rest scaled to 70", () => {
  const frame = speaking(null, null);
  const book = { id: "book", lang: "ar-PS", category: "noun",
    forms: [{ id: "book", ar: "كتاب", en: "book", lat: "ktaab", clips: ["c"], images: ["i"] }] };
  const have = { id: "have", lang: "ar-PS", uses: ["book"],
    forms: [{ id: "have", ar: "عندي كتاب", en: "I have a book", lat: "3indi ktaab" }] };
  const scene = { id: "sc", lang: "ar-PS", speakers: ["A", "B"],
    lines: [{ ar: "وين الكتاب؟", en: "where", who: 0, uses: ["book"], clips: ["c"], lat: "ween" }] };
  const module = [speak, book, frame, have, scene];
  const pool = [...pronouns, ...module];
  const q = moduleQuality(module, { lang: ar, pool, earlier: [book] });
  assert.ok(q.checks.every((/** @type {any} */ c) => c.applies), JSON.stringify(q.checks));
  const fixed = (/** @type {any} */ c) => c.key === "scene" || c.key === "untaught";
  const rest = q.checks.filter((/** @type {any} */ c) => !fixed(c));
  const total = rest.reduce((/** @type {number} */ t, /** @type {any} */ c) => t + c.weight, 0);
  assert.equal(total, 85, "45, 5, 5 and six checks of 5");
  const earned = rest.reduce((/** @type {number} */ t, /** @type {any} */ c) => t + c.weight * c.share, 0) * 70 / total
    + 25 * checkOf(q, "untaught").share + 5 * checkOf(q, "scene").share;
  assert.equal(q.score, Math.round(earned));
});

test("a conversation is worth 5 points whatever else applies", () => {
  const here = { id: "here", lang: "ar-PS", category: "adverb", forms: [{ ar: "هون", en: "here" }] };
  /* One sentence with a blank, reviewed and approved, linked through its
     blank, and every word in it taught. */
  const frame = { id: "f", lang: "ar-PS", sentence: true, review: { ok: ["k"] },
    forms: [{ id: "f", ar: "{{name}} هون", en: "{{name}} is here" }] };
  const partsOf = () => [{ id: "f", combos: 1, cut: false, list: [{ key: "k", ar: "سارة هون", en: "Sarah is here", lat: "", took: {} }] }];
  const known = [here, frame];
  const q = moduleQuality([frame], { lang: ar, pool: known, known, partsOf });
  /* Sentences, review and length apply, and share the 95: all earned. */
  assert.equal(q.score, 95, "it was 80, the conversation's points being a fifth of what applied");
  assert.equal(must(q.fixes.find((f) => f.key === "scene"), "the conversation fix").gain, 5);

  const scene = { id: "sc", lang: "ar-PS", speakers: ["A", "B"],
    lines: [{ ar: "هون", en: "here", who: 0, uses: ["here"], clips: ["c"], lat: "hoon" }] };
  const withScene = moduleQuality([frame, scene], { lang: ar, pool: [...known, scene], known, partsOf });
  assert.equal(withScene.score, 100);
});

/* ---- a form with two answers, recorded and spelt answer by answer ---- */

test("a form with two answers is recorded and spelt only when each answer is", () => {
  /** @param {any[]} answers @returns {any} */
  const fineWith = (answers) => ({ id: "fine", lang: "ar-PS", category: "adjective", forms: [{
    id: "fine", en: "fine", images: ["i"],
    ar: answers.map((a) => a.text).join(ALT_SEP),
    lat: answers.map((a) => a.lat).join(ALT_SEP),
    clips: [...new Set(answers.flatMap((a) => a.clips || []))],
    answers,
  }] });
  const half = fineWith([{ text: "تمام", lat: "tamaam", clips: ["c1"] }, { text: "منيح", lat: "" }]);
  const q = moduleQuality([half], { lang: ar, pool: [half] });
  assert.equal(checkOf(q, "recordings").share, 0, "the second answer has no voice");
  assert.equal(checkOf(q, "pronunciation").share, 0, "and no pronunciation");

  const whole = fineWith([{ text: "تمام", lat: "tamaam", clips: ["c1"] }, { text: "منيح", lat: "mniih", clips: ["c2"] }]);
  const q2 = moduleQuality([whole], { lang: ar, pool: [whole] });
  assert.equal(checkOf(q2, "recordings").share, 1);
  assert.equal(checkOf(q2, "pronunciation").share, 1);

  /* A card from before answers had recordings of their own shares the
     form's among them, and reads as it always did. */
  const old = { id: "old", lang: "ar-PS", category: "adjective", forms: [{
    id: "old", en: "fine", ar: ["تمام", "منيح"].join(ALT_SEP), lat: ["tamaam", "mniih"].join(ALT_SEP), clips: ["c1"] }] };
  assert.equal(checkOf(moduleQuality([old], { lang: ar, pool: [old] }), "recordings").share, 1);
});

/* ---- when the score is shown (0.709) ---- */

test("a module of plain words with nothing recorded and no sentence has no score shown", () => {
  const door = { id: "q1", lang: "ar-PS", category: "noun", forms: [{ id: "q1", ar: "باب", en: "door", lat: "baab" }] };
  const dog = { id: "q2", lang: "ar-PS", category: "noun", forms: [{ id: "q2", ar: "كلب", en: "dog", lat: "kalb" }] };
  const q = moduleQuality([door, dog], { lang: ar, pool: [door, dog], known: [door, dog] });
  assert.notEqual(q.score, null, "the module is scored, only not shown");
  assert.equal(qualityShown(q), false);
});

test("one recorded word is enough for the score to be shown", () => {
  const door = { id: "q1", lang: "ar-PS", category: "noun", forms: [{ id: "q1", ar: "باب", en: "door", lat: "baab", clips: ["h1"] }] };
  const dog = { id: "q2", lang: "ar-PS", category: "noun", forms: [{ id: "q2", ar: "كلب", en: "dog", lat: "kalb" }] };
  const q = moduleQuality([door, dog], { lang: ar, pool: [door, dog], known: [door, dog] });
  assert.equal(qualityShown(q), true);
});

test("one sentence is enough for the score to be shown", () => {
  const door = { id: "q1", lang: "ar-PS", category: "noun", forms: [{ id: "q1", ar: "باب", en: "door", lat: "baab" }] };
  const open = { id: "q3", lang: "ar-PS", uses: ["q1"], forms: [{ id: "q3", ar: "سكّر الباب", en: "close the door", lat: "sakker il-baab" }] };
  const q = moduleQuality([door, open], { lang: ar, pool: [door, open], known: [door, open] });
  assert.equal(qualityShown(q), true);
});

/* ---- what the Quality tab says about each card (0.812) ---- */

test("a repeated word names the card it repeats", () => {
  const word = (/** @type {string} */ id, /** @type {string} */ w, /** @type {string} */ en) =>
    ({ id, lang: "ar-PS", category: "noun", forms: [{ ar: w, en }] });
  /* Two doors and a house: the second door repeats the first; the third
     door repeats the first too, the first card to have the word. */
  const module = [word("a", "باب", "door"), word("h", "بيت", "house"), word("b", "باب", "door"), word("c", "باب", "door")];
  const q = moduleQuality(module, { lang: ar, pool: module });
  assert.deepEqual(q.repeats, [{ id: "b", of: "a" }, { id: "c", of: "a" }]);
  assert.deepEqual(must(q.fixes.find((f) => f.key === "repeats"), "the repeats fix").cards, ["b", "c"]);
});

test("a long sentence says how many words it has and the limit; one at the limit is not long", () => {
  const door = wordCard("door", ["باب"], "noun");
  /* Arabic's limit is 12: thirteen words is long, twelve is not. A card
     with two answers is as long as its longer one. */
  const thirteen = sentenceCard("s13", [Array(5).fill("باب").join(" "), Array(13).fill("باب").join(" ")].join(ALT_SEP), ["door"]);
  const twelve = sentenceCard("s12", Array(12).fill("باب").join(" "), ["door"]);
  const module = [door, thirteen, twelve];
  const q = moduleQuality(module, { lang: ar, pool: module });
  assert.deepEqual(q.long, [{ id: "s13", words: 13, limit: 12 }]);
});

test("a module of words and no sentences names every word in its suggestion", () => {
  const a = wordCard("a", ["باب"], "noun");
  const b = wordCard("b", ["بيت"], "noun");
  const q = moduleQuality([a, b], { lang: ar, pool: [a, b] });
  /* Every word is short of all its sentences, so the words suggestion is
     "Use 2 words in more sentences" and names both, in module order. */
  const fix = must(q.fixes.find((f) => f.key === "words"), "the words fix");
  assert.equal(fix.title, "Use 2 words in more sentences");
  assert.deepEqual(fix.cards, ["a", "b"]);
});

test("untaught words cost 10 from the first sentence, and the rest in proportion, so mending one always raises the score (0.823)", () => {
  near(untaughtShare(0, 10), 1);
  near(untaughtShare(1, 10), 0.6, "the first costs 10 of 25, whatever the module's size");
  near(untaughtShare(1, 300), 0.6);
  near(untaughtShare(10, 10), 0, "every sentence: all 25");
  for (let n = 1; n <= 20; n++) assert.ok(untaughtShare(n - 1, 20) > untaughtShare(n, 20), `mending the ${n}th still gains`);
});

test("a sentence with untaught words is always a suggestion, however many sentences the module has", () => {
  const door = wordCard("door", ["باب"], "noun");
  /* 250 well-made sentences and one with a word nobody teaches. Until
     0.823 that was worth 10 × 1/251 ≈ 0.04 points, under the 0.05 other
     suggestions need; now the first such sentence costs 10 of the 25
     however many good ones there are. */
  const good = Array.from({ length: 250 }, (_, i) => sentenceCard(`g${i}`, "باب باب", ["door"]));
  const odd = sentenceCard("odd", "باب زمرد", ["door"]);
  const module = [door, ...good, odd];
  const q = moduleQuality(module, { lang: ar, pool: module });
  const fix = must(q.fixes.find((f) => f.key === "unknown"), "the untaught fix");
  near(fix.gain, 10);
  assert.deepEqual(fix.cards, ["odd"]);
  assert.deepEqual(q.untaught.map((u) => u.id), ["odd"]);
  assert.deepEqual(fix.untaught, [0]);
});

test("every sentence with untaught words is claimed by exactly one suggestion that lists it", () => {
  const door = wordCard("door", ["باب"], "noun");
  /* Linked with an untaught word: "unknown". Unlinked with one: "both".
     A conversation with one line of each: two entries with one id. */
  const linked = sentenceCard("linked", "باب زمرد", ["door"]);
  const loose = sentenceCard("loose", "باب ياقوت", []);
  const scene = { id: "sc", lang: "ar-PS", speakers: ["A", "B"],
    lines: [{ ar: "باب عقيق", en: "x", who: 0, uses: ["door"] }, { ar: "باب مرجان", en: "y", who: 1 }] };
  const module = [door, linked, loose, scene];
  const q = moduleQuality(module, { lang: ar, pool: module });
  const under = (/** @type {number} */ at) => q.fixes.filter((f) => (f.untaught || []).includes(at));
  assert.deepEqual(q.untaught.map((u, at) => [u.id, under(at).map((f) => f.key).join()]),
    [["linked", "unknown"], ["loose", "both"], ["sc", "unknown"], ["sc", "both"]]);
  for (const [at, u] of q.untaught.entries()) {
    assert.ok(must(under(at)[0], "its suggestion").cards?.includes(u.id), `${u.id} is among its suggestion's cards`);
  }
});

test("the tab shows the top three, then words the course doesn't teach, then the rest behind More", () => {
  const fix = (/** @type {string} */ key, /** @type {number} */ gain) => ({ key, gain, title: key, text: "" });
  const fixes = [fix("words", 40), fix("confirm", 10), fix("recordings", 5), fix("pictures", 4),
    fix("both", 2), fix("long", 1), fix("unknown", 0.04)];
  const { top, always, rest } = fixesShown(fixes);
  assert.deepEqual(top.map((f) => f.key), ["words", "confirm", "recordings"]);
  assert.deepEqual(always.map((f) => f.key), ["both", "unknown"], "outranked, and shown all the same");
  assert.deepEqual(rest.map((f) => f.key), ["pictures", "long"], "in the same order, most points first");
  const inTop = fixesShown([fix("unknown", 9), fix("words", 5)]);
  assert.deepEqual([inTop.top.length, inTop.always.length, inTop.rest.length], [2, 0, 0], "never shown twice");
});

/* ---- what the teacher already has (0.813) ---- */

test("an untaught word names the teacher's own card that teaches it; a known card makes it taught", () => {
  const door = wordCard("door", ["باب"], "noun");
  const said = sentenceCard("s", "باب زمرد", ["door"]);
  const emerald = wordCard("emerald", ["زمرد"], "noun");
  const module = [door, said];
  const q = moduleQuality(module, { lang: ar, pool: module.concat([emerald]), known: module, pending: true, own: [emerald] });
  assert.deepEqual(q.untaught.map((u) => [u.words, u.have]), [[["زمرد"], { "زمرد": ["emerald"] }]]);
  /* Taught by the course already: not untaught at all, so nothing to add. */
  const known = moduleQuality(module, { lang: ar, pool: module.concat([emerald]), known: module.concat([emerald]), pending: true, own: [emerald] });
  assert.deepEqual(known.untaught, []);
});

test("a short word is offered the teacher's sentences that would count, those with a form it lacks first", () => {
  /* كتاب is met three times, so only كتب (needed once) is lacking. */
  const book = wordCard("book", ["كتاب", "كتب"], "noun");
  const a = sentenceCard("a", "عندي كتاب", ["book"]);
  const b = sentenceCard("b", "شفت كتاب", ["book"]);
  const c = sentenceCard("c", "بدي كتاب", ["book"]);
  const known = /** @type {any[]} */ ([book, a, b, c, wordCard("have", ["عندي"]), wordCard("saw", ["شفت"]), wordCard("want", ["بدي"])]);
  const sing = sentenceCard("sing", "عندي كتاب", []);
  const plur = sentenceCard("plur", "عندي كتب", []);
  const holed = sentenceCard("holed", "عندي {{noun}} كتب", []);
  const scene = { id: "sc", lang: "ar-PS", speakers: ["A", "B"], lines: [{ ar: "عندي كتب", en: "x", who: 0 }] };
  const elsewhere = { id: "no", lang: "ar-PS", forms: [{ ar: "عندي قلم", en: "pen" }] };
  const own = /** @type {any[]} */ ([sing, holed, scene, elsewhere, plur]);
  const q = moduleQuality([book, a, b, c], { lang: ar, pool: known.concat(own), known, pending: true, own });
  assert.deepEqual(rowOf(q, "book").forms.map((/** @type {any} */ f) => f.met), [3, 0]);
  assert.deepEqual(q.ready, { book: ["plur", "sing"] }, "never a blank, a conversation or a sentence without the word");
  /* And the form each holds, the lacking plural first (0.818). */
  assert.deepEqual(q.readyForm, { book: { plur: "كتب", sing: "كتاب" } });
  /* Without the open page, nothing is read and the score is the same. */
  const plain = moduleQuality([book, a, b, c], { lang: ar, pool: known.concat(own), known, own });
  assert.deepEqual(plain.ready, {});
  assert.ok(plain.untaught.every((u) => !u.have));
  assert.equal(plain.score, q.score);
});

test("among sentences that would count, those with no untaught word, then the shortest, come first", () => {
  const book = wordCard("book", ["كتاب"], "noun");
  const known = /** @type {any[]} */ ([book, wordCard("have", ["عندي"]), wordCard("big", ["كبير"])]);
  const long = sentenceCard("long", "عندي كتاب كبير", []);
  const shortOne = sentenceCard("short", "عندي كتاب", []);
  const odd = sentenceCard("odd", "كتاب زمرد", []);
  const own = [odd, long, shortOne];
  const q = moduleQuality([book], { lang: ar, pool: known.concat(own), known, pending: true, own });
  assert.deepEqual(q.ready.book, ["short", "long", "odd"]);
});

test("reading 2,000 of the teacher's cards for the open module stays quick", () => {
  /* Made-up words: a module of 30, and 1,000 words and 1,000 sentences
     outside it, every sentence holding one of the module's words. */
  const letters = "بتثجحخدذرزسشصضطظعغفقكلمنهوي";
  const wordAt = (/** @type {number} */ i) => [0, 1, 2].map((k) => letters[(i * 7 + k * 13) % letters.length]).join("") + letters[i % 5];
  const module = Array.from({ length: 30 }, (_, i) => wordCard(`m${i}`, [wordAt(i), wordAt(i) + "ات"], "noun"));
  const words = Array.from({ length: 1000 }, (_, i) => wordCard(`w${i}`, [wordAt(i + 100)], "noun"));
  const sentences = Array.from({ length: 1000 }, (_, i) => sentenceCard(`s${i}`, `${wordAt(i % 30)} ${wordAt(100 + i)} ${wordAt(300 + i)}`, []));
  const own = /** @type {any[]} */ (words).concat(sentences);
  const t = performance.now();
  const q = moduleQuality(module, { lang: ar, pool: module.concat(own), known: module, pending: true, own });
  const ms = performance.now() - t;
  assert.equal(Object.keys(q.ready).length, 30);
  assert.ok(ms < 1500, `${Math.round(ms)} ms`);
  console.log(`# reading 2,000 cards for the Quality tab: ${Math.round(ms)} ms`);
});

/* ---- spotted words, confirmed in place (0.814) ---- */

test("each word spotted in a sentence is listed once, as many as the suggestion counts; a confirmed one is not", () => {
  const book = wordCard("book", ["كتاب", "كتب"], "noun");
  const door = wordCard("door", ["باب"], "noun");
  /* s1: book confirmed, door spotted. s2: book spotted (as its plural) in
     the second of two answers. A conversation: door spotted in line 1. */
  const s1 = sentenceCard("s1", "كتاب باب", ["book"]);
  const s2 = sentenceCard("s2", ["هاد قلم", "هاي كتب"].join(ALT_SEP), []);
  const scene = { id: "sc", lang: "ar-PS", speakers: ["A", "B"], lines: [{ ar: "مرحبا", en: "hi", who: 0 }, { ar: "سكّر الباب", en: "shut the door", who: 1 }] };
  const module = [book, door, s1, s2, scene];
  const q = moduleQuality(module, { lang: ar, pool: module, pending: true });
  assert.deepEqual(q.spotted, [
    { cardId: "s1", line: null, text: "كتاب باب", wordId: "door", form: "باب" },
    { cardId: "s2", line: null, text: "هاي كتب", wordId: "book", form: "كتب" },
    { cardId: "sc", line: 1, text: "سكّر الباب", wordId: "door", form: "باب" },
  ]);
  const fix = must(q.fixes.find((f) => f.key === "confirm"), "the confirm fix");
  assert.match(fix.title, /^Confirm 3 words found in a sentence/);
  assert.equal(fix.text, "The app spotted words of this module inside a sentence. Say whether each is right.");
  assert.deepEqual(moduleQuality(module, { lang: ar, pool: module }).spotted, [], "only for the open module");
});

test("the line under an untaught suggestion names only the words it is given, and says what else to do with none (0.817)", async () => {
  assert.equal(untaughtText("unknown", 2, ["a", "b", "c", "d"]), "No module in the course has a card for: a, b, c. Add cards for them and write 2 more sentences with each, or reword the sentences.");
  assert.equal(untaughtText("unknown", 1, []), "Reword this sentence, or write more sentences with this module's words first.");
  assert.equal(untaughtText("both", 1, []), "Choose which words it practises.");
  assert.match(untaughtText("starved-unknown", 2, ["x"]), /approve its sentences, and add cards for: x\.$/);
  assert.doesNotMatch(untaughtText("starved-unknown", 2, []), /add cards for/);
});

/* ---- 0.820: the owner's answers to the review of the score ---- */

test("pictures are asked of nouns, unless none fits, and counted on any word that has one", () => {
  const noun = (/** @type {string} */ id, /** @type {string} */ w, extra = {}) => ({ ...wordCard(id, [w], "noun"), ...extra });
  const door = noun("door", "باب");
  const freedom = { ...noun("freedom", "حرية"), forms: [{ id: "freedom", ar: "حرية", en: "freedom", noPicture: true }] };
  const because = wordCard("because", ["لأنه"], "conjunction");
  const big = { ...wordCard("big", ["كبير"], "adjective"), forms: [{ id: "big", ar: "كبير", en: "big", images: ["i"] }] };
  const module = [door, freedom, because, big];
  const q = moduleQuality(module, { lang: ar, pool: module });
  /* Asked: the door (a noun) and big (it has one). Not freedom (none
     fits) nor because (no noun, no picture). One of two. */
  near(checkOf(q, "pictures").share, 1 / 2);
  assert.deepEqual(must(q.fixes.find((f) => f.key === "pictures"), "the picture fix").cards, ["door"]);
  const words = [freedom, because];
  assert.equal(checkOf(moduleQuality(words, { lang: ar, pool: words }), "pictures").applies, false, "nothing to ask a picture of");
});

test("a unit earns points for bringing back an earlier unit's words; a deck is not asked", () => {
  const house = wordCard("house", ["بيت"], "noun");
  const book = wordCard("book", ["كتاب"], "noun");
  const back = sentenceCard("s1", "الكتاب بالبيت", ["book"]);
  const fresh = sentenceCard("s2", "عندي كتاب", ["book"]);
  const fresh2 = sentenceCard("s3", "شفت كتاب", ["book"]);
  const known = [house, book, wordCard("have", ["عندي"]), wordCard("saw", ["شفت"])];
  const score = (/** @type {any[]} */ cards, /** @type {any} */ earlier) =>
    moduleQuality(cards, { lang: ar, pool: known.concat(cards), known, ...(earlier ? { earlier } : {}) });
  assert.equal(checkOf(score([book, back, fresh], null), "earlier").applies, false, "a deck, or a first unit: not asked");
  assert.equal(checkOf(score([book, back, fresh], [house]), "earlier").share, 1, "one of two sentences brings بيت back: half is full marks");
  near(checkOf(score([book, back, fresh, fresh2], [house]), "earlier").share, 2 / 3, "one of three: two thirds");
  assert.equal(checkOf(score([book, fresh, fresh2], [house]), "earlier").share, 0, "none of them");
  const fix = must(score([book, fresh, fresh2], [house]).fixes.find((f) => f.key === "earlier"), "the earlier fix");
  assert.match(fix.text, /in 1 more sentence\./, "half of two is one");
  assert.deepEqual(fix.cards, ["s2", "s3"]);
  /* A small word an earlier unit has a card for brings nothing back. */
  const small = sentenceCard("s4", "في كتاب", ["book"]);
  assert.equal(checkOf(score([book, small], [wordCard("in", ["في"])]), "earlier").share, 0);
});

test("a verb's own examples are read for untaught words, and a card never practised teaches nothing", () => {
  const eat = {
    id: "eat", lang: "ar-PS", category: "verb",
    forms: [{ id: "eat", ar: "أكل", en: "to eat" }, { id: "sub-i", row: "subjunctive", col: "i", ar: "آكل", en: "eat" }],
    examples: [{ ar: "لازم {{verb}} هلأ", en: "{{verb-who}} must {{verb-plain}} now" }],
  };
  const must_ = wordCard("must", ["لازم"]);
  const q = moduleQuality([eat], { lang: ar, pool: [eat, must_], known: [eat, must_] });
  assert.deepEqual(q.untaught, [{ id: "eat", text: "لازم {{verb}} هلأ", words: ["هلأ"], example: 0 }]);
  near(checkOf(q, "untaught").share, 0.6);
  const now = wordCard("now", ["هلأ"]);
  const taught = moduleQuality([eat], { lang: ar, pool: [eat, must_, now], known: [eat, must_, now] });
  assert.deepEqual(taught.untaught, []);
  const never = { ...now, drill: false };
  const unpractised = moduleQuality([eat], { lang: ar, pool: [eat, must_, never], known: [eat, must_, never] });
  assert.deepEqual(unpractised.untaught.map((u) => u.words), [["هلأ"]], "a card nobody is asked teaches nothing");
});
