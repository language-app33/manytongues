// @ts-check
/*
 * Who is speaking on a recording, kept wherever the recording goes (0.887).
 *
 * The names were saved, but the card's own word was opened in the editor
 * without them, so the next save dropped every one.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

import { citedWord, foldJoined } from "../src/verbs.ts";
import { LANGUAGES, verbOf } from "../src/languages.ts";
import { wordChanges } from "../src/meanings.ts";
import { buildOnce, must } from "./helpers.mjs";

const { cardToItem } = await import(path.join(await buildOnce(["shared.tsx"]), "shared.js"));
const { initialForms, initialCells } = await import(path.join(await buildOnce(["card-editor.tsx"]), "card-editor.js"));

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
