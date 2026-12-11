/*
 * A song as a module of its own (0.850, the owner's 22a and 23a).
 *
 * Pasted with a song, a text's words are left out until the teacher puts
 * one in, so the song does not fill its module with word cards. In the
 * module's list a song is one row: the cards its lines were picked from,
 * and the module's word cards sung in it, are inside it.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

import { LANGUAGES } from "../src/languages.ts";
import { draftFrom, rewords, setLineText, songGroups, withSong } from "../src/text-cards.ts";

const ar = LANGUAGES["ar-PS"];
const song = { clips: ["a".repeat(64)], name: "song", secs: 60 };

/** @param {string} id @param {string} said @param {string} en */
const word = (id, said, en) => ({
  id, lang: "ar-PS", kind: "word", tags: [], created: 2,
  forms: [{ id, ar: said, en, lat: en, lang: "ar-PS", s: {} }],
});
/** @param {string} id @param {string} said */
const sentence = (id, said) => ({
  id, lang: "ar-PS", kind: "sentence", sentence: true, tags: [], created: 3, uses: [],
  forms: [{ id, ar: said, en: "", lat: "", lang: "ar-PS", s: {} }],
});
/** @param {string} id @param {[string, string][]} lines @param {any} [over] */
const textCard = (id, lines, over = {}) => ({
  id, lang: "ar-PS", kind: "dialog", sceneKind: "text", tags: [], created: 4, song,
  forms: [{ id, ar: "", en: "Morning", lat: "", lang: "ar-PS", s: {} }],
  lines: lines.map(([said, from], i) => ({ id: `l${i}`, who: 0, ar: said, en: "", lat: "", from })),
  ...over,
});

test("a song's words are left out until the teacher puts one in", () => {
  const draft = draftFrom("Morning", "بشرب قهوة مع إمي\nالشمس طلعت عالجبل", [], ar);
  assert.ok(draft.words.length > 2, "the text has new words");
  assert.ok(draft.words.every((w) => !w.off), "without a song, every new word is in, as before");

  const sung = withSong(draft, /** @type {any} */ (song));
  assert.ok(sung.words.every((w) => w.off), "a song added leaves them all out");

  const one = { ...sung, words: sung.words.map((w, i) => (i === 0 ? { ...w, off: false, chosen: true } : w)) };
  const kept = rewords(setLineText(one, 1, "الشمس طلعت عالبحر", [], ar), [], ar);
  assert.equal(kept.words.filter((w) => !w.off).length, 1, "the word put in stays in when a line changes");
  assert.ok(kept.words.filter((w) => !w.chosen).every((w) => w.off), "and a word new to the song comes in left out");

  const none = withSong(kept, null);
  assert.ok(none.words.filter((w) => !w.chosen).every((w) => !w.off), "taking the song away brings the others back");
  assert.equal(none.words.find((w) => w.chosen)?.off, false, "and the teacher's own choice stands");
  assert.ok(!none.song && none.lines.every((l) => !l.at), "with its timing gone");
});

test("a song in a module holds its lines' cards and the words sung in it", () => {
  const cards = [
    word("w1", "قهوة", "coffee"),
    word("w2", "شمس", "sun"),
    word("w3", "بحر", "sea"),
    sentence("s1", "بشرب قهوة مع إمي"),
    sentence("s2", "الشمس طلعت عالجبل"),
    textCard("T", [["بشرب قهوة مع إمي", "s1"], ["الشمس طلعت عالجبل", "s2"]]),
  ];
  const groups = songGroups(cards, () => ar);
  assert.deepEqual([...groups.keys()], ["T"], "one song");
  assert.deepEqual(groups.get("T"), ["s1", "s2", "w1", "w2"], "its lines' cards in order, then the words sung in it, not the sea");

  const plain = songGroups(cards.map((c) => (c.id === "T" ? { ...c, song: undefined } : c)), () => ar);
  assert.equal(plain.size, 0, "a text with no song is not folded");

  const two = songGroups(cards.concat([textCard("U", [["بشرب قهوة", ""]])]), () => ar);
  assert.deepEqual(two.get("U"), [], "a word goes with the first song that has it");

  /* As stored, every card carries a list of lines, most of them empty,
     and the teacher's words carry no kind. */
  const stored = cards.map((c) => (c.id === "T" ? c : { ...c, lines: [], kind: undefined, category: "" }));
  assert.deepEqual(songGroups(stored, () => ar).get("T"), ["s1", "s2", "w1", "w2"], "cards as stored are grouped too");
});
