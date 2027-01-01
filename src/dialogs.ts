/*
 * Dialogs: a card that holds a conversation.
 *
 * A word card teaches a word. A phrase card gives that word somewhere it
 * turned up. A dialog gives it someone to say it to and something that
 * comes back — the part of a language no flashcard has ever held.
 *
 * A dialog is one card. It carries its speakers, its lines in order, and
 * which speaker the learner plays; each line carries the same three fields
 * every form of a card carries — the script, the meaning, the second
 * writing — plus its own progress, so a line is drilled in its own right
 * exactly as a plural is.
 *
 *     {
 *       kind: "dialog",
 *       en: "At the door",            the scene, in the learner's language
 *       speakers: ["Layla", "Karim"],
 *       you: 1,                       the part the learner takes, or null
 *       lines: [{ id, who: 0, ar, lat, en, recs, uses, s }, ...],
 *     }
 *
 * Nothing here needs a recording. A scene with no sound in it is the
 * ordinary case, not a broken one: every exercise below is asked with
 * words on a screen, and a recording — where a teacher happens to have one
 * — is a second route to a question that already exists, which is how the
 * app already treats hearing a word against reading it.
 *
 * This is a plain module for the same reason scheduler.ts is: anything
 * that decides what a learner is asked belongs somewhere a test can reach
 * without the app around it. Nothing here reads the DOM, React state, or
 * any module-level mutable, and nothing picks at random:
 * which three replies are offered and which order the lines arrive in are
 * both worked out from the ids, so a re-render is the same question.
 */

import type { Item, Line } from "./types.ts";
import { PICK_OPTIONS, optionsFor, shuffledBy } from "./chance.ts";
import { leadOf } from "./cards.ts";
import { splitAlternatives } from "./answers.ts";
import { cleanMarks, songOf } from "./song.ts";

/* A card, a line of one, or the half-written draft in an editor.
   Deliberately open: the same questions are asked of all three, and only
   the first is an Item. */
export type Scene = Record<string, any> | null | undefined;

/* One turn: a form with a speaker on it, declared beside Item in types.ts
   because that is where it is stored. Re-exported here so that a caller
   working on dialogs has the word to hand without a second import — and
   because a caller reaching for two Lines from two places is exactly the
   divergence this file exists to prevent. */
export type { Line };

/* Where a unit stands in the scene it belongs to. */
export interface Placed {
  card: Item;
  at: number;
}

/*
 * The place a scene's own word stands: the whole of it, rather than any
 * one turn.
 *
 * A conversation carries two kinds of question — the ones about the
 * conversation (read it through, put it back in order) and the ones about
 * a turn in it. The first used to be asked of the card itself, because the
 * card *was* its own first form; since 0.138 a card is a list of forms and
 * its own word is the first of them, so the whole-scene questions are
 * asked of that word. This is how it says which scene it is the word of —
 * the same question a line answers, with the same answer shape.
 */
export const WHOLE_SCENE = -1;

export const DIALOG_KIND = "dialog";

/* Two people, unless a scene says otherwise. Named A and B rather than
   left unnamed: a line belongs to somebody, and "A" is a worse name than
   "Layla" but a better one than nothing. */
export const DEFAULT_SPEAKERS: string[] = ["A", "B"];

/* More than four people in a short scene stops being a conversation and
   starts being a play, and every one of them costs a column in the
   editor. */
export const MAX_SPEAKERS = 4;

/* What a scene needs before each exercise is worth asking. Ordering three
   lines is a puzzle; ordering two is a coin toss, and picking a reply
   with only one other line to offer is the same. */
export const MIN_ORDER_LINES = 3;
export const MIN_PICK_LINES = 3;

/* How many replies "Pick the reply" puts up: the same few as every other
   question that offers a choice, named once in chance.ts. */
export { PICK_OPTIONS } from "./chance.ts";

/*
 * The two answers to "could you follow all of it".
 *
 * Words rather than a true and a false, because they travel in the same
 * place every other answer travels — the box that holds what the learner
 * typed — and a bare "true" sitting in a stored session says nothing about
 * what was asked.
 */
export const SELF_ALL = "all of it";
export const SELF_SOME = "not all";

/* The learner's ordering, and their turns, both travel as one string —
   the answer box holds a string, and every other exercise's answer is one
   too. These are the separators, kept here so the reader and the writer
   cannot disagree about them. */
export const ORDER_SEP = "|";
/* A newline, because a turn is typed into a single-line box and a person
   therefore cannot put one inside an answer. A space could not say that:
   half the answers in this app have a space in them. */
export const PART_SEP = "\n";

/* Everything here takes a plain record rather than an Item: the same
   questions are asked of a stored card, of one of its lines, and of the
   half-written draft in the editor, and only the first of those is an
   Item. What each one reads is named in the comment above it. */
