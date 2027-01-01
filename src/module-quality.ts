/*
 * How well a deck is built to be learnt from — one number out of 100, and
 * the few changes that would raise it most.
 *
 * The owner's rules, settled in conversation before any of this was
 * written (see DECISIONS.md, "A deck's quality"):
 *
 *   * **Words met in sentences: 45 points.** Every form of a word a
 *     student is asked wants a sentence in the same deck — the word itself
 *     three (two until 0.820), each other form one. A form short of them
 *     earns its share. A
 *     card is scored first, the word itself half of it and its other forms
 *     the other half between them, and every card counts the same, so a
 *     verb of thirty forms does not outweigh thirty words.
 *   * **No word the course doesn't teach: 25 points** (0.823, the owner's
 *     6a; 10 from 0.820, and one flaw among three sharing 10 before). A
 *     reader follows a text only once about 95 to 98 words in 100 are
 *     known, so this is the best-founded check of all: in a sentence of
 *     five words one unknown word leaves 80. So it costs from the first
 *     sentence — 10 points however many there are, and the other 15 in
 *     proportion as more sentences hold one — and is worth its 25
 *     whatever else applies, the other parts shrinking to make room. A verb's own examples are read for it too.
 *   * **Sentences that are well made: 5 points** — linked to at least one
 *     word card, and, where it has a blank, making at least one sentence a
 *     student meets (0.600): a blank no card fills, or whose sentences are
 *     none of them approved, is a sentence nobody is ever shown.
 *   * **Earlier words coming back: 5 points**, for a unit of a course's
 *     path only (0.820): its sentences use words the units before it
 *     taught, at least one in each of half of them for full marks. Meeting
 *     a word again after a gap is what keeps it. Read in the course the
 *     unit's page was opened from; a deck, and the first unit of a path,
 *     are not asked.
 *   * **Seven smaller checks, 5 points each**: recordings, pictures (of
 *     nouns, and of any word that has one, unless the teacher says none
 *     fits — 0.820), pronunciation written, sentences reviewed, no word on
 *     two cards, no overly long sentence, and a conversation or text in
 *     the deck.
 *
 * What counts as a sentence: a phrase or sentence card, or one line of a
 * conversation or text. A card is one sentence however
 * many versions and accepted answers it has, and every one of them is
 * read; a line picked from a sentence card of the deck is that sentence
 * again, and text with no letter in it is no sentence. What counts as a
 * word being in one: a link the teacher confirmed (`uses`), credited to
 * the form the sentence holds; a blank the word fills — exactly the forms
 * the blank can take, in the sentences the teacher has let through review
 * — or one of a verb's own examples. Names, and cards that only fill
 * blanks, are not asked to be in sentences; forms switched off are not
 * either. The sentence has to be in the same deck, because a deck can be
 * practised on its own and then it has only its own sentences.
 *
 * The conversation or text is always worth its 5 points (0.463, the
 * owner's rule). A check with nothing to measure — pronunciation in a
 * language written in Latin letters, review on a deck with no blanks — is
 * left out and its points shared among the other checks that apply, which
 * together are always worth 95 — 70 of them, and the untaught part's 25,
 * wherever there is a word or a sentence (0.823). A deck with words and no sentences is not
 * spared that way: it cannot earn the first two parts, and says so.
 *
 * Pure and read-only, like context-links.ts: it is handed the teacher's
 * cards and decides nothing but what to tell them.
 */

import type { Lang } from "./types.ts";
import { formsOf, wordOf } from "./cards.ts";
import { answersOf } from "./answers.ts";
import { isDialog, linesOf, pickedFrom } from "./dialogs.ts";
import {
  answerFields, bestWordIn, contextTokens, findWordSpan, isFunctionWord, kindOf, splitForms, supportsContext, tensedOf,
} from "./languages.ts";
import { exampleCells, verbExamplesOf } from "./examples.ts";
import { rowCells, tenseExamplesOf } from "./tense-examples.ts";
import { isAsked } from "./scheduler.ts";
import { hasSlots, isSentence } from "./variables.ts";
import { ownSlot } from "./verbs.ts";
import { pairSeq } from "./people.ts";
import { cardSentences, holedParts, lineGate, passes, reviewOf, stateFrom, toReview } from "./review.ts";
import type { PartSentences } from "./review.ts";
import { longSentenceOf, wordCount } from "./sentence-words.ts";

type Held = Record<string, any>;

/* A verb's examples are numbered to be told apart: the subjunctive's from
   nought, and those of its other tenses from here. */
const TENSE_EXAMPLE_AT = 100;

/* ---- the weights ---- */

export const WORDS_POINTS = 45;
export const UNTAUGHT_POINTS = 25;
/* What the first sentence with an untaught word costs of them (0.823, the
   owner's 6a): ten, however many sentences the module has. The other 15
   go in proportion as more of its sentences hold one, all of them only
   when every sentence does. Not a fixed five for each further sentence,
   which the first version of this had: four such sentences took all 25,
   so in a module with more, mending one raised nothing, and its
   suggestion — and every "Add" under it — went away. */
export const UNTAUGHT_FIRST = 10;
/** The share of the untaught part a module keeps with `n` of its `read`
    sentences holding a word the course doesn't teach. */
export const untaughtShare = (n: number, read: number): number =>
  n <= 0 ? 1 : 1 - (UNTAUGHT_FIRST + ((UNTAUGHT_POINTS - UNTAUGHT_FIRST) * (n - 1)) / Math.max(1, read - 1)) / UNTAUGHT_POINTS;
export const SENTENCES_POINTS = 5;
export const EARLIER_POINTS = 5;
export const CHECK_POINTS = 5;
/** The share of a unit's sentences that bring back an earlier unit's word
    for full marks on that check. */
export const EARLIER_SHARE = 0.5;
/** What a conversation or text is worth, whichever other checks apply. */
export const SCENE_POINTS = 5;
/** Sentences the word itself wants, and each of its other forms. */
export const SENTENCES_FOR_WORD = 3;
export const SENTENCES_FOR_FORM = 1;
/** Where the colour changes. */
export const GOOD_FROM = 80;
export const FAIR_FROM = 50;
/** How many of the changes that would help most are offered. */
export const FIXES_SHOWN = 3;

/* Kinds of word that name somebody or somewhere: there to fill a blank,
   not to be learnt inside one. */
export const NAME_KINDS = ["person", "place", "name"];

export type CheckKey =
  | "words" | "untaught" | "sentences" | "earlier" | "recordings" | "pictures" | "pronunciation"
  | "reviewed" | "repeats" | "long" | "scene";

