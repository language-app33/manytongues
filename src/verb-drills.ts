/*
 * The practices of one tense of a verb, as a whole.
 *
 * Every other question holds up one form and asks about it, so a verb was
 * thirty unrelated words to a learner: nothing ever showed a tense laid out
 * by person, or put the forms that look alike side by side. These do. The
 * language's verb table says which of them it offers (`practices`), each
 * is an exercise in the ordinary table marked `verbDrill`, and each is
 * scheduled on every form of the tense like any other question.
 *
 * Pure, and about one card at a time: the trainer hands in the card a cell
 * belongs to, because availableTypes is handed a form and a tense is a
 * fact about the card it is on.
 *
 * Nothing here colours or divides a form. The table is the pattern; what
 * changes from person to person is for the learner to see.
 */

import type { Form, Lang, VerbPerson, VerbSpec, VerbTense } from "./types.ts";
import { EX, tablesOf, typeOf, verbOf } from "./languages.ts";
import { ALT_SEP, SHOWN_SEP, splitAlternatives } from "./answers.ts";
import { fitCase } from "./variables.ts";
import { onPluralTable } from "./endings.ts";
import { colOf, isCell, isCitation, ownerOf, personAt, personsOf, pronounPersonsOf, rowIdsOf, rowOf, tableOf } from "./verbs.ts";

/** Whether a schedule key is one of the verb practices. */
export const isVerbDrill = (key: string | null | undefined): boolean => {
  const spec = key ? EX[typeOf(key)] : null;
  return !!(spec && spec.verbDrill);
};

/** Whether it is asked of the whole tense at once, marking every form in it. */
export const isRowDrill = (key: string | null | undefined): boolean => {
  const spec = key ? EX[typeOf(key)] : null;
  return !!(spec && spec.verbDrill === "row");
};

/**
 * The table a cell sits in, where that table offers verb practices.
 *
 * Read off the row, which is what tells one table from another. Null for
 * anything that is not a cell of the card's own table, and for a table
 * whose language declares no practices.
 */
export function drillTable(lang: Lang | null | undefined, cell: unknown): VerbSpec | null {
  if (!lang || !isCell(cell)) return null;
  const row = rowOf(cell);
  const spec =
    Object.values(tablesOf(lang)).find(
      (s) => !!s && Array.isArray(s.practices) && s.practices.length > 0 && rowIdsOf(s).has(row),
    ) || null;
  /* A form's own table is practised only where the set has a list for
     plural nouns (0.852): Hebrew's ספריי, on the plural's table. Which
     form it is on is the card's to say — see drillFits. */
  if (spec && ownerOf(cell) && !spec.plurals) return null;
  return spec;
}

/** One person of a tense and the form the teacher wrote for them. */
export interface TensePlace {
  person: VerbPerson;
  form: Form;
}

/** One tense of one verb: its persons in the language's order, filled ones only. */
export interface Tense {
  tense: VerbTense;
  places: TensePlace[];
}

const written = (form: Form | null | undefined): boolean => !!form && !!String(form.ar || "").trim();

/**
 * The tense a cell belongs to, as the screens lay it out.
 *
 * Every person the teacher filled in, in the order the language lists
 * them — including the cell a dictionary cites, which belongs on the
 * screen with its tense even though it is not asked these questions.
 */
export function tenseOf(card: unknown, spec: VerbSpec | null | undefined, row: string, of = ""): Tense | null {
  if (!spec) return null;
  const cells = tableOf(card, spec, of).filter((c) => c.row === row && written(c.form));
  if (!cells.length) return null;
  return {
    tense: cells[0].tense,
    places: cells.map((c) => ({ person: c.person, form: c.form as Form })),
  };
}

/**
 * A form as its letters, the way the language counts them.
 *
 * Two forms that differ only in what the language's marking forgives —
 * Arabic's harakat — are one form to a learner looking at them, and asking
 * which person is "يكتب" between two persons written that way is asking
 * nothing. Without a fold of its own, the form as written.
 */
