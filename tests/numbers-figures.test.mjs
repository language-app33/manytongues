/*
 * A number is learnt in the figures its language writes it in.
 *
 * Arabic writes three as ٣, and that is what a learner meets on a price or
 * a bus. So in a language with figures of its own, the top of a number's
 * ladder — where a card's passes are made, and so what "learnt" waits on —
 * asks from those figures alone: ٣ for the word, ٤٧ for a stretch, ٠٧:١٥
 * for the clock. On a key of its own, so a number learnt from 3 before
 * this is asked again from ٣ rather than counted as having been.
 *
 * A language that writes numbers the way English does is untouched.
 *
 * Nothing here holds a word of Arabic: the words are the golden system's.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { must, buildOnce } from "./helpers.mjs";

const here = path.dirname(new URL(import.meta.url).pathname);
const built = await buildOnce(["ArabicTrainer.tsx"]);
const { cardStandings, installIndexes, laddered, marksForAnswer, ownFigures } = await import(path.join(built, "ArabicTrainer.js"));
const { generate, fileIntoModules, componentId, isRangeSkill } = await import(
  path.join(here, "..", "src", "numbers", "generate.ts")
);
const { arComposer } = await import(path.join(here, "..", "src", "numbers", "ar-PS.ts"));
const { arTimeComposer } = await import(path.join(here, "..", "src", "numbers", "ar-PS.time.ts"));
const { askFor, renderAsk } = await import(path.join(here, "..", "src", "numbers", "range.ts"));
const { LANGUAGES, TYPES, levelOf } = await import(path.join(here, "..", "src", "languages.ts"));
const { freshState, standing } = await import(path.join(here, "..", "src", "scheduler.ts"));

const load = (/** @type {string} */ name) =>
  JSON.parse(readFileSync(new URL(`./golden/${name}`, import.meta.url), "utf8"));
/** @type {any} */
const SYS = load("ar-PS.numbers.json").system;
/** @type {any} */
const TIME = load("ar-PS.times.json").system;
const SETS = [{ numbers: SYS, times: TIME }];
const SET = { composer: arComposer, sys: SYS, timeComposer: arTimeComposer, timeSys: TIME };
const settings = { language: "ar-PS" };
const AR = LANGUAGES["ar-PS"];

const generated = generate({ ...SET, now: 1750000000000, numerals: AR.numerals });
const filed = fileIntoModules(generated.items, SET, [
  { title: "Numbers", parts: generated.items.filter(isRangeSkill).map((/** @type {any} */ it) => it.range.id) },
]);
const byId = (/** @type {string} */ id) => must(filed.find((/** @type {any} */ it) => it.id === id), id);
const rangeOf = (/** @type {string} */ id) =>
  must(filed.find((/** @type {any} */ it) => it.range && it.range.id === id), id);
const three = byId(componentId(SYS.id, "unit.3"));
const stretch = rangeOf("numbers:20-99");

/** A schedule kept: right every time, both passes made, next due later. */
const kept = () => ({
  ...freshState(), phase: "review", interval: 30, due: Date.now() + 30 * 86400000,
  reps: 4, right: 4, hist: [1, 1, 1, 1], passes: 2, updated: Date.now() - 86400000,
});

/** Every exercise but the ones named kept, on every form of the card. */
const keptBut = (/** @type {any} */ it, /** @type {string[]} */ left) => ({
  ...it,
  forms: it.forms.map((/** @type {any} */ f) => ({
    ...f,
    s: Object.fromEntries(TYPES.filter((/** @type {string} */ t) => !left.includes(t)).map((/** @type {string} */ t) => [t, kept()])),
  })),
});

const statusOf = (/** @type {any} */ it) => must(standing(cardStandings(it, settings)), "no standing").status;

test("Arabic writes a number in its own figures, a clock's too", () => {
  assert.equal(ownFigures(AR, "47"), "٤٧");
  assert.equal(ownFigures(AR, "1000"), "١٠٠٠");
  assert.equal(ownFigures(AR, "10000"), "١٠\u00A0٠٠٠");
  assert.equal(ownFigures(AR, "07:15"), "٠٧:١٥");
  /* A language that writes them the English way has nothing to add. */
  assert.equal(ownFigures(LANGUAGES["he-IL"], "47"), "");
  assert.equal(ownFigures(AR, ""), "");
});

test("a number card is written out from its figures, never from the English ones", () => {
  assert.equal(three.numeral, "٣");
  for (const form of three.forms) {
    assert.equal(form.numeral, "٣", `${form.id} carries no figure to be asked from`);
    const keys = laddered(form, settings);
    assert.ok(keys.includes("own2ar"), `${form.id} is not asked from ٣`);
    assert.ok(!keys.includes("en2ar"), `${form.id} is still asked from 3`);
  }
  /* A word that is not one number keeps the question it always had. */
  const joiner = byId(componentId(SYS.id, "connector"));
  const keys = laddered(joiner.forms[0], settings);
  assert.ok(keys.includes("en2ar") && !keys.includes("own2ar"));
});

