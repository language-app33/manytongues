// @ts-check
/*
 * The practices of a verb's tense as a whole: seeing the pattern, reading
 * the forms, who a form is about (read and heard), filling the row, and
 * changing the person.
 *
 * Each is offered where the language's verb table names it, on the cells
 * of a tense with something to tell apart, and never on the cell a
 * dictionary cites. The three asked of a whole tense mark every form in
 * it from one answer, and the tense is seen before anything else about it
 * is asked.
 *
 * The verbs here are written as cells and nothing else, which is how a verb
 * was asked before 0.457 and how one still is until its tenses are made
 * (withTenses, on every card a device loads). How the practices are asked
 * once a tense is a skill is tests/tense-skills.test.mjs.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { must, buildOnce } from "./helpers.mjs";

/* Seeded before the trainer is imported, as numbers-session does. A
   session draws one form of each card at random (since 0.455), and about
   one sitting in seven drew both verbs' cited forms, which have no table
   by design — so the test of the table and its practice failed that often
   with nothing wrong. Seeded, it is the same sitting on every run. */
let rolling = 20261022 >>> 0;
Math.random = () => {
  rolling = (Math.imul(rolling, 1664525) + 1013904223) >>> 0;
  return rolling / 4294967296;
};


const built = await buildOnce(["ArabicTrainer.tsx"]);
const { FOLLOW_GAP, afterItsUse, behindItsTable, buildSession, installIndexes, laddered, marksForAnswer, oneNewTable, withRows } = await import(path.join(built, "ArabicTrainer.js"));
const { LANGUAGES, EX, TYPES, verbOf, keysFor } = await import("../src/languages.ts");
const drills = await import("../src/verb-drills.ts");
const { drillFits, whoChoices, whoIsRight, whoAllRight, meaningWithoutWho, meaningWithWho, rowMarks, shiftCue, tenseOf, drillTable } = drills;

const AR = LANGUAGES["ar-PS"];
const HE = LANGUAGES["he-IL"];
const VI = LANGUAGES["vi"];
const settings = { language: "ar-PS" };
const PRACTICES = ["vpattern", "vread", "vwho", "vwhorec", "vrow", "vshift"];

/** @param {string} id @param {string} ar @param {string} en @param {string} lat @param {string} row @param {string} col */
const cell = (id, ar, en, lat, row, col) => ({ id, ar, en, lat, lang: "ar-PS", row, col, s: {} });

/** To write, in the present and the cited past. بتكتب is both "you (m)" and "she". */
const verb = () => /** @type {any} */ ({
  id: "v1", tags: [], created: 1, lang: "ar-PS", kind: "word", category: "verb", name: "to write",
  forms: [
    { id: "v1", ar: "كتب", en: "to write", lat: "katab", lang: "ar-PS", s: {} },
    cell("p-i", "بكتب", "I write", "baktub", "present", "i"),
    cell("p-youm", "بتكتب", "you (m) write", "btiktub", "present", "you-m"),
    cell("p-youf", "بتكتبي", "you (f) write", "btiktbi", "present", "you-f"),
    cell("p-he", "بيكتب", "he writes", "biktub", "present", "he"),
    cell("p-she", "بتكتب", "she writes", "btiktub", "present", "she"),
    cell("p-they", "بيكتبوا", "they write", "biktbu", "present", "they"),
    cell("x-he", "كتب", "he wrote", "katab", "past", "he"),
  ],
});
const cellOf = (/** @type {any} */ card, /** @type {string} */ id) => must(card.forms.find((/** @type {any} */ f) => f.id === id), id);

/** Plain words, so a session has more than the verb to deal. */
const words = (/** @type {number} */ n) =>
  Array.from({ length: n }, (_, i) => /** @type {any} */ ({
    id: `w${i + 1}`, tags: [], created: i + 2, lang: "ar-PS", kind: "word",
    forms: [{ id: `w${i + 1}`, ar: `كلمة${i + 1}`, en: `word ${i + 1}`, lat: `kilma${i + 1}`, lang: "ar-PS", s: {} }],
  }));

