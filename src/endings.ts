/*
 * The endings word set (0.851).
 *
 * Arabic writes "my book" as one word, كتابي, and the same endings carry a
 * preposition: عندي is *I have*. Those endings are a thing to learn of
 * their own — ـي is *my, me* on every noun — and the attached table had
 * them only as forms of each word, so a learner met كتابي, بيتي and أختي
 * as three unrelated words.
 *
 * So a teacher writes the endings once, as cards of their own — ـي, ـك,
 * ـها — and picks some words (five, one of them ending in ة) to practise
 * them on. A learner who has the set meets the endings first ("See the
 * pattern", "Read the forms" on a chosen word), learns what each means,
 * then practises "Whose is it?" and "Change the owner" on the chosen
 * words, the singular endings first and the plural ones once those are
 * learnt.
 *
 * An ending is learnt when its own card is learnt and it has been answered
 * right, at level 3 or above, on two different words — or on as many as
 * have it written, where fewer than two do.
 *
 * Pure, importing only what reads a schedule key, so the trainer, the
 * teaching screens and a test all read the same answers.
 */
import type { Lang, VerbPerson, VerbSpec } from "./types.ts";
import { attachedOf, levelOf, typeOf } from "./languages.ts";
import { colOf, isCell, ownerOf, personsOf, rowIdsOf } from "./verbs.ts";
import { subFormsOf } from "./cards.ts";

type Rec = Record<string, any>;

const str = (x: unknown): string => (typeof x === "string" ? x : x == null ? "" : String(x));

/** Whether a card is one of the endings: an ending's own card, ـي. */
export const isEndingCard = (card: Rec | null | undefined): boolean =>
  !!card && str(card.category) === "ending" && !!str(card.person);

/** Whether a language has the endings word set: its attached table is one. */
export const hasEndingsSet = (lang: Lang | null | undefined): boolean => !!(attachedOf(lang) && attachedOf(lang)!.wordSet);

/** Whether a table is a word set of endings — Arabic's attached table. */
export const isEndingsTable = (spec: VerbSpec | null | undefined): boolean => !!(spec && spec.wordSet);

/** Whether a card is one a teacher chose to practise the endings on. */
export const practisesEndings = (card: Rec | null | undefined): boolean => !!card && card.withEndings === true;

/** The columns that open second: the plural endings. */
export const laterOf = (spec: VerbSpec | null | undefined): Set<string> =>
  new Set((spec && Array.isArray(spec.later) ? spec.later : []).map(str));

/** Whether a column is one of the plural endings, which open second. */
export const isLater = (spec: VerbSpec | null | undefined, col: string): boolean => laterOf(spec).has(str(col));

/** A card's own word's cells in the table — not the plural's. */
export function ownCells(card: unknown, spec: VerbSpec | null | undefined): Rec[] {
  const rows = rowIdsOf(spec);
  return subFormsOf(card).filter((f) => isCell(f) && rows.has(str((f as Rec).row)) && !ownerOf(f)) as Rec[];
}

/*
 * Two lists (0.852). Hebrew puts different endings on a plural noun —
 * ספרי "my book", ספריי "my books" — so its set has a second list of
 * ending cards for plural nouns, practised on the tables of the chosen
 * words' plural forms. An ending card of that list says so in its
 * `person`: the column with "pl_" in front ("pl_me"). Arabic, whose
 * plural takes the same endings, has one list as before.
 */
export const PLURAL_LIST = "pl_";

/** Which list an ending card or slot key is on. */
export const onPluralList = (person: unknown): boolean => str(person).startsWith(PLURAL_LIST);

/** The column an ending card is for, with its list taken off: "me". */
export const endingColOf = (person: unknown): string =>
  onPluralList(person) ? str(person).slice(PLURAL_LIST.length) : str(person);

/** Whether a table's set has the second list, for plural nouns. */
export const hasPluralList = (spec: VerbSpec | null | undefined): boolean => !!(spec && spec.plurals);

/** One row of the Endings screen: a column, on one of the lists. */
export type EndingSlot = { key: string; person: VerbPerson; plural: boolean };

/** Every row of the set: each column, and again for plural nouns where there is that list. */
export function endingSlotsOf(spec: VerbSpec | null | undefined): EndingSlot[] {
  const persons = personsOf(spec);
  const one = persons.map((person) => ({ key: person.id, person, plural: false }));
  if (!hasPluralList(spec)) return one;
  return one.concat(persons.map((person) => ({ key: `${PLURAL_LIST}${person.id}`, person, plural: true })));
}

/** A card's plural form, where it has one: the form whose number is plural. */
export function pluralFormOf(card: unknown): Rec | null {
  return (subFormsOf(card).find((f) => !isCell(f) && str((f as Rec).number) === "plural") as Rec) || null;
}

/** Whether a cell is on the plural-noun list: on the table of a plural form, in a set with that list. */
export function onPluralTable(card: unknown, cell: unknown, spec: VerbSpec | null | undefined): boolean {
  if (!hasPluralList(spec)) return false;
  const of = ownerOf(cell);
  if (!of) return false;
  const form = subFormsOf(card).find((f) => str((f as Rec).id) === of) as Rec | undefined;
  return !!form && str(form.number) === "plural";
}

/** A word's cells on one list: its own word's, or its plural form's. */
export function listCells(card: unknown, spec: VerbSpec | null | undefined, plural: boolean): Rec[] {
  if (!plural) return ownCells(card, spec);
  const form = hasPluralList(spec) ? pluralFormOf(card) : null;
  if (!form) return [];
  const rows = rowIdsOf(spec);
  return subFormsOf(card).filter((f) => isCell(f) && rows.has(str((f as Rec).row)) && ownerOf(f) === str(form.id)) as Rec[];
}

