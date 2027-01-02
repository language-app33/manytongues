/*
 * A text is learnt a sentence at a time.
 *
 * Since 0.434 each sentence of a text is asked its own questions — what it
 * means, which word is missing — and keeps its own progress, so a sentence
 * missed is the one that comes back. Each is shown with its meaning before
 * its first question, the whole text is read through once every sentence
 * is cleared, and progress a text had made before is handed down to its
 * sentences so that nobody goes backwards.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { buildOnce } from "./helpers.mjs";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);

const built = await buildOnce(["ArabicTrainer.tsx"]);
const ArabicTrainer = await import(path.join(built, "ArabicTrainer.js"));
const { buildSession, installIndexes, quietUnits, carryToSentences, laddered, resolveQuestion, withoutQuestionAt } = ArabicTrainer;
const { TYPES, LANGUAGES } = await import(path.join(here, "..", "src", "languages.ts"));
const { sentenceWords, wordCount, longSentenceOf, LONG_SENTENCE } = await import(path.join(here, "..", "src", "sentence-words.ts"));

const settings = { language: "ar-PS" };
const anyModule = () => true;

/** A state answered right twice running: cleared, at whatever it asks. */
const solidState = () => ({
  phase: "review", step: 0, ease: 2.5, interval: 1, due: Date.now() + 86400000,
  reps: 2, lapses: 0, right: 2, wrong: 0, skips: 0, near: 0, hints: 0, hist: [1, 1], updated: 1,
});

/**
 * A text of three sentences, each with its meaning.
 * @param {Record<string, any>} [over] @param {(i: number) => Record<string, any>} [linesS]
 * @returns {any}
 */
const text = (over = {}, linesS = () => ({})) => ({
  id: "T", lang: "ar-PS", kind: "dialog", sceneKind: "text", tags: [], created: 1,
  forms: [{ id: "T", ar: "", en: "At home", lat: "", lang: "ar-PS", s: {} }],
  lines: [
    ["أنا ساكن بالبيت", "I live in the house"],
    ["البيت كبير كثير", "The house is very big"],
    ["أختي ساكنة معي", "My sister lives with me"],
  ].map(([ar, en], i) => ({ id: `t${i}`, who: 0, ar, en, lat: "", recs: [], uses: [], s: linesS(i) })),
  ...over,
});

test("a new text is asked about its sentences, each met before its first question", () => {
  const items = [text()];
  installIndexes(items, settings);
  const got = buildSession({ items, settings, inModule: anyModule });
  const asked = got.exercises.filter((/** @type {any} */ e) => e.id === "T");
  assert.ok(asked.length > 0, "the text is dealt");
  assert.ok(asked.slice(1).every((/** @type {any} */ e) => e.subId && e.subId !== "T"), "every question after the whole-text read-through is about a sentence");
  assert.ok(!asked.some((/** @type {any} */ e) => e.type === "dlgwhole"), "the whole text waits for its sentences");
  /* Each sentence is introduced once, just before its first question. */
  const seen = new Set();
  asked.forEach((/** @type {any} */ e, /** @type {number} */ i) => {
    if (e.type === "dlgread") return;
    if (seen.has(e.subId)) return;
    seen.add(e.subId);
    const before = asked[i - 1];
    assert.ok(before && before.type === "dlgread" && before.subId === e.subId, `${e.subId} is met before it is asked`);
  });
  /* Since 0.840 the whole text is read once, with its meaning, before its
     first sentence (the owner's 9b, stage one). */
  const whole = asked.filter((/** @type {any} */ e) => e.type === "dlgread" && !e.subId);
  assert.equal(whole.length, 1, "one whole-text introduction");
  assert.equal(asked[0], whole[0], "and it comes first");
});

