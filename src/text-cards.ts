/*
 * A text into cards (Release B, 0.840).
 *
 * A teacher pastes a song or a paragraph on Add cards. The app cuts it into
 * lines, finds the words that have no card yet, and puts all of it on one
 * screen to check: meanings typed, lines joined, split or removed, words
 * fixed or struck out. One Publish makes a word card per new word, a
 * sentence card per line, and a text card whose lines are picked from those
 * sentence cards. Nothing the app guesses is saved before the teacher has
 * seen it, and nothing reaches students before Publish. See
 * docs/PLAN-text-into-cards.md and DECISIONS.md, "A text into cards".
 *
 * Pure, so the rules can be tested without a screen: no React, no DOM, no
 * storage. The screen is AddCardsScreen in spaces.tsx; the saving is
 * TeachSpace's, beside the list's.
 */
import type { Lang } from "./types.ts";
import { gapTokens } from "./dialogs.ts";
import { longSentenceOf, sentenceWords, wordCount } from "./sentence-words.ts";
import { plainWordOf } from "./languages.ts";
import { looseWordKey } from "./meanings.ts";
import { blankRow, rowToCard } from "./add-cards.ts";
import type { Song } from "./song.ts";
import { cleanMarks, songOf } from "./song.ts";

/** What the server keeps per text. */
export const MAX_TEXT_LINES = 12;
/** What the server keeps per line. */
export const MAX_LINE_CHARS = 400;
/** More than this is refused with a message, rather than cut into a dozen texts. */
export const MAX_TEXT_CHARS = 6000;

/** `at`: when the line is sung, in seconds into the text's song, where the
    teacher timed it (0.844); absent is not timed. */
export type DraftLine = { id: string; ar: string; en: string; lat: string; times: number; holes: number[]; saved?: string; at?: number[] };
/** `chosen`: the teacher put the word in or left it out by hand, which a
    song added or taken away (0.850) does not undo. */
export type DraftWord = { id: string; ar: string; seen: string; en: string; lat: string; count: number; off: boolean; saved?: string; chosen?: boolean };
export type TextDraft = { name: string; raw: string; lines: DraftLine[]; words: DraftWord[]; texts?: string[]; song?: Song };

let made = 0;
const nextId = (kind: string): string => {
  made += 1;
  return `${kind}${Date.now().toString(36)}${made.toString(36)}${Math.random().toString(36).slice(2, 6)}`;
};

const hasLetter = (s: string): boolean => /\p{L}/u.test(s);
const squeeze = (s: string): string => String(s || "").replace(/\s+/g, " ").trim();

/* The marks that end a sentence, in any script: Unicode's own list (a full
   stop, ! and ?, the Arabic question mark, the Urdu full stop, the
   ideographic one…) and the ellipsis, which it leaves out. Read off the
   property rather than listed, so no script's letters are written here. */
const isEnd = (ch: string): boolean => ch === "\u2026" || /\p{Sentence_Terminal}/u.test(ch);

/* A line longer than the server keeps, cut at the last space at or before
   the limit, as many times as it takes. A line with no space in reach is
   cut at the limit itself. */
function cutLong(line: string): string[] {
  const out: string[] = [];
  let rest = line.trim();
  while (rest.length > MAX_LINE_CHARS) {
    const space = rest.lastIndexOf(" ", MAX_LINE_CHARS);
    const at = space > 0 ? space : MAX_LINE_CHARS;
    out.push(rest.slice(0, at).trim());
    rest = rest.slice(at).trim();
  }
  if (rest) out.push(rest);
  return out;
}

/**
 * The lines of a pasted text. A text with line breaks is cut at them, as a
 * song is written; one block with none is cut after each sentence, the
 * marks staying with it. Braces go, because the server would read them as a
 * sentence's blanks.
 */
