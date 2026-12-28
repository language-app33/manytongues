/*
 * How a saved session's cards have come along: the record, and what its
 * Progress screen draws from it.
 *
 * The cards say where they stand now and nothing says where they stood
 * last month, so a day's standing is written down as it is reached: one
 * line a day for each saved session, and only on a day it changed. A day
 * with no line is a day like the one before it, which is how the chart
 * reads it. See DECISIONS.md, "A saved session's progress over time".
 *
 * Nothing here reads the clock or the cards: the caller passes both, so it
 * can all be tested on plain rows.
 */
import type { SavedDay, SavedHistory, SavedLog } from "./types.ts";

/** Where a session's cards stand, counted. */
export interface SavedCounts {
  learning: number;
  almost: number;
  learnt: number;
  /** The ring's percentage, in which a card part of the way counts in part. */
  pct: number;
}

export type ChartBy = "days" | "weeks" | "months";
export const CHART_BYS: ChartBy[] = ["days", "weeks", "months"];

/** How many columns each view has room for. */
export const SLOTS: Record<ChartBy, number> = { days: 14, weeks: 8, months: 6 };

export const cardsIn = (c: SavedCounts): number => c.learning + c.almost + c.learnt;

const countsOf = ([learning, almost, learnt, pct]: SavedDay): SavedCounts => ({ learning, almost, learnt, pct });

const daysOf = (h: SavedHistory | null | undefined): string[] => Object.keys((h && h.days) || {}).sort();

const sameCounts = (a: SavedCounts, b: SavedCounts) =>
  a.learning === b.learning && a.almost === b.almost && a.learnt === b.learnt && a.pct === b.pct;

/* ---------------- the record ---------------- */

/**
 * The record with today's standing in it, or null where there is nothing
 * new to write: the last line already says it.
 *
 * `seed` is another record of the same cards, for a key met for the first
 * time — see `savedKeyOf` in the app. Taken only where it was last of as
 * many cards.
 */
export function recordDay(
  log: SavedLog | undefined,
  key: string,
  day: string,
  counts: SavedCounts,
  at: number,
  seed: string = "",
): SavedLog | null {
  if (!cardsIn(counts)) return null;
  let had = (log || {})[key];
  if (!had && seed && log && log[seed]) {
    const last = daysOf(log[seed]).pop();
    if (last && cardsIn(countsOf(log[seed].days[last])) === cardsIn(counts)) had = log[seed];
  }
  const last = daysOf(had).pop();
  /* A clock put back must not write behind a later day. */
  if (last && last > day) return null;
  if (last && sameCounts(countsOf((had as SavedHistory).days[last]), counts) && (log || {})[key]) return null;
  const line: SavedDay = [counts.learning, counts.almost, counts.learnt, counts.pct, at];
  return {
    ...(log || {}),
    [key]: { since: (had && had.since) || 0, days: { ...((had && had.days) || {}), [day]: line } },
  };
}

/**
 * Begin again: every record, or one session's, emptied as of `at`.
 *
 * Emptied and dated rather than removed, or the next sync would hand back
 * what the server still holds.
 */
export function restartHistory(log: SavedLog | undefined, at: number, id: string = ""): SavedLog {
  const out: SavedLog = { ...(log || {}) };
  for (const key of Object.keys(out)) {
    if (!id || key === id || key.startsWith(`${id}|`)) out[key] = { since: at, days: {} };
  }
  return out;
}

/** Two devices' records: the later beginning wins, and a day both have is
    the one written last. */
export function mergeSavedLog(a: SavedLog | undefined, b: SavedLog | undefined): SavedLog {
  const out: SavedLog = {};
  for (const key of new Set([...Object.keys(a || {}), ...Object.keys(b || {})])) {
    const x = (a || {})[key];
    const y = (b || {})[key];
    if (!x || !y) {
      out[key] = x || y;
      continue;
    }
    const sx = x.since || 0;
    const sy = y.since || 0;
    if (sx !== sy) {
      out[key] = sx > sy ? x : y;
      continue;
    }
    const days: Record<string, SavedDay> = { ...y.days };
    for (const [day, line] of Object.entries(x.days || {})) {
      const other = days[day];
      const later = !other || line[4] > other[4] || (line[4] === other[4] && String(line) > String(other));
      if (later) days[day] = line;
    }
    out[key] = { since: sx, days };
  }
  return out;
}

/* ---------------- the chart ---------------- */

const noon = (day: string): Date => {
  const [y, m, d] = day.split("-").map(Number);
  return new Date(y, m - 1, d, 12);
};
const keyOf = (d: Date): string => {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const daysBefore = (day: string, n: number): string => {
  const d = noon(day);
  return keyOf(new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12));
};
/** Whole days from one day to a later one. */
export const daysBetween = (from: string, to: string): number =>
  Math.round((noon(to).getTime() - noon(from).getTime()) / 86400000);

/** The last day each column stands for, oldest first, ending today. */
function endsOf(by: ChartBy, today: string): string[] {
  const out: string[] = [];
  for (let back = SLOTS[by] - 1; back >= 0; back--) {
    if (by === "months") {
      const d = noon(today);
      /* Day 0 of the next month is the last of this one. */
      out.push(back ? keyOf(new Date(d.getFullYear(), d.getMonth() - back + 1, 0, 12)) : today);
    } else out.push(daysBefore(today, back * (by === "weeks" ? 7 : 1)));
  }
  return out;
}

export interface ChartColumn extends SavedCounts {
  /** The last day it stands for. */
  day: string;
  /** Cards the session gained since the column before. */
  added: number;
}