test("a time written out by hand is asked from the clock in its own figures", () => {
  const noon = must(
    filed.find((/** @type {any} */ it) => it.source && /^override:\d+:\d+/.test(it.source.slot) && it.source.systemId === TIME.id),
    "no time written out by hand",
  );
  assert.equal(noon.numeral, ownFigures(AR, noon.forms[0].en));
  assert.match(noon.numeral, /^[٠-٩]+:[٠-٩]+$/);
  assert.ok(laddered(noon.forms[0], settings).includes("own2ar"));
});

test("a stretch and the clock are written out from their figures too", () => {
  const keys = laddered(stretch.forms[0], settings);
  assert.ok(keys.includes("own2num") && !keys.includes("fig2num"));
  const clock = must(filed.find((/** @type {any} */ it) => it.range && it.range.kind === "time"), "no clock");
  const times = laddered(clock.forms[0], settings);
  assert.ok(times.includes("own2time") && !times.includes("fig2time"));
});

test("a question a number gains later does not take away that it was learnt", () => {
  /* A learner from before the Arabic figures were asked: a level finished
     stays finished when a question is added to it (0.924). */
  for (const [it, key] of /** @type {[any, string][]} */ ([[three, "own2ar"], [stretch, "own2num"]])) {
    const others = laddered(it.forms[0], settings).filter((/** @type {string} */ k) => k !== key && levelOf(k) === levelOf(key));
    if (others.length) assert.equal(statusOf(keptBut(it, [key])), "done", key);
    assert.equal(statusOf(keptBut(it, [])), "done");
  }
});

test("answering a number from its figures credits its words on the same question", () => {
  const items = filed.map((/** @type {any} */ it) => keptBut(it, []));
  installIndexes(items, settings, SETS);
  const part = must(items.find((/** @type {any} */ it) => it.id === stretch.id), "no part");
  /* 43: a ten, a unit and the word that joins them. */
  const ask = { ...askFor(part.range, "seed", SYS, arComposer), value: 43 };
  const said = renderAsk(ask, arComposer, SYS, arTimeComposer, TIME);
  const marks = marksForAnswer({
    exercise: { id: part.id, subId: null, type: "own2num", ask },
    item: { ...part.forms[0], ar: said.text, en: said.digits, numeral: ownFigures(AR, said.digits), tokens: said.tokens },
    parentItem: part,
    asking: items,
    settings,
    systems: SETS,
    correct: true,
    rating: "good",
    practice: false,
    grid: null,
  });
  const under = new Map(marks.filter((/** @type {any} */ m) => m.under).map((/** @type {any} */ m) => [m.id, m.under]));
  assert.equal(under.get(componentId(SYS.id, "unit.3")), "own2ar", "three is read as ٣");
  assert.equal(under.get(componentId(SYS.id, "ten.40")), "own2ar", "forty is read as ٤٠");
  assert.equal(under.get(componentId(SYS.id, "connector")), "en2ar", "the joining word has no figure of its own");
});

test("a language that writes numbers the English way is untouched", () => {
  const plain = generate({ ...SET, now: 1750000000000 });
  for (const it of plain.items) {
    assert.equal(it.numeral, undefined);
    for (const form of it.forms) {
      assert.equal(form.numeral, undefined);
      assert.equal(form.rangeFigures, undefined);
    }
  }
});

test("English figures get their commas on the screen, and a sentence's review key does not see them", async () => {
  const { grouped } = await import("../src/numbers/range.ts");
  assert.equal(grouped("999"), "999");
  assert.equal(grouped("1000"), "1,000");
  assert.equal(grouped("123985936"), "123,985,936");
  assert.equal(grouped("1500 books"), "1,500 books");
  assert.equal(grouped("1,500 books"), "1,500 books");

  const { fillForm } = await import("../src/variables.ts");
  const form = { ar: "معي {{n}}", en: "I have {{n}}", lat: "" };
  const number = { n: { id: "sys:s1:fill:numbers:1000:1500", ar: "ألف وخمسمية", en: "1500", lat: "" } };
  assert.equal(fillForm(form, number).en, "I have 1,500");
  assert.equal(fillForm(form, number, false).en, "I have 1500", "the words a review is filed under stay as they were");
  /* A year on a teacher's own card is left as they wrote it. */
  assert.equal(fillForm(form, { n: { id: "k1", ar: "١٩٦٧", en: "1967", lat: "" } }).en, "I have 1967");
});
