/* French, German, Italian, Portuguese and Spanish: basic cards only
   (0.937). What the app does not offer them, and how an accent is marked. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { must } from "./helpers.mjs";
import {
  attachedOf, categoriesOf, checkLatin, findWordSlot, gluedTo, LANGUAGES, normLatin, tablesOf, verbOf, verdictText,
} from "../src/languages.ts";
import { ALT_SEP } from "../src/answers.ts";
import { composerFor, timeComposerFor } from "../src/numbers/index.ts";
import { questionsFor } from "../src/learn-ways.ts";
import { offersFor } from "../src/offers.ts";

const BASIC = ["fr", "de", "it", "pt", "es"];
const pack = (/** @type {string} */ id) => must(LANGUAGES[id], id);

test("the five are there, and only they have basic cards only", () => {
  const basic = Object.values(LANGUAGES).filter((l) => l.basicOnly).map((l) => l.id);
  assert.deepEqual(basic.sort(), [...BASIC].sort());
});

test("none of them offers what nobody has described", () => {
  for (const id of BASIC) {
    const l = pack(id);
    assert.deepEqual(Object.keys(tablesOf(l)), [], id);
    assert.ok(!verbOf(l) && !attachedOf(l), id);
    assert.deepEqual(categoriesOf(l), [], id);
    assert.ok(!composerFor(id) && !timeComposerFor(id) && !l.people, id);
    assert.deepEqual(questionsFor([l]), ["notes", "english"], id);
  }
});

test("an accent left off is forgiven, and one that is typed has to be right", () => {
  assert.equal(pack("fr").check("élève", "élève").reason, "exact");
  assert.equal(pack("fr").check("eleve", "élève").reason, "bare");
  assert.equal(pack("fr").check("éleve", "élève").reason, "bare", "one right, one left off");
  assert.equal(pack("fr").check("élevé", "élève").reason, "harakat");
  assert.equal(pack("fr").check("élevé", "élève").ok, false);
  assert.equal(pack("fr").check("où", "ou").ok, false, "an accent the word has not got");
  assert.equal(pack("pt").check("avó", "avô").ok, false, "grandmother for grandfather");
  assert.equal(pack("pt").check("avo", "avô").ok, true);
  assert.equal(pack("it").check("citta", "città").ok, true);
  assert.equal(pack("es").check("pinguino", "pingüino").ok, true);
  assert.equal(pack("fr").check("garcon", "garçon").ok, true);
});

test("a letter of its own is not an accent", () => {
  assert.equal(pack("es").check("ano", "año").ok, false);
  assert.equal(pack("es").check("año", "año").reason, "exact");
  assert.equal(pack("de").check("schon", "schön").ok, false);
  assert.equal(pack("de").check("schoen", "schön").reason, "exact");
  assert.equal(pack("de").check("Strasse", "Straße").reason, "exact");
  assert.equal(pack("de").check("neue", "neue").reason, "exact");
  assert.equal(pack("fr").check("soeur", "sœur").reason, "exact");
});

test("capitals, punctuation and apostrophes are not marked, however they are typed", () => {
  assert.equal(pack("fr").check("l’eau", "L'eau").reason, "exact");
  assert.equal(pack("de").check("buch", "Buch").reason, "exact");
  assert.equal(pack("es").check("como estas", "¿Cómo estás?").ok, true);
  assert.equal(pack("fr").check("peut être", "peut-être").reason, "exact");
  assert.equal(pack("fr").check("e\u0301le\u0300ve", "élève").reason, "exact", "however the accent is stored");
});

test("a slip is nearly right, nothing is nothing, and any of several answers will do", () => {
  assert.equal(checkLatin("maisn", "maison").reason, "near");
  assert.equal(checkLatin("chien", "maison").reason, "wrong");
  assert.equal(checkLatin("  ", "maison").ok, false);
  assert.equal(checkLatin("auto", `voiture${ALT_SEP}auto`).ok, true);
  assert.equal(normLatin("Año", "ñ", { bare: true }), "año");
  assert.equal(verdictText({ ok: false, reason: "harakat" }, pack("fr")), "Right letters, wrong accent");
});

test("a letter folds as the marking folds it, so the highlights agree with the verdict", () => {
  assert.equal(pack("fr").letter?.("é"), "e");
  assert.equal(pack("es").letter?.("ñ"), "ñ");
  assert.equal(pack("de").letter?.("Ä"), "ae");
  assert.equal(pack("fr").letter?.(" "), "");
});

test("a word is found inside a plain sentence, behind an elision too, and never by its bare letters", () => {
  const fr = pack("fr");
  assert.equal(findWordSlot("Ma maison est grande.", "maison", fr), 1);
  assert.equal(findWordSlot("Je bois de l'eau.", "eau", fr), 3);
  assert.deepEqual(gluedTo("l\u2019eau", "eau", fr), { before: "l\u2019", after: "" });
  assert.equal(findWordSlot("Tu viens ou non ?", "où", fr), -1);
  assert.equal(findWordSlot("Il fait beau.", "eau", fr), -1);
  assert.equal(findWordSlot("Tengo un año.", "año", pack("es")), 2);
});

test("a card waits for nothing its teacher has nowhere to write", () => {
  const unit = /** @type {any} */ ({ id: "w1", ar: "eau", en: "water", lat: "", recs: [], s: {} });
  const offers = offersFor({ units: [{ unit, isSub: false, scene: null }], lang: pack("fr") });
  assert.ok(offers.some((o) => o.type === "en2ar" && o.ready));
  assert.ok(offers.some((o) => o.type === "rec2en" && !o.ready), "a recording can still be added");
  assert.ok(!offers.some((o) => /phrase/i.test(`${o.label} ${o.missing.join(" ")}`) && /that uses it/.test(o.missing.join(" "))));
});
