/*
 * A saved session's history (0.886): what is written down, how two devices'
 * records meet, and what the chart makes of them. See saved-history.ts.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  chartByFor, chartColumns, chartFlags, comeSoFar, hardestWon, mergeSavedLog, recordDay, restartHistory,
} from "../src/saved-history.ts";
import { mergeData } from "../src/sync.ts";
/** @import { SavedHistory, SavedLog } from "../src/types.ts" */

/** @param {number} learning @param {number} almost @param {number} learnt @param {number} pct */
const c = (learning, almost, learnt, pct) => ({ learning, almost, learnt, pct });
/** @param {Record<string, [number, number, number, number]>} days @returns {SavedHistory} */
const hist = (days) => ({ since: 0, days: Object.fromEntries(Object.entries(days).map(([d, l]) => [d, [...l, 1]])) });

test("a day is written once it changes, and not again while it says the same", () => {
  const one = recordDay(undefined, "a", "2026-12-01", c(10, 0, 0, 0), 5);
  assert.deepEqual(one, { a: { since: 0, days: { "2026-12-01": [10, 0, 0, 0, 5] } } });
  assert.equal(recordDay(one || {}, "a", "2026-12-01", c(10, 0, 0, 0), 9), null, "the same day, the same");
  assert.equal(recordDay(one || {}, "a", "2026-12-03", c(10, 0, 0, 0), 9), null, "a later day, the same");
  const two = recordDay(one || {}, "a", "2026-12-03", c(8, 2, 0, 12), 9);
  assert.deepEqual(Object.keys(two?.a.days || {}), ["2026-12-01", "2026-12-03"]);
  assert.equal(recordDay(two || {}, "a", "2026-12-02", c(1, 1, 1, 50), 10), null, "a clock put back writes nothing");
  assert.equal(recordDay(undefined, "a", "2026-12-01", c(0, 0, 0, 0), 5), null, "no cards, no line");
});

test("a session seen under a new switch keeps its history where it is the same cards", () => {
  const log = { a: hist({ "2026-12-01": [10, 0, 0, 0] }) };
  const same = recordDay(log, "a|ar|", "2026-12-05", c(9, 1, 0, 5), 7, "a");
  assert.deepEqual(Object.keys(same?.["a|ar|"].days || {}), ["2026-12-01", "2026-12-05"]);
  const fewer = recordDay(log, "a|ar|", "2026-12-05", c(3, 1, 0, 5), 7, "a");
  assert.deepEqual(Object.keys(fewer?.["a|ar|"].days || {}), ["2026-12-05"]);
});

test("two devices' records meet the same way from either side", () => {
  /** @type {SavedLog} */
  const phone = { a: { since: 0, days: { d1: [5, 0, 0, 0, 1], d2: [4, 1, 0, 9, 20] } }, b: hist({ d1: [1, 0, 0, 0] }) };
  /** @type {SavedLog} */
  const laptop = { a: { since: 0, days: { d2: [3, 2, 0, 15, 30], d3: [2, 2, 1, 30, 40] } } };
  const both = mergeSavedLog(phone, laptop);
  assert.deepEqual(both.a.days, { d1: [5, 0, 0, 0, 1], d2: [3, 2, 0, 15, 30], d3: [2, 2, 1, 30, 40] });
  assert.ok(both.b, "a session only one has is kept");
  assert.deepEqual(mergeSavedLog(laptop, phone), both);
  assert.deepEqual(mergeSavedLog(both, laptop), both, "merging twice changes nothing");
});

test("a history begun again stays begun again through a sync", () => {
  const server = { a: hist({ d1: [5, 0, 0, 0] }), "a|ar|": hist({ d1: [2, 0, 0, 0] }), b: hist({ d1: [1, 0, 0, 0] }) };
  const mine = restartHistory(server, 50, "a");
  const met = mergeSavedLog(mine, server);
  assert.deepEqual(met.a, { since: 50, days: {} });
  assert.deepEqual(met["a|ar|"], { since: 50, days: {} }, "under every switch");
  assert.deepEqual(met.b, server.b, "and another session's is untouched");
  assert.deepEqual(restartHistory(server, 50).b, { since: 50, days: {} }, "or all of them");
});

test("the whole document carries it, and one from an older build does not lose it", () => {
  const doc = (/** @type {any} */ x) => ({ version: 3, items: [], tombstones: {}, log: {}, settings: {}, ...x });
  const savedLog = { a: hist({ d1: [5, 0, 0, 0] }) };
  assert.deepEqual(mergeData(doc({ savedLog }), doc({})).savedLog, savedLog);
  assert.deepEqual(mergeData(doc({}), doc({ savedLog })).savedLog, savedLog);
});

const H = hist({
  "2026-11-03": [34, 0, 0, 4], "2026-11-20": [22, 7, 5, 35], "2026-12-08": [20, 8, 12, 42], "2026-12-20": [16, 9, 15, 52],
});
const NOW = c(12, 9, 19, 63);
const TODAY = "2026-12-27";

