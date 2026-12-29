/*
 * Add cards (0.786): a list of cards written at once, each with what it
 * can be asked about — its meaning, a description in the language, a
 * picture, a recording, a transliteration — checked on one screen and
 * then published. The owner's 5a, 9a, 10a, 14a, 15a and 16a; see
 * DECISIONS.md, "Add cards".
 *
 * Pure, so the rules can be tested without a screen: what a row is, when
 * it is ready, what the check screen says it has, how it is saved, how a
 * pasted list becomes rows, and what a new deck is called.
 */
import type { Lang } from "./types.ts";
import type { DraftLine, DraftWord, TextDraft } from "./text-cards.ts";
import { dimValues, inScript } from "./languages.ts";
import { storedDescription } from "./description.ts";
import { MAX_IMAGES } from "./images.ts";
import { cleanMarks, songField, songOf } from "./song.ts";

/** One card being written: its word or phrase, and the five things it can have. */
export type Row = {
  id: string;
  ar: string;
  en: string;
  desc: string;
  lat: string;
  images: string[];
  clips: string[];
  slowClips: string[];
  /** Who is speaking on each recording, by hash (0.907). */
  voices: Record<string, string>;
};

type LangLike = Pick<Lang, "id"> & Partial<Pick<Lang, "translitLabel" | "translitDrilled" | "script">>;

/* As many as the server keeps of one speed. */
const MAX_CLIPS = 12;

const some = (v: unknown): boolean => String(v ?? "").trim() !== "";

let made = 0;
/** A row nobody has written in yet, with a name of its own for React and for focus. */
export function blankRow(): Row {
  made += 1;
  return { id: `r${Date.now().toString(36)}${made.toString(36)}${Math.random().toString(36).slice(2, 6)}`, ar: "", en: "", desc: "", lat: "", images: [], clips: [], slowClips: [], voices: {} };
}

/** Whether it has a recording, at either speed. */
export const rowHeard = (row: Row): boolean => row.clips.length + row.slowClips.length > 0;

/** Whether a word or phrase is typed. Only such a row becomes a card. */
export const hasWord = (row: Row): boolean => some(row.ar);

/** Whether the transliteration is something a student is asked (Vietnamese's note is not). */
const latAsked = (lang: LangLike): boolean => lang.translitDrilled !== false;

/*
 * Whether a row can be published: a word, and at least one thing to ask
 * about it. A word alone supports no exercise a student could answer, so
 * it is kept as a draft instead.
 */
export function rowReady(row: Row, lang: LangLike): boolean {
  if (!hasWord(row)) return false;
  return some(row.en) || some(row.desc) || row.images.length > 0 || rowHeard(row) || (some(row.lat) && latAsked(lang));
}

/** What the check screen says a row has, in lower case and a fixed order. */
export function rowHas(row: Row, lang: LangLike): string[] {
  const out: string[] = [];
  if (some(row.en)) out.push("meaning");
  if (some(row.desc)) out.push("description");
  if (row.images.length) out.push("picture");
  if (rowHeard(row)) out.push("recording");
  if (some(row.lat)) out.push(String(lang.translitLabel || "Transliteration").toLowerCase());
  return out;
}

/*
 * What a row is called where a name is wanted (the owner's 14a: named for
 * the teacher, never asked): its meaning if it has one, otherwise its word
 * or phrase. One line, trimmed, at most 120 characters, as the server keeps
 * a card's name.
 */
export function rowName(row: Row): string {
  const from = some(row.en) ? row.en : row.ar;
  return String(from || "").replace(/\s+/g, " ").trim().slice(0, 120);
}

/* Braces would make the server store the card as a sentence with blanks. */
const noBraces = (s: string): string => String(s || "").replace(/\{\{|\}\}/g, "");

/*
 * The card a row is saved as: a basic word card, in the shape the card
 * editor saves one (see `basicCard` and the editor's save in spaces.tsx),
 * so a card made here opens in the editor exactly as one made there.
 *
 * Its `name` is left empty, as the editor leaves it on every card but a
 * verb: a card's list tile and its "What it is" panel read a name as
 * something the teacher said, and its words already name it (see
 * DECISIONS.md, "Add cards").
 */
export function rowToCard(row: Row, lang: LangLike): Record<string, any> {
  const main: Record<string, any> = {
    ar: noBraces(row.ar).trim(),
    en: noBraces(row.en).trim(),
    lat: noBraces(row.lat).trim(),
    clips: row.clips.slice(0, MAX_CLIPS),
    slowClips: row.slowClips.slice(0, MAX_CLIPS),
    ...(Object.keys(row.voices).length ? { voices: { ...row.voices } } : null),
    images: row.images.slice(0, MAX_IMAGES),
    ...dimValues({}),
    ...storedDescription({ desc: noBraces(row.desc) }),
    ask: true,
  };
  return {
    id: "",
    lang: lang.id,
    name: "",
    forms: [main],
    note: "",
    category: "",
    sentence: false,
    drill: true,
    examples: [],
    uses: [],
    fills: [],
    ref: "",
  };
}

/*
 * A pasted list, one card per line: a tab splits a line into the word and
 * its meaning, as a column copied from a spreadsheet arrives. Where the
 * language has a script of its own and the columns are the wrong way round
 * — the meaning first — they are swapped.
 */
export function rowsFromPaste(text: string, lang: LangLike): Row[] {
  const lines = noBraces(String(text || "")).split(/\r\n|\r|\n/).map((l) => l.trim()).filter(Boolean);
  return lines.map((line) => {
    const cells = line.split("\t").map((c) => c.trim());
    let word = cells[0] || "";
    let meaning = cells[1] || "";
    if (lang.script && meaning && !inScript(word, lang as Lang) && inScript(meaning, lang as Lang)) {
      [word, meaning] = [meaning, word];
    }
    return { ...blankRow(), ar: word, en: meaning };
  });
}

