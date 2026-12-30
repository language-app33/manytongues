/*
 * THE RULES OF PROGRESS. How a card moves up, moves back and is learnt.
 *
 * Every number and every decision about it is in this file and nowhere
 * else, so that other work cannot change one by accident. They were agreed
 * with the owner one by one (30 December 2026, 0.924) and
 * `tests/progress-rules.test.mjs` states each of them in plain words and
 * fails when one changes. **Do not change a rule here, or that test, unless
 * the owner has asked for that rule to change.**
 *
 * Moving up
 *   1. A card climbs up to four levels: recognise it, tell it apart, write
 *      it from a cue, write it from its meaning. A level the card has no
 *      exercise for is skipped.
 *   2. Two right answers finish a level, in any of its exercises.
 *   3. Where a card has several forms, each form must also be right once on
 *      the level, and the card climbs as one: a form that is done waits for
 *      the others. A verb's tense is a card of its own, its persons its
 *      forms. The lines of a conversation are its forms.
 *
 * Mistakes
 *   4. One wrong answer changes nothing.
 *   5. Two wrong in a row on the level the card is on move it back one
 *      level. On the first level the count starts again. Two right answers
 *      there bring it back up, from the forms that were wrong.
 *   6. A small spelling slip is neither right nor wrong, in every exercise
 *      that is written.
 *   7. "I don't know", or an answer given with the answer showing, is wrong.
 *
 * Learnt
 *   8. Past its last level a card is Cleared. Right on two later days, when
 *      its review is due, on whichever top question, makes it Learnt.
 *   9. A Learnt card keeps coming back, further and further apart, and rule
 *      5 holds for it too.
 *
 * Practising early
 *  10. Extra practice counts towards levels, not towards the two later days.
 *
 * And
 *  11. "This was too easy" moves a card up one level; past the last level it
 *      counts as one of the two later days.
 *  12. A right answer to a sentence with blanks counts for the words in it
 *      (`fillerMarks` in grade.ts).
 *  13. A range of numbers cannot get ahead of the numbers in it
 *      (`weakestLevel` in the trainer).
 *  14. A verb's next tense opens once the one before it has finished its
 *      levels (`quietTenses` in the trainer).
 *
 * Pure: no clock, no screen, no storage. What a form can be asked and which
 * forms climb together are handed in.
 */

import type { ExerciseState, LevelTally, Millis } from "./types.ts";
import { levelOf } from "./languages.ts";

/** Rule 2: right answers that finish a level. */
export const RIGHTS_PER_LEVEL = 2;
/** Rule 3: right answers each form needs on a level, where a card has several. */
export const RIGHTS_PER_FORM = 1;
/** Rule 5: wrong answers in a row that move a card back. */
export const MISSES_TO_GO_BACK = 2;
/** Rule 5: how many levels it moves back. */
export const LEVELS_TO_GO_BACK = 1;
/** Rule 8: later days a Cleared card has to be right on to be Learnt. */
export const DAYS_TO_LEARN = 2;
/** Rule 8: days from finishing the last level to the first of those reviews. */
export const FIRST_REVIEW_DAYS = 1;
/** Rule 6: what a language's checker calls a small spelling slip. */
export const SPELLING_SLIPS = ["near", "harakat"];

const DAY_MS = 86400000;

type StateOf = (key: string) => ExerciseState | null | undefined;

/**
 * One form as it climbs: the questions it can be asked, and its records.
 * `short` is the level a form made of parts is held on until every part has
 * been right there (a tense and its persons, rule 3), or null.
 */
export interface Climber {
  id: string;
  keys: string[];
  states: Record<string, ExerciseState>;
  short?: number | null;
}

/** What an answer changes, by form and then by question. */
export type Changes = Record<string, Record<string, Partial<ExerciseState>>>;

/* ---- one form on one level ---- */

export const levelsOf = (keys: string[]): number[] => [...new Set(keys.map(levelOf))].sort((a, b) => a - b);

const needOf = (t: LevelTally): number => t.need || RIGHTS_PER_LEVEL;
const tallyDone = (t: LevelTally): boolean => !!t.ok || t.n >= needOf(t);

