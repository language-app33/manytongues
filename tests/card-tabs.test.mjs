// @ts-check
/*
 * The card screen's tabs, and which tab each part of a save belongs to
 * (0.755, the owner's 1a, 3c, 8a, 9a, 12a).
 *
 * What was the Advanced tab is three: Content, In sentences (Blanks on a
 * sentence) and More. `tabsFor` says which a card shows; `byTab` cuts what
 * a save would send into one piece per tab, and the whole of it is what
 * Save waits on. A field counted on no tab would be a change Save never
 * sees; a field counted on two would be a change the wrong tab claims. So
 * every field a save sends is changed here, one at a time, and must move
 * exactly one piece — the one for the tab its control is on.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { buildOnce } from "./helpers.mjs";
import { CORPUS, MODULES, POOL } from "./card-corpus.mjs";
import { LANGUAGES } from "../src/languages.ts";

const built = await buildOnce(["card-editor.tsx"]);
const { byTab, readTabs, tabsFor, CardEditor } = await import(path.join(built, "card-editor.js"));

/** The tab strip of the card screen, as drawn, read or being edited. */
const tabsDrawn = (/** @type {Record<string, any>} */ card, /** @type {boolean} */ locked) => {
  const quiet = console.error;
  console.error = () => {};
  try {
    const markup = renderToStaticMarkup(React.createElement(CardEditor, {
      card, lang: LANGUAGES[card.lang], modules: MODULES, inModules: card.decks || [], allCards: POOL,
      onSave() {}, onClose() {}, onUnlock() {}, locked,
    }));
    return [...markup.matchAll(/<button[^>]*role="tab"[^>]*>([^<]*)/g)].map((m) => m[1]).join("|");
  } finally {
    console.error = quiet;
  }
};

test("each kind of card shows exactly its tabs, in order", () => {
  const names = (/** @type {boolean} */ advanced, /** @type {string} */ shape) =>
    tabsFor(advanced, shape).map((/** @type {string[]} */ t) => t[1]).join("|");
  assert.equal(names(false, "word"), "Basic|Exercises");
  assert.equal(names(true, "word"), "Basic|Content|In sentences|More|Exercises");
  assert.equal(names(true, "sentence"), "Basic|Content|Blanks|Exercises");
  assert.equal(names(true, "scene"), "Basic|Content|Exercises");
});

/* Read, every card is one page and its exercises (0.760, the owner's 1a
   and 8b); editing keeps the tabs above, which the test before this one
   holds. The card screen picks readTabs while locked, whatever the card. */
test("a card being read shows Card and Exercises, whatever kind it is", () => {
  const names = readTabs().map((/** @type {string[]} */ t) => t[1]).join("|");
  assert.equal(names, "Card|Exercises");
  assert.deepEqual(readTabs().map((/** @type {string[]} */ t) => t[0]), ["overview", "exercises"],
    "Card is the first editing tab's panel, so opening Edit lands on Basic");
  for (const [advanced, shape] of [[false, "word"], [true, "word"], [true, "sentence"], [true, "scene"]]) {
    const editing = tabsFor(/** @type {boolean} */ (advanced), /** @type {string} */ (shape)).map((/** @type {string[]} */ t) => t[0]);
    for (const [id] of readTabs()) assert.ok(editing.includes(id), `${shape}: ${id} is a tab while editing too`);
  }
});

test("every card in the corpus reads as Card and Exercises, and edits with its old tabs", () => {
  for (const { what, card } of CORPUS) {
    assert.equal(tabsDrawn(card, true), "Card|Exercises", `${what}, read`);
    const editing = tabsDrawn(card, false);
    assert.ok(/^Basic\|/.test(editing) && editing.endsWith("|Exercises") && editing !== "Card|Exercises",
      `${what}, edited: ${editing}`);
  }
});