test("Arabic and Hebrew offer every practice on their verb tables; Vietnamese offers none", () => {
  assert.deepEqual([...(must(verbOf(AR), "Arabic's verbs").practices || [])].sort(), [...PRACTICES].sort());
  assert.deepEqual([...(must(verbOf(HE), "Hebrew's verbs").practices || [])].sort(), [...PRACTICES].sort());
  assert.equal((must(verbOf(VI), "Vietnamese's verbs").practices || []).length, 0);
  for (const t of PRACTICES) {
    assert.ok(TYPES.includes(t), `${t} is scheduled`);
    assert.ok(EX[t].verbDrill, `${t} is a verb practice`);
  }
});

test("each practice stands on the level it was planned for", () => {
  const levels = Object.fromEntries(PRACTICES.map((t) => [t, EX[t].level]));
  assert.deepEqual(levels, { vpattern: 1, vread: 1, vwho: 1, vwhorec: 1, vrow: 2, vshift: 3 });
});

test("a verb practice keeps one schedule per form, whatever the form accepts", () => {
  const form = { id: "f", ar: "بكتب / باكتب", en: "I write", lat: "baktub", s: {} };
  for (const t of PRACTICES) assert.deepEqual(keysFor(form, t), [t], t);
});

test("a cell of a tense with something to tell apart can be asked every practice", () => {
  const v = verb();
  for (const t of PRACTICES) assert.ok(drillFits(v, cellOf(v, "p-she"), t, AR), t);
});

test("the cell a dictionary cites is asked none of them", () => {
  const v = verb();
  for (const t of PRACTICES) assert.equal(drillFits(v, cellOf(v, "x-he"), t, AR), false, t);
});

test("a tense of one person, or of forms all spelt alike, has nothing to practise", () => {
  const one = verb();
  one.forms = one.forms.filter((/** @type {any} */ f) => !f.row || f.col === "he");
  assert.equal(drillFits(one, cellOf(one, "p-he"), "vwho", AR), false, "one person");
  const alike = verb();
  alike.forms = alike.forms.filter((/** @type {any} */ f) => !f.row || f.id === "p-youm" || f.id === "p-she");
  assert.equal(drillFits(alike, cellOf(alike, "p-she"), "vrow", AR), false, "two persons, one spelling");
});

test("a word, and a language whose table names no practice, are asked none of them", () => {
  const v = verb();
  assert.equal(drillFits(v, cellOf(v, "v1"), "vwho", AR), false, "the card's own word");
  const hue = { ...cellOf(v, "p-he"), row: "plain", col: "any" };
  assert.equal(drillTable(VI, hue), null);
});

test("the tense is laid out by person, two forms spelt the same kept as two rows", () => {
  const v = verb();
  const tense = must(tenseOf(v, verbOf(AR), "present"), "the present");
  assert.deepEqual(tense.places.map((/** @type {any} */ p) => p.person.id), ["i", "you-m", "you-f", "he", "she", "they"]);
});

test("who a form is about: every person spelt the same is right", () => {
  const v = verb();
  const tense = must(tenseOf(v, verbOf(AR), "present"), "the present");
  const she = cellOf(v, "p-she");
  const { right, wrong } = whoChoices(tense, she, AR, (/** @type {string} */ a, /** @type {string} */ b) => Math.abs(a.length - b.length), 4);
  assert.deepEqual(right.map((/** @type {any} */ p) => p.id).sort(), ["she", "you-m"]);
  assert.ok(!wrong.some((/** @type {any} */ p) => p.id === "she" || p.id === "you-m"), "neither is offered as wrong");
  assert.ok(whoIsRight(tense, she, "you-m", AR), "you (m) is as right as she");
  assert.equal(whoIsRight(tense, she, "you-f", AR), false, "you (f) is not");
});

test("who a form is about: every right person is to be ticked, and only they (0.586)", () => {
  const v = verb();
  const tense = must(tenseOf(v, verbOf(AR), "present"), "the present");
  const she = cellOf(v, "p-she");
  const { right, wrong } = whoChoices(tense, she, AR, (/** @type {string} */ a, /** @type {string} */ b) => Math.abs(a.length - b.length), 4);
  assert.equal(right.length + wrong.length, 4, "both right persons and two wrong ones");
  assert.ok(wrong.length >= 1, "never only right ones on offer");
  assert.equal(whoAllRight(tense, she, ["she", "you-m"], AR), true, "both ticked");
  assert.equal(whoAllRight(tense, she, ["she"], AR), false, "one of the two left out");
  assert.equal(whoAllRight(tense, she, ["she", "you-m", "you-f"], AR), false, "a wrong one ticked too");
  assert.equal(whoAllRight(tense, she, [], AR), false, "nothing ticked");
});