test("a text nobody has met is read whole first, then its sentence; one with progress is not (0.840)", () => {
  const items = [text()];
  installIndexes(items, settings);
  const got = buildSession({ items, settings, inModule: anyModule });
  const asked = got.exercises.filter((/** @type {any} */ e) => e.id === "T");
  assert.ok(asked.length >= 3, `${asked.length} questions`);
  assert.equal(asked[0].type, "dlgread");
  assert.equal(asked[0].subId, null, "the whole text first");
  assert.equal(asked[1].type, "dlgread");
  assert.ok(asked[1].subId, "then the sentence's own read-through");

  const met = [text({}, (i) => (i === 1 ? { sen2en: solidState() } : {}))];
  installIndexes(met, settings);
  const again = buildSession({ items: met, settings, inModule: anyModule });
  const asked2 = again.exercises.filter((/** @type {any} */ e) => e.id === "T");
  assert.ok(asked2.length > 0, "still dealt");
  assert.equal(asked2.filter((/** @type {any} */ e) => e.type === "dlgread" && !e.subId).length, 0, "no whole-text read-through once a sentence has been asked");
});

test("the whole text is read through once every sentence is cleared", () => {
  const fresh = [text()];
  installIndexes(fresh, settings);
  assert.ok(quietUnits(fresh, settings).has("T"), "held while the sentences are new");

  /* Every sentence cleared at everything it is asked. */
  const cleared = (/** @type {number} */ _i) => Object.fromEntries(["sen2en", "en2sen", "gap2pick", "gap2ar"].map((t) => [t, solidState()]));
  const done = [text({}, cleared)];
  installIndexes(done, settings);
  assert.ok(!quietUnits(done, settings).has("T"), "open once they are all cleared");
  assert.deepEqual(laddered(done[0].forms[0], settings), ["dlgwhole"]);

  /* One sentence still short of it holds the whole text back. */
  const one = [text({}, (i) => (i === 2 ? {} : cleared(i)))];
  installIndexes(one, settings);
  assert.ok(quietUnits(one, settings).has("T"), "held for the last sentence");
});

test("a text's progress is handed down to its sentences, once", () => {
  const before = text({
    forms: [{ id: "T", ar: "", en: "At home", lat: "", lang: "ar-PS", s: { gap2pick: solidState(), sen2en: solidState() } }],
  });
  const lifted = carryToSentences(before);
  for (const line of lifted.lines) {
    assert.deepEqual(line.s.gap2pick.hist, [1, 1], `${line.id} keeps the text's standing`);
    assert.deepEqual(line.s.sen2en.hist, [1, 1]);
    assert.equal(line.s.gap2ar, undefined, "and nothing the text had not reached");
  }
  assert.equal(lifted.forms[0].s.gap2pick.carried, true, "the text's own record says it was handed down");

  /* A sentence of its own record keeps it. */
  const own = { ...solidState(), hist: [0, 0], right: 0, wrong: 2 };
  const mixed = carryToSentences(text({ forms: before.forms }, (i) => (i === 0 ? { gap2pick: own } : {})));
  assert.deepEqual(mixed.lines[0].s.gap2pick.hist, [0, 0], "a sentence already asked is left as it is");

  /* A sentence written in later starts from the beginning. */
  const later = { ...lifted, lines: lifted.lines.concat([{ id: "t3", who: 0, ar: "ما في حدا", en: "Nobody is there", lat: "", recs: [], uses: [], s: {} }]) };
  const again = carryToSentences(later);
  assert.equal(again.lines[3].s.gap2pick, undefined, "nothing inherited by a new sentence");
  assert.equal(carryToSentences(talkOf(before)), talkOf(before), "a conversation is left alone");
});

/* ---- a sentence waits on its words (0.435) ---- */

/** A word card, its every question cleared when `known`. @param {string} id @param {string} ar @param {string} en @param {boolean} known */
const word = (id, ar, en, known) => ({
  id, lang: "ar-PS", kind: "word", tags: [], created: 2,
  forms: [{ id, ar, en, lat: en, lang: "ar-PS", s: known ? Object.fromEntries(TYPES.map((/** @type {string} */ t) => [t, solidState()])) : {} }],
});

test("which of a sentence's words have a card, and which have none", () => {
  const ar = LANGUAGES["ar-PS"];
  const cards = [word("w1", "ساكن", "living", false), word("w2", "بيت", "house", false)];
  const got = sentenceWords("أنا ساكن بالبيت، والبيت كبير.", cards, ar);
  assert.deepEqual(got.hits.map((/** @type {any} */ h) => h.card.id), ["w1", "w2"], "a prefix peeled is still the word");
  assert.deepEqual(got.bare, ["أنا", "كبير"], "and every other word, said once each time it is said, without its punctuation");
  assert.deepEqual(sentenceWords("{{name}} ساكن هون", cards, ar).bare, ["هون"], "a blank is not a word without a card");
});

