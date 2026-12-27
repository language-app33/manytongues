/*
 * The quick round (0.881, the owner's 6a): a minute of hearing words the
 * learner has Learnt and tapping what each means, as many as they can.
 *
 * Speed is trained on words already known and on nothing else: on a word
 * still being learnt, hurrying trains guessing. It moves no reviews and is
 * in no count but its own best. The deal is here, without the screen, so it
 * can be tested.
 */

export interface QuickWord {
  id: string;
  /** The meaning as it is shown on a tile. */
  en: string;
}
export interface QuickAsk<T extends QuickWord> {
  word: T;
  /** The meanings to choose from, the right one among them. */
  options: T[];
}

export const QUICK_MS = 60 * 1000;
export const QUICK_OPTIONS = 4;
/** Fewer words than this and the same few would come round and round. */
export const QUICK_WORDS = 8;
/** How many asked lately are not asked again yet. */
const LATELY = 5;

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** One word per meaning: two that mean the same could not be told apart. */
export function quickPool<T extends QuickWord>(words: T[]): T[] {
  const out: T[] = [];
  for (const w of words) if (w.en.trim() && !out.some((o) => same(o.en, w.en))) out.push(w);
  return out;
}

export function quickAsk<T extends QuickWord>(pool: T[], asked: string[], random: () => number = Math.random): QuickAsk<T> | null {
  if (pool.length < QUICK_OPTIONS) return null;
  const draw = (list: T[]): T => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
  const lately = asked.slice(-Math.min(LATELY, pool.length - 1));
  const word = draw(pool.filter((w) => !lately.includes(w.id)));
  const options = [word];
  while (options.length < QUICK_OPTIONS) options.push(draw(pool.filter((w) => !options.includes(w))));
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.min(i, Math.floor(random() * (i + 1)));
    [options[i], options[j]] = [options[j], options[i]];
  }
  return { word, options };
}
