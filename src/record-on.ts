/*
 * A recording put on the word it is of, without the card being opened
 * (0.913): what "Record the missing words" sends, one word at a time.
 *
 * Pure, and read by the server, which writes the card.
 */

import { wordClipsIn, wordClipsOf, wordKey, wordsOfPair } from "./people.ts";
import type { PairSide } from "./people.ts";

/** One thing a card says that can be recorded: a form, one of a form's
    accepted answers, or a line of a conversation or text. */
export interface SlotAt {
  /** The list on the card it is in. */
  part: "forms" | "lines";
  at: number;
  /** Which of several accepted answers; absent where the form has one. */
  answer?: number;
  /** Which of the two words of a pair of people (0.962). */
  word?: PairSide;
  /** As written, which is what finds it again when the card has moved on. */
  ar: string;
}
export interface Take {
  hash: string;
  slow?: boolean;
  who?: string;
  /** The recording it takes the place of. */
  over?: string;
}

/** How many one word holds, each speed. */
export const MAX_TAKES = 12;

type Held = Record<string, any>;
const isObj = (v: unknown): v is Held => !!v && typeof v === "object" && !Array.isArray(v);
const listOf = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : []);
const trim = (v: unknown): string => String(v || "").trim();

/** The answers of a form that are recorded each on its own. */
export const ownAnswers = (part: Held): Held[] =>
  Array.isArray(part.answers) && part.answers.filter((a: unknown) => isObj(a) && trim(a.text)).length > 1 ? part.answers : [];

const saysIt = (part: unknown, slot: SlotAt): boolean => isObj(part) && (slot.word
  ? wordKey(wordsOfPair(part.ar)[slot.word]) === wordKey(slot.ar)
  : slot.answer === undefined
  ? trim(part.ar) === trim(slot.ar)
  : ownAnswers(part).some((a) => isObj(a) && trim(a.text) === trim(slot.ar)));

/**
 * The card with the recording on that word, or null where the card says it
 * nowhere any more. Found by where it was, then by what it says: a teacher
 * may have added a form above it since.
 */
export function withTake<T extends object>(card: T, slot: SlotAt, take: Take): T | null {
  const list = (card as Held)[slot.part];
  if (!Array.isArray(list)) return null;
  const at = saysIt(list[slot.at], slot) ? slot.at : list.findIndex((p) => saysIt(p, slot));
  if (at < 0) return null;
  const key = take.slow ? "slowClips" : "clips";
  const put = (held: unknown): string[] => {
    const was = listOf(held).filter((h) => h !== take.hash);
    const i = take.over ? was.indexOf(take.over) : -1;
    const next = i < 0 ? was.concat([take.hash]) : [...was.slice(0, i), take.hash, ...was.slice(i + 1)];
    return next.slice(-MAX_TAKES);
  };
  /* A word of a pair keeps its own, apart from any of the two together. */
  const pair = slot.word ? wordClipsOf(list[at]) : null;
  const part: Held = pair && slot.word
    ? { ...list[at], wordClips: { ...pair, [slot.word]: { ...pair[slot.word], [key]: put(pair[slot.word][key]) } } }
    : { ...list[at], [key]: put(list[at][key]) };
  if (slot.answer !== undefined) {
    const answers = ownAnswers(part);
    const n = isObj(answers[slot.answer]) && trim(answers[slot.answer].text) === trim(slot.ar)
      ? slot.answer : answers.findIndex((a) => isObj(a) && trim(a.text) === trim(slot.ar));
    part.answers = answers.map((a, i) => (i === n ? { ...a, [key]: put(a[key]) } : a));
    /* The form holds every recording of its answers, once each: see
       packAnswers. */
    part[key] = [...new Set([...listOf(part[key]), ...answers.flatMap((a, i) => listOf(i === n ? part.answers[i][key] : a[key]))])]
      .filter((h) => h !== take.over || h === take.hash);
  }
  const voices: Record<string, string> = { ...(isObj(part.voices) ? part.voices : {}) };
  if (take.over && ![...listOf(part.clips), ...listOf(part.slowClips), ...wordClipsIn(part)].includes(take.over)) delete voices[take.over];
  if (take.who) voices[take.hash] = take.who;
  else delete voices[take.hash];
  if (Object.keys(voices).length) part.voices = voices;
  else delete part.voices;
  return { ...card, [slot.part]: list.map((p, i) => (i === at ? part : p)) };
}
