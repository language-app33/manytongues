/*
 * Every exercise a card could be asked, and what the ones it cannot are
 * waiting for.
 *
 * "What is on a card decides what can be asked of it" is the rule the
 * whole exercise table rests on, and until now it was a sentence in a help
 * screen. This is what lets a screen show it: the exercises a card can do,
 * the ones it cannot, and the missing field behind each of those — a
 * recording, the meaning, a phrase that uses the word. A card one field
 * short of two more exercises is worth saying so about.
 *
 * Two things are left out rather than shown as impossible, because they
 * are not about missing data:
 *
 *   - exercises for another shape of card. A word is not waiting for a
 *     conversation, and a conversation is not waiting to be asked what it
 *     means.
 *   - exercises this language never drills. Telling a Vietnamese teacher
 *     their card cannot be asked for its romanisation answers a question
 *     nobody asked.
 *
 * Pure, and told rather than asking: which phrases show a form in use is a
 * question the learner's app and the teaching space answer from different
 * places, so it is passed in. Everything else is read off the card.
 */

import type { ExerciseSpec, Form, Lang } from "./types.ts";
import type { Placed } from "./dialogs.ts";
import { DIALOG_NEEDS, dialogNeedMet, isText, roleOf } from "./dialogs.ts";
import { saidAnswers } from "./answers.ts";
import { slotsOf } from "./variables.ts";
import { ownSlot } from "./verbs.ts";
import { peopleMayAsk } from "./people.ts";
import { asksWhoItIs, drillTable } from "./verb-drills.ts";
import { EX, TYPES, answerFields, derivedValue, exOf, needLabel, quizAttrOf, tablesOf } from "./languages.ts";
import { inExamplesRow } from "./examples.ts";
import { MIN_PAIR_MATES, MIN_PAIR_WORDS, PICK_OPTIONS } from "./chance.ts";

/*
 * What this unit has not got, of what an exercise asks for.
 *
 * Several needs are not fields on the card: "recs" asks whether it has a
 * recording of its own, the context ones ask about the phrases that show
 * it in use, and the dialog ones ask about the shape of the scene it is or
 * sits in.
 *
 * A list rather than a yes or no, because a screen that greys a button out
 * has to say what it is waiting for — a greyed-out button with no reason
 * is a puzzle, and the answer is always something small and fixable.
 */
