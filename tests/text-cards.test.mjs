/*
 * A text into cards (Release B): how a pasted text is cut into lines, which
 * of its words have no card, how the check screen's joins, splits and edits
 * keep what the teacher typed, when it may be published, how a long text is
 * parted, the cards it is saved as, and the draft kept on the device. See
 * src/text-cards.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canPublish, cutText, draftFrom, foldRepeats, joinLines, lineCard, needs, newWordsOf, orderWords, partTitle, partsOf,
  removeLine, rewords, setLineText, splitLine, textCard, textWordOf, wordCard,
} from "../src/text-cards.ts";
import { readKept } from "../src/add-cards.ts";
import { LANGUAGES } from "../src/languages.ts";

const ar = LANGUAGES["ar-PS"];
const vi = LANGUAGES["vi"];
/** @param {string} id @param {string} word @param {string} en */
const wordCardOf = (id, word, en) => /** @type {any} */ ({ id, lang: "ar-PS", ar: word, en, lat: "", forms: [{ ar: word, en, lat: "" }] });
/** @param {string} a @param {number} [times] */
const line = (a, times = 1) => ({ id: `x${a}`, ar: a, en: "", lat: "", times, holes: /** @type {number[]} */ ([]) });

test("a text with line breaks is cut at them; braces go; blank lines go", () => {
  assert.deepEqual(cutText("one line\r\ntwo {{line}}\n\nthree line\n"), ["one line", "two line", "three line"]);
});

test("one paragraph is cut after each sentence, the marks staying with it", () => {
  assert.deepEqual(cutText("أنا هون. كيفك؟ يلا!"), ["أنا هون.", "كيفك؟", "يلا!"]);
  assert.deepEqual(cutText("Wait... what?! Yes."), ["Wait...", "what?!", "Yes."]);
  assert.deepEqual(cutText("3.5 is a number. Yes"), ["3.5 is a number.", "Yes"], "a full stop inside a number is no end");
});

test("a line longer than the server keeps is cut at a space, each piece within it", () => {
  const long = Array.from({ length: 200 }, () => "word").join(" ").slice(0, 900);
  const cut = cutText(long);
  assert.equal(cut.length, 3);
  assert.ok(cut.every((c) => c.length <= 400), cut.map((c) => c.length).join(", "));
  assert.equal(cut.join(" "), long.trim());
});

test("a chorus sung three times is one line, said to be there three times", () => {
  assert.deepEqual(foldRepeats(["la la", "verse", "la  la ", "la la"]), [{ ar: "la la", times: 3 }, { ar: "verse", times: 1 }]);
});

test("a word in a text is guessed as its dictionary word, never peeling a single letter", () => {
  const peel = (/** @type {string} */ w) => (ar.textWord ? ar.textWord(w) : "no textWord");
  assert.equal(peel("بالمستشفى"), "مستشفى");
  assert.equal(peel("والبيت"), "بيت");
  assert.equal(peel("للبيت"), "بيت");
  assert.equal(peel("بكتاب"), null);
  assert.equal(peel("كتاب"), null);
  assert.equal(textWordOf("الكتاب", ar), "كتاب");
  assert.equal(textWordOf("sách", vi), "sách");
});

test("the words with no card, as plain words, with the form met in the text, most repeated first", () => {
  const cards = [wordCardOf("k", "كتاب", "book"), wordCardOf("b", "بيت", "house")];
  const lines = [line("الكتاب بالمستشفى"), line("قهوة بالمستشفى")];
  const words = newWordsOf(lines, cards, ar);
  assert.equal(words.find((w) => w.ar === "كتاب"), undefined, "a word with a card is not new");
  const hospital = words.find((w) => w.ar === "مستشفى");
  assert.ok(hospital);
  assert.equal(hospital.seen, "بالمستشفى");
  assert.equal(hospital.count, 2);
  assert.deepEqual(words.map((w) => w.ar), ["مستشفى", "قهوة"]);
});

test("a line sung twice counts its words twice; ties keep the order met", () => {
  const words = orderWords(/** @type {any[]} */ ([
    { id: "a", ar: "a", count: 1 }, { id: "b", ar: "b", count: 3 }, { id: "c", ar: "c", count: 1 },
  ]));
  assert.deepEqual(words.map((w) => w.id), ["b", "a", "c"]);
  const viWords = newWordsOf([line("tôi uống cà phê", 2), line("tôi đi")], [], vi);
  assert.equal((viWords[0] || {}).count, 3);
});

