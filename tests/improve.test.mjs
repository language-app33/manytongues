/*
 * Improve (0.857): what the LLM is given, its answer read back, and what
 * the ticked parts of it make. See src/improve.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { after, codesOf, extrasOf, FIRST_ASK, improveText, moduleCode, planFrom, qualityAfter, readAnswer, resultOf, restAccepted, settled, ticksOf, usersOf, wordsFound } from "../src/improve.ts";
import { moduleQuality } from "../src/module-quality.ts";
import { LANGUAGES } from "../src/languages.ts";

const ar = LANGUAGES["ar-PS"];
const M = "d0001";
/** @param {string} id @param {string} w @param {string} en @param {string} [category] @param {string[]} [decks] @returns {any} */
const word = (id, w, en, category = "noun", decks = [M]) => ({
  id, lang: "ar-PS", category, forms: [{ ar: w, lat: `${en}-say`, en, ask: true }], uses: [], decks,
});
/** @param {string} id @param {string} s @param {string} en @param {string[]} uses @param {string[]} [decks] @returns {any} */
const sentence = (id, s, en, uses, decks = [M]) => ({
  id, lang: "ar-PS", category: "", sentence: true, forms: [{ ar: s, lat: `${en}-say`, en, ask: true }], uses, decks,
});

const coffee = word("w-coffee", "قهوة", "coffee");
const tea = word("w-tea", "شاي", "tea");
const market = word("w-market", "سوق", "market");
const big = word("w-big", "كبير", "big", "adjective");
const near = sentence("s-near", "السوق قريب", "the market is near", []);
const held = [coffee, tea, market, big, near];
const bread = word("w-bread", "خبز", "bread", "noun", ["d2"]);
const bigMarket = sentence("s-bigmarket", "سوق كبير", "a big market", [], ["d2"]);
const own = [bread, bigMarket];

/** @param {any} [more] @returns {any} */
const ctx = (more = {}) => ({
  lang: ar, module: { id: M, title: "At the market" }, held, own, known: held, pool: held.concat(own), taughtBy: "deck",
  modulesOf: (/** @type {any} */ c) => (c.decks || []).map((/** @type {string} */ d) => (d === "d2" ? "Food" : "At the market")), ...more,
});
const { codeOf } = codesOf(held.concat(own));
/** @param {any[]} items @param {any} [c] */
const plan = (items, c = ctx()) => planFrom(items, c);
/** @param {any[]} items @param {any} [c] */
const all = (items, c = ctx()) => {
  const p = plan(items, c);
  return { p, r: resultOf(p, ticksOf(p, restAccepted(p, {})), c) };
};
const quality = (/** @type {any} */ c = ctx()) => moduleQuality(c.held, { lang: ar, pool: c.pool, known: c.known, own: c.own, pending: true, taughtBy: "deck" });

