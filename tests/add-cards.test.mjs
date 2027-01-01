/*
 * Add cards (0.786): the card a word is saved as, the new deck's name and
 * what is kept on the device. When a new card is ready to publish is in
 * fill-in.test.mjs. See src/add-cards.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blankRow, keptKey, nextDeckTitle, readKept, rowToCard, worthKeeping,
} from "../src/add-cards.ts";
import { LANGUAGES } from "../src/languages.ts";

const ar = LANGUAGES["ar-PS"];
const row = (patch = {}) => ({ ...blankRow(), ...patch });

test("a row is saved as a basic word card, as the editor saves one", () => {
  const c = rowToCard(row({ ar: " كتاب ", en: " book ", lat: " kitaab ", desc: " شيء {{x}} نقرأه ", images: ["1", "2", "3", "4", "5"], clips: ["c1"] }), ar);
  assert.equal(c.lang, "ar-PS");
  assert.equal(c.forms.length, 1);
  const f = c.forms[0];
  assert.equal(f.ar, "كتاب");
  assert.equal(f.en, "book");
  assert.equal(f.lat, "kitaab");
  assert.equal(f.desc, "شيء x نقرأه", "trimmed, and no braces");
  assert.deepEqual(f.images, ["1", "2", "3", "4"], "at most four pictures");
  assert.deepEqual(f.clips, ["c1"]);
  assert.deepEqual(f.slowClips, []);
  assert.equal(f.ask, true);
  assert.equal(c.sentence, false);
  assert.equal(c.drill, true);
  assert.equal(c.category, "");
  assert.deepEqual([c.examples, c.uses, c.fills, c.ref], [[], [], [], ""]);
  const bare = rowToCard(row({ ar: "x" }), ar).forms[0];
  assert.equal("desc" in bare, false, "no description, no field");
  assert.equal(rowToCard(row({ ar: "x", desc: "y".repeat(300) }), ar).forms[0].desc.length, 240);
});

test("a new deck is Lesson 1, or the lowest Lesson N free", () => {
  assert.equal(nextDeckTitle([]), "Lesson 1");
  assert.equal(nextDeckTitle(["Lesson 1", "Greetings"]), "Lesson 2");
  assert.equal(nextDeckTitle(["lesson 1", "Lesson 3"]), "Lesson 2");
});

test("the kept list is the signed-in person's only", () => {
  const rows = [row({ ar: "كتاب", images: ["h"] })];
  const raw = JSON.stringify({ handle: "t-1", rows, title: "Lesson 2" });
  assert.equal(readKept(raw, "t-2"), null);
  assert.equal(readKept("{nope", "t-1"), null);
  const back = readKept(raw, "t-1");
  assert.equal(back && back.rows[0].ar, "كتاب");
  assert.deepEqual(back && back.rows[0].images, ["h"]);
  assert.equal(back && back.title, "Lesson 2");
  assert.equal(keptKey("lingua", "deck:d1", ":trial"), "arabic-trainer:add-cards:lingua:deck:d1:trial");
  assert.equal(worthKeeping([row()]), false);
  assert.equal(worthKeeping([row({ clips: ["c"] })]), true);
});