test("the verb behind its person in the table goes small: 'I like', not 'I Like' (0.821)", () => {
  const persons = [{ id: "i", label: "I" }, { id: "you-m", label: "You (m)" }, { id: "he", label: "He" }];
  assert.equal(meaningWithWho("Like", persons[0], persons), "I like");
  assert.equal(meaningWithWho("Like", persons[1], persons), "You (m) like");
  assert.equal(meaningWithWho("Likes", persons[2], persons), "He likes");
  assert.equal(meaningWithWho("Watch TV", persons[0], persons), "I watch TV", "only the first word");
  assert.equal(meaningWithWho("TV", persons[0], persons), "I TV", "an abbreviation keeps its capitals");
  assert.equal(meaningWithWho("He likes", persons[2], persons), "He likes", "already has its person: as written");
  assert.equal(meaningWithWho("", persons[0], persons), "I");
});

test("the meaning on 'who is it?' says nothing about who", () => {
  const persons = [{ id: "i", label: "I" }, { id: "you-m", label: "you (m)" }, { id: "she", label: "she" }];
  assert.equal(meaningWithoutWho("I keep", persons), "keep");
  assert.equal(meaningWithoutWho("She has", persons), "have");
  assert.equal(meaningWithoutWho("you speak", persons), "speak");
  assert.equal(meaningWithoutWho("live", persons), "live", "nobody on the front: as written");
  assert.equal(meaningWithoutWho("I", persons), "I", "a meaning that is only the person is left alone");
  /* Reported: "lives" over ساكن read as *he*, which is one of three. */
  assert.equal(meaningWithoutWho("lives", persons), "live");
  assert.equal(meaningWithoutWho("He lives here", persons), "live here");
  assert.equal(meaningWithoutWho("Watches", persons), "Watch");
  assert.equal(meaningWithoutWho("studies", persons), "study");
  assert.equal(meaningWithoutWho("goes out", persons), "go out");
  assert.equal(meaningWithoutWho("misses", persons), "miss");
  assert.equal(meaningWithoutWho("is tired", persons), "is tired", "not every -s is a verb for he");
  assert.equal(meaningWithoutWho("to live", persons), "to live");
});

test("'who is it?' reads the marks on the screen", () => {
  /* Reported: عندِك, the kasra saying *you (f)*, wanted *you (m)* too. */
  const places = [
    { person: { id: "you-m", label: "you (m)" }, form: { id: "m", ar: "عندَك", en: "" } },
    { person: { id: "you-f", label: "you (f)" }, form: { id: "f", ar: "عندِك", en: "" } },
    { person: { id: "he", label: "he" }, form: { id: "h", ar: "عنده", en: "" } },
  ];
  const tense = /** @type {any} */ ({ tense: { id: "present", label: "present" }, places });
  const asked = /** @type {any} */ (places[1].form);
  assert.equal(whoAllRight(tense, asked, ["you-f"], AR), true, "the feminine alone");
  assert.equal(whoAllRight(tense, asked, ["you-f", "you-m"], AR), false, "the masculine the kasra rules out");
  assert.equal(whoIsRight(tense, asked, "you-m", AR), false);
  const { right, wrong } = whoChoices(tense, asked, AR, () => 0, 4);
  assert.deepEqual(right.map((p) => p.id), ["you-f"]);
  assert.ok(wrong.some((p) => p.id === "you-m"), "the masculine is on offer as a wrong one");
  /* A form written bare could be either, and still counts. */
  const bare = /** @type {any} */ ({ ...tense, places: [{ ...places[0], form: { id: "m", ar: "عندك", en: "" } }, places[1], places[2]] });
  assert.equal(whoAllRight(bare, asked, ["you-f", "you-m"], AR), true);
  /* And a shadda with its vowel beside the shadda alone is no disagreement. */
  const sh = /** @type {any} */ ({ ...tense, places: [{ ...places[0], form: { id: "m", ar: "بحبّ", en: "" } },
    { ...places[1], form: { id: "f", ar: "بحبَّ", en: "" } }, places[2]] });
  assert.equal(whoIsRight(sh, sh.places[1].form, "you-m", AR), true);
});

