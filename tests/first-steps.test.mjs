/*
 * First steps on Home (0.789): when the list shows, what each row says
 * and when it is done. See src/first-steps.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASS_SIZE, dayOf, hasClass, keyOf, readKept, shows, stepsFor } from "../src/first-steps.ts";

const fresh = { handle: "t-1" };
const base = { kept: fresh, hasCourse: true, anyCourseHasStudents: false, forced: false, today: "2026-11-30", allDone: false };

test("no course, no list", () => {
  assert.equal(shows({ ...base, hasCourse: false }), "none");
  assert.equal(shows({ ...base, hasCourse: false, forced: true }), "none");
});

test("a new teacher with a course sees the list", () => {
  assert.equal(shows(base), "list");
});

test("a course that already has a student keeps it away, unless it was seen here first or asked for", () => {
  assert.equal(shows({ ...base, anyCourseHasStudents: true }), "none");
  assert.equal(shows({ ...base, anyCourseHasStudents: true, kept: { ...fresh, seen: true } }), "list", "a student joining mid-way leaves it");
  assert.equal(shows({ ...base, anyCourseHasStudents: true, forced: true }), "list");
});

test("hidden stays hidden until shown again, with its ticks", () => {
  const kept = { ...fresh, seen: true, tried: true, hidden: true };
  assert.equal(shows({ ...base, kept }), "none");
  assert.equal(shows({ ...base, kept, forced: true }), "list");
  assert.deepEqual(stepsFor({ kept, hasReachingCards: true }).done, [true, true, true, false]);
});

test("finished: one line for the rest of that day, then nothing", () => {
  assert.equal(shows({ ...base, allDone: true }), "done-line");
  const kept = { ...fresh, seen: true, tried: true, invited: true, finishedOn: "2026-11-30" };
  assert.equal(shows({ ...base, kept, allDone: true }), "done-line");
  assert.equal(shows({ ...base, kept, allDone: true, today: "2026-12-01" }), "none");
  assert.equal(shows({ ...base, kept, allDone: true, today: "2026-12-01", forced: true }), "list", "Show first steps brings back four ticks");
});

test("the four rows: the first always done, row 3 closed until row 2 is", () => {
  const none = stepsFor({ kept: fresh, hasReachingCards: false });
  assert.deepEqual(none.done, [true, false, false, false]);
  assert.equal(none.count, 1);
  assert.equal(none.step3Open, false);
  const some = stepsFor({ kept: { ...fresh, invited: true }, hasReachingCards: true });
  assert.deepEqual(some.done, [true, true, false, true]);
  assert.equal(some.count, 3);
  assert.equal(some.step3Open, true);
});

test("row 2 reads differently where a colleague had already filled the course", () => {
  assert.equal(stepsFor({ kept: fresh, hasReachingCards: true }).label2, "Add your first cards");
  assert.equal(stepsFor({ kept: { ...fresh, filledAtFirst: true }, hasReachingCards: true }).label2, "Look at what's in your course");
});

test("what is kept is the signed-in person's only", () => {
  const raw = JSON.stringify({ handle: "t-1", seen: true, tried: true, hidden: "yes", finishedOn: "2026-11-30" });
  assert.deepEqual(readKept(raw, "t-1"), { handle: "t-1", seen: true, tried: true, finishedOn: "2026-11-30" });
  assert.deepEqual(readKept(raw, "t-2"), { handle: "t-2" });
  assert.deepEqual(readKept("{oops", "t-1"), { handle: "t-1" });
  assert.equal(keyOf("lingua", ":trial"), "arabic-trainer:first-steps:lingua:trial");
  assert.equal(dayOf(new Date(2026, 0, 5)), "2026-01-05");
});

test("a class is three students or more, the course's teachers not counted (0.790)", () => {
  assert.equal(CLASS_SIZE, 3);
  assert.equal(hasClass([], ["t-1"]), false);
  assert.equal(hasClass(["t-1"], ["t-1"]), false, "a teacher on their own student list");
  assert.equal(hasClass(["s-1", "s-2"], ["t-1"]), false, "one or two test accounts");
  assert.equal(hasClass(["t-1", "t-2", "s-1", "s-2"], ["t-1", "t-2"]), false, "two students and both teachers");
  assert.equal(hasClass(["s-1", "s-2", "s-3"], ["t-1"]), true);
});
