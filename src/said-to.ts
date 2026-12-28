/*
 * Who a written sentence is said to (0.891).
 *
 * "Do you like bread?" is one English sentence and, in Arabic or Hebrew,
 * three or four: to a man, to a woman, to several people. A sentence made
 * of blanks has said which since 0.851 (`saidOf`); one the teacher wrote
 * out whole said nothing, and learners who guessed the wrong *you* were
 * marked wrong for it, reported three times in two days.
 *
 * The teacher's own answer comes first (`saidTo` on the card). Without
 * one, the sentence usually says it itself: its verb, where that verb is
 * on one of the learner's cards, or the pronoun written in it. Anything
 * short of one clear person says nothing, since a wrong line is worse than
 * none.
 *
 * Nothing here knows a language: the persons are the columns of the pack's
 * own verb table, and a language whose verbs do not change has none.
 */

import type { Lang } from "./types.ts";
import { pronounsOf, sameWord, type VerbWord } from "./dropped-pronoun.ts";
import { contextTokens, isVerbCell, splitForms, verbOf } from "./languages.ts";
import { leadOf } from "./cards.ts";
import { cellsOf, colOf, personsOf, rowOf } from "./verbs.ts";
import { saidToPerson } from "./variables.ts";

/**
 * What a sentence's *you* is read from: each person's pronoun as the space
 * writes it, and the verb forms, off the cards at hand.
 */
export function heldPersons(cards: unknown[], lang: Lang): { words: Record<string, string[]>; verbs: VerbWord[] } {
  const words: Record<string, string[]> = {};
  const verbs: VerbWord[] = [];
  for (const card of (cards || []) as Record<string, any>[]) {
    if (!card || String(card.lang || "") !== lang.id) continue;
    if (String(card.category || "") === "pronoun" && card.person) {
      const lead = leadOf(card) as Record<string, any>;
      (words[String(card.person)] ||= []).push(...splitForms(String((lead || card).ar || "")));
    }
    for (const cell of cellsOf(card)) {
      if (!isVerbCell(cell as Record<string, any>, lang)) continue;
      for (const ar of splitForms(String(cell.ar || ""))) verbs.push({ ar, row: rowOf(cell), col: colOf(cell) });
    }
  }
  return { words, verbs };
}

/** The persons a teacher can pick from: the table's own *you*s. */
export const listenersOf = (lang: Lang | null | undefined): string[] => {
  const spec = lang ? verbOf(lang) : null;
  return spec ? personsOf(spec).map((p) => p.id).filter((id) => /^you-/.test(id) && !!saidToPerson(id)) : [];
};

/* English that already says which *you* it is. */
const TOLD = /\([^)]*\b(?:m|f|pl|sg|masc|fem|masculine|feminine|plural|singular)\b[^)]*\)|\by(?:ou )?(?:'?all)\b|\byou (?:guys|two|both|ladies)\b|\b(?:both|all) of you\b/i;
const YOU = /\b(?:you|your|yours|yourself|yourselves)\b/i;

/** Whether a sentence's English speaks to somebody and does not say to whom. */
export const asksListener = (en: string): boolean => YOU.test(en) && !TOLD.test(en);

/* The other people the English names, as the table's columns begin. */
const othersIn = (en: string): Set<string> => {
  const said = new Set(en.toLowerCase().replace(/[’`]/g, "'").match(/[a-z]+/g) || []);
  return new Set(["i", "he", "she", "we", "they"].filter((w) => said.has(w)));
};

/** The one *you* a sentence is said to, by its table column, or "". */
export function listenerOf({ ar, en, lang, words, verbs }: {
  ar: string;
  en: string;
  lang: Lang;
  /** Each person's pronoun, as the space's Pronouns screen writes it. */
  words: Record<string, string[]>;
  /** The verb forms on the learner's cards. */
  verbs: VerbWord[];
}): string {
  const people = listenersOf(lang);
  if (!people.length || !asksListener(en)) return "";
  const others = othersIn(en);
  const pronouns = pronounsOf(lang, words);
  const found = new Set<string>();
  for (const token of contextTokens(ar, lang)) {
    let hits = verbs.filter((v) => sameWord(lang, token, v.ar));
    /* بتاكل is *she eats* as well as *you eat*: where the English has a
       *she* too, the word may be hers. */
    if (hits.some((v) => others.has(v.col.replace(/-f$/, "")))) continue;
    hits = hits.filter((v) => people.includes(v.col));
    /* Spelt alike, told apart by the marks where they are written. */
    if (new Set(hits.map((v) => v.col)).size > 1) {
      const exact = hits.filter((v) => lang.check(token, v.ar, { tashkeel: "either", ignoreHamza: true }).ok);
      if (exact.length) hits = exact;
    }
    const named = hits.length ? hits.map((v) => v.col) : pronouns.filter((p) => people.includes(p.person) && sameWord(lang, token, p.ar)).map((p) => p.person);
    const each = [...new Set(named)];
    if (each.length === 1) found.add(each[0]);
    /* A word that could be two of them settles nothing by itself. */
  }
  return found.size === 1 ? [...found][0] : "";
}

/** The line under a sentence: the teacher's pick, or what it says itself. */
export function saidToLine(args: Parameters<typeof listenerOf>[0] & { picked?: string }): string {
  const picked = String(args.picked || "");
  const person = picked && listenersOf(args.lang).includes(picked) ? picked : listenerOf(args);
  return saidToPerson(person);
}