/** What a new deck is called: "Lesson 1", or the lowest Lesson N not taken. */
export function nextDeckTitle(existingTitles: string[]): string {
  const taken = new Set((existingTitles || []).map((t) => String(t || "").trim().toLowerCase()));
  for (let n = 1; ; n++) if (!taken.has(`lesson ${n}`)) return `Lesson ${n}`;
}

/*
 * The list kept on this device while it is written, so leaving the screen
 * loses nothing. One value per target (a course, for a new deck, or a
 * deck), and per space; whose it is is stored inside and checked, so
 * signing in as somebody else never shows them the last person's list.
 * Pictures and recordings are already on the device (putOrHold), so only
 * their hashes are kept.
 */
export const KEPT_PREFIX = "arabic-trainer:add-cards:";
export const keptKey = (org: string, target: string, trial = ""): string => `${KEPT_PREFIX}${org || "main"}:${target}${trial}`;

export type KeptList = { handle: string; rows: Row[]; title?: string; text?: TextDraft; mode?: "list" | "text" };

/*
 * A text being checked, read back (0.840): every field of the shape it was
 * written in, or nothing. A draft half the right shape would put a line
 * with no words, or a word with no count, on the check screen, so anything
 * wrong in it drops the whole draft and the teacher pastes again.
 */
function readDraft(v: unknown): TextDraft | null {
  const d = v as Record<string, any>;
  if (!d || typeof d !== "object") return null;
  const isStr = (x: unknown) => typeof x === "string";
  const isNum = (x: unknown) => typeof x === "number" && Number.isFinite(x);
  const optStr = (x: unknown) => x === undefined || isStr(x);
  if (!isStr(d.name) || !isStr(d.raw) || !Array.isArray(d.lines) || !Array.isArray(d.words)) return null;
  if (d.texts !== undefined && !(Array.isArray(d.texts) && d.texts.every((t: unknown) => t === null || isStr(t)))) return null;
  const lineOk = (l: any) => l && typeof l === "object" && isStr(l.id) && isStr(l.ar) && isStr(l.en) && isStr(l.lat) &&
    isNum(l.times) && Array.isArray(l.holes) && l.holes.every(isNum) && optStr(l.saved);
  const wordOk = (w: any) => w && typeof w === "object" && isStr(w.id) && isStr(w.ar) && isStr(w.seen) && isStr(w.en) &&
    isStr(w.lat) && isNum(w.count) && typeof w.off === "boolean" && optStr(w.saved);
  if (!d.lines.every(lineOk) || !d.words.every(wordOk)) return null;
  const lines: DraftLine[] = d.lines.map((l: any) => ({
    id: l.id, ar: l.ar, en: l.en, lat: l.lat, times: l.times, holes: l.holes.slice(), ...(l.saved ? { saved: l.saved } : {}),
    /* When it is sung (0.844): kept clean, and absent where there is none,
       which is how a draft from before timing reads. */
    ...(cleanMarks(l.at).length ? { at: cleanMarks(l.at) } : {}),
  }));
  const words: DraftWord[] = d.words.map((w: any) => ({
    id: w.id, ar: w.ar, seen: w.seen, en: w.en, lat: w.lat, count: w.count, off: w.off, ...(w.saved ? { saved: w.saved } : {}),
  }));
  /* Its song (0.843), kept only where it reads as one: a malformed one is
     let go without the draft, and a draft from before songs has none. */
  const song = songOf({ song: d.song });
  return {
    name: d.name, raw: d.raw, lines, words,
    ...(d.texts ? { texts: d.texts.map((t: unknown) => (isStr(t) ? t : "")) } : {}),
    ...(song ? { song: songField(song.clip, song.name, song.secs) } : {}),
  };
}

/** A kept list read back: only the signed-in person's, and only rows of the right shape. */
export function readKept(raw: string | null, handle: string): KeptList | null {
  if (!raw || !handle) return null;
  let held: any;
  try {
    held = JSON.parse(raw);
  } catch {
    /* Not ours, or cut short: as if nothing were kept. */
    return null;
  }
  if (!held || held.handle !== handle || !Array.isArray(held.rows)) return null;
  const str = (v: unknown) => (typeof v === "string" ? v : "");
  const list = (v: unknown) => (Array.isArray(v) ? v.filter((x) => typeof x === "string") : []);
  /* A list kept before 0.907 has neither slow recordings nor names. */
  const names = (v: unknown): Record<string, string> =>
    v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).filter((e): e is [string, string] => typeof e[1] === "string")) : {};
  const rows: Row[] = held.rows
    .filter((r: any) => r && typeof r === "object")
    .map((r: any) => ({ id: str(r.id) || blankRow().id, ar: str(r.ar), en: str(r.en), desc: str(r.desc), lat: str(r.lat), images: list(r.images), clips: list(r.clips), slowClips: list(r.slowClips), voices: names(r.voices) }));
  const text = held.text !== undefined ? readDraft(held.text) : null;
  return {
    handle,
    rows,
    ...(typeof held.title === "string" ? { title: held.title } : {}),
    ...(text ? { text } : {}),
    ...(held.mode === "text" || held.mode === "list" ? { mode: held.mode } : {}),
  };
}

/** Whether a list holds anything worth keeping. */
export const worthKeeping = (rows: Row[]): boolean =>
  rows.some((r) => some(r.ar) || some(r.en) || some(r.desc) || some(r.lat) || r.images.length > 0 || rowHeard(r));
