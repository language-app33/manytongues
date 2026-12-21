// @ts-check
/*
 * One "I" (0.851).
 *
 * أنا is said by a man and by a woman alike, so the Pronouns list has one
 * *I* — and Hebrew one *we* — and the "I (f)" card from before folds into
 * it. A sentence whose answer differs for a man and a woman (أنا تعبان /
 * أنا تعبانة) is asked both ways, and says which under it; one whose
 * answer does not ("I ate") is asked once and says nothing. And the
 * "(f)" that stood inside a sentence's English is a quiet line under it
 * instead: "You are tired", "Said to a woman".
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { LANGUAGES, verbOf } from "../src/languages.ts";
import { pronounPersonsOf, twinOf, pronounLabel, personsOf } from "../src/verbs.ts";
import { cardSentences, speakerVariants } from "../src/review.ts";
import { fillForm, saidOf } from "../src/variables.ts";
import { foldTwinPronouns } from "../src/pronoun-twins.ts";
import { must } from "./helpers.mjs";

const ar = must(LANGUAGES["ar-PS"], "Palestinian Arabic");
const he = must(LANGUAGES["he-IL"], "Hebrew");

test("the Pronouns list has one I in Arabic, and one I and one we in Hebrew", () => {
  const arIds = pronounPersonsOf(verbOf(ar)).map((p) => p.id);
  assert.equal(arIds.length, 8);
  assert.ok(!arIds.includes("i-f"));
  const heIds = pronounPersonsOf(verbOf(he)).map((p) => p.id);
  assert.equal(heIds.length, 10);
  assert.ok(!heIds.includes("i-f") && !heIds.includes("we-f"));
  assert.ok(heIds.includes("they-f") && heIds.includes("you-pl-f"), "different words keep their rows");
  /* The verb table keeps every column. */
  assert.ok(personsOf(verbOf(ar)).some((p) => p.id === "i-f"));
  assert.equal(twinOf(verbOf(ar), "i"), "i-f");
  assert.equal(twinOf(verbOf(ar), "he"), "");
  assert.equal(twinOf(verbOf(he), "we"), "we-f");
  const i = must(pronounPersonsOf(verbOf(ar)).find((p) => p.id === "i"), "I");
  assert.equal(pronounLabel(i), "I");
});

/** @returns {any} */
const pronoun = (/** @type {string} */ person, /** @type {string} */ word, /** @type {string} */ en, /** @type {Record<string, string>} */ picks = {}, created = 1) => ({
  id: `p-${person}`, lang: "ar-PS", category: "pronoun", person, created,
  forms: [{ id: `p-${person}`, ar: word, en, lat: en, ...picks }],
});
const tired = {
  id: "tired", lang: "ar-PS", category: "adjective", created: 5,
  forms: [
    { id: "tired", ar: "تعبان", en: "tired", lat: "taʿbān" },
    { id: "tired-f", ar: "تعبانة", en: "tired", lat: "taʿbāne", row: "agreement", col: "feminine" },
    { id: "tired-pl", ar: "تعبانين", en: "tired", lat: "taʿbānīn", row: "agreement", col: "plural" },
  ],
};
const eat = {
  id: "eat", lang: "ar-PS", category: "verb", created: 6,
  forms: [
    { id: "eat", ar: "أكل", en: "to eat", lat: "akal" },
    { id: "eat-past-i", row: "past", col: "i", ar: "أكلت", en: "ate", lat: "akalt" },
    { id: "eat-past-she", row: "past", col: "she", ar: "أكلت", en: "ate", lat: "akalat" },
  ],
};
const go = {
  id: "go", lang: "ar-PS", category: "verb", created: 7,
  forms: [
    { id: "go", ar: "راح", en: "to go", lat: "rāḥ" },
    { id: "go-p-i", row: "present", col: "i", ar: "رايح", en: "going", lat: "rāyiḥ" },
    { id: "go-p-if", row: "present", col: "i-f", ar: "رايحة", en: "going", lat: "rāyḥa" },
  ],
};
const adjFrame = {
  id: "fa", lang: "ar-PS", sentence: true, created: 9,
  forms: [{ id: "fa", ar: "{{pronoun-is}} {{adjective}}", en: "{{pronoun-is}} {{adjective}}", lat: "{{pronoun-is}} {{adjective}}" }],
};
const verbFrame = (/** @type {string} */ id, /** @type {string} */ row) => ({
  id, lang: "ar-PS", sentence: true, created: 9,
  forms: [{ id, ar: "{{pronoun}} {{verb}}", en: "{{pronoun}} {{verb}}", lat: "{{pronoun}} {{verb}}", slotRows: { verb: [row] } }],
});
const I = pronoun("i", "أنا", "I");
const youF = pronoun("you-f", "إنتِ", "you (f)", { number: "singular", gender: "feminine" }, 2);

test("I am tired is asked as a man and as a woman, and says which", () => {
  const [part] = cardSentences(adjFrame, [I, tired, adjFrame], ar);
  const said = part.list.map((s) => `${s.ar} | ${s.en} | ${(s.said || []).join(" · ")}`);
  assert.ok(said.includes("أنا تعبان | I am tired | Said by a man"), said.join("\n"));
  assert.ok(said.includes("أنا تعبانة | I am tired | Said by a woman"), said.join("\n"));
});