/* The count a level had before counts were kept, off each question's last
   answers: the right ones since it was last wrong twice running. */
function countedFrom(keys: string[], level: number, stateOf: StateOf): LevelTally {
  let n = 0;
  const seen: string[] = [];
  for (const k of keys) {
    const h = stateOf(k)?.hist || [];
    let from = 0;
    for (let i = 1; i < h.length; i += 1) if (!h[i] && !h[i - 1]) from = i + 1;
    const run = h.slice(from).filter(Boolean).length;
    n += run;
    if (run) seen.push(k);
  }
  return { l: level, n, seen, miss: 0, ok: false, at: 0 };
}

/**
 * The count of one level: the freshest copy among its questions, or one
 * read off their answers where none has a copy yet.
 */
export function tallyAt(keys: string[], level: number, stateOf: StateOf): LevelTally {
  const here = keys.filter((k) => levelOf(k) === level);
  let best: LevelTally | null = null;
  for (const k of here) {
    const lv = stateOf(k)?.lv;
    if (lv && lv.l === level && (!best || (lv.at || 0) > (best.at || 0))) best = lv;
  }
  return best || countedFrom(here, level, stateOf);
}

/**
 * Whether a form has finished a level. The level is read as a whole, so a
 * question never asked, or added to the card later, does not open it again.
 *
 * A question in review with no answers on record was answered before the
 * app kept them, and is taken at its schedule's word.
 */
export function levelDone(keys: string[], level: number, stateOf: StateOf): boolean {
  const here = keys.filter((k) => levelOf(k) === level);
  if (!here.length || tallyDone(tallyAt(keys, level, stateOf))) return true;
  return here.some((k) => {
    const s = stateOf(k);
    return !!s && !s.lv && s.phase === "review" && !(s.hist || []).length;
  }) && !here.some((k) => stateOf(k)?.lv);
}

/** The lowest level a form has not finished, or null where it has them all. */
export function unfinishedLevel(keys: string[], stateOf: StateOf): number | null {
  const at = levelsOf(keys).find((level) => !levelDone(keys, level, stateOf));
  return at === undefined ? null : at;
}

/* ---- a card: the forms that climb together ---- */

const statesIn = (c: Climber): StateOf => (k) => c.states[k];
const topOf = (keys: string[]): number => Math.max(0, ...keys.map(levelOf));

/** The level a form still has work on, or null where it is up all of them. */
export function workingLevel(c: Climber): number | null {
  const own = unfinishedLevel(c.keys, statesIn(c));
  if (c.short == null) return own;
  return own == null ? c.short : Math.min(own, c.short);
}

/** The level a form is on: the one it has work on, or its last. */
const standsOn = (c: Climber): number => workingLevel(c) ?? topOf(c.keys);

/** Rule 8: whether a card is Cleared, every form up every level. */
export function cardCleared(group: Climber[]): boolean {
  const asked = group.filter((c) => c.keys.length);
  return asked.length > 0 && asked.every((c) => workingLevel(c) == null);
}

/**
 * Rule 3: the forms that wait for the others, because they have finished
 * the level the card is on and not yet their last. `group` is the forms
 * that can be asked something now: one that cannot holds nobody back.
 */
export function formsWaiting(group: Climber[]): string[] {
  const at = group.map((c) => ({ id: c.id, level: workingLevel(c) }));
  const levels = at.flatMap((x) => (x.level == null ? [] : [x.level]));
  if (levels.length < 2) return [];
  const low = Math.min(...levels);
  return at.filter((x) => x.level != null && x.level > low).map((x) => x.id);
}

/** Rule 8: the later days a card has been right on, on any top question. */
export const daysMade = (group: Climber[]): number =>
  Math.min(
    DAYS_TO_LEARN,
    Math.max(0, ...group.flatMap((c) => c.keys.filter((k) => levelOf(k) === topOf(c.keys)).map((k) => c.states[k]?.passes || 0))),
  );

/* How many right answers a form needs on a level when it starts there. */
const needHere = (group: Climber[], level: number): number =>
  group.filter((c) => c.keys.some((k) => levelOf(k) === level)).length > 1 ? RIGHTS_PER_FORM : RIGHTS_PER_LEVEL;

