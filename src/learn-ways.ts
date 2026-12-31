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
 * And from 0.925 which words for *I* are theirs, in a language where a man
 * and a woman say different ones (see people.ts): what they write is then
 * their own, and what they read or hear is anybody's.
 *
 * And from 0.912 (the owner's 18a) which accent they want to hear, once for
 * each language whose recordings are in two or more. It changes only which
 * of a word's recordings plays, never what is asked: see takes.ts.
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
import type { HeardAccents } from "./speakers.ts";
import type { Lang } from "./types.ts";
import type { Speaker } from "./people.ts";

/** How much of a pronunciation: everywhere, behind the hint only, nowhere. */
export type SaidWay = "lot" | "stuck" | "none";
export type EnglishWay = "lot" | "little";
/** Which words for *I* are the learner's: the ones a man uses, or a woman. */
export type SelfWay = "man" | "woman";
type SaidQuestion = "latin" | "notes" | "english" | "self";
export type WayQuestion = SaidQuestion | `accent:${string}`;
/** The answer to an accent question that wants no accent before another. */
export const ANY_ACCENT = "any";

export interface Ways {
  latin?: SaidWay;
  notes?: SaidWay;
  english?: EnglishWay;
  /** In a language whose word for *I* is a man's or a woman's (0.925). */
  self?: SelfWay;
  /** The accent wanted, by language, with its name: a learner of two spaces
      has two ids for one accent. An empty id is no preference. */
  accents?: Record<string, { id: string; name: string }>;
  /** The questions put to this person, answered or skipped. */
  asked?: WayQuestion[];
  /** An answer has at some time been other than the first, so practice may
      have gone without an exercise — see standingKeys in the trainer. */
  moved?: boolean;
}

export const NO_WAYS: Ways = {};
const QUESTIONS: SaidQuestion[] = ["self", "latin", "notes", "english"];

/** The language an accent question is about, or nothing for the others. */
export const accentLang = (q: string): string => (q.startsWith("accent:") ? q.slice(7) : "");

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
  if (r.self === "man" || r.self === "woman") out.self = r.self;
  const accents = Object.entries(r.accents && typeof r.accents === "object" ? r.accents : {})
    .filter(([, a]) => a && typeof a === "object")
    .map(([lang, a]) => [lang, { id: String(a.id || ""), name: String(a.name || "") }] as const);
  if (accents.length) out.accents = Object.fromEntries(accents);
  if (Array.isArray(r.asked)) {
    const asked = r.asked as unknown[];
    out.asked = [
      ...QUESTIONS.filter((q) => asked.includes(q)),
      ...new Set(asked.filter((q): q is WayQuestion => typeof q === "string" && !!accentLang(q))),
    ];
  }
  if (r.moved === true) out.moved = true;
  return out;
}

/** The answers with one more given. */
export function withWay(ways: Ways, q: WayQuestion, value: string, heard: HeardAccents = {}): Ways {
  const lang = accentLang(q);
  if (lang) {
    const a = (heard[lang] || []).find((x) => x.id === value);
    return readWays({
      ...ways,
      accents: { ...ways.accents, [lang]: a ? { id: a.id, name: a.name } : { id: "", name: "" } },
      asked: [...(ways.asked || []), q],
    });
  }
  return readWays({
    ...ways,
    [q]: value,
    asked: [...(ways.asked || []), q],
    /* Which words are theirs takes no exercise away. */
    moved: ways.moved || (q !== "self" && value !== "lot"),
  });
}

/** The questions put aside unanswered: not asked again, nothing changed. */
export const withSkipped = (ways: Ways, qs: WayQuestion[]): Ways =>
  readWays({ ...ways, asked: [...(ways.asked || []), ...qs] });

/** The answers given on the screens, put together at the end of them: one not
    given is skipped. Kept apart until then, so that going back to change an
    answer leaves no trace of the first one. */
export const withAnswers = (ways: Ways, qs: WayQuestion[], given: Partial<Record<WayQuestion, string>>, heard: HeardAccents = {}): Ways =>
  qs.reduce((w, q) => {
    const value = given[q];
    return value ? withWay(w, q, value, heard) : withSkipped(w, [q]);
  }, ways);