export function lettersOf(text: unknown, lang: Lang | null | undefined): string {
  const s = String(text || "").trim();
  const fold = lang && lang.letter;
  if (!fold) return s;
  return Array.from(s)
    .map((ch) => fold(ch, {}))
    .join("");
}

/** Whether two forms read the same, by the language's letters. */
export const sameLetters = (a: Form | null | undefined, b: Form | null | undefined, lang: Lang | null | undefined): boolean =>
  !!a && !!b && lettersOf(a.ar, lang) === lettersOf(b.ar, lang);

/*
 * A form's letters each with the marks written on it — harakat, niqqud —
 * in the order they stand. A mark is a combining character; a letter is
 * anything else the language's fold keeps. Null where the language has no
 * fold to count letters by.
 */
function markedLetters(text: unknown, lang: Lang | null | undefined): Set<string>[] | null {
  const fold = lang && lang.letter;
  if (!fold) return null;
  const out: Set<string>[] = [];
  for (const ch of Array.from(String(text || "").trim().normalize("NFD"))) {
    if (/\p{Mn}/u.test(ch)) {
      if (out.length) out[out.length - 1].add(ch);
    } else {
      for (let n = fold(ch, {}).length; n > 0; n--) out.push(new Set());
    }
  }
  return out;
}

/**
 * Whether a form could be the one on the screen, marks and all: the same
 * letters, and no letter marked one way in one and another way in the
 * other. عندِك is not عندَك — the kasra says *you (f)*, and a learner
 * reported being marked wrong for reading it (0.605). A mark one of them
 * leaves off is no disagreement: a form written bare could be either, and
 * a shadda with its vowel is still the shadda.
 */
export function readsAs(a: Form | null | undefined, b: Form | null | undefined, lang: Lang | null | undefined): boolean {
  if (!sameLetters(a, b, lang)) return false;
  const x = markedLetters(a && a.ar, lang);
  const y = markedLetters(b && b.ar, lang);
  if (!x || !y || x.length !== y.length) return true;
  const within = (s: Set<string>, t: Set<string>) => [...s].every((m) => t.has(m));
  return x.every((m, i) => !m.size || !y[i].size || within(m, y[i]) || within(y[i], m));
}

/**
 * Whether a cell can be asked this verb practice.
 *
 * Its language has to offer it on this table, and the tense has to give
 * the question something to be about: two persons at least, and — for the
 * questions that tell forms apart — two forms that are not the same
 * letters. The cell a dictionary cites is left out: it is the word on the
 * front of the card and is met before its tense opens, so a question about
 * its whole tense would be the next tense shown early.
 */
export function drillFits(
  card: unknown,
  cell: Form,
  type: string,
  lang: Lang | null | undefined,
  /* Where the tense is held as a skill, the cited cell is one of its
     persons like any other and is asked them too — see tense-skills.ts. */
  citedToo = false,
): boolean {
  const spec = EX[typeOf(type)];
  if (!spec || !spec.verbDrill) return true;
  const table = drillTable(lang, cell);
  if (!table || !(table.practices || []).includes(typeOf(type))) return false;
  /* A table that is a word set — Arabic's endings — is practised only on
     the words a teacher chose for it (0.851): see endings.ts. */
  if (table.wordSet && !(card && (card as { withEndings?: unknown }).withEndings === true)) return false;
  /* A form's own table only on a plural form, on a set with that list. */
  if (ownerOf(cell) && !onPluralTable(card, cell, table)) return false;
  if (isCitation(table, cell) && !citedToo) return false;
  const tense = tenseOf(card, table, rowOf(cell), ownerOf(cell));
  if (!tense || tense.places.length < 2) return false;
  if (!tense.places.some((p) => p.form.id === cell.id)) return false;
  const others = tense.places.filter((p) => p.form.id !== cell.id);
  /* Something in the tense that is not this form's letters: a person to
     choose wrongly, a tile that is not the answer, a person to change to. */
  return others.some((p) => !sameLetters(p.form, cell, lang));
}