export interface Check {
  key: CheckKey;
  /** What it is worth on a deck where every check applies. */
  weight: number;
  /** How much of it the deck has earned, 0 to 1. */
  share: number;
  /** Whether the deck has anything for it to measure. */
  applies: boolean;
}

export interface Fix {
  key: string;
  /** What to do, as a headline (0.563): "Record 5 words or sentences". */
  title: string;
  /** Why, or how, in a line under it. */
  text: string;
  /** About how many points doing it would add. */
  gain: number;
  /** The cards it is about, worst first, where it is about particular ones
      (0.561): the words that need sentences, the words without a picture. */
  cards?: string[];
  /** For a suggestion about words the course doesn't teach (0.812): which
      entries of Quality's `untaught` it claims, by their place in that
      list. Each entry is claimed by exactly one suggestion. */
  untaught?: number[];
}

export interface Quality {
  /** Out of 100, or null for a deck with nothing to score — empty, or
      numbers and names alone. */
  score: number | null;
  checks: Check[];
  /** Every change worth points, most points first. */
  fixes: Fix[];
  /** For the screen and the tests: each word card and how far its forms
      are met. */
  words: { id: string; share: number; forms: { ar: string; need: number; met: number }[] }[];
  /** Every sentence that uses words no card in the course teaches, with
      those words (0.586): a warning shown in full beside the score, not
      only when it is among the suggestions worth most. A learner asked to
      practise each word on its own before meeting it in a sentence. Since
      0.812 shown under the suggestion that claims it (Fix's `untaught`):
      one entry per sentence, so a conversation can have several with the
      same `id`. With `own` (0.813), `have`: each untaught word that a card
      of the teacher's own, outside the module, teaches, with those cards.
      `line`, for a conversation's line, which one (0.816). `example`,
      for one of a verb's own examples, which one (0.820): nothing is
      linked to it. */
  untaught: { id: string; text: string; words: string[]; line?: number; example?: number; have?: Record<string, string[]> }[];
  /** Each word card that repeats an earlier one, with the earlier card it
      repeats (the first in the module to have the same word and meaning):
      the Quality tab shows the pair. */
  repeats: { id: string; of: string }[];
  /** Each sentence over the limit, with its most words (across the ways
      it is written) and the limit, for "15 words · aim for 12 or fewer". */
  long: { id: string; words: number; limit: number }[];
  /** With `own` (0.813): for each word card short of sentences, the
      sentence cards of the teacher's own, outside the module, that hold one
      of its forms and would count if added — those holding a form it still
      lacks first, then those with no untaught word, then shortest first. */
  ready: Record<string, string[]>;
  /** For each of those sentences, the form of the word it holds (0.818),
      by word and then sentence: the one the word lacks where it holds
      several. The Quality tab names it when it is not the word itself. */
  readyForm?: Record<string, Record<string, string>>;
  /** With `pending` (0.814): each word of the module the app spotted in a
      sentence of it, unconfirmed — the sentence's card, the line where it
      is a line of a conversation (null for a sentence card), the first of
      its texts the word was found in, the word's card and the form found.
      One per sentence and word, as many as the "Confirm" suggestion
      counts. */
  spotted: { cardId: string; line: number | null; text: string; wordId: string; form: string }[];
  /** With `pending` and `following` (0.828): each word the teacher began
      teaching from the untaught suggestion whose card is in the module now
      and which still lacks its two new sentences — the card, and how many
      sentences linked to it were written since (those it was offered
      under not counted). */
  following?: { word: string; id: string; written: number }[];
}

/** What counts as taught, by the kind of module (0.828, the owner's 2a
    and 5a): a unit, its own words and the earlier units' on the path; a
    deck in a course, every module of the course; a deck in no course, its
    own cards. Says which words the untaught suggestion talks about. */
export type TaughtBy = "unit" | "course" | "deck";

/** The new sentences each word started from the untaught suggestion asks
    for (0.828, the owner's 3a): with the one it was found in, three. */
export const WRITE_STEPS = SENTENCES_FOR_WORD - 1;

export interface QualityOptions {
  lang: Lang | null | undefined;
  /** Everything a blank can be filled from: the teacher's whole collection. */
  pool: Held[];
  /** The cards taught by the decks of the deck's courses — what a word in a
      sentence may come from. Defaults to the pool. */
  known?: Held[];
  /** For a unit of a course's path (0.820): the cards of the units before
      it on the path, in the course it is read in. Left out for a deck, or
      the first unit, and the check for earlier words is then not asked. */
  earlier?: Held[];
  /** The sentences a card with blanks makes, as review lists them; passed
      in where the caller has them already. */
  partsOf?: (card: Held) => PartSentences[];
  /** A sentence card a conversation's line was picked from. */
  cardById?: (id: string) => Held | undefined;
  /** For the one module whose page is open: also offer the links nobody
      has confirmed, and read `own` for cards and sentences the teacher
      already has (0.813). Slower, so never for the list of every module. */
  pending?: boolean;
  /** The cards the teacher could add to this module: their own, in its
      language, not in it. Read only with `pending`. */
  own?: Held[];
  /** Which modules `known` was drawn from, for the words the suggestion
      uses (0.828). Defaults to "course". */
  taughtBy?: TaughtBy;
  /** The words the teacher began teaching from the untaught suggestion,
      each with the sentences it was found in then (0.828). Read only with
      `pending`. */
  following?: { word: string; from: string[] }[];
}

/* ---- what is in a deck ---- */

const trim = (x: unknown) => String(x || "").trim();

/*
 * The answers a text holds, each on its own.
 *
 * A form with several accepted answers keeps them in one string with the
 * app's separator between them (see answers.ts), and read whole that is
 * one long text with a separator inside it: "كلشي تمام" and "كله تمام" a
 * sentence of four words, the last glued to a mark nobody wrote. Each
 * answer is read as the student meets it. One with no letter in it — a
 * line that is only "." — says nothing and is not read at all.
 */
export const answersIn = (text: unknown): string[] =>
  splitForms(String(text || "")).filter((t) => /\p{L}/u.test(t));

/** Whether a card is a word that wants sentences. */
export function wantsSentences(card: Held, lang: Lang | null | undefined): boolean {
  if (!card || isDialog(card) || isSentence(card)) return false;
  if (card.drill === false || card.derived) return false;
  if (NAME_KINDS.includes(trim(card.category))) return false;
  /* A card with no letter in it — "…" — is no word to put in a sentence. */
  if (!answersIn(wordOf(card).ar).length) return false;
  return kindOf(card, lang) === "word";
}

/**
 * The forms of a word a student is asked, each once: the word itself
 * first, wanting three sentences, and the rest one each. Two forms spelt
 * the same are one — a verb's own word is a cell of its table, and two
 * persons are often written alike.
 */
