/*
 * What an exercise says about the form it wants (0.911).
 *
 * The owner's rule: a note only where the learner could not otherwise know
 * which word is wanted, naming only what the question leaves open — be it
 * English, a picture or a recording — and never repeating what can already
 * be seen or heard. Too often it was missing where it was needed and there
 * where it was not.
 *
 * So everything here asks one thing: which of the card's other forms could
 * still be meant? A form left open has the same English and is written
 * another way; on a question answered by choosing, it is also on offer; in
 * a gap, the sentence around it has not settled the matter.
 *
 * Nothing here knows a language: a pack's own table says who a verb's
 * columns are, and a form's grammar is what the card holds.
 */

import type { Lang } from "./types.ts";
import { splitAlternatives } from "./answers.ts";
import { ENGLISH_SUBJECT, sameWord, subjectOf } from "./dropped-pronoun.ts";
import { formsOf } from "./cards.ts";
import { bareWords } from "./meanings.ts";
import {
  askLabel, contextTokens, holdsKind, isVerbCell, normEn, plainWordOf, spelledGrammar, spelledPerson, unsaidOfPerson, verbOf,
} from "./languages.ts";
import { colOf, isCell, personAt, rowOf } from "./verbs.ts";
import { linesSayTraits, saidToPerson } from "./variables.ts";
import { listenerOf, traitsOf, type Held } from "./said-to.ts";

type Unit = Record<string, any>;

const spelt = (u: Unit) => String(u.ar || "").trim();

/** Whether two forms share a meaning, as the learner reads it. */
export const sameEnglish = (a: Unit, b: Unit): boolean => {
  const of = (u: Unit) => splitAlternatives(String(u.en || "")).map(normEn).filter(Boolean);
  const mine = of(a);
  return of(b).some((m) => mine.includes(m));
};

/** The card's other forms its English does not tell this one from. */
export const alikeIn = (unit: Unit, card: unknown): Unit[] =>
  (formsOf(card) as Unit[]).filter((k) => k && k.id !== unit.id && !!spelt(k) && spelt(k) !== spelt(unit) && sameEnglish(unit, k));

/**
 * What a form is called beside the ones it could be taken for: "masculine"
 * for كلب beside كلبة, and not "masculine singular" because the card also
 * has "Dogs". Its whole name where those alone give it none.
 */
export function labelAmong(unit: Unit, open: Unit[], card: unknown, lang: Lang): string {
  const whole = askLabel(unit, card, lang);
  if (!whole || isCell(unit)) return whole;
  return spelledGrammar(unit, open, lang, holdsKind(card)) || whole;
}

/* Whether one spelling is the other's feminine, by the letters alone:
   حبيبة beside حبيب, حبيبتي beside حبيبي. */
function feminineOf(fem: string, masc: string, lang: Lang): boolean {
  const how = lang.feminine;
  const bare = (w: string) => bareWords(w).join(" ");
  const [f, m] = [bare(fem), bare(masc)];
  if (!how || !f || !m) return false;
  if (f === m + how.last) return true;
  return how.endings.some((end) => m.length > end.length && m.endsWith(end) && f === m.slice(0, -end.length) + how.before + end);
}

/**
 * The gender a question asks for, where the word's other gender is on
 * *another* card with the same meaning (0.927): "masculine" for حبيبي
 * beside a card for حبيبتي, both "My dear". A learner's forms are often on
 * cards of their own, and the question then said "More than one answer for
 * this — not حبيبتي", which gives a riddle where a word would do.
 *
 * Read off what the cards say; then off the same word on the other card,
 * where only that one says it; then off the spelling, where neither does.
 * "" where the genders are the same or not known — two different words for
 * one meaning, which is what "not …" is for. So are two things that only
 * happen to differ in gender, as two words for *car* do: "feminine" there
 * is grammar to recall and not which word is wanted.
 */