test("the text holds the module, the score, the other material and the instructions", () => {
  const text = improveText(ctx(), quality(), "Beginners.", { ...FIRST_ASK, words: 3 });
  for (const c of held.concat(own)) assert.ok(text.includes(codeOf(c.id)), c.id);
  assert.match(text, /Reuse before you create/);
  assert.match(text, /Score now: \d+ out of 100/);
  assert.match(text, /in "Food"/);
  assert.match(text, /## From the teacher\n\nBeginners\./);
  assert.ok(text.includes(moduleCode(M)));
  assert.doesNotMatch(text, /undefined|\[object|NaN/);
  assert.doesNotMatch(improveText(ctx(), quality()), /From the teacher/);
});

test("the text says nothing about people", () => {
  const signed = held.map((c) => ({ ...c, owner: "taleb-1", ownerName: "Taleb", editedByName: "Rana" }));
  const c = ctx({ held: signed });
  assert.doesNotMatch(improveText(c, quality(c)), /taleb|rana/i);
});

test("a code is the same however the cards are ordered, and a clash goes by its id", () => {
  assert.match(codeOf("w-tea"), /^c[a-z0-9]{6}$/);
  assert.equal(codesOf(own.concat(held)).codeOf("w-tea"), codeOf("w-tea"));
  const { idOf } = codesOf(held);
  assert.equal(idOf(codeOf("w-tea").toUpperCase()), "w-tea");
  assert.equal(idOf("w-tea"), "w-tea");
  assert.equal(idOf("c000000"), "");
});

test("an answer is read one object a line, in an array, spread out, or with talk around it", () => {
  const one = '{"do":"link","sentence":"c1","words":["c2"]}';
  assert.equal(readAnswer(`Sure!\n\`\`\`json\n${one}\n${one}\n\`\`\`\nHope {this} helps`).items.length, 2);
  assert.equal(readAnswer(`[${one},\n${one}]`).items.length, 2);
  assert.equal(readAnswer(`{"cards":[${one},${one}]}`).items.length, 2);
  assert.equal(readAnswer('{\n "do": "word",\n "text": "x",\n}').items.length, 1);
  assert.equal(readAnswer('{"do":"sentence","text":"a {{drink}} }"}').items[0].text, "a {{drink}} }");
  assert.deepEqual(readAnswer("no cards here"), { items: [], broken: 0 });
});

test("a line that can't be read costs itself alone", () => {
  const got = readAnswer('{"do":"add","card":"a"}\n{"do":"add","card":"b\n{"do":"add","card":"c"}\n{"do":"word","text":"cut sho');
  assert.deepEqual(got.items.map((x) => x.card), ["a", "c"]);
  assert.equal(got.broken, 2);
});

test("a sentence is linked to the words in it, and to no other", () => {
  const { p, r } = all([{ do: "sentence", id: "n1", text: "قهوة وشاي", say: "x", meaning: "coffee and tea", words: [codeOf("w-coffee"), codeOf("w-tea"), codeOf("w-market"), "c000000"] }]);
  assert.deepEqual(r.made[0].uses, ["w-coffee", "w-tea"]);
  assert.equal(r.made[0].sentence, true);
  assert.deepEqual(r.made[0].decks, [M]);
  assert.equal(p.problems.length, 2);
});

test("a new word the teacher has is the teacher's card, put in the module", () => {
  const { p, r } = all([
    { do: "word", id: "n1", text: "خبز", meaning: "Bread", kind: "noun" },
    { do: "sentence", id: "n2", text: "خبز وشاي", meaning: "bread and tea", words: ["n1", codeOf("w-tea")] },
  ]);
  assert.deepEqual(p.entries.map((e) => e.kind), ["add", "sentence"]);
  assert.deepEqual(r.touched.map((c) => c.id), ["w-bread"]);
  assert.deepEqual(r.touched[0].decks, ["d2", M]);
  assert.deepEqual(r.made[0].uses, ["w-bread", "w-tea"]);
});

test("a sentence the teacher has is theirs too, with its links", () => {
  const { r } = all([{ do: "sentence", id: "n1", text: "سوق كبير", meaning: "a big market", words: [codeOf("w-market"), codeOf("w-big")] }]);
  assert.equal(r.made.length, 0);
  assert.deepEqual(r.touched[0].uses, ["w-market", "w-big"]);
});

test("a new word keeps its kind and gender where the language has them, and verbs are refused", () => {
  const { p, r } = all([
    { do: "word", id: "n1", text: "حليب", say: "7aliib", meaning: "milk", kind: "noun", gender: "masculine", number: "nonsense" },
    { do: "word", id: "n2", text: "شرب", meaning: "drink", kind: "verb" },
  ]);
  assert.equal(r.made.length, 1);
  assert.equal(r.made[0].category, "noun");
  assert.equal(r.made[0].forms[0].gender, "masculine");
  assert.notEqual(r.made[0].forms[0].number, "nonsense");
  assert.match(p.problems[0], /verb card has to be written by hand/);
});

test("a word left unticked takes its links with it", () => {
  const p = plan([
    { do: "word", id: "n1", text: "حليب", meaning: "milk", kind: "noun" },
    { do: "sentence", id: "n2", text: "قهوة وحليب", meaning: "coffee and milk", words: ["n1", codeOf("w-coffee")] },
    { do: "conversation", id: "n3", title: "Two", speakers: ["Lina", "Sami"], lines: [{ who: 1, sentence: "n2" }, { who: 2, text: "شاي", meaning: "tea", words: [codeOf("w-tea")] }] },
  ]);
  const [w, s, c] = p.entries;
  const r = resultOf(p, new Set([s.key, c.key]), ctx());
  assert.deepEqual(r.made[0].uses, ["w-coffee"]);
  assert.equal(r.made[1].lines[0].from, s.id);
  const alone = resultOf(p, new Set([w.key, c.key]), ctx()).made[1];
  assert.equal(alone.lines[0].from, undefined, "a line keeps its words without its sentence");
  assert.equal(alone.lines[0].ar, "قهوة وحليب");
  assert.deepEqual(alone.lines[0].uses, [w.id, "w-coffee"]);
  assert.deepEqual(alone.speakers, ["Lina", "Sami"]);
});

const drinks = {
  do: "sentence", id: "n1", text: "بدي {{Drink}}", say: "biddi {{Drink}}", meaning: "I want {{Drink}}",
  blanks: { Drink: [codeOf("w-coffee"), codeOf("w-tea")] }, makes: ["بَدّي قَهوة."],
};

test("a blank lists every sentence it makes, and ticks those the LLM wrote out", () => {
  const { p, r } = all([drinks]);
  const [e] = p.entries;
  assert.deepEqual((e.makes || []).map((m) => [m.en, m.meant]), [["I want coffee", true], ["I want tea", false]]);
  assert.equal(r.made[0].forms[0].ar, "بدي {{drink}}");
  assert.deepEqual(r.touched.map((c) => c.fills), [["drink"], ["drink"]]);
  assert.equal(r.reviews[e.id].ok.length, 1);
  assert.equal(r.reviews[e.id].no.length, 1);
  const before = qualityAfter(resultOf(p, new Set(), ctx()), ctx());
  const met = (/** @type {any} */ q, /** @type {string} */ id) => q.words.find((/** @type {any} */ w) => w.id === id).forms[0].met;
  assert.equal(met(before, "w-coffee"), 0);
  assert.equal(met(qualityAfter(r, ctx()), "w-coffee"), 1, "the approved one counts");
  assert.equal(met(qualityAfter(r, ctx()), "w-tea"), 0, "the other does not");
});

test("a blank nothing fits, or named as the app names its own, is refused", () => {
  assert.match(plan([{ ...drinks, blanks: {} }]).problems[0], /no word fits its blank/);
  const odd = JSON.parse(JSON.stringify(drinks).replaceAll("Drink", "adjective"));
  assert.match(plan([odd]).problems[0], /already uses for something else/);
});

test("a change is never ticked, and takes the recording and old answers with it", () => {
  const heard = { ...near, forms: [{ ...near.forms[0], clips: ["a".repeat(64)], answers: [{ text: "السوق قريب" }] }] };
  const c = ctx({ held: [coffee, tea, market, big, heard] });
  const p = plan([{ do: "change", card: codeOf("s-near"), text: "السوق كبير", meaning: "the market is big", words: [codeOf("w-market"), codeOf("w-big")], why: "near is not taught" }], c);
  assert.equal(p.entries[0].losesRecording, true);
  assert.equal(ticksOf(p, restAccepted(p, {})).size, 0);
  const [card] = resultOf(p, new Set([p.entries[0].key]), c).changed;
  assert.equal(card.forms[0].ar, "السوق كبير");
  assert.deepEqual(card.forms[0].clips, []);
  assert.equal(card.forms[0].answers, undefined);
  assert.deepEqual(card.uses, ["w-market", "w-big"]);
  assert.equal(heard.forms[0].ar, "السوق قريب", "the teacher's card itself is untouched");
});

test("a pronunciation filled in keeps the recording, and a word is never reworded", () => {
  const bare = { ...tea, forms: [{ ...tea.forms[0], lat: "", clips: ["a".repeat(64)] }] };
  const c = ctx({ held: [coffee, bare, market, big, near] });
  const p = plan([
    { do: "change", card: codeOf("w-tea"), say: "shaay" },
    { do: "change", card: codeOf("w-coffee"), text: "بن" },
  ], c);
  assert.equal(p.entries.length, 1);
  assert.match(p.problems[0], /change it by hand/);
  const [card] = resultOf(p, new Set([p.entries[0].key]), c).changed;
  assert.equal(card.forms[0].lat, "shaay");
  assert.equal(card.forms[0].clips.length, 1);
});

test("an answer for another module says so, and nonsense breaks nothing", () => {
  assert.equal(plan([{ do: "answer", module: moduleCode(M) }]).otherModule, false);
  assert.equal(plan([{ do: "answer", module: "mzzzzzz" }]).otherModule, true);
  const p = plan([{ do: "dance" }, { do: "word" }, { do: "sentence", words: 5 }, { do: "link" }, { do: "add", card: {} }, { do: "change" },
    { do: "text", lines: [null, 3] }, { do: "sentence", text: "قهوة", blanks: "x", makes: 4, words: [null] }]);
  assert.ok(p.problems.length >= 6);
});

test("a conversation of too many lines is cut, and says so", () => {
  const lines = Array.from({ length: 14 }, () => ({ who: 1, text: "قهوة", meaning: "coffee" }));
  const { p, r } = all([{ do: "conversation", title: "Long", lines }]);
  assert.equal(r.made[0].lines.length, 12);
  assert.match(p.problems[0], /first 12 lines/);
});

test("the score rises with a good answer, and ids settle once saved", () => {
  const items = [
    { do: "link", sentence: codeOf("s-near"), words: [codeOf("w-market")] },
    { do: "add", card: codeOf("s-bigmarket"), words: [codeOf("w-market"), codeOf("w-big")] },
    { do: "word", id: "n1", text: "قريب", say: "2ariib", meaning: "near" },
    { do: "sentence", id: "n2", text: "قهوة وشاي", say: "x", meaning: "coffee and tea", words: [codeOf("w-coffee"), codeOf("w-tea")] },
    { do: "text", id: "n3", title: "Here", lines: [{ sentence: "n2" }, { text: "السوق كبير", say: "x", meaning: "the market is big", words: [codeOf("w-market"), codeOf("w-big")] }] },
  ];
  const { r } = all(items);
  const was = quality().score || 0;
  assert.ok((qualityAfter(r, ctx()).score || 0) > was + 20);
  assert.equal(after(r, ctx()).held.length, held.length + 4);
  const text = r.made.find((c) => c.lines) || {};
  assert.equal(settled(text, new Map([["new:n2", "real"]])).lines[0].from, "real");
});

test("a link on a line picked from a sentence goes on the sentence", () => {
  const scene = {
    id: "t-here", lang: "ar-PS", category: "", sceneKind: "text", speakers: [], uses: [], decks: [M],
    forms: [{ ar: "", lat: "", en: "Here" }],
    lines: [{ ar: "سوق كبير", lat: "x", en: "a big market", from: "s-bigmarket", uses: [] }, { ar: "قهوة", lat: "x", en: "coffee", uses: [] }],
  };
  const c = ctx({ held: held.concat([scene]) });
  const { p, r } = all([{ do: "link", sentence: codesOf(c.held.concat(own)).codeOf("t-here"), line: 1, words: [codeOf("w-market")] }], c);
  assert.deepEqual(p.problems, []);
  assert.deepEqual(r.touched.map((x) => [x.id, x.uses]), [["s-bigmarket", ["w-market"]]]);
  assert.deepEqual(after(r, c).held.find((x) => x.id === "t-here")?.lines[0].uses, ["w-market"]);
  const none = plan([{ do: "link", sentence: codesOf(c.held).codeOf("t-here"), line: 1, words: [codeOf("w-market")] }], ctx({ held: c.held, own: [], pool: c.held }));
  assert.equal(none.entries.length, 0);
  assert.match(none.problems[0], /somebody else's sentence/);
});

const near2 = { do: "word", id: "n1", text: "قريب", say: "2ariib", meaning: "near" };
const nearToday = { do: "sentence", id: "n2", text: "السوق قريب اليوم", say: "x", meaning: "the market is near today", words: [codeOf("w-market"), "n1"] };

test("nothing is added until it is accepted, and the rest never takes a change", () => {
  const p = plan([near2, nearToday, { do: "change", card: codeOf("s-near"), meaning: "the market is close" }]);
  assert.equal(ticksOf(p, {}).size, 0);
  const said = restAccepted(p, { [p.entries[0].key]: "no" });
  assert.deepEqual(p.entries.map((e) => said[e.key]), ["no", "ok", undefined]);
  const r = resultOf(p, ticksOf(p, said), ctx());
  assert.deepEqual(r.made.map((c) => c.uses), [["w-market"]], "a rejected word is not linked");
});

test("a new sentence is named by its meaning, or as the teacher writes", () => {
  assert.equal(plan([nearToday]).entries[0].card?.name, "the market is near today");
  const p = planFrom([near2, nearToday], ctx(), { 1: { ...nearToday, name: "Near", text: "السوق قريب" , words: ["n1"] } });
  /* The words are the module's own sentence now, so it is that card. */
  assert.deepEqual(p.entries.map((e) => [e.kind, e.id]), [["word", "new:n1"], ["link", "s-near"]]);
  const q = planFrom([near2, nearToday], ctx(), { 1: { ...nearToday, name: "Near" } });
  assert.equal(q.entries[1].card?.name, "Near");
  assert.equal(q.entries[1].key, plan([near2, nearToday]).entries[1].key, "and what was decided still fits it");
});

test("a rejected word knows which cards use it", () => {
  const items = [near2, nearToday, { do: "text", id: "n3", title: "Here", lines: [{ text: "قهوة", meaning: "coffee", words: [codeOf("w-coffee")] }, { text: "قريب", meaning: "near", words: ["n1"] }] }];
  const p = plan(items);
  assert.deepEqual(usersOf(p, p.entries[0], {}).map((e) => e.kind), ["sentence", "scene"]);
  assert.deepEqual(usersOf(p, p.entries[0], { [p.entries[1].key]: "no" }).map((e) => e.kind), ["scene"]);
});

test("the words offered in an edit are those in the text", () => {
  assert.deepEqual(wordsFound("السوق كبير", held.concat(own), ar).map((c) => c.id), ["w-market", "w-big"]);
  assert.deepEqual(wordsFound("{{drink}}", held, ar), []);
});

test("the text says what the module is about, and how much may be added", () => {
  const text = improveText(ctx(), quality());
  assert.match(text, /This module is about: "At the market"/, "its title, until the teacher says more");
  assert.match(text, /Add 10 cards at most/);
  assert.match(text, /Bring no new words into this module/);
  assert.doesNotMatch(text, /"do":"word"|as high as you can|undefined/);
  assert.ok(!text.includes(codeOf("w-bread")), "a word it may not add is not offered");
  assert.ok(text.includes(codeOf("s-bigmarket")), "a sentence it may add is");
  const more = improveText(ctx(), quality(), "", { topic: "Buying drinks", words: 3, cards: null });
  assert.match(more, /This module is about: "Buying drinks"/);
  assert.match(more, /3 new words at most/);
  assert.match(more, /"do":"word"/);
  assert.doesNotMatch(more, /cards at most/);
});

test("what is past the limits is set apart, with the cards that use it", () => {
  const p = plan([near2, nearToday,
    { do: "sentence", id: "n3", text: "قهوة وشاي", meaning: "coffee and tea", words: [codeOf("w-coffee"), codeOf("w-tea")] },
    { do: "add", card: codeOf("s-bigmarket"), words: [codeOf("w-market")] },
    { do: "add", card: codeOf("w-bread") },
    { do: "link", sentence: codeOf("s-near"), words: [codeOf("w-market")] }]);
  const over = (/** @type {number | null} */ words, /** @type {number | null} */ cards) => {
    const extra = extrasOf(p, { topic: "", words, cards });
    return p.entries.map((e, i) => (extra.has(e.key) ? i : -1)).filter((i) => i >= 0);
  };
  assert.deepEqual(over(null, null), []);
  assert.deepEqual(over(0, null), [0, 1, 4], "both words, and the sentence that needs one");
  assert.deepEqual(over(1, null), [4]);
  assert.deepEqual(over(0, 1), [0, 1, 3, 4], "the first card that fits is kept, and a link is never counted");
  assert.deepEqual(over(null, 2), [2, 3, 4]);
  const extra = extrasOf(p, FIRST_ASK);
  const said = restAccepted(p, {}, extra);
  assert.deepEqual(p.entries.map((e) => said[e.key]), [undefined, undefined, "ok", "ok", undefined, "ok"]);
});

test("a word named after the sentence that uses it still takes it along", () => {
  const p = plan([{ do: "sentence", id: "n1", text: "خبز وشاي", meaning: "bread and tea", words: [codeOf("w-bread"), codeOf("w-tea")] }, { do: "add", card: codeOf("w-bread") }]);
  assert.equal(extrasOf(p, { topic: "", words: null, cards: 1 }).size, 2);
});

test("a card is taken out of the module only by itself, and is no longer taught here", () => {
  const items = [{ do: "remove", card: codeOf("w-tea"), why: "not about the market" }, { do: "remove", card: codeOf("w-tea") }, { do: "remove", card: codeOf("w-bread") }];
  const p = plan(items);
  assert.deepEqual(p.entries.map((e) => [e.kind, e.why]), [["remove", "not about the market"]]);
  assert.match(p.problems[0], /isn't in this module/);
  assert.deepEqual(restAccepted(p, {}), {});
  const r = resultOf(p, new Set([p.entries[0].key]), ctx());
  assert.deepEqual(r.removed, ["w-tea"]);
  assert.deepEqual(r.touched.map((c) => c.decks), [[]]);
  assert.deepEqual(tea.decks, [M], "the teacher's card itself is untouched");
  const gone = after(r, ctx());
  assert.ok(!gone.held.some((c) => c.id === "w-tea") && !gone.known.some((c) => c.id === "w-tea"));
  const kept = after(r, ctx({ elsewhere: new Set(["w-tea"]) }));
  assert.ok(!kept.held.some((c) => c.id === "w-tea") && kept.known.some((c) => c.id === "w-tea"), "taught by another module still");
});

test("a word set's card is not taken out alone", () => {
  const he = { ...word("w-he", "هو", "he", "pronoun"), person: "he" };
  const c = ctx({ held: held.concat([he]) });
  const p = plan([{ do: "remove", card: codesOf(c.held.concat(own)).codeOf("w-he") }], c);
  assert.equal(p.entries.length, 0);
  assert.match(p.problems[0], /part of a word set/);
});

test("sentences with two blanks are asked for first, small, and with agreement left to the app", () => {
  const text = improveText(ctx(), quality());
  assert.match(text, /Prefer sentences with blanks/);
  assert.match(text, /about 6 sentences and never more than 12/);
  assert.match(text, /a word of kind adjective/);
  assert.match(text, /"gender":"feminine"/);
  const vi = LANGUAGES.vi;
  const c = { ...ctx({ held: [], own: [], known: [], pool: [] }), lang: vi };
  const plain = improveText(c, moduleQuality([], { lang: vi, pool: [], known: [], taughtBy: "deck" }));
  assert.match(plain, /Prefer sentences with blanks/);
  assert.doesNotMatch(plain, /Agreement is done for you|"gender":"feminine"/);
});

/** @param {string} id @param {string} m @param {string} f @param {string} en @returns {any} */
const agreeing = (id, m, f, en) => ({
  id, lang: "ar-PS", category: "adjective", uses: [], decks: [M],
  forms: [{ id, ar: m, lat: en, en, ask: true }, { id: `${id}-f`, ar: f, lat: en, en, ask: true, row: "agreement", col: "feminine" }],
});

test("two blanks agree, and a gender nobody wrote can be suggested", () => {
  const bread2 = { ...bread, decks: [M], forms: [{ ...bread.forms[0], gender: "masculine", number: "singular", human: "thing" }] };
  const bare = { ...coffee, forms: [{ ...coffee.forms[0], number: "singular", human: "thing" }] };
  const good = agreeing("w-good", "طيب", "طيبة", "good");
  const c = ctx({ held: [bread2, bare, good], own: [], known: [], pool: [bread2, bare, good] });
  const code = codesOf(c.held).codeOf;
  const two = { do: "sentence", id: "n1", text: "{{food}} {{quality}}", say: "{{food}} {{quality}}", meaning: "{{food}} is {{quality}}", blanks: { food: [code("w-bread"), code("w-coffee")], quality: [code("w-good")] }, makes: ["خبز طيب", "قهوة طيبة"] };
  const said = (/** @type {any} */ cx) => (planFrom([two], cx).entries[0].makes || []).map((m) => m.ar);
  assert.deepEqual(said(c), ["خبز طيب"], "a noun with no gender makes none");
  const p = planFrom([{ do: "change", card: code("w-coffee"), gender: "feminine" }, { do: "change", card: code("w-bread"), gender: "feminine" }], c);
  assert.equal(p.entries.length, 1, "one already written is never changed");
  assert.deepEqual(restAccepted(p, {}), {}, "and it is accepted by itself");
  const [changed] = resultOf(p, new Set([p.entries[0].key]), c).changed;
  assert.equal(changed.forms[0].gender, "feminine");
  assert.equal(changed.forms[0].ar, "قهوة");
  const held2 = [bread2, changed, good];
  assert.deepEqual(said({ ...c, held: held2, pool: held2 }), ["خبز طيب", "قهوة طيبة"]);
});