test("a day with no line is a day like the one before it", () => {
  const cols = chartColumns(H, NOW, "days", TODAY);
  assert.equal(cols.length, 14);
  assert.equal(cols[0].day, "2026-12-14");
  assert.equal(cols[0].learnt, 12, "from the line of the 8th");
  assert.equal(cols[6].learnt, 15);
  assert.equal(cols[13].learnt, 19, "and the last is now");
});

test("weeks and months read the standing at their end, and say where cards came in", () => {
  const weeks = chartColumns(H, NOW, "weeks", TODAY);
  assert.deepEqual(weeks.map((w) => w.day), ["2026-11-08", "2026-11-15", "2026-11-22", "2026-11-29", "2026-12-06", "2026-12-13", "2026-12-20", "2026-12-27"]);
  assert.deepEqual(weeks.map((w) => w.learnt), [0, 0, 5, 5, 5, 12, 15, 19]);
  assert.deepEqual(weeks.map((w) => w.added), [0, 0, 0, 0, 0, 6, 0, 0]);
  const months = chartColumns(H, NOW, "months", TODAY);
  assert.deepEqual(months.map((m) => [m.day, m.learnt]), [["2026-11-30", 5], ["2026-12-27", 19]], "none before the history starts");
  assert.deepEqual(chartColumns(null, NOW, "days", TODAY).length, 1, "a session with no history has today");
});

test("the end of a short month is its own last day", () => {
  const h = hist({ "2027-02-28": [5, 0, 0, 0] });
  assert.deepEqual(chartColumns(h, c(4, 1, 0, 9), "months", "2027-03-31").map((m) => m.day), ["2027-02-28", "2027-03-31"]);
});

test("it opens on days for two weeks, then weeks, unless one was chosen", () => {
  assert.equal(chartByFor(undefined, null, TODAY), "days");
  assert.equal(chartByFor(undefined, hist({ "2026-12-14": [1, 0, 0, 0] }), TODAY), "days");
  assert.equal(chartByFor(undefined, hist({ "2026-12-13": [1, 0, 0, 0] }), TODAY), "weeks");
  assert.equal(chartByFor("months", null, TODAY), "months");
  assert.equal(chartByFor("nonsense", null, TODAY), "days");
});

test("a big moment stands on the column it fell in, once, and stays when cards are added", () => {
  const flags = chartFlags(H, NOW, "weeks", TODAY).map((f) => [f.label, f.col]);
  /* 5 of 34 on the 20th of November; 12 of 40 on the 8th of December. */
  assert.deepEqual(flags, [["First", 2], ["A quarter", 5]]);
  const later = chartFlags(hist({ "2026-12-24": [3, 0, 1, 25], "2026-12-25": [2, 0, 2, 50] }), c(20, 0, 2, 9), "days", TODAY);
  assert.deepEqual(later.map((f) => f.label), ["Half"], "half of four, though two of twenty-two now; and what came before the history is not dated");
  assert.deepEqual(chartFlags(null, NOW, "days", TODAY), [], "nothing on a first day");
  assert.deepEqual(chartFlags(hist({ "2026-11-01": [4, 0, 0, 0], "2026-11-02": [3, 0, 1, 25] }), c(3, 0, 1, 25), "days", TODAY), [],
    "one from before the days drawn is off the chart");
});

test("flags close together take rows of their own, and turn round at the right end", () => {
  const h = hist({ "2026-12-01": [8, 0, 0, 0], "2026-12-24": [7, 0, 1, 12], "2026-12-25": [6, 0, 2, 25], "2026-12-26": [4, 0, 4, 50] });
  const flags = chartFlags(h, c(0, 0, 8, 100), "days", TODAY);
  assert.deepEqual(flags.map((f) => f.label), ["First", "A quarter", "Half", "All"]);
  assert.equal(new Set(flags.map((f) => f.row)).size > 1, true);
  assert.ok(flags[3].left);
});

test("the sentence compares now with where the history starts, and only when more is known", () => {
  assert.deepEqual(comeSoFar(H, NOW, TODAY), ["7 weeks ago you knew none of these.", "Now you know 19."]);
  assert.deepEqual(comeSoFar(null, NOW, TODAY), ["", "You know 19 of these 40."]);
  assert.deepEqual(comeSoFar(hist({ "2026-12-26": [0, 0, 19, 60] }), NOW, TODAY), ["", "You know 19 of these 40."]);
  assert.deepEqual(comeSoFar(null, c(0, 0, 8, 100), TODAY), ["", "You know all 8."]);
  assert.match(comeSoFar(null, c(8, 0, 0, 0), TODAY)[0], /None of these are learnt yet/);
});

test("the hardest won is learnt, and was missed at least three times", () => {
  assert.equal(hardestWon([{ missed: 9, learnt: false }, { missed: 2, learnt: true }]), null);
  assert.equal(hardestWon([{ missed: 3, learnt: true }, { missed: 7, learnt: true }])?.missed, 7);
});