export function formsToMeet(card: Held): { ar: string; need: number }[] {
  const out: { ar: string; need: number }[] = [];
  for (const form of formsOf(card) as Held[]) {
    const ar = trim(form.ar);
    if (!ar || !isAsked(form as never) || hasSlots(form)) continue;
    if (out.some((f) => f.ar === ar)) continue;
    out.push({ ar, need: out.length ? SENTENCES_FOR_FORM : SENTENCES_FOR_WORD });
  }
  return out;
}

/*
 * One sentence of the deck: a phrase or sentence card, or a line.
 *
 * A card is one sentence however many ways it is written. Its versions —
 * a masculine and a feminine, the `subs` of an old card — and each
 * accepted answer of each are all read, because a student is asked every
 * one of them; but a word in two of them is in one sentence, not two.
 */
interface Said {
  key: string;
  card: Held;
  /* Every way it is written: each asked version, each answer of it. */
  texts: string[];
  uses: string[];
  /* Whether any version has blanks, which teach the words they take. */
  holed: boolean;
  /* The versions without blanks, for their recordings and pronunciation. */
  units: Held[];
}

/* Whether a conversation or text is practised. A safeguard, and nothing a
   teacher meets: the editor cannot switch a conversation off (it marks a
   card practised whenever any part of it is asked, and a conversation's
   part always is), so only a hand-made import or a card from before
   0.179 could arrive like this. If one does, it is never put in front of
   a student, so its lines are no sentences of the deck. See
   docs/AUDIT-what-teachers-can-make.md. */
const practised = (card: Held) => card.drill !== false;

function saidIn(cards: Held[], lang: Lang | null | undefined): Said[] {
  const out: Said[] = [];
  const said = (key: string, card: Held, versions: Held[], uses: string[]) => {
    const read = versions.map((v) => ({ v, texts: answersIn(v.ar) })).filter((r) => r.texts.length);
    if (!read.length) return;
    out.push({
      key, card, uses,
      texts: read.flatMap((r) => r.texts),
      holed: read.some((r) => hasSlots(r.v)),
      units: read.filter((r) => !hasSlots(r.v)).map((r) => r.v),
    });
  };
  for (const card of cards) {
    if (isDialog(card)) continue;
    if (card.drill === false || card.derived) continue;
    if (!isSentence(card) && kindOf(card, lang) === "word") continue;
    said(String(card.id), card, (formsOf(card) as Held[]).filter((f) => isAsked(f as never)), card.uses || []);
  }
  /* A line picked from a sentence card of this deck is that sentence said
     again: it is already counted, and counting it twice would let one
     sentence fill a word's two. */
  const counted = new Set(out.map((s) => s.key));
  for (const card of cards) {
    if (!isDialog(card) || !practised(card)) continue;
    linesOf(card as never).forEach((line: Held, at: number) => {
      if (!line || counted.has(pickedFrom(line as never))) return;
      said(`${card.id}#${at}`, card, [line], line.uses || []);
    });
  }
  return out;
}

/*
 * Whether a word, form or sentence has its recordings and its
 * pronunciation: every accepted answer of it, where it accepts several.
 *
 * A recording belongs to the answer it is of (see answers.ts), and a
 * question about the second answer plays the second answer's voice, so a
 * form with one of its two answers recorded is short of one. A form keeps
 * every answer's recordings together as well, and read that way it looked
 * recorded as soon as either was. A card written before answers had
 * recordings of their own shares the form's among them, and reads as it
 * always did.
 */
const heard = (unit: Held) => {
  const answers = answersOf(unit, answerFields());
  return answers.length > 1
    ? answers.every((a) => (a.clips || []).length > 0 || (a.slowClips || []).length > 0)
    : recorded(unit) || !!pairSeq(unit);
};
const spelt = (unit: Held) => {
  const answers = answersOf(unit, answerFields());
  return answers.length > 1 ? answers.every((a) => !!trim(a.lat)) : !!trim(unit.lat);
};

const recorded = (unit: Held) =>
  ["clips", "slowClips", "recs"].some((f) => Array.isArray(unit && unit[f]) && unit[f].length > 0);

/* ---- what the course teaches ---- */

/*
 * Which cards teach a run of words: every answer of every form without a
 * blank, of every word card, filed by how many words it is. Looked up
 * through the language's keys where it has them — see `keyed` on
 * LangContext — and asked of every word otherwise. What "taught" means for
 * unknownFinder, and what "you already have this card" means on the
 * Quality tab (0.813): one rule, so the two cannot disagree.
 */
export function wordIndex(cards: Held[], lang: Lang | null | undefined) {
  const none = { lengths: [] as number[], knows: (_w: string, _n: number) => false, teachers: (_w: string) => [] as string[] };
  if (!supportsContext(lang)) return none;
  const keyed = lang.context.keyed;
  const MAX = 6;
  const byLength: Map<number, { keys: Map<string, string[]>; words: { word: string; id: string }[] }> = new Map();
  for (const card of cards || []) {
    if (!card || isDialog(card) || isSentence(card) || kindOf(card, lang) !== "word") continue;
    /* A card never practised teaches nothing (0.820): a student is never
       asked it, so a word only it holds is never learnt. */
    if (card.drill === false) continue;
    const id = String(card.id);
    for (const form of formsOf(card) as Held[]) {
      if (hasSlots(form)) continue;
      /* Each answer a form accepts is a word it teaches. */
      for (const ar of answersIn(form.ar)) {
        const len = contextTokens(ar, lang).length;
        if (!len || len > MAX) continue;
        const bucket = byLength.get(len) || { keys: new Map<string, string[]>(), words: [] };
        if (keyed) {
          const k = keyed.word(ar);
          if (k) bucket.keys.set(k, (bucket.keys.get(k) || []).concat([id]));
        } else bucket.words.push({ word: ar, id });
        byLength.set(len, bucket);
      }
    }
  }
  /* Whether any card teaches it: stops at the first. */
  const knows = (window: string, len: number): boolean => {
    const bucket = byLength.get(len);
    return !!bucket && (keyed
      ? keyed.token(window).some((k) => bucket.keys.has(k))
      : bucket.words.some((w) => lang.context.matches(window, w.word)));
  };
  /* Which cards teach it, each once, in the order they were handed. */
  const teachers = (window: string): string[] => {
    const bucket = byLength.get(contextTokens(window, lang).length);
    if (!bucket) return [];
    const ids = keyed
      ? keyed.token(window).flatMap((k) => bucket.keys.get(k) || [])
      : bucket.words.filter((w) => lang.context.matches(window, w.word)).map((w) => w.id);
    return [...new Set(ids)];
  };
  return { lengths: [...byLength.keys()], knows, teachers };
}