test("a sentence is not met until most of its words are known", () => {
  /* Two sentences: one whose three carded words are all unknown, and one
     with no card behind any of its words. */
  const lines = [["أنا ساكن بالبيت", "I live in the house"], ["مش عارف شو بدي", "I don't know what I want"]];
  /** @param {boolean[]} known @param {Record<string, any>} [over] */
  const module = (known, over = {}) => [
    text({
      lines: lines.map(([ar, en], i) => ({ id: `t${i}`, who: 0, ar, en, lat: "", recs: [], uses: [], s: {} })),
      ...over,
    }),
    word("w1", "أنا", "I", known[0]),
    word("w2", "ساكن", "living", known[1]),
    word("w3", "بيت", "house", known[2]),
  ];
  const quiet = (/** @type {any[]} */ items) => {
    installIndexes(items, settings);
    return quietUnits(items, settings);
  };
  assert.ok(quiet(module([false, false, false])).has("t0"), "none of its words known: it waits");
  assert.ok(!quiet(module([false, false, false])).has("t1"), "a sentence of words nobody teaches does not wait for ever");
  assert.ok(quiet(module([true, true, false])).has("t0"), "two of three is not enough: three or fewer wants every one");
  assert.ok(!quiet(module([true, true, true])).has("t0"), "every word known: it is met");

  /* A sentence asked in its own right waits too (0.443), keeping its
     record for when its words are known. */
  const asked = module([false, false, false]);
  asked[0].lines[0].s = { sen2en: { ...solidState(), hist: [0], right: 0, wrong: 1, phase: "learning" } };
  assert.ok(quiet(asked).has("t0"), "a sentence already asked waits on words it holds that are not known");
  asked.splice(1, 3, word("w1", "أنا", "I", true), word("w2", "ساكن", "living", true), word("w3", "بيت", "house", true));
  assert.ok(!quiet(asked).has("t0"), "and comes back once they are");
  assert.equal(asked[0].lines[0].s.sen2en.wrong, 1, "with the record it had");

  /* A text begun before sentences were asked on their own is held like
     any other (0.437): its read-through, and the progress it handed down,
     are the text's and not the sentence's. */
  const begun = module([false, false, false], {
    forms: [{ id: "T", ar: "", en: "At home", lat: "", lang: "ar-PS", s: { dlgwhole: solidState(), sen2en: solidState() } }],
  });
  const handed = carryToSentences(begun[0]);
  assert.equal(handed.lines[0].s.sen2en.phase, "review", "the sentence carries the text's progress");
  const carried = [handed, ...begun.slice(1)];
  const held = quiet(carried);
  assert.ok(held.has("t0"), "a sentence whose words are unknown waits, whatever the text had made");
  assert.ok(held.has("T"), "and the whole text waits with it");
  assert.ok(!held.has("t1"), "a sentence of words with no card still does not");

  /* Answered since, the sentence still waits on its words (0.443). */
  const since = { ...handed, lines: handed.lines.map((/** @type {any} */ l, /** @type {number} */ i) =>
    (i === 0 ? { ...l, s: { ...l.s, sen2en: { ...l.s.sen2en, reps: 3, updated: 2 } } } : l)) };
  assert.ok(quiet([since, ...begun.slice(1)]).has("t0"), "practised on its own, it still waits");
});

test("every word must be known, not eight in ten (0.820)", () => {
  const ar = ["كتاب", "قلم", "باب", "شباك", "طاولة"];
  const items = [
    text({ lines: [{ id: "t0", who: 0, ar: ar.join(" "), en: "things", lat: "", recs: [], uses: [], s: {} }] }),
    ...ar.map((w, i) => word(`w${i}`, w, `thing ${i}`, i > 0)),
  ];
  installIndexes(items, settings);
  assert.ok(quietUnits(items, settings).has("t0"), "four of five known: it still waits");
  const all = items.map((/** @type {any} */ c, /** @type {number} */ i) => (i === 1 ? word("w0", "كتاب", "thing 0", true) : c));
  installIndexes(all, settings);
  assert.ok(!quietUnits(all, settings).has("t0"), "all five: met");
});

