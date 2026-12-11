/*
 * A text's song (0.843): the one music file a text is sung to, and in a
 * later release the moments each of its lines begins.
 *
 * Pure: no React, no network, no language text. The file itself is stored
 * the way a recording is, as `clip:<hash>` on the server, so everything
 * that already moves recordings about (backups, exports, the daily sweep,
 * keeping one on a phone) moves a song too. What a card holds is only its
 * hash, its name and its length. The hash sits in a list called `clips`
 * because that is the name `mediaIn` looks for anywhere in a card.
 */

export const MAX_SONG_BYTES = 8 * 1024 * 1024;
export const MAX_SONG_SECS = 3600;
export const MAX_MARKS = 24;
export const MAX_SONG_NAME = 80;
export type Song = { clips: string[]; name: string; secs: number };

const HASH = /^[0-9a-f]{64}$/;

/*
 * The type a song is stored as, or "" for a file that is not taken. MP3 and
 * M4A/AAC only, because every phone plays them; the file's own type is not
 * trusted, since some phones report none at all.
 */
export function songMime(fileName: string, fileType: string): string {
  const type = String(fileType || "").toLowerCase().trim();
  const name = String(fileName || "").toLowerCase().trim();
  if (type === "audio/mpeg" || type === "audio/mp3" || name.endsWith(".mp3")) return "audio/mpeg";
  if (type === "audio/mp4" || type === "audio/x-m4a" || type === "audio/m4a" || name.endsWith(".m4a") || name.endsWith(".mp4")) {
    return "audio/mp4";
  }
  if (type === "audio/aac" || name.endsWith(".aac")) return "audio/aac";
  return "";
}

/** A song's name from its file's: no folder, no extension, one line, at most 80. "Song" if empty. */
export function songName(fileName: string): string {
  const base = String(fileName || "").split(/[\\/]/).pop() || "";
  const dot = base.lastIndexOf(".");
  const bare = dot > 0 ? base.slice(0, dot) : base;
  const line = bare.replace(/\s+/g, " ").trim().slice(0, MAX_SONG_NAME).trim();
  return line || "Song";
}

const tenth = (n: number): number => Math.round(n * 10) / 10;

/** A card's song, or null: one 64-hex hash, a name, a length. Reads anything safely. */
export function songOf(card: unknown): { clip: string; name: string; secs: number } | null {
  if (!card || typeof card !== "object") return null;
  const song = (card as { song?: unknown }).song;
  if (!song || typeof song !== "object") return null;
  const s = song as { clips?: unknown; name?: unknown; secs?: unknown };
  const clip = Array.isArray(s.clips) ? s.clips.find((h) => typeof h === "string" && HASH.test(h)) : undefined;
  if (typeof clip !== "string") return null;
  const secs = typeof s.secs === "number" && Number.isFinite(s.secs) ? s.secs : NaN;
  if (!(secs > 0)) return null;
  const name = typeof s.name === "string" ? s.name.replace(/\s+/g, " ").trim().slice(0, MAX_SONG_NAME) : "";
  return { clip, name: name || "Song", secs: Math.min(MAX_SONG_SECS, Math.max(1, tenth(secs))) };
}

/** The song as a card stores it. */
export function songField(clip: string, name: string, secs: number): Song {
  return { clips: [clip], name: songName(name), secs: Math.min(MAX_SONG_SECS, Math.max(1, tenth(Number(secs) || 1))) };
}

/** Marks as stored: finite, 0..3600, one decimal, unique, sorted, at most 24. */
export function cleanMarks(list: unknown): number[] {
  if (!Array.isArray(list)) return [];
  const kept = list
    .filter((n): n is number => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= MAX_SONG_SECS)
    .map(tenth);
  return [...new Set(kept)].sort((a, b) => a - b).slice(0, MAX_MARKS);
}

/** Which line is being sung at t: the one holding the latest mark at or before t. null before the first mark or with no marks. */
export function lineAt(lines: { id: string; at?: number[] }[], t: number): string | null {
  let best: { id: string; at: number } | null = null;
  for (const line of lines || []) {
    for (const m of line.at || []) {
      if (m <= t && (!best || m >= best.at)) best = { id: line.id, at: m };
    }
  }
  return best ? best.id : null;
}

/** Where a tap on a line sends the song: its first mark later than t + 0.5, else its first mark. null with no marks. */
export function jumpFor(at: number[] | undefined, t: number): number | null {
  const marks = cleanMarks(at);
  if (!marks.length) return null;
  const later = marks.find((m) => m > t + 0.5);
  return later === undefined ? marks[0] : later;
}

/** The earliest mark among these lines, or 0. */
export function songStart(lines: readonly object[]): number {
  const all = (lines || []).flatMap((l) => cleanMarks(l && (l as { at?: unknown }).at));
  return all.length ? Math.min(...all) : 0;
}

/** "0:07", "3:41", "61:05". Whole seconds, rounded down. */
export function clock(secs: number): string {
  const whole = Math.max(0, Math.floor(Number(secs) || 0));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

/** "9.4 MB" from bytes, one decimal. */
export function megabytes(bytes: number): string {
  return `${(Math.max(0, Number(bytes) || 0) / (1024 * 1024)).toFixed(1)} MB`;
}

/* A timed song's lines as stops (0.845): every moment a line begins, in
   order, so "this line again", "the line before" and "the next line" are
   a look-up rather than ten seconds either way. */
export type SongStops = { prev: number | null; again: number | null; next: number | null };
export function songStops(marks: number[], t: number): SongStops {
  /* Every line's, so more than one line's worth of marks: not cleanMarks. */
  const all = [...new Set((marks || []).filter((n) => Number.isFinite(n)))].sort((a, b) => a - b);
  /* The line being sung: the latest start at or a hair after t, so a
     line just jumped to is the line, not the one before it. */
  let cur = -1;
  for (let i = 0; i < all.length; i++) if (all[i] <= t + 0.05) cur = i;
  return {
    again: cur >= 0 ? all[cur] : null,
    prev: cur > 0 ? all[cur - 1] : null,
    next: cur + 1 < all.length ? all[cur + 1] : null,
  };
}


/* One line of a timed song as a question plays it (0.848, the owner's
   15b): from a second before the line's first mark to the next mark of
   any line after it, or to the end. null for a line with no mark. */
export function lineClip(lines: readonly { at?: unknown }[], index: number): { from: number; to: number | null } | null {
  const line = (lines || [])[index];
  const own = cleanMarks(line && line.at);
  if (!own.length) return null;
  const start = own[0];
  const later = (lines || [])
    .flatMap((l) => cleanMarks(l && l.at))
    .filter((m) => m > start + 0.05)
    .sort((a, b) => a - b);
  return { from: Math.max(0, tenth(start - 1)), to: later.length ? later[0] : null };
}