/*
 * Which words of a sentence no card teaches, worked out for many sentences
 * at once, through wordIndex.
 */
export function unknownFinder(known: Held[], lang: Lang | null | undefined) {
  if (!supportsContext(lang)) return () => [] as string[];
  const index = wordIndex(known, lang);
  const lengths = index.lengths;
  const seen: Map<string, boolean> = new Map();
  const isKnown = (window: string, len: number): boolean => {
    const at = `${len}|${window}`;
    const had = seen.get(at);
    if (had !== undefined) return had;
    const yes = index.knows(window, len);
    seen.set(at, yes);
    return yes;
  };
  const skipped: Map<string, boolean> = new Map();
  const isSkipped = (word: string) => {
    if (!skipped.has(word)) skipped.set(word, isFunctionWord(word, lang));
    return !!skipped.get(word);
  };
  const bare = (t: string) => t.replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, "");
  return (text: string): string[] => {
    const raw = contextTokens(text, lang);
    /* A blank is filled with something; it is not a word to know. */
    const tokens = raw.map((t) => (/[{}]/.test(t) ? "" : bare(t)));
    const covered = tokens.map((t) => !t || !/\p{L}/u.test(t));
    for (let i = 0; i < tokens.length; i++) {
      for (const len of lengths) {
        if (i + len > tokens.length) continue;
        const span = tokens.slice(i, i + len);
        if (span.some((t) => !t)) continue;
        if (isKnown(span.join(" "), len)) for (let k = i; k < i + len; k++) covered[k] = true;
      }
    }
    return tokens.filter((t, i) => !covered[i] && !isSkipped(t));
  };
}

/* ---- which form a sentence holds ---- */

/* The form of a word a text holds, where it holds one, trying each answer
   of each form — see bestWordIn, which the gap-fill asks too. */
export function formIn<T extends { ar: string }>(text: string, forms: T[], lang: Lang): T | undefined {
  const words = forms.flatMap((form) => answersIn(form.ar).map((word) => ({ item: form, word })));
  const found = bestWordIn(text, words, lang);
  return found ? found.item : undefined;
}

/* ---- the score ---- */

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const verb = (n: number, one: string, many: string) => (n === 1 ? one : many);