/* ---- sentence cards and conversations wait on their words too (0.820) ---- */

/** A sentence card. @param {string} id @param {string} ar @param {string} en */
const sentence = (id, ar, en) => ({
  id, lang: "ar-PS", kind: "sentence", tags: [], created: 3, uses: [],
  forms: [{ id, ar, en, lat: en, lang: "ar-PS", s: {} }],
});

test("a sentence card waits until every word in it is known", () => {
  const quiet = (/** @type {any[]} */ items) => {
    installIndexes(items, settings);
    return quietUnits(items, settings);
  };
  const s = sentence("s1", "أنا ساكن بالبيت", "I live in the house");
  assert.ok(quiet([s, word("w2", "ساكن", "living", false), word("w3", "بيت", "house", true)]).has("s1"), "one word not known: it waits");
  assert.ok(!quiet([s, word("w2", "ساكن", "living", true), word("w3", "بيت", "house", true)]).has("s1"), "every word known: it is met");
  assert.ok(!quiet([sentence("s2", "مش عارف شو بدي", "I don't know what I want")]).has("s2"), "a sentence of words with no card does not wait for ever");
  /* A word never asked on its own cannot be learnt first, so it holds nothing. */
  const never = { ...word("w2", "ساكن", "living", false), drill: false };
  assert.ok(!quiet([s, never, word("w3", "بيت", "house", true)]).has("s1"), "a word never practised alone does not hold it back");
  /* Dealt: only once its words are known. */
  const items = [s, word("w2", "ساكن", "living", false), word("w3", "بيت", "house", false)];
  installIndexes(items, settings);
  const got = buildSession({ items, settings, inModule: anyModule });
  assert.ok(!got.exercises.some((/** @type {any} */ e) => e.id === "s1"), "a new learner meets the words, not the sentence");
});

test("a sentence waits on its own module's words, not on a word another module teaches (0.823)", () => {
  const quiet = (/** @type {any[]} */ items) => {
    installIndexes(items, settings);
    return quietUnits(items, settings);
  };
  /** @param {any} card @param {string} module */
  const inModule = (card, module) => ({ ...card, tags: [module], source: { courseId: "c", deckId: module, cardId: card.id, rev: 1 } });
  const s = inModule(sentence("s1", "أنا ساكن بالبيت", "I live in the house"), "Lesson 2");
  const house = inModule(word("w3", "بيت", "house", true), "Lesson 2");
  assert.ok(quiet([s, inModule(word("w2", "ساكن", "living", false), "Lesson 2"), house]).has("s1"),
    "a word of the same module not known: it waits");
  assert.ok(!quiet([s, inModule(word("w2", "ساكن", "living", false), "Lesson 5"), house]).has("s1"),
    "a word only another module teaches: it is met, the word underlined");
  const both = { ...inModule(word("w2", "ساكن", "living", false), "Lesson 5"), tags: ["Lesson 5", "Lesson 2"] };
  assert.ok(quiet([s, both, house]).has("s1"), "a word in both modules is the sentence's own: it waits");
  assert.ok(quiet([sentence("s1", "أنا ساكن بالبيت", "I live in the house"), word("w2", "ساكن", "living", false), word("w3", "بيت", "house", true)]).has("s1"),
    "the learner's own cards, in no module: every word holds it, as before");
});

test("the words a sentence holds that the learner has a card for and has not learnt are found to be underlined (0.823)", () => {
  const { newWordFinder } = ArabicTrainer;
  const lang = LANGUAGES["ar-PS"];
  const living = word("w2", "ساكن", "living", false);
  const house = word("w3", "بيت", "house", true);
  const sara = { ...word("n1", "سارة", "Sara", false), category: "name" };
  const never = { ...word("w4", "كبير", "big", false), drill: false };
  const items = [living, house, sara, never];
  installIndexes(items, settings);
  const find = newWordFinder(items, settings, lang, new Set());
  assert.equal(find("ساكن")?.card.id, "w2", "a word not learnt yet");
  assert.equal(find("بالبيت"), null, "a learnt word, with a piece joined to it");
  assert.equal(find("هون"), null, "a word no card teaches is not underlined");
  assert.equal(find("سارة"), null, "nor a name");
  assert.equal(find("كبير،")?.card.id, "w4", "a card never practised is never learnt; punctuation is not part of the word");
  assert.equal(newWordFinder(items, settings, lang, new Set(["w2"]))("ساكن"), null, "the word a question is about is never new in it");
});