/**
 * The persons a "who is it?" question offers.
 *
 * Every person whose form reads the same as the one asked is right —
 * بتكتب is *you (m)* and *she* — and since 0.586 the learner ticks every
 * one of them (the owner's call, on a learner's report that ساكن took "I"
 * alone as the answer). So all of them are always offered, however many
 * there are, and the wrong ones fill the rest: at least one, so that
 * ticking everything is never right, and otherwise up to `wanted` in all.
 * The wrong ones are the persons whose forms are nearest in spelling, so
 * what is asked is the difference that is easy to miss.
 */
export function whoChoices(
  tense: Tense,
  asked: Form,
  lang: Lang | null | undefined,
  distance: (a: string, b: string) => number,
  wanted: number,
): { right: VerbPerson[]; wrong: VerbPerson[] } {
  const mine = lettersOf(asked.ar, lang);
  /* Read marks and all, so a person the marks on the screen rule out is a
     wrong answer — and, spelt with the same letters, the nearest of them. */
  const right = tense.places.filter((p) => readsAs(p.form, asked, lang)).map((p) => p.person);
  const wrong = tense.places
    .filter((p) => !readsAs(p.form, asked, lang))
    .map((p, i) => ({ p, d: distance(lettersOf(p.form.ar, lang), mine), i }))
    .sort((a, b) => a.d - b.d || a.i - b.i)
    .map((x) => x.p.person);
  return { right, wrong: wrong.slice(0, Math.max(1, wanted - right.length)) };
}

/**
 * Whether the person chosen is one of the right ones for the form asked:
 * their form in this tense reads the same, marks and all — see readsAs.
 */
export function whoIsRight(tense: Tense, asked: Form, personId: string, lang: Lang | null | undefined): boolean {
  const place = tense.places.find((p) => p.person.id === personId);
  return !!place && readsAs(place.form, asked, lang);
}

/**
 * Whether the persons ticked are exactly the right ones: every person the
 * form could be, and nobody it could not. One right person left unticked
 * is a miss, as is one wrong person ticked — the question is the whole
 * set, and the instruction says so.
 */
export function whoAllRight(tense: Tense, asked: Form, personIds: string[], lang: Lang | null | undefined): boolean {
  const chosen = new Set(personIds);
  if (!chosen.size) return false;
  return tense.places.every((p) => chosen.has(p.person.id) === readsAs(p.form, asked, lang));
}

/** How the persons ticked travel as one answer: their labels, in the tense's order. */
export const WHO_JOIN = " · ";

/* English verbs said for *he* or *she* whose plain form is not the word
   less its -s. */
const PLAIN_VERB: Record<string, string> = { has: "have", does: "do", goes: "go" };
/* Words ending in -s that are not a verb said for *he* or *she*. */
const NOT_THIRD = new Set(["is", "was", "always", "sometimes", "yes", "less", "this", "his", "its", "us", "as", "plus", "news"]);

/*
 * An English verb said for *he* or *she* in its plain form: "lives" is
 * "live", "has" is "have", "watches" is "watch". Anything else as it is.
 */
function plainVerb(word: string): string {
  const low = word.toLowerCase();
  let out = "";
  if (PLAIN_VERB[low]) out = PLAIN_VERB[low];
  else if (NOT_THIRD.has(low) || !/^[a-z]+s$/.test(low) || /(ss|us|is)$/.test(low)) return word;
  else if (/ies$/.test(low) && low.length > 4) out = low.slice(0, -3) + "y";
  else if (/(ch|sh|x|z|ss|o)es$/.test(low)) out = low.slice(0, -2);
  else out = low.slice(0, -1);
  return word[0] === word[0].toUpperCase() ? out[0].toUpperCase() + out.slice(1) : out;
}

/* A meaning the teacher started with its person, with the table's bracket
   put in where theirs left it out: "you do" under *you (f)* is "you (f)
   do". One about a different person, or with a bracket already, is left as
   they wrote it. */
