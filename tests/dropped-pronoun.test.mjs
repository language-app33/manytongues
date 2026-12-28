// @ts-check
/*
 * A sentence with or without its subject pronoun (0.873): accepted where
 * the language lets the verb say who it is, and nowhere else.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { droppedOf, pronounAnswer, subjectOf } from "../src/dropped-pronoun.ts";
import { LANGUAGES, checkAnswer } from "../src/languages.ts";

/**
 * @param {string} id @param {string} ar @param {string} en
 * @param {{ words?: Record<string, string[]>, verbs?: { ar: string, row: string, col: string }[] }} [held]
 * @returns {any}
 */
const ask = (id, ar, en, { words = {}, verbs = [] } = {}) => {
  const item = { id: "s", ar, en };
  const settings = { ...LANGUAGES[id].marking, language: id };
  return {
    item, lang: LANGUAGES[id], words, verbs,
    check: (/** @type {string} */ given, /** @type {string} */ want) => checkAnswer(given, { ...item, ar: want }, "en2ar", settings),
  };
};
const said = (/** @type {string} */ typed, /** @type {any} */ a) => {
  const r = pronounAnswer(typed, a);
  return r ? r.reason : null;
};

test("the two sentences learners reported", () => {
  const coffee = ask("ar-PS", "احنا لازم نشرب قهوة", "We should drink coffee");
  assert.deepEqual(pronounAnswer("لازم نشرب قهوة", coffee), { ok: true, reason: "pronounLeft", shown: "احنا لازم نشرب قهوة" });
  assert.deepEqual(droppedOf(coffee), ["لازم نشرب قهوة"]);
  assert.equal(said("لازم آكل بيتزا", ask("ar-PS", "انا لازم آكل بيتزا", "I have to eat pizza.")), "pronounLeft");
  assert.equal(said("لازم نشرب قهوا", coffee), "near", "a slip in the rest is still a slip");
  assert.equal(said("لازم ناكل خبز", coffee), null, "and another sentence is wrong");
});

test("put in where the card leaves it out", () => {
  const card = ask("ar-PS", "لازم آكل بيتزا", "I have to eat pizza");
  assert.equal(said("انا لازم آكل بيتزا", card), "pronounAdded");
  assert.equal(said("احنا لازم آكل بيتزا", card), null, "the wrong person");
  const you = ask("ar-PS", "بتشربي قهوة", "You drink coffee");
  assert.equal(said("انت بتشربي قهوة", you), null, "the English does not say which you");
  const known = { verbs: [{ ar: "بْتِشْرَبي", row: "present", col: "you-f" }] };
  assert.equal(said("انتي بتشربي قهوة", ask("ar-PS", "بتشربي قهوة", "You drink coffee", known)), "pronounAdded");
  assert.equal(said("انتو بتشربي قهوة", ask("ar-PS", "بتشربي قهوة", "You drink coffee", known)), null);
});

test("not where nothing else says who it is", () => {
  assert.equal(said("معلم", ask("ar-PS", "هو معلم", "He is a teacher")), null);
  assert.equal(said("من فلسطين", ask("ar-PS", "أنا من فلسطين", "I'm from Palestine")), null);
  assert.equal(said("احمد منشرب قهوة", ask("ar-PS", "أنا واحمد منشرب قهوة", "Ahmad and I drink coffee")), null);
  const drinking = { verbs: [{ ar: "بَشْرَب", row: "present", col: "i" }] };
  assert.equal(said("بشرب قهوة", ask("ar-PS", "أنا بشرب قهوة", "I'm drinking coffee", drinking)), "pronounLeft", "a verb on a card says it");
});

test("the wrong pronoun is still wrong", () => {
  assert.equal(said("هم لازم نشرب قهوة", ask("ar-PS", "احنا لازم نشرب قهوة", "We should drink coffee")), null);
});

