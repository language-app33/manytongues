/*
 * How large the four pictures of a listening question are drawn. The
 * measuring needs a real screen; the arithmetic does not.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { pictureGrid } from "../src/picture-fit.ts";

test("a tall phone fills its width, two to a row", () => {
  assert.deepEqual(pictureGrid(376, 505), { cols: 2, tile: 183, width: 376 });
});

test("a short phone is held by its height, and nothing runs over", () => {
  const got = pictureGrid(354, 300);
  assert.equal(got.cols, 2);
  assert.ok(2 * got.tile + 10 <= 300, String(got.tile));
});

test("a phone on its side gets all four in a row", () => {
  assert.deepEqual(pictureGrid(696, 110), { cols: 4, tile: 110, width: 470 });
});

test("a large screen stops at a sensible size", () => {
  assert.equal(pictureGrid(696, 900).tile, 275);
  assert.equal(pictureGrid(696, Infinity).tile, 275);
});

test("with no room at all they stay large enough to tell apart, and inside the page", () => {
  assert.ok(pictureGrid(284, 20).tile >= 60);
  assert.ok(pictureGrid(200, -50).width <= 200);
});