export function cutText(raw: string): string[] {
  const text = String(raw || "").replace(/\{\{|\}\}/g, "").replace(/\r\n|\r/g, "\n");
  const lines = text.split("\n").map((l) => l.trim()).filter(Boolean);
  let cut: string[];
  if (lines.length >= 2) cut = lines;
  else {
    cut = [];
    const block = lines[0] || "";
    let start = 0;
    let i = 0;
    while (i < block.length) {
      if (!isEnd(block[i])) {
        i++;
        continue;
      }
      let j = i;
      while (j < block.length && isEnd(block[j])) j++;
      if (j >= block.length || /\s/.test(block[j])) {
        cut.push(block.slice(start, j).trim());
        start = j;
      }
      i = j;
    }
    cut.push(block.slice(start).trim());
    cut = cut.filter(Boolean);
  }
  return cut.flatMap(cutLong);
}

/**
 * Each line once, in the order first met, with how many times it was in
 * the text. A chorus sung three times is one line said to be there three
 * times: the server keeps twelve lines a text, and a chorus would use them up.
 */
export function foldRepeats(lines: string[]): { ar: string; times: number }[] {
  const out: { ar: string; times: number }[] = [];
  const at = new Map<string, number>();
  for (const line of lines || []) {
    const key = squeeze(line);
    if (!key) continue;
    const was = at.get(key);
    if (was !== undefined) out[was].times += 1;
    else {
      at.set(key, out.length);
      out.push({ ar: key, times: 1 });
    }
  }
  return out;
}

/**
 * The dictionary word guessed for a word found in a text: the language's
 * own guess where it has one (Arabic peels the article and the pieces that
 * end in it), otherwise the word without its article, otherwise the word.
 */
export const textWordOf = (token: string, lang: Lang): string =>
  (lang.textWord && lang.textWord(token)) || plainWordOf(token, lang);

/* The words of one line with no card, as they stand in it. Where the
   language cannot tell a word inside a sentence (no context), every word
   with a letter is one. */
function bareWordsOf(line: string, cards: any[], lang: Lang): string[] {
  const found = sentenceWords(line, cards as any[], lang);
  if (found.tokens.length) return found.bare;
  return gapTokens(line).map((t) => t.word).filter((w) => hasLetter(w));
}

/**
 * The words of the text that have no card, as plain words with the form
 * met in the text beside them, counted across the text (a line sung three
 * times counts its words three times), most counted first.
 */
export function newWordsOf(lines: DraftLine[], cards: any[], lang: Lang): DraftWord[] {
  const out: DraftWord[] = [];
  const at = new Map<string, number>();
  /* A capital that only says a sentence starts is not the word's: the
     first word of "Today it is fine" is today. A word met with its capital
     inside a sentence is a name, and keeps it wherever it is met. */
  const named = new Set<string>();
  const found = (lines || []).map((line) => ({ line, words: bareWordsOf(line.ar, cards, lang) }));
  /* Each word with a glued letter on its front that the text also has
     without it (0.847, the owner's 10a): بشرب where شرب is in the text too
     becomes one word, شرب, with "Keep it as written" beside it as for the
     article. Never where the text does not say so: a guess at a word
     nobody wrote would put a word that may not exist in front of the
     teacher. */
  const standing = new Set<string>();
  for (const { words } of found) for (const w of words) standing.add(looseWordKey(textWordOf(w, lang)));
  const plainOf = (w: string): string => {
    const plain = textWordOf(w, lang);
    if (!lang.gluedWords) return plain;
    const own = looseWordKey(plain);
    for (const c of lang.gluedWords(plain)) {
      const k = looseWordKey(textWordOf(c, lang));
      if (k && k !== own && standing.has(k)) return textWordOf(c, lang);
    }
    return plain;
  };
  for (const { line, words } of found) {
    words.forEach((w, i) => {
      if (!hasLetter(w) || /^\p{N}+$/u.test(w)) return;
      const plain = plainOf(w);
      const key = looseWordKey(plain);
      if (!key) return;
      const lower = lowered(plain, lang);
      const capital = lower !== plain;
      if (capital && i > 0) named.add(key);
      const word = capital && i === 0 && !named.has(key) ? lower : plain;
      const was = at.get(key);
      if (was !== undefined) {
        out[was].count += line.times;
        if (named.has(key) && capital) out[was].ar = plain;
      } else {
        at.set(key, out.length);
        out.push({ id: nextId("w"), ar: word, seen: w, en: "", lat: "", count: line.times, off: false });
      }
    });
  }
  return orderWords(out);
}

