/*
 * How much of To do shows at once (0.752, the owner's 11b).
 *
 * To do on Teaching's Home lists everything waiting on the teacher. Past
 * three things it starts to push the courses off the first screen, so the
 * first three show and the rest wait behind one "Show N more" row, which
 * shows them all. Kept apart from the screen so the rule can be tested on
 * plain lists.
 */

/** How many rows To do shows before "Show N more". */
export const TODO_FIRST = 3;

/** The rows To do shows: the first three, or every one once opened. */
export function todoShown<T>(items: T[], all: boolean): T[] {
  return all ? items : items.slice(0, TODO_FIRST);
}

/** How many rows wait behind "Show N more"; 0 when there is no such row. */
export function todoHidden(items: unknown[], all: boolean): number {
  return all ? 0 : Math.max(0, items.length - TODO_FIRST);
}
