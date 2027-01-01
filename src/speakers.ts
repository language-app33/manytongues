/*
 * Who speaks on a space's recordings, and with which accent (0.912).
 *
 * A recording's speaker is a name kept beside it (`voices` on a form, a
 * line, a number system). What a space knows about its speakers is kept
 * once, on the space, by language:
 *
 *   * `accents`: the list a teacher writes, which everybody picks from (the
 *     owner's 12a), each with an id, so a rename reaches every recording;
 *   * `people`: a speaker's usual accent, and the other names they went by
 *     (13a, 10a). Renaming somebody writes the old name down here and touches
 *     no card: a name is read through `saidName` wherever it is shown;
 *   * `clips`: the recordings whose accent is not the speaker's usual one.
 *     By the recording's own hash, so a form moved, copied or folded into
 *     another card takes its accent along without knowing it.
 *
 * An accent is of a recording, never of a word (14a).
 *
 * Pure, and read by the server too, which works out for a learner's device
 * which accent each of its recordings is in: see `heardAccents`.
 */
import { wordClipsIn } from "./people.ts";

export interface Accent { id: string; name: string }
export interface Speaker { name: string; accent?: string; was?: string[] }
export interface LangVoices { accents: Accent[]; people: Speaker[]; clips: Record<string, string> }
export type SpaceVoices = Record<string, LangVoices>;

export const NAME_MAX = 40;
const MAX_ACCENTS = 40;
const MAX_PEOPLE = 400;
const MAX_CLIPS = 4000;

export const NO_VOICES: LangVoices = { accents: [], people: [], clips: {} };

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const said = (v: unknown): string => (typeof v === "string" ? v.replace(/\s+/g, " ").trim().slice(0, NAME_MAX) : "");
const same = (a: string, b: string): boolean => a.toLocaleLowerCase() === b.toLocaleLowerCase();

function readOne(raw: unknown): LangVoices {
  if (!isObj(raw)) return NO_VOICES;
  const accents = (Array.isArray(raw.accents) ? raw.accents : [])
    .filter(isObj).map((a) => ({ id: String(a.id || ""), name: said(a.name) })).filter((a) => a.id && a.name);
  const ids = new Set(accents.map((a) => a.id));
  const people = (Array.isArray(raw.people) ? raw.people : []).filter(isObj).map((p): Speaker => {
    const accent = String(p.accent || "");
    const was = (Array.isArray(p.was) ? p.was : []).map(said).filter(Boolean);
    return { name: said(p.name), ...(ids.has(accent) ? { accent } : null), ...(was.length ? { was } : null) };
  }).filter((p) => p.name);
  const clips: Record<string, string> = {};
  for (const [hash, id] of Object.entries(isObj(raw.clips) ? raw.clips : {})) {
    if (id === "" || ids.has(String(id))) clips[hash] = String(id);
  }
  return { accents, people, clips };
}

/** What a space holds, narrowed. */
export function readVoices(raw: unknown): SpaceVoices {
  const out: SpaceVoices = {};
  if (isObj(raw)) for (const [lang, v] of Object.entries(raw)) out[lang] = readOne(v);
  return out;
}

/** The person a name means: theirs now, or one they went by. */
export const speakerOf = (v: LangVoices, name: string): Speaker | undefined =>
  v.people.find((p) => same(p.name, name)) || v.people.find((p) => (p.was || []).some((w) => same(w, name)));

/** A recording's speaker as they are called now. */
export const saidName = (v: LangVoices, name: string): string => {
  const p = name ? speakerOf(v, name) : undefined;
  return p ? p.name : name;
};

/** The accent of a recording: its own where one was set on it, else its speaker's. */
export function accentOf(v: LangVoices, hash: string, name: string): Accent | undefined {
  const own = v.clips[hash];
  const id = own !== undefined ? own : ((name && speakerOf(v, name)) || { accent: "" }).accent;
  return id ? v.accents.find((a) => a.id === id) : undefined;
}

export type VoiceChange =
  | { do: "add-accent"; name: string }
  | { do: "rename-accent"; id: string; name: string }
  | { do: "remove-accent"; id: string }
  /** A speaker's usual accent, "" for none. Makes the speaker known. */
  | { do: "speaks"; name: string; accent: string }
  /** To a name somebody already has: the two become one. */
  | { do: "rename-person"; name: string; to: string }
  /** One recording's own accent: "" for none, null for its speaker's. */
  | { do: "clip-accent"; hash: string; accent: string | null };

