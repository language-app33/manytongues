// @ts-check
/*
 * What an exercise says about the form it wants (0.911): only what the
 * question leaves open, and nothing the learner can already see.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { gapNote, labelAmong, alikeIn, openBesideSaid, personNote, sceneGapNote, wroteLabel } from "../src/form-notes.ts";
import { heldPersons, listenersOf, peopleIn, saidLinesOf, saidOtherwise, speakersOf } from "../src/said-to.ts";
import { LANGUAGES, askLabel, otherFormNote } from "../src/languages.ts";
import { asItem } from "./form-notes-cards.mjs";

const ar = LANGUAGES["ar-PS"];
const { sorry, dog, tired, teacher, write, girl, car, fresh, name, all } = asItem();
const held = heldPersons(all, ar);
/** @param {any} card @param {number} i @param {string} text @param {string} en @param {any} [offered] */
const gap = (card, i, text, en, offered) =>
  gapNote({ unit: card.forms[i], card, around: { ar: text, en }, lang: ar, held, offered });
/** @param {string} text @param {string} en @param {string} [picked] */
const said = (text, en, picked) => saidLinesOf({ ar: text, en, lang: ar, ...held, picked });

test("a form is named only by what its English leaves open", () => {
  assert.equal(askLabel(dog.forms[0], dog, ar), "masculine singular");
  assert.equal(labelAmong(dog.forms[0], alikeIn(dog.forms[0], dog), dog, ar), "masculine", "Dog already says one");
  assert.equal(labelAmong(tired.forms[0], alikeIn(tired.forms[0], tired), tired, ar), "masculine singular", "Tired is one or several");
  assert.deepEqual(alikeIn(dog.forms[2], dog), [], "Dogs is nothing else");
});

test("a gap says which form it wants, where the sentence does not", () => {
  assert.equal(gap(sorry, 0, "آسف، ما عندي تفاح", "Sorry, I don't have any apples").label, "masculine");
  assert.equal(gap(sorry, 1, "آسفة، ما عندي تفاح", "Sorry, I don't have any apples").label, "feminine");
  assert.equal(gap(dog, 2, "عندي كلاب", "I have dogs").label, "", "the English says so");
});

test("and stays quiet where the sentence settles it", () => {
  assert.equal(gap(tired, 1, "البنت تعبانة", "The girl is tired").label, "", "by a word before it");
  assert.equal(gap(tired, 1, "هي تعبانة", "She is tired").label, "");
  assert.equal(gap(tired, 1, "إنتِ تعبانة", "You are tired").label, "feminine", "a vowel the learner may not be shown settles nothing");
  assert.equal(gap(tired, 1, "إنتي تعبانة", "You are tired").label, "", "a letter does");
  assert.equal(gap(tired, 1, "أنا تعبانة", "I am tired").label, "feminine", "I is anybody");
  assert.equal(gap(teacher, 0, "المعلم مع البنت", "The teacher is with the girl").label, "masculine", "a word after it is somebody else");
  assert.ok(gap(tired, 1, "البنت تعبانة", "The girl is tired").open.length, "what was written instead is still known");
});

test("choosing the word for a gap, only a form on offer is told apart", () => {
  assert.equal(gap(tired, 1, "أنا تعبانة", "I am tired", () => false).label, "");
  assert.equal(gap(tired, 1, "أنا تعبانة", "I am tired", () => true).label, "feminine");
});

test("a verb in a gap is whoever the sentence says", () => {
  const you = write.forms.findIndex((/** @type {any} */ f) => f.col === "you-m");
  const youF = write.forms.findIndex((/** @type {any} */ f) => f.col === "you-f");
  assert.equal(gap(write, you, "هي بتكتب", "She writes").label, "", "filed under you, and hers");
  assert.equal(gap(write, you, "بتكتب رسايل", "You write letters").label, "masculine");
  assert.equal(gap(write, youF, "بتكتبي رسايل", "You write letters").label, "feminine");
  assert.equal(gap(write, youF, "إنتي بتكتبي رسايل", "You write letters").label, "");
});

test("a word taken out of a conversation is named by the card that holds it", () => {
  const ask = (/** @type {string} */ word, /** @type {string} */ text, /** @type {string} */ en) =>
    sceneGapNote({ word, cards: all, around: { ar: text, en }, lang: ar, held });
  assert.equal(ask("تعبانة", "أنا تعبانة", "I'm tired").label, "feminine");
  assert.equal(ask("تعبانة", "البنت تعبانة", "The girl is tired").label, "");
  assert.equal(ask("مبارح", "شفتك مبارح", "I saw you yesterday").label, "", "on no card");
});