test("filling the row: a tile spelt like the right one is right in either place", () => {
  const v = verb();
  const tense = must(tenseOf(v, verbOf(AR), "present"), "the present");
  const placed = {
    i: "بكتب", "you-m": "بتكتب", "you-f": "بتكتبي", he: "بيكتب", she: "بتكتب", they: "بيكتب",
  };
  const marks = rowMarks(tense, placed);
  const byId = Object.fromEntries(marks.map((/** @type {any} */ m) => [m.form.id, m.right]));
  assert.deepEqual(byId, {
    "p-i": true, "p-youm": true, "p-youf": true, "p-he": true, "p-she": true, "p-they": false,
  });
  assert.equal(rowMarks(tense, {}).some((/** @type {any} */ m) => m.right), false, "an empty place is a miss");
});

test("changing the person never starts from a form spelt like the answer", () => {
  const v = verb();
  const tense = must(tenseOf(v, verbOf(AR), "present"), "the present");
  const she = cellOf(v, "p-she");
  for (let seed = 0; seed < 12; seed++) {
    const cue = must(shiftCue(tense, she, AR, () => 0, seed), "a cue");
    assert.notEqual(cue.form.ar, she.ar, `seed ${seed} started from ${cue.person.id}`);
  }
  /* And the one the learner has got furthest with, where one stands out. */
  const rank = (/** @type {any} */ f) => (f.id === "p-they" ? 5 : 0);
  assert.equal(must(shiftCue(tense, she, AR, rank, 3), "a cue").form.id, "p-they");
});

test("a verb's cells climb the practices as well as every other question", () => {
  const v = verb();
  installIndexes([v], settings);
  const keys = laddered(cellOf(v, "p-she"), settings);
  for (const t of ["vpattern", "vread", "vwho", "vrow", "vshift"]) assert.ok(keys.includes(t), t);
  assert.ok(!keys.includes("vwhorec"), "nothing to hear without a recording");
  assert.ok(!laddered(cellOf(v, "x-he"), settings).some((/** @type {string} */ k) => PRACTICES.includes(k)), "the cited cell climbs none");
});

test("a tense is seen before it is asked anything, and dealt once for all its forms", () => {
  const v = verb();
  const items = [v].concat(words(8));
  installIndexes(items, settings);
  /* A session takes one form of the verb, and the cited past is one of
     them: the first of a few sessions that takes the present. */
  const ofVerb = Array.from({ length: 20 }, () => buildSession({ items, settings, inModule: () => true }).exercises
    .filter((/** @type {any} */ e) => e.id === "v1" && e.subId && e.subId.startsWith("p-")))
    .find((list) => list.length > 0) || [];
  assert.ok(ofVerb.length > 0, "the present is dealt");
  assert.equal(ofVerb[0].type, "vpattern", "the table first");
  assert.equal(ofVerb.filter((/** @type {any} */ e) => e.type === "vpattern").length, 1, "one table for the whole tense");
  const after = ofVerb.slice(1);
  assert.ok(after.every((/** @type {any} */ e) => e.follows), `then only its practice: ${after.map((/** @type {any} */ e) => e.type).join(", ")}`);
});

test("once the pattern is got, the rest of the tense's questions are open", () => {
  const v = verb();
  const got1 = { phase: "learning", step: 1, ease: 2.5, interval: 0, due: 0, reps: 1, lapses: 0, right: 1, wrong: 0, skips: 0, near: 0, hints: 0, hist: [1], updated: 1 };
  for (const f of v.forms) if (f.row === "present") f.s = { vpattern: got1 };
  const items = [v].concat(words(8));
  installIndexes(items, settings);
  /* A session takes one form of the verb, and the cited past is one of
     them, so the present is looked for over a few sessions. */
  const ofVerb = Array.from({ length: 10 }, () => buildSession({ items, settings, inModule: () => true }).exercises)
    .flat()
    .filter((/** @type {any} */ e) => e.id === "v1" && e.subId && e.subId.startsWith("p-"));
  assert.ok(ofVerb.some((/** @type {any} */ e) => e.type !== "vpattern"), `asked ${ofVerb.map((/** @type {any} */ e) => e.type).join(", ")}`);
});