/** A card as writtenCard emits it, with something in every field. */
const card = () => ({
  forms: [
    { id: "f1", ar: "a", en: "a", lat: "", ask: ["ar2en"], lend: true, desc: "d", descEn: "de", tenses: { verb: ["past"] }, agrees: { a: "b" }, wish: { verb: "I" } },
    { id: "f2", ar: "b", en: "b", lat: "", ask: [], lend: false },
  ],
  note: "n",
  category: "noun",
  sentence: false,
  name: "name",
  examples: [{ ar: "x", en: "x" }],
  decks: ["d1"],
  uses: ["u1"],
  fills: ["thing"],
  ref: "book",
  spread: [{ from: "a", to: "b" }],
  stripped: ["old"],
  drill: true,
  scene: null,
});

/** Which pieces moved between two cuts. */
const moved = (/** @type {Record<string, string>} */ a, /** @type {Record<string, string>} */ b) =>
  Object.keys(a).filter((k) => a[k] !== b[k]).sort().join(" ");

test("every change lands on the one tab its control is on", () => {
  /** @type {[string, (c: any) => void, string][]} */
  const cases = [
    ["the name", (c) => { c.name = "other"; }, "overview"],
    ["the decks", (c) => { c.decks = []; }, "overview"],
    ["the card's own word", (c) => { c.forms[0].ar = "z"; }, "overview"],
    ["a second form", (c) => { c.forms[1].en = "z"; }, "content"],
    ["the kind of word", (c) => { c.category = "verb"; }, "content"],
    ["the verb's examples", (c) => { c.examples = []; }, "content"],
    ["the words a phrase teaches", (c) => { c.uses = []; }, "content"],
    ["a group", (c) => { c.fills = ["thing", "food"]; }, "sentences"],
    ["the exact name", (c) => { c.ref = "tome"; }, "sentences"],
    ["a group renamed everywhere", (c) => { c.spread = []; }, "sentences"],
    ["a group taken off", (c) => { c.stripped = []; }, "sentences"],
    ["the tenses a blank asks for", (c) => { c.forms[0].tenses = {}; }, "sentences"],
    ["which blank agrees with which", (c) => { delete c.forms[0].agrees; }, "sentences"],
    ["whose wish a blank reads", (c) => { delete c.forms[0].wish; }, "sentences"],
    ["the description", (c) => { c.forms[0].desc = "z"; }, "more"],
    ["the description's English", (c) => { c.forms[0].descEn = "z"; }, "more"],
    ["what is practised", (c) => { c.forms[1].ask = ["en2ar"]; }, "exercises"],
    ["whether a form is lent to sentences", (c) => { c.forms[0].lend = false; }, "exercises"],
  ];
  const before = byTab(card(), "clue", true, true);
  for (const [what, change, tab] of cases) {
    const c = card();
    change(c);
    assert.equal(moved(before, byTab(c, "clue", true, true)), tab, what);
  }
  assert.equal(moved(before, byTab(card(), "another clue", true, true)), "more", "the clue");
  assert.equal(moved(before, byTab(card(), "clue", false, true)), "sentences", "capital letters, with using the card in sentences (0.780)");
});

test("on a basic card the description is on Basic, where it is written", () => {
  const before = byTab(card(), "", null, false);
  const c = card();
  c.forms[0].desc = "z";
  assert.equal(moved(before, byTab(c, "", null, false)), "overview");
});

test("no field of a form or a card is left uncounted", () => {
  const base = card();
  const before = byTab(base, "", null, true);
  for (const k of Object.keys(base)) {
    if (k === "forms") continue;
    const c = /** @type {any} */ (card());
    c[k] = c[k] === null ? { title: "t" } : typeof c[k] === "boolean" ? !c[k] : "changed";
    assert.equal(moved(before, byTab(c, "", null, true)).split(" ").filter(Boolean).length, 1, k);
  }
  for (const k of Object.keys(base.forms[0])) {
    const c = /** @type {any} */ (card());
    c.forms[0][k] = "changed";
    assert.equal(moved(before, byTab(c, "", null, true)).split(" ").filter(Boolean).length, 1, `forms.${k}`);
  }
});
