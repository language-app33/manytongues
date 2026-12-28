/*
 * Saying words out loud (0.880, the owner's 4a).
 *
 * Nothing in the app asked a learner to speak. Now a session has a word or
 * two to say: the meaning is shown, the learner says it, hears the
 * recording and judges themselves. No microphone, so it works in any
 * dialect and sends nothing anywhere.
 *
 * It is practice and nothing more: people judge themselves kindly, so no
 * schedule moves on it, no level and no pass. That is also why it is not
 * among a card's exercises (TYPES): a card's ladder, its standing and its
 * offers never hear of it. It is added to a session already dealt, on top
 * of its length, the way a scene's read-through is.
 *
 * Pure: which cards may be said is the caller's to say.
 */
import { cardsIn } from "./session-layout.ts";
import type { Question } from "./types.ts";

export const SAY_KEY = "sayit";
/** One for every this many questions, and never more than SAY_MOST. */
export const SAY_EVERY = 10;
export const SAY_MOST = 3;
/** Questions between a word being on the screen and its being said, at least. */
export const SAY_GAP = 3;

/**
 * The session with its words to say put in.
 *
 * Each is said some questions after the last one about it: soon enough to
 * have been met today, far enough on that it has to be recalled, and never
 * before one, since saying it plays the answer. A word whose questions run
 * to the end of the session is left out rather than said on their heels.
 */
export function withSpeaking(
  list: Question[],
  sayable: (q: Question) => boolean,
  random: () => number = Math.random,
): Question[] {
  const most = Math.min(SAY_MOST, Math.floor(list.length / SAY_EVERY));
  if (most < 1) return list;
  const lastOf: Map<string, number> = new Map();
  list.forEach((q, i) => {
    for (const id of cardsIn(q)) lastOf.set(id, i);
  });
  const able = list
    .map((q, i) => ({ q, i }))
    .filter(({ q, i }) => lastOf.get(q.id) === i && i + 1 + SAY_GAP <= list.length && sayable(q))
    .map((x) => ({ ...x, r: random() }))
    .sort((a, b) => a.r - b.r);
  /* Where each would be said, in order, or null where they do not all fit
     before the session ends: not on the heels of the last one either. */
  const placed = (picks: typeof able) => {
    const out: { q: Question; at: number }[] = [];
    let last = -SAY_GAP;
    for (const { q, i } of picks.slice().sort((a, b) => a.i - b.i)) {
      last = Math.max(i + 1 + SAY_GAP, last + SAY_GAP);
      if (last > list.length) return null;
      out.push({ q, at: last });
    }
    return out;
  };
  /* Taken in the order drawn, passing over one that would not fit beside
     those already taken: two drawn near the end used to leave the session
     a word short while an earlier one was free. */
  let picks: typeof able = [];
  for (const one of able) {
    if (picks.length >= most) break;
    if (placed(picks.concat([one]))) picks = picks.concat([one]);
  }
  const out = list.slice();
  (placed(picks) || []).forEach(({ q, at }, put) => {
    out.splice(at + put, 0, { id: q.id, subId: q.subId || null, type: SAY_KEY });
  });
  return out;
}
