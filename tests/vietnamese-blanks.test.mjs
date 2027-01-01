// @ts-check
/*
 * Vietnamese sentences with blanks (0.965): a name that fits the word for
 * *I*, a noun with its classifier, and English for more than one of it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { buildOnce } from "./helpers.mjs";
import { LANGUAGES, cardDims } from "../src/languages.ts";
import * as P from "../src/people.ts";
import { asksClassifier, blankName, classifierBase, fillsOf, refClash, renamedIn, renameSlot, slotName } from "../src/variables.ts";
import { narrowed, reviewPool, sentencesOf } from "../src/review.ts";
import { castFill, filledScene } from "../src/cast.ts";
import { linkSaid, namedBlanks } from "../src/card-facts.ts";
import { hasGrammar, withoutGrammar } from "../src/basic-card.ts";

const built = await buildOnce(["card-editor.tsx"]);
const T = await import(path.join(built, "card-editor.js"));
const vi = LANGUAGES.vi;
const ROWS = /** @type {P.PeopleRow[]} */ (vi.people);

/** @returns {any} */
const word = (/** @type {string} */ id, /** @type {string} */ category, /** @type {string} */ ar, /** @type {string} */ en, extra = {}, card = {}) => ({
  id, lang: "vi", kind: "word", category, tags: [], created: 2, ...card,
  forms: [{ id, ar, en, lat: "", lang: "vi", s: {}, ...extra }],
});
const pairs = ROWS.filter((r) => P.kindOfRow(r.id) === "pair" && r.step < 3)
  .map((r) => word(`c-${r.id}`, "pronoun", r.ar, P.peopleEnglish(r), {}, { person: r.id }));
const names = [
  word("lan", "person", "Lan", "Lan", { bearer: "woman" }),
  word("nam", "person", "Nam", "Nam", { bearer: "man" }),
  word("minh", "person", "Minh", "Minh", { bearer: "either" }),
  word("an", "person", "An", "An"),
];
const cat = word("cat", "noun", "mèo", "cat", { classifier: "con", enMany: "cats" });
const book = word("book", "noun", "sách", "book", { classifier: "cuốn" });
const water = word("water", "noun", "nước", "water");
const nums = [
  word("one", "number", "một", "one", {}, { fills: ["num"] }),
  word("two", "number", "hai", "two", {}, { fills: ["num"] }),
  word("n12", "number", "mười hai", "12", {}, { fills: ["num"] }),
];
const black = word("black", "adjective", "đen", "black");
const pool = [...pairs, ...names, cat, book, water, ...nums, black];

const said = (/** @type {string} */ ar, /** @type {string} */ en, extra = {}) => {
  const s = /** @type {any} */ ({ id: "s", lang: "vi", kind: "sentence", sentence: true, tags: [], created: 9, forms: [{ id: "s", ar, en, lat: "", lang: "vi", s: {}, ...extra }] });
  return sentencesOf(s, s.forms[0], [...pool, s], vi).list.map((/** @type {any} */ x) => `${x.ar} | ${x.en}`);
};
const has = (/** @type {string[]} */ list, /** @type {string} */ text) => list.some((x) => x.includes(text));

test("a name that is the speaker's fits the word for I, and nobody's is the same as before", () => {
  const before = said("{{person-i}} tên là {{person}}", "My name is {{person}}");
  assert.ok(has(before, "Anh tên là Lan"), "not said whose: any name");
  const mine = said("{{person-i}} tên là {{person}}", "My name is {{person}}", { agrees: { person: "person-i" } });
  for (const odd of ["Anh tên là Lan", "Chị tên là Nam"]) assert.ok(!has(mine, odd), odd);
  for (const ok of ["Anh tên là Nam", "Chị tên là Lan", "Anh tên là Minh", "Chị tên là Minh", "Anh tên là An", "Em tên là Lan", "Em tên là Nam"]) assert.ok(has(mine, ok), ok);
  const likes = said("{{person-i}} thích {{person}}", "I like {{person}}", { agrees: { person: "-" } });
  assert.ok(has(likes, "Anh thích Lan"));
  assert.ok(has(likes, "Chị thích Nam"));
});