test("a form of a word the learner knows is found as that, and not as another module's word (0.966)", () => {
  const { newWordFinder } = ArabicTrainer;
  const lang = LANGUAGES["ar-PS"];
  const plural = (/** @type {any} */ c) => ({ ...c, forms: c.forms.concat([{ ...c.forms[0], id: `${c.id}-1`, ar: "كلاب", en: "dogs", number: "plural", s: {} }]) });
  const found = (/** @type {boolean} */ known) => {
    const items = [plural(word("d", "كلب", "dog", known))];
    installIndexes(items, settings);
    return newWordFinder(items, settings, lang, new Set())("كلاب");
  };
  const mine = found(true);
  assert.equal(mine?.unit.id, "d-1", "the form in the sentence");
  assert.equal(mine?.of?.id, "d", "and the one the learner knows");
  assert.equal(found(false)?.of, null, "with neither learnt, a word from another module as before");
});

test("a conversation waits, line by line and as a whole, on its words", () => {
  const scene = {
    id: "C", lang: "ar-PS", kind: "dialog", tags: [], created: 1,
    forms: [{ id: "C", ar: "", en: "At home", lat: "", lang: "ar-PS", s: {} }],
    lines: [["أنا ساكن هون", "I live here"], ["مش عارف شو بدي", "I don't know what I want"]]
      .map(([ar, en], i) => ({ id: `c${i}`, who: i % 2, ar, en, lat: "", recs: [], uses: [], s: {} })),
  };
  const quiet = (/** @type {boolean} */ known) => {
    const items = [scene, word("w2", "ساكن", "living", known)];
    installIndexes(items, settings);
    return quietUnits(items, settings);
  };
  const before = quiet(false);
  assert.ok(before.has("c0"), "a line with an unknown word waits");
  assert.ok(!before.has("c1"), "a line with no carded word does not");
  assert.ok(before.has("C"), "and the conversation as a whole waits with it");
  const after = quiet(true);
  assert.ok(!after.has("c0") && !after.has("C"), "met once the word is known");
});

test("an example shown while learning a word waits on its other words", () => {
  const ex = { ...sentence("s1", "أنا ساكن بالبيت", "I live in the house"), uses: ["w3"] };
  /** @param {boolean} known */
  const shown = (known) => {
    const items = [ex, word("w2", "ساكن", "living", known), word("w3", "بيت", "house", false)];
    installIndexes(items, settings);
    return buildSession({ items, settings, inModule: anyModule }) && items;
  };
  const { knownContexts, contextIndexOf } = ArabicTrainer;
  const at = (/** @type {boolean} */ known) => {
    const items = shown(known);
    return knownContexts(contextIndexOf(items, settings), items, settings).get("w3") || [];
  };
  assert.equal(at(false).length, 0, "another word not known yet: not shown as an example");
  assert.equal(at(true).length, 1, "every other word known: shown, though the word itself is still being learnt");
});

/* ---- a sentence that reads as two answers (0.438) ---- */

test("every question about a sentence is asked of the whole sentence", () => {
  /* Reported: a sentence with a slash in it was split into two accepted
     answers, the second was asked as a question of its own that nothing
     recognised as being about a sentence, and it went up with no answers
     to choose — "I don't know" the only way past it. */
  const items = [text({ lines: [{
    id: "t0", who: 0, ar: "لو بينفع/ ممكن تخلي بس 3 تطبيقات", en: "If it were possible / you could only keep 3 apps",
    lat: "", recs: [], uses: [], s: {},
  }] })];
  installIndexes(items, settings);
  const got = buildSession({ items, settings, inModule: anyModule });
  const about = got.exercises.filter((/** @type {any} */ e) => /^(sen2en|en2sen)/.test(e.type));
  assert.ok(about.length > 0, "the sentence is asked about");
  for (const e of about) {
    assert.ok(!e.type.includes("@"), `${e.type} is one question, not one per answer`);
    const r = resolveQuestion(items, e, false, []);
    assert.equal(r.unit.sentenceAt, 0, "it knows which sentence it is about");
    assert.equal(r.unit.en, "If it were possible / you could only keep 3 apps", "and asks it whole");
  }
  /* Progress kept under a per-answer key before this is still read as a
     sentence question. */
  const r = resolveQuestion(items, { ...about[0], type: `${about[0].type.split("@")[0]}@1` }, false, []);
  assert.equal(r.unit.sentenceAt, 0);
});

