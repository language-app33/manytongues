// @ts-check
/*
 * To do shows its first three things and keeps the rest behind
 * "Show N more" (0.752). See src/todo-list.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import path from "node:path";

const here = path.dirname(new URL(import.meta.url).pathname);
const { todoShown, todoHidden, TODO_FIRST } = await import(path.join(here, "..", "src", "todo-list.ts"));

test("three or fewer things all show, with no Show more", () => {
  for (const n of [0, 1, 2, 3]) {
    const items = Array.from({ length: n }, (_, i) => i);
    assert.deepEqual(todoShown(items, false), items);
    assert.equal(todoHidden(items, false), 0);
  }
  assert.equal(TODO_FIRST, 3);
});

test("four things show three, and the fourth waits behind Show 1 more", () => {
  const items = ["a", "b", "c", "d"];
  assert.deepEqual(todoShown(items, false), ["a", "b", "c"]);
  assert.equal(todoHidden(items, false), 1);
});

test("Show more shows every one, in order, and goes", () => {
  const items = ["a", "b", "c", "d", "e", "f"];
  assert.equal(todoHidden(items, false), 3);
  assert.deepEqual(todoShown(items, true), items);
  assert.equal(todoHidden(items, true), 0);
});
