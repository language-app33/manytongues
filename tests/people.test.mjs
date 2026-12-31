// @ts-check
/*
 * Vietnamese *I* and *you* (0.925): a pair of people chosen together, a
 * sentence written once with them left open, a line saying who is meant,
 * one step at a time, and what a learner writes said by themselves.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { buildOnce } from "./helpers.mjs";
import { LANGUAGES, dimsFor, exOf } from "../src/languages.ts";
import * as P from "../src/people.ts";
import { combosIn, fillForm, fillsOf, refClash, slotTrouble, valuesForTurn } from "../src/variables.ts";
import { sentencesOf } from "../src/review.ts";
import { fillersFor, groupPronouns } from "../src/card-facts.ts";
import { offersFor } from "../src/offers.ts";
import { answerTo, questionsFor, readWays, selfOf, wayTitle, wayWords, withWay } from "../src/learn-ways.ts";

const built = await buildOnce(["ArabicTrainer.tsx"]);
const T = await import(path.join(built, "ArabicTrainer.js"));
const vi = LANGUAGES.vi;
const ROWS = /** @type {P.PeopleRow[]} */ (vi.people);
const NOW = Date.now();

/** A row's card, as the People screen saves it. @returns {any} */
const cardOf = (/** @type {P.PeopleRow} */ row, extra = {}) => ({
  id: `c-${row.id}`, lang: "vi", kind: "word", category: "pronoun", person: row.id, tags: [], created: 1 + ROWS.indexOf(row),
  forms: [{ id: `c-${row.id}`, ar: row.ar, en: P.peopleEnglish(row), lat: "", lang: "vi", s: {}, ...extra }],
});
const ALL = ROWS.map((r) => cardOf(r));
const row = (/** @type {string} */ id) => /** @type {P.PeopleRow} */ (ROWS.find((r) => r.id === id));
const frame = (ar = "{{person-i}} cảm ơn {{person-you}}", en = "I thank you") => /** @type {any} */ ({
  id: "f", lang: "vi", kind: "sentence", sentence: true, tags: [], created: 100,
  forms: [{ id: "f", ar, en, lat: "", lang: "vi", s: {} }],
});
const settings = { language: "vi" };
const CLEARED = { phase: "review", interval: 30, due: NOW + 9e9, reps: 9, ok: 9, runs: 3, days: 3 };

test("every row's id fits where a card's person is kept, and says what it fills", () => {
  assert.equal(new Set(ROWS.map((r) => r.id)).size, ROWS.length);
  for (const r of ROWS) {
    assert.match(r.id, /^[a-z0-9_-]{1,24}$/);
    assert.ok(P.kindOfRow(r.id), r.id);
  }
  assert.match(P.ownPairId("m", "abcdefgh1234567"), /^[a-z0-9_-]{1,24}$/);
  assert.deepEqual(fillsOf(cardOf(row("pp-pair-em-anh"))), ["person-i", "person-you"]);
  assert.deepEqual(fillsOf(cardOf(row("pp-both-em"))), ["person-he", "person-she"]);
  assert.deepEqual(fillsOf(cardOf(row("pp-us"))), ["person-us"]);
  assert.ok(refClash("person-i", []), "no card may take a blank's name");
});

test("a sentence is written once, its English plainly, and makes one sentence for each pair", () => {
  const f = frame();
  assert.equal(slotTrouble(f.forms[0]), null, "the English needs no blank for the people");
  assert.ok(slotTrouble({ ar: "cảm ơn", en: "I thank {{person-you}}" }), "but the script does");
  const made = sentencesOf(f, f.forms[0], ALL.concat([f]), vi);
  const pairs = ROWS.filter((r) => P.kindOfRow(r.id) === "pair");
  assert.equal(made.combos, pairs.length, "I and you are one choice");
  assert.equal(made.list.length, pairs.length);
  const of = (/** @type {string} */ ar) => made.list.find((s) => s.ar === ar);
  assert.deepEqual(of("Em cảm ơn anh")?.said, ["Said to a man a little older"]);
  assert.deepEqual(of("Chị cảm ơn em")?.said, ["Said by a woman to someone a little younger"]);
  assert.equal(of("Em cảm ơn em"), undefined);
  assert.ok(made.list.every((s) => s.en === "I thank you"));
});