/**
 * The columns there is a history for, oldest first: where the cards stood
 * at the end of each day, week or month. Fewer than SLOTS while the history
 * is young, and the last is always now.
 */
export function chartColumns(h: SavedHistory | null | undefined, live: SavedCounts, by: ChartBy, today: string): ChartColumn[] {
  const days = daysOf(h).filter((d) => d < today);
  const out: ChartColumn[] = [];
  for (const end of endsOf(by, today)) {
    const at = end === today ? null : days.filter((d) => d <= end).pop();
    if (end !== today && !at) continue;
    const counts = at ? countsOf((h as SavedHistory).days[at]) : live;
    const before = out[out.length - 1];
    out.push({ ...counts, day: end, added: before ? Math.max(0, cardsIn(counts) - cardsIn(before)) : 0 });
  }
  return out;
}

/** Days until the history is two weeks old, then weeks, unless chosen. */
export function chartByFor(chosen: unknown, h: SavedHistory | null | undefined, today: string): ChartBy {
  if (CHART_BYS.includes(chosen as ChartBy)) return chosen as ChartBy;
  const first = daysOf(h)[0];
  return first && daysBetween(first, today) >= 14 ? "weeks" : "days";
}

/** What a flag on the chart is for, and the share of the cards that wins it. */
const MOMENTS: { label: string; won: (learnt: number, n: number) => boolean }[] = [
  { label: "First", won: (l) => l >= 1 },
  { label: "A quarter", won: (l, n) => l * 4 >= n },
  { label: "Half", won: (l, n) => l * 2 >= n },
  { label: "All", won: (l, n) => l >= n },
];

export interface ChartFlag {
  label: string;
  /** Which column it stands on. */
  col: number;
  /** Its row above the chart, so two close together do not overlap. */
  row: number;
  /** Written to the left of its line, at the chart's right end. */
  left: boolean;
}

/**
 * The big moments, on the columns they fell in. One is won the first time
 * it is reached and kept whatever happens after. One already behind the
 * session when its history starts has no day, and is not shown.
 */
export function chartFlags(h: SavedHistory | null | undefined, live: SavedCounts, by: ChartBy, today: string): ChartFlag[] {
  const cols = chartColumns(h, live, by, today);
  const days = daysOf(h).filter((d) => d < today).map((day) => ({ day, ...countsOf((h as SavedHistory).days[day]) }));
  const all = days.concat([{ day: today, ...live }]);
  if (all.length < 2) return [];
  const byCol = new Map<number, string>();
  for (const { label, won } of MOMENTS) {
    if (won(all[0].learnt, cardsIn(all[0]))) continue;
    const at = all.find((d) => won(d.learnt, cardsIn(d)));
    /* Before the first column drawn, it is off the chart. */
    if (!at || (cols[0].day > at.day && !startsOn(cols[0].day, at.day, by))) continue;
    /* Two in one column: the bigger one says both. */
    byCol.set(cols.findIndex((c) => c.day >= at.day), label);
  }
  const wide = by === "days" ? 3 : 2;
  const rows: [number, number][][] = [];
  return [...byCol].sort((a, b) => a[0] - b[0]).map(([col, label]) => {
    const left = col + wide > SLOTS[by];
    const span: [number, number] = left ? [col - wide + 1, col + 1] : [col, col + wide];
    let row = rows.findIndex((r) => r.every(([a, b]) => span[1] <= a || span[0] >= b));
    if (row < 0) row = rows.push([]) - 1;
    rows[row].push(span);
    return { label, col, row, left };
  });
}

/** Whether `day` falls inside the period a column ending on `end` covers. */
function startsOn(end: string, day: string, by: ChartBy): boolean {
  if (by === "days") return day === end;
  if (by === "weeks") return daysBetween(day, end) < 7;
  return day.slice(0, 7) === end.slice(0, 7);
}

/** "8 weeks ago", "Yesterday": how long since the history began. */
export function agoWords(days: number): string {
  if (days <= 1) return days < 1 ? "Today" : "Yesterday";
  if (days < 14) return `${days} days ago`;
  if (days < 61) return `${Math.floor(days / 7)} weeks ago`;
  if (days < 730) return `${Math.floor(days / 30.4)} months ago`;
  return `${Math.floor(days / 365)} years ago`;
}

/**
 * How far they have come, in a sentence and the half of it to stress. Said
 * against the day the history starts, and only where more is known now.
 */
export function comeSoFar(h: SavedHistory | null | undefined, live: SavedCounts, today: string): [string, string] {
  const first = daysOf(h)[0];
  const n = cardsIn(live);
  if (!live.learnt) return ["None of these are learnt yet. Each one takes a few days.", ""];
  if (first && first < today) {
    const was = (h as SavedHistory).days[first][2];
    if (live.learnt > was) {
      return [`${agoWords(daysBetween(first, today))} you knew ${was || "none"} of these.`, `Now you know ${live.learnt}.`];
    }
  }
  return ["", live.learnt >= n ? (n === 1 ? "You know this one." : `You know all ${n}.`) : `You know ${live.learnt} of these ${n}.`];
}

/** How often a word has to have been missed for learning it to be worth a line. */
export const HARD_WON = 3;

/** The learnt card missed most often on the way, or none. */
export function hardestWon<T extends { missed: number; learnt: boolean }>(cards: T[]): T | null {
  let best: T | null = null;
  for (const c of cards) if (c.learnt && c.missed >= HARD_WON && (!best || c.missed > best.missed)) best = c;
  return best;
}
