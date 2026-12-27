/*
 * Which letters of a verb's tense change from person to person (0.876, the
 * owner's 7c), so the table a learner is shown can colour them.
 *
 * Worked out from the forms themselves and nothing else, so it needs
 * nothing written by a teacher and holds in any language: the letters every
 * person shares, in order, are the verb; the rest are the person. In
 * بكتب، بتكتب، منكتب what is shared is كتب.
 *
 * Read over letters, not vowel marks: a letter is coloured with the marks
 * it carries, and a tense whose persons differ only in their marks colours
 * nothing. Nor does one whose persons share fewer than two letters (an
 * irregular verb), where colouring nearly everything would show nothing,
 * or one that is the same for everybody.
 */

const COMBINING = /^[\p{M}\u200c\u200d]$/u;

/** A text's letters, each with the marks written on it. */
export function lettersOf(text: string): string[] {
  const out: string[] = [];
  for (const ch of String(text || "")) {
    if (COMBINING.test(ch) && out.length) out[out.length - 1] += ch;
    else out.push(ch);
  }
  return out;
}
const baseOf = (letter: string) => [...letter][0].toLowerCase();

/* Where a stem sits in a word, in the fewest pieces and as early as that
   allows: the letters of its places, or null where it is not in it. */
function placed(stem: string[], word: string[]): number[] | null {
  let best: { at: number[]; runs: number } | null = null;
  const walk = (i: number, from: number, at: number[], runs: number) => {
    if (best && runs >= best.runs) return;
    if (i === stem.length) {
      best = { at, runs };
      return;
    }
    for (let j = from; j <= word.length - (stem.length - i); j++) {
      if (word[j] !== stem[i]) continue;
      walk(i + 1, j + 1, at.concat([j]), runs + (at.length && at[at.length - 1] === j - 1 ? 0 : 1));
    }
  };
  walk(0, 0, [], 0);
  return best ? (best as { at: number[] }).at : null;
}

/* Past this many letters in the shortest form there is nothing to gain
   from the search, and a phrase is not a verb. */
const LONGEST = 12;

/**
 * For each form, for each of its words (split at spaces, the spaces kept as
 * piecesOf keeps them), whether each letter changes. Null where there is
 * nothing worth showing.
 */
export function changingLetters(forms: string[]): boolean[][][] | null {
  const words = forms.map((f) => lettersOf(String(f || "").replace(/\s+/g, "")).map(baseOf));
  if (words.length < 2 || words.some((w) => !w.length)) return null;
  const shortest = words.reduce((a, b) => (b.length < a.length ? b : a));
  if (shortest.length > LONGEST) return null;
  let best: { places: number[][]; size: number; runs: number } | null = null;
  for (let bits = 1; bits < 1 << shortest.length; bits++) {
    const stem = shortest.filter((_, i) => bits & (1 << i));
    if (stem.length < 2 || (best && stem.length < best.size)) continue;
    const places: number[][] = [];
    for (const w of words) {
      const at = placed(stem, w);
      if (!at) break;
      places.push(at);
    }
    if (places.length < words.length) continue;
    const runs = places.reduce((n, at) => n + at.filter((p, i) => !i || at[i - 1] !== p - 1).length, 0);
    if (!best || stem.length > best.size || runs < best.runs) best = { places, size: stem.length, runs };
  }
  if (!best) return null;
  const found = best;
  if (words.every((w) => w.length === found.size)) return null;
  return forms.map((form, f) => {
    let n = 0;
    return String(form || "")
      .split(/(\s+)/)
      .filter((p) => p !== "")
      .map((piece) => (/^\s+$/.test(piece) ? [] : lettersOf(piece).map(() => !found.places[f].includes(n++))));
  });
}

const JOINER = "\u200d";

/**
 * A word cut into runs of letters that change and letters that do not.
 *
 * Where the language's letters join (`joins` in its pack), they are cut
 * with a joiner on both sides of the cut, since not every browser joins
 * across two differently coloured pieces and a verb in unjoined letters is
 * a verb nobody can read.
 */
export function colouredRuns(
  word: string,
  changes: boolean[],
  joins?: { notAfter: string; notBefore: string },
): { text: string; changes: boolean }[] {
  const runs: { text: string; changes: boolean }[] = [];
  lettersOf(word).forEach((letter, i) => {
    const on = !!changes[i];
    const last = runs[runs.length - 1];
    if (last && last.changes === on) {
      last.text += letter;
      return;
    }
    if (last) {
      const before = lettersOf(last.text).pop() || "";
      const met = !!joins && !joins.notAfter.includes([...before][0]) && !joins.notBefore.includes([...letter][0]);
      if (met) {
        last.text += JOINER;
        runs.push({ text: JOINER + letter, changes: on });
        return;
      }
    }
    runs.push({ text: letter, changes: on });
  });
  return runs;
}