export function moduleQuality(cards: Held[], options: QualityOptions): Quality {
  const { lang, pool } = options;
  const module = (cards || []).filter(Boolean);
  const partsOf = options.partsOf || ((card: Held) => cardSentences(card, pool || [], lang));
  const byId = options.cardById || ((id: string) => (pool || []).find((c) => c && c.id === id));

  const words = module.filter((c) => wantsSentences(c, lang));
  const said = saidIn(module, lang);
  const scenes = module.filter((c) => isDialog(c) && practised(c));

  /* Every sentence a form is met in, by card and by spelling. */
  const met: Map<string, Map<string, Set<string>>> = new Map();
  const toMeet: Map<string, { ar: string; need: number }[]> = new Map();
  for (const card of words) {
    toMeet.set(String(card.id), formsToMeet(card));
    met.set(String(card.id), new Map());
  }
  const credit = (cardId: string, word: string, key: string) => {
    const forms = toMeet.get(cardId);
    const into = met.get(cardId);
    if (!forms || !into) return;
    const w = trim(word);
    const form = forms.find((f) => f.ar === w || answersIn(f.ar).includes(w))
      || (supportsContext(lang) ? formIn(w, forms, lang) : undefined);
    if (!form) return;
    const set = into.get(form.ar) || new Set<string>();
    set.add(key);
    into.set(form.ar, set);
  };

  /* A link the teacher confirmed: the form of the word the sentence holds,
     in any of the ways it is written. */
  if (supportsContext(lang)) {
    for (const s of said) {
      for (const id of s.uses) {
        const forms = toMeet.get(String(id));
        if (!forms) continue;
        for (const text of s.texts) {
          const found = formIn(text, forms, lang);
          if (found) credit(String(id), found.ar, s.key);
        }
      }
    }
  }

  /* A blank: every form it can take, in the sentences review lets through. */
  const parts: Map<string, PartSentences[]> = new Map();
  /* Each sentence with a blank that was read, by the key it is said under,
     and whether any sentence it makes reaches a student (0.600). */
  const shown: Map<string, boolean> = new Map();
  for (const card of module) {
    if (isDialog(card) && !practised(card)) continue;
    const holed = holedParts(card);
    if (!holed.length) continue;
    const lists = partsOf(card);
    parts.set(String(card.id), lists);
    const lines = linesOf(card as never) as Held[];
    holed.forEach((part, i) => {
      const list = lists[i];
      if (!list) return;
      const line = lines.indexOf(part);
      const gate = line >= 0
        ? lineGate(card, part, pickedFrom(part as never) ? byId(pickedFrom(part as never)) : null)
        : reviewOf(card);
      const at = (formsOf(card) as Held[]).indexOf(part);
      const key = line >= 0 ? `${card.id}#${line}` : at > 0 ? `${card.id}~${at}` : String(card.id);
      const own = ownSlot(part);
      const sayKey = line >= 0 ? `${card.id}#${line}` : String(card.id);
      shown.set(sayKey, !!shown.get(sayKey) || list.list.some((s) => passes(gate, s.key)));
      for (const s of list.list) {
        if (!passes(gate, s.key)) continue;
        for (const took of Object.values(s.took)) credit(took.card, took.word, key);
        /* A verb's own sentence holds the verb in a place of its own. */
        if (own && toMeet.has(String(card.id)) && supportsContext(lang)) {
          for (const f of toMeet.get(String(card.id)) || []) {
            if (answersIn(f.ar).some((w) => findWordSpan(s.ar, w, lang))) credit(String(card.id), f.ar, key);
          }
        }
      }
    });
  }

  /* A verb's own examples, one sentence each for every form they show. */
  for (const card of words) {
    const examples = verbExamplesOf(card);
    if (!examples.length) continue;
    const cells = exampleCells(card, tensedOf(lang, card.category));
    examples.forEach((_, n) => {
      for (const cell of cells) credit(String(card.id), trim(cell.ar), `${card.id}@${n}`);
    });
  }
  /* And those of its other tenses (0.872): one sentence for every person
     of the tense it is for. */
  for (const card of words) {
    tenseExamplesOf(card).forEach((ex, n) => {
      for (const cell of rowCells(card, ex.row, tensedOf(lang, card.category))) {
        credit(String(card.id), trim(cell.ar), `${card.id}@${TENSE_EXAMPLE_AT + n}`);
      }
    });
  }

  /* ---- 1. words met in sentences ---- */
  const rowsFrom = (found: typeof met) => words.map((card) => {
    const forms = (toMeet.get(String(card.id)) || []).map((f) => ({
      ar: f.ar,
      need: f.need,
      met: ((found.get(String(card.id)) || new Map()).get(f.ar) || new Set()).size,
    }));
    const part = (f: { need: number; met: number }) => Math.min(f.met / f.need, 1);
    const [own, ...rest] = forms;
    const share = !own ? 0 : rest.length
      ? 0.5 * part(own) + 0.5 * (rest.reduce((t, f) => t + part(f), 0) / rest.length)
      : part(own);
    return { id: String(card.id), share, forms };
  });
  const mean = (rows: { share: number }[]) => (rows.length ? rows.reduce((t, w) => t + w.share, 0) / rows.length : 0);
  const wordRows = rowsFrom(met);
  const short = wordRows.filter((w) => w.share < 1);

  /* ---- 2. sentences well made ---- */
  const unknownIn = unknownFinder(options.known || pool || [], lang);
  const unknownOf = (s: Said) => [...new Set(s.texts.flatMap((t) => unknownIn(t)))];
  const unlinked = said.filter((s) => !s.uses.length && !s.holed);
  /* A verb's own examples are sentences a student is shown too (0.820),
     read for untaught words though they are no sentence of the deck for
     the other checks: the verb's place in them is a blank. */
  const examples: Said[] = words.flatMap((card) => [
    ...verbExamplesOf(card).map((ex, n) => ({ ex, n })),
    ...tenseExamplesOf(card).map((ex, n) => ({ ex, n: TENSE_EXAMPLE_AT + n })),
  ].map(({ ex, n }) => ({
    key: `${card.id}@${n}`, card, texts: answersIn(ex.ar), uses: [String(card.id)], holed: true, units: [],
  }))).filter((x) => x.texts.length);
  const read = said.length + examples.length;
  const strange = said.concat(examples).filter((s) => unknownOf(s).length > 0);
  /* A blank nothing fills (0.600, the owner's rule): no card fits it, or
     review lets none of its sentences through, so no student is ever shown
     it. Only a blank that was read is judged — a line picked from a
     sentence card of another deck is reviewed on that card, and is left
     alone here. A sentence with a blank is never unlinked, so the two
     flaws do not meet. */
  const starved = said.filter((s) => s.holed && shown.get(s.key) === false);
  const flawed = said.filter((s) => unlinked.includes(s) || starved.includes(s));
  /* Untaught words are a part of their own since 0.820, but a sentence
     with them and another flaw is still offered as one fix, for both. */
  const both = unlinked.filter((s) => strange.includes(s));
  const starvedStrange = starved.filter((s) => strange.includes(s));
  const onlyStarved = starved.filter((s) => !starvedStrange.includes(s));
  const onlyUnlinked = unlinked.filter((s) => !both.includes(s));
  const onlyStrange = strange.filter((s) => !both.includes(s) && !starvedStrange.includes(s));

  /* ---- the smaller checks ---- */
  /* A word form is a unit; so is a sentence, all of its versions together,
     which is short of something where any version is. */
  const units: Held[][] = [];
  /* Which card each unit is on, for the tips that name them (0.563). */
  const unitCard: Map<Held[], string> = new Map();
  for (const card of words) {
    for (const form of formsOf(card) as Held[]) {
      if (trim(form.ar) && isAsked(form as never) && !hasSlots(form)) {
        const u = [form];
        units.push(u);
        unitCard.set(u, String(card.id));
      }
    }
  }
  for (const s of said) {
    if (s.units.length) {
      units.push(s.units);
      unitCard.set(s.units, String(s.card.id));
    }
  }
  const cardsOfUnits = (list: Held[][]) => list.map((u) => unitCard.get(u) || "").filter(Boolean);
  const unrecorded = units.filter((u) => u.some((v) => !heard(v)));
  /* Pictures (0.820, the owner's 3a): asked of a noun, unless the teacher
     says none fits, and counted on any other word that has one. A picture
     helps with a thing that can be seen, not with "because". */
  const pictured = (c: Held) => (formsOf(c) as Held[]).some((f) => Array.isArray(f.images) && f.images.length > 0);
  const noneFits = (c: Held) => (formsOf(c) as Held[]).some((f) => !!f.noPicture);
  const picturable = words.filter((c) => pictured(c) || (trim(c.category) === "noun" && !noneFits(c)));
  const unpictured = picturable.filter((c) => !pictured(c));
  /* Earlier words coming back (0.820): a sentence holding at least one
     word an earlier unit of the path teaches. */
  const earlierIndex = options.earlier && options.earlier.length && supportsContext(lang) ? wordIndex(options.earlier, lang) : null;
  const earlierIn = earlierIndex && earlierIndex.lengths.length ? earlierIndex : null;
  const bringsBack = (s: Said) => !!earlierIn && s.texts.some((t) => {
    const tokens = contextTokens(t, lang as Lang).map((x) => x.replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, ""));
    for (let i = 0; i < tokens.length; i++) {
      for (const len of earlierIn.lengths) {
        const span = tokens.slice(i, i + len);
        if (span.length < len || span.some((x) => !x || /[{}]/.test(x))) continue;
        if (len === 1 && isFunctionWord(span[0], lang as Lang)) continue;
        if (earlierIn.knows(span.join(" "), len)) return true;
      }
    }
    return false;
  });
  const fresh = earlierIn ? said.filter((s) => !bringsBack(s)) : [];
  const earlierShare = said.length ? Math.min(1, (said.length - fresh.length) / (said.length * EARLIER_SHARE)) : 0;
  const writesApart = !!(lang && lang.script);
  const unspelt = units.filter((u) => u.some((v) => !spelt(v)));
  const reviewing = module.filter((c) => parts.has(String(c.id)));
  const unreviewed = reviewing.filter((c) => toReview(stateFrom(c, parts.get(String(c.id)) || [])));
  /* A card is a repeat when an earlier one shares an answer and a meaning
     with it — any of each, where a card accepts several. */
  /* Each key, with the first card that had it: the card a repeat repeats. */
  const seenWords: Map<string, string> = new Map();
  let repeats = 0;
  const repeated: string[] = [];
  const repeatPairs: { id: string; of: string }[] = [];
  for (const c of words) {
    const w = wordOf(c);
    const keys = answersIn(w.ar).flatMap((a) =>
      splitForms(String(w.en || "")).map((e) => `${a}|${e.toLowerCase()}`));
    if (!keys.length) keys.push(`${trim(w.ar)}|${trim(w.en).toLowerCase()}`);
    const first = keys.find((k) => seenWords.has(k));
    if (first) {
      repeats++;
      repeated.push(String(c.id));
      repeatPairs.push({ id: String(c.id), of: seenWords.get(first) as string });
    }
    for (const k of keys) if (!seenWords.has(k)) seenWords.set(k, String(c.id));
  }
  const longest = lang ? longSentenceOf(lang) : 12;
  const long = said.filter((s) => lang && s.texts.some((t) => wordCount(t, lang) > longest));

  const share = (bad: number, all: number) => (all ? 1 - bad / all : 0);
  const checks: Check[] = [
    { key: "words", weight: WORDS_POINTS, share: mean(wordRows), applies: words.length > 0 },
    { key: "untaught", weight: UNTAUGHT_POINTS, share: read ? untaughtShare(strange.length, read) : 0, applies: words.length > 0 || read > 0 },
    { key: "sentences", weight: SENTENCES_POINTS, share: share(flawed.length, said.length), applies: words.length > 0 || said.length > 0 },
    { key: "earlier", weight: EARLIER_POINTS, share: earlierShare, applies: !!earlierIn && said.length > 0 },
    { key: "recordings", weight: CHECK_POINTS, share: share(unrecorded.length, units.length), applies: units.length > 0 },
    { key: "pictures", weight: CHECK_POINTS, share: share(unpictured.length, picturable.length), applies: picturable.length > 0 },
    { key: "pronunciation", weight: CHECK_POINTS, share: share(unspelt.length, units.length), applies: writesApart && units.length > 0 },
    { key: "reviewed", weight: CHECK_POINTS, share: share(unreviewed.length, reviewing.length), applies: reviewing.length > 0 },
    { key: "repeats", weight: CHECK_POINTS, share: share(repeats, words.length), applies: words.length > 0 },
    { key: "long", weight: CHECK_POINTS, share: share(long.length, said.length), applies: said.length > 0 },
    { key: "scene", weight: SCENE_POINTS, share: scenes.length ? 1 : 0, applies: true },
  ];

  const longRows = lang
    ? long.map((s) => ({ id: String(s.card.id), words: Math.max(...s.texts.map((t) => wordCount(t, lang))), limit: longest }))
    : [];
  const empty = { score: null, checks, fixes: [], words: wordRows, untaught: [], repeats: repeatPairs, long: longRows, ready: {}, spotted: [] };
  if (!words.length && !said.length) return empty;

  /* The conversation is worth its 5 whatever else applies; the points of a
     check with nothing to measure go to the other checks that apply. */
  /* And untaught words are worth their 25 whatever else applies (0.823,
     the owner's 6a): the other parts shrink to make room, rather than the
     untaught part shrinking with them. */
  const fixedPart = (key: CheckKey) => key === "scene" || key === "untaught";
  const untaughtOn = checks.some((c) => c.key === "untaught" && c.applies);
  const rest = checks.filter((c) => c.applies && !fixedPart(c.key));
  const total = rest.reduce((t, c) => t + c.weight, 0);
  const scale = total ? (100 - SCENE_POINTS - (untaughtOn ? UNTAUGHT_POINTS : 0)) / total : 0;
  const worth = (key: CheckKey) => {
    if (key === "scene") return SCENE_POINTS;
    if (key === "untaught") return untaughtOn ? UNTAUGHT_POINTS : 0;
    const c = checks.find((x) => x.key === key);
    return c && c.applies ? c.weight * scale : 0;
  };
  const earned = checks.reduce((t, c) => t + worth(c.key) * c.share, 0);

  /* ---- what would raise it ---- */
  const fixes: Fix[] = [];
  /* A sentence using words the course doesn't teach is always offered,
     however little mending it would add: the Quality tab says those
     words there and nowhere else, so a module of hundreds of sentences
     must not lose them (0.812). The points are unchanged. */
  const always = new Set(["unknown", "both", "starved-unknown"]);
  const add = (key: string, gain: number, title: string, text: string, cards?: string[]) => {
    if (gain > (always.has(key) ? 0 : 0.05)) fixes.push({ key, gain, title, text, ...(cards && cards.length ? { cards: [...new Set(cards)] } : null) });
  };
  const idsOf = (list: Said[]) => list.map((x) => String(x.card.id));
  if (short.length) {
    const lost = wordRows.reduce((t, w) => t + (1 - w.share), 0) / wordRows.length;
    add("words", worth("words") * lost,
      `Use ${count(short.length, "word")} in more sentences`,
      `Each word should appear in ${SENTENCES_FOR_WORD} sentences in this module, and each of its other forms in ${SENTENCES_FOR_FORM}.`,
      short.slice().sort((a, b) => a.share - b.share).map((w) => w.id));
  } else if (!said.length && words.length) {
    add("words", worth("words"), "Add sentences",
      "None of this module's words appear in a sentence yet, so they can't be practised in context.",
      words.map((c) => String(c.id)));
  }
  /* Links the app can see and nobody has confirmed: worth what confirming
     them all would add. Only where asked for — it reads every word of the
     deck against every sentence, which is for one deck's page and not for
     the list of all of them. */
  const spotted: Quality["spotted"] = [];
  if (options.pending && supportsContext(lang) && said.length && words.length) {
    const more: typeof met = new Map([...met].map(([id, m]) => [id, new Map([...m].map(([ar, set]) => [ar, new Set(set)]))]));
    let n = 0;
    for (const s of said) {
      for (const card of words) {
        const id = String(card.id);
        if (s.uses.includes(id) || s.card.id === card.id) continue;
        const each = s.texts.map((t) => formIn(t, toMeet.get(id) || [], lang));
        const found = each.filter((f) => !!f);
        if (!found.length) continue;
        n++;
        const first = each.findIndex((f) => !!f);
        const line = s.key.includes("#") ? Number(s.key.slice(s.key.indexOf("#") + 1)) : null;
        spotted.push({ cardId: String(s.card.id), line, text: s.texts[first], wordId: id, form: found[0].ar });
        const into = more.get(id) || new Map();
        for (const f of found) into.set(f.ar, (into.get(f.ar) || new Set()).add(s.key));
        more.set(id, into);
      }
    }
    if (n) {
      add("confirm", worth("words") * (mean(rowsFrom(more)) - mean(wordRows)),
        `Confirm ${count(n, "word")} found in a sentence`,
        "The app spotted words of this module inside a sentence. Say whether each is right.");
    }
  }
  /* The words begun from the untaught suggestion (0.828): found by the
     module's own word cards that teach them now, and kept until two
     sentences linked to the card have been written since. */
  const taughtBy: TaughtBy = options.taughtBy || "course";
  const following: NonNullable<Quality["following"]> = [];
  if (options.pending && (options.following || []).length && supportsContext(lang) && words.length) {
    const teach = wordIndex(words, lang);
    for (const f of options.following || []) {
      const id = teach.teachers(f.word)[0];
      if (!id || following.some((x) => x.id === id)) continue;
      const written = said.filter((s) => s.uses.includes(id) && !f.from.includes(String(s.card.id))).length;
      if (written < WRITE_STEPS) following.push({ word: f.word, id, written });
    }
  }
  if (read || following.length) {
    const wordsOf = (list: Said[]) => [...new Set(list.flatMap(unknownOf))];
    /* What mending `n` of the sentences with untaught words would add —
       more for the last one mended, which takes back the first 10
       (untaughtShare). */
    const untaughtGain = (n: number) => worth("untaught") * (untaughtShare(strange.length - n, read) - untaughtShare(strange.length, read));
    if (onlyUnlinked.length) {
      const n = onlyUnlinked.length;
      add("unlinked", worth("sentences") * (n / said.length),
        `Link ${count(n, "sentence")} to ${n === 1 ? "its" : "their"} words`,
        `Open ${n === 1 ? "the sentence" : "each sentence"} and choose which of this module's words it practises.`,
        idsOf(onlyUnlinked));
    }
    if (onlyStrange.length || following.length) {
      const n = onlyStrange.length;
      /* The words begun add nothing here: what their sentences are worth
         is the words check's, said under "Use … words in more sentences".
         Alone, they keep the suggestion with the least gain. */
      add("unknown", n ? untaughtGain(n) : 0.01,
        n ? untaughtTitle(n, taughtBy)
          : `Write sentences for ${count(following.length, "new word")}`,
        n ? untaughtText("unknown", n, wordsOf(onlyStrange), taughtBy)
          : `Each word below needs ${WRITE_STEPS} more ${WRITE_STEPS === 1 ? "sentence" : "sentences"} using it.`,
        idsOf(onlyStrange));
    }
    if (both.length) {
      const n = both.length;
      add("both", worth("sentences") * (n / said.length) + untaughtGain(n),
        `Link ${count(n, "sentence")} and teach ${n === 1 ? "its" : "their"} new words`,
        untaughtText("both", n, wordsOf(both), taughtBy),
        idsOf(both));
    }
    if (onlyStarved.length) {
      const n = onlyStarved.length;
      add("starved", worth("sentences") * (n / said.length),
        `Fill the blank in ${count(n, "sentence")}`,
        `Students never see ${n === 1 ? "this sentence" : "these sentences"}: no card fits the blank, or none of the sentences it makes is approved. Add cards that fill it, or approve its sentences.`,
        idsOf(onlyStarved));
    }
    if (starvedStrange.length) {
      const n = starvedStrange.length;
      add("starved-unknown", worth("sentences") * (n / said.length) + untaughtGain(n),
        `Fill the blank in ${count(n, "sentence")} and teach ${n === 1 ? "its" : "their"} new words`,
        untaughtText("starved-unknown", n, wordsOf(starvedStrange), taughtBy),
        idsOf(starvedStrange));
    }
  }
  if (!said.length && words.length) {
    add("sentences", worth("sentences"), "Add sentences",
      "None of this module's words appear in a sentence yet, so they can't be practised in context.");
  }
  add("recordings", worth("recordings") * (1 - share(unrecorded.length, units.length)),
    `Record ${count(unrecorded.length, "word or sentence", "words or sentences")}`,
    "Students hear them as they practise.",
    cardsOfUnits(unrecorded));
  add("pictures", worth("pictures") * (1 - share(unpictured.length, picturable.length)),
    `Add a picture to ${count(unpictured.length, "word")}`,
    "Pictures help students remember things they can see. Where no picture fits a word, say so in its pictures.",
    unpictured.map((c) => String(c.id)));
  add("pronunciation", worth("pronunciation") * (1 - share(unspelt.length, units.length)),
    `Write the pronunciation of ${count(unspelt.length, "word or sentence", "words or sentences")}`,
    "Spelled in Latin letters, for students still learning the script.",
    cardsOfUnits(unspelt));
  add("reviewed", worth("reviewed") * (1 - share(unreviewed.length, reviewing.length)),
    `Check the sentences made for ${count(unreviewed.length, "card")}`,
    `The app filled in ${unreviewed.length === 1 ? "this card's" : "these cards'"} blanks. Make sure each sentence reads right.`,
    unreviewed.map((c) => String(c.id)));
  add("repeats", worth("repeats") * (1 - share(repeats, words.length)),
    `Merge ${count(repeats, "repeated word")}`,
    "The same word, with the same meaning, is on more than one card.",
    repeated);
  add("long", worth("long") * (1 - share(long.length, said.length)),
    `Shorten ${count(long.length, "long sentence")}`,
    `Sentences over ${longest} words are hard to answer.`,
    idsOf(long));
  add("earlier", worth("earlier") * (1 - earlierShare),
    `Bring back words from earlier units`,
    `Use a word the earlier units taught in ${count(Math.max(1, Math.ceil(said.length * EARLIER_SHARE) - (said.length - fresh.length)), "more sentence")}. Meeting a word again after a while is what makes it stick.`,
    idsOf(fresh));
  add("scene", worth("scene") * (scenes.length ? 0 : 1), "Add a conversation or a text",
    "It practises the module's words together, the way they're really used.");
  fixes.sort((a, b) => b.gain - a.gain);

  /* A conversation's line says which (0.816), so an Add under it can link
     the card to that line, where the session builder reads it. */
  const untaught = strange.map((x) => ({
    id: String(x.card.id), text: x.texts[0] || "", words: unknownOf(x),
    ...(x.key.includes("@") ? { example: Number(x.key.slice(x.key.lastIndexOf("@") + 1)) }
      : x.key !== String(x.card.id) ? { line: Number(x.key.slice(x.key.lastIndexOf("#") + 1)) } : {}),
  }));
  /* Which suggestion says each of them (0.812): the one whose sentences
     it is among. */
  const claims: [string, Said[]][] = [["unknown", onlyStrange], ["both", both], ["starved-unknown", starvedStrange]];
  for (const fix of fixes) {
    const list = (claims.find(([key]) => key === fix.key) || [])[1];
    if (list) fix.untaught = strange.map((x, at) => (list.includes(x) ? at : -1)).filter((at) => at >= 0);
  }
  /* ---- what the teacher already has (0.813) ---- */
  const own = options.pending ? (options.own || []).filter(Boolean) : [];
  const ready: Record<string, string[]> = {};
  const readyForm: Record<string, Record<string, string>> = {};
  if (own.length && supportsContext(lang)) {
    /* A card that would teach an untaught word. */
    const teach = wordIndex(own, lang);
    for (const u of untaught) {
      const have: Record<string, string[]> = {};
      for (const w of u.words) {
        const ids = teach.teachers(w);
        if (ids.length) have[w] = ids;
      }
      (u as Quality["untaught"][number]).have = have;
    }
    /* Sentences that would count, read once for every word: a sentence
       card as saidIn reads one, with no blank in any asked version. */
    const candidates = own.flatMap((card) => {
      if (isDialog(card) || !practised(card) || card.derived) return [];
      if (!isSentence(card) && kindOf(card, lang) === "word") return [];
      const asked = (formsOf(card) as Held[]).filter((f) => isAsked(f as never));
      if (asked.some((f) => hasSlots(f))) return [];
      const texts = asked.flatMap((f) => answersIn(f.ar));
      if (!texts.length) return [];
      return [{ id: String(card.id), texts, size: Math.min(...texts.map((t) => wordCount(t, lang))), strange: null as boolean | null }];
    });
    /* Filed by the keys of their words, where the language has keys, so a
       word reads only the sentences that can hold it; formIn still has the
       last word. A form of several words, or a language without keys,
       reads them all. */
    const keyed = lang.context.keyed;
    const byKey: Map<string, Set<number>> = new Map();
    if (keyed) {
      candidates.forEach((c, at) => {
        for (const t of c.texts) {
          for (const token of contextTokens(t, lang)) {
            for (const k of keyed.token(token)) byKey.set(k, (byKey.get(k) || new Set()).add(at));
          }
        }
      });
    }
    const mayHold = (forms: { ar: string }[]) => {
      if (!keyed) return candidates;
      const at: Set<number> = new Set();
      for (const f of forms) {
        for (const w of answersIn(f.ar)) {
          if (contextTokens(w, lang).length !== 1) return candidates;
          for (const i of byKey.get(keyed.word(w)) || []) at.add(i);
        }
      }
      return [...at].sort((x, y) => x - y).map((i) => candidates[i]);
    };
    for (const row of short) {
      const forms = toMeet.get(row.id) || [];
      const lacking = new Set(row.forms.filter((f) => f.met < f.need).map((f) => f.ar));
      const hits: { id: string; lacks: boolean; strange: boolean; size: number; form: string }[] = [];
      for (const c of mayHold(forms)) {
        const found = c.texts.map((t) => formIn(t, forms, lang)).filter((f) => !!f);
        if (!found.length) continue;
        if (c.strange === null) c.strange = c.texts.some((t) => unknownIn(t).length > 0);
        const lacks = found.filter((f) => lacking.has(f.ar));
        hits.push({ id: c.id, lacks: lacks.length > 0, strange: c.strange, size: c.size, form: (lacks[0] || found[0]).ar });
      }
      hits.sort((a, b) => Number(b.lacks) - Number(a.lacks) || Number(a.strange) - Number(b.strange) || a.size - b.size);
      if (hits.length) {
        ready[row.id] = hits.map((h) => h.id);
        readyForm[row.id] = Object.fromEntries(hits.map((h) => [h.id, h.form]));
      }
    }
  }
  return { score: Math.round(earned), checks, fixes, words: wordRows, untaught, repeats: repeatPairs, long: longRows, ready, spotted, ...(Object.keys(readyForm).length ? { readyForm } : {}), ...(following.length ? { following } : {}) };
}

