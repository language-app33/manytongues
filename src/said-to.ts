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
import { splitAlternatives } from "./answers.ts";
import { askLabel, contextTokens, isVerbCell, normEn, splitForms, valuesOf, verbOf } from "./languages.ts";
import { formsOf, leadOf } from "./cards.ts";
import { cellsOf, colOf, isCell, ownerOf, personsOf, rowOf } from "./verbs.ts";
import { saidByPerson, saidToPerson } from "./variables.ts";

/** A word's shape: how it is written, its gender, and whether of several. */
export interface Shape {
  ar: string;
  gender: string;
  plural: boolean;
}

/** A word that changes with who it is said of, as تعبان and تعبانة do. */
export interface Describing extends Shape {
  en: string[];
  /** Its other shapes that read the same in English. */
  kin: Shape[];
}

/** What a sentence is read by, off the cards at hand. */
export interface Held {
  /** Each person's pronoun, as the space's Pronouns screen writes it. */
  words: Record<string, string[]>;
  /** The verb forms on the learner's cards. */
  verbs: VerbWord[];
  describes: Describing[];
  /** Words with a gender of their own, as البنت in "The girl is tired". */
  nouns: Shape[];
}

/** A form's gender, and whether it is of several, by what the card says. */
export function traitsOf(unit: Record<string, any>, card: unknown, lang: Lang): { gender: string; plural: boolean } {
  const own = valuesOf(unit, lang);
  const named = `${own.gender || ""} ${own.number || ""} ${own.gender ? "" : askLabel(unit, card, lang)}`;
  return { gender: (/\b(?:masculine|feminine)\b/.exec(named) || [""])[0], plural: /\bplural\b/.test(named) };
}

/**
 * What a sentence's *you* is read from: each person's pronoun as the space
 * writes it, and the verb forms, off the cards at hand.
 */