function withBracket(text: string, rest: string, who: string): string {
  if (rest.startsWith("(")) return text;
  const words = text.split(/\s+/);
  const head = words.slice(0, words.length - rest.split(/\s+/).length).join(" ");
  const bare = who.replace(/\(.*?\)/g, "").trim().toLowerCase();
  return head.toLowerCase().replace(/[,:]$/, "") === bare ? `${who} ${rest}` : text;
}

/**
 * What a form means with who it is about on the front, for the tense laid
 * out with the English on one side (0.652). The teacher's own meaning where
 * it already starts with a person
 * — "she ate" — and otherwise the person put in front of it, so "ate" on
 * the *she* column reads "she ate" and nothing ever reads "she she ate".
 * The person alone where there is no meaning. A teacher's "You do" keeps
 * its words and gains the bracket it left out, or the rows for a man and for
 * a woman read the same (0.916).
 *
 * A form's meaning is often typed to be read on its own, "Like", and put
 * behind the person as it stood it read "I Like" (reported, 0.821). So
 * its first word goes small behind the person, as it would in a sentence;
 * an abbreviation keeps its capitals — see fitCase.
 *
 * Where a form means two things the person is said once: "I like · love".
 */
export function meaningWithWho(en: unknown, person: VerbPerson, persons: VerbPerson[]): string {
  const [text = "", ...others] = splitAlternatives(String(en || "")).map((s) => s.trim()).filter(Boolean);
  if (others.length) {
    return [meaningWithWho(text, person, persons)]
      .concat(others.map((o) => {
        const [first, ...rest] = withoutWho(o, persons).split(/\s+/);
        return [fitCase(first, false, false), ...rest].join(" ");
      }))
      .join(SHOWN_SEP);
  }
  const who = String((person && person.label) || "").trim();
  if (!text) return who;
  if (!who) return text;
  const bare = withoutWho(text, persons);
  if (bare !== text) return /\(/.test(who) ? withBracket(text, bare, who) : text;
  const [first, ...rest] = text.split(/\s+/);
  return [who, fitCase(first, false, false), ...rest].join(" ");
}

/**
 * What one form of a verb means, said with its person: "can" in the
 * *you (f)* column is "you (f) can", "like" under *I* is "I like".
 *
 * A form's meaning is mostly typed bare, "Can", because the table it sits
 * in already says who. Out of the table — four meanings to choose from —
 * that was lost: بتقدري was offered as "Can" beside "Likes" and "Like",
 * which quietly disagreed about who they meant (reported, 0.829). So the
 * person goes in front, under the name the card's own table gives it, and
 * keeps its brackets wherever the table has them: English has one *you*
 * for the man, the woman and several people, and a bracket is what tells
 * them apart on a tile. A meaning the teacher already started with the
 * person keeps the teacher's words, with the bracket put in where it was
 * left out ("you can" → "you (f) can"); a verb said for *he* that sits
 * under anyone else is said for them ("likes" under *I* is "I like").
 *
 * Every meaning of the form, where it has several. Anything that is not a
 * cell of a verb table — a word, a noun's forms, the pronouns on the end
 * of a word — comes back as it was written.
 */
export function meaningOfCell(unit: Form | null | undefined, card: unknown, lang: Lang | null | undefined): string {
  const en = String((unit && unit.en) || "");
  if (!en.trim() || !isCell(unit)) return en;
  const spec = verbOf(lang);
  if (!spec || !rowIdsOf(spec).has(rowOf(unit))) return en;
  const person = personAt(card, spec, rowOf(unit), colOf(unit));
  const who = String((person && person.label) || "").trim();
  if (!who) return en;
  const persons = personsOf(spec);
  const bare = who.replace(/\(.*?\)/g, "").trim().toLowerCase();
  const third = ["he", "she", "it"].includes(bare);
  return splitAlternatives(en)
    .map((one) => {
      if (!one) return one;
      const rest = withoutWho(one, persons);
      if (rest !== one) return withBracket(one, rest, who);
      const [first, ...more] = one.split(/\s+/);
      const verb = third ? first : plainVerb(first);
      return [who, fitCase(verb, false, false), ...more].join(" ");
    })
    .join(ALT_SEP);
}

function withoutWho(en: unknown, persons: VerbPerson[]): string {
  const text = String(en || "").trim();
  if (!text) return "";
  const subjects = new Set(["i", "you", "he", "she", "it", "we", "they", "y'all", "you all"]);
  for (const p of persons) {
    const label = String(p.label || "").replace(/\(.*?\)/g, "").trim().toLowerCase();
    if (label) subjects.add(label);
  }
  const words = text.split(/\s+/);
  for (const n of [2, 1]) {
    if (words.length <= n) continue;
    const head = words.slice(0, n).join(" ").toLowerCase().replace(/[,:]$/, "");
    if (subjects.has(head)) return words.slice(n).join(" ");
  }
  return text;
}

/**
 * Every person of a tense against the tile put beside them.
 *
 * Right where the tile reads exactly as the teacher wrote that person's
 * form — so two tiles spelt the same are each right in either place. An
 * empty place is a miss.
 */
export function rowMarks(tense: Tense, placed: Record<string, string>): { form: Form; right: boolean }[] {
  return tense.places.map((p) => ({
    form: p.form,
    right: String(placed[p.person.id] || "").trim() !== "" && String(placed[p.person.id]).trim() === String(p.form.ar || "").trim(),
  }));
}

/**
 * The form a "change the person" question starts from.
 *
 * Another person of the same tense whose form is not the same letters —
 * a cue reading like the answer would make the question copying — and of
 * those, the one the learner has got furthest with, so it is a form they
 * know. `rank` says how far that is; ties go to the seed, so the cue moves
 * between askings rather than being the same person for ever.
 */
export function shiftCue(
  tense: Tense,
  asked: Form,
  lang: Lang | null | undefined,
  rank: (form: Form) => number,
  seed: number,
): TensePlace | null {
  const pool = tense.places.filter((p) => p.form.id !== asked.id && !sameLetters(p.form, asked, lang));
  if (!pool.length) return null;
  const best = Math.max(...pool.map((p) => rank(p.form)));
  const top = pool.filter((p) => rank(p.form) === best);
  return top[Math.abs(Math.floor(seed)) % top.length];
}

/** The person a cell is, in its tense. */
export const placeOf = (tense: Tense | null, cell: Form | null | undefined): TensePlace | null =>
  (tense && cell && tense.places.find((p) => p.form.id === cell.id)) || null;

/** The column a form sits in, for the screens that name it. */
export const personIdOf = (cell: unknown): string => colOf(cell);

/**
 * A verb practice's words, as a table asks it: a table may name the
 * practice its own way — the endings' "Whose is it?" for "Who is it?" —
 * and keeps the rest of the exercise as it is. The exercise itself where
 * the table names nothing for it.
 */
export function drillWording<T extends Record<string, any> | null>(spec: T, table: VerbSpec | null | undefined, type: string): T {
  const words = spec && table && table.drillWords ? table.drillWords[typeOf(type)] : null;
  if (!spec || !words) return spec;
  const out: Record<string, any> = { ...spec };
  for (const k of ["label", "instruction", "question"] as const) if (words[k]) out[k] = words[k];
  return out as T;
}

/*
 * "Who is it?" (0.852, the owner's 29a; heard since 0.853): the practice
 * of its own a pronoun gets, on a card the Pronouns screen wrote — a
 * pronoun that is a column of the verb table, in Arabic and Hebrew.
 */
export function asksWhoItIs(card: unknown, lang: Lang | null | undefined): boolean {
  const c = card as { category?: unknown; person?: unknown } | null | undefined;
  if (!c || String(c.category || "") !== "pronoun" || !c.person) return false;
  return pronounPersonsOf(verbOf(lang)).some((p) => p.id === String(c.person));
}
