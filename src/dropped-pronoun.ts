/*
 * A sentence with or without its subject pronoun (0.873).
 *
 * احنا لازم نشرب قهوة and لازم نشرب قهوة are one sentence: the ن says *we*.
 * A learner who left the pronoun out was marked wrong, twice reported, and
 * a card written without it marked the learner who put it in.
 *
 * Nothing here knows a language. Which may do this at all, in which tenses
 * and for which persons is the pack's answer (`Lang.dropsSubject`), and a
 * pack that says nothing never does. What a pronoun is comes from the
 * space's own Pronouns screen, one card to a person, with the pack's common
 * spellings beside it.
 *
 * Two things have to agree before a pronoun counts as spare:
 *
 *   * **the pronoun and the English.** It opens the sentence and is the
 *     person the English opens with. "You and I", or a sentence whose
 *     English does not start with its subject, is left alone.
 *   * **the verb.** The first verb in the sentence that is on one of the
 *     learner's cards says who it is, in a tense the pack allows. Where no
 *     card has it, a pack may let the English stand for it: any verb but
 *     *am*, *is* and *are*, since "He is a teacher" has no verb in Arabic
 *     and معلم alone does not say *he*.
 */

import type { Item, Form, Lang } from "./types.ts";
import { contextTokens, splitForms } from "./languages.ts";

export interface VerbWord {
  ar: string;
  row: string;
  col: string;
}

export interface PronounAsk {
  item: Item | Form;
  lang: Lang;
  /** Each person's pronoun, as the space's Pronouns screen writes it. */
  words: Record<string, string[]>;
  /** The verb forms on the learner's cards. */
  verbs: VerbWord[];
  /** The marking this question uses, against another wording. */
  check: (given: string, ar: string) => { ok: boolean; reason: string };
}

export interface PronounVerdict {
  ok: boolean;
  reason: string;
  shown?: string;
}

/* The columns that are each English subject. */
const ENGLISH: Record<string, string> = {
  i: "i", "i-f": "i", "you-m": "you", "you-f": "you", "you-pl": "you", "you-pl-f": "you",
  he: "he", she: "she", we: "we", "we-f": "we", they: "they", "they-f": "they",
};

const bare = (w: string) => w.replace(/^[\p{P}\p{S}]+|[\p{P}\p{S}]+$/gu, "");

/** Who the English says it is, and whether it has a verb of its own. */
export function subjectOf(en: string): { who: string; verb: boolean } | null {
  const text = String(en || "").toLowerCase().replace(/[’`]/g, "'").replace(/\([^)]*\)/g, " ").trim();
  const m = /^(i|you|he|she|we|they)(?:'(m|re|s|ve|ll|d))?(?:\s+([\p{L}']+))?/u.exec(text);
  if (!m || /^(i|you|he|she|we|they)[\p{L}]/u.test(text)) return null;
  const next = m[3] || "";
  if (!m[2] && (!next || ["and", "or"].includes(next))) return null;
  const be = ["m", "re", "s"].includes(m[2] || "") || (!m[2] && ["am", "is", "are", "isn't", "aren't"].includes(next));
  return { who: m[1], verb: !be };
}

/* Whether two words are one word to the language, marks and hamza aside. */
const same = (lang: Lang, a: string, b: string) =>
  !!lang.check(bare(a), bare(b), { tashkeel: "ignore", ignoreHamza: true }).ok;

const tokensOf = (text: string, lang: Lang) => contextTokens(String(text || "").trim(), lang);

/** Which persons a word is the pronoun of: إنت bare is a man or a woman. */
function personsNamed(word: string, ask: PronounAsk): string[] {
  const listed = (ask.lang.dropsSubject || { words: {} }).words;
  const all = new Set([...Object.keys(listed), ...Object.keys(ask.words)]);
  return [...all].filter((p) => [...(ask.words[p] || []), ...(listed[p] || [])].some((w) => same(ask.lang, word, w)));
}

/* Which of those persons the rest of the sentence says without the pronoun. */
function personsShown(persons: string[], rest: string[], ask: PronounAsk, adding: boolean): string[] {
  const rule = ask.lang.dropsSubject;
  if (!rule) return [];
  const subjects = splitForms(String((ask.item as Form).en || "")).map(subjectOf);
  const agreed = persons.filter((p) => subjects.some((s) => !!s && s.who === ENGLISH[p]));
  if (!agreed.length) return [];
  for (const word of rest) {
    const cells = ask.verbs.filter((v) => same(ask.lang, word, v.ar));
    if (!cells.length) continue;
    const said = agreed.filter((p) => cells.some((v) =>
      (v.col === p || (ENGLISH[v.col] === ENGLISH[p] && ENGLISH[p] !== "you")) &&
      (!rule.rows || (rule.rows[v.row] || []).includes(v.col))));
    /* "I want you to go": the verb on a card may be somebody else's. */
    if (said.length) return said;
    break;
  }
  if (!rule.byMeaning) return [];
  /* Put in by the learner, a *you* has to be the right one of several, and
     the English does not say which. */
  return agreed.filter((p) =>
    !(adding && ENGLISH[p] === "you") && subjects.some((s) => !!s && s.verb && s.who === ENGLISH[p]));
}

/* A wording without its opening pronoun, or "" where it has none to spare. */
function dropFrom(text: string, ask: PronounAsk, adding = false): string {
  const [first, ...rest] = tokensOf(text, ask.lang);
  if (!first || !rest.length) return "";
  const persons = personsNamed(first, ask);
  return persons.length && personsShown(persons, rest, ask, adding).length ? rest.join(" ") : "";
}

const wordings = (ask: PronounAsk) => splitForms(String((ask.item as Form).ar || ""));

/** The card's wordings with the pronoun left out, where it may be. */
export function droppedOf(ask: PronounAsk): string[] {
  if (!ask.lang.dropsSubject) return [];
  return wordings(ask).map((w) => dropFrom(w, ask)).filter(Boolean);
}

/**
 * What an answer comes to that differs from the card by its pronoun: right,
 * a near miss of the sentence without it, or null where it is neither.
 */
export function pronounAnswer(typed: string, ask: PronounAsk): PronounVerdict | null {
  if (!ask.lang.dropsSubject || !String(typed || "").trim()) return null;
  let near: PronounVerdict | null = null;
  const without = dropFrom(typed, ask, true);
  const [said] = tokensOf(typed, ask.lang);
  const starts = !!said && personsNamed(said, ask).length > 0;
  for (const full of wordings(ask)) {
    const [head] = tokensOf(full, ask.lang);
    const opens = !!head && personsNamed(head, ask).length > 0;
    const short = opens ? dropFrom(full, ask) : "";
    /* Only against an answer that left it out itself: one with the wrong
       pronoun in front is not this. */
    const tries: [string, string, string][] = short && !starts ? [[typed, short, "pronounLeft"]] : [];
    if (!opens && without) tries.push([without, full, "pronounAdded"]);
    for (const [given, ar, reason] of tries) {
      const r = ask.check(given, ar);
      if (r.ok) return { ok: true, reason, shown: full };
      if (r.reason !== "wrong" && !near) near = { ok: false, reason: r.reason };
    }
  }
  return near;
}
