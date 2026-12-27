/* The letters of a tense that change from person to person (0.876). */
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const { LANGUAGES } = await import(path.join(here, "..", "src", "languages.ts"));
const joins = LANGUAGES["ar-PS"].joins;
const { changingLetters, colouredRuns } = await import(path.join(here, "..", "src", "changing-letters.ts"));

/** The forms with what is coloured in brackets, the joiners taken out. */
const drawn = (/** @type {string[]} */ forms) => {
  const m = changingLetters(forms);
  if (!m) return null;
  return forms.map((f, i) =>
    f.split(/(\s+)/).map((piece, n) =>
      colouredRuns(piece, m[i][n]).map((/** @type {any} */ r) => (r.changes ? `[${r.text}]` : r.text)).join("")
    ).join("").replaceAll("\u200d", ""));
};

test("the beginnings and ends that say who are coloured, with their harakat", () => {
  assert.deepEqual(drawn(["بَكْتُب", "بْتِكْتُب", "بْتِكْتْبي", "مْنِكْتُب"]), ["[بَ]كْتُب", "[بْتِ]كْتُب", "[بْتِ]كْتْب[ي]", "[مْنِ]كْتُب"]);
  assert.deepEqual(drawn(["كتبت", "كتب", "كتبوا"]), ["كتب[ت]", "كتب", "كتب[وا]"]);
});

test("the verb is kept in one piece where a letter could be either", () => {
  assert.deepEqual(drawn(["بتعلم", "بتتعلم", "بيتعلم", "منتعلم"]), ["[ب]تعلم", "[بت]تعلم", "[بي]تعلم", "[من]تعلم"]);
});

test("a letter that comes and goes inside the verb is coloured too", () => {
  assert.deepEqual(drawn(["شفت", "شاف", "شافوا"]), ["شف[ت]", "ش[ا]ف", "ش[ا]ف[وا]"]);
});

test("in any script, and across the words of a form", () => {
  assert.deepEqual(drawn(["אוכל", "אוכלת", "אוכלים"]), ["אוכל", "אוכל[ת]", "אוכל[ים]"]);
  assert.deepEqual(drawn(["hablo", "hablas"]), ["habl[o]", "habl[as]"]);
  assert.deepEqual(drawn(["عم بكتب", "عم بتكتب"]), ["عم بكتب", "عم ب[ت]كتب"]);
});

test("nothing where nothing changes, nearly everything does, or there is one form", () => {
  assert.equal(drawn(["ăn", "ăn"]), null);
  assert.equal(drawn(["بجي", "اجا"]), null);
  assert.equal(drawn(["كتب"]), null);
  assert.equal(drawn(["كتب", ""]), null);
  assert.equal(drawn(["كَتَب", "كُتُب"]), null, "vowel marks alone");
});

test("letters that join are cut with a joiner on both sides, and no others", () => {
  const m = changingLetters(["بكتب", "بتكتب"]);
  assert.ok(m);
  assert.deepEqual(colouredRuns("بتكتب", m[1][0], joins).map((/** @type {any} */ r) => r.text), ["ب\u200d", "\u200dت\u200d", "\u200dكتب"]);
  const past = changingLetters(["زاروا", "زار"]);
  assert.ok(past);
  assert.deepEqual(colouredRuns("زاروا", past[0][0], joins).map((/** @type {any} */ r) => r.text), ["زار", "وا"], "ر does not join on");
  assert.deepEqual(colouredRuns("אוכלת", [false, false, false, false, true], LANGUAGES["he-IL"].joins).map((/** @type {any} */ r) => r.text), ["אוכל", "ת"], "and none where letters stand apart");
});
