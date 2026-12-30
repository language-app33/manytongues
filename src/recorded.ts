/*
 * The recordings a space holds, read off its cards (0.912): whose voice each
 * is, for the Recordings tab. Pure.
 */
import { clipsOfSystem } from "./numbers/schema.ts";
import type { NumberSystem, TimeSystem } from "./numbers/types.ts";
import { pickedFrom } from "./dialogs.ts";
import { formsOf } from "./cards.ts";
import { ownAnswers } from "./record-on.ts";
import type { SlotAt } from "./record-on.ts";
import { isAsked } from "./scheduler.ts";
import { hasSlots } from "./variables.ts";
import { saidName } from "./speakers.ts";
import type { LangVoices } from "./speakers.ts";

export interface Recorded {
  hash: string;
  slow: boolean;
  /** Who is speaking, as they are called now; empty where nobody said. */
  who: string;
  /** What it is of, and the card it is on. */
  ar: string;
  en: string;
  cardId: string;
}

type Part = { ar?: string; en?: string; text?: string; clips?: string[]; slowClips?: string[]; voices?: Record<string, string>; answers?: unknown };
type CardLike = { id?: string; lang?: string; forms?: unknown; lines?: unknown };

/** A card's words and lines, each of which may be recorded. */
export const partsOf = (card: CardLike): Part[] =>
  [card.forms, card.lines].flatMap((list) => (Array.isArray(list) ? (list as Part[]) : [])).filter(Boolean);

/** Every recording on these cards in one language, once each. */
export function recordedIn(cards: CardLike[], lang: string, v: LangVoices): Recorded[] {
  const out = new Map<string, Recorded>();
  for (const card of cards) {
    if (card.lang !== lang) continue;
    for (const part of partsOf(card)) {
      /* An answer's own first: it says which of two spellings is heard. */
      const answers = (Array.isArray(part.answers) ? (part.answers as Part[]) : []).filter(Boolean);
      for (const x of [...answers, part]) {
        for (const [list, slow] of [[x.clips, false], [x.slowClips, true]] as const) {
          for (const hash of list || []) {
            if (out.has(hash)) continue;
            out.set(hash, {
              hash,
              slow,
              who: saidName(v, (part.voices && part.voices[hash]) || ""),
              ar: String(x.ar || x.text || part.ar || ""),
              en: String(part.en || ""),
              cardId: String(card.id || ""),
            });
          }
        }
      }
    }
  }
  return [...out.values()];
}

/** The names on them as written, by language, for the ones to offer. */
export function namesUsed(cards: CardLike[], systems: { languageId?: string; voices?: Record<string, string> }[]): Record<string, string[]> {
  const out: Record<string, Set<string>> = {};
  const add = (lang: string, voices?: Record<string, string>) => {
    for (const n of Object.values(voices || {})) if (n) (out[lang] || (out[lang] = new Set())).add(n);
  };
  for (const c of cards) for (const p of partsOf(c)) add(String(c.lang || ""), p.voices);
  for (const s of systems) add(String(s.languageId || ""), s.voices);
  return Object.fromEntries(Object.entries(out).map(([lang, names]) => [lang, [...names]]));
}

export type SystemLike = NumberSystem | TimeSystem;

/** The recordings in the numbers and times of a language. */
export function clipsHeld(systems: SystemLike[], lang: string): { hash: string; who: string }[] {
  const out = new Map<string, string>();
  for (const s of systems) {
    if (s.languageId !== lang) continue;
    for (const hash of clipsOfSystem(s)) out.set(hash, (s.voices || {})[hash] || "");
  }
  return [...out].map(([hash, who]) => ({ hash, who }));
}

/* ---- what is recorded and what is missing (0.913) ---- */

export interface Slot extends SlotAt {
  /** Its own among every slot of the space. */
  key: string;
  cardId: string;
  en: string;
  lat: string;
  /** Its recordings, both speeds, the ordinary ones first. */
  clips: string[];
  voices: Record<string, string>;
}

/**
 * Everything on a card that a learner could hear: its forms, each accepted
 * answer of them, and a conversation's lines. Not a sentence with a blank in
 * it, which has no one voice; not a form that is never asked; and not a line
 * that is another card's sentence, which is recorded there.
 */
export function slotsOfCard(card: CardLike): Slot[] {
  const cardId = String(card.id || "");
  const out: Slot[] = [];
  const add = (part: "forms" | "lines", at: number, held: any) => {
    if (!held || !String(held.ar || "").trim() || hasSlots(held)) return;
    const voices = held.voices || {};
    const said = (x: any): string[] => [...new Set([...(x.clips || []), ...(x.slowClips || [])])] as string[];
    const answers = ownAnswers(held);
    /* A card written before answers had recordings of their own keeps them
       on the form, for all of them. */
    if (answers.length && (!said(held).length || answers.some((a) => said(a).length))) {
      answers.forEach((a, answer) => {
        if (!String(a.text || "").trim()) return;
        out.push({
          key: `${cardId}/${part}/${at}/${answer}`, cardId, part, at, answer, voices, clips: said(a),
          ar: String(a.text), en: String(held.en || ""), lat: String(a.lat || ""),
        });
      });
      return;
    }
    out.push({
      key: `${cardId}/${part}/${at}`, cardId, part, at, voices, clips: said(held),
      ar: String(held.ar), en: String(held.en || ""), lat: String(held.lat || ""),
    });
  };
  const lines = Array.isArray(card.lines) ? (card.lines as any[]) : [];
  if (lines.length) lines.forEach((l, i) => { if (l && !pickedFrom(l)) add("lines", i, l); });
  else formsOf(card as any).forEach((f: any, i: number) => { if (isAsked(f)) add("forms", i, f); });
  return out;
}

/** Whether it is missing: from everybody, or from one voice. */
export const isMissing = (s: Slot, v: LangVoices, voice = ""): boolean =>
  !(voice ? s.clips.some((h) => saidName(v, s.voices[h] || "") === voice) : s.clips.length);

/** How many of a card's words are recorded, of how many. */
export function countOf(card: CardLike): { done: number; of: number } {
  const slots = slotsOfCard(card);
  return { done: slots.filter((s) => s.clips.length).length, of: slots.length };
}
