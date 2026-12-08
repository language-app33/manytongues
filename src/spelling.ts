/*
 * Where a spelling went wrong.
 *
 * "Not quite" and the right answer underneath is a true thing to say and a
 * poor thing to learn from: a learner who writes *recieve* for *receive*
 * is told the word is wrong and left to find the letter themselves — and
 * on a script they are still learning to read, that is most of the work
 * and the part they are least able to do. One letter is wrong. Saying
 * which one is the whole difference between a correction and a verdict.
 *
 * So: the two words lined up against each other, letter by letter, and
 * what came back is runs of text — the ones that match and the ones that
 * do not — for the answer they wrote and for the one they were after. The
 * screen paints them; this decides where the marks go.
 *
 * **What counts as a letter is the language's answer and not this
 * module's.** A caller hands in `letter`, which folds one character the
 * way that language's marking folds it: the same fold the check itself
 * uses to decide whether two spellings are the same word. Two characters
 * are the same letter when they fold the same, and a character that folds
 * to nothing — a harakat, a tone mark, a space, a comma — is not a letter
 * to get wrong and is carried along with the letter it sits on. That is
 * what keeps the marks from contradicting the verdict: a word marked
 * right for its letters and wrong for its marks has no letter highlighted
 * here, and the verdict line that already says so is left to say it.
 *
 * A module of its own, with no imports, for the reason variables.ts and
 * grade.ts are: it decides what a learner is shown about their own
 * mistake, so it is somewhere a test can reach and somewhere nothing can
 * reach back into.
 */

/**
 * A stretch of one of the two answers, and whether it is a mistake.
 *
 * On what the learner wrote, `wrong` means a letter that is not in the
 * answer — one they put where it does not belong, or one too many. On the
 * answer itself it means a letter they did not write. The two are the same
 * fact told from the two sides, which is why they come back together.
 */
export interface Run {
  text: string;
  wrong?: boolean;
  /**
   * Where letters of the answer were left out, on what the learner wrote:
   * a run standing in the place the missing letters belong, whose text is
   * those letters, bare of harakat, for the screen to draw faintly in
   * place (0.834). Only ever on `yours` — the answer underneath is shown
   * clean (0.811), so a letter left out has to be pointed at in the
   * learner's own word or it is pointed at nowhere.
   */
  gap?: boolean;
}

/** The two answers, marked — and whether there is anything marked at all. */
export interface Spelling {
  /** What the learner wrote, with the letters that do not belong marked,
      and a gap where letters of the answer are missing. */
  yours: Run[];
  /** The answer, with the letters they did not write marked. */
  theirs: Run[];
  /** Whether either side has a mark on it. */
  wrong: boolean;
}

/** One character, folded as the language's marking folds it. */
export type Letter = (ch: string) => string;

/**
 * The letters of a string, each with where it came from.
 *
 * By the original character rather than by the folded one: what is drawn
 * is what the learner typed, so a character is the atom however many the
 * language folds it into or out of. A character that folds to nothing is
 * not a letter and is left out of the lining-up altogether.
 */
function lettersOf(s: string, letter: Letter): { keys: string[]; at: number[] } {
  const keys: string[] = [];
  const at: number[] = [];
  for (let i = 0; i < s.length; i++) {
    const folded = letter(s[i]);
    if (!folded) continue;
    keys.push(folded);
    at.push(i);
  }
  return { keys, at };
}

/*
 * Which letters of each side do not answer to one on the other.
 *
 * The ordinary edit distance, kept as a table so the path can be walked
 * back out of it: the distance alone says a word is one letter out, and
 * what is wanted here is *which* letter. Words are words, so the table is
 * small enough that nothing cleverer earns its keep.
 *
 * The walk prefers the diagonal, which is what makes *recieve* read as two
 * letters written the wrong way round rather than as two missing and two
 * too many — the same number of edits, and the first is what happened.
 */
function misses(
  a: string[],
  b: string[],
): { aBad: boolean[]; bBad: boolean[]; gaps: Map<number, number[]>; cost: number } {
  const n = a.length;
  const m = b.length;
  const d: number[][] = [];
  for (let i = 0; i <= n; i++) {
    d[i] = new Array(m + 1).fill(0);
    d[i][0] = i;
  }
  for (let j = 0; j <= m; j++) d[0][j] = j;
  for (let i = 1; i <= n; i++) {
    for (let j = 1; j <= m; j++) {
      d[i][j] = Math.min(
        d[i - 1][j] + 1,
        d[i][j - 1] + 1,
        d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
    }
  }
  const aBad = new Array(n).fill(false);
  const bBad = new Array(m).fill(false);
  /* Before which of their letters something of the answer is missing (n
     for after the last), and the letters of the answer missing there, in
     the answer's order. */
  const gaps = new Map<number, number[]>();
  let i = n;
  let j = m;
  while (i > 0 || j > 0) {
    if (i > 0 && j > 0 && d[i][j] === d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)) {
      /* The same letter in both, or one written in place of another. */
      if (a[i - 1] !== b[j - 1]) {
        aBad[i - 1] = true;
        bBad[j - 1] = true;
      }
      i -= 1;
      j -= 1;
    } else if (i > 0 && d[i][j] === d[i - 1][j] + 1) {
      /* A letter they wrote that the answer has not got. */
      aBad[i - 1] = true;
      i -= 1;
    } else {
      /* A letter of the answer they did not write. Walked backwards, so
         each one met at a place goes in front of those already there. */
      bBad[j - 1] = true;
      gaps.set(i, [j - 1, ...(gaps.get(i) || [])]);
      j -= 1;
    }
  }
  return { aBad, bBad, gaps, cost: d[n][m] };
}