/** The voices with one thing changed, or why not. */
export function changed(all: SpaceVoices, lang: string, c: VoiceChange, newId: string): SpaceVoices | { error: string } {
  const v = all[lang] || NO_VOICES;
  const put = (next: Partial<LangVoices>): SpaceVoices => ({ ...all, [lang]: { ...v, ...next } });
  const known = (id: string) => v.accents.some((a) => a.id === id);
  if (c.do === "add-accent") {
    const name = said(c.name);
    if (!name) return { error: "no-name" };
    if (v.accents.some((a) => same(a.name, name))) return { error: "accent-exists" };
    if (v.accents.length >= MAX_ACCENTS) return { error: "too-many-accents" };
    return put({ accents: v.accents.concat([{ id: newId, name }]) });
  }
  if (c.do === "rename-accent") {
    const name = said(c.name);
    if (!name || !known(c.id)) return { error: "no-name" };
    if (v.accents.some((a) => a.id !== c.id && same(a.name, name))) return { error: "accent-exists" };
    return put({ accents: v.accents.map((a) => (a.id === c.id ? { ...a, name } : a)) });
  }
  if (c.do === "remove-accent") {
    return put({
      accents: v.accents.filter((a) => a.id !== c.id),
      people: v.people.map((p) => { if (p.accent !== c.id) return p; const { accent: _gone, ...rest } = p; return rest; }),
      clips: Object.fromEntries(Object.entries(v.clips).filter(([, id]) => id !== c.id)),
    });
  }
  if (c.do === "speaks") {
    const name = said(c.name);
    if (!name || (c.accent && !known(c.accent))) return { error: "no-name" };
    const had = speakerOf(v, name);
    if (!had && v.people.length >= MAX_PEOPLE) return { error: "too-many-people" };
    const { accent: _was, ...rest } = had || { name };
    const next: Speaker = { ...rest, ...(c.accent ? { accent: c.accent } : null) };
    return put({ people: had ? v.people.map((p) => (p === had ? next : p)) : v.people.concat([next]) });
  }
  if (c.do === "rename-person") {
    const from = said(c.name);
    const to = said(c.to);
    if (!from || !to) return { error: "no-name" };
    const had = speakerOf(v, from);
    const into = speakerOf(v, to);
    if (into && into !== had) {
      const was = [...new Set([...(into.was || []), from, ...(had ? [had.name, ...(had.was || [])] : [])])];
      return put({
        people: v.people.filter((p) => p !== had).map((p) =>
          p === into ? { ...p, was, ...(!p.accent && had && had.accent ? { accent: had.accent } : null) } : p),
      });
    }
    if (!had && v.people.length >= MAX_PEOPLE) return { error: "too-many-people" };
    const was = [...new Set([...((had && had.was) || []), from, ...(had ? [had.name] : [])])].filter((w) => !same(w, to));
    const next: Speaker = { ...(had || {}), name: to, was };
    return put({ people: had ? v.people.map((p) => (p === had ? next : p)) : v.people.concat([next]) });
  }
  if (c.do === "clip-accent") {
    if (!/^[a-f0-9]{64}$/.test(c.hash) || (c.accent && !known(c.accent))) return { error: "no-name" };
    const { [c.hash]: _was, ...clips } = v.clips;
    if (c.accent !== null) {
      if (Object.keys(clips).length >= MAX_CLIPS) return { error: "too-many-accents" };
      clips[c.hash] = c.accent;
    }
    return put({ clips });
  }
  return { error: "no-name" };
}

/* ---- what a learner's device is told ---- */

/** The accents heard in a learner's material, by language: each with the
    recordings in it, cut to their first letters, which is plenty to tell a
    few thousand apart and a quarter of what it takes to keep. */
export type HeardAccents = Record<string, { id: string; name: string; clips: string[] }[]>;
export const CLIP_KEY = 16;

type Voiced = { clips?: string[]; slowClips?: string[]; wordClips?: unknown; voices?: Record<string, string>; answers?: unknown };

/** Every recording a form or a line holds, its answers' and the two words'
    of a pair included. */
export function clipsIn(part: Voiced): string[] {
  const answers = Array.isArray(part.answers) ? (part.answers as Voiced[]) : [];
  return [...new Set([part, ...answers].flatMap((x) => (isObj(x) ? [...((x as Voiced).clips || []), ...((x as Voiced).slowClips || [])] : [])).concat(wordClipsIn(part)))];
}

/** Adds one form's, line's or system's recordings to what a learner hears.
    Accents of the same name in two spaces are one to a learner of both. */