test("the pair stays one pair whichever word comes first, and beside another blank", () => {
  const foods = [1, 2, 3].map((n) => ({ id: `n${n}`, lang: "vi", category: "noun", created: n, forms: [{ id: `n${n}`, ar: `món ${n}`, en: `dish ${n}`, lat: "" }] }));
  const f = frame("{{person-you}} cho {{person-i}} {{noun}}", "you give me {{noun}}");
  const fills = fillersFor(f.forms[0], /** @type {any} */ (ALL.concat(/** @type {any} */ (foods))), vi);
  const slots = ["person-you", "person-i", "noun"];
  const combos = combosIn(slots, fills);
  assert.equal(combos, fills["person-i"].length * 3);
  const seen = new Set();
  for (let t = 0; t < combos; t++) {
    const took = /** @type {any} */ (valuesForTurn(slots, fills, t));
    assert.equal(took["person-i"].id, took["person-you"].id);
    seen.add(`${took["person-i"].id} ${took.noun.id}`);
  }
  assert.equal(seen.size, combos, "every one before any twice");
});

test("he, she and we say who they are", () => {
  const said = (/** @type {string} */ slot, /** @type {string} */ en) => {
    const f = frame(`{{${slot}}} mệt`, en);
    return sentencesOf(f, f.forms[0], ALL, vi).list.map((s) => `${s.ar}: ${(s.said || []).join()}`);
  };
  assert.ok(said("person-he", "He is tired").includes("Anh ấy mệt: He is a little older than you"));
  assert.ok(said("person-she", "She is tired").includes("Em ấy mệt: She is a little younger than you"));
  assert.ok(said("person-he", "He is tired").every((s) => !/chị|bà/i.test(s)));
  assert.deepEqual(said("person-us", "We are tired"), ["Chúng ta mệt: We, and you too"]);
  assert.deepEqual(said("person-we", "We are tired"), ["Chúng tôi mệt: We, but not you"]);
  assert.deepEqual(said("person-they", "They are tired"), ["Họ mệt: "]);
});

test("a pair of the teacher's own says who in the teacher's words", () => {
  const own = { ...cardOf({ id: P.ownPairId("", "abc"), step: 5, ar: "em · thầy", to: "a teacher" }), name: "a teacher" };
  const f = frame();
  assert.deepEqual(sentencesOf(f, f.forms[0], [own], vi).list.map((s) => [s.ar, s.said]), [["Em cảm ơn thầy", ["Said to a teacher"]]]);
  const his = P.peopleRowOf({ category: "pronoun", person: P.ownPairId("m", "abc"), name: "a pupil" }, ROWS);
  assert.equal(P.peopleLine(/** @type {any} */ (his), "person-i"), "Said by a man to a pupil");
});

test("a row switched off is lent nowhere and not listed in the set", () => {
  const off = cardOf(row("pp-pair-em-anh"), { ask: false, lend: false });
  assert.equal(P.isPersonOff(off), true);
  const f = frame();
  assert.equal(sentencesOf(f, f.forms[0], [off], vi).combos, 0);
  const set = /** @type {any} */ (groupPronouns([off, cardOf(row("pp-pair-toi-ban"))])[0]);
  assert.equal(set.name, "People");
  assert.deepEqual(set.members, ["c-pp-pair-toi-ban"]);
});

test("Who says what? is a pair's, and a pair is asked nothing it cannot answer", () => {
  const on = (/** @type {any} */ card) => offersFor({
    units: [{ unit: { ...card.forms[0], recs: [{ id: "r" }] }, isSub: false }], lang: vi, card, matesFor: () => 9, heardFor: () => 9,
  }).filter((o) => o.ready).map((o) => o.type);
  assert.deepEqual(on(cardOf(row("pp-pair-em-anh"))), ["ar2pick", "whosays"]);
  assert.deepEqual(on(cardOf(row("pp-he-anh"))).sort(), ["ar2pick", "en2ar", "en2pick", "rec2ar"]);
  assert.ok(!on({ id: "n", lang: "vi", category: "noun", forms: [{ id: "n", ar: "sách", en: "book" }] }).includes("whosays"));
  assert.equal(P.peopleScene(row("pp-pair-anh-em"), "m"), "You are talking to someone a little younger.");
  assert.equal(P.peopleScene(row("pp-pair-anh-em"), "f"), "A man is talking to someone a little younger.");
  assert.equal(P.peopleScene(row("pp-pair-anh-em"), ""), "A man is talking to someone a little younger.");
  assert.equal(P.peopleScene(row("pp-pair-me-con"), "m"), "A woman is talking to her child.");
  const child = ROWS.find((r) => r.id === "pp-pair-co-chau");
  assert.ok(child);
  for (let turn = 0; turn < 12; turn++) {
    const set = P.whoTiles(child.ar, ROWS.map((r) => r.ar).filter((a) => a.includes("·")), turn, child.also);
    assert.equal(set.length, 6);
    assert.ok(!set.includes("bác"), "a word that is right for some speakers is never a wrong answer");
  }
  const tiles = P.whoTiles("em · anh", ROWS.map((r) => r.ar).filter((a) => a.includes("·")), 3);
  assert.equal(tiles.length, 6);
  assert.equal(new Set(tiles).size, 6);
  assert.ok(tiles.includes("em") && tiles.includes("anh"));
  assert.ok(exOf("whosays", vi));
});

