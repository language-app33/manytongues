// @ts-check
/*
 * The feminine plural (0.851).
 *
 * Some Palestinian dialects have إنتن and هن, and others do not. A teacher
 * ticks "Add a feminine form" (0.851 "Also a form for women only") under *you (pl)* or *they* on the
 * Pronouns screen, and every verb, word and adjective in the space gets an
 * empty box for it. A word whose box is empty is not used about women
 * only; nothing is copied from the masculine. With the tick off, every
 * table is exactly as it was.
 */
import { test, afterEach } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { LANGUAGES, verbOf, attachedOf, agreementOf } from "../src/languages.ts";
import { agreedCell, agreedValue, personFor, personsOf, setColumnSwitches, columnSwitches } from "../src/verbs.ts";
import { buildOnce, must } from "./helpers.mjs";

const ar = must(LANGUAGES["ar-PS"], "Palestinian Arabic");
const he = must(LANGUAGES["he-IL"], "Hebrew");
const ids = (/** @type {any} */ spec) => personsOf(spec).map((p) => p.id);

afterEach(() => setColumnSwitches([]));

test("with the tick off, Arabic's tables are as they were", () => {
  assert.deepEqual(columnSwitches(), []);
  assert.deepEqual(ids(verbOf(ar)), ["i", "i-f", "you-m", "you-f", "he", "she", "we", "you-pl", "they"]);
  assert.deepEqual(ids(attachedOf(ar)), ["me", "you-m", "you-f", "him", "her", "us", "you-pl", "them"]);
  assert.deepEqual(ids(agreementOf(ar, "adjective")), ["feminine", "plural", "dual"]);
});

test("ticked under you (pl), the verb, the endings and the adjective each gain a box; they (f) does not", () => {
  setColumnSwitches(["you-pl-f"]);
  assert.deepEqual(ids(verbOf(ar)), ["i", "i-f", "you-m", "you-f", "he", "she", "we", "you-pl", "you-pl-f", "they"]);
  assert.deepEqual(ids(attachedOf(ar)), ["me", "you-m", "you-f", "him", "her", "us", "you-pl", "you-pl-f", "them"]);
  assert.deepEqual(ids(agreementOf(ar, "adjective")), ["feminine", "plural", "fem-plural", "dual"]);
  setColumnSwitches(["they-f"]);
  assert.ok(ids(verbOf(ar)).includes("they-f") && !ids(verbOf(ar)).includes("you-pl-f"));
  assert.ok(ids(attachedOf(ar)).includes("them-f"));
  assert.ok(ids(agreementOf(ar, "adjective")).includes("fem-plural"));
});

test("Hebrew is untouched by the switches", () => {
  const before = ids(verbOf(he));
  setColumnSwitches(["you-pl-f", "they-f"]);
  assert.deepEqual(ids(verbOf(he)), before);
});

const women = { number: "plural", gender: "feminine", human: "person" };

test("a plural of women is they (f) when it is on, and they when it is off", () => {
  assert.equal(must(personFor(verbOf(ar), women), "a column").id, "they");
  setColumnSwitches(["they-f"]);
  assert.equal(must(personFor(verbOf(ar), women), "a column").id, "they-f");
  /* A plural of men is still they. */
  assert.equal(must(personFor(verbOf(ar), { number: "plural", gender: "masculine", human: "person" }), "a column").id, "they");
});

test("a verb with nothing under they (f) says nothing about women only", () => {
  const go = {
    id: "go", lang: "ar-PS", category: "verb",
    forms: [
      { id: "go", ar: "راح", en: "to go" },
      { id: "go-they", row: "past", col: "they", ar: "راحوا", en: "went" },
    ],
  };
  setColumnSwitches(["they-f"]);
  assert.equal(agreedCell(go, verbOf(ar), "past", women), null);
  /* Written, it is the one used. */
  go.forms.push({ id: "go-they-f", row: "past", col: "they-f", ar: "راحن", en: "went" });
  assert.equal(must(agreedCell(go, verbOf(ar), "past", women), "the cell").ar, "راحن");
});

test("an adjective with no feminine plural is not offered about women only", () => {
  const tired = {
    id: "tired", lang: "ar-PS", category: "adjective",
    forms: [
      { id: "tired", ar: "تعبان", en: "tired" },
      { id: "tired-pl", row: "agreement", col: "plural", ar: "تعبانين", en: "tired" },
    ],
  };
  const spec = agreementOf(ar, "adjective");
  const own = { ar: "تعبان", en: "tired", lat: "" };
  /* Off: women take the plural, as they always did. */
  assert.equal(must(agreedValue(tired, spec, own, { grammar: women }), "a form").ar, "تعبانين");
  setColumnSwitches(["you-pl-f"]);
  assert.equal(agreedValue(tired, spec, own, { grammar: women }), null);
  tired.forms.push({ id: "tired-fpl", row: "agreement", col: "fem-plural", ar: "تعبانات", en: "tired" });
  assert.equal(must(agreedValue(tired, spec, own, { grammar: women }), "a form").ar, "تعبانات");
});

test("saving a verb with the tick off keeps what was written under it", async () => {
  const dir = await buildOnce(["card-editor.tsx"]);
  const { tableCellsOf } = await import(path.join(dir, "card-editor.js"));
  const cells = [
    { id: "a", row: "past", col: "they", ar: "راحوا" },
    { id: "b", row: "past", col: "they-f", ar: "راحن" },
  ];
  /* The editor's own copy of the switches is off: nothing is shown under
     they (f), and nothing written there is dropped. */
  const kept = tableCellsOf(cells, verbOf(ar), []);
  assert.deepEqual(kept.map((/** @type {any} */ c) => c.id).sort(), ["a", "b"]);
});
