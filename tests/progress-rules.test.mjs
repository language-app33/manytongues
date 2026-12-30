/*
 * The rules of progress, one test each, in the words they were agreed in
 * with the owner (30 December 2026).
 *
 * THIS FILE IS A LOCK. If a test here fails, the change that broke it has
 * changed how people progress. Do not edit a test to make it pass unless
 * the owner has asked for that rule to change; undo the change instead.
 * The rules themselves are in src/progress-rules.ts and nowhere else.
 *
 * Run: node --test tests/progress-rules.test.mjs
 */
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const load = (/** @type {string} */ f) => import(path.join(root, "src", f));
const R = await load("progress-rules.ts");
const { freshState, standings, standing, liftLevel, liftPass } = await load("scheduler.ts");
const { gradeInto } = await load("grade.ts");
const { levelOf } = await load("languages.ts");

const DAY = 86400000;
const START = new Date(2026, 5, 1, 12).getTime();

/* One question a level, and a second one on the first and the last. */
const L1 = "ar2en", L1b = "rec2en", L2 = "en2pick", L3 = "tr2ar", L4 = "en2ar", L4b = "img2ar";
const KEYS = [L1, L1b, L2, L3, L4, L4b].filter((k, i, all) => all.indexOf(k) === i);

/** @param {string[]} ids @param {Record<string, string[]>} [keys] */
function learner(ids = ["a"], keys = {}) {
  /** @type {any} */
  let card = { id: "a", tags: [], created: 1, lang: "ar-PS", forms: ids.map((id) => ({ id, ar: id, en: id, lang: "ar-PS", s: {} })) };
  let at = START;
  const keysOf = (/** @type {any} */ f) => keys[f.id] || KEYS;
  const group = (/** @type {any} */ it) => [it.forms.map((/** @type {any} */ f) => ({ id: f.id, keys: keysOf(f), states: f.s }))];
  const me = {
    group: () => group(card)[0],
    /** @param {string} key @param {boolean | string} how @param {{ form?: string, early?: boolean, how?: any }} [o] */
    answer(key, how, o = {}) {
      const right = how === true;
      const verdict = typeof how === "string" ? { checked: { ok: false, reason: how } } : { checked: { ok: right } };
      const form = o.form || "a";
      const due = (card.forms.find((/** @type {any} */ f) => f.id === form).s[key] || {}).due || 0;
      card = (gradeInto([card], [{
        id: "a", subId: form === "a" ? null : form, correct: right, advance: !o.early && due <= at,
        rating: right ? "good" : typeof how === "string" ? "hard" : "again",
      }], { type: key, climbersOf: group, how: { ...verdict, ...o.how }, clock: { now: () => at, random: () => 0.5 } }) || [card])[0];
      return me;
    },
    wait(/** @type {number} */ days) { at += days * DAY; return me; },
    at: () => standing(standings(card, keysOf)),
    level: () => (me.at() || { level: 0 }).level,
    status: () => (me.at() || { status: "" }).status,
    card: () => card,
    now: () => at,
    put: (/** @type {any} */ it) => { card = it; return me; },
  };
  return me;
}
/* Up every level, the quickest way. */
const climbed = () => {
  const l = learner();
  for (const k of [L1, L1, L2, L2, L3, L3, L4, L4]) l.answer(k, true);
  return l;
};

test("the numbers the rules are made of", () => {
  assert.equal(R.RIGHTS_PER_LEVEL, 2, "two right answers finish a level");
  assert.equal(R.RIGHTS_PER_FORM, 1, "each form right once, where a card has several");
  assert.equal(R.MISSES_TO_GO_BACK, 2, "two wrong in a row move a card back");
  assert.equal(R.LEVELS_TO_GO_BACK, 1, "by one level");
  assert.equal(R.DAYS_TO_LEARN, 2, "right on two later days makes it Learnt");
  assert.equal(R.FIRST_REVIEW_DAYS, 1, "the first of them a day after the last level");
  assert.deepEqual(R.SPELLING_SLIPS, ["near", "harakat"], "what a small spelling slip is");
  assert.deepEqual(KEYS.map(levelOf), [1, 1, 2, 3, 4, 4], "the questions these tests are asked on");
});