/* ---- what a learner is dealt ---- */

const types = (/** @type {any[]} */ items) => T.quietUnits(items, settings);

test("a step opens once the one before it is cleared", () => {
  T.installIndexes(ALL, settings);
  const quiet = types(ALL);
  const stepOf = (/** @type {string} */ id) => row(id.slice(2)).step;
  assert.ok([...quiet].every((id) => stepOf(id) > 1));
  assert.equal(quiet.size, ROWS.filter((r) => r.step > 1).length);
  const known = Object.fromEntries(["ar2pick", "whosays", "en2pick", "en2ar", "rec2ar"].map((k) => [k, CLEARED]));
  const next = ROWS.map((r) => cardOf(r, r.step === 1 ? { s: known } : {}));
  T.installIndexes(next, settings);
  assert.deepEqual([...new Set([...types(next)].map((id) => stepOf(id)))].sort(), [3, 4, 5]);
});

test("a sentence uses only the pairs cleared, and what is written is one's own", () => {
  const known = Object.fromEntries(["ar2pick", "whosays"].map((k) => [k, CLEARED]));
  const some = ["pp-pair-toi-ban", "pp-pair-em-anh", "pp-pair-anh-em", "pp-pair-chi-em"];
  const items = ROWS.map((r) => cardOf(r, some.includes(r.id) ? { s: known } : {}));
  const asked = (/** @type {string} */ type, /** @type {any} */ ways) => {
    const out = new Set();
    for (let ok = 0; ok < 12; ok++) {
      const f = frame();
      f.forms[0].s = { [type]: { ...CLEARED, right: ok, reps: ok } };
      const all = items.concat([f]);
      T.installIndexes(all, { ...settings, ways });
      const cast = T.castQuestion(all, { id: "f", type });
      if (cast) out.add(cast.ar);
    }
    return [...out].sort();
  };
  const everyone = ["Anh cảm ơn em", "Chị cảm ơn em", "Em cảm ơn anh", "Tôi cảm ơn bạn"];
  assert.deepEqual(asked("ar2en", { self: "woman" }), everyone, "read: anybody");
  assert.deepEqual(asked("en2ar", { self: "woman" }), everyone.filter((s) => !s.startsWith("Anh")), "written: hers");
  assert.deepEqual(asked("en2ar", { self: "man" }), everyone.filter((s) => !s.startsWith("Chị")), "written: his");
  assert.deepEqual(asked("en2ar", {}), everyone, "not said: either");
});

test("pairs only met in sentences open a step at a time too", () => {
  const items = ALL.map((c) => ({ ...c, drill: false }));
  const steps = (/** @type {Record<string, number>} */ met) => {
    const out = new Set();
    for (let ok = 0; ok < 20; ok++) {
      const f = frame();
      Object.assign(f.forms[0], { met, s: { ar2en: { ...CLEARED, right: ok, reps: ok } } });
      const all = items.concat([f]);
      T.installIndexes(all, settings);
      const cast = T.castQuestion(all, { id: "f", type: "ar2en" });
      if (cast) out.add(row(String(cast.filled["person-i"]).slice(2)).step);
    }
    return [...out].sort();
  };
  assert.deepEqual(steps({}), [1]);
  assert.deepEqual(steps({ "person-i:c-pp-pair-toi-ban": 1, "person-you:c-pp-pair-toi-ban": 1 }), [1, 2]);
});

/* ---- the question about the learner ---- */

test("only Vietnamese asks which words for I to learn, and says nothing of the words", () => {
  assert.ok(questionsFor([vi]).includes("self"));
  assert.ok(!questionsFor([LANGUAGES["ar-PS"], LANGUAGES["he-IL"]]).includes("self"));
  assert.equal(wayTitle("self", [vi]), "Which words for “I” should you learn?");
  assert.doesNotMatch(JSON.stringify(wayWords("self")), /anh|chị/);
  const ways = withWay({}, "self", "woman");
  assert.equal(answerTo(ways, "self"), "woman");
  assert.equal(selfOf(ways), "f");
  assert.ok(!ways.moved, "no exercise goes away for it");
  assert.equal(readWays({ self: "cat" }).self, undefined);
});

test("Arabic and Hebrew have none of this, and Vietnamese offers the old three forms no more", () => {
  assert.equal(LANGUAGES["ar-PS"].people, undefined);
  assert.equal(LANGUAGES["he-IL"].people, undefined);
  assert.ok(dimsFor(vi, null).every((d) => d.onlyKept));
  /* And an ordinary form is filled as it was. */
  assert.deepEqual(/** @type {any} */ (fillForm({ ar: "اسمي {{name}}", en: "My name is {{name}}" }, { name: { ar: "سارة", en: "Sarah", lat: "" } })).said, undefined);
});
