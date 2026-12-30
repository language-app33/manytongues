// @ts-check
/*
 * Who is speaking on a recording, kept wherever the recording goes (0.887).
 *
 * The names were saved, but the card's own word was opened in the editor
 * without them, so the next save dropped every one.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

import { citedWord, foldJoined } from "../src/verbs.ts";
import { LANGUAGES, verbOf } from "../src/languages.ts";
import { wordChanges } from "../src/meanings.ts";
import { blankRow, readKept, rowToCard } from "../src/add-cards.ts";
import { clipsOfSystem, readNumberSystem, readTimeSystem } from "../src/numbers/schema.ts";
import { generate } from "../src/numbers/generate.ts";
import { composerFor } from "../src/numbers/index.ts";
import { renderAsk } from "../src/numbers/range.ts";
import { buildOnce, must } from "./helpers.mjs";

const { cardToItem } = await import(path.join(await buildOnce(["shared.tsx"]), "shared.js"));
const { initialForms, initialCells } = await import(path.join(await buildOnce(["card-editor.tsx"]), "card-editor.js"));

const { withAudio, heardIn } = await import(path.join(await buildOnce(["number-system-editor.tsx"]), "number-system-editor.js"));

const A = "a".repeat(64);
const B = "b".repeat(64);

test("a card opens with the names on its own word and its other forms, so a save keeps them", () => {
  const forms = initialForms(/** @type {any} */ ({ id: "k", lang: "ar-PS", forms: [
    { ar: "بيت", en: "house", clips: [A], voices: { [A]: "Layla" } },
    { id: "f1", ar: "بيوت", en: "houses", clips: [B], voices: { [B]: "Sami" } },
  ] }), null);
  assert.deepEqual(forms.map((/** @type {any} */ f) => f.voices), [{ [A]: "Layla" }, { [B]: "Sami" }]);
  const [plain] = initialForms(/** @type {any} */ ({ id: "k", lang: "ar-PS", forms: [{ ar: "بيت", en: "house" }] }), null);
  assert.equal("voices" in plain, false, "nothing added to a card without one");
});

test("a verb's cells keep theirs, and a doubled I takes the name with the recording", () => {
  const verb = must(verbOf(LANGUAGES["ar-PS"]), "the Arabic verb table");
  const cells = [
    { id: "m", row: "present", col: "i", ar: "باكل", en: "I eat", clips: [], slowClips: [] },
    { id: "f", row: "present", col: "i-f", ar: "باكل", en: "I eat", clips: [A], slowClips: [], voices: { [A]: "Layla" } },
  ];
  const [kept, ...rest] = foldJoined(/** @type {any[]} */ (cells), verb).forms;
  assert.equal(rest.length, 0);
  assert.deepEqual(kept.clips, [A]);
  assert.deepEqual(kept.voices, { [A]: "Layla" });
  const opened = initialCells(/** @type {any} */ ({ id: "k", lang: "ar-PS", category: "verb", forms: [{ ar: "أكل", en: "eat" }, ...cells] }), LANGUAGES["ar-PS"]);
  assert.deepEqual(opened.find((/** @type {any} */ c) => c.id === "m").voices, { [A]: "Layla" });
  assert.deepEqual(citedWord(/** @type {Record<string, unknown>} */ ({ ar: "" }), kept).voices, { [A]: "Layla" });
});

test("a conversation's line reaches the student with its names", () => {
  const item = cardToItem(/** @type {any} */ ({ id: "s", lang: "ar-PS", forms: [{ ar: "", en: "At the door" }], speakers: ["A", "B"],
    lines: [{ id: "l1", who: 0, ar: "أهلا", en: "hi", clips: [A], voices: { [A]: "Layla" } }, { id: "l2", who: 1, ar: "أهلين", en: "hello" }] }), "d", "c", "m", () => ({}));
  assert.deepEqual(item.lines[0].voices, { [A]: "Layla" });
  assert.equal("voices" in item.lines[1], false);
});

test("a new name is a change to the recordings; none, and the same in another order, is not", () => {
  const card = (/** @type {any} */ voices) => /** @type {any} */ ({ id: "k", lang: "ar-PS", forms: [{ ar: "بيت", en: "house", clips: [A, B], ...(voices ? { voices } : {}) }] });
  const said = (/** @type {any} */ was, /** @type {any} */ now) => wordChanges(card(was), card(now).forms).map((c) => Object.keys(c.to));
  assert.deepEqual(said(null, { [A]: "Layla" }), [["voices"]]);
  assert.deepEqual(said(null, {}), []);
  assert.deepEqual(said({ [A]: "Layla", [B]: "Sami" }, { [B]: "Sami", [A]: "Layla" }), []);
});