test("1. a card climbs up to four levels, and one it has no exercise for is skipped", () => {
  const l = learner(["a"], { a: [L1, L4] });
  l.answer(L1, true).answer(L1, true);
  assert.equal(l.level(), 4);
  assert.deepEqual(standings(l.card(), () => KEYS).map((/** @type {any} */ r) => r.level), [1, 2, 3, 4]);
});

test("2. two right answers finish a level, in any exercises", () => {
  assert.equal(learner().answer(L1, true).level(), 1, "one is not enough");
  assert.equal(learner().answer(L1, true).answer(L1, true).level(), 2, "the same exercise twice");
  assert.equal(learner().answer(L1, true).answer(L1b, true).level(), 2, "two different ones");
});

test("2. an exercise never asked, or added later, does not hold a finished level", () => {
  const l = learner(["a"], { a: [L1, L2] }).answer(L1, true).answer(L1, true);
  assert.equal(standing(standings(l.card(), () => [L1, L1b, L2])).level, 2);
});

test("3. with several forms each is right once on the level, and the card climbs as one", () => {
  const l = learner(["a", "b", "c"]);
  l.answer(L1, true).answer(L1, true, { form: "b" });
  assert.equal(l.level(), 1, "the third form is still to come");
  assert.deepEqual(R.formsWaiting(l.group()), ["a", "b"], "and the other two wait for it");
  l.answer(L1, true, { form: "c" });
  assert.equal(l.level(), 2);
  assert.deepEqual(R.formsWaiting(l.group()), []);
});

test("3. at least two right in all: a level only one form has still asks it two", () => {
  const l = learner(["a", "b"], { a: [L1, L2], b: [L1] });
  l.answer(L1, true).answer(L1, true, { form: "b" }).answer(L2, true);
  assert.equal(l.status(), "learning");
  l.answer(L2, true);
  assert.equal(l.status(), "cleared");
});

test("3. a form made of parts waits for every one of them", () => {
  const states = learner().answer(L1, true).answer(L1, true).group()[0].states;
  assert.equal(R.workingLevel({ id: "t", keys: KEYS, states, short: 1 }), 1);
  assert.equal(R.workingLevel({ id: "t", keys: KEYS, states, short: null }), 2);
});

test("4. one wrong answer changes nothing", () => {
  const l = learner().answer(L1, true).answer(L1, true).answer(L2, true).answer(L2, false);
  assert.equal(l.level(), 2);
  assert.equal(l.answer(L2, true).level(), 3, "and the right one before it still counts");
});

test("5. two wrong in a row move the card back one level, and two right bring it back", () => {
  const l = learner();
  for (const k of [L1, L1, L2, L2]) l.answer(k, true);
  l.answer(L3, false).answer(L3, false);
  assert.equal(l.level(), 2);
  l.answer(L2, true);
  assert.equal(l.level(), 2);
  l.answer(L2, true);
  assert.equal(l.level(), 3);
});

test("5. wrong, right, wrong is not two in a row", () => {
  const l = learner().answer(L1, true).answer(L1, true);
  l.answer(L2, false).answer(L2, true).answer(L2, false);
  assert.equal(l.level(), 2);
});

test("5. on the first level the count starts again", () => {
  const l = learner().answer(L1, true).answer(L1, false).answer(L1, false);
  assert.equal(l.level(), 1);
  assert.equal(l.answer(L1, true).level(), 1);
  assert.equal(l.answer(L1, true).level(), 2);
});

test("5. only the level the card is on counts: an easier question missed changes nothing", () => {
  const l = learner();
  for (const k of [L1, L1, L2, L2]) l.answer(k, true);
  assert.equal(l.answer(L1, false).answer(L1, false).level(), 3);
});