/** The word in small letters, as the language writes them. */
function lowered(word: string, lang: Lang): string {
  try {
    return word.toLocaleLowerCase(lang.id);
  } catch {
    return word.toLowerCase();
  }
}

/**
 * Most repeated first; ties keep the order they were met. The words that
 * open the text soonest: the most repeated raise the share of it that is
 * known fastest.
 */
export function orderWords(words: DraftWord[]): DraftWord[] {
  return (words || [])
    .map((w, i) => ({ w, i }))
    .sort((a, b) => b.w.count - a.w.count || a.i - b.i)
    .map(({ w }) => w);
}

const draftLine = (ar: string, times = 1): DraftLine => ({ id: nextId("l"), ar, en: "", lat: "", times, holes: [] });

/** A pasted text as the check screen first shows it. */
export function draftFrom(name: string, raw: string, cards: any[], lang: Lang): TextDraft {
  const lines = foldRepeats(cutText(raw)).map((l) => draftLine(l.ar, l.times));
  return { name: String(name || "").trim(), raw: String(raw || ""), lines, words: newWordsOf(lines, cards, lang) };
}

/*
 * After the lines change, the words are worked out again, and what the
 * teacher did to a word still there is kept: its meaning, its
 * transliteration, whether it is struck out, the word if they fixed it,
 * and its id on the server if it was saved. Known by the key of the word
 * the app guessed, so a fixed spelling does not lose its place.
 */
export function rewords(draft: TextDraft, cards: any[], lang: Lang): TextDraft {
  const fresh = newWordsOf(draft.lines, cards, lang);
  const was = new Map<string, DraftWord>();
  /* By the form met in the text as well, for a word whose guess came from
     the rest of the text (a glued letter taken off) rather than from it. */
  const seen = new Map<string, DraftWord>();
  for (const w of draft.words || []) {
    was.set(looseWordKey(textWordOf(w.seen, lang)), w);
    seen.set(looseWordKey(w.seen), w);
  }
  const words = fresh.map((w) => {
    const old = was.get(looseWordKey(w.ar)) || seen.get(looseWordKey(w.seen));
    /* A word new to a song is left out until the teacher puts it in (0.850). */
    if (!old) return draft.song ? { ...w, off: true } : w;
    return {
      ...w,
      id: old.id,
      ar: old.ar,
      en: old.en,
      lat: old.lat,
      off: old.off,
      ...(old.chosen ? { chosen: true } : {}),
      ...(old.saved ? { saved: old.saved } : {}),
    };
  });
  return { ...draft, words };
}

/*
 * The text with a song, or with none (0.850, the owner's 22a). A song is
 * one piece: its words do not become cards unless the teacher puts them
 * in, so adding a song leaves out every word the teacher has not chosen,
 * and taking it away brings them back. Another song, or none, takes the
 * old one's timing with it (0.844).
 */
export function withSong(draft: TextDraft, song: Song | null): TextDraft {
  const { song: _old, ...rest } = draft;
  const lines = draft.lines.map(({ at: _gone, ...l }) => l);
  const words = draft.words.map((w) => (w.chosen ? w : { ...w, off: !!song }));
  return song ? { ...rest, lines, words, song } : { ...rest, lines, words };
}

/*
 * A module's songs, each with the cards that are its own there (0.850, the
 * owner's 23a): the sentence cards its lines were picked from, and the
 * module's word cards sung in it. So the module's list can show a song as
 * one row. A card goes with the first song that has it, and a text is never
 * another text's.
 */