test("a question with nothing to choose between gives way to a backup", () => {
  const items = [text()];
  installIndexes(items, settings);
  const got = buildSession({ items, settings, inModule: anyModule });
  const queue = got.exercises;
  const at = queue.findIndex((/** @type {any} */ e) => e.type === "sen2en");
  assert.ok(at >= 0);
  /* One the session itself dealt, about another sentence, so it can be asked. */
  const dealt = queue.find((/** @type {any} */ e) => e.type === "sen2en" && e.subId !== queue[at].subId);
  assert.ok(dealt, "another sentence is asked about too");
  const backup = { ...dealt };
  const next = withoutQuestionAt(queue, at, items, settings, [backup]);
  assert.equal(next.length, queue.length, "the session keeps its length");
  assert.equal(next[at], backup, "a backup stands in");
  assert.deepEqual(next.slice(0, at), queue.slice(0, at), "nothing already answered moves");
  const none = withoutQuestionAt(queue, at, items, settings, []);
  assert.equal(none.length, queue.length - 1, "with no backup, the session is one shorter");
  assert.equal(none[at], queue[at + 1]);
});

/* ---- what the editor says about a sentence (0.436) ---- */

test("a sentence is long by its own language's count", () => {
  const ar = LANGUAGES["ar-PS"];
  const vi = LANGUAGES["vi"];
  assert.equal(longSentenceOf(ar), LONG_SENTENCE);
  assert.ok(longSentenceOf(vi) > LONG_SENTENCE, "a language that writes each syllable apart counts more words");
  assert.equal(wordCount("أنا ساكن بالبيت — مع {{name}}.", ar), 5, "a dash is not a word, and a blank is one");
  assert.equal(wordCount("", ar), 0);
});

/** The same card as a conversation. @param {any} card */
function talkOf(card) {
  return TALKS.get(card) || TALKS.set(card, { ...card, sceneKind: undefined }).get(card);
}
const TALKS = new Map();

test("a song's words are started in the order they are sung: a later line's new words wait for the line before (0.846)", () => {
  const quiet = (/** @type {any[]} */ items) => {
    installIndexes(items, settings);
    return quietUnits(items, settings);
  };
  const song = { clips: ["a".repeat(64)], name: "song", secs: 60 };
  /* Line 1 has ساكن; line 2 has كبير; line 3 has معي. */
  const sung = text({ song });
  /** @param {boolean} first @param {boolean} [second] */
  const words = (first, second = false) => [
    word("w1", "ساكن", "living", first),
    word("w2", "كبير", "big", second),
    word("w3", "معي", "with me", false),
  ];
  const fresh = quiet([sung, ...words(false)]);
  assert.ok(!fresh.has("w1"), "the first line's word is open");
  assert.ok(fresh.has("w2"), "the second line's word waits");
  assert.ok(fresh.has("w3"), "and the third's");
  const begun = quiet([sung, ...words(true)]);
  assert.ok(!begun.has("w2"), "once the first line's words are started, the second line's open");
  assert.ok(begun.has("w3"), "the third still waits on the second");
  assert.ok(!quiet([sung, ...words(true, true)]).has("w3"), "and opens in its turn");
  /* No song: no order. */
  const plain = quiet([text(), ...words(false)]);
  assert.ok(!plain.has("w2") && !plain.has("w3"), "a text with no song holds no words back");
  /* A word already started is never held. */
  const started = [sung, word("w1", "ساكن", "living", false), word("w2", "كبير", "big", true), word("w3", "معي", "with me", false)];
  assert.ok(!quiet(started).has("w2"), "a word already started stays open");
});