/**
 * How many letters a spelling is out — the edit distance, and nothing
 * about where.
 *
 * The count of marks is not this number and cannot stand in for it: a
 * letter written in place of another marks both sides and is one mistake,
 * a letter too many marks one side and is also one mistake. Anything
 * deciding *how wrong* a word is has to ask the distance itself.
 *
 * Infinity where there is nothing to compare, so a caller can treat "no
 * answer" and "miles out" alike without a special case.
 */
export function spellDistance(
  given: string,
  expected: string | string[],
  letter?: Letter | null,
): number {
  const wrote = String(given == null ? "" : given);
  const forms = (Array.isArray(expected) ? expected : [expected])
    .map((f) => String(f == null ? "" : f))
    .filter((f) => f.trim());
  if (!letter || !wrote.trim() || !forms.length) return Infinity;
  const mine = lettersOf(wrote, letter);
  return forms.reduce(
    (best, form) => Math.min(best, misses(mine.keys, lettersOf(form, letter).keys).cost),
    Infinity,
  );
}

/**
 * How long a word has to be before one letter out is read as a slip.
 *
 * Four. On a three-letter word one letter is a third of it, and the
 * script this app is mostly used for is full of three-letter words that
 * are one letter apart and mean different things — a rule that forgave
 * those would be forgiving the learner for writing a word they did not
 * mean. Measured in the language's own letters, so the harakat a learner
 * did or did not write neither lengthens a word nor shortens it.
 *
 * Measured on the **answer** and not on what was typed. The two come
 * apart in exactly the case this rule is most for: a letter left out of a
 * four-letter word leaves three on the screen, and asking the typed word
 * to be four letters long would throw out one of the three things a typo
 * is.
 */
export const TYPO_MIN_LETTERS = 4;

/**
 * Whether a wrong answer is one letter out of a word long enough for that
 * to be a slip of the finger.
 *
 * It is the whole of the leniency, and it is deliberately narrow. One
 * letter wrong, one missing or one too many — the three things a typo
 * is — on an answer of at least four letters, and the app gives the
 * learner the benefit of the doubt: the question is asked again rather
 * than counted as a miss. Two letters out is not a typo, and on a short
 * word one letter is a different word.
 *
 * Judged against the spelling the learner came closest to, as the marking
 * is — and the length is that same spelling's. A card accepting a long
 * word and a short one, whose learner writes something a letter off the
 * short one, is not handed the long one's length to clear the bar with.
 *
 * It says nothing about what the app does next; that is `submit` in the
 * trainer, which is also where the reason it matters is written down.
 */
export function typoed(
  given: string,
  expected: string | string[],
  letter?: Letter | null,
): boolean {
  const wrote = String(given == null ? "" : given);
  const forms = (Array.isArray(expected) ? expected : [expected])
    .map((f) => String(f == null ? "" : f))
    .filter((f) => f.trim());
  if (!letter || !wrote.trim() || !forms.length) return false;
  const mine = lettersOf(wrote, letter);
  return forms.some((form) => {
    const want = lettersOf(form, letter);
    return (
      want.keys.length >= TYPO_MIN_LETTERS && misses(mine.keys, want.keys).cost === 1
    );
  });
}

/*
 * One side, as the stretches a screen can paint.
 *
 * Walked over the original string and not over the letters, because every
 * character has to come back out — a word drawn without its harakat, or
 * without the space in the middle of it, is not the word the learner
 * wrote. A character that is not a letter takes the mark of the letter it
 * follows, which is what puts a fatha on the wrong letter inside the same
 * highlight rather than in a gap of its own; a space takes no mark,
 * because the run either side of it is a different word.
 */
function runsOf(
  s: string,
  at: number[],
  bad: boolean[],
  gapAt: Map<number, string> = new Map(),
): Run[] {
  const mark = new Map<number, boolean>();
  at.forEach((where, k) => mark.set(where, !!bad[k]));
  const out: Run[] = [];
  let last = false;
  for (let i = 0; i <= s.length; i++) {
    if (gapAt.has(i)) {
      out.push({ text: gapAt.get(i) || "", gap: true });
      last = false;
    }
    if (i === s.length) break;
    const ch = s[i];
    let wrong: boolean;
    if (mark.has(i)) {
      wrong = !!mark.get(i);
      last = wrong;
    } else if (/\s/.test(ch)) {
      wrong = false;
      last = false;
    } else {
      wrong = last;
    }
    const tail = out[out.length - 1];
    if (tail && !tail.gap && !!tail.wrong === wrong) tail.text += ch;
    else out.push(wrong ? { text: ch, wrong: true } : { text: ch });
  }
  return out;
}