export function genderAmong(unit: Unit, card: unknown, others: { unit: Unit; card: unknown }[], lang: Lang): string {
  const words = (u: Unit) => splitAlternatives(String(u.ar || "")).filter(Boolean);
  const plain = (u: Unit) => words(u).map((w) => bareWords(w).join(" "));
  const same = (a: Unit, b: Unit) => plain(a).some((w) => plain(b).includes(w));
  const pairs = (fem: Unit, masc: Unit) => words(fem).some((f) => words(masc).some((m) => feminineOf(f, m, lang)));
  const all = [{ unit, card }, ...others];
  const genderOf = (me: { unit: Unit; card: unknown }): string => {
    const own = traitsOf(me.unit, me.card, lang).gender;
    if (own) return own;
    const twin = all.find((o) => o !== me && same(o.unit, me.unit) && !!traitsOf(o.unit, o.card, lang).gender);
    if (twin) return traitsOf(twin.unit, twin.card, lang).gender;
    if (all.some((o) => pairs(me.unit, o.unit))) return "feminine";
    return all.some((o) => pairs(o.unit, me.unit)) ? "masculine" : "";
  };
  const mine = genderOf(all[0]);
  if (!mine) return "";
  const thing = (c: unknown) => {
    const human = String(((formsOf(c) as Unit[])[0] || {}).human || "");
    return (c as Unit).category === "noun" && human !== "person" && human !== "animal";
  };
  const oneWord = (o: { unit: Unit; card: unknown }) =>
    pairs(o.unit, unit) || pairs(unit, o.unit) ||
    words(o.unit).flatMap(bareWords).some((w) => words(unit).flatMap(bareWords).includes(w)) ||
    !(thing(card) && thing(o.card));
  const open = all.slice(1).find((o) => {
    const its = same(o.unit, unit) ? "" : genderOf(o);
    return !!its && its !== mine && oneWord(o);
  });
  return open ? spelledGrammar({ gender: mine }, [{ gender: genderOf(open) }], lang) : "";
}

/**
 * What another card says about which form is wanted (0.962).
 *
 * The same word can be on two of the learner's cards: سخن on its own, and
 * beside شوب on a card for "Hot". Asked from the first, the second's other
 * form is the same card's as far as the learner can see, and "not شوب" sets
 * the two forms up as rivals. So that card is asked what it calls the word:
 * `note` is its name for the form, and where it has none nothing tells the
 * two apart, so its other forms are `twins`, as right as the one asked.
 *
 * And a form said to somebody — عندِك alone on a card — is told by who that
 * is from the same English said to somebody else on another.
 */
export function formAmong(unit: Unit, card: unknown, others: { unit: Unit; card: unknown }[], lang: Lang): { note: string; twins: Unit[] } {
  const words = (u: Unit) => splitAlternatives(String(u.ar || "")).map((w) => w.trim()).filter(Boolean);
  const mine = words(unit);
  const same = (u: Unit) => words(u).some((w) => mine.includes(w));
  const twins: Unit[] = [];
  for (const o of others) {
    if (!same(o.unit)) continue;
    const open = alikeIn(o.unit, o.card).filter((k) => !same(k));
    if (!open.length) continue;
    const label = labelAmong(o.unit, open, o.card, lang);
    if (label) return { note: personNote(label, o.unit), twins: [] };
    twins.push(...open);
  }
  if (twins.length) return { note: "", twins };
  const said = saidToPerson(colOf(unit));
  const elsewhere = others.map((o) => o.unit).filter((u) => saidToPerson(colOf(u)) && saidToPerson(colOf(u)) !== said);
  if (!said || !elsewhere.length) return { note: "", twins: [] };
  /* Named as it would be with them all on one card. */
  return { note: personNote(askLabel(unit, { ...(card as Unit), forms: [unit, ...elsewhere] }, lang), unit), twins: [] };
}

/** "Your name: you (masculine)" is said as a sentence says it: "Said to a
    man". Only where the name spells the *you* out. */