export function songGroups(cards: any[], langOf: (card: any) => Lang | undefined): Map<string, string[]> {
  const out = new Map<string, string[]>();
  const here = new Map<string, any>();
  for (const c of cards || []) if (c && c.id) here.set(String(c.id), c);
  const taken = new Set<string>();
  const isText = (c: any) => c && Array.isArray(c.lines) && c.sceneKind === "text";
  for (const c of cards || []) {
    if (!isText(c) || !songOf(c)) continue;
    const lang = langOf(c);
    const own: string[] = [];
    const add = (id: string) => {
      if (!id || id === c.id || taken.has(id) || !here.has(id) || isText(here.get(id))) return;
      taken.add(id);
      own.push(id);
    };
    for (const line of c.lines) add(String(line.from || ""));
    if (lang) {
      /* Every card carries a list of lines, most of them empty: only a
         text is left out, and a line card is never a word. */
      const words = (cards || []).filter((w: any) => w && !isText(w) && w.sentence !== true && !taken.has(String(w.id)));
      for (const line of c.lines) {
        for (const hit of sentenceWords(String(line.ar || ""), words, lang).hits) add(String(hit.card.id));
      }
    }
    out.set(String(c.id), own);
  }
  return out;
}

const join = (a: string, b: string): string => [a, b].map((s) => String(s || "").trim()).filter(Boolean).join(" ");

/** Line `i` and the one after it, as one line. */
export function joinLines(draft: TextDraft, i: number, cards: any[] = [], lang?: Lang): TextDraft {
  const a = draft.lines[i];
  const b = draft.lines[i + 1];
  if (!a || !b) return draft;
  const one: DraftLine = {
    id: a.id, ar: join(a.ar, b.ar), en: join(a.en, b.en), lat: join(a.lat, b.lat), times: a.times, holes: [],
    /* The first line's timing: the joined line begins where it did. */
    ...(a.at && a.at.length ? { at: a.at.slice() } : {}),
  };
  const lines = draft.lines.slice(0, i).concat([one], draft.lines.slice(i + 2));
  const next = { ...draft, lines };
  return lang ? rewords(next, cards, lang) : next;
}

/** Line `i` as two, after its word `afterToken`: the meaning stays on the first,
    and so does its timing; the second is not timed. */
export function splitLine(draft: TextDraft, i: number, afterToken: number, cards: any[] = [], lang?: Lang): TextDraft {
  const line = draft.lines[i];
  if (!line) return draft;
  const parts = String(line.ar || "").split(/\s+/).filter(Boolean);
  if (afterToken < 0 || afterToken >= parts.length - 1) return draft;
  const first: DraftLine = { ...line, ar: parts.slice(0, afterToken + 1).join(" "), holes: [] };
  delete first.saved;
  const second: DraftLine = { ...draftLine(parts.slice(afterToken + 1).join(" "), line.times) };
  const lines = draft.lines.slice(0, i).concat([first, second], draft.lines.slice(i + 1));
  const next = { ...draft, lines };
  return lang ? rewords(next, cards, lang) : next;
}

/** Without line `i`. The only line is not removed. */
export function removeLine(draft: TextDraft, i: number, cards: any[] = [], lang?: Lang): TextDraft {
  if (draft.lines.length <= 1 || !draft.lines[i]) return draft;
  const next = { ...draft, lines: draft.lines.filter((_, k) => k !== i) };
  return lang ? rewords(next, cards, lang) : next;
}

/** Line `i` with its words changed: the words it hides go, being positions in it.
    Its timing stays: fixing a typo does not change when it is sung. */
export function setLineText(draft: TextDraft, i: number, ar: string, cards: any[] = [], lang?: Lang): TextDraft {
  const line = draft.lines[i];
  if (!line || line.ar === ar) return draft;
  const changed: DraftLine = { ...line, ar, holes: [] };
  delete changed.saved;
  const next = { ...draft, lines: draft.lines.map((l, k) => (k === i ? changed : l)) };
  return lang ? rewords(next, cards, lang) : next;
}