test("digits are no word", () => {
  assert.deepEqual(newWordsOf([line("12 345")], [], vi), []);
});

test("joining, splitting, removing and editing lines; a typed meaning is kept for a word still there", () => {
  let d = draftFrom("Song", "قهوة حلوة\nشاي\nمي باردة", [], ar);
  assert.equal(d.lines.length, 3);
  d = { ...d, words: d.words.map((w) => (w.ar === "قهوة" ? { ...w, en: "coffee" } : w)), lines: d.lines.map((l, i) => (i === 0 ? { ...l, en: "sweet coffee", holes: [1] } : l)) };
  const joined = joinLines(d, 0, [], ar);
  assert.equal(joined.lines.length, 2);
  assert.equal(joined.lines[0].ar, "قهوة حلوة شاي");
  assert.equal(joined.lines[0].en, "sweet coffee");
  assert.deepEqual(joined.lines[0].holes, []);
  assert.equal((joined.words.find((w) => w.ar === "قهوة") || {}).en, "coffee");
  const split = splitLine(d, 0, 0, [], ar);
  assert.deepEqual(split.lines.map((l) => l.ar), ["قهوة", "حلوة", "شاي", "مي باردة"]);
  assert.equal(split.lines[0].en, "sweet coffee");
  assert.equal(split.lines[1].en, "");
  assert.equal(removeLine(d, 1, [], ar).lines.length, 2);
  assert.equal(removeLine({ ...d, lines: d.lines.slice(0, 1) }, 0, [], ar).lines.length, 1, "the only line stays");
  const edited = setLineText(d, 0, "قهوة مرة", [], ar);
  assert.deepEqual(edited.lines[0].holes, [], "the words it hid were positions in the old line");
  assert.ok(edited.words.some((w) => w.ar === "مرة"));
  assert.ok(!edited.words.some((w) => w.ar === "حلوة"));
  assert.equal((edited.words.find((w) => w.ar === "قهوة") || {}).en, "coffee");
  const fixed = { ...d, words: d.words.map((w) => (w.ar === "قهوة" ? { ...w, ar: "قهوه", off: true, saved: "c9" } : w)) };
  const kept = rewords(fixed, [], ar).words.find((w) => w.seen === "قهوة");
  assert.deepEqual(kept && { ar: kept.ar, off: kept.off, saved: kept.saved }, { ar: "قهوه", off: true, saved: "c9" });
});

test("what needs the teacher, and when it can be published", () => {
  const d = draftFrom("Song", "قهوة\nشاي", [], ar);
  assert.deepEqual(needs(d, ar), { noMeaningLines: 2, noMeaningWords: 2, longLines: 0 });
  assert.equal(canPublish(d, ar), false);
  const full = { ...d, lines: d.lines.map((l) => ({ ...l, en: "x" })), words: d.words.map((w, i) => (i === 0 ? { ...w, en: "x" } : { ...w, off: true })) };
  assert.equal(canPublish(full, ar), true, "a word struck out needs no meaning");
  assert.equal(canPublish({ ...full, name: " " }, ar), false, "a name is needed");
  const long = draftFrom("Long", Array.from({ length: 30 }, () => "قهوة").join(" "), [], ar);
  assert.equal(needs(long, ar).longLines, 1, "a long line only warns");
});

test("a long text is parted into texts of up to twelve lines, as equal as can be", () => {
  const n = (/** @type {number} */ k) => Array.from({ length: k }, (_, i) => line(`l${i}`));
  assert.deepEqual(partsOf(n(12)).map((p) => p.length), [12]);
  assert.deepEqual(partsOf(n(13)).map((p) => p.length), [7, 6]);
  assert.deepEqual(partsOf(n(30)).map((p) => p.length), [10, 10, 10]);
  assert.deepEqual(partsOf(n(15)).map((p) => p.length), [8, 7]);
  assert.equal(partTitle("Song", 1, 1), "Song");
  assert.equal(partTitle("Song", 2, 3), "Song (2 of 3)");
});

