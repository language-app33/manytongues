/*
 * A button's words are the button's colour and type, whatever they sit in
 * (0.762).
 *
 * The Split button on "More than one meaning" was a green button in a list
 * whose rule for its own words — `.at-blanklist span`, small and grey —
 * also reached the words inside the button, which Button wraps in a span.
 * They came out dark grey on green, at 1.8 to 1. The stylesheet now gives
 * the label back to the button with a rule that outranks any written for a
 * container; this keeps that rule there and keeps it ahead.
 *
 * What it checks: the reset exists and inherits colour and type; and no
 * rule anywhere in src/*.css that could land on a button's label — one
 * whose last part is a bare `span` or names .at-btnlabel — and sets its
 * colour or type is as specific as the reset, which is what it would take
 * to win.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";

const src = path.resolve(path.dirname(new URL(import.meta.url).pathname), "..", "src");
const sheets = readdirSync(src).filter((n) => n.endsWith(".css")).map((n) => [n, readFileSync(path.join(src, n), "utf8")]);

const RESET = ".at .at-btn > .at-btnlabel";

/** Every rule as [selector, body], comments out, at-rules opened up. @param {string} css */
function rules(css) {
  const flat = css.replace(/\/\*[\s\S]*?\*\//g, "");
  /** @type {[string, string][]} */
  const out = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(flat))) out.push([m[1].trim(), m[2]]);
  return out;
}

/** [ids, classes, elements] for one selector, as CSS counts them. @param {string} sel @returns {number[]} */
function specificity(sel) {
  const s = sel.replace(/:(not|is|has|where)\(([^()]*)\)/g, (/** @type {string} */ _, /** @type {string} */ fn, /** @type {string} */ inner) => (fn === "where" ? "" : ` ${inner} `));
  const ids = (s.match(/#[\w-]+/g) || []).length;
  const classes = (s.match(/\.[\w-]+|\[[^\]]*\]|:(?!:)[\w-]+/g) || []).length;
  const elements = (s.replace(/\.[\w-]+|\[[^\]]*\]|:+[\w-]+|#[\w-]+/g, " ").match(/(^|[\s>+~])[a-z][\w-]*/gi) || []).length;
  return [ids, classes, elements];
}
/** @param {number[]} a @param {number[]} b */
const beats = (a, b) => a[0] !== b[0] ? a[0] > b[0] : a[1] !== b[1] ? a[1] > b[1] : a[2] >= b[2];

test("a button's label takes the button's colour and type", () => {
  const all = sheets.flatMap(([, css]) => rules(css));
  const reset = all.find(([sel]) => sel.split(",").map((x) => x.trim()).includes(RESET));
  assert.ok(reset, `${RESET} is in a stylesheet`);
  for (const prop of ["color", "font", "letter-spacing", "text-transform"])
    assert.match(reset[1], new RegExp(`(^|;|\\s)${prop}\\s*:\\s*inherit`), `${prop}: inherit`);
});

test("no rule for a container's words outranks it", () => {
  const mine = specificity(RESET);
  /** @type {string[]} */
  const hits = [];
  for (const [name, css] of sheets) {
    for (const [group, body] of rules(css)) {
      if (!/(^|;|\s)(color|font|font-size|font-weight)\s*:/.test(body)) continue;
      for (const sel of group.split(",").map((x) => x.trim())) {
        if (sel === RESET) continue;
        const last = sel.split(/[\s>+~]+/).filter(Boolean).pop() || "";
        const lands = /^span(\W|$)/.test(last) || last.includes(".at-btnlabel");
        if (lands && beats(specificity(sel), mine)) hits.push(`${name}: ${sel}`);
      }
    }
  }
  assert.deepEqual(hits, [], "these could recolour a button's words");
});
