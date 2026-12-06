/*
 * The words a teacher began teaching from a module's untaught suggestion
 * (0.824, the owner's 3a and 4a): Make a card or Add your card was tapped,
 * and the word's two new sentences are not all written yet. Kept on this
 * device, by module, so the word stays in the suggestion with its steps
 * ticked once its card is in the module, until those sentences are
 * written. A convenience of the screen, never data: losing it only takes
 * the word out of the suggestion early.
 */

export interface Followed {
  word: string;
  /** The sentences the word was found in when it was begun: they do not
      count as written for it. */
  from: string[];
}

const KEY = "mt-following:";

export function followingOf(moduleId: string): Followed[] {
  try {
    const got = JSON.parse(localStorage.getItem(KEY + moduleId) || "[]");
    return Array.isArray(got)
      ? got.filter((x) => x && typeof x.word === "string" && Array.isArray(x.from))
        .map((x) => ({ word: x.word, from: x.from.map(String) }))
      : [];
  } catch {
    return [];
  }
}

function keep(moduleId: string, list: Followed[]): void {
  try {
    if (list.length) localStorage.setItem(KEY + moduleId, JSON.stringify(list));
    else localStorage.removeItem(KEY + moduleId);
  } catch {
    /* Not kept: the word leaves the suggestion once its card is made. */
  }
}

/** Begin a word, or take in more sentences it was found in. */
export function follow(moduleId: string, word: string, from: string[]): void {
  const list = followingOf(moduleId);
  const had = list.find((x) => x.word === word);
  if (had) had.from = [...new Set(had.from.concat(from))];
  else list.push({ word, from: [...new Set(from)] });
  keep(moduleId, list);
}

/** Keep only the words still wanted: still untaught, or still short of
    their sentences. Says whether anything went. */
export function keepFollowing(moduleId: string, wanted: (word: string) => boolean): boolean {
  const list = followingOf(moduleId);
  const left = list.filter((x) => wanted(x.word));
  if (left.length === list.length) return false;
  keep(moduleId, left);
  return true;
}