test("the cards a text is saved as", () => {
  const w = wordCard({ id: "w", ar: "قهوة", seen: "القهوة", en: "coffee", lat: "ahwe", count: 1, off: false }, ar);
  assert.equal(w.sentence, false);
  assert.deepEqual([w.forms[0].ar, w.forms[0].en, w.forms[0].lat], ["قهوة", "coffee", "ahwe"]);
  const l = lineCard({ ...line("قهوة حلوة"), en: "sweet coffee" }, ar);
  assert.equal(l.sentence, true, "a sentence card, so the editor's picker would offer it");
  assert.deepEqual([l.forms[0].ar, l.forms[0].en], ["قهوة حلوة", "sweet coffee"]);
  const t = textCard("Song", [{ ...line("قهوة"), en: "coffee" }, { ...line("شاي"), en: "tea" }], ["s1", undefined], ar);
  assert.deepEqual(t, {
    id: "", lang: "ar-PS", forms: [{ ar: "", en: "Song", lat: "" }], note: "", uses: [], speakers: [], you: null, sceneKind: "text",
    lines: [
      { id: "l1", who: 0, ar: "قهوة", en: "coffee", lat: "", clips: [], slowClips: [], uses: [], from: "s1" },
      { id: "l2", who: 0, ar: "شاي", en: "tea", lat: "", clips: [], slowClips: [], uses: [] },
    ],
  });
});

test("a draft kept on the device reads back; a malformed one is dropped; an old list still reads", () => {
  const text = draftFrom("Song", "قهوة\nشاي", [], ar);
  text.lines[0].saved = "s1";
  text.texts = ["t1"];
  const raw = JSON.stringify({ handle: "t-1", rows: [], mode: "text", text });
  const back = readKept(raw, "t-1");
  assert.deepEqual(back && back.text, text);
  assert.equal(back && back.mode, "text");
  const bad = JSON.stringify({ handle: "t-1", rows: [], mode: "text", text: { ...text, lines: [{ id: "x", ar: 3 }] } });
  const dropped = readKept(bad, "t-1");
  assert.ok(dropped);
  assert.equal(dropped.text, undefined);
  const old = readKept(JSON.stringify({ handle: "t-1", rows: [{ id: "r1", ar: "كتاب" }], title: "Lesson 1" }), "t-1");
  assert.deepEqual(old && Object.keys(old).sort(), ["handle", "rows", "title"]);
});

test("a capital that only starts a sentence is not kept; one inside a sentence is a name", () => {
  const words = newWordsOf([
    { id: "a", ar: "Hôm nay trời đẹp.", en: "", lat: "", times: 1, holes: [] },
    { id: "b", ar: "Lan đi chợ với Lan.", en: "", lat: "", times: 1, holes: [] },
    { id: "c", ar: "Tôi thấy hôm qua.", en: "", lat: "", times: 1, holes: [] },
  ], [], vi).map((w) => w.ar);
  assert.ok(words.includes("hôm") && !words.includes("Hôm"), words.join(" "));
  assert.ok(words.includes("tôi"), "met only at the start, it is written small");
  assert.ok(words.includes("Lan") && !words.includes("lan"), "a name met inside a sentence keeps its capital");
  assert.equal(words.filter((w) => w.toLowerCase() === "hôm").length, 1, "and is one word, met twice");
});

test("a text's card carries its song where one was added, and none otherwise (0.843)", () => {
  const song = { clips: ["c".repeat(64)], name: "The house", secs: 220 };
  const lines = [line("البيت كبير")];
  assert.deepEqual(textCard("At home", lines, [undefined], ar, song).song, song);
  assert.equal("song" in textCard("At home", lines, [undefined], ar), false);
});

test("a kept text keeps its song, lets a malformed one go without the draft, and reads one from before songs (0.843)", () => {
  const text = draftFrom("At home", "البيت كبير", [], ar);
  const song = { clips: ["c".repeat(64)], name: "The house", secs: 220 };
  /** @param {any} t */
  const keep = (t) => readKept(JSON.stringify({ handle: "t-1", rows: [], mode: "text", text: t }), "t-1");
  const sung = keep({ ...text, song });
  assert.deepEqual(sung && sung.text && sung.text.song, song);
  const bad = keep({ ...text, song: { clips: ["nope"], name: 3 } });
  assert.ok(bad && bad.text, "the draft is kept");
  assert.equal(bad.text && "song" in bad.text, false);
  const before = keep(text);
  assert.deepEqual(before && before.text, text);
});

