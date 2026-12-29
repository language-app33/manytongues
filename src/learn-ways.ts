/*
 * How a learner likes to learn (0.899): the onboarding questions about
 * Latin letters, pronunciation notes and English, and what the answers
 * change in practice.
 *
 * Three questions, each asked once and only of somebody it means anything
 * to:
 *
 *   * `latin`: a language with a script of its own, whose words can also be
 *     written in Latin letters (`translitDrilled` in its pack);
 *   * `notes`: a language already written in Latin letters, whose cards may
 *     hold a note on how a word is said instead;
 *   * `english`: every language.
 *
 * One answer each for everything the learner studies, kept in the
 * learner's settings under `ways`. No answer is the app as it was before
 * the questions existed, which is also what the first answer to each says.
 *
 * A course's own switches (course-practice.ts) come first and these after
 * them, so whichever asks for less holds: a learner can turn English down
 * in an ordinary course and never up in one without it.
 *
 * Pure. What a form can be asked goes through `waysAllow`, applied in the
 * trainer straight after the courses' switches.
 */
import { allowedBy } from "./course-practice.ts";
import { EX } from "./languages.ts";
import type { Lang } from "./types.ts";

/** How much of a pronunciation: everywhere, behind the hint only, nowhere. */
export type SaidWay = "lot" | "stuck" | "none";
export type EnglishWay = "lot" | "little";
export type WayQuestion = "latin" | "notes" | "english";

export interface Ways {
  latin?: SaidWay;
  notes?: SaidWay;
  english?: EnglishWay;
  /** The questions put to this person, answered or skipped. */
  asked?: WayQuestion[];
  /** An answer has at some time been other than the first, so practice may
      have gone without an exercise — see standingKeys in the trainer. */
  moved?: boolean;
}

export const NO_WAYS: Ways = {};
const QUESTIONS: WayQuestion[] = ["latin", "notes", "english"];

/** The stored answers, narrowed: settings are an open bag. */
export function readWays(raw: unknown): Ways {
  if (!raw || typeof raw !== "object") return NO_WAYS;
  const r = raw as Record<string, unknown>;
  const said = (v: unknown): SaidWay | undefined => (v === "lot" || v === "stuck" || v === "none" ? v : undefined);
  const out: Ways = {};
  const latin = said(r.latin);
  const notes = said(r.notes);
  if (latin) out.latin = latin;
  if (notes) out.notes = notes;
  if (r.english === "lot" || r.english === "little") out.english = r.english;
  if (Array.isArray(r.asked)) out.asked = QUESTIONS.filter((q) => (r.asked as unknown[]).includes(q));
  if (r.moved === true) out.moved = true;
  return out;
}

/** The answers with one more given. */
export function withWay(ways: Ways, q: WayQuestion, value: string): Ways {
  return readWays({
    ...ways,
    [q]: value,
    asked: [...(ways.asked || []), q],
    moved: ways.moved || value !== "lot",
  });
}

/** The questions put aside unanswered: not asked again, nothing changed. */
export const withSkipped = (ways: Ways, qs: WayQuestion[]): Ways =>
  readWays({ ...ways, asked: [...(ways.asked || []), ...qs] });

/** The answers given on the screens, put together at the end of them: one not
    given is skipped. Kept apart until then, so that going back to change an
    answer leaves no trace of the first one. */
export const withAnswers = (ways: Ways, qs: WayQuestion[], given: Partial<Record<WayQuestion, string>>): Ways =>
  qs.reduce((w, q) => {
    const value = given[q];
    return value ? withWay(w, q, value) : withSkipped(w, [q]);
  }, ways);

type LangLike = Pick<Lang, "translitDrilled">;
const usesLatin = (l: LangLike): boolean => l.translitDrilled !== false;

/** The questions that mean something to somebody studying these languages. */
export function questionsFor(langs: LangLike[]): WayQuestion[] {
  if (!langs.length) return [];
  return QUESTIONS.filter((q) => (q === "latin" ? langs.some(usesLatin) : q === "notes" ? !langs.every(usesLatin) : true));
}

/** And of those, the ones not yet put to them. */
export const questionsLeft = (ways: Ways, langs: LangLike[]): WayQuestion[] =>
  questionsFor(langs).filter((q) => !ways[q] && !(ways.asked || []).includes(q));

/** Whether a question is about this language, for the example it is shown with. */
export const isAbout = (q: WayQuestion, lang: LangLike): boolean =>
  q === "english" || (q === "latin") === usesLatin(lang);

/** How a language's pronunciations are to be shown in practice. */
export const saidWay = (ways: Ways, lang: LangLike): SaidWay => (usesLatin(lang) ? ways.latin : ways.notes) || "lot";

/** The exercises that ask for a word from its Latin letters, or in them. */
export const LATIN_TYPES: string[] = Object.keys(EX).filter((t) => (EX[t].needs || []).includes("lat"));

/**
 * Of the exercises a form may be asked, the ones this learner is.
 *
 * Each step stands only where it leaves two exercises, the fewest a form is
 * practised with: a card is never lost to a preference. Less English is a
 * course's *Little translation*, asked of the learner instead.
 */
export function waysAllow(ways: Ways, types: string[], lang: LangLike): string[] {
  const keep = (was: string[], next: string[]) => (next.length >= Math.min(2, was.length) ? next : was);
  let out = types;
  if (usesLatin(lang) && saidWay(ways, lang) !== "lot") out = keep(out, out.filter((t) => !LATIN_TYPES.includes(t)));
  if (ways.english === "little") out = keep(out, allowedBy({ mode: "little", off: [] }, out));
  return out;
}

/** The studied languages a question is about, named: "Arabic and Vietnamese". */
export function langsNamed(q: WayQuestion, langs: Lang[]): string {
  const names = [...new Set(langs.filter((l) => isAbout(q, l)).map((l) => l.scriptLabel))];
  return names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0] || "";
}

/** A question as it is put on a screen of its own, naming the languages it
    is about (0.906). Settings names them on a line above instead. */
export function wayTitle(q: WayQuestion, langs: Lang[]): string {
  const names = langsNamed(q, langs);
  if (q === "latin") return `Do you like learning ${names} with Latin letters?`;
  if (q === "notes") return `Do you like pronunciation notes in ${names}?`;
  return `Do you like learning ${names} through English?`;
}

/** What each question says in Settings, and its answers in both places. */
export const WAY_WORDS: Record<WayQuestion, { title: string; options: { value: string; label: string }[] }> = {
  latin: {
    title: "Do you like learning with Latin letters?",
    options: [
      { value: "lot", label: "I like Latin letters as a help" },
      { value: "stuck", label: "Only when I'm stuck" },
      { value: "none", label: "I prefer to learn without them" },
    ],
  },
  notes: {
    title: "Do you like pronunciation notes?",
    options: [
      { value: "lot", label: "I like seeing them" },
      { value: "stuck", label: "Only when I'm stuck" },
      { value: "none", label: "I prefer to learn without them" },
    ],
  },
  english: {
    title: "Do you like learning through English?",
    options: [
      { value: "lot", label: "I like learning through English" },
      { value: "little", label: "I prefer as little English as possible" },
    ],
  },
};
