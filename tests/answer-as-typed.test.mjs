// @ts-check
/*
 * A phone's keyboard is asked to leave an answer as it was typed (0.909).
 *
 * The smoke run reads it off the ordinary answer box; the box for a missing
 * word of a text comes up too rarely there, so both are held to it here.
 */

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const source = readFileSync(new URL("../src/ArabicTrainer.tsx", import.meta.url), "utf8");

for (const name of ["answer-input", "answer-hole-input"]) {
  test(`${name} spreads AS_TYPED and overrides none of it`, () => {
    const at = source.indexOf(`data-el="${name}"`);
    assert.ok(at > 0, `${name} is on the page`);
    const box = source.slice(source.lastIndexOf("<input", at), source.indexOf("/>", at));
    assert.match(box, /\{\.\.\.AS_TYPED\}/);
    assert.doesNotMatch(box, /autoComplete=|autoCorrect=|autoCapitalize=|spellCheck=/);
  });
}