test("5. with several forms the misses are the card's, and only the forms that were wrong repeat", () => {
  const l = learner(["a", "b", "c"]);
  for (const k of [L1, L2]) for (const form of ["a", "b", "c"]) l.answer(k, true, { form });
  l.answer(L3, false).answer(L3, false, { form: "b" });
  assert.equal(l.level(), 2);
  assert.deepEqual(R.formsWaiting(l.group()), ["c"]);
  l.answer(L2, true).answer(L2, true, { form: "b" });
  assert.equal(l.level(), 3);
  l.answer(L3, false).answer(L3, false);
  assert.equal(l.level(), 2, "one form wrong twice");
  assert.equal(l.answer(L2, true).level(), 2, "is right twice there");
  assert.equal(l.answer(L2, true).level(), 3);
});

test("6. a small spelling slip is neither right nor wrong, in every written exercise", () => {
  for (const reason of ["near", "harakat"]) {
    const l = learner();
    for (const k of [L1, L1, L2, L2]) l.answer(k, true);
    l.answer(L3, true).answer(L3, reason).answer(L3, reason).answer(L3, reason);
    assert.equal(l.level(), 3, reason);
    assert.deepEqual([l.at().done, l.at().of], [1, 2], reason);
    assert.equal(l.answer(L3, true).level(), 4, reason);
  }
});

test("6. and a review it was given on is still to be made", () => {
  const l = climbed().wait(1).answer(L4, "near");
  assert.equal(l.at().passes, 0);
  assert.equal(l.answer(L4, true).at().passes, 1);
});

test("6. another form of the word, or a missing word, is not a spelling slip", () => {
  const l = learner().answer(L1, true).answer(L1, true);
  assert.equal(l.answer(L2, "otherForm").answer(L2, "missing").level(), 1);
});

test("7. \"I don't know\", and an answer that was showing, are wrong", () => {
  for (const how of [{ skipped: true }, { toldAnswer: true }]) {
    const l = learner().answer(L1, true).answer(L1, true);
    l.answer(L2, "near", { how }).answer(L2, "near", { how });
    assert.equal(l.level(), 1, JSON.stringify(how));
  }
});

test("8. past its last level a card is Cleared, and right on two later days makes it Learnt", () => {
  const l = climbed();
  assert.equal(l.status(), "cleared");
  assert.equal(l.wait(1).answer(L4, true).status(), "cleared");
  assert.equal(l.at().passes, 1);
  assert.equal(l.wait(4).answer(L4b, true).status(), "done", "on whichever top question");
});

test("8. the same day does not count twice, on another question or another form", () => {
  const l = climbed().wait(1).answer(L4, true).answer(L4b, true);
  assert.equal(l.at().passes, 1);
});

test("8. the first review is a day after the last level, however long the climb took", () => {
  const l = learner();
  for (const k of [L1, L1, L2, L2, L3, L3]) l.answer(k, true).wait(20);
  l.answer(L4, true).wait(30).answer(L4, true);
  const { due, interval } = l.card().forms[0].s[L4];
  assert.equal(due, l.now() + DAY);
  assert.equal(interval, 1);
});

test("9. a Learnt card comes back further apart, and two wrong in a row move it back too", () => {
  const l = climbed().wait(1).answer(L4, true).wait(4).answer(L4, true);
  assert.equal(l.status(), "done");
  const first = l.card().forms[0].s[L4].interval;
  l.wait(first + 1).answer(L4, true);
  assert.ok(l.card().forms[0].s[L4].interval > first);
  l.answer(L4, false);
  assert.equal(l.status(), "done", "one wrong changes nothing");
  l.answer(L4, false);
  assert.deepEqual([l.level(), l.status()], [3, "learning"]);
  for (const k of [L3, L3, L4, L4]) l.answer(k, true);
  assert.deepEqual([l.status(), l.at().passes], ["cleared", 0], "and its two days are to be made again");
});