export function personNote(label: string, unit: Unit | null | undefined): string {
  const line = saidToPerson(colOf(unit));
  return line ? label.replace(/^you \([^)]*\)$/, line) : label;
}

/**
 * The forms a sentence could still be taken for once "Said to a woman" is
 * under it (0.918). وين ساكن and وين ساكنة are one sentence said to a man
 * and to a woman, so that line settles which, and "feminine" over it said
 * the same thing again. A form said to the same person is still open: a
 * man's and a woman's "I love you", both said to a woman.
 *
 * `linesOf` is what the other form would say in its place. Where nothing
 * can be read off it, the line has settled the matter if it already says
 * this form's own gender and count.
 */
export function openBesideSaid({ unit, others, said, linesOf, card, lang }: {
  unit: Unit;
  others: Unit[];
  /** The lines on the screen with it. */
  said: string[];
  linesOf: (form: Unit) => string[];
  card: unknown;
  lang: Lang;
}): Unit[] {
  if (!said.length || !others.length) return others;
  const mine = traitsOf(unit, card, lang);
  return others.filter((k) => {
    const theirs = linesOf(k);
    if (theirs.length) return said.every((line) => theirs.includes(line));
    const its = traitsOf(k, card, lang);
    return !linesSayTraits(said, mine) || (its.gender === mine.gender && its.plural === mine.plural);
  });
}

/* Words that could each be who a gap's sentence is about. */
const PEOPLE = /\b(?:i|you|we|they|me|us|my|your|our)\b/i;

/** A sentence with a word taken out of it. */
export interface Around {
  /** The whole sentence, the word in it. */
  ar: string;
  en: string;
}

/* The sentence's words up to the gap and after it. */
function split(around: Around, word: string, lang: Lang): { before: string[]; rest: string } {
  const tokens = contextTokens(around.ar, lang);
  const at = tokens.findIndex((t) => sameWord(lang, t, word));
  if (at < 0) return { before: [], rest: around.ar.replace(/\p{M}/gu, "") };
  /* Without its vowels: إنتَ and إنتِ are told apart by a mark the learner
     may not be shown, so the pronoun alone settles nothing in a gap. */
  return { before: tokens.slice(0, at), rest: tokens.filter((_, i) => i !== at).join(" ").replace(/\p{M}/gu, "") };
}

/**
 * Whether the sentence around a gap already says which gender is wanted:
 * by *he* or *she*, by who it is said to, or by a word before the gap whose
 * gender is on a card — البنت in "The girl is ____". Where it cannot tell,
 * it says no, and the note stays.
 */
export function settledAround(unit: Unit, card: unknown, around: Around, lang: Lang, held: Held): boolean {
  const mine = traitsOf(unit, card, lang);
  const { before, rest } = split(around, spelt(unit), lang);
  const en = splitAlternatives(around.en)[0] || "";
  const listener = listenerOf({ ar: rest, en, lang, ...held, describes: [] });
  if (listener && /^you-/.test(listener)) {
    if (listener === "you-pl" ? mine.plural : !mine.plural && mine.gender === (listener === "you-f" ? "feminine" : "masculine")) return true;
  }
  if (PEOPLE.test(en) || !mine.gender) return false;
  const who = (subjectOf(en) || { who: "" }).who;
  if (!mine.plural && who === (mine.gender === "feminine" ? "she" : "he")) return true;
  const named = held.nouns.filter((n) => before.some((t) => sameWord(lang, plainWordOf(t, lang), n.ar)));
  return !!named.length && named.every((n) => n.gender === mine.gender && n.plural === mine.plural);
}

/*
 * A verb's form in a gap. The sentence says who: "She writes" is *she*,
 * whichever of its look-alikes the question was filed under, so nothing is
 * left to say. What is left open is only another form for the same English
 * person, spelt another way — *you* to a man or to a woman.
 */