test("a name can be the listener's too", () => {
  const list = said("{{person-you}} tên là {{person}}", "Your name is {{person}}", { agrees: { person: "person-you" } });
  assert.ok(has(list, "Anh tên là Nam") && has(list, "Chị tên là Lan"));
  assert.ok(!has(list, "Anh tên là Lan") && !has(list, "Chị tên là Nam"));
});

test("every pair says the sex of the one spoken to where the word does", () => {
  for (const r of ROWS.filter((x) => P.kindOfRow(x.id) === "pair")) {
    const you = r.ar.split(" · ")[1];
    const want = ["anh", "chú", "ông", "bố"].includes(you) ? "m" : ["chị", "cô", "bà", "mẹ"].includes(you) ? "f" : undefined;
    assert.equal(r.hearer, want, r.id);
  }
});

test("a line of a conversation keeps to it as well", () => {
  const scene = /** @type {any} */ ({
    id: "d", lang: "vi", kind: "dialog", tags: [], created: 9, people: [{ name: "A" }, { name: "B" }],
    lines: [{ id: "l1", who: 0, ar: "{{person-i}} tên là {{person}}", en: "My name is {{person}}", lat: "", agrees: { person: "person-i" } }],
  });
  const owners = new Map();
  const wired = {
    card: scene,
    poolOf: (/** @type {any} */ line) => {
      const { values, owner } = reviewPool(line, pool, vi);
      for (const [k, v] of owner) owners.set(k, v);
      return values;
    },
    ownerOf: (/** @type {any} */ v) => owners.get(String(v.id || v.ar)) || null,
    langFor: () => vi,
    gateOf: /** @type {any} */ (null),
  };
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const fill = castFill(/** @type {any} */ ({ ...wired, turn: i }));
    if (!fill) continue;
    const at = filledScene(scene, fill);
    seen.add(String(/** @type {any} */ (at).lines[0].ar));
  }
  const list = [...seen];
  assert.ok(has(list, "Anh tên là Nam") && has(list, "Chị tên là Lan"), list.join(" / "));
  assert.ok(!has(list, "Anh tên là Lan") && !has(list, "Chị tên là Nam"), list.join(" / "));
});

test("the sentence is asked whose name it is only where there is somebody to have it", () => {
  const f = (/** @type {string} */ ar) => ({ id: "s", ar, en: "" });
  assert.deepEqual([...namedBlanks(f("{{person-i}} tên là {{person}}"), pool, vi)], [["person", ["person-i"]]]);
  assert.equal(namedBlanks(f("Đây là {{person}}"), pool, vi).size, 0);
  assert.equal(namedBlanks(f("{{person-i}} {{adjective}}"), pool, vi).size, 0);
  assert.equal(namedBlanks(f("{{person-i}} {{person}}"), pool, LANGUAGES["ar-PS"]).size, 0);
  assert.equal(linkSaid("person", "person-i"), "The speaker’s name");
  assert.equal(linkSaid("person", "-"), "Someone else’s name");
  assert.equal(linkSaid("verb", "-"), "nothing");
});

test("a name's card asks whose kind it is, in Vietnamese only", () => {
  assert.ok(cardDims(vi, "person").some((d) => d.field === "bearer"));
  assert.ok(!cardDims(vi, "").length, "nor a card whose kind isn't said");
  assert.deepEqual(T.oneValuePerCard(vi, names[0].forms)[0].bearer, "woman");
  assert.ok(!cardDims(vi, "noun").some((d) => d.field === "bearer"));
  for (const id of Object.keys(LANGUAGES).filter((x) => x !== "vi"))
    assert.ok(!cardDims(LANGUAGES[id], "person").some((d) => d.field === "bearer"), id);
});

test("a noun stands with its classifier where the blank asks, and alone where it does not", () => {
  assert.deepEqual(said("Tôi thích {{noun}}", "I like {{noun}}").sort(), ["Tôi thích mèo | I like cat", "Tôi thích nước | I like water", "Tôi thích sách | I like book"]);
  assert.deepEqual(said("{{noun-classifier}} này", "this {{noun-classifier}}").sort(), ["Con mèo này | this cat", "Cuốn sách này | this book"], "a noun with none written is left out");
  assert.ok(fillsOf(cat).includes("noun-classifier"));
  assert.ok(!fillsOf(water).includes("noun-classifier"));
  const pet = { ...cat, fills: ["pet"] };
  assert.ok(asksClassifier(pet, "pet-classifier"));
  assert.ok(!asksClassifier({ ...cat, fills: ["pet-classifier"] }, "pet-classifier"), "a group of that name is a group");
});

