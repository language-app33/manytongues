/*
 * First steps on Home (0.789): a short list of what gets a new teacher's
 * class going, the first already done — the owner's 4a, 11a, 12a and 3d.
 * Pure, so its rules can be tested without a screen; what is kept, and
 * when the list shows, are decided here.
 *
 * Kept on the device, one value per account and space (see `keyOf`), with
 * the handle inside so that another person signing in starts afresh.
 */

/** What the device remembers about the list. */
export type Kept = {
  handle: string;
  /** The list has been shown here at least once. */
  seen?: boolean;
  /** Row 2 was already done the first time it was shown: a colleague filled the course. */
  filledAtFirst?: boolean;
  /** A question of Try it as a student was answered. */
  tried?: boolean;
  /** The invite link or code was shared or copied. */
  invited?: boolean;
  /** Hidden with "Hide". */
  hidden?: boolean;
  /** The day all four were first done, as YYYY-MM-DD. */
  finishedOn?: string;
};

export const KEPT_PREFIX = "arabic-trainer:first-steps:";
export const keyOf = (org: string, trial = ""): string => `${KEPT_PREFIX}${org || "main"}${trial}`;

/** A kept value read back: only the signed-in person's. */
export function readKept(raw: string | null, handle: string): Kept {
  const fresh: Kept = { handle };
  if (!raw || !handle) return fresh;
  try {
    const v = JSON.parse(raw);
    if (!v || typeof v !== "object" || v.handle !== handle) return fresh;
    const out: Kept = { handle };
    for (const k of ["seen", "filledAtFirst", "tried", "invited", "hidden"] as const) if (v[k] === true) out[k] = true;
    if (typeof v.finishedOn === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.finishedOn)) out.finishedOn = v.finishedOn;
    return out;
  } catch {
    /* Cut short, or not ours: as if nothing were kept. */
    return fresh;
  }
}

/*
 * Whether a course already has a class (0.790): at least CLASS_SIZE
 * students, not counting any of the course's teachers — a teacher on
 * their own student list, or one or two test accounts, is not a class yet.
 */
export const CLASS_SIZE = 3;
export const hasClass = (students: string[] | undefined, teachers: string[] | undefined): boolean => {
  const teaching = new Set(teachers || []);
  return (students || []).filter((h) => h && !teaching.has(h)).length >= CLASS_SIZE;
};

/** The four rows: which are done, how many, what row 2 says, and whether row 3 can be opened. */
export function stepsFor({ kept, hasReachingCards }: { kept: Kept; hasReachingCards: boolean }): {
  done: [boolean, boolean, boolean, boolean];
  count: number;
  label2: string;
  step3Open: boolean;
} {
  const done: [boolean, boolean, boolean, boolean] = [true, hasReachingCards, !!kept.tried, !!kept.invited];
  return {
    done,
    count: done.filter(Boolean).length,
    label2: kept.filledAtFirst ? "Look at what's in your course" : "Add your first cards",
    step3Open: hasReachingCards,
  };
}

/*
 * What Home shows: the list, the one line that says it is all done (for
 * the rest of the day it was finished), or nothing.
 *
 * Not without a course. Shown on its own unless hidden, finished on an
 * earlier day, or any course already has a class (see hasClass) — which is what keeps
 * it from an established teacher on a new device. "Show first steps"
 * (`forced`) shows the list whatever, ticks and all.
 */
export function shows({ kept, hasCourse, anyCourseHasStudents, forced, today, allDone }: {
  kept: Kept;
  hasCourse: boolean;
  anyCourseHasStudents: boolean;
  forced: boolean;
  today: string;
  allDone: boolean;
}): "list" | "done-line" | "none" {
  if (!hasCourse) return "none";
  if (forced) return "list";
  if (kept.hidden) return "none";
  if (kept.finishedOn) return kept.finishedOn === today ? "done-line" : "none";
  if (allDone) return "done-line";
  if (anyCourseHasStudents && !kept.seen) return "none";
  return "list";
}

/** A day as YYYY-MM-DD, in the device's own time. */
export const dayOf = (t: Date): string =>
  `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, "0")}-${String(t.getDate()).padStart(2, "0")}`;