export function unmetNeeds(
  unit: Form,
  spec: ExerciseSpec,
  scene: Placed | null,
  /** The phrases that show this unit in use. */
  contexts: { recs?: { id: string }[]; example?: number }[],
  /** What each of the unit's variables can be filled with, where it has any. */
  values: Record<string, unknown[]> = {},
  /**
   * How many other cards in this language of its own shape — numbers,
   * words, phrases or sentences — could stand beside it. The matching grid
   * asks, because its question is the company a word keeps: one card alone
   * has nothing to be told apart from. So does every question offering a
   * few answers to choose from, whose wrong answers are those cards.
   */
  mates = 0,
  /**
   * How many other cards in this language have a picture. Only the
   * exercise that offers four pictures to choose from asks: the three
   * wrong ones have to be somebody's.
   */
  pictured = 0,
  /**
   * How many other cards in this language could stand in a grid with a
   * recording of their own. Only the grid of recordings asks: every word
   * on its left is a play button, so its company has to be heard too.
   */
  heard = 0,
  /**
   * The same for a number's grids of recordings: how many other numbers
   * in this language have a recording and could stand beside it.
   */
  heardFigures = 0,
): string[] {
  const holes = slotsOf(unit);
  /* The verb's own place in a verb card's sentence is a hole no card
     fills: the card fills it out of its own table, from whatever fills the
     subject beside it. So it is not something to wait for, and asking
     `values` about it would grey out every sentence a verb was ever
     written into. Whether the table has the cell the sentence turns out to
     want is decided when the sentence is filled, one filler at a time, and
     is not a fact about the card that could be reported here.

     Only on the card's own sentence, though — see ownSlot. The same name
     written on a sentence card is an ordinary blank, and one that was
     silently never waited for would be a sentence asked with {{verb}}
     still showing. */
  const own = ownSlot(unit);
  const unfilled = holes.filter(
    (slot) => slot !== own && !((values && values[slot]) || []).length,
  );
  /*
   * Two things a variable takes away from a card, both of them reported
   * here so a greyed-out exercise says which.
   *
   * A hole with nothing to put in it is not a question: there is no
   * sentence to show and nothing to mark against. And a card whose words
   * change cannot be heard — the recording says one name, and the next
   * asking of it wants another — so every listening exercise is off the
   * table until somebody records each filling, which is not a thing this
   * app can hold. Every exercise that stands a card beside other cards —
   * the matching grid, and the two that offer four whole cards to choose
   * between — goes the same way and for a plainer reason: only the one
   * being asked is narrowed to a question, so a frame among them would
   * show the hole it left, and a filled sentence among three bare words is
   * the answer given away by its length. They are exactly the exercises
   * that ask for `mates`, which is what says a card needs company. Said
   * out loud rather than quietly dropped: a teacher who wrote a variable
   * into a card with four recordings on it should be told where they
   * went.
   *
   * Either of them is the whole answer and comes back alone: a card with a
   * hole nothing fills is not waiting for a recording as well, and saying
   * so would be two reasons where there is one thing to do.
   */
  if (unfilled.length) return [`fills:${unfilled.join(",")}`];
  /* A picture is of one thing, and a card whose words change with what
     fills it is several — so the picture exercises go the way the
     listening ones do. */
  if (holes.length && (spec.promptField === "audio" || spec.needs.includes("mates") || spec.needs.includes("images"))) return ["fixed"];
  return spec.needs.filter((f: string) => {
    if (f === "recs") return !(unit.recs || []).length;
    /* Company of its own shape — see answerShape — except where the wrong
       answers are made up rather than borrowed: a number system's own
       number is offered beside numbers worth confusing with it (47 beside
       74, 57, 46), which the app can always say, so it never waits for
       other cards. A grid is not one of those: every word in it is
       somebody's card, asked and marked. */
    if (f === "mates") return mates < MIN_PAIR_MATES && !(spec.picks && spec.picks !== "pair" && isFigureForm(unit));
    /* A picture of its own — an empty list is not one, which the generic
       rule below would take it for. */
    if (f === "images") return !(Array.isArray(unit.images) && unit.images.length);
    /* Three wrong pictures beside the right one: four tiles. */
    if (f === "pictured") return pictured < PICK_OPTIONS - 1;
    /* Two more recorded words beside it: the fewest a grid is dealt with. */
    if (f === "heard") return heard < MIN_PAIR_WORDS - 1;
    if (f === "heardFigures") return heardFigures < MIN_PAIR_WORDS - 1;
    if (f === "figure") return !isFigureForm(unit);
    if (f === "contexts") return !contexts.length;
    if (f === "examples") return !contexts.some((c) => typeof c.example === "number");
    if (f === "contextAudio") return !contexts.some((c) => (c.recs || []).length > 0);
    if (DIALOG_NEEDS.includes(f)) return !dialogNeedMet(f, scene, unit);
    /* A pronunciation question is about one accepted answer, so what it
       needs is an answer that has one — not merely a transliteration
       somewhere on the card. A form accepting two spellings with a
       transliteration for only the second can still be asked, about the
       second; one with a transliteration and no spelling beside it cannot
       be asked at all. */
    if (f === "lat") return !saidAnswers(unit, answerFields()).length;
    /* How it is said, written or heard: Read the forms checks a reading
       against the transliteration, the recording, or both (0.661). */
    if (f === "saidOrHeard") return !String(unit.lat || "").trim() && !(unit.recs || []).length;
    return !(unit as Record<string, unknown>)[f];
  });
}

/*
 * Which of the three things an exercise is asked of, for this unit: a
 * scene, a line in one, or a word.
 *
 * The exercise's own answer, except for the questions about one sentence:
 * a conversation is asked those as a whole, a sentence at a time in turn,
 * and a text asks them of each sentence in its own right, so that every
 * sentence keeps its own progress. See `bySentence`.
 */
export function dialogRoleOf(spec: ExerciseSpec, unit: Form, scene: Placed | null): "card" | "line" | "word" {
  const role = spec.dialog || "word";
  if (role === "card" && spec.bySentence && isText(scene ? scene.card : unit)) return "line";
  return role;
}

/* Whether this unit can be asked this exercise at all: nothing missing,
   the right shape of card, and a language that drills it. */
export function canAsk(
  on: {
    unit: Form;
    scene: Placed | null;
    contexts: { recs?: { id: string }[]; example?: number }[];
    values?: Record<string, unknown[]>;
    mates?: number;
    pictured?: number;
    heard?: number;
    heardFigures?: number;
  },
  type: string,
  lang: Lang,
): boolean {
  const spec = EX[type];
  if (!spec || spec.retired) return false;
  if (dialogRoleOf(spec, on.unit, on.scene) !== roleOf(on.unit, on.scene)) return false;
  if (!drilledBy(spec, lang, on.unit)) return false;
  if (askedInstead(spec, on.unit)) return false;
  if (on.unit.countedAt && !COUNTED_FACE_TYPES.includes(type)) return false;
  if (inExamples(on.unit, lang) && !EXAMPLE_TYPES.includes(type)) return false;
  return unmetNeeds(on.unit, spec, on.scene, on.contexts, on.values || {}, on.mates || 0, on.pictured || 0, on.heard || 0, on.heardFigures || 0).length === 0;
}