/** How far a card is on one level: right answers that count, of those it needs. */
export function countOn(group: Climber[], level: number): { right: number; of: number } {
  let right = 0;
  let of = 0;
  for (const c of group) {
    if (!c.keys.some((k) => levelOf(k) === level)) continue;
    const t = tallyAt(c.keys, level, statesIn(c));
    const need = t.need || needHere(group, level);
    of += need;
    right += levelDone(c.keys, level, statesIn(c)) ? need : Math.min(t.n, need - 1);
  }
  return { right, of };
}

/**
 * How many right answers one form still needs on the level it is on, or
 * null where it has finished them all.
 */
export function rightsLeft(group: Climber[], id: string): number | null {
  const me = group.find((c) => c.id === id);
  const level = me ? workingLevel(me) : null;
  if (!me || level == null) return null;
  const t = tallyAt(me.keys, level, statesIn(me));
  return Math.max(1, (t.need || needHere(group, level)) - t.n);
}

/** How many right answers are left on every level of a card. */
export const answersLeft = (group: Climber[]): number =>
  levelsOf(group.flatMap((c) => c.keys)).reduce((n, level) => {
    const { right, of } = countOn(group, level);
    return n + of - right;
  }, 0);

/* ---- an answer ---- */

const sameDay = (a: Millis, b: Millis): boolean => new Date(a).toDateString() === new Date(b).toDateString();

const lastDay = (group: Climber[]): Millis =>
  Math.max(0, ...group.flatMap((c) => Object.values(c.states).map((s) => (s && s.passAt) || 0)));

/**
 * Whether an answer given now can be one of the two later days: the card
 * was Cleared before it, the question is one of its form's last level, its
 * review had come round, and today has not counted already.
 */
export function countsAsDay(group: Climber[], id: string, key: string, cameRound: boolean, at: Millis): boolean {
  const me = group.find((c) => c.id === id);
  if (!me || !cameRound || !me.keys.includes(key) || levelOf(key) !== topOf(me.keys)) return false;
  return cardCleared(group) && !dayToday(group, at);
}

/**
 * What one answer changes on the card (rules 2 to 5 and 8). `group` is how
 * the card stood before it. A spelling slip (rule 6) never comes here.
 */
export function takeAnswer(
  group: Climber[],
  id: string,
  key: string,
  right: boolean,
  at: Millis,
  cameRound: boolean = false,
): Changes {
  const out: Changes = {};
  const me = group.find((c) => c.id === id);
  if (!me || !me.keys.includes(key)) return out;
  const level = levelOf(key);
  const change = (c: Climber, k: string, what: Partial<ExerciseState>) => {
    const mine = (out[c.id] = out[c.id] || {});
    mine[k] = { ...mine[k], ...what };
  };
  const count = (c: Climber, lv: LevelTally) => {
    for (const k of c.keys) {
      if (levelOf(k) === lv.l && (c.states[k] || (c === me && k === key))) change(c, k, { lv });
    }
  };
  const was = tallyAt(me.keys, level, statesIn(me));

  if (right) {
    const need = was.need || needHere(group, level);
    const n = was.n + 1;
    const seen = was.seen.includes(key) ? was.seen : was.seen.concat([key]);
    count(me, { ...was, n, seen, miss: 0, need, ok: !!was.ok || n >= need, at });
    for (const c of group) {
      if (c === me) continue;
      const t = tallyAt(c.keys, level, statesIn(c));
      if (t.miss) count(c, { ...t, miss: 0, at });
    }
    if (countsAsDay(group, id, key, cameRound, at)) {
      change(me, key, { passes: Math.min(DAYS_TO_LEARN, daysMade(group) + 1), passAt: at });
    }
    return out;
  }

  /* Only the level the card is on counts a wrong answer: an easier question
     missed in another word's grid changes nothing. */
  if (standsOn(me) !== level) return out;
  const missed = group.filter((c) => c === me || tallyAt(c.keys, level, statesIn(c)).miss > 0);
  const running = 1 + group.reduce((n, c) => n + (tallyAt(c.keys, level, statesIn(c)).miss || 0), 0);
  if (running < MISSES_TO_GO_BACK) {
    count(me, { ...was, miss: (was.miss || 0) + 1, at });
    return out;
  }
  for (const c of missed) {
    const again: LevelTally = { l: level, n: 0, seen: [], miss: 0, ok: false, fell: true, at };
    count(c, again);
    const under = levelsOf(c.keys).filter((l) => l < level).slice(-LEVELS_TO_GO_BACK);
    const need = missed.length > 1 ? RIGHTS_PER_FORM : RIGHTS_PER_LEVEL;
    for (const l of under) count(c, { ...again, l, need });
  }
  for (const c of group) {
    for (const [k, s] of Object.entries(c.states)) {
      if (s && s.passes) change(c, k, { passes: 0, updated: at });
    }
  }
  return out;
}