/** What still needs the teacher, and what is only worth a word. */
export function needs(draft: TextDraft, lang: Lang): { noMeaningLines: number; noMeaningWords: number; longLines: number } {
  const blank = (s: string) => !String(s || "").trim();
  return {
    noMeaningLines: draft.lines.filter((l) => blank(l.en)).length,
    noMeaningWords: draft.words.filter((w) => !w.off && blank(w.en)).length,
    longLines: draft.lines.filter((l) => wordCount(l.ar, lang) > longSentenceOf(lang)).length,
  };
}

/**
 * A name, a line, and a meaning for every line and every word kept. Long
 * lines only warn. For a course without translation the meanings are
 * optional (0.848, the owner's 20a): no learner there is shown them.
 */
export function canPublish(draft: TextDraft, lang: Lang, meaningsOptional = false): boolean {
  if (!draft || !String(draft.name || "").trim() || !draft.lines.length) return false;
  if (meaningsOptional) return true;
  const n = needs(draft, lang);
  return n.noMeaningLines === 0 && n.noMeaningWords === 0;
}

/** The lines as texts of at most twelve, as equal as can be, in order. */
export function partsOf(lines: DraftLine[]): DraftLine[][] {
  const n = (lines || []).length;
  if (n <= MAX_TEXT_LINES) return [lines.slice()];
  const count = Math.ceil(n / MAX_TEXT_LINES);
  const out: DraftLine[][] = [];
  let at = 0;
  for (let k = 0; k < count; k++) {
    const size = Math.floor(n / count) + (k < n % count ? 1 : 0);
    out.push(lines.slice(at, at + size));
    at += size;
  }
  return out;
}

/** What part `k` of `n` is called. */
export const partTitle = (name: string, k: number, n: number): string => (n === 1 ? name : `${name} (${k} of ${n})`);

/** A new word's card: a basic word card, as Add cards makes one. */
export function wordCard(word: DraftWord, lang: Lang): Record<string, any> {
  return rowToCard({ ...blankRow(), ar: word.ar, en: word.en, lat: word.lat }, lang);
}

/*
 * A line's card: a sentence card, the shape Add cards makes, said to be a
 * sentence. The card editor's sentence picker offers only cards that are
 * sentences (`isSentence`: `sentence: true`, or blanks), so this is what
 * lets the text's lines be ones a teacher could have picked by hand.
 */
export function lineCard(line: DraftLine, lang: Lang): Record<string, any> {
  return { ...rowToCard({ ...blankRow(), ar: line.ar, en: line.en, lat: line.lat }, lang), sentence: true };
}

/*
 * The text's card, in the shape the card editor saves a text: its name as
 * its one form's English, no note, no speakers, every line the first
 * speaker's, and each line picked from its sentence card where that card
 * has an id. Line ids are made here as the editor makes them, unique within
 * the card. A line hides its words only where the teacher chose some.
 */
export function textCard(title: string, lines: DraftLine[], fromIds: (string | undefined)[], lang: Lang, song?: Song): Record<string, any> {
  return {
    id: "",
    lang: lang.id,
    forms: [{ ar: "", en: title, lat: "" }],
    note: "",
    uses: [],
    speakers: [],
    you: null,
    sceneKind: "text",
    /* Its song (0.843), where the teacher added one: every part of a long
       text plays the same. */
    ...(song ? { song } : {}),
    lines: lines.map((l, i) => ({
      id: `l${i + 1}`,
      who: 0,
      ar: l.ar,
      en: l.en,
      lat: l.lat,
      clips: [],
      slowClips: [],
      uses: [],
      ...(fromIds[i] ? { from: fromIds[i] } : {}),
      ...(Array.isArray(l.holes) && l.holes.length ? { holes: l.holes.slice() } : {}),
      /* A chorus written once and sung more (0.847): how many times, so the
         learner sees "×3" beside it as the teacher did. */
      ...(Number.isInteger(l.times) && l.times > 1 ? { times: l.times } : {}),
      /* When it is sung (0.844), on a text with a song only. */
      ...(song && cleanMarks(l.at).length ? { at: cleanMarks(l.at) } : {}),
    })),
  };
}