test("a verb already learnt goes back to learning until the practices are answered", () => {
  /* The owner's choice: the new questions are on the ladder for everybody,
     so level two is shut on a form whose level-one practices are new. */
  const v = verb();
  const solid = { phase: "review", step: 0, ease: 2.5, interval: 30, due: Date.now() + 86400000, reps: 6, lapses: 0, right: 6, wrong: 0, skips: 0, near: 0, hints: 0, hist: [1, 1], updated: 1 };
  const she = cellOf(v, "p-she");
  installIndexes([v], settings);
  she.s = Object.fromEntries(laddered(she, settings).filter((/** @type {string} */ k) => !PRACTICES.includes(k)).map((/** @type {string} */ k) => [k, solid]));
  installIndexes([v], settings);
  const items = [v].concat(words(8));
  installIndexes(items, settings);
  const got = buildSession({ items, settings, inModule: () => true });
  const asked = got.exercises.filter((/** @type {any} */ e) => e.subId === "p-she").map((/** @type {any} */ e) => e.type);
  assert.ok(!asked.some((/** @type {string} */ t) => EX[t].level > 1), `asked ${asked.join(", ")}`);
});

test("two forms of one tense dealt the same tense question keep the first", () => {
  const v = verb();
  const list = [
    { id: "v1", subId: "p-he", type: "vrow" },
    { id: "v1", subId: "p-she", type: "vrow" },
    { id: "v1", subId: "p-she", type: "vwho" },
    { id: "v1", subId: "x-he", type: "vrow" },
  ];
  const kept = withRows(list, [v]);
  assert.deepEqual(kept.map((/** @type {any} */ e) => `${e.subId} ${e.type}`), ["p-he vrow", "p-she vwho", "x-he vrow"]);
});

test("a tense answered as a whole marks each of its forms on its own", () => {
  const v = verb();
  const he = cellOf(v, "p-he");
  const she = cellOf(v, "p-she");
  const marks = marksForAnswer({
    exercise: { id: "v1", subId: "p-he", type: "vrow" },
    item: he,
    parentItem: v,
    asking: [v],
    settings,
    systems: [],
    correct: false,
    rating: "again",
    practice: false,
    grid: null,
    tense: [{ unit: he, right: true }, { unit: she, right: false }],
  });
  assert.deepEqual(
    marks.map((/** @type {any} */ m) => [m.subId, m.correct, m.advance]),
    [["p-he", true, true], ["p-she", false, true]],
  );
});

/** A phrase that uses the verb: its words include one of the verb's forms. */
const phrase = () => /** @type {any} */ ({
  id: "ph1", tags: [], created: 3, lang: "ar-PS", kind: "phrase", uses: ["v1"],
  forms: [{ id: "ph1", ar: "هي بتكتب رسالة", en: "she is writing a letter", lat: "hiyye btiktub risaale", lang: "ar-PS", s: {} }],
});

test("the tense comes straight after a phrase in the session that uses the verb", () => {
  const items = [verb(), phrase()].concat(words(3));
  installIndexes(items, settings);
  const list = [
    { id: "v1", subId: "p-she", type: "vpattern" },
    { id: "w1", subId: null, type: "ar2en" },
    { id: "ph1", subId: null, type: "ar2en" },
    { id: "w2", subId: null, type: "ar2en" },
  ];
  const got = afterItsUse(list, items, settings);
  assert.deepEqual(got.map((/** @type {any} */ q) => `${q.id}:${q.type}`), ["w1:ar2en", "ph1:ar2en", "v1:vpattern", "w2:ar2en"]);
});

test("with nothing in the session using the verb, the tense stays where it was dealt", () => {
  const items = [verb(), phrase()].concat(words(3));
  installIndexes(items, settings);
  const list = [
    { id: "w1", subId: null, type: "ar2en" },
    { id: "v1", subId: "p-she", type: "vpattern" },
    { id: "v1", subId: "p-he", type: "vwho" },
    { id: "w2", subId: null, type: "ar2en" },
  ];
  assert.deepEqual(afterItsUse(list, items, settings), list, "the verb's own questions are not a use of it");
});

