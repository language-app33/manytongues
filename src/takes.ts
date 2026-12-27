/*
 * Which of a card's recordings is heard this time (0.875, the owner's 3a).
 *
 * A card may hold several: more than one person, or one person twice. A
 * question used to play the first of each speed and never the rest, so a
 * learner knew a word in one voice. Hearing it from several people is what
 * makes it recognisable from the next one, so they take turns, a person at
 * a time: a teacher who recorded it three times is still one voice of two.
 * Where nobody said who is speaking, each recording is its own voice.
 *
 * What comes back is at most one ordinary and one slow recording, the slow
 * one by the same person where there is one. `turn` is how many right
 * answers the card has had, so a question missed is asked again in the same
 * voice (see turnOf in the scheduler).
 */
type Take = { id: string; speed?: string };

export function takeTurns<T extends Take>(
  recs: T[],
  voices: Record<string, string> | null | undefined,
  turn: number,
): T[] {
  if (recs.length < 2) return recs;
  const who = (r: T) => (voices && voices[r.id]) || "";
  const slow = recs.filter((r) => r.speed === "slow");
  const regular = recs.filter((r) => r.speed !== "slow");
  const pickOf = (list: T[]): T | null => {
    if (!list.length) return null;
    const people: Map<string, T[]> = new Map();
    for (const r of list) {
      const name = who(r) || `:${r.id}`;
      people.set(name, (people.get(name) || []).concat([r]));
    }
    const groups = [...people.values()];
    const n = Math.max(0, Math.floor(turn) || 0);
    const own = groups[n % groups.length];
    return own[Math.floor(n / groups.length) % own.length];
  };
  const first = pickOf(regular);
  const same = first && who(first) ? slow.filter((r) => who(r) === who(first)) : [];
  const second = pickOf(same.length ? same : slow);
  return [first, second].filter((r): r is T => !!r);
}