/**
 * The reviews, once an answer has been written: `before` and `after` are
 * the card's forms either side of it.
 *
 * A form that has just finished its last level is first reviewed a day
 * later, on every question of that level. One still climbing keeps a gap of
 * a day at most, however often it is right: a gap left to grow while a
 * level waits on another form is months long by the time the card is
 * Cleared, and the two later days never come.
 */
export function setReviews(before: Climber[], after: Climber[], at: Millis, blank: () => ExerciseState): Changes {
  const out: Changes = {};
  for (const c of after) {
    if (!c.keys.length) continue;
    const was = before.find((x) => x.id === c.id);
    const level = workingLevel(c);
    const mine: Record<string, Partial<ExerciseState>> = {};
    if (level == null) {
      if (!was || workingLevel(was) == null) continue;
      const top = topOf(c.keys);
      const lv = tallyAt(c.keys, top, statesIn(c));
      for (const k of c.keys) {
        if (levelOf(k) !== top) continue;
        mine[k] = {
          ...(c.states[k] || blank()),
          phase: "review", step: 0, interval: FIRST_REVIEW_DAYS, due: at + FIRST_REVIEW_DAYS * DAY_MS, updated: at, lv,
        };
      }
    } else {
      for (const k of c.keys) {
        const s = c.states[k];
        if (levelOf(k) === level && s && s.interval > FIRST_REVIEW_DAYS) mine[k] = { interval: FIRST_REVIEW_DAYS };
      }
    }
    if (Object.keys(mine).length) out[c.id] = mine;
  }
  return out;
}

/**
 * When a question is due. On the level a form is still working on, it is
 * waiting now, whatever gap its record was left with, unless it is minutes
 * from coming back: levels are finished by answering, not by the calendar.
 */
export function dueWhile(climbing: boolean, s: ExerciseState, at: Millis): Millis {
  return climbing && s.phase === "review" && s.due > at ? at : s.due;
}

/* ---- "this was too easy" ---- */

/** Rule 11: a level counted as finished, for every part of it as well. */
export const levelGiven = (level: number, here: string[], at: Millis): LevelTally => ({
  l: level, n: RIGHTS_PER_LEVEL, seen: here.slice(), miss: 0, ok: true, given: true, at,
});

/** Whether today has already counted as one of a card's later days. */
export const dayToday = (group: Climber[], at: Millis): boolean => {
  const last = lastDay(group);
  return last > 0 && sameDay(last, at);
};

/** Rule 11, past the last level: the days made once this one is counted. */
export const dayGiven = (group: Climber[], at: Millis): number =>
  Math.min(DAYS_TO_LEARN, daysMade(group) + (dayToday(group, at) ? 0 : 1));

/* ---- what an answer is ---- */

/** Rule 6. Not where the answer was given up on, shown, or let through (rule 7). */
export function isSpellingSlip(a: {
  checked?: { ok?: boolean; reason?: string } | null;
  toldAnswer?: boolean;
  overridden?: boolean;
  skipped?: boolean;
}): boolean {
  return !!a.checked && !a.checked.ok && !a.toldAnswer && !a.overridden && !a.skipped &&
    SPELLING_SLIPS.includes(String(a.checked.reason || ""));
}