/** A second verb, to have, with a present of its own not yet seen. */
const verb2 = () => /** @type {any} */ ({
  id: "v2", tags: [], created: 1, lang: "ar-PS", kind: "word", category: "verb", name: "to drink",
  forms: [
    { id: "v2", ar: "شرب", en: "to drink", lat: "shirib", lang: "ar-PS", s: {} },
    cell("q-i", "بشرب", "I drink", "bashrab", "present", "i"),
    cell("q-he", "بيشرب", "he drinks", "bishrab", "present", "he"),
    cell("q-she", "بتشرب", "she drinks", "btishrab", "present", "she"),
  ],
});

const at = (/** @type {any[]} */ list, /** @type {(q: any) => boolean} */ f) => list.findIndex(f);

test("a session shows one new tense at most, and asks who it is about a few questions later", () => {
  /* Few enough cards that the session takes both verbs. */
  const items = [verb(), verb2()].concat(words(6));
  installIndexes(items, settings);
  const got = buildSession({ items, settings, inModule: () => true });
  const tables = got.exercises.filter((/** @type {any} */ e) => e.type === "vpattern");
  assert.equal(tables.length, 1, "one table");
  const t = at(got.exercises, (e) => e.type === "vpattern");
  const p = at(got.exercises, (e) => e.follows);
  assert.ok(p > 0, "its practice is dealt");
  const practice = got.exercises[p];
  assert.equal(practice.type, "vwho");
  assert.deepEqual([practice.id, practice.subId], [tables[0].id, tables[0].subId], "about the same tense");
  assert.ok(p - t > FOLLOW_GAP, `with ${FOLLOW_GAP} questions between, not ${p - t - 1}`);
});

test("the practice takes the last question's place, and a table too near the end moves back", () => {
  const items = [verb()].concat(words(8));
  installIndexes(items, settings);
  const list = /** @type {any[]} */ ([1, 2, 3, 4, 5, 6].map((i) => ({ id: `w${i}`, subId: null, type: i % 2 ? "ar2en" : "en2ar" })));
  list.splice(5, 0, { id: "v1", subId: "p-she", type: "vpattern" });
  const got = oneNewTable(list, [], items, settings);
  assert.equal(got.length, list.length, "the same length");
  const t = at(got, (e) => e.type === "vpattern");
  const p = at(got, (e) => e.follows);
  assert.ok(t >= 0 && p - t > FOLLOW_GAP, got.map((/** @type {any} */ q) => `${q.id}:${q.type}`).join(" "));
  assert.equal(got.some((/** @type {any} */ q) => q.id === "w6"), false, "the last question gave its place");
});

test("a session too short for the whole gap closes it up rather than leave the verb out", () => {
  const items = [verb()].concat(words(4));
  installIndexes(items, settings);
  const list = [
    { id: "w1", subId: null, type: "ar2en" },
    { id: "v1", subId: "p-she", type: "vpattern" },
    { id: "w2", subId: null, type: "ar2en" },
  ];
  assert.deepEqual(oneNewTable(list, [], items, settings).map((/** @type {any} */ q) => `${q.id}:${q.type}`),
    ["v1:vpattern", "w1:ar2en", "v1:vwho"]);
  /* And a session of the table alone gets its practice after it. */
  assert.deepEqual(oneNewTable([list[1]], [], items, settings).map((/** @type {any} */ q) => q.type), ["vpattern", "vwho"]);
});

test("\"I don't get it\" keeps the practice behind the table's second showing", () => {
  const table = { id: "v1", subId: "p-she", type: "vpattern" };
  const practice = { id: "v1", subId: "p-she", type: "vwho", follows: true };
  const w = (/** @type {number} */ i) => ({ id: `w${i}`, subId: null, type: "ar2en" });
  /* The table missed at 0, put back at the end by requeueMissed. */
  const list = [table, w(1), w(2), w(3), w(4), practice, w(5), { ...table, retry: true }];
  const got = behindItsTable(list, 1);
  assert.deepEqual(got.map((/** @type {any} */ q) => q.follows ? "practice" : q.type === "vpattern" ? "table" : q.id),
    ["table", "w1", "w2", "w3", "w4", "w5", "table", "practice"]);
  assert.deepEqual(behindItsTable(got, 1), got, "already behind it: left alone");
});
