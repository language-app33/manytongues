// @ts-check
/*
 * Reading a card shows everything a teacher wrote on it (0.759).
 *
 * The card screen reads a card by holding its editor still — see
 * src/card-facts.ts and docs/PROPOSAL-view-only-parity.md — so that reading
 * can never show less than editing. Since 0.759 a word's forms are drawn a
 * second way while reading, as a table, and empty parts are left out. That
 * puts the promise at risk, so it is checked here rather than remembered.
 *
 * Every card in card-corpus.mjs is opened locked, as a teacher reading it
 * sees it, and every non-empty text written on it — each form's words, their
 * transliterations and English, every accepted answer in both languages,
 * grammar such as number and gender, the description, the clue, the groups
 * and the exact name — must be somewhere in the text of its tabs.
 *
 * Not a card's note: this screen has never drawn it, read or edited, and
 * the owner chose to keep it that way (13a, 0.759), so reading still shows
 * exactly what editing does. Students see it on their own card view.
 * Every tab is drawn at once (the others are only hidden), so one render is
 * all of them. A box's value counts as its text: a field read is its words.
 *
 * Rendered to static markup, as tests/card-readout.test.mjs renders the
 * read-out: the question is whether the words are on the screen.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { buildOnce } from "./helpers.mjs";
import { CORPUS, MODULES, POOL } from "./card-corpus.mjs";
import { LANGUAGES, labelFor } from "../src/languages.ts";
import { formsOf } from "../src/cards.ts";
import { answersOf, meaningsOf, splitAlternatives } from "../src/answers.ts";

const built = await buildOnce(["card-editor.tsx"]);
const { CardEditor } = await import(path.join(built, "card-editor.js"));

const decode = (/** @type {string} */ s) => s
  .replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");

/** The card as a teacher reading it sees it: every tab, as one run of words. */
const readOut = (/** @type {Record<string, any>} */ card) => {
  const quiet = console.error;
  console.error = () => {};
  let markup = "";
  try {
    markup = renderToStaticMarkup(React.createElement(CardEditor, {
      card,
      lang: LANGUAGES[card.lang],
      modules: MODULES,
      inModules: card.decks || [],
      allCards: POOL,
      onSave() {},
      onClose() {},
      onUnlock() {},
      locked: true,
    }));
  } finally {
    console.error = quiet;
  }
  /* A box's words are its text: read, a field is what is in it. */
  const values = [...markup.matchAll(/<(?:input|textarea)[^>]*\svalue="([^"]*)"/g)].map((m) => m[1]);
  const areas = [...markup.matchAll(/<textarea[^>]*>([^<]*)<\/textarea>/g)].map((m) => m[1]);
  return decode([markup.replace(/<[^>]+>/g, " "), ...values, ...areas].join(" ")).replace(/\s+/g, " ");
};

/** Every text a teacher wrote on the card, each with what it is. */
const written = (/** @type {Record<string, any>} */ card) => {
  const lang = LANGUAGES[card.lang];
  /** @type {[string, string, string[]][]} what, the text, other ways the screen may say it */
  const out = [];
  const add = (/** @type {string} */ what, /** @type {unknown} */ value, /** @type {string[]} */ also = []) => {
    const text = String(value == null ? "" : value).trim();
    if (text) out.push([what, text, also]);
  };
  formsOf(card).forEach((/** @type {Record<string, any>} */ form, /** @type {number} */ i) => {
    const at = `form ${i + 1}`;
    for (const a of answersOf(form)) {
      add(`${at}: an accepted answer`, a.text);
      add(`${at}: its transliteration`, a.lat);
    }
    for (const lat of splitAlternatives(form.lat)) add(`${at}: a transliteration`, lat);
    for (const en of meaningsOf(form)) add(`${at}: an English answer`, en);
    for (const field of ["number", "gender"]) {
      const v = String(form[field] || "");
      if (v && v !== "na") add(`${at}: its ${field}`, v, [labelFor({ [field]: v }, lang)].filter(Boolean));
    }
    add(`${at}: its description`, form.desc);
    add(`${at}: its description's English`, form.descEn);
  });
  add("the clue", card.clue);
  if (card.saidTo) add("who it is said to", "Said to several people");
  add("the exact name", card.ref);
  for (const g of [].concat(card.fills || [])) add("a group", g);
  for (const line of card.lines || []) {
    add("a line", line.ar);
    add("a line's English", line.en);
    add("a line's transliteration", line.lat);
  }
  return out;
};

/* Blanks are drawn as pills, so a sentence's words are found with the
   braces taken out and the blank's name standing on its own. */
const bare = (/** @type {string} */ s) => s.replace(/\{\{([^}]+)\}\}/g, " $1 ").replace(/\s+/g, " ").trim().toLowerCase();

/* No card in the corpus has a description or a clue, which live on More;
   the first word again with both, so they are walked too. */
const noun = CORPUS[0].card;
const CASES = CORPUS.concat([{
  what: "the same word with a description and a clue",
  card: {
    ...noun,
    clue: "the one you read",
    forms: [{ ...noun.forms[0], desc: "فيه صفحات", descEn: "it has pages" }, ...noun.forms.slice(1)],
  },
}]);

test("every text written on a card is on its tabs while the card is read", () => {
  const misses = [];
  for (const { what, card } of CASES) {
    const screen = bare(readOut(card));
    for (const [field, text, also] of written(card)) {
      const found = [text, ...also].some((t) => screen.includes(bare(t)));
      if (!found) misses.push(`${what}: ${field} "${text}"`);
    }
  }
  assert.deepEqual(misses, [], `reading shows less than the card holds:\n${misses.join("\n")}`);
});