test("10. extra practice counts towards levels, and not towards the two later days", () => {
  const l = learner();
  for (const k of [L1, L1, L2, L2, L3, L3, L4, L4]) l.answer(k, true, { early: true });
  assert.equal(l.status(), "cleared");
  for (let i = 0; i < 5; i += 1) l.answer(L4, true, { early: true });
  assert.equal(l.at().passes, 0);
});

test("11. \"This was too easy\" moves a card up one level, and past the last counts as a later day", () => {
  const l = learner();
  const s = () => l.card().forms[0].s;
  const put = (/** @type {any} */ more) => l.put({ ...l.card(), forms: [{ ...l.card().forms[0], s: { ...s(), ...more } }] });
  const clock = { now: l.now, random: () => 0.5 };
  put(liftLevel(KEYS, (/** @type {string} */ k) => s()[k], L1, clock));
  assert.equal(l.level(), 2);
  const c = climbed();
  assert.equal(R.dayGiven(c.group(), c.now()), 1);
  const lifted = liftPass(KEYS, (/** @type {string} */ k) => c.card().forms[0].s[k], 1, clock);
  c.put({ ...c.card(), forms: [{ ...c.card().forms[0], s: { ...c.card().forms[0].s, ...lifted } }] });
  assert.equal(c.at().passes, 1);
  assert.equal(R.dayGiven(c.group(), c.now()), 1, "once a day");
  assert.equal(R.dayGiven(c.group(), c.now() + DAY), 2);
});

test("a card shows how many right answers it has on its level", () => {
  const l = learner().answer(L1, true);
  assert.deepEqual([l.at().done, l.at().of], [1, 2]);
  const many = learner(["a", "b", "c", "d"]).answer(L1, true);
  assert.deepEqual([many.at().done, many.at().of], [1, 4]);
});

test("while a card climbs, its next question never waits for the calendar", () => {
  const s = { ...freshState(), phase: "review", interval: 60, due: START + 60 * DAY };
  assert.equal(R.dueWhile(true, s, START), START);
  assert.equal(R.dueWhile(false, s, START), s.due);
});

/* ---- what people had before these rules ---- */

const old = (/** @type {any} */ s) => ({ ...freshState(), phase: "review", interval: 5, due: START, reps: 4, right: 3, ...s });

test("what was earned before is kept: a finished level stays finished", () => {
  const lv = { l: 1, n: 4, seen: [L1, L1b], miss: 0, ok: true, at: 5 };
  assert.ok(R.levelDone(KEYS, 1, (/** @type {string} */ k) => ({ [L1]: old({ lv }) })[k]));
  assert.ok(R.levelDone(KEYS, 1, (/** @type {string} */ k) => ({ [L1]: old({ hist: [1, 1] }) })[k]), "two right, before counts were kept");
  assert.ok(R.levelDone(KEYS, 1, (/** @type {string} */ k) => ({ [L1]: old({ hist: [] }) })[k]), "in review, before answers were kept");
});

test("and a card that was stuck moves on: right many times, waiting on one exercise", () => {
  const lv = { l: 1, n: 9, seen: [L1], miss: 0, ok: false, at: 5 };
  assert.ok(R.levelDone(KEYS, 1, (/** @type {string} */ k) => ({ [L1]: old({ lv }) })[k]));
});

test("the rules are nowhere else", () => {
  for (const f of ["scheduler.ts", "grade.ts", "ArabicTrainer.tsx", "tense-skills.ts", "sync.ts"]) {
    const text = readFileSync(path.join(root, "src", f), "utf8");
    assert.ok(!/(RIGHTS_PER_LEVEL|RIGHTS_PER_FORM|MISSES_TO_GO_BACK|LEVELS_TO_GO_BACK|DAYS_TO_LEARN|FIRST_REVIEW_DAYS)\s*(:\s*number\s*)?=\s*\d/.test(text), `${f} sets a number of its own`);
  }
});
