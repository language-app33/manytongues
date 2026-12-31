/* The onboarding questions about how somebody likes to learn (0.899), and
   what their answers do to what a form is asked — see learn-ways.ts. */
import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { buildOnce } from "./helpers.mjs";
import { LANGUAGES } from "../src/languages.ts";
import { NO_WAYS, langsNamed, questionsFor, questionsLeft, readWays, saidWay, wayTitle, waysAllow, withAnswers, withSkipped, withWay } from "../src/learn-ways.ts";

const ar = LANGUAGES["ar-PS"], he = LANGUAGES["he-IL"], vi = LANGUAGES.vi;
const WORD = ["ar2pick", "ar2en", "tr2ar", "match", "en2pick", "en2ar"];

test("a script of its own is asked about Latin letters, Vietnamese about its notes", () => {
  assert.deepEqual(questionsFor([ar]), ["latin", "english"]);
  assert.deepEqual(questionsFor([he]), ["latin", "english"]);
  assert.deepEqual(questionsFor([vi]), ["self", "notes", "english"]);
  assert.deepEqual(questionsFor([vi, ar]), ["self", "latin", "notes", "english"]);
  assert.deepEqual(questionsFor([]), [], "nobody without a course is asked");
});

test("every language has two examples, in Latin letters where it is asked about them", () => {
  for (const l of Object.values(LANGUAGES)) {
    assert.equal(l.waySamples.length, 2, l.id);
    if (l.translitDrilled) assert.ok(l.waySamples.every((s) => s.lat), l.id);
  }
});

test("a question names the studied languages it is about, and no others", () => {
  assert.equal(langsNamed("latin", [ar, vi]), "Arabic");
  assert.equal(langsNamed("notes", [ar, vi]), "Vietnamese");
  assert.equal(langsNamed("english", [ar, vi]), "Arabic and Vietnamese");
  assert.equal(langsNamed("english", [ar, vi, he]), "Arabic, Vietnamese and Hebrew");
  assert.equal(langsNamed("english", [ar, ar]), "Arabic");
});

test("a question on its own screen names those languages itself", () => {
  assert.equal(wayTitle("latin", [ar, he, vi]), "Do you like learning Arabic and Hebrew with Latin letters?");
  assert.equal(wayTitle("notes", [ar, vi]), "Do you like pronunciation notes in Vietnamese?");
  assert.equal(wayTitle("english", [ar, he, vi]), "Do you like learning Arabic, Hebrew and Vietnamese through English?");
});

test("a language asked about its notes has a word to show one with", () => {
  for (const l of Object.values(LANGUAGES)) if (!l.translitDrilled) assert.ok(l.noteSample?.lat && l.noteSample.ar, l.id);
});

test("the answers are put together at the end, those not given as skipped", () => {
  const w = withAnswers(NO_WAYS, ["latin", "notes", "english"], { latin: "lot", english: "little" });
  assert.deepEqual(w, { latin: "lot", english: "little", asked: ["latin", "notes", "english"], moved: true });
  assert.equal(withAnswers(NO_WAYS, ["latin"], { latin: "lot" }).moved, undefined);
});

test("each question is put once, answered or skipped, and a later course brings only what is new", () => {
  let w = withWay(withWay(NO_WAYS, "self", "man"), "notes", "stuck");
  assert.deepEqual(questionsLeft(w, [vi]), ["english"]);
  w = withSkipped(w, ["english"]);
  assert.deepEqual(questionsLeft(w, [vi]), []);
  assert.deepEqual(questionsLeft(w, [vi, ar]), ["latin"]);
  assert.equal(w.english, undefined, "a skip answers nothing");
});

test("no answer, or the first one, changes nothing", () => {
  assert.deepEqual(waysAllow(NO_WAYS, WORD, ar), WORD);
  const lots = withWay(withWay(NO_WAYS, "latin", "lot"), "english", "lot");
  assert.deepEqual(waysAllow(lots, WORD, ar), WORD);
  assert.equal(lots.moved, undefined);
});

