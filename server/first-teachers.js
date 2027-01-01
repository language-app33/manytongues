/*
 * The homepage's promise (0.950): "Free forever for the first 100 teachers
 * and their students." Who they are, and when the promise comes down.
 *
 * Nobody is given a number. A space is one of the first when its teacher
 * opened it while the line was up, which is every space they opened but
 * those marked `late`, and has confirmed their email. So a teacher who
 * read the promise has it even if others confirmed before them, and spaces
 * opened before this release count with no work to do. Ones the App admin
 * made don't count.
 *
 * A space deleted before the hundredth gives its place back. Once there
 * have been a hundred it is over for good, whoever leaves.
 */
export const FIRST = 100;
const OVER = "first-teachers-over";

/** @param {any} org */
export const isFirst = (org) => !!org && !!org.selfMade && !org.late && !org.unconfirmed;

/** Once over it stays over, so it is then read no more. */
let over = false;

/** @param {ReturnType<typeof import("./store.js").getStore>} store @returns {Promise<boolean>} */
export async function firstOver(store) {
  if (!over) over = !!(await store.get(OVER, { type: "text" }));
  return over;
}

/** After one more has confirmed. @param {ReturnType<typeof import("./store.js").getStore>} store @param {any[]} orgs  every space */
export async function noteFirst(store, orgs) {
  if (orgs.filter(isFirst).length < FIRST) return;
  await store.set(OVER, JSON.stringify({ at: Date.now() }));
  over = true;
}

/**
 * A public page as it reads now. In site/parts, what goes when the promise
 * does is between two comments, and what takes its place is in the second:
 *   <!--first-->…<!--then …-->
 * @param {string} html @param {boolean} isOver
 */
export const withPromise = (html, isOver) =>
  html.replace(/<!--first-->([\s\S]*?)<!--then ?([\s\S]*?)-->/g, (_, now, then) => (isOver ? then : now));
