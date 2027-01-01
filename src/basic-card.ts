/*
 * Basic and advanced cards.
 *
 * A quick card is a word or phrase with one form, in no sentence and no
 * scene: a name, the word and its English, and its decks, all on the card
 * screen's first tab. Everything else — the type, the subtype, more forms,
 * blanks, other meanings — is on the tabs after it (Content, In sentences
 * or Blanks, and More since 0.755), which are there only while "Build an
 * advanced card" is ticked. The owner's design, 0.515.
 *
 * Kept apart from the card editor so the rules can be tested on their own.
 */
import type { Card } from "./types.ts";
import { formsOf } from "./cards.ts";
import { isDialog } from "./dialogs.ts";
import { isSentence } from "./variables.ts";
import { GRAMMAR, LANGUAGES } from "./languages.ts";
import { splitAlternatives } from "./answers.ts";

type Shape = "word" | "sentence" | "scene";

const some = (v: unknown): boolean => (Array.isArray(v) ? v.length > 0 : !!String(v || "").trim());

/* Whether a form has anything written in it — the card editor's own test. */
const written = (f: Record<string, any>): boolean =>
  some(f.ar) || some(f.lat) || some(f.en) || some(f.clips) || some(f.slowClips) || some(f.images) ||
  (Array.isArray(f.answers) && f.answers.some((a: any) => a && (some(a.text) || some(a.lat))));

/* The grammar a form or an answer can carry, and the classifier a
   language may keep beside the word: none of it is on the basic form. */
const grammarFields = (): { field: string; unset: string[] }[] => [
  ...Object.values(GRAMMAR).map((d) => ({
    field: d.field,
    /* A required one always holds something; its default is "not said". */
    unset: ["", ...(d.required ? [d.default || (d.options[0] || [""])[0]] : [])],
  })),
  ...Object.values(LANGUAGES)
    .filter((l) => l.lexical)
    .map((l) => ({ field: (l.lexical as { key: string }).key, unset: [""] })),
  /* And a noun's English for more than one, written beside it (0.964). */
  { field: "enMany", unset: [""] },
];

/* Whether a form, or any of its accepted answers, says anything about its
   grammar — so a card that does opens as advanced. */
export function hasGrammar(form: Record<string, any> | null | undefined): boolean {
  if (!form) return false;
  const says = (o: Record<string, any>) =>
    grammarFields().some(({ field, unset }) => o[field] != null && !unset.includes(String(o[field]).trim()));
  return says(form) || (Array.isArray(form.answers) && form.answers.some((a: any) => a && says(a)));
}

/* The form with its grammar taken off, on it and on every answer. */
export function withoutGrammar<F extends Record<string, any>>(form: F): F {
  const strip = (o: Record<string, any>) => {
    const out = { ...o };
    for (const { field } of grammarFields()) delete out[field];
    return out;
  };
  const out = strip(form);
  if (Array.isArray(form.answers)) out.answers = form.answers.map((a: any) => (a && typeof a === "object" ? strip(a) : a));
  return out as F;
}

/*
 * Whether a saved card opens with the box ticked: wherever it carries
 * anything the basic form would not show, so nothing on it is ever out of
 * sight.
 */
export function opensAdvanced(card: Card | null | undefined): boolean {
  if (!card) return false;
  if (isDialog(card as any) || isSentence(card)) return true;
  const c = card as Record<string, any>;
  return formsOf(card).length > 1 || hasGrammar(formsOf(card)[0]) || some(c.category) || some(c.examples) || some(c.tenseExamples) || some(c.fills) ||
    some(c.ref) || some(c.uses) || some(c.clue);
}

/*
 * What a basic card is saved as: the card's own word and nothing the
 * other tabs hold. Whatever was written there and is still in the draft
 * — the teacher unticked the box — goes with this save, which the line
 * under the box says beforehand (see droppedByBasic).
 */
export function basicCard<T extends { forms: unknown[] }>(card: T, main: Record<string, any>): T {
  return {
    ...card,
    forms: [withoutGrammar(main)],
    category: "",
    sentence: false,
    examples: [],
    tenseExamples: [],
    uses: [],
    fills: [],
    ref: "",
    spread: [],
    stripped: [],
    drill: !!main && main.ask !== false,
    scene: null,
  };
}

/* What saving a basic card would drop from what is written in the draft,
   in the teacher's words, for the line under the box. */
export function droppedByBasic(
  word: { forms: Record<string, any>[]; tableCells?: Record<string, any>[]; category?: string; fills?: string[]; refName?: string; uses?: string[]; writtenExamples?: unknown[]; writtenTenseExamples?: unknown[] },
  clue: string,
  picked: Shape,
): string[] {
  const out: string[] = [];
  if (picked === "sentence") out.push("the sentence");
  if (picked === "scene") out.push("the scene");
  const more = word.forms.slice(1).filter(written).length;
  if (more) out.push(more === 1 ? "1 other form" : `${more} other forms`);
  if (hasGrammar(word.forms[0])) out.push("the grammar");
  if ((word.tableCells || []).some((c) => some(c.ar) || some(c.en))) out.push("the table");
  if (some(word.category)) out.push("the kind of word");
  if (some(word.writtenExamples) || some(word.writtenTenseExamples)) out.push("the examples");
  if (some(word.fills) || some(word.refName)) out.push("the blanks it fills");
  if (some(word.uses)) out.push("the words it teaches");
  if (some(clue)) out.push("the clue for its other meanings");
  return out;
}

/*
 * Whether a basic card's word says no more than its hero does (0.732): one
 * spelling, one way of saying it, one English, and nothing recorded,
 * pictured or written besides. Then a card being read hides its Content
 * block, since the card drawn at the top already shows all of it;
 * otherwise the block stays, so a recording, a picture or a second answer
 * is never out of sight.
 */
export function onlyWords(form: Record<string, any> | null | undefined): boolean {
  if (!form) return true;
  const count = (v: unknown) => splitAlternatives(typeof v === "string" ? v : "").filter(Boolean).length;
  /* A saved word carries its one spelling as an answer too; a second one,
     or one with its own recording or picture, is more than the hero says. */
  const answers = Array.isArray(form.answers) ? form.answers.filter((a: any) => a && (some(a.text) || some(a.lat))) : [];
  return count(form.ar) <= 1 && count(form.lat) <= 1 && count(form.en) <= 1 && answers.length <= 1 &&
    !answers.some((a: any) => some(a.clips) || some(a.slowClips) || some(a.images)) &&
    !some(form.clips) && !some(form.slowClips) && !some(form.images) && !some(form.voices);
}
