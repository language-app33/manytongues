/*
 * The card a teacher made on the homepage, waiting in their new space
 * (0.939). public/site/site.js keeps it on the device when "Start teaching"
 * is pressed: the words, what they mean, and the recording if there is
 * one. The picture is never kept, as the page says.
 */
import { KEPT } from "./card-handover.ts";
import * as API from "./courses-api.ts";
import { hashOf } from "./recording-screen.tsx";
import { base64ToBlob } from "./shared.tsx";
import { LANGUAGES } from "./languages.ts";
import type { LangId } from "./types.ts";

export interface KeptCard {
  word: string;
  mean: string;
  /** The language its words look to be in, as "fr"; "" when they could be any. */
  lang: string;
  /** Whether they wrote it, rather than leaving the page's own example. */
  own: boolean;
  /** What they most likely teach, or "". */
  teaches: string;
  /** A data URL, or "". */
  voice: string;
}

/** The card kept on this device, or null. */
export function keptCard(): KeptCard | null {
  try {
    const c = JSON.parse(localStorage.getItem(KEPT) || "null");
    const said = (x: unknown) => (typeof x === "string" ? x.trim().slice(0, 200) : "");
    if (!c || !said(c.word) || !said(c.mean)) return null;
    const voice = typeof c.voice === "string" && c.voice.startsWith("data:audio/") ? c.voice : "";
    return { word: said(c.word), mean: said(c.mean), lang: said(c.lang), own: c.own === true, teaches: said(c.teaches), voice };
  } catch {
    return null;
  }
}

/** Whether it goes in a course of this language: always if they wrote it, and the page's example only in its own. */
export const suits = (card: KeptCard | null, lang: LangId): card is KeptCard =>
  !!card && (card.own || lang.split("-")[0] === card.lang);

/** The language to start from: the page's they came from (`?start=teach&lang=fr`), or what the card says; "" for neither. */
export function likelyLang(search: string, card: KeptCard | null): LangId | "" {
  const want = new URLSearchParams(search || "").get("lang") || (card ? card.teaches : "");
  return want ? (Object.keys(LANGUAGES) as LangId[]).find((id) => id.split("-")[0] === want) || "" : "";
}

/**
 * Put in a first module of the course the space opens with. If it cannot
 * be, the space is open all the same: the card stays on the device, and
 * nothing is said, since making it again takes a moment.
 */
export async function placeFirstCard(card: KeptCard, lang: LangId, key: string): Promise<void> {
  try {
    let clip: { hash: string; data: string } | undefined;
    if (card.voice) clip = { hash: await hashOf(base64ToBlob(card.voice)), data: card.voice };
    await API.firstCard(key, "My first module", lang, { ar: card.word, en: card.mean, lang, clips: clip ? [clip.hash] : [] }, clip);
    localStorage.removeItem(KEPT);
  } catch {
    /* As above. */
  }
}