test("a sentence says who is speaking, and who it is said to", () => {
  assert.deepEqual(speakersOf(ar), ["i", "i-f"]);
  assert.deepEqual(speakersOf(LANGUAGES.vi), []);
  assert.deepEqual(said("أنا تعبانة اليوم", "I'm tired today"), ["Said by a woman"]);
  assert.deepEqual(said("أنا معلم", "I\u2019m a teacher"), ["Said by a man"]);
  assert.deepEqual(said("أنا مش تعبانة", "I am not tired"), ["Said by a woman"]);
  assert.deepEqual(said("آسف، ما عندي تفاح", "Sorry, I don't have any apples"), ["Said by a man"]);
  assert.deepEqual(said("إنتِ تعبانة", "You are tired"), ["Said to a woman"]);
  assert.deepEqual(said("إنتَ معلم؟", "Are you a teacher?"), ["Said to a man"]);
  assert.deepEqual(said("إنتِ من وين؟", "Where are you from?"), ["Said to a woman"], "by the vowel alone");
  assert.deepEqual(said("آسفة، إنتَ تعبان؟", "Sorry, are you tired?"), ["Said by a woman", "Said to a man"]);
});

test("and nothing where it cannot tell", () => {
  assert.deepEqual(said("عندي سيارة جديدة", "I have a new car"), [], "the car is new, not the speaker");
  assert.deepEqual(said("أنا بالسيارة الجديدة", "I'm in the new car"), []);
  assert.deepEqual(said("البنت تعبانة", "The girl is tired"), []);
  assert.deepEqual(said("إنت من وين؟", "Where are you from?"), [], "no vowel written");
  assert.deepEqual(said("بدي مي", "I want water"), []);
});

test("the teacher can say who is speaking", () => {
  assert.deepEqual(said("بدي مي", "I want water", "i-f"), ["Said by a woman"]);
  assert.equal(peopleIn({ ar: "", en: "I'm here", lang: ar, ...held, picked: "i" }).speaker, "i");
  assert.ok(!listenersOf(ar).includes("i"));
});

test("the same sentence from the wrong person is named", () => {
  const other = (/** @type {string} */ text, /** @type {string} */ en) =>
    saidOtherwise({ ar: text, en, lang: ar, ...held }).map((o) => `${o.wrote}: ${o.ar}`);
  assert.deepEqual(other("أنا تعبانة اليوم", "I'm tired today"), ["masculine: أنا تَعْبان اليوم"]);
  const you = other("إنتَ معلم؟", "Are you a teacher?");
  assert.ok(you.some((o) => /^feminine: .*مْعَلْمة؟$/.test(o)), you.join(" | "));
  assert.ok(other("بتكتب رسايل؟", "Do you write letters?").some((o) => o === "feminine: بْتِكْتْبي رسايل؟"));
  assert.deepEqual(other("البنت تعبانة", "The girl is tired"), []);
});

test("what was written is said in a few words", () => {
  assert.equal(wroteLabel(dog.forms[0], dog.forms[1], dog, ar), "masculine");
  assert.equal(wroteLabel(tired.forms[2], tired.forms[0], tired, ar), "plural");
  assert.equal(otherFormNote("you (masculine)"), "You wrote the masculine");
  assert.equal(otherFormNote("past · he"), "You wrote the past");
  assert.equal(otherFormNote("she"), "You wrote \u201cshe\u201d");
  assert.equal(otherFormNote(""), "The right word, in another form");
});

test("your name says who it is said to as a sentence does", () => {
  const form = name.forms[1];
  assert.equal(askLabel(form, name, ar), "you (masculine)");
  assert.equal(personNote("you (masculine)", form), "Said to a man");
  assert.equal(personNote("masculine", dog.forms[0]), "masculine");
});

test("a sentence that says who it is said to does not add its gender", () => {
  /* The owner's screenshot: "feminine" over "Said to a woman" (0.917). */
  const m = { gender: "masculine", number: "singular" }, f = { gender: "feminine", number: "singular" };
  const open = (/** @type {any[]} */ forms, /** @type {number} */ i, /** @type {string[]} */ lines, picked = "") => {
    const card = { id: "s", lang: "ar-PS", kind: "sentence", forms: forms.map(([text, en, g], n) => ({ id: `s${n}`, ar: text, en, ...g })) };
    const unit = card.forms[i];
    return openBesideSaid({
      unit, others: alikeIn(unit, card), said: lines, card, lang: ar,
      linesOf: (k) => said(k.ar, k.en, k.id === "s0" ? picked : ""),
    }).length;
  };
  const read = [["وين بتكتب؟", "Where do you write?", m], ["وين بتكتبي؟", "Where do you write?", f]];
  assert.equal(open(read, 1, ["Said to a woman"]), 0);
  assert.equal(open(read, 0, ["Said to a man"]), 0);
  assert.equal(open(read, 1, []), 1, "with no line, the gender is still said");
  /* The other form cannot be read, but the line is this one's gender. */
  const live = [["وين ساكن؟", "Where do you live?", m], ["وين ساكنة؟", "Where do you live?", f]];
  assert.equal(open(live, 0, ["Said to a man"]), 0);
  assert.equal(open(live, 1, ["Said to a man"]), 1, "the line is about somebody else");
  /* Both said to a woman, by a man or by a woman: still open. */
  const both = [["إنتِ معي؟ أنا هون", "Are you with me?", m], ["إنتِ معي؟ أنا هونا", "Are you with me?", f]];
  assert.equal(open(both, 1, ["Said to a woman"]), 1);
  /* And where the teacher picked who the first is said to. */
  assert.equal(open(live, 1, ["Said to a woman"], "you-m"), 0);
});

void [girl, car, fresh];
