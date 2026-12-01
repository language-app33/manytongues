/*
 * Try it as a student (0.787): the cards a trial asks are the ones a
 * student of the deck or course is given. See src/try-as-student.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { deckReaches, reachesStudents, trialCards } from "../src/try-as-student.ts";

const cards = [
  { id: "a" },
  { id: "b", status: "published" },
  { id: "c", status: "draft" },
  { id: "d", status: "review" },
  { id: "e", status: "published" },
];

test("a card reaches students when published, or from before statuses", () => {
  assert.deepEqual(cards.filter(reachesStudents).map((c) => c.id), ["a", "b", "e"]);
});

test("a deck's published cards, each once, in its order", () => {
  const decks = [{ id: "d1", cardIds: ["b", "c", "a"] }, { id: "d2", cardIds: ["a", "e", "zz"] }];
  assert.deepEqual(trialCards(decks, cards, []).map((c) => c.id), ["b", "a", "e"]);
});

test("a deck with only drafts gives nothing", () => {
  assert.deepEqual(trialCards([{ id: "d1", cardIds: ["c", "d"] }], cards, []), []);
});

test("a path unit counts only where it is open in the course", () => {
  const unit = /** @type {{ id: string, unit: true, cardIds: string[] }} */ ({ id: "u1", unit: true, cardIds: ["a", "b"] });
  assert.equal(deckReaches(unit, [{ id: "c1", pathLive: {} }]), false);
  assert.equal(deckReaches(unit, [{ id: "c1", pathLive: { u1: 1 } }]), true);
  assert.deepEqual(trialCards([unit], cards, [{ id: "c1" }]), []);
  assert.deepEqual(trialCards([unit], cards, [{ id: "c1", pathLive: { u1: 2 } }]).map((c) => c.id), ["a", "b"]);
  assert.equal(deckReaches({ id: "d1" }, []), true, "a plain deck reaches whatever course it is in");
});