function verbAround(unit: Unit, card: unknown, around: Around, lang: Lang, held: Held): { label: string; open: Unit[] } {
  const none = { label: "", open: [] as Unit[] };
  const en = splitAlternatives(around.en)[0] || "";
  const row = (formsOf(card) as Unit[]).filter((k) => isVerbCell(k, lang) && rowOf(k) === rowOf(unit) && !!spelt(k));
  const same = row.filter((k) => sameWord(lang, spelt(k), spelt(unit)));
  const who = (subjectOf(en) || { who: "" }).who;
  const people = [...new Set(same.map((k) => ENGLISH_SUBJECT[colOf(k)]))];
  const person = people.includes(who) ? who : people.length === 1 ? people[0] : "";
  const me = person ? same.find((k) => ENGLISH_SUBJECT[colOf(k)] === person) : null;
  if (!me) return none;
  const open = row.filter((k) => ENGLISH_SUBJECT[colOf(k)] === person && !same.includes(k));
  if (!open.length) return none;
  const { rest } = split(around, spelt(unit), lang);
  if (person === "you" && listenerOf({ ar: rest, en, lang, ...held })) return { label: "", open };
  const named = personAt(card, verbOf(lang), rowOf(me), colOf(me));
  const label = unsaidOfPerson(spelledPerson(String((named && named.label) || "")), person);
  /* A plain *he* or *she* has nothing the sentence has not said. */
  return { label: /^(?:masculine|feminine|plural)\b/.test(label) ? label : "", open };
}

/**
 * What a gap leaves open: the note to put with the question, and the forms
 * it tells the word from, which a learner may write instead.
 *
 * `offered` is whether a form is among the answers to choose from; absent
 * where the answer is written.
 */
export function gapNote({ unit, card, around, lang, held, offered }: {
  unit: Unit;
  card: unknown;
  around: Around;
  lang: Lang;
  held: Held;
  offered?: (form: Unit) => boolean;
}): { label: string; open: Unit[] } {
  const verb = isVerbCell(unit, lang) ? verbAround(unit, card, around, lang, held) : null;
  const all = verb ? verb.open : alikeIn(unit, card);
  const open = offered ? all.filter(offered) : all;
  if (!open.length) return { label: "", open };
  if (verb) return { label: verb.label, open };
  const label = settledAround(unit, card, around, lang, held) ? "" : personNote(labelAmong(unit, open, card, lang), unit);
  return { label, open };
}

/**
 * The same for a word taken out of a conversation or a text, which is only
 * a word there: whichever of the learner's cards holds it says what it is.
 * Nothing where two cards disagree.
 */
export function sceneGapNote({ word, cards, ...ask }: {
  word: string;
  cards: unknown[];
  around: Around;
  lang: Lang;
  held: Held;
  offered?: (form: Unit) => boolean;
}): { label: string; open: Unit[]; unit: Unit | null; card: unknown } {
  const found: { label: string; open: Unit[]; unit: Unit; card: unknown }[] = [];
  for (const card of cards) {
    const unit = (formsOf(card) as Unit[]).find((u) => u && !!spelt(u) && sameWord(ask.lang, word, spelt(u)));
    if (unit) found.push({ ...gapNote({ unit, card, ...ask }), unit, card });
  }
  const saying = found.filter((f) => f.open.length);
  const labels = new Set(saying.map((f) => f.label));
  return labels.size === 1 ? saying[0] : { label: "", open: [], unit: null, card: null };
}

/** The gender and count a form was written in, for the reply to a learner
    who wrote it where another was wanted. */
export const wroteLabel = (wrote: Unit, wanted: Unit, card: unknown, lang: Lang): string => {
  if (isVerbCell(wrote, lang)) {
    const at = personAt(card, verbOf(lang), rowOf(wrote), colOf(wrote));
    return askLabel(wrote, card, lang) || spelledPerson(String((at && at.label) || ""));
  }
  return labelAmong(wrote, [wanted], card, lang);
};