/**
 * Whether a card has every ending written that is shown now, on its own
 * word — and, where the set has a list for plural nouns and the word has a
 * plural form, on that too: the word can be practised with endings.
 */
export function endingsWritten(card: unknown, spec: VerbSpec | null | undefined): boolean {
  const cols = personsOf(spec).map((p) => p.id);
  if (!cols.length) return false;
  const full = (cells: Rec[]) => cols.every((c) => cells.some((cell) => colOf(cell) === c && str(cell.ar).trim()));
  if (!full(ownCells(card, spec))) return false;
  return !hasPluralList(spec) || !pluralFormOf(card) || full(listCells(card, spec, true));
}

/** A state's history says it was once answered right. */
const everRight = (st: Rec | null | undefined): boolean =>
  !!st && ((Number(st.right) || 0) > 0 || (Array.isArray(st.hist) && st.hist.includes(1)));

/**
 * Whether a form has been answered right on a question of level 3 or
 * above — writing it, changing the owner — and not only recognised.
 */
export function rightAtThree(states: Record<string, Rec> | null | undefined): boolean {
  return Object.entries(states || {}).some(([key, st]) => levelOf(key) >= 3 && everRight(st));
}

/**
 * Whether an ending is learnt (decision 18): its own card learnt, and
 * answered right at level 3 or above on two different chosen words — or
 * on as many as have it written, where fewer do (decision 25).
 *
 * `cells` are the chosen words' own cells in this ending's column, each
 * with the card it is on (`card`) and its states (`s`).
 */
export function endingLearnt({ learntCard, cells }: {
  learntCard: boolean;
  cells: { card: string; ar?: string; s?: Record<string, Rec> | null }[];
}): boolean {
  if (!learntCard) return false;
  const written = new Set(cells.filter((c) => str(c.ar).trim()).map((c) => c.card));
  const right = new Set(cells.filter((c) => str(c.ar).trim() && rightAtThree(c.s)).map((c) => c.card));
  return right.size >= Math.min(2, written.size);
}

/**
 * Whether the plural endings open (decision 17): every singular ending
 * card there is is learnt. With none, they are open.
 */
export function pluralOpen(singular: { learnt: boolean }[]): boolean {
  return singular.every((e) => e.learnt);
}

/** Whether a chosen word's endings have been seen as a pattern once. */
export function firstLookSeen(cells: { s?: Record<string, Rec> | null }[]): boolean {
  return cells.some((c) => {
    return Object.entries(c.s || {}).some(([key, st]) => typeOf(key) === "vpattern" && !!st && (Number(st.right) || 0) > 0);
  });
}

/**
 * The order the chosen words' endings are met in (decision 19): from word
 * to word, least seen first — each next one in the column met on fewest
 * words so far, and on the word with the fewest met so far. With words A,
 * B, C and endings x, y: A·x, B·y, C·x, A·y, B·x, C·y.
 *
 * `met` says whether a cell has been met already; those keep their place
 * and count. Returns the cells not yet met, in the order to meet them.
 */
export function introOrder<T extends { id: string; card: string; col: string }>(
  cells: T[],
  met: (cell: T) => boolean = () => false,
): T[] {
  const byCol = new Map<string, number>();
  const byCard = new Map<string, number>();
  const bump = (m: Map<string, number>, k: string) => m.set(k, (m.get(k) || 0) + 1);
  for (const c of cells) {
    if (!met(c)) continue;
    bump(byCol, c.col);
    bump(byCard, c.card);
  }
  const cardOrder = [...new Set(cells.map((c) => c.card))];
  const colOrder = [...new Set(cells.map((c) => c.col))];
  const left = cells.filter((c) => !met(c));
  const out: T[] = [];
  /* The word whose turn it is: round the words in order, each taking the
     ending fewest words have had so far. */
  let at = 0;
  while (left.length) {
    let best = -1;
    let bestKey: number[] = [];
    for (let i = 0; i < left.length; i++) {
      const c = left[i];
      const turn = (cardOrder.indexOf(c.card) - at + cardOrder.length) % cardOrder.length;
      const key = [byCard.get(c.card) || 0, turn, byCol.get(c.col) || 0, colOrder.indexOf(c.col)];
      if (best < 0 || key.some((v, k) => v !== bestKey[k]) && lessThan(key, bestKey)) {
        best = i;
        bestKey = key;
      }
    }
    const [next] = left.splice(best, 1);
    out.push(next);
    bump(byCol, next.col);
    bump(byCard, next.card);
    at = (cardOrder.indexOf(next.card) + 1) % cardOrder.length;
  }
  return out;
}

function lessThan(a: number[], b: number[]): boolean {
  for (let i = 0; i < a.length; i++) {
    if (a[i] !== b[i]) return a[i] < b[i];
  }
  return false;
}

/**
 * Whether a word ends in the letter its endings change — ة, which turns
 * to ت before an ending (مدرسة, مدرستي). Read off its letters, marks left
 * out. False where the table names no such letter.
 */
export function endsInChange(word: unknown, spec: VerbSpec | null | undefined): boolean {
  const letter = spec && spec.changes ? String(spec.changes) : "";
  if (!letter) return false;
  const bare = str(word).normalize("NFD").replace(/\p{Mn}/gu, "").trim();
  return bare.endsWith(letter.normalize("NFD"));
}

/** The meaning an ending card reads as by default: "my, me" — or "her" once. */
export function endingMeaning(person: { label?: string; owns?: string } | null | undefined): string {
  if (!person) return "";
  const owns = str(person.owns).trim();
  const label = str(person.label).trim();
  if (!owns || owns === label) return label;
  return `${owns}, ${label}`;
}
