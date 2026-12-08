/*
 * What a report says about how the person got there (0.836; the owner's
 * answers 10a and 11a).
 *
 * Two short lists, kept on this device only and sent only with a report or
 * with feedback:
 *
 *   steps   the last 20 screens they went through, with the time of each —
 *           the names of screens and nothing typed on them
 *   errors  the app's own hidden errors of the last quarter of an hour, at
 *           most 10: a request the server refused, a recording that would
 *           not play, a part of a screen that crashed
 *
 * Both are a line added to an array, so keeping them costs nothing a person
 * could notice. They are written to sessionStorage as well as kept in
 * memory, so a crash and a reload do not lose the steps that led to it;
 * a new tab or a new launch starts afresh, which is the point at which they
 * stop describing anything.
 *
 * Pure underneath, so the lines a report carries are checked by a test:
 * the clock and the time zone are passed in, and the storage is reached
 * through `globalThis` so a runtime without it keeps everything in memory.
 */

export interface Mark {
  at: number;
  what: string;
}

export const MAX_STEPS = 20;
export const MAX_ERRORS = 10;
export const ERROR_MINUTES = 15;

const STEPS_KEY = "manytongues:trail-steps";
const ERRORS_KEY = "manytongues:trail-errors";

function session(): Storage | null {
  try {
    return (globalThis as { sessionStorage?: Storage }).sessionStorage || null;
  } catch (e) {
    return null;
  }
}

function load(key: string): Mark[] {
  try {
    const raw = session()?.getItem(key);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((m) => m && typeof m.at === "number" && typeof m.what === "string") : [];
  } catch (e) {
    return [];
  }
}

function save(key: string, list: Mark[]) {
  try {
    session()?.setItem(key, JSON.stringify(list));
  } catch (e) {
    /* full or blocked: the list lives in memory for this launch */
  }
}

let steps: Mark[] | null = null;
let errors: Mark[] | null = null;

/**
 * One more mark on a list: the same thing twice running is one mark (a
 * screen drawn again is not a step, an error repeating in a loop is one
 * error), and the list keeps its newest `max`.
 */
export function addMark(list: Mark[], what: string, at: number, max: number): Mark[] {
  const said = String(what || "").replace(/\s+/g, " ").trim().slice(0, 120);
  if (!said) return list;
  const last = list[list.length - 1];
  if (last && last.what === said) return list;
  return list.concat([{ at, what: said }]).slice(-max);
}

/** The screen they are on now, by its name. */
export function noteStep(what: string, at = Date.now()) {
  if (!steps) steps = load(STEPS_KEY);
  const next = addMark(steps, what, at, MAX_STEPS);
  if (next === steps) return;
  steps = next;
  save(STEPS_KEY, steps);
}

/** Something that went wrong without the person necessarily being told. */
export function noteError(what: string, at = Date.now()) {
  if (!errors) errors = load(ERRORS_KEY);
  const next = addMark(errors, what, at, MAX_ERRORS);
  if (next === errors) return;
  errors = next;
  save(ERRORS_KEY, errors);
}

/** The steps kept, oldest first. */
export const stepsNow = (): Mark[] => (steps || (steps = load(STEPS_KEY))).slice();
/** The errors kept that are recent enough to matter, oldest first. */
export const errorsNow = (now = Date.now()): Mark[] =>
  (errors || (errors = load(ERRORS_KEY))).filter((m) => now - m.at <= ERROR_MINUTES * 60 * 1000);

/** For tests: start both lists empty. */
export function forgetTrail() {
  steps = [];
  errors = [];
  save(STEPS_KEY, []);
  save(ERRORS_KEY, []);
}

/** "23:48" in the given time zone, or the device's own. */
export function clock(at: number, timeZone?: string): string {
  try {
    return new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hour12: false, ...(timeZone ? { timeZone } : {}) }).format(at);
  } catch (e) {
    const d = new Date(at);
    return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
  }
}

/** One line a mark, "23:48 Lesson 3", newest last. */
export const marksText = (list: Mark[], timeZone?: string): string =>
  list.map((m) => `${clock(m.at, timeZone)} ${m.what}`).join("\n");

/** "23:48, Europe/London" — when it was on their phone, and where that is. */
export function localText(at: number, timeZone?: string): string {
  const zone = timeZone || (() => {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || "";
    } catch (e) {
      return "";
    }
  })();
  const d = new Date(at);
  const day = (() => {
    try {
      return new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", ...(zone ? { timeZone: zone } : {}) }).format(d);
    } catch (e) {
      return "";
    }
  })();
  return [day, clock(at, zone || undefined)].filter(Boolean).join(" ") + (zone ? `, ${zone}` : "");
}

/*
 * Errors nobody caught: a script failing outright, or a promise refused with
 * nothing waiting for it. Called once, as the app starts. A part of a screen
 * that crashes is noted by the error boundary that catches it.
 */
let listening = false;
export function listenForErrors() {
  if (listening || typeof window === "undefined" || !window.addEventListener) return;
  listening = true;
  window.addEventListener("error", (e) => {
    const msg = (e && (e.message || (e.error && e.error.message))) || "a script error";
    noteError(`script: ${msg}`);
  });
  window.addEventListener("unhandledrejection", (e) => {
    const r = e && (e as PromiseRejectionEvent).reason;
    const msg = (r && (r.message || String(r))) || "a promise was refused";
    noteError(`unhandled: ${msg}`);
  });
}