export function hearInto(out: HeardAccents, lang: string, v: LangVoices, hashes: string[], voices: Record<string, string> | undefined): void {
  if (!v.accents.length) return;
  for (const hash of hashes) {
    const a = accentOf(v, hash, (voices && voices[hash]) || "");
    if (!a) continue;
    const list = out[lang] || (out[lang] = []);
    let row = list.find((x) => x.id === a.id || same(x.name, a.name));
    if (!row) list.push((row = { id: a.id, name: a.name, clips: [] }));
    const key = hash.slice(0, CLIP_KEY);
    if (!row.clips.includes(key)) row.clips.push(key);
  }
}

/** A form, line or system with its speakers called what they are now. */
export function withSaidNames<T extends { voices?: Record<string, string> }>(part: T, v: LangVoices): T {
  if (!part.voices || !v.people.some((p) => p.was)) return part;
  return { ...part, voices: Object.fromEntries(Object.entries(part.voices).map(([h, n]) => [h, saidName(v, n)])) };
}

export function readHeard(raw: unknown): HeardAccents {
  const out: HeardAccents = {};
  if (!isObj(raw)) return out;
  for (const [lang, list] of Object.entries(raw)) {
    const rows = (Array.isArray(list) ? list : []).filter(isObj).map((a) => ({
      id: String(a.id || ""),
      name: said(a.name),
      clips: (Array.isArray(a.clips) ? a.clips : []).filter((x): x is string => typeof x === "string"),
    })).filter((a) => a.id && a.name);
    if (rows.length) out[lang] = rows;
  }
  return out;
}

/* ---- held for the app: a teacher's space ---- */

let HERE: SpaceVoices = {};
let USED: Record<string, string[]> = {};
const listeners = new Set<() => void>();
export const voicesHere = (): SpaceVoices => HERE;
export const voicesIn = (lang: string): LangVoices => HERE[lang] || NO_VOICES;
export function setVoicesHere(next: SpaceVoices): void {
  if (JSON.stringify(next) === JSON.stringify(HERE)) return;
  HERE = next;
  listeners.forEach((f) => f());
}
export const onVoices = (f: () => void): (() => void) => {
  listeners.add(f);
  return () => { listeners.delete(f); };
};
/** The names on the space's recordings, by language, for the ones nothing
    else is known about. Told by Teaching, which holds the cards. */
export const setNamesUsed = (next: Record<string, string[]>): void => { USED = next; };

/** Everybody to offer, as they are called now, once each, in order. */
export function peopleIn(lang: string, also: string[] = []): string[] {
  const v = voicesIn(lang);
  const out = new Map<string, string>();
  for (const n of [...v.people.map((p) => p.name), ...(USED[lang] || []), ...also]) {
    const name = saidName(v, n);
    if (name && !out.has(name.toLocaleLowerCase())) out.set(name.toLocaleLowerCase(), name);
  }
  return [...out.values()].sort((a, b) => a.localeCompare(b));
}

/* The last person to speak into this device, by language (the owner's 15a). */
const LAST_KEY = "mt-last-speaker";
export function lastSpeaker(lang: string): string {
  try {
    const held = JSON.parse(localStorage.getItem(LAST_KEY) || "{}");
    return isObj(held) ? said(held[lang]) : "";
  } catch (e) {
    return "";
  }
}
export function rememberSpeaker(lang: string, name: string): void {
  try {
    const held = JSON.parse(localStorage.getItem(LAST_KEY) || "{}");
    localStorage.setItem(LAST_KEY, JSON.stringify({ ...(isObj(held) ? held : {}), [lang]: name }));
  } catch (e) {
    /* Private browsing: asked again next time. */
  }
}

/* ---- held for the app: what a learner hears ---- */

let HEARD: Map<string, { lang: string; id: string; name: string }> = new Map();
let HEARD_FROM: HeardAccents | null = null;
export function setHeardAccents(next: HeardAccents): void {
  if (next === HEARD_FROM) return;
  HEARD_FROM = next;
  HEARD = new Map(Object.entries(next).flatMap(([lang, list]) =>
    list.flatMap((a) => a.clips.map((c) => [c, { lang, id: a.id, name: a.name }] as const))));
}
/** The accent of a recording on a learner's device. */
export const heardAccent = (hash: string): { lang: string; id: string; name: string } | undefined => HEARD.get(hash.slice(0, CLIP_KEY));

/** Whose voice a recording is and its accent, for a list of them on either
    side: a teacher's space knows both, a learner's device was told. */
export function voiceOn(hash: string, name: string): { name: string; accent: string } {
  const v = Object.values(HERE).find((x) => x.clips[hash] !== undefined || (name && speakerOf(x, name)));
  const heard = heardAccent(hash);
  const accent = (v && accentOf(v, hash, name)) || heard;
  return { name: v ? saidName(v, name) : name, accent: accent ? accent.name : "" };
}
