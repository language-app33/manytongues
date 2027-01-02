/*
 * A link for somebody without an account to record through (0.914, the
 * owner's 8a): what it asks for, what came back, and what a teacher keeps.
 *
 * A link belongs to a space and is about one module. Whoever holds it is
 * told the module's words and may send recordings until it is closed or
 * thirty days have passed; they see no names, courses or progress. What they
 * send waits here, apart from every other recording, until a teacher has
 * listened: kept, it becomes an ordinary recording on its card, and refused,
 * it is deleted. Nothing a learner's device reads names anything in here.
 *
 * Kept out of the backups: it is work on its way, and what comes of it is on
 * the cards.
 */
import { createHash, randomBytes } from "node:crypto";
import { eachOnce, slotsOfCard } from "../src/recorded.ts";

export const LINK_DAYS = 30;
/** Recordings waiting on one link, so a link let loose fills no disk. */
export const MAX_WAITING = 400;
/** And sent through it in all, kept or not. */
const MAX_SENT = 2000;

const DAY = 86400000;
/** @param {string} token */
export const linkKey = (token) => `reclink:${token}`;
/** @param {string} org */
export const linksKey = (org) => `reclinks:${org}`;
/** @param {string} token @param {string} id */
export const takeKey = (token, id) => `rectake:${token}:${id}`;

/** @param {unknown} t */
export const isToken = (t) => typeof t === "string" && /^[a-f0-9]{24}$/.test(t);

/**
 * @typedef {{ id: string, hash: string, who: string, at: number, cardId: string, key: string, ar: string, en: string,
 *   slot: import("../src/record-on.ts").SlotAt }} Waiting
 * @typedef {{ token: string, org: string, deckId: string, title: string, lang: string, by: string, all: boolean,
 *   created: number, closed?: number, sent: number, waiting: Waiting[], done: string[] }} RecLink
 */

/** @param {any} link @returns {boolean} */
export const isOpen = (link) => !!link && !link.closed && link.created + LINK_DAYS * DAY > Date.now();

/**
 * @param {{ org: string, deckId: string, title: string, lang: string, by: string, all: boolean }} of
 * @returns {RecLink}
 */
export const newLink = (of) => ({ token: randomBytes(12).toString("hex"), ...of, created: Date.now(), sent: 0, waiting: [], done: [] });

/**
 * The words a link asks for now: the module's, less those already recorded
 * where only the missing ones were asked for, and less those already sent.
 * @param {RecLink} link
 * @param {Record<string, any>[]} cards
 */
export function wordsFor(link, cards) {
  const sent = new Set([...link.waiting.map((w) => w.key), ...link.done]);
  return eachOnce(cards.flatMap((c) => slotsOfCard(c)))
    .filter((s) => !sent.has(s.key) && (link.all || !s.clips.length))
    .map((s) => ({ key: s.key, ar: s.ar, en: s.en, lat: s.lat }));
}

/**
 * The bytes of a recording sent as a data address, or null where it is not
 * audio or not what its hash says: whoever sends it has no account.
 * @param {string} data
 * @param {string} hash
 */
export function isSound(data, hash) {
  const m = /^data:(?:audio|video)\/[a-z0-9.+-]+(?:;[a-z0-9=.,"+ -]+)*;base64,([A-Za-z0-9+/=]+)$/i.exec(data);
  return !!m && createHash("sha256").update(Buffer.from(m[1], "base64")).digest("hex") === hash;
}

/**
 * The link with a recording waiting on it, or why not. One of a word still
 * waiting takes the place of the one before it.
 * @param {RecLink} link
 * @param {import("../src/recorded.ts").Slot} slot
 * @param {{ hash: string, who: string }} take
 * @returns {{ link: RecLink, id: string, dropped: string[] } | { error: string }}
 */
export function withWaiting(link, slot, take) {
  if (!isOpen(link)) return { error: "link-closed" };
  const before = link.waiting.filter((w) => w.key === slot.key);
  if (link.waiting.length - before.length >= MAX_WAITING || link.sent >= MAX_SENT) return { error: "link-full" };
  const id = randomBytes(6).toString("hex");
  const { cardId, key, ar, en, part, at, answer, word } = slot;
  return {
    id,
    dropped: before.map((w) => w.id),
    link: {
      ...link,
      sent: link.sent + 1,
      waiting: link.waiting.filter((w) => w.key !== slot.key).concat([{
        id, hash: take.hash, who: take.who, at: Date.now(), cardId, key, ar, en,
        slot: { part, at, ar, ...(answer === undefined ? {} : { answer }), ...(word ? { word } : {}) },
      }]),
    },
  };
}

/** A link as a teacher sees it. @param {RecLink} l */
export const linkForTeacher = (l) => ({
  token: l.token, deckId: l.deckId, title: l.title, lang: l.lang, all: l.all, open: isOpen(l), created: l.created,
  until: l.created + LINK_DAYS * DAY,
  waiting: l.waiting.map(({ slot: _slot, key: _key, ...w }) => w),
});
