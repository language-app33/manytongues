/*
 * A card as it is sent to be saved, from what an editor wrote.
 *
 * One function for the card editor and for Fill in cards (0.959), so a card
 * filled in on a run is the card its own page would have saved.
 */
import type { Card, LangId } from "./types.ts";
import type { writtenCard } from "./card-editor.tsx";
import { dimValues } from "./languages.ts";

type Saved = ReturnType<typeof writtenCard>;
type Written = Pick<Saved, "note" | "name" | "examples" | "category" | "sentence" | "uses" | "fills" | "ref" | "drill"> &
  Partial<Pick<Saved, "tenseExamples" | "saidTo">> & {
  forms: any[];
  scene: { title: string; sceneKind: string; song?: unknown; speakers: string[]; you: number | null; lines: any[] } | null;
  marksNotNeeded?: boolean;
  /** Which meaning this card is, for a question another card shares its
      prompt with. Said every time, so a clue taken off comes off. */
  clue: string;
  /** Whether its English keeps its capitals, where it was asked: yes or no,
      so a no stays a no — see capitals.ts. */
  capitals?: boolean | null;
};

/** `was` is the card being edited, or null for a new one. */
export function cardBody(was: Card | null, lang: LangId, w: Written): Partial<Card> {
  const head = { id: was ? was.id : "", lang };
  const { scene } = w;
  if (scene) {
    return {
      ...head,
      /* A scene's name is the card's own word: a conversation has nothing
         else to put there, and its turns are the lesson. It has no note —
         the setting it once took is gone, and saying nothing here clears one
         an older scene still holds. */
      forms: [{ ar: "", en: scene.title, lat: "" }],
      note: "",
      uses: [],
      speakers: scene.speakers,
      you: scene.you,
      lines: scene.lines,
      /* A text or a conversation, said either way: the server reads saying
         nothing as "unchanged", which is what a build from before texts
         means by it. */
      sceneKind: scene.sceneKind,
      /* A text's song (0.843): saying nothing takes it off, which is what
         Remove means. */
      song: scene.song || undefined,
    } as unknown as Partial<Card>;
  }
  const [main, ...subs] = w.forms as Record<string, any>[];
  return {
    ...head,
    /* The card's own word first, then every other form of it — one list,
       which is how a card is stored and how the editor has always held it. A
       form with nothing written in it is not a form. */
    forms: [
      {
        ...main,
        ar: main.ar.trim(),
        en: main.en.trim(),
        lat: main.lat.trim(),
        ...dimValues(main),
        /* And whether the card's own word is asked about, as against the
           forms under it: a verb whose table is the lesson and whose
           dictionary form is there to be read. */
        ask: main.ask !== false,
      },
      ...subs.filter((f) => f.ar.trim() || f.en.trim()),
    ],
    note: w.note.trim(),
    /* What to call it in a list, where its own words do not name it — a verb
       saved as the form a dictionary lists. Empty on every other card. */
    name: w.name,
    /* And the examples a verb's subjunctive is practised in. Said every
       time, so a verb whose examples were all taken off loses them. */
    examples: w.examples,
    tenseExamples: w.tenseExamples,
    /* And what the teacher says the word is — a noun, a verb, a name. Which
       table the editor offers follows from it; nothing about how the card is
       drilled reads it. */
    category: w.category,
    /* And whether it is a sentence — a frame other cards are dropped into —
       which is the teacher's answer and not something to be worked out from
       the braces afterwards. A conversation is asked nothing here: its turns
       are the cards. */
    sentence: w.sentence,
    uses: w.uses,
    /* Which blanks it fills — one name or several — and whether it is a
       question of its own. A conversation is neither: its turns are the
       cards, and the editor does not offer either field on one. */
    fills: w.fills,
    /* The ID the teacher gave it, which another card's blank may ask for by
       name. */
    ref: w.ref,
    drill: w.drill,
    /* And that its word needs no vowel marks, where the teacher said so
       (0.770): yes or no, so a no clears it. */
    marksNotNeeded: !!w.marksNotNeeded,
    /* Which verb column it is, where it is a pronoun the Pronouns screen
       wrote: kept through an edit here, since this screen does not ask it
       and a save without it would take it away. */
    ...(was && was.person ? { person: was.person } : {}),
    /* And what it reads as with "to be", for the same reason: written on the
       Pronouns screen only. */
    ...(was && was.enIs ? { enIs: was.enIs } : {}),
    ...(was && was.enAsk ? { enAsk: was.enAsk } : {}),
    clue: w.clue,
    /* And who a sentence is said to: "" takes it off. */
    saidTo: String(w.saidTo || ""),
    ...(typeof w.capitals === "boolean" ? { capitals: w.capitals } : {}),
  } as Partial<Card>;
}
