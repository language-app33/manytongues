/*
 * Add cards (0.786): when a row is ready, what the check screen says it
 * has, the card it is saved as, a pasted list, the new deck's name and the
 * list kept on the device. See src/add-cards.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  blankRow, hasWord, keptKey, nextDeckTitle, readKept, rowHas, rowName, rowReady, rowToCard, rowsFromPaste, worthKeeping,
} from "../src/add-cards.ts";
import { LANGUAGES } from "../src/languages.ts";

const ar = LANGUAGES["ar-PS"];
const vi = LANGUAGES["vi"];
const row = (patch = {}) => ({ ...blankRow(), ...patch });

test("a word alone is not ready, and nothing typed is not a card", () => {
  assert.equal(hasWord(row()), false);
  assert.equal(hasWord(row({ ar: "   " })), false);
  assert.equal(rowReady(row({ ar: "كتاب" }), ar), false);
  assert.equal(rowReady(row({ en: "book" }), ar), false, "a meaning with no word is no card");
});

test("each of the five things alone makes a row ready", () => {
  const w = { ar: "كتاب" };
  assert.equal(rowReady(row({ ...w, en: "book" }), ar), true, "meaning");
  assert.equal(rowReady(row({ ...w, desc: "شيء نقرأه" }), ar), true, "description");
  assert.equal(rowReady(row({ ...w, images: ["a".repeat(64)] }), ar), true, "picture");
  assert.equal(rowReady(row({ ...w, clips: ["b".repeat(64)] }), ar), true, "recording");
  assert.equal(rowReady(row({ ...w, lat: "kitaab" }), ar), true, "transliteration, where it is drilled");
});

test("a transliteration makes a row ready only where the language drills it", () => {
  assert.equal(vi.translitDrilled, false);
  assert.equal(rowReady(row({ ar: "sách", lat: "a note" }), vi), false);
  assert.deepEqual(rowHas(row({ ar: "sách", lat: "a note" }), vi), ["pronunciation note"]);
});

test("the check screen names what a row has, in order", () => {
  assert.deepEqual(rowHas(row({ ar: "x" }), ar), []);
  assert.deepEqual(
    rowHas(row({ ar: "x", lat: "k", clips: ["c"], images: ["i"], desc: "d", en: "e" }), ar),
    ["meaning", "description", "picture", "recording", "transliteration"],
  );
});

test("a row's name is its meaning, else its word, on one line", () => {
  assert.equal(rowName(row({ ar: "كتاب", en: "  a  book " })), "a book");
  assert.equal(rowName(row({ ar: " كتاب\nجديد " })), "كتاب جديد");
  assert.equal(rowName(row({ ar: "x".repeat(200) })).length, 120);
});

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

test("a pasted list: one column, two, swapped, blank lines, braces", () => {
  const one = rowsFromPaste("كتاب\n\n  قلم  \r\n", ar);
  assert.deepEqual(one.map((r) => [r.ar, r.en]), [["كتاب", ""], ["قلم", ""]]);
  const two = rowsFromPaste("كتاب\tbook\nقلم\tpen", ar);
  assert.deepEqual(two.map((r) => [r.ar, r.en]), [["كتاب", "book"], ["قلم", "pen"]]);
  const swapped = rowsFromPaste("book\tكتاب", ar);
  assert.deepEqual(swapped.map((r) => [r.ar, r.en]), [["كتاب", "book"]]);
  const braces = rowsFromPaste("{{كتاب}}\t{{book}}", ar);
  assert.deepEqual(braces.map((r) => [r.ar, r.en]), [["كتاب", "book"]]);
  /* A Latin-script language has no script to tell the columns by. */
  const latin = rowsFromPaste("book\tsách", vi);
  assert.deepEqual(latin.map((r) => [r.ar, r.en]), [["book", "sách"]]);
  assert.equal(new Set(two.map((r) => r.id)).size, 2, "each row its own id");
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