test("speakerVariants: one plain sentence where the answer does not change", () => {
  const turned = { pronoun: { id: "p-i", ar: "أنا", en: "I", lat: "", grammar: { person: "i" } } };
  const twinFor = (/** @type {any} */ v) => twinOf(verbOf(ar), v.grammar && v.grammar.person);
  /* "I ate": the finished sentence is the same for both. */
  const same = speakerVariants(turned, (t) => ({ ...t, verb: { ar: "أكلت", en: "ate", lat: "" } }), (t) => `${t.pronoun.ar} ${t.verb.ar}`, twinFor);
  assert.equal(same.length, 1);
  assert.equal(same[0].speaker, false);
  /* رايح / رايحة: two, the man first, each marked. */
  const two = speakerVariants(
    turned,
    (t) => ({ ...t, verb: { ar: t.pronoun.grammar?.person === "i-f" ? "رايحة" : "رايح", en: "going", lat: "" } }),
    (t) => `${t.pronoun.ar} ${t.verb.ar}`,
    twinFor,
  );
  assert.equal(two.length, 2);
  assert.equal(two[0].took.verb.ar, "رايح");
  assert.equal(two[1].took.verb.ar, "رايحة");
  assert.ok(two.every((v) => v.speaker && v.took.pronoun.speaker));
  assert.equal(saidOf(two[0].took.pronoun), "Said by a man");
  assert.equal(saidOf(two[1].took.pronoun), "Said by a woman");
  /* No twin column: one, as it always was. */
  const he = { pronoun: { id: "p-he", ar: "هو", en: "he", lat: "", grammar: { person: "he" } } };
  assert.equal(speakerVariants(he, (t) => t, () => "x", twinFor).length, 1);
});

test("a verb with one I is one sentence; a verb with two is two", () => {
  const [ate] = cardSentences(verbFrame("fe", "past"), [I, eat, verbFrame("fe", "past")], ar);
  assert.equal(ate.list.filter((s) => s.ar === "أنا أكلت").length, 1, ate.list.map((s) => s.ar).join(" | "));
  assert.ok(ate.list.every((s) => s.said === undefined), "nothing said where nothing differs");
  const [going] = cardSentences(verbFrame("fg", "present"), [I, go, verbFrame("fg", "present")], ar);
  const cells = going.list.filter((s) => s.ar !== "أنا راح");
  assert.deepEqual(cells.map((s) => s.ar), ["أنا رايح", "أنا رايحة"]);
  assert.deepEqual(cells.map((s) => (s.said || []).join()), ["Said by a man", "Said by a woman"]);
});

test("the (f) inside a sentence's English is a line under it", () => {
  const [part] = cardSentences(adjFrame, [youF, tired, adjFrame], ar);
  const one = must(part.list[0], "a sentence");
  assert.equal(one.ar, "إنتِ تعبانة");
  assert.equal(one.en, "You are tired");
  assert.deepEqual(one.said, ["Said to a woman"]);
  /* As written — what a review is keyed on — the note stays, so approvals
     given before are kept. */
  const raw = /** @type {any} */ (fillForm(adjFrame.forms[0], { "pronoun-is": { id: "p-you-f", ar: "إنتِ", en: "you (f)", lat: "", grammar: { person: "you-f" }, readings: { "pronoun-is": "you are (f)" } }, adjective: { id: "tired-f", ar: "تعبانة", en: "tired", lat: "" } }, false));
  assert.equal(raw.en, "you are (f) tired");
  const shown = /** @type {any} */ (fillForm(adjFrame.forms[0], { "pronoun-is": { id: "p-you-f", ar: "إنتِ", en: "you (f)", lat: "", grammar: { person: "you-f" }, readings: { "pronoun-is": "you are (f)" } }, adjective: { id: "tired-f", ar: "تعبانة", en: "tired", lat: "" } }));
  assert.equal(shown.en, "You are tired");
  assert.deepEqual(shown.said, ["Said to a woman"]);
});

test("a woman's verb form says so with no pronoun beside it", () => {
  const frame = { id: "x", ar: "{{verb}} عالبيت", en: "{{verb}} home", lat: "" };
  const out = /** @type {any} */ (fillForm(frame, { verb: { id: "go-p-if", ar: "رايحة", en: "I'm going", lat: "", col: "i-f" } }));
  assert.deepEqual(out.said, ["Said by a woman"]);
});

test("foldTwinPronouns: the I (f) card's recordings go to I, and it is dropped", () => {
  const base = { ...pronoun("i", "أنا", "I"), owner: "t", org: "o" };
  base.forms[0] = { ...base.forms[0], clips: ["a"] };
  const twin = { ...pronoun("i-f", "أنا", "I (f)"), owner: "t", org: "o" };
  twin.forms[0] = { ...twin.forms[0], clips: ["a", "b"], slowClips: ["s"] };
  const other = { ...pronoun("he", "هو", "he"), owner: "t", org: "o" };
  const r = foldTwinPronouns([base, twin, other]);
  assert.deepEqual(r.cards.map((c) => c.id), ["p-i", "p-he"]);
  assert.deepEqual(r.cards[0].forms[0].clips, ["a", "b"]);
  assert.deepEqual(r.cards[0].forms[0].slowClips, ["s"]);
  assert.ok(r.dropped.has("p-i-f"));
  assert.deepEqual(base.forms[0].clips, ["a"], "never changes what it was given");
  /* A twin with no I beside it is sent as I. */
  const alone = foldTwinPronouns([twin, other]);
  assert.deepEqual(alone.cards.map((c) => [c.id, c.person, c.forms[0].en]), [["p-i-f", "i", "I"], ["p-he", "he", "he"]]);
  assert.equal(alone.renamed.get("p-i-f"), "i");
  /* Another teacher's I is not this one's. */
  const theirs = foldTwinPronouns([{ ...base, owner: "u" }, twin]);
  assert.equal(theirs.cards.length, 2);
  assert.equal(theirs.renamed.get("p-i-f"), "i");
});