test("a line's timing: joined keeps the first's, split stays on the first half, edited stays, removed goes (0.844)", () => {
  const timed = (/** @type {string} */ a, /** @type {number[]} */ at) => ({ ...line(a), at });
  const draft = { name: "Song", raw: "", words: [], lines: [timed("one two", [3, 40.5]), timed("three", [9]), line("four")] };
  const joined = joinLines(draft, 0);
  assert.deepEqual(joined.lines[0].at, [3, 40.5]);
  assert.equal(joined.lines.length, 2);
  const split = splitLine(draft, 0, 0);
  assert.deepEqual(split.lines[0].at, [3, 40.5]);
  assert.equal("at" in split.lines[1], false, "the second half is not timed");
  const edited = setLineText(draft, 1, "three!");
  assert.deepEqual(edited.lines[1].at, [9], "fixing the words keeps when it is sung");
  const removed = removeLine(draft, 1);
  assert.deepEqual(removed.lines.map((/** @type {any} */ l) => l.at), [[3, 40.5], undefined]);
});

test("a text's card carries its lines' timing only with its song (0.844)", () => {
  const song = { clips: ["c".repeat(64)], name: "Song", secs: 200 };
  const lines = [{ ...line("البيت كبير"), at: [12.34, 3, 3] }, line("البيت صغير")];
  const card = textCard("Song", lines, [undefined, undefined], ar, song);
  assert.deepEqual(card.lines[0].at, [3, 12.3]);
  assert.equal("at" in card.lines[1], false);
  assert.equal("at" in textCard("Song", lines, [undefined, undefined], ar).lines[0], false);
});

test("a kept text reads its lines' timing back, and one from before timing reads as untimed (0.844)", () => {
  const text = draftFrom("Song", "البيت كبير\nالبيت صغير", [], ar);
  const keep = (/** @type {any} */ t) => readKept(JSON.stringify({ handle: "t-1", rows: [], mode: "text", text: t }), "t-1");
  const timed = { ...text, lines: [{ ...text.lines[0], at: [5, "x", -1, 5] }, text.lines[1]] };
  const back = keep(timed);
  assert.deepEqual(back && back.text && back.text.lines[0].at, [5]);
  assert.equal(back && back.text && "at" in back.text.lines[1], false);
  const before = keep(text);
  assert.deepEqual(before && before.text, text);
});

test("a chorus keeps how many times it is sung on the text's card; a line said once carries nothing (0.847)", () => {
  const t = textCard("Song", [line("لا لا", 3), line("قهوة")], [undefined, undefined], ar);
  assert.equal(t.lines[0].times, 3);
  assert.equal("times" in t.lines[1], false);
});

test("a glued letter is taken off a text's word only where the text has the word without it (0.847)", () => {
  const plainOf = (/** @type {string[]} */ texts) => newWordsOf(texts.map((a) => line(a)), [], ar).map((w) => [w.ar, w.seen]);
  /* شرب stands on its own, so بشرب is the same word. */
  const both = plainOf(["بشرب قهوة", "شرب مي"]);
  assert.deepEqual(both.find(([a]) => a === "شرب"), ["شرب", "بشرب"]);
  assert.equal(both.filter(([a]) => a === "بشرب").length, 0);
  /* Alone, برد is never taken for ب on رد, nor بشرب for ب on شرب. */
  assert.deepEqual(plainOf(["برد بشرب"]).map(([a]) => a), ["برد", "بشرب"]);
  /* The spoken ع before the article: عالجبل, with الجبل in the text. */
  assert.deepEqual(plainOf(["عالجبل", "الجبل عالي"]).map(([a]) => a).sort(), ["جبل", "عالي"].sort());
  /* A language with no glued letters is untouched. */
  assert.deepEqual(newWordsOf([line("tôi uống")], [], vi).map((w) => w.ar), ["tôi", "uống"]);
});

test("a teacher's meaning stays on a word guessed from the rest of the text when the lines change (0.847)", () => {
  const d = draftFrom("", "بشرب قهوة\nشرب مي", [], ar);
  const drink = d.words.find((w) => w.ar === "شرب");
  assert.ok(drink);
  const typed = { ...d, words: d.words.map((w) => (w.id === drink.id ? { ...w, en: "drink" } : w)) };
  const again = rewords({ ...typed, lines: typed.lines.concat([line("قهوة حلوة")]) }, [], ar);
  assert.equal((again.words.find((w) => w.ar === "شرب") || {}).en, "drink");
});