test("the name of such a blank is kept, moved and read as one", () => {
  assert.equal(classifierBase("noun-classifier"), "noun");
  assert.equal(classifierBase("classifier"), "");
  assert.equal(blankName("noun-classifier"), "noun + classifier");
  assert.equal(slotName("a-group-of-pets-at-home-classifier"), "a-group-of-pets-at-home-classifier");
  assert.ok(refClash("noun-classifier", []));
  assert.ok(refClash("pet-classifier", [{ ...cat, fills: ["pet"] }]));
  const talk = { id: "s", sentence: true, forms: [{ id: "s", ar: "{{person-i}} {{pal}}", en: "{{pal}}", agrees: { pal: "person-i" } }] };
  assert.deepEqual(/** @type {any} */ (renamedIn(talk, "pal", "friend")).forms[0].agrees, { friend: "person-i" });
  assert.equal(renameSlot("{{pet-classifier}}", "pet", "animal"), "{{pet-classifier}}", "by itself it is another name");
  const card = /** @type {any} */ ({ id: "s", lang: "vi", sentence: true, forms: [{ id: "s", ar: "{{noun-classifier}} này", en: "this {{noun-classifier}}" }] });
  const out = /** @type {any} */ (narrowed(card, "noun-classifier", "pet", [cat]));
  assert.equal(out.frame.forms[0].ar, "{{pet-classifier}} này");
  assert.deepEqual(out.fillers[0].fills, ["pet"]);
  const mine = /** @type {any} */ ({ id: "s", lang: "vi", sentence: true, forms: [{ id: "s", ar: "{{person-i}} tên là {{person}}", en: "My name is {{person}}", agrees: { person: "person-i" } }] });
  const few = /** @type {any} */ (narrowed(mine, "person", "friends", [names[0]]));
  assert.deepEqual(few.frame.forms[0].agrees, { friends: "person-i" }, "and it is still the speaker's");
});

test("after a number above one the English is the one for more than one", () => {
  const list = said("{{num}} {{noun-classifier}}", "{{num}} {{noun-classifier}}").sort();
  assert.ok(has(list, "Hai con mèo | Two cats"), list.join("\n"));
  assert.ok(has(list, "Mười hai con mèo | 12 cats"));
  assert.ok(has(list, "Một con mèo | One cat"));
  assert.ok(has(list, "Một cuốn sách | One book"), "one of a noun with no plural is fine");
  assert.ok(!has(list, "Hai cuốn sách"), "and two are not made");
  assert.deepEqual(said("2 {{noun-classifier}}", "2 {{noun-classifier}}"), ["2 con mèo | 2 cats"]);
  assert.deepEqual(said("hai {{noun-classifier}} {{adjective}}", "two {{adjective}} {{noun-classifier}}"), ["hai con mèo đen | two black cats"]);
  assert.ok(has(said("1 {{noun-classifier}}", "1 {{noun-classifier}}"), "1 cat"));
  assert.ok(has(said("Tôi có {{noun}}", "I have one dog and {{noun}}"), "and cat"));
});

test("both are part of what a plain card does not hold", () => {
  assert.ok(hasGrammar({ enMany: "cats" }));
  assert.ok(hasGrammar({ bearer: "man" }));
  assert.deepEqual(withoutGrammar({ ar: "mèo", enMany: "cats", classifier: "con" }), { ar: "mèo" });
});

test("a card opened and saved again keeps what was written", () => {
  const lead = T.initialForms(cat, null)[0];
  assert.equal(lead.enMany, "cats");
  assert.equal(lead.classifier, "con");
  assert.equal(T.initialForms(names[0], null)[0].bearer, "woman");
  assert.equal("enMany" in T.initialForms(book, null)[0], false);
});