type LangLike = Pick<Lang, "translitDrilled" | "people">;
/* Only where one of its pairs is a man's or a woman's to say. */
const asksSelf = (l: LangLike): boolean => (l.people || []).some((r) => !!r.by);
/** Whose words the learner says, or nothing while they have not said. */
export const selfOf = (ways: Ways): Speaker | "" => (ways.self === "man" ? "m" : ways.self === "woman" ? "f" : "");
const usesLatin = (l: LangLike): boolean => l.translitDrilled !== false;

/** The questions that mean something to somebody studying these languages. */
export function questionsFor(langs: (LangLike & { id?: string })[], heard: HeardAccents = {}): WayQuestion[] {
  if (!langs.length) return [];
  const accents = langs.map((l) => l.id || "").filter((id) => (heard[id] || []).length > 1);
  return [
    ...QUESTIONS.filter((q) => (q === "self" ? langs.some(asksSelf) : q === "latin" ? langs.some(usesLatin) : q === "notes" ? !langs.every(usesLatin) : true)),
    ...accents.map((id): WayQuestion => `accent:${id}`),
  ];
}

/** And of those, the ones not yet put to them. */
export const questionsLeft = (ways: Ways, langs: (LangLike & { id?: string })[], heard: HeardAccents = {}): WayQuestion[] =>
  questionsFor(langs, heard).filter((q) => !answerTo(ways, q) && !(ways.asked || []).includes(q));

/** What was answered, as the choice it was; nothing where nothing was. */
export function answerTo(ways: Ways, q: WayQuestion, heard: HeardAccents = {}): string | undefined {
  const lang = accentLang(q);
  if (!lang) return ways[q as SaidQuestion];
  const a = (ways.accents || {})[lang];
  if (!a) return undefined;
  const now = a.id ? (heard[lang] || []).find((x) => isAccentOf(ways, lang, x)) : undefined;
  return now ? now.id : a.id || ANY_ACCENT;
}

/** Whether the learner asked to hear one accent of this language. */
export const accentChosen = (ways: Ways, lang: string): boolean => !!((ways.accents || {})[lang] || { id: "" }).id;
/** Whether this is the one. By name too: see `accents` above. */
export const isAccentOf = (ways: Ways, lang: string, a: { id: string; name: string }): boolean => {
  const want = (ways.accents || {})[lang];
  return !!want && !!want.id && (want.id === a.id || want.name.toLocaleLowerCase() === a.name.toLocaleLowerCase());
};

/** Whether a question is about this language, for the example it is shown with. */
export const isAbout = (q: WayQuestion, lang: LangLike & { id?: string }): boolean =>
  accentLang(q) ? accentLang(q) === lang.id : q === "self" ? asksSelf(lang) : q === "english" || (q === "latin") === usesLatin(lang);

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
  /* The owner's 12c: about them, and naming no word they have not met. */
  if (q === "self") return "Which words for \u201cI\u201d should you learn?";
  if (q === "latin") return `Do you like learning ${names} with Latin letters?`;
  if (q === "notes") return `Do you like pronunciation notes in ${names}?`;
  if (accentLang(q)) return `Which accent do you want to hear in ${names}?`;
  return `Do you like learning ${names} through English?`;
}

/** A question as Settings puts it, and its answers in both places. */
export function wayWords(q: WayQuestion, heard: HeardAccents = {}): { title: string; options: { value: string; label: string }[] } {
  const lang = accentLang(q);
  if (!lang) return WAY_WORDS[q as SaidQuestion];
  return {
    title: "Which accent do you want to hear?",
    options: [...(heard[lang] || []).map((a) => ({ value: a.id, label: a.name })), { value: ANY_ACCENT, label: "No preference" }],
  };
}

const WAY_WORDS: Record<SaidQuestion, { title: string; options: { value: string; label: string }[] }> = {
  self: {
    title: "Which words for \u201cI\u201d should you learn?",
    options: [
      { value: "man", label: "The ones a man uses" },
      { value: "woman", label: "The ones a woman uses" },
    ],
  },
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
