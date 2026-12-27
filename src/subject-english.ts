/*
 * A verb's English with its subject put back.
 *
 * A teacher filling a verb's table often types the meaning of a person's
 * box without the person: "likes" under *she*, "like" under *you*. The
 * Arabic carries who it is in its own letters — بتحب is *she likes* and
 * *you (m) like* — so a learner turning it into English writes the
 * subject, and was marked wrong for it: "She likes" against "Likes". A
 * learner reported exactly that (0.826).
 *
 * So where a box's English starts with no subject, it is also accepted
 * with the subject of that box in front of it and the verb agreeing:
 * "she likes" for *she*, "you like" for *you*. Which persons a word can be
 * is the table's to say — بتحب is two boxes spelt the same, and each is
 * read with its own subject (see twinsOf in the trainer, which marks a
 * word right against any box it reads the same as).
 *
 * About English and nothing else, the way beReadings is: which form of
 * the verb follows *she* is a fact of the language every card is
 * explained in. A meaning that already names a subject, or is not a
 * finite verb — "to like" — is left alone.
 */

import { personEnglish } from "./variables.ts";

const SUBJECTS = new Set(["i", "you", "he", "she", "it", "we", "they"]);

/* Words that never take an ending: *she can*, *you can*. */
const UNCHANGED = new Set([
  "can", "could", "will", "would", "shall", "should", "must", "may", "might",
  "can't", "cannot", "couldn't", "won't", "wouldn't", "shouldn't", "mustn't", "mightn't",
]);

/* The verbs whose third person is not the regular one, both ways. */
const THIRD: Record<string, string> = { have: "has", do: "does", go: "goes", "don't": "doesn't", "haven't": "hasn't" };
const BASE: Record<string, string> = Object.fromEntries(Object.entries(THIRD).map(([b, t]) => [t, b]));

/* The *s* form of a verb that is not already one. */
function thirdOf(w: string): string {
  if (THIRD[w]) return THIRD[w];
  if (BASE[w] || UNCHANGED.has(w) || /ed$/.test(w)) return w;
  if (/[^s]s$/.test(w)) return w;
  if (/[^aeiou]y$/.test(w)) return `${w.slice(0, -1)}ies`;
  if (/(s|sh|ch|x|z|o)$/.test(w)) return `${w}es`;
  return `${w}s`;
}

/* The plain form of a verb that is the *s* form. */
function baseOf(w: string): string {
  if (BASE[w]) return BASE[w];
  if (THIRD[w] || UNCHANGED.has(w)) return w;
  if (/[^aeiou]ies$/.test(w)) return `${w.slice(0, -3)}y`;
  if (/(ss|sh|ch|x|z)es$/.test(w)) return w.slice(0, -2);
  if (/[^s]s$/.test(w)) return w.slice(0, -1);
  return w;
}

/* The verb that follows one subject, from the verb as the meaning wrote it. */
function agreeing(verb: string, who: string): string {
  const w = verb.toLowerCase();
  const third = who === "he" || who === "she" || who === "it";
  if (w === "is" || w === "am" || w === "are") return who === "i" ? "am" : third ? "is" : "are";
  if (w === "isn't" || w === "aren't") return third ? "isn't" : who === "i" ? "am not" : "aren't";
  if (w === "was" || w === "were") return who === "i" || third ? "was" : "were";
  if (w === "wasn't" || w === "weren't") return who === "i" || third ? "wasn't" : "weren't";
  return third ? thirdOf(w) : baseOf(w);
}

/**
 * A meaning with the subject of one column of a verb's table in front of
 * it, or "" where nothing is to be added: the meaning names its subject
 * already, is not a verb that agrees with one, or the column is nobody
 * English has a pronoun for.
 */
export function withSubject(meaning: string | null | undefined, col: string | null | undefined): string {
  const text = String(meaning || "").trim();
  const person = personEnglish(col);
  if (!text || !person) return "";
  const words = text.split(/\s+/);
  const first = words[0].toLowerCase();
  if (SUBJECTS.has(first) || first === "to" || /^(let's|let)$/.test(first)) return "";
  /* "you (m)" is *you*: the note is for the box, not for the sentence. */
  const who = person.who.replace(/\s*\([^)]*\)\s*/g, "").trim();
  if (!who) return "";
  const verb = agreeing(words[0], who.toLowerCase());
  return [who, verb, ...words.slice(1)].join(" ");
}

/**
 * A verb's meaning as it stands after its subject: *he wrote* is *wrote*,
 * *you (m) write* is *write*. A meaning written without its person is made
 * to agree with the column where `agree` says the row is one that agrees —
 * *write* under *she* is *writes* — and *to be* always is. For a verb's
 * example, whose subject is written apart from it.
 */
export function verbAfterSubject(meaning: string | null | undefined, col: string | null | undefined, agree: boolean): string {
  const text = String(meaning || "").trim().replace(/\s*\([^)]*\)\s*$/, "").trim();
  const [first = "", ...rest] = text.split(/\s+/);
  if (SUBJECTS.has(first.toLowerCase())) return rest.join(" ").replace(/^\([^)]*\)\s*/, "").trim();
  const person = personEnglish(col);
  if (!first || first.toLowerCase() === "to" || !person) return "";
  const who = person.who.split(" ")[0].toLowerCase();
  const verb = agree || /^(is|am|are|was|were|isn't|aren't|wasn't|weren't)$/i.test(first) ? agreeing(first, who) : first;
  return [verb, ...rest].join(" ");
}