/*
 * What a form only ever met in a verb's examples is asked: what an example
 * means, then the form picked out of its gap, then written there — and
 * heard there, where somebody recorded one. Never anything about the form
 * on its own, which says nothing anybody could be asked for. See
 * VerbExample.
 */
export const EXAMPLE_TYPES = ["ex2en", "ctx2pick", "ctx2ar", "rec2ctx"];

/* Whether a unit is a cell of a row its language practises in examples. */
const inExamples = (unit: Form, lang: Lang): boolean =>
  Object.values(tablesOf(lang)).some((spec) => inExamplesRow(spec, unit));

/*
 * What a face of a number that counts things is asked: the phrase read
 * for what it means, and written from its meaning. It is asked as a
 * number with a noun beside it, drawn when it is dealt (see faceAsk in
 * src/numbers/generate.ts), so nothing that plays a recording, spells it
 * out or sets it among other cards fits: the phrase is new each time and
 * nobody recorded or transliterated it whole. The same keys the face
 * climbed when it was asked bare, so its progress is where it was.
 */
export const COUNTED_FACE_TYPES = ["ar2en", "en2ar", "own2ar"];

/* Whether another exercise asks this one's question of this unit — see
   `unless`. Not a thing the card is missing, so never offered as one. */
function askedInstead(spec: ExerciseSpec, unit: Form): boolean {
  return (spec.unless || []).some((f) => !!(unit as Record<string, unknown>)[f]);
}

/* The two reasons a language rather than a card refuses an exercise. */
function drilledBy(spec: ExerciseSpec, lang: Lang, unit?: Form): boolean {
  /* A verb practice is a language's to offer, on a cell of its verb table:
     never on a word, and never in a language whose table names none. What
     the rest of the tense has to hold is the trainer's to say — see
     drillFits — since it is a fact about the card and not the form. */
  if (spec.verbDrill) {
    if (!verbTableOffers(lang, spec)) return false;
    if (unit && !drillTable(lang, unit)) return false;
  }
  /* A word is asked inside a phrase where the phrase's card says it teaches
     the word, which is said on an advanced card: a language with basic cards
     only has nowhere to say it (0.937). */
  if (lang.basicOnly && spec.needs.some((n) => n === "contexts" || n === "contextAudio")) return false;
  const attr = quizAttrOf(lang);
  /* Only where the language has named something to listen for — and, when
     a particular card is in hand, where its spelling actually yields it. */
  if (spec.quizAttr && !(attr && (!unit || derivedValue(attr, unit.ar)))) return false;
  /* And not where going to and from the second writing would mean asking
     for the word that is already on screen. */
  if (lang.translitDrilled === false && (spec.needs.includes("lat") || spec.needs.includes("saidOrHeard"))) return false;
  return true;
}

/* Whether any table of the language names this practice. */
function verbTableOffers(lang: Lang, spec: ExerciseSpec): boolean {
  const type = Object.keys(EX).find((t) => EX[t] === spec) || "";
  return Object.values(tablesOf(lang)).some((t) => !!t && (t.practices || []).includes(type));
}

export interface Offer {
  type: string;
  /** The exercise's name, in this language's words. */
  label: string;
  /** Which form or line it would be asked of. */
  unit: Form;
  subId: string | null;
  /** Whether it can be asked today. */
  ready: boolean;
  /** What it is waiting for, where it cannot. */
  missing: string[];
}

/* What a number system's cards and skills carry and no card a teacher
   writes ever does. */
const MADE_NOT_WRITTEN = ["numeral", "figure", "digit", "rangeNumbers", "rangeCounted", "rangeTime", "rangeFigures"];

/* Whether a unit carries one of them. All but one are fields on the form;
   `figure` is read off it. */
const carriesMade = (unit: Form, need: string): boolean =>
  need === "figure" ? isFigureForm(unit) : !!(unit as Record<string, unknown>)[need];

/**
 * A word of a number system that is one number, so has figures to be
 * paired with: the card for *forty* ("40"), and not the one for *hundred*
 * or *and*. Only the system's own cards, which are what say their number
 * in figures where a card a teacher writes says it in English; and not
 * the ten figures themselves, which have no word to be heard.
 */
export function isFigureForm(unit: Form): boolean {
  if (!unit || !unit.ar || !String(unit.id || "").startsWith("sys:")) return false;
  return /^\d{1,3}(,\d{3})*$|^\d+$/.test(String(unit.en || "").trim());
}

/* What a scene has to have that a text never does. */
const NEVER_OF_TEXT = ["line", "reply", "choices", "order", "part"];