/** Suggestions about words the course doesn't teach: always shown. */
export const UNTAUGHT_FIXES = ["unknown", "both", "starved-unknown"];

/** The title of the suggestion about untaught words, in the terms of what
    counts as taught (0.828, the owner's 2a and 5a). */
export function untaughtTitle(n: number, taughtBy: TaughtBy = "course"): string {
  const what = taughtBy === "unit" ? "words not taught yet"
    : taughtBy === "deck" ? "words the deck doesn't teach"
    : "words the course doesn't teach";
  return `${count(n, "sentence")} ${verb(n, "uses", "use")} ${what}`;
}

/**
 * The line under a suggestion about words the course doesn't teach, for
 * `n` sentences naming up to three of `words`, in the terms of what counts
 * as taught (0.828): a unit's own words and the earlier units', a course's
 * modules, or a deck in no course's own cards.
 */
export function untaughtText(key: string, n: number, words: string[], taughtBy: TaughtBy = "course"): string {
  const sample = words.slice(0, 3).join(", ");
  const these = n === 1 ? "this sentence" : "these sentences";
  if (key === "both") {
    return `Choose which words ${n === 1 ? "it practises" : "each practises"}${sample ? `, and add cards for: ${sample}` : ""}.`;
  }
  if (key === "starved-unknown") {
    return `Students never see ${these}: nothing fills the blank. Add cards that fill it or approve its sentences${sample ? `, and add cards for: ${sample}` : ""}.`;
  }
  const none = taughtBy === "unit" ? "Not taught in this unit or an earlier one"
    : taughtBy === "deck" ? "This deck has no card for"
    : "No module in the course has a card for";
  return sample
    ? `${none}: ${sample}. Add ${words.length === 1 ? "a card for it" : "cards for them"} and write ${SENTENCES_FOR_WORD - 1} more sentences with ${words.length === 1 ? "it" : "each"}, or reword the ${n === 1 ? "sentence" : "sentences"}.`
    : `Reword ${these}, or write more sentences with this module's words first.`;
}

