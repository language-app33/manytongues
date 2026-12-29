// @ts-check
/*
 * What a typed question gives up to fit above the phone's keyboard
 * (0.897), and in what order. The measuring needs a real browser: see
 * docs/DEBUGGING-on-a-phone.md. Here a question is a height, and each
 * thing given up takes a known amount off it.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { leastFit } from "../src/typing-fit.ts";

/* 450 tall as drawn: 80 of gaps, 36 of line above the buttons, 100 of size. */
const inRoom = (/** @type {number} */ room) =>
  (/** @type {import("../src/typing-fit.ts").Fit} */ f) =>
    450 - 80 * f.gap - (f.icon ? 36 : 0) - 100 * f.size <= room;

test("with room to spare nothing changes", () => {
  assert.deepEqual(leastFit(inRoom(450), true), { gap: 0, icon: false, size: 0 });
});

test("the gaps close first, and only as far as they must", () => {
  const f = leastFit(inRoom(430), true);
  assert.equal(f.icon, false);
  assert.equal(f.size, 0);
  assert.ok(f.gap >= 0.25 && f.gap < 0.27, String(f.gap));
});

test("then the line becomes an icon, before anything shrinks", () => {
  const f = leastFit(inRoom(350), true);
  assert.equal(f.icon, true);
  assert.equal(f.size, 0);
  assert.ok(f.gap < 1);
});

test("sizes go last, and only as far as they must", () => {
  const f = leastFit(inRoom(300), true);
  assert.deepEqual([f.gap, f.icon], [1, true]);
  assert.ok(f.size >= 0.34 && f.size < 0.36, String(f.size));
});

test("a question with no line above the buttons never asks for the icon", () => {
  const f = leastFit(inRoom(300), false);
  assert.equal(f.icon, false);
  assert.ok(f.size > 0.69 && f.size < 0.72, String(f.size));
});

test("too tall for any of it, it is as small as it goes", () => {
  assert.deepEqual(leastFit(inRoom(100), true), { gap: 1, icon: true, size: 1 });
});