/*
 * A card with turns on it is a conversation.
 *
 * Asked of the lines rather than of a `kind` label, because the label is a
 * second place the same fact is written and the two can disagree — and did.
 * A stored card carries its turns but no label (the server has never had a
 * field for one), so every teacher's screen that asked the label got "no":
 * a conversation opened for editing arrived in the word editor, with the
 * whole scene out of reach behind it.
 *
 * Only a conversation ever has lines, so the lines are the fact and the
 * label is a summary of it — which is how the learner's copy has always
 * derived its own (see cardToItem).
 */
export const isDialog = (it: Scene): boolean => linesOf(it).length > 0;

export const linesOf = (it: Scene): Line[] => (it && it.lines) || [];

/*
 * The two kinds of scene.
 *
 * A scene is lines in order, read through and drilled a line at a time. A
 * conversation has people saying them — speakers, sides of the page, a
 * part for the learner, the reply to choose and the order to put back. A
 * text has nobody saying them: it is prose, read as a paragraph, and asked
 * only as a whole. Everything else about the two is the same card, which
 * is why they are one kind with a subtype rather than two kinds — the way
 * a word is one kind whether it is a noun or a verb.
 *
 * Stored as `sceneKind: "text"` on a text and nothing on a conversation,
 * so every scene written before texts existed is the conversation it was.
 */
export type SceneKind = "conversation" | "text";
export const CONVERSATION: SceneKind = "conversation";
export const TEXT: SceneKind = "text";

export const sceneKindOf = (it: Scene): SceneKind => (it && it.sceneKind === TEXT ? TEXT : CONVERSATION);

/** A scene nobody speaks: prose, with no speakers and no parts. */
export const isText = (it: Scene): boolean => sceneKindOf(it) === TEXT;

/*
 * A text's lines as the paragraph a reader is shown.
 *
 * A sentence card is usually written without a full stop — it is a frame,
 * and nobody punctuates a frame — so joining a text's sentences as they
 * stand ran them into one another: "Rami lives here Sami loves it". Each
 * is ended with a full stop where it has no closing mark of its own, in
 * any of the scripts a pack writes (the Arabic question mark included),
 * and a line with nothing in that field is left out rather than stopped.
 *
 * "Closing mark" is read off Unicode's own classes — ending punctuation,
 * closing quotes and brackets — rather than off a list of the marks one
 * script uses, so Arabic's ؟ and a fourth language's full stop are both
 * already in it. A comma and the like are not: a line ending in one is not
 * finished.
 */