export function heldPersons(cards: unknown[], lang: Lang): Held {
  const words: Record<string, string[]> = {};
  const verbs: VerbWord[] = [];
  const describes: Describing[] = [];
  const nouns: Shape[] = [];
  for (const card of (cards || []) as Record<string, any>[]) {
    if (!card || String(card.lang || "") !== lang.id) continue;
    if (String(card.category || "") === "pronoun" && card.person) {
      const lead = leadOf(card) as Record<string, any>;
      (words[String(card.person)] ||= []).push(...splitForms(String((lead || card).ar || "")));
    }
    for (const cell of cellsOf(card)) {
      if (!isVerbCell(cell as Record<string, any>, lang)) continue;
      for (const ar of splitForms(String(cell.ar || ""))) verbs.push({ ar, row: rowOf(cell), col: colOf(cell), card: String(card.id || "") });
    }
    if (String(card.category || "") === "pronoun") continue;
    /* A verb's cells and the endings of a word are persons, read above. */
    const forms = (formsOf(card) as Record<string, any>[])
      .filter((f) => f && String(f.ar || "").trim() && !isVerbCell(f, lang) && !(isCell(f) && ownerOf(f)));
    const meant = forms.map((f) => splitAlternatives(String(f.en || "")).map(normEn).filter(Boolean));
    const shapes = forms.map((f) => ({ ar: splitForms(String(f.ar))[0] || "", ...traitsOf(f, card, lang) }));
    shapes.forEach((shape, i) => {
      if (!shape.gender && !shape.plural) return;
      const kin = shapes.filter((k, j) => j !== i && (k.gender || k.plural) && k.ar !== shape.ar && meant[j].some((m) => meant[i].includes(m)));
      if (kin.length) describes.push({ ...shape, en: meant[i], kin });
      if (shape.gender) nouns.push(shape);
    });
  }
  return { words, verbs, describes, nouns };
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
export function listenerOf({ ar, en, lang, words, verbs, describes }: {
  ar: string;
  en: string;
  lang: Lang;
  /** Each person's pronoun, as the space's Pronouns screen writes it. */
  words: Record<string, string[]>;
  /** The verb forms on the learner's cards. */
  verbs: VerbWord[];
  /** The words on them that change with who they are said of. */
  describes?: Describing[];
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
    let said = hits.length ? [] : pronouns.filter((p) => people.includes(p.person) && sameWord(lang, token, p.ar));
    /* إنتَ and إنتِ, where the vowel is written (0.910). */
    if (new Set(said.map((p) => p.person)).size > 1 && /\p{M}/u.test(token)) {
      const word = token.replace(/[\p{P}\p{S}]+$/u, "");
      const exact = said.filter((p) => lang.check(word, p.ar, { tashkeel: "either", ignoreHamza: true }).reason === "exact");
      if (exact.length) said = exact;
    }
    const named = hits.length ? hits.map((v) => v.col) : said.map((p) => p.person);
    const each = [...new Set(named)];
    if (each.length === 1) found.add(each[0]);
    /* A word that could be two of them settles nothing by itself. */
  }
  /* Or by what it says they are: "Are you a teacher?" (0.910). */
  for (const w of saidOfWho("you", ar, en, lang, describes || [])) {
    const col = w.plural ? "you-pl" : w.gender === "feminine" ? "you-f" : "you-m";
    /* A language with two plural *you*s is told which by the word. */
    const cols = col === "you-pl" && w.gender === "feminine" && people.includes("you-pl-f") ? "you-pl-f" : col;
    if (people.includes(cols)) found.add(cols);
  }
  return found.size === 1 ? [...found][0] : "";
}

/*
 * The words a sentence says somebody *is*: "tired" in "I'm tired today",
 * "a teacher" in "Are you a teacher?". Read off the English, where being
 * something stands right after the person, so "I have a new car" says
 * nothing of the speaker though its *new* has a gender too. And "Sorry, …"
 * alone, which nobody says of anybody else.
 */
const BEING: Record<"i" | "you", string> = {
  i: "i'm|i am|i was|am i|was i|i feel|i felt|i wasn't",
  you: "you're|you are|you were|are you|were you|aren't you|weren't you|you aren't|you weren't|you feel|you look|you seem",
};
const BETWEEN = "not|also|still|so|very|really|too|always|just|already|now|quite|pretty|bit|little|a|an|the";
const OWN_WORDS = new Set(["sorry", "ready"]);

function saidOfWho(who: "i" | "you", ar: string, en: string, lang: Lang, describes: Describing[]): Describing[] {
  const text = (splitAlternatives(en)[0] || "").toLowerCase().replace(/[\u2019`]/g, "'").replace(/\s+/g, " ").trim();
  const after = [...text.matchAll(new RegExp(`(?:^|[^\\p{L}'])(?:${BEING[who]})(?: (?:${BETWEEN}))* (?=\\p{L})`, "gu"))]
    .map((m) => normEn(text.slice((m.index || 0) + m[0].length)));
  if (who === "i") {
    const opening = /^([a-z]+)(?:[,.!]|$)/.exec(text);
    if (opening && OWN_WORDS.has(opening[1])) after.push(opening[1]);
  }
  if (!after.length) return [];
  const opens = (rest: string, meaning: string) => {
    const m = meaning.replace(/^(?:a|an|the|to be) /, "");
    return !!m && (rest === m || rest.startsWith(`${m} `));
  };
  const near = describes.filter((d) => d.en.some((m) => after.some((rest) => opens(rest, m))));
  if (!near.length) return [];
  const tokens = contextTokens(ar, lang);
  /* Spelt like its other shape but for the marks, it settles nothing. */
  return near.filter((d) => tokens.some((t) => sameWord(lang, t, d.ar) && !d.kin.some((k) => sameWord(lang, t, k.ar))));
}

/** Whether a sentence's English is said by an *I* it does not tell of. */
export const asksSpeaker = (en: string): boolean =>
  /\b(?:i|me|my|mine|myself)\b|^\s*(?:sorry|ready)\b/i.test(en) && !TOLD.test(en);

/** The persons a teacher can say a sentence is said by: the table's own
    two *I*s, where it has two. */
export const speakersOf = (lang: Lang | null | undefined): string[] => {
  const spec = lang ? verbOf(lang) : null;
  const ids = spec ? personsOf(spec).map((p) => p.id).filter((id) => !!saidByPerson(id)) : [];
  return ids.length > 1 ? ids : [];
};

/** The *I* a sentence is said by — "i" a man, "i-f" a woman — or "". */
export function speakerOf({ ar, en, lang, describes }: { ar: string; en: string; lang: Lang; describes?: Describing[] }): string {
  if (!speakersOf(lang).length || !asksSpeaker(en)) return "";
  const said = new Set(saidOfWho("i", ar, en, lang, describes || []).map((w) => (w.plural ? "" : w.gender)));
  return said.size !== 1 ? "" : said.has("feminine") ? "i-f" : said.has("masculine") ? "i" : "";
}

type Asked = Parameters<typeof listenerOf>[0] & { picked?: string };

/** Who a sentence is said by and to: the teacher's pick, or what it says. */
export function peopleIn(args: Asked): { speaker: string; listener: string } {
  const picked = String(args.picked || "");
  return {
    speaker: speakersOf(args.lang).includes(picked) ? picked : speakerOf(args),
    listener: listenersOf(args.lang).includes(picked) ? picked : listenerOf(args),
  };
}

/** The lines under a sentence: "Said by a woman", "Said to a man". */
export function saidLinesOf(args: Asked): string[] {
  const { speaker, listener } = peopleIn(args);
  return [saidByPerson(speaker), saidToPerson(listener)].filter(Boolean);
}

/** The line for who it is said to alone. */
export const saidToLine = (args: Asked): string => saidToPerson(peopleIn(args).listener);

/**
 * The same sentence as another person would say it, or as it would be said
 * to another: what a learner wrote who had the words and the wrong person.
 * Each with the name of what they wrote, "masculine" (0.910).
 */
export function saidOtherwise(args: Asked): { ar: string; wrote: string }[] {
  const { ar, en, lang, words, verbs, describes = [] } = args;
  const { speaker, listener } = peopleIn(args);
  const tokens = contextTokens(ar, lang);
  const trail = (t: string) => (/[\p{P}\p{S}]+$/u.exec(t) || [""])[0];
  const out: { ar: string; wrote: string }[] = [];
  /* Every word changed together, then one at a time: half a sentence put
     right is the same mistake. */
  const add = (swap: (string | null)[], wrote: string) => {
    const at = swap.flatMap((w, i) => (w ? [i] : []));
    if (!at.length) return;
    const put = (which: number[]) => tokens.map((t, i) => (which.includes(i) ? `${swap[i]}${trail(t)}` : t)).join(" ");
    for (const which of [at, ...(at.length > 1 ? at.map((i) => [i]) : [])]) out.push({ ar: put(which), wrote });
  };
  const kinOf = (list: Describing[], t: string, want: (k: Shape) => boolean): string | null => {
    const kin = list.filter((d) => sameWord(lang, t, d.ar)).flatMap((d) => d.kin).find(want);
    return kin ? kin.ar : null;
  };
  if (speaker) {
    const other = speaker === "i-f" ? "masculine" : "feminine";
    const own = saidOfWho("i", ar, en, lang, describes);
    add(tokens.map((t) => kinOf(own, t, (k) => k.gender === other && !k.plural)), other);
  }
  if (listener) {
    const own = saidOfWho("you", ar, en, lang, describes);
    const pronouns = pronounsOf(lang, words);
    const grammar = (id: string) => ({ gender: /-f$/.test(id) ? "feminine" : "masculine", plural: /^you-pl/.test(id) });
    const mine = grammar(listener);
    for (const id of listenersOf(lang).filter((p) => p !== listener)) {
      const theirs = grammar(id);
      const swap = tokens.map((t) => {
        const cell = verbs.find((v) => v.col === listener && sameWord(lang, t, v.ar));
        if (cell) return (verbs.find((v) => v.col === id && v.row === cell.row && v.card === cell.card) || { ar: null }).ar;
        if (pronouns.some((p) => p.person === listener && sameWord(lang, t, p.ar))) return (pronouns.find((p) => p.person === id) || { ar: null }).ar;
        return kinOf(own, t, (k) => k.plural === theirs.plural && (k.plural || k.gender === theirs.gender));
      });
      add(swap, theirs.plural !== mine.plural ? (theirs.plural ? "plural" : "singular") : theirs.gender);
    }
  }
  return out;
}