test("a spelling only the Pronouns screen has is read as one", () => {
  const card = (/** @type {any} */ held) => ask("ar-PS", "لحنا لازم نشرب", "We must drink", held);
  assert.equal(said("لازم نشرب", card({})), null);
  assert.equal(said("لازم نشرب", card({ words: { we: ["لِحْنا"] } })), "pronounLeft");
});

test("Hebrew: the past and the future of I, we and you, and nothing else", () => {
  const verbs = [
    { ar: "אָכַלְתִּי", row: "past", col: "i" },
    { ar: "אוֹכֵל", row: "present", col: "i" },
    { ar: "אָכַל", row: "past", col: "he" },
  ];
  assert.equal(said("אכלתי לחם", ask("he-IL", "אני אכלתי לחם", "I ate bread", { verbs })), "pronounLeft");
  assert.equal(said("אוכל לחם", ask("he-IL", "אני אוכל לחם", "I eat bread", { verbs })), null, "the present");
  assert.equal(said("אכל לחם", ask("he-IL", "הוא אכל לחם", "He ate bread", { verbs, words: { he: ["הוא"] } })), null, "he");
  assert.equal(said("אכלתי לחם", ask("he-IL", "אני אכלתי לחם", "I ate bread")), null, "no card says which tense it is");
});

test("Vietnamese never leaves it out", () => {
  assert.equal(LANGUAGES.vi.dropsSubject, undefined);
  assert.equal(said("uống cà phê", ask("vi", "tôi uống cà phê", "I drink coffee", { words: { i: ["tôi"] } })), null);
});

test("who the English says it is", () => {
  assert.deepEqual(subjectOf("We should drink"), { who: "we", verb: true });
  assert.deepEqual(subjectOf("I'll go"), { who: "i", verb: true });
  assert.deepEqual(subjectOf("They're here"), { who: "they", verb: false });
  assert.deepEqual(subjectOf("You (f) write"), { who: "you", verb: true });
  assert.equal(subjectOf("You and I drink"), null);
  assert.equal(subjectOf("Item"), null);
});

test("a question takes its pronoun too", () => {
  for (const cell of ["بِتْحِبّوا", "بِتحِبّو"]) {
    const verbs = [{ ar: cell, row: "present", col: "you-pl" }];
    const bread = ask("ar-PS", "بِتْحِبّوا الخُبِز؟", "Do you all like bread?", { verbs });
    assert.equal(said("إنتو بتحبوا الخبز؟", bread), "pronounAdded", cell);
    assert.equal(said("إنتو بتحبوا الخبز", bread), "pronounAdded", cell);
    assert.equal(said("احنا بتحبوا الخبز", bread), null, "the wrong person");
    assert.equal(said("إنت بتحبوا الخبز", bread), null, "one person is not several");
  }
  assert.equal(said("إنتو بتحبوا الخبز", ask("ar-PS", "بتحبوا الخبز؟", "Do you like bread?")), null, "no card says which you");
  assert.equal(said("لازم نروح؟", ask("ar-PS", "احنا لازم نروح؟", "Do we have to go?")), "pronounLeft");
});

test("a question is read for who it is about", () => {
  assert.deepEqual(subjectOf("Do you all like bread?"), { who: "you", verb: true, all: true });
  assert.deepEqual(subjectOf("Why don't they eat?"), { who: "they", verb: true });
  assert.deepEqual(subjectOf("How much bread did she buy?"), { who: "she", verb: true });
  assert.deepEqual(subjectOf("Are you tired?"), { who: "you", verb: false });
  assert.deepEqual(subjectOf("May I have a glass of water?"), { who: "i", verb: false }, "asked for with no person at all");
  assert.equal(subjectOf("Do you and Ahmad eat?"), null);
  assert.equal(subjectOf("Does Ahmad eat?"), null);
  assert.equal(said("أنا ممكن كاسة مي", ask("ar-PS", "ممكن كاسة مي", "May I have a glass of water?")), null);
});