const CLOSERS = /(?![,\u060C\u3001*#%&@/\\])[\p{Po}\p{Pf}\p{Pe}]$/u;
export function proseOf(lines: Record<string, any>[], field: "ar" | "lat" | "en"): string {
  return (lines || [])
    .map((l) => String((l && l[field]) || "").trim())
    .filter(Boolean)
    .map((t) => (CLOSERS.test(t) ? t : `${t}.`))
    .join(" ");
}

/*
 * A line picked from a sentence card rather than typed into the scene.
 *
 * `from` is the sentence card's id. The line keeps a copy of the
 * sentence's words, so a reader that cannot see the sentence card — a
 * student whose decks do not hold it, a screen that was handed the scene
 * alone — still has a line to show. Whoever *can* see the sentence card
 * reads the line through `pickedLine`, so an edit to the sentence reaches
 * every scene it is in.
 */
export const pickedFrom = (line: Scene): string => String((line && line.from) || "");

/* What a line takes from the sentence it was picked from: the words, the
   recordings, the narrowing of its blanks, and the words it teaches. Its
   own name, speaker and cast stay the line's, because those are about
   this scene rather than about the sentence. */
const PICKED_FIELDS = ["ar", "en", "lat", "clips", "slowClips", "recs", "tenses", "agrees", "uses"];

/**
 * A picked line with the sentence card's current words in it.
 *
 * The sentence's own first form, which is the sentence itself; a card's
 * other forms are other ways of saying it and a scene says one thing. A
 * field the sentence has not got is taken off the line rather than left
 * over from the copy — narrowing a blank and then widening it again must
 * widen it here too. No sentence to read, and the line is what it was.
 */
export function pickedLine<T extends Record<string, any>>(line: T, source: Scene): T {
  if (!source || !pickedFrom(line)) return line;
  const forms = Array.isArray(source.forms) ? source.forms : [];
  const lead: Record<string, any> = forms[0] || source;
  const out: Record<string, any> = { ...line };
  for (const field of PICKED_FIELDS) {
    const from = field === "uses" ? source.uses : lead[field];
    if (from === undefined || from === null) delete out[field];
    else out[field] = from;
  }
  return out as T;
}

/**
 * A scene with every picked line read from its sentence, where the
 * sentence can be found. The same object back where nothing was picked,
 * which is almost every scene — so a caller can tell "nothing to do" by
 * identity.
 */
export function withPickedLines<T extends Record<string, any>>(card: T, lookup: (id: string) => Scene): T {
  const lines = linesOf(card);
  if (!lines.some((l) => pickedFrom(l))) return card;
  return { ...card, lines: lines.map((l) => (pickedFrom(l) ? pickedLine(l, lookup(pickedFrom(l))) : l)) };
}

export function speakersOf(it: Scene): string[] {
  const named: unknown[] = (it && it.speakers) || [];
  const out = named.map((n) => String(n || "").trim()).filter(Boolean);
  return out.length ? out.slice(0, MAX_SPEAKERS) : DEFAULT_SPEAKERS.slice();
}

/* Who said it. A line whose speaker has been deleted since falls back to
   the first, which is wrong in a way that is visible rather than a crash
   in a way that is not. */
export function speakerName(it: Scene, who: number): string {
  const names = speakersOf(it);
  return names[who] || names[0];
}

/*
 * The part the learner takes — and the ordinary case of not saying.
 *
 * A scene does not have to name one. Most conversations are worth holding
 * up from either end, and asking a teacher to commit to a side before they
 * have finished writing the second line is asking them a question they
 * have no reason to have an answer to. So `you` may be left unset, and
 * when it is the question picks the part rather than the card.
 *
 * `namedPart` is what the card says: an index, or null for "whoever". It
 * is what every screen that copies a card round-trips, so that opening a
 * scene and saving it again does not quietly decide for the teacher.
 */
export const NO_PART = null;

export function namedPart(it: Scene): number | null {
  const said = it && it.you;
  if (said === null || said === undefined || said === "") return NO_PART;
  const n = Number(said);
  if (!Number.isFinite(n)) return NO_PART;
  return Math.max(0, Math.min(speakersOf(it).length - 1, Math.round(n)));
}

/*
 * The parts there are to play, in the order a learner should be given them.
 *
 * Only speakers who actually say something: a scene with a third name typed
 * into the editor and no line under it has two parts, not three. The one
 * who opens the scene comes last, because a conversation is met the way it
 * is written — somebody says something and you answer — so the first part
 * offered is the answering one, which is what a scene that named no part
 * has always been drilled as.
 */
export function partsToPlay(it: Scene): number[] {
  const seen = speakingParts(it);
  return seen.length > 1 ? seen.slice(1).concat(seen.slice(0, 1)) : seen;
}

/* Who actually says something, in the order they first say it. The opener
   leads, which is what makes the order worth having. */
export function speakingParts(it: Scene): number[] {
  const seen: number[] = [];
  /* Nobody speaks a text, so it has no parts and no sides. */
  if (isText(it)) return seen;
  for (const line of linesOf(it)) {
    const who = Number(line && line.who) || 0;
    if (!seen.includes(who)) seen.push(who);
  }
  return seen;
}

/*
 * Which side of the page a speaker's turns sit on.
 *
 * Two people talking is the shape every messaging app in the world has
 * settled on, and for the same reason: with one of them down each side,
 * whose turn it is is answered by where it sits rather than by reading a
 * name. A scene of three or four cannot be two columns, so it stays a list
 * and keeps the names doing that work.
 *
 * The one who opens takes the leading side. Not the learner's own part,
 * which would be the other obvious rule: a card may leave the part unset
 * and the question then picks a different one each time, so a scene would
 * reflect itself between sittings — and the readout, where nobody is
 * playing anything, would have no side to take at all.
 *
 * A scene being written counts the speakers it names as well as the ones
 * who have said something, so the second column is there before the second
 * person has any words in it. Without that, the editor would rearrange
 * itself under a teacher the moment they filled in the reply.
 */
export function sidesOf(it: Scene): number[] {
  if (isText(it)) return [];
  const seen = speakingParts(it);
  const named = speakersOf(it).length;
  for (let who = 0; who < named; who++) if (!seen.includes(who)) seen.push(who);
  return seen;
}

export const SIDES = 2;

export const isTwoSided = (it: Scene): boolean => sidesOf(it).length === SIDES;

/*
 * Which side, as a number, or null where the scene has no sides.
 *
 * Null rather than 0, so a caller cannot put a three-hander down the left
 * by forgetting to ask whether it had sides at all.
 */
export function sideOf(it: Scene, who: number): number | null {
  const sides = sidesOf(it);
  if (sides.length !== SIDES) return null;
  const at = sides.indexOf(Number(who) || 0);
  return at < 0 ? 0 : at;
}

/*
 * Whose turns the learner produces this time round.
 *
 * A card that names a part always gives that one. A card that does not
 * rotates through the parts by how often it has been asked, so a two-hander
 * met twice has been held up from both ends — which is the whole reason a
 * teacher is allowed to leave it unset. `turn` is the count of askings, not
 * a random draw: nothing in this module picks at random, so a re-render is
 * the same question.
 */
export function youOf(it: Scene, turn = 0): number {
  const said = namedPart(it);
  if (said !== NO_PART) return said;
  const parts = partsToPlay(it);
  if (!parts.length) return 0;
  const at = Math.abs(Math.round(Number(turn) || 0)) % parts.length;
  return parts[at];
}

export const yourLines = (it: Scene, turn = 0): Line[] =>
  linesOf(it).filter((l) => (l.who || 0) === youOf(it, turn));

/* Where a line stands in its scene, and which scene that is. Built from
   the whole card list rather than kept on the line, so a line never holds
   a pointer back to its own card that an edit could leave stale. */
export function buildDialogIndex(items: Item[]): Map<string, Placed> {
  const index = new Map<string, Placed>();
  for (const card of items || []) {
    if (!isDialog(card)) continue;
    /* The scene's own word, standing for the whole conversation. Without
       it the questions about the conversation had nothing to ask them of:
       a card's own word is a form like any other and carries no turns, so
       nothing could tell it apart from an ordinary word. */
    const word = leadOf(card);
    if (word.id) index.set(word.id, { card, at: WHOLE_SCENE });
    linesOf(card).forEach((line, at) => {
      if (line && line.id) index.set(line.id, { card, at });
    });
  }
  return index;
}

/* The lines a learner has already heard when this one is asked. The
   question is "what do you say now", so what came before is the question
   and what comes after would be the answer to a different one. */
export const sceneBefore = (card: Scene, at: number): Line[] => linesOf(card).slice(0, Math.max(0, at));

/* The line just before this one: the thing actually being answered. */
export const cueFor = (card: Scene, at: number): Line | null => (at > 0 ? linesOf(card)[at - 1] : null);

/*
 * Every line of every dialog, in the shape a phrase card has.
 *
 * A dialog line and a teacher's phrase are the same thing to the rest of
 * the app: a run of words that contains a word being learnt, with a note
 * of which words those are. Handing them over in one shape is what lets a
 * scene stand in for a phrase in the gap-fill without the gap-fill
 * knowing what a dialog is.
 */
export function dialogPhrases(items: Item[]) {
  const out = [];
  for (const card of items || []) {
    if (!isDialog(card)) continue;
    for (const line of linesOf(card)) {
      if (!line.ar || !(line.uses || []).length) continue;
      out.push({
        id: line.id,
        ar: line.ar,
        en: line.en,
        recs: line.recs || [],
        uses: line.uses || [],
        lang: line.lang || card.lang,
      });
    }
  }
  return out;
}

/* ------------------------------------------------------------------
   Deciding without rolling a die

   Which replies are offered, and which order a scrambled scene arrives in,
   are worked out from the ids involved rather than drawn — see chance.ts,
   which the gap-fill's choices come out of too.
   ------------------------------------------------------------------ */

/*
 * The replies on offer.
 *
 * The right one, and three others a learner could believe: lines from
 * this scene first, because a wrong answer that was said two turns ago is
 * a real mistake to make, then lines from other scenes to fill up. A
 * reply that reads the same as the right one is dropped — being marked
 * wrong for choosing the correct words is the one unforgivable question.
 */
export function replyOptions({
  card,
  at,
  pool = [],
  wanted = PICK_OPTIONS,
}: {
  card: Record<string, any>;
  at: number;
  pool?: Line[];
  wanted?: number;
}): Line[] {
  const lines = linesOf(card);
  const answer = lines[at];
  if (!answer) return [];
  return optionsFor({
    answer,
    /* Lines from this scene first — a wrong answer that was said two turns
       ago is a real mistake to make — then lines from other scenes. */
    pool: lines.concat(pool).filter((l) => l && l.ar),
    wanted,
    seed: `${card.id} ${answer.id}`,
    textOf: (l) => l.ar,
  });
}

/* The scene, out of order. Held to a shuffle that is actually one: a
   scrambled list that comes back in the order it went in is not a
   puzzle, so the seed is walked until something moves. */
export function scrambledLines(card: Scene): Line[] {
  const lines = linesOf(card);
  if (lines.length < 2) return lines.slice();
  for (let n = 0; n < 8; n++) {
    const out = shuffledBy(lines, `${card && card.id} scramble${n}`, (l) => l.id);
    if (out.some((l, i) => l.id !== lines[i].id)) return out;
  }
  return lines.slice().reverse();
}

export const orderOf = (lines: Line[]): string => lines.map((l) => l.id).join(ORDER_SEP);

/* Right when the ids come back in the order the scene was written in. */
export const orderIsRight = (typed: string, card: Scene): boolean =>
  !!typed && typed === orderOf(linesOf(card));

/* ------------------------------------------------------------------
   The missing word

   A scene's own text with one word taken out of one sentence: chosen out
   of a few, a level up from reading it, and typed, a level up again. Both
   are asked of the scene as a whole, so they need nothing a teacher has
   not already written — no meaning, no recording — and a text in the
   language alone has something to be practised with beyond reading it.

   Which word is taken out is the app's choice and is never random: every
   word worth hiding is listed in reading order, and the scene's count of
   having been asked this walks the list, so over a few sittings each word
   gets its turn.
   ------------------------------------------------------------------ */

/*
 * The fewest letters a word may have and still be hidden.
 *
 * Words of one or two letters are mostly the small change of a sentence —
 * و, في, đi, là — that are told apart by a mark or a letter and guessed
 * from the shape of the gap. Hiding them asks about the gap rather than
 * the word. Letters are counted as Unicode letters, so Arabic's harakat and
 * a decomposed Vietnamese tone mark are not letters of their own.
 */
export const GAP_MIN_LETTERS = 3;

/* One word of a sentence, with whatever punctuation clings to it kept
   outside the gap: "Mai, đi học!" hides "Mai" and leaves the comma. */
export interface GapToken {
  lead: string;
  word: string;
  trail: string;
}

/* A sentence as its words. Split on spaces, which is where every script
   the app writes puts the end of a word. */
export function gapTokens(text: string): GapToken[] {
  return String(text || "")
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => {
      const lead = (t.match(/^[^\p{L}\p{M}\p{N}]+/u) || [""])[0];
      const rest = t.slice(lead.length);
      const trail = (rest.match(/[^\p{L}\p{M}\p{N}]+$/u) || [""])[0];
      return { lead, word: rest.slice(0, rest.length - trail.length), trail };
    });
}

/* Whether a word may be the one taken out. Not a blank still waiting to
   be filled — "{{name}}" is not a word yet — and not a short one. */
export function hideable(word: string): boolean {
  if (!word || /[{}]/.test(word)) return false;
  return (word.match(/\p{L}/gu) || []).length >= GAP_MIN_LETTERS;
}

/*
 * The short words of each scene that a card teaches on its own.
 *
 * The length rule above is for the words a scene happens to contain: a
 * two-letter word nobody teaches is small change. A two-letter word with a
 * card of its own — بس, في — is a word the course set out to teach, and
 * its own card already asks it in a phrase, so a scene leaving it alone
 * was the one place it was never asked. Scene id to "line at" for each
 * such word.
 *
 * Held at module level, in step with the cards, for the reason the
 * trainer's indexes are: dialogNeedMet is asked of a card alone and has no
 * way to be handed the rest. Built by taughtShortGaps; empty until it is.
 */
let TAUGHT_SHORT: Map<string, Set<string>> = new Map();

export function setTaughtShort(map: Map<string, Set<string>> | null): void {
  TAUGHT_SHORT = map || new Map();
}

const letterCount = (word: string): number => (word.match(/\p{L}/gu) || []).length;

/*
 * Which short words of these scenes have a card of their own among
 * `words` — every word the learner holds, in the scenes' one language.
 *
 * A match is the language's own rule asked both ways round, so the word
 * is the card's word with its marks aside and nothing more: Arabic's rule
 * peels a prefix, and بك is not the card for بِ.
 */
export function taughtShortGaps(
  scenes: Scene[],
  words: string[],
  matches: (token: string, word: string) => boolean,
): Map<string, Set<string>> {
  const out: Map<string, Set<string>> = new Map();
  const short = words
    .flatMap((w) => splitAlternatives(String(w || "")))
    .map((w) => w.trim())
    .filter((w) => w && !/\s/.test(w) && letterCount(w) > 0 && letterCount(w) < GAP_MIN_LETTERS);
  if (!short.length) return out;
  for (const card of scenes) {
    if (!isDialog(card)) continue;
    linesOf(card).forEach((l, line) => {
      gapTokens(String((l && l.ar) || "")).forEach((t, at) => {
        if (!t.word || /[{}]/.test(t.word) || hideable(t.word)) return;
        if (!short.some((w) => matches(t.word, w) && matches(w, t.word))) return;
        const id = String(card && card.id);
        const set = out.get(id) || new Set<string>();
        set.add(`${line} ${at}`);
        out.set(id, set);
      });
    });
  }
  return out;
}

/* One gap: which line, which word of it, and the word itself. */
export interface Gap {
  line: number;
  at: number;
  word: string;
}

/* ---- The whole text with holes (0.841) ----
   A text's teacher taps the words of each line to hide; once the text's
   sentences are learnt, the learner puts them back into the whole text,
   first from tiles, a third of them and more each time, later typed. A
   hole hides the whole written word, article included, as a sentence's own
   missing-word question does. The holes are positions in the line, and
   are cleared wherever the line's words change. */

/** The words a teacher chose to hide, in reading order. Only ever a text's. */
export function holesOf(card: Scene): Gap[] {
  if (!isText(card)) return [];
  const out: Gap[] = [];
  linesOf(card).forEach((l, line) => {
    const holes = l && Array.isArray((l as any).holes) ? ((l as any).holes as unknown[]) : [];
    if (!holes.length) return;
    const tokens = gapTokens(String(l.ar || ""));
    const at = [...new Set(holes.filter((n): n is number => typeof n === "number" && Number.isInteger(n)))].sort((a, b) => a - b);
    for (const i of at) {
      const t = tokens[i];
      if (t && /\p{L}/u.test(t.word)) out.push({ line, at: i, word: t.word });
    }
  });
  return out;
}

/** Which of them a round hides: a third, two thirds, then all. Each round holds the one before. */
export function holesShown(card: Scene, turn: number): Gap[] {
  const all = holesOf(card);
  const n = all.length;
  const count = n <= 2 || turn >= 2 ? n : turn <= 0 ? Math.ceil(n / 3) : Math.ceil((2 * n) / 3);
  const order = shuffledBy(all, `${card && card.id} holes`, (g) => `${g.line} ${g.at}`);
  return order.slice(0, count).sort((a, b) => a.line - b.line || a.at - b.at);
}

/** Each line of the text as pieces: words standing, and holes numbered from 1. */
export function holedLines(card: Scene, holes: Gap[]): { text?: string; hole?: number; word?: string }[][] {
  const hidden = new Map<string, number>();
  [...holes]
    .sort((a, b) => a.line - b.line || a.at - b.at)
    .forEach((g, k) => hidden.set(`${g.line} ${g.at}`, k + 1));
  /* The spaces between words are written into the standing pieces, so a
     screen lays the pieces side by side and a full stop after a hole stays
     against it. */
  return linesOf(card).map((l, line) => {
    const out: { text?: string; hole?: number; word?: string }[] = [];
    let buf = "";
    gapTokens(String((l && l.ar) || "")).forEach((t, at) => {
      const space = at === 0 ? "" : " ";
      const k = hidden.get(`${line} ${at}`);
      if (!k) {
        buf += `${space}${t.lead}${t.word}${t.trail}`;
        return;
      }
      buf += `${space}${t.lead}`;
      if (buf) out.push({ text: buf });
      out.push({ hole: k, word: t.word });
      buf = t.trail;
    });
    if (buf) out.push({ text: buf });
    return out;
  });
}

/** The answer a text with holes is marked against: its hidden words, in reading order. */
export const holesAnswer = (holes: Gap[]): string => holes.map((g) => g.word).join(ORDER_SEP);

/* Every word in the scene worth hiding, in reading order: the long ones,
   and the short ones with a card of their own. */
export function gapsOf(card: Scene): Gap[] {
  const out: Gap[] = [];
  const taught = (card && TAUGHT_SHORT.get(card.id)) || null;
  linesOf(card).forEach((l, line) => {
    gapTokens(String((l && l.ar) || "")).forEach((t, at) => {
      if (hideable(t.word) || (taught && taught.has(`${line} ${at}`))) out.push({ line, at, word: t.word });
    });
  });
  return out;
}

/* The gap for the scene's n-th asking: each word in turn, then round again.
   Of one sentence only, where `line` names it — a text's sentence, asked
   in its own right. */
export function gapAt(card: Scene, n: number, line: number | null = null): Gap | null {
  const gaps = gapsOf(card).filter((g) => line === null || g.line === line);
  if (!gaps.length) return null;
  const k = Math.abs(Math.round(Number(n) || 0)) % gaps.length;
  return gaps[k];
}

/* What stands where the word was taken out. */
export const GAP_BLANK = "____";

/* The sentence a gap stands in, with the word taken out — or put back, for
   the answer screen. */
export function gappedLine(card: Scene, gap: Gap, blank: string | null = GAP_BLANK): string {
  const line = linesOf(card)[gap.line];
  return gapTokens(String((line && line.ar) || ""))
    .map((t, i) => (i === gap.at && blank !== null ? `${t.lead}${blank}${t.trail}` : `${t.lead}${t.word}${t.trail}`))
    .join(" ");
}

/* The same sentence put back, in three pieces — what comes before the word,
   the word, and what comes after — so the answer screen can mark the word
   that went in. The pieces joined are gappedLine's whole sentence. */
export function filledLine(card: Scene, gap: Gap): { before: string; word: string; after: string } | null {
  const tokens = gapTokens(String((linesOf(card)[gap.line] || {}).ar || ""));
  const t = tokens[gap.at];
  if (!t || !t.word) return null;
  const whole = (list: GapToken[]) => list.map((x) => `${x.lead}${x.word}${x.trail}`).join(" ");
  const head = whole(tokens.slice(0, gap.at));
  const tail = whole(tokens.slice(gap.at + 1));
  return {
    before: `${head}${head ? " " : ""}${t.lead}`,
    word: t.word,
    after: `${t.trail}${tail ? " " : ""}${tail}`,
  };
}


/*
 * The words on offer for a gap.
 *
 * The right one and three others, drawn from the same scene first — a word
 * from two lines up is a mistake a learner could really make — and from
 * the other scenes in `pool` when this one has too few. A word that reads
 * the same as the answer is never offered as wrong, and nor is any word
 * still standing in the sentence on screen: the one tile not already in
 * front of the learner would be the answer found without reading.
 */
export function gapOptions({
  card,
  gap,
  answerId,
  pool = [],
  wanted = PICK_OPTIONS,
  seed = "",
}: {
  card: Scene;
  gap: Gap;
  answerId: string;
  pool?: Scene[];
  wanted?: number;
  seed?: string;
}): { id: string; ar: string }[] {
  const shown = new Set(
    gapTokens(String((linesOf(card)[gap.line] || {}).ar || ""))
      .filter((_, i) => i !== gap.at)
      .map((t) => t.word),
  );
  const own = (c: Scene) =>
    gapsOf(c)
      .filter((g) => !shown.has(g.word))
      .map((g) => ({ id: `${(c && c.id) || ""} ${g.line} ${g.at}`, ar: g.word }));
  const here = own(card);
  const near = new Set(here.map((w) => w.id));
  const others = pool.filter((c) => c && card && c.id !== card.id).flatMap(own);
  return optionsFor({
    answer: { id: answerId, ar: gap.word },
    pool: here.concat(others),
    wanted,
    seed: `${(card && card.id) || ""} ${gap.line} ${gap.at} ${seed}`,
    textOf: (w) => w.ar,
    near: (w) => near.has(w.id),
  });
}

/* ------------------------------------------------------------------
   A sentence and its meaning

   Where a scene's sentences carry their English, two more questions are
   asked of it: one sentence shown and its meaning chosen out of four, and
   the meaning shown and the sentence chosen. Chosen rather than typed,
   which is what "A line → English" got wrong — there are many ways to say
   what a sentence means and only the teacher's would have been marked
   right. Asked of the scene as a whole and walked one sentence at a time,
   as the missing word is.
   ------------------------------------------------------------------ */

/* A line written out in full with its meaning beside it — not one still
   waiting for a blank to be filled, whose words are not yet a sentence. */
const said = (l: Scene): boolean =>
  !!l && !!String(l.ar || "").trim() && !!String(l.en || "").trim() && !/[{}]/.test(`${l.ar} ${l.en}`);

/* The lines of a scene that have a meaning, by where they stand. */
export function meantLines(card: Scene): number[] {
  const out: number[] = [];
  linesOf(card).forEach((l, i) => {
    if (said(l)) out.push(i);
  });
  return out;
}

/* The line for the scene's n-th asking: each in turn, then round again. */
export function meantAt(card: Scene, n: number): number | null {
  const lines = meantLines(card);
  if (!lines.length) return null;
  return lines[Math.abs(Math.round(Number(n) || 0)) % lines.length];
}

/*
 * The four on offer for a sentence: its own meaning or words and three
 * others, from this scene first and then from the scenes in `pool`. Two
 * that read the same — "Hello" and "hello." — are one, so being marked
 * wrong for the right words cannot happen.
 */
export function sentenceOptions({
  card,
  at,
  field,
  answerId,
  pool = [],
  wanted = PICK_OPTIONS,
  seed = "",
}: {
  card: Scene;
  at: number;
  field: "ar" | "en";
  answerId: string;
  pool?: Scene[];
  wanted?: number;
  seed?: string;
}): { id: string; ar: string; en: string }[] {
  const lines = linesOf(card);
  const answer = lines[at];
  if (!said(answer)) return [];
  const own = (c: Scene) =>
    linesOf(c)
      .filter(said)
      .map((l) => ({ id: `${(c && c.id) || ""} ${l.id}`, ar: String(l.ar), en: String(l.en) }));
  const here = own(card).filter((o) => o.id !== `${(card && card.id) || ""} ${answer.id}`);
  const near = new Set(here.map((o) => o.id));
  const others = pool.filter((c) => c && card && c.id !== card.id).flatMap(own);
  const key = (o: { ar: string; en: string }) =>
    String(o[field]).toLowerCase().replace(/[\p{P}\s]+/gu, " ").trim();
  return optionsFor({
    answer: { id: answerId, ar: String(answer.ar), en: String(answer.en) },
    pool: here.concat(others),
    wanted,
    seed: `${(card && card.id) || ""} ${answer.id} ${field} ${seed}`,
    textOf: key,
    near: (o) => near.has(o.id),
  });
}

/*
 * Playing a part: every turn the learner's speaker takes, in one go.
 *
 * The turns travel as one string because that is what the answer box
 * holds, and they are marked together because holding up your end of a
 * conversation is one thing rather than four. Missing one is missing it.
 */
export const partOf = (answers: string[]): string => answers.join(PART_SEP);

export const partAnswers = (typed: string): string[] => String(typed || "").split(PART_SEP);

/*
 * Whether a scene supports an exercise at all.
 *
 * Read as a list rather than a set of ifs because availableTypes asks it
 * once per type per card, and because what each exercise needs is worth
 * being able to read in one place.
 */
export function dialogNeedMet(need: string, scene: Placed | null, unit: Record<string, any>): boolean {
  /* The conversation these are questions about: the one the unit was
     placed in, or — for a caller holding a whole card, which the editor
     and the teaching space both do — the unit itself. */
  const card = scene ? scene.card : unit;
  /* One sentence of it, where these are asked of a sentence — a text's —
     rather than of the whole. */
  const one = scene && scene.at !== WHOLE_SCENE ? scene.at : null;
  if (need === "dialog") return isDialog(card);
  /* A word to take out, which a text has as much as a conversation. */
  if (need === "gap") return isDialog(card) && gapsOf(card).some((g) => one === null || g.line === one);
  /* A sentence with its meaning, which a text has as much as a
     conversation. */
  if (need === "meant") return isDialog(card) && meantLines(card).some((at) => one === null || at === one);
  /* A line of a text's song that its teacher timed, to be heard on its own
     (0.848): a song, a mark on the line, and another line of the song to
     tell it from. Untimed, nothing is asked (the owner's 16a). */
  if (need === "sung") {
    if (!isText(card) || !songOf(card)) return false;
    const lines = linesOf(card);
    if (lines.filter((l) => String(l.ar || "").trim()).length < 2) return false;
    return lines.some((l, i) => (one === null || i === one) && String(l.ar || "").trim() && cleanMarks(l.at).length > 0);
  }
  /* Three words or more, to be put back in order from tiles (0.848). */
  if (need === "wordy") {
    return isText(card) && linesOf(card).some((l, i) => (one === null || i === one) && wordsOfLine(String(l.ar || "")).length >= 3);
  }
  /* Words its teacher chose to hide, asked of a text as a whole (0.841). */
  if (need === "holes") return isText(card) && one === null && holesOf(card).length > 0;
  /* A text is asked as a whole and nothing else: a line of prose has no
     reply to choose, nobody to play, and a paragraph's order is too often
     arguable to mark. */
  if (isText(card)) return false;
  /* A turn, which the scene's own word is not. */
  if (need === "line") return !!scene && scene.at !== WHOLE_SCENE;
  /* Something has to have been said before there is a reply to make. */
  if (need === "reply") return !!scene && scene.at > 0;
  if (need === "choices") return !!scene && linesOf(scene.card).length >= MIN_PICK_LINES;
  if (need === "order") return linesOf(card).length >= MIN_ORDER_LINES;
  /* A part to play, and somebody to play it against. Asked of the parts
     rather than of `you`, because a scene that names no part still has
     them — the question picks one. */
  if (need === "part") return partsToPlay(card).length > 0 && linesOf(card).length >= 2;
  return false;
}

export const DIALOG_NEEDS: string[] = ["dialog", "line", "reply", "choices", "order", "part", "gap", "meant", "holes", "sung", "wordy"];

/* A line's words as the tiles a heard line is put back from (0.848): split
   on spaces, each keeping whatever stuck to it, so put back in order they
   are the line again. */
export const wordsOfLine = (ar: string): string[] => String(ar || "").trim().split(/\s+/).filter(Boolean);

/*
 * What a unit is, as far as the exercise table is concerned.
 *
 * Three answers: a dialog card, a line inside one, or an ordinary word or
 * form. Exercises declare which of the three they are for, so a word
 * exercise can never be asked of a scene and a scene exercise can never
 * be asked of a word.
 */
export function roleOf(unit: Scene, scene: Placed | null = null): "card" | "line" | "word" {
  if (isDialog(unit)) return "card";
  /* A scene's own word stands for the whole conversation; anything else
     placed in one is a turn. */
  if (scene) return scene.at === WHOLE_SCENE ? "card" : "line";
  return "word";
}