/*
 * Where, in the string they wrote, each gap is drawn, and the letters of
 * the answer that go in it.
 *
 * A gap falls between two of their letters, and the place between them is
 * not one character: the harakat on the first belong to it, and there may
 * be a space. The gap goes after the harakat, always. Across a space it
 * goes where the missing letter stood in the answer — at the start of the
 * next word if the answer's word began with it, at the end of this one if
 * it did not — so a dropped last letter is not drawn on the next word.
 */
function gapPlaces(
  wrote: string,
  at: number[],
  gaps: Map<number, number[]>,
  form: string,
  wantAt: number[],
  letter: Letter,
): Map<number, string> {
  const places = new Map<number, string>();
  /* Only the letters: the learner is being shown what they left out, and a
     harakat they were not asked for would be one more thing in the slot. */
  const lettersFor = (js: number[]) => js.map((j) => form[wantAt[j]]).join("");
  const startsWord = (j: number) => {
    let p = wantAt[j] - 1;
    while (p >= 0 && !/\s/.test(form[p]) && !letter(form[p])) p -= 1;
    return p < 0 || /\s/.test(form[p]);
  };
  for (const [i, js] of gaps) {
    const j = js[0];
    if (i === 0) {
      places.set(0, lettersFor(js));
      continue;
    }
    const next = i < at.length ? at[i] : wrote.length;
    let p = at[i - 1] + 1;
    while (p < next && !/\s/.test(wrote[p])) p += 1;
    places.set(p < next && startsWord(j) ? next : p, lettersFor(js));
  }
  return places;
}

/*
 * Whether a wrong answer is the word spelt wrong, rather than another word.
 *
 * More than half the letters have to line up, counted against the longer
 * of the two — so a short answer padded with letters that do not belong
 * cannot clear the bar on the few that do, and a word with a letter left
 * out is measured against the answer it fell short of. Half exactly is
 * not enough: two letters wrong in four is as much another word as the
 * same word.
 *
 * An answer with no letters in it at all is not one either. There is
 * nothing of theirs to point at, and since the answer underneath is shown
 * clean (0.811) there is nowhere left to say "all of these are missing"
 * that "wrong" has not said already.
 */
function misspelt(wrote: number, want: number, bad: boolean[]): boolean {
  if (!wrote) return false;
  const kept = bad.filter((b) => !b).length;
  return kept * 2 > Math.max(wrote, want);
}

/** Nothing to line up: one side, whole, and no marks on it. */
const plain = (given: string, expected: string): Spelling => ({
  yours: given ? [{ text: given }] : [],
  theirs: expected ? [{ text: expected }] : [],
  wrong: false,
});

/**
 * What the learner wrote and what they were after, lined up letter by
 * letter.
 *
 * `expected` may be several accepted spellings, in which case the one they
 * came closest to is the one marked against: a card taking two words for
 * *book* should answer "you were reaching for this one, and here is the
 * letter", not hold up whichever spelling the teacher happened to type
 * first. Fewest mistakes wins, and the first of the accepted spellings
 * settles a tie, because it is the one the teacher put first.
 *
 * Comes back with nothing marked where there is nothing to say, which is
 * four cases and each of them matters:
 *
 *   * an empty answer, and a language that declares no fold;
 *   * two spellings that differ in nothing this language counts as a
 *     letter — a right answer marked down for its harakat or its tones,
 *     where the verdict already has a sentence and a highlighted letter
 *     would contradict it;
 *   * and a miss so wide that it is not the answer spelt wrong but another
 *     word — which is anything where half the letters or fewer line up.
 *     That is a word they did not know rather than a word they misspelt,
 *     and painting most of it says nothing "wrong" has not said already;
 *     worse, it says "nearly" about *school* written for *car* because the
 *     two happen to end in the same letter.
 */
export function spellRuns(
  given: string,
  expected: string | string[],
  letter?: Letter | null,
): Spelling {
  const wrote = String(given == null ? "" : given);
  const forms = (Array.isArray(expected) ? expected : [expected])
    .map((f) => String(f == null ? "" : f))
    .filter((f) => f.trim());
  const answer = forms[0] || "";
  if (!letter || !wrote.trim() || !forms.length) return plain(wrote, answer);

  const mine = lettersOf(wrote, letter);
  let best: Spelling | null = null;
  let fewest = Infinity;
  for (const form of forms) {
    const want = lettersOf(form, letter);
    const { aBad, bBad, gaps } = misses(mine.keys, want.keys);
    const count =
      aBad.filter(Boolean).length + bBad.filter(Boolean).length;
    if (count >= fewest) continue;
    fewest = count;
    best =
      count > 0 && !misspelt(mine.keys.length, want.keys.length, aBad)
        ? plain(wrote, form)
        : {
            yours: runsOf(wrote, mine.at, aBad, gapPlaces(wrote, mine.at, gaps, form, want.at, letter)),
            theirs: runsOf(form, want.at, bBad),
            wrong: count > 0,
          };
    if (!count) break;
  }
  return best || plain(wrote, answer);
}