/** @param {any} [more] */
const numbers = (more) => must(readNumberSystem({ id: "n1", languageId: "ar-PS", lexemes: { "unit.7": { forms: { standalone: "سبعة" } } }, ...more }), "a number system");

test("a number keeps who is speaking and its slow recording, through a save and onto the student's card", () => {
  const sys = withAudio(numbers(), "unit.7", "standalone", { clips: [A], slowClips: [B], voices: { [A]: "Layla", [B]: "Sami" } });
  const saved = must(readNumberSystem(JSON.parse(JSON.stringify(sys))), "the saved system");
  assert.deepEqual(heardIn(saved, "unit.7", "standalone"), { clips: [A], slowClips: [B], voices: { [A]: "Layla", [B]: "Sami" } });
  assert.deepEqual(clipsOfSystem(saved).sort(), [A, B], "the slow one is counted, so a backup and a sweep keep it");
  const composer = must(composerFor("ar-PS"), "the composer");
  const { items } = generate({ composer, sys: saved, now: 1 });
  const form = must(items.find((i) => i.forms[0].ar === "سبعة"), "the card for seven").forms[0];
  assert.deepEqual(form.voices, { [A]: "Layla", [B]: "Sami" });
  assert.deepEqual(must(form.recs, "recs").map((/** @type {any} */ r) => [r.id, r.speed]), [[A, ""], [B, "slow"]]);
  const asked = renderAsk({ rangeId: "numbers:0-9", kind: "numbers", value: 7 }, composer, saved);
  assert.deepEqual([asked.recs, asked.slowRecs], [[A], [B]]);
});

test("a name goes with its recording, or when emptied, and leaves the other words' names alone", () => {
  const two = numbers({ lexemes: { "unit.7": { forms: { standalone: "سبعة" } }, "unit.8": { forms: { standalone: "تمنية" }, audio: { standalone: [B] } } }, voices: { [B]: "Sami", ["c".repeat(64)]: "Nobody" } });
  assert.deepEqual(two.voices, { [B]: "Sami" }, "a name for a recording it does not hold is dropped");
  const named = withAudio(two, "unit.7", "standalone", { clips: [A], slowClips: [], voices: { [A]: "Layla" } });
  assert.deepEqual(named.voices, { [A]: "Layla", [B]: "Sami" });
  assert.deepEqual(withAudio(named, "unit.7", "standalone", { clips: [A], slowClips: [], voices: {} }).voices, { [B]: "Sami" });
  assert.deepEqual(withAudio(named, "unit.7", "standalone", { clips: [], slowClips: [], voices: {} }).voices, { [B]: "Sami" });
});

test("a time's words keep names too", () => {
  const time = must(readTimeSystem({ id: "t1", languageId: "ar-PS", lexemes: { "hour.word": { forms: { standalone: "الساعة" }, audio: { standalone: [A] } } }, voices: { [A]: " Layla " } }), "a time system");
  assert.deepEqual(time.voices, { [A]: "Layla" });
});

test("a card from Add cards is saved with its names and both speeds", () => {
  const row = { ...blankRow(), ar: "بيت", clips: [A], slowClips: [B], voices: { [A]: "Layla" } };
  const [form] = rowToCard(row, LANGUAGES["ar-PS"]).forms;
  assert.deepEqual([form.clips, form.slowClips, form.voices], [[A], [B], { [A]: "Layla" }]);
  const kept = must(readKept(JSON.stringify({ handle: "s", rows: [row, { ar: "old", clips: [B] }] }), "s"), "the kept list");
  assert.deepEqual(kept.rows[0].voices, { [A]: "Layla" });
  assert.deepEqual([kept.rows[1].slowClips, kept.rows[1].voices], [[], {}], "a list kept by an older build still opens");
});

test("there is one recorder in the app, so every place that records asks for the name", () => {
  const src = path.join(import.meta.dirname, "..", "src");
  const mics = readdirSync(src, { recursive: true, encoding: "utf8" }).filter((f) => /\.(ts|tsx|js)$/.test(f))
    .flatMap((f) => (readFileSync(path.join(src, f), "utf8").match(/getUserMedia\(/g) || []).map(() => f));
  assert.deepEqual(mics, ["recording-screen.tsx"]);
});