/*
 * The list, in the order the exercise table is written in — which runs
 * from recognition to production, so reading it top to bottom is reading
 * what the card can do in the order a learner would meet it.
 */
export function offersFor({
  units,
  lang,
  card = null,
  contextsFor = () => [],
  valuesFor = () => ({}),
  matesFor = () => 0,
  picturedFor = () => 0,
  heardFor = () => 0,
  heardFiguresFor = () => 0,
}: {
  units: { unit: Form; isSub: boolean; scene?: Placed | null }[];
  lang: Lang;
  /** The card the units are of: whether it is a pronoun, for "Who is it?" heard. */
  card?: unknown;
  contextsFor?: (unit: Form) => { recs?: { id: string }[]; example?: number }[];
  /** What each of a unit's variables can be filled with. */
  valuesFor?: (unit: Form) => Record<string, unknown[]>;
  /** How many other cards could stand beside it in the matching grid. */
  matesFor?: (unit: Form) => number;
  /** How many other cards have a picture to stand beside its own. */
  picturedFor?: (unit: Form) => number;
  /** How many other cards with a recording could stand in a grid with it. */
  heardFor?: (unit: Form) => number;
  /** And how many other recorded numbers, for a number's grids of recordings. */
  heardFiguresFor?: (unit: Form) => number;
}): Offer[] {
  const known = units.map((u) => ({
    unit: u.unit,
    isSub: u.isSub,
    scene: u.scene || null,
    contexts: contextsFor(u.unit) || [],
    values: valuesFor(u.unit) || {},
    mates: matesFor(u.unit) || 0,
    pictured: picturedFor(u.unit) || 0,
    heard: heardFor(u.unit) || 0,
    heardFigures: heardFiguresFor(u.unit) || 0,
  }));

  const offers: Offer[] = [];
  for (const type of TYPES) {
    const spec = EX[type];
    const fits = known.filter((u) => roleOf(u.unit, u.scene) === dialogRoleOf(spec, u.unit, u.scene));
    if (!fits.length) continue;
    /* A text is asked as a whole and nothing else, whatever it holds — so
       the questions it never asks are not offered as waiting for something
       it could add. See dialogNeedMet. */
    if (fits.some((u) => isText(u.scene ? u.scene.card : u.unit)) && spec.needs.some((n) => NEVER_OF_TEXT.includes(n))) {
      continue;
    }
    if (!drilledBy(spec, lang)) continue;
    /* A verb practice is about a tense, so a card with no cell of a verb
       table is not waiting for one: it is another kind of card. */
    if (spec.verbDrill && !fits.some((u) => drillTable(lang, u.unit))) continue;
    /* And "Who is it?" heard is a pronoun's alone (0.853): any other card
       is not waiting for anything. */
    if (spec.pronoun && !asksWhoItIs(card, lang)) continue;
    /* And "Who says what?" a pair of people's alone, which is asked little
       else (0.925): see people.ts. */
    if (!peopleMayAsk(card as Record<string, unknown> | null, type)) continue;
    /* And a question about a verb's example is asked only of a form in a
       row practised in examples, or one that has an example — the other
       tenses' are optional (0.872) — so a card with none is not
       waiting for one either. Listed on every card, it asked a Vietnamese
       teacher for "an example on the verb card", which no Vietnamese verb
       has anywhere to write. */
    if (spec.needs.includes("examples") && !fits.some((u) => inExamples(u.unit, lang) || u.contexts.some((c) => typeof c.example === "number"))) continue;
    if (fits.every((u) => askedInstead(spec, u.unit))) continue;
    /* And the questions only a number system's own cards can carry: what
       they need is made by the app, so a card without it is not waiting for
       anything a teacher could add. */
    if (spec.needs.some((n) => MADE_NOT_WRITTEN.includes(n) && !fits.some((u) => carriesMade(u.unit, n)))) {
      continue;
    }

    /* The unit that can actually be asked, where there is one — a scene
       with three lines is ready for a reply as soon as any one line is —
       and otherwise the first of them, which is what the missing fields
       are then reported against. */
    const ready = fits.find((u) => canAsk(u, type, lang));
    const on = ready || fits[0];
    offers.push({
      type,
      label: (exOf(type, lang) || { label: type }).label,
      unit: on.unit,
      subId: on.isSub ? on.unit.id : null,
      ready: !!ready,
      /* Said in the card's own language, so "the script" is the name this
         language gives its script. */
      missing: ready
        ? []
        : unmetNeeds(on.unit, spec, on.scene, on.contexts, on.values, on.mates, on.pictured, on.heard, on.heardFigures).map((f) =>
            needLabel(f, lang)
          ),
    });
  }
  return offers;
}