/** Which suggestions the Quality tab shows (0.812, the owner's decisions
    8 and 9): the top three; then any about words the course doesn't
    teach that are not among them, since those words are said nowhere
    else; and the rest, in the same order, behind "N more ways to
    improve". */
export function fixesShown(fixes: Fix[]): { top: Fix[]; always: Fix[]; rest: Fix[] } {
  const top = fixes.slice(0, FIXES_SHOWN);
  const always = fixes.filter((f) => UNTAUGHT_FIXES.includes(f.key) && !top.includes(f));
  const rest = fixes.filter((f) => !top.includes(f) && !always.includes(f));
  return { top, always, rest };
}

/** Whether a module has enough in it for its score to be shown:
    at least one sentence, or at least one recording (0.709). Below
    that, the number only says the module is new. */
export function qualityShown(q: Quality): boolean {
  if (q.score === null) return false;
  const has = (key: string) => q.checks.find((c) => c.key === key);
  const sentences = has("long");
  const recordings = has("recordings");
  return !!(sentences && sentences.applies) || !!(recordings && recordings.share > 0);
}

/** Which colour a score is shown in. */
export const qualityTone = (score: number): "good" | "fair" | "poor" =>
  score >= GOOD_FROM ? "good" : score >= FAIR_FROM ? "fair" : "poor";