test("less than a lot of Latin letters takes the exercise away, and only for those languages", () => {
  for (const v of ["stuck", "none"]) {
    const w = withWay(NO_WAYS, "latin", v);
    assert.deepEqual(waysAllow(w, WORD, he), WORD.filter((t) => t !== "tr2ar"));
    assert.equal(saidWay(w, vi), "lot", "Vietnamese notes are their own answer");
    assert.equal(w.moved, true);
  }
});

test("little English goes where the card has something else at that step, and stays where not", () => {
  const w = withWay(NO_WAYS, "english", "little");
  assert.deepEqual(waysAllow(w, ["ar2en", "en2ar"], vi), ["ar2en", "en2ar"]);
  const got = waysAllow(w, ["ar2en", "rec2img", "en2pick", "img2pick", "en2ar", "img2ar"], vi);
  assert.deepEqual(got, ["rec2img", "img2pick", "img2ar"]);
});

test("a preference never leaves a form with fewer than two exercises that had them", () => {
  const w = { latin: /** @type {const} */ ("none"), english: /** @type {const} */ ("little") };
  assert.deepEqual(waysAllow(w, ["tr2ar", "rec2ar"], ar), ["tr2ar", "rec2ar"]);
  assert.ok(waysAllow(w, ["ar2en", "rec2img"], ar).length >= 2);
});

test("what is stored is narrowed", () => {
  assert.deepEqual(readWays({ latin: "x", english: "little", asked: ["english", "zz"], moved: 1 }), { english: "little", asked: ["english"] });
  assert.equal(readWays(null), NO_WAYS);
});

/* ---------------- nobody's progress falls ---------------- */

const built = await buildOnce(["ArabicTrainer.tsx"]);
const T = await import(path.join(built, "ArabicTrainer.js"));
const { standing } = await import("../src/scheduler.ts");

const NOW = Date.UTC(2026, 11, 29, 9), DAY = 86400000;
const solid = (passes = 0) => ({
  phase: "review", step: 0, ease: 2.5, interval: 10, due: NOW + 5 * DAY, reps: 3, lapses: 0,
  right: 3, wrong: 0, skips: 0, near: 0, hints: 0, hist: [1, 1, 1], passes, updated: NOW - DAY,
});
/** @param {string} id @param {any} [s] */
const word = (id, s = {}) => ({
  id, kind: "word", tags: [], created: 1, updated: 1, lang: "ar-PS",
  forms: [{ id, ar: `كلمة${id}`, en: `word ${id}`, lat: `kalima${id}`, lang: "ar-PS", images: [`h${id}`], recs: [{ id: `c${id}`, label: "", speed: "", mime: "", size: 0, dur: 0 }], s }],
});
const company = Array.from({ length: 8 }, (_, i) => word(`p${i}`));

/** The keys a word climbs, and what it stands at, under these answers. */
function under(/** @type {any} */ ways, /** @type {any} */ it) {
  const settings = { language: "ar-PS", ways };
  T.installIndexes([it, ...company], settings);
  const at = standing(T.cardStandings(it, settings));
  return { keys: T.laddered(it.forms[0], settings), status: at ? `${at.status}@${at.level}` : "none" };
}
const LEAST = withWay(withWay(NO_WAYS, "latin", "none"), "english", "little");
/** Answered the least, then changed back to a lot of both. */
const BACK = withWay(withWay(LEAST, "latin", "lot"), "english", "lot");

test("the answers reach what a word is asked", () => {
  const all = under(NO_WAYS, word("w")).keys, less = under(LEAST, word("w")).keys;
  assert.ok(all.includes("tr2ar"));
  assert.ok(!less.includes("tr2ar"));
  assert.ok(less.length < all.length && less.length >= 2, less.join());
});

test("a word keeps what it had reached when an answer changes, either way", () => {
  for (const passes of [1, 2]) {
    for (const [from, to] of [[NO_WAYS, LEAST], [LEAST, BACK]]) {
      const s = Object.fromEntries(under(from, word("w")).keys.map((/** @type {string} */ k) => [k, solid(passes)]));
      const it = word("w", s), before = under(from, it).status;
      assert.match(before, passes === 2 ? /^done/ : /^cleared/);
      assert.equal(under(to, it).status, before, `${passes} passes`);
    }
  }
});
