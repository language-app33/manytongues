/*
 * A slot in a card, and the cards that fill it.
 *
 * A phrase is worth more when the learner cannot answer it by shape. "My
 * name is Raphael" learnt as one lump is a sentence somebody can say once;
 * the same frame met as Raphael, then Victor, then Sarah is a sentence they
 * can say about anyone, which is the thing actually being taught. So a card
 * may leave a hole in itself:
 *
 *     ar:  اسمي {{name}}
 *     en:  My name is {{name}}
 *     lat: ismi {{name}}
 *
 * and a separate card — Raphael, in all three of those fields — says it
 * fills `name`. The question fills the hole before anybody reads the card,
 * and fills it with a different value next time round.
 *
 * Three rules hold the idea together, and each of them is a function here
 * rather than a habit:
 *
 *   * the same slots in every field that has text. A frame whose English
 *     has a hole and whose script has not is a question that asks for a
 *     name and marks an answer that never contained one.
 *   * one value per slot per question, in every field at once. The prompt,
 *     the marking and the answer screen have to be looking at the same
 *     Raphael.
 *   * rotated, not drawn. `turn` is a count of how often the exercise has
 *     been asked, so the same count is the same question — a re-render
 *     cannot swap the name under somebody mid-answer, and a card with three
 *     names is met as all three before it is met as any of them twice.
 *
 * A module of its own, with one import, for the reason scheduler.ts and
 * answers.ts are: it decides what a card says, so it is somewhere a test
 * can reach and somewhere nothing can reach back into.
 */
import { ALT_SEP, GENERAL, SHOWN_SEP, isGeneral, splitAlternatives } from "./answers.ts";
import { formsOf, leadOf } from "./cards.ts";
import { mixed, spansThrough } from "./numbers/spans.ts";
import { grouped } from "./numbers/range.ts";
import { isPeopleCard, isPeopleSlot, peopleSlotLabel, peopleSlotsOf } from "./people.ts";
import type { Speaker } from "./people.ts";

/*
 * What a slot looks like: {{name}}, and nothing cleverer.
 *
 * Letters, digits, dash and underscore, folded to lower case so {{Name}}
 * and {{name}} are the same hole — a teacher typing the second one on a
 * phone keyboard that capitalises the first letter of a line should not get
 * a silently different variable. Spaces inside the braces are allowed and
 * trimmed, because they will happen.
 *
 * Deliberately not a general template language. There are no filters, no
 * defaults, no nesting: everything beyond a name is a thing to learn before
 * a card can be written, and the point of the feature is a teacher writing
 * one in ten seconds.
 */
const SLOT = /\{\{\s*([A-Za-z0-9_-]+)\s*\}\}/g;

/** The fields a slot may stand in. The three a form is written in. */
export const FILLED_FIELDS = ["ar", "en", "lat"];

/**
 * The one slot nobody has to say they fill.
 *
 * Every other variable is a name a teacher invents and then writes on the
 * cards that stand in it: `name` on Raphael, on Victor, on Sarah. That is
 * right for a hole with a particular sort of thing in it, and wrong for
 * the commonest frame of all — "I like ____", "where is the ____" — where
 * what goes in the hole is simply a word the learner knows. Naming every
 * word in the deck one at a time to say so is filing, not teaching.
 *
 * So `{{word}}` is filled by any word card in the same language, with
 * nothing written on it. A teacher writes one frame and it is met with the
 * whole vocabulary, and every word added afterwards joins in without the
 * frame being touched.
 *
 * Reserved, therefore: a card saying it fills `word` adds nothing, and a
 * teacher wanting a narrower hole picks another name.
 */
export const WORD_SLOT = "word";

/*
 * A pronoun, read three ways in English.
 *
 * Palestinian Arabic says *I am tired* as أنا تعبان — *I*, then *tired*,
 * with the *am* understood — and Hebrew and Vietnamese drop it in the same
 * places. So one pronoun card answers to three English phrasings: *I* in
 * "I like coffee", *I am* in "I am tired", and *am I* in "am I tired?",
 * where English turns the pair round and the language does not. A frame
 * could ask for only the first, and came out as "I tired" — or, with the
 * *am* written into the frame, as "he am tired" seven times in eight.
 *
 * So there are three blanks over the same pronoun cards, and they differ
 * in the English alone: the script and the transliteration are the same
 * word whichever is used, which is exactly the difference being taught.
 *
 *     {{pronoun}}      I      · he     · they
 *     {{pronoun-is}}   I am   · he is  · they are
 *     {{is-pronoun}}   am I   · is he  · are they
 *
 * Filled by every card that says it is a pronoun, as `{{pronoun}}` is —
 * see fillsOf — and reserved like `{{word}}`: nothing else may be called
 * either name. A verb beside the pronoun agrees with it whichever blank it
 * came through, because the value carries its person the same way.
 */
export const PRONOUN_SLOT = "pronoun";
export const PRONOUN_IS_SLOT = "pronoun-is";
export const IS_PRONOUN_SLOT = "is-pronoun";
export const READING_SLOTS = [PRONOUN_IS_SLOT, IS_PRONOUN_SLOT];

/**
 * Whether a card has a pronoun blank in it, any of the three: how the
 * pronouns are met in a sentence. Read by the module's warning (0.855,
 * the owner's 5a).
 */
export const hasPronounBlank = (card: unknown): boolean =>
  slotsOf(card as WithSlots).some((n) => n === PRONOUN_SLOT || READING_SLOTS.includes(n) || isPeopleSlot(n));

/*
 * And *this* and *these*, read the same three ways.
 *
 * شو هاد؟ is *what is this?* and شو هدول؟ *what are these?* — the *is*
 * and the *are* follow the demonstrative exactly as they follow a
 * pronoun, and Arabic says neither. So a demonstrative fills the same
 * pair of readings, under its own kind and under every tag or ID that
 * reaches it:
 *
 *     {{demonstrative}}      this     · these
 *     {{demonstrative-is}}   this is  · these are
 *     {{is-demonstrative}}   is this  · are these
 *
 * Read off each form's own English by beReadings, since the plural is a
 * form of the same card. Added in 0.367.
 */
export const DEMONSTRATIVE_SLOT = "demonstrative";
export const DEMONSTRATIVE_IS_SLOT = "demonstrative-is";
export const IS_DEMONSTRATIVE_SLOT = "is-demonstrative";
export const DEMONSTRATIVE_READING_SLOTS = [DEMONSTRATIVE_IS_SLOT, IS_DEMONSTRATIVE_SLOT];

/*
 * And a noun, read the same three ways, for its plural.
 *
 * بيتي كبير is *my house is big* and بيوتي كبار *my houses are big*. A
 * teacher can write the *is* into the English for a singular, since it
 * never changes after one; what they cannot write is a word that is *is*
 * beside بيتي and *are* beside بيوتي in the same blank. So a noun fills a
 * reading of every name that reaches it, and the verb follows the form:
 *
 *     {{noun}}      my house     · my houses
 *     {{noun-is}}   my house is  · my houses are
 *     {{is-noun}}   is my house  · are my houses
 *
 * Read off the form's number — see nounReadings — rather than its English,
 * which for a noun says nothing about it. Whether a pronoun is on the end
 * of the noun is the blank's other question, asked the same as before.
 * Added in 0.387.
 */
export const NOUN_SLOT = "noun";
export const NOUN_IS_SLOT = "noun-is";
export const IS_NOUN_SLOT = "is-noun";
export const NOUN_READING_SLOTS = [NOUN_IS_SLOT, IS_NOUN_SLOT];

/** Whether a kind of word reads with *to be* — a pronoun, a demonstrative
    or a noun. */
export const readsWithBe = (kind: string): boolean =>
  kind === PRONOUN_SLOT || kind === DEMONSTRATIVE_SLOT || kind === NOUN_SLOT;

/*
 * An adjective, said about somebody with the pronoun left out.
 *
 * Palestinian Arabic answers "how are you?" with تعبان — *I am tired* —
 * and says تعبانة اليوم for *I am tired today* without any word for *I*.
 * `{{pronoun-is}} {{adjective}}` already makes أنا تعبان; what it cannot
 * make is the sentence with no pronoun in it, because then nothing in the
 * sentence says who is tired.
 *
 * So `{{adjective-is}}` takes the person from the adjective itself: every
 * adjective fills it once for each form it takes about a person — تعبان,
 * تعبانة, تعبانين — and the English is every person that form can be
 * about, as alternatives: *I am (m) tired / you are (m) tired / he is
 * tired*. A learner turning تعبان اليوم into English is right with any of
 * them, and one asked to write it is shown one at a time. Which forms and
 * which persons are the language's answer — see aboutPersons in
 * languages.ts — and this module only knows the name.
 *
 * Filled by every adjective, as `{{adjective}}` is, and reserved the way
 * the pronoun's readings are.
 */
export const ADJECTIVE_SLOT = "adjective";
export const ADJECTIVE_IS_SLOT = "adjective-is";
/*
 * And a noun with its classifier (0.964), where the language has them:
 * *con mèo* in "2 con mèo" and "con mèo này", *mèo* in "tôi thích mèo".
 * An affix on any name a noun answers to, as the readings above are, and
 * it changes the script rather than the English. Filled only by nouns
 * whose card says the classifier.
 */
export const CLASSIFIER_READING = "-classifier";
export const NOUN_CLASSIFIER_SLOT = `${NOUN_SLOT}${CLASSIFIER_READING}`;
/** The name such a blank is a reading of: "noun" for `noun-classifier`. */
export const classifierBase = (slot: string): string =>
  slot.length > CLASSIFIER_READING.length && slot.endsWith(CLASSIFIER_READING) ? slot.slice(0, -CLASSIFIER_READING.length) : "";

/** What a blank is called where somebody reads it: "I", "noun + classifier". */
export const blankName = (slot: string): string =>
  peopleSlotLabel(slot) || (classifierBase(slot) ? `${classifierBase(slot)} + classifier` : slot);

/** Whether this noun stands in this blank with its classifier. */
export const asksClassifier = (card: WithSlots | null | undefined, slot: string): boolean => {
  const base = classifierBase(slot);
  return !!base && !fillNames(card).includes(slot) && cardRef(card) !== slot && fillsOf(card).includes(base);
};

/** Every blank name that reads a kind of word some other way. */
export const RESERVED_READINGS = [NOUN_CLASSIFIER_SLOT, ...READING_SLOTS, ...DEMONSTRATIVE_READING_SLOTS, ...NOUN_READING_SLOTS, ADJECTIVE_IS_SLOT];

/**
 * The two readings of a pronoun's English, worked out from the English.
 *
 * About English and nothing else — which verb *to be* takes after I, he
 * or you is a fact of the language every card is explained in, not of the
 * one being learnt, so it can live here. *I* takes *am*; *he*, *she*,
 * *it*, *this* and *that* take *is*; everything else — *these*, *those*,
 * *you*, *they* — takes *are*. A note in brackets — "you
 * (m)" — stays on the end, where it still reads as a note: *you are (m)*,
 * *are you (m)*.
 *
 * A default, not a rule: the Pronouns screen shows it filled in and a
 * teacher who prefers *I'm* writes that instead. Empty for empty English.
 */
export function beReadings(en: string | null | undefined): { is: string; ask: string } {
  return withBe(en, (first) => (first === "i" ? "am" : ["he", "she", "it", "this", "that"].includes(first) ? "is" : "are"));
}

/* Some English with *to be* after it and before it, the verb chosen from
   its first word; a note in brackets stays on the end. */
function withBe(en: string | null | undefined, beOf: (first: string) => string): { is: string; ask: string } {
  const whole = String(en || "").trim();
  if (!whole) return { is: "", ask: "" };
  const m = whole.match(/^(.*?)\s*(\([^)]*\))?$/);
  const base = ((m && m[1]) || whole).trim() || whole;
  const note = m && m[2] && base !== whole ? ` ${m[2]}` : "";
  const be = beOf(base.split(/\s+/)[0].toLowerCase());
  return { is: `${base} ${be}${note}`, ask: `${be} ${base}${note}` };
}

/*
 * A verb's subjunctive, as English says it.
 *
 * English has none. بدها تاكل is *she wants her to eat* — or *she wants
 * to eat*, if she is the one eating — and لازم تاكل is *she must eat*:
 * the English a form reads as depends on the word in front of the gap,
 * which only the sentence knows, and on whose wish it is. So the form is
 * not given an English of its own. The sentence's English says how to
 * read it, with one of three words beside the verb blank's own name:
 *
 *     {{verb-who}}     I · you (f) · she            who does it
 *     {{verb-plain}}   eat                           the verb, bare
 *     {{verb-to}}      to eat · her to eat          after want, let, ask
 *
 * *{{verb-who}} must {{verb-plain}}* is *I must eat*, *she must eat*;
 * *I want {{verb-to}}* is *I want to eat* beside آكل and *I want her to
 * eat* beside تاكل. Which person wants is the sentence's to say — see
 * CardForm.wish — and where it says nothing, the verb's own person does:
 * a verb following a subject blank is in that subject's person.
 *
 * The persons are the app's own columns, read by id the way
 * SPEAKER_COLUMNS reads them, because this is about English and nothing
 * else: who and whom for each. A test holds the ids to the packs.
 */
export const VERB_READINGS = ["who", "plain", "to"];

const PERSON_ENGLISH: Record<string, { who: string; whom: string }> = {
  "i": { who: "I", whom: "me" },
  "i-f": { who: "I", whom: "me" },
  "you-m": { who: "you (m)", whom: "you (m)" },
  "you-f": { who: "you (f)", whom: "you (f)" },
  "he": { who: "he", whom: "him" },
  "she": { who: "she", whom: "her" },
  "we": { who: "we", whom: "us" },
  "we-f": { who: "we", whom: "us" },
  "you-pl": { who: "you (pl)", whom: "you (pl)" },
  "you-pl-f": { who: "you (f pl)", whom: "you (f pl)" },
  "they": { who: "they", whom: "them" },
  "they-f": { who: "they", whom: "them" },
};

/** Who does it and who it is done to, in English, for one column — or
    null for a column English has no pronoun for here. */
export const personEnglish = (col: string | null | undefined): { who: string; whom: string } | null =>
  PERSON_ENGLISH[String(col || "").trim()] || null;

/** A verb's name as English says it bare: "to eat" is *eat*. */
export const verbPlain = (name: string | null | undefined): string =>
  String(name || "").trim().replace(/^to\s+/i, "").trim();

/**
 * The blank a reading belongs to, where `name` is one: "verb-to" is a
 * reading of "verb" — but only where "verb" is a blank of the same card,
 * so a blank somebody named "x-to" on its own is still a blank of its own.
 */
export function verbBlankOf(name: string, slots: string[]): string {
  const m = String(name || "").toLowerCase().match(/^(.+)-(who|plain|to)$/);
  return m && (slots || []).includes(m[1]) ? m[1] : "";
}

/** A list of blank names with the readings of the others taken out. */
export const foldReadings = (names: string[]): string[] =>
  (names || []).filter((n) => !verbBlankOf(n, names));

/**
 * What one value reads as in one of the three words. `wish` is the column
 * of whoever wants, for `to`; nothing is the value's own person. A value
 * the words cannot be made for — no column English names, or no name on
 * its verb — reads as its own English, which is what it always did.
 */
export function verbReading(value: Value, kind: string, wish = ""): string {
  const person = personEnglish(value.col);
  const plain = String(value.plain || "").trim();
  if (!person || !plain) return value.en;
  if (kind === "who") return person.who;
  if (kind === "plain") return plain;
  const col = String(value.col || "");
  const same = !wish || wish === col || (SPEAKER_COLUMNS.has(wish) && SPEAKER_COLUMNS.has(col));
  return same ? `to ${plain}` : `${person.whom} to ${plain}`;
}

/* The numbers a noun takes *are* in: more than one, however many. */
const MANY = ["plural", "dual", "counted"];

/**
 * Which number one form of a noun is, as English counts: "plural" for a
 * plural, a dual or the plural after three to ten, and "" for anything
 * else — the singular, and a word whose number does not apply, which is
 * *water is* as much as *house is*.
 *
 * Read off the form, or off its first answer where the form says none.
 * A pronoun on the end is a cell of the form it is on the end of, and
 * that form's number is its own: بيوتي is *my houses*.
 */
export function nounNumberOf(card: WithSlots | null | undefined, form: WithSlots | null | undefined): "plural" | "" {
  const forms = formsOf(card) as WithSlots[];
  let at = form || forms[0];
  if (at && text(at, "row") && text(at, "col")) {
    const of = text(at, "of").trim();
    at = (of && forms.find((f) => text(f, "id") === of)) || forms[0] || at;
  }
  const answers = at && Array.isArray(at.answers) ? (at.answers as WithSlots[]) : [];
  const said = text(at, "number").trim() || text(answers[0], "number").trim();
  if (said === GENERAL) return generalReadsMany(forms, at) ? "plural" : "";
  return MANY.includes(said) ? "plural" : "";
}

/*
 * Whether English takes the word for a kind as many: *grapes are*, but
 * *fish is*. Read off the English on the card, which is all there is to go
 * on: the same words as its plural, or an ending in -s.
 */
function generalReadsMany(forms: WithSlots[], form: WithSlots): boolean {
  const said = (f: WithSlots) => (splitAlternatives(text(f, "en"))[0] || "").trim().toLowerCase();
  const en = said(form);
  if (!en) return false;
  return /[^s]s$/.test(en) || forms.some((f) => f !== form && text(f, "number").trim() === "plural" && said(f) === en);
}

/** A noun form's two readings: *my house is*, *are my houses*. */
export const nounReadings = (en: string | null | undefined, plural: boolean): { is: string; ask: string } =>
  withBe(en, () => (plural ? "are" : "is"));

/**
 * The English a pronoun lends each of the two reading blanks: what the
 * teacher wrote on the Pronouns screen, or what beReadings makes of its
 * English where they wrote nothing. A demonstrative the same, under its
 * own kind's names — see DEMONSTRATIVE_SLOT — and a noun, whose verb
 * follows its number — see NOUN_SLOT.
 *
 * Empty for a card that is neither, which lends its plain English
 * everywhere. `form` is the form being lent — the card's own word, almost
 * always — and the teacher's readings belong to that word alone: another
 * form of a pronoun is read off its own English.
 */
export function readingsOf(
  card: WithSlots | null | undefined,
  form: WithSlots | null | undefined,
  lead = true,
): Record<string, string> {
  const kind = String((card && card.category) || "").toLowerCase();
  if (!card || !readsWithBe(kind)) return {};
  const [isSlot, askSlot] = readingNames(kind, kind);
  const en = (splitAlternatives(text(form, "en"))[0] || "").trim();
  /* A noun's verb follows its number, and nobody writes its readings by
     hand: there is nowhere to. */
  const noun = kind === NOUN_SLOT;
  const made = noun ? nounReadings(en, !!nounNumberOf(card, form)) : beReadings(en);
  const said = (field: string) => (lead && !noun ? text(card, field).trim() : "");
  const out: Record<string, string> = {};
  const is = said("enIs") || made.is;
  const ask = said("enAsk") || made.ask;
  if (is) out[isSlot] = is;
  if (ask) out[askSlot] = ask;
  return out;
}

/**
 * Which slots a card can stand in: the one it names, the kind of word it
 * is, and the built-in.
 *
 * The kind is passed in rather than worked out here, for the reason
 * answers.ts is handed the fields it may narrow against: what counts as a
 * word is the language's business — a script written without spaces
 * between words does not divide them the way Arabic does — and this module
 * knows no language. A caller with no opinion passes nothing and gets the
 * named slot alone, which is what every card did before this existed.
 *
 * **What the card says it is fills a hole of that name.** A teacher writing
 * "{{noun}} {{adjective}}" has said everything they need to say, and every
 * noun in the language joins in without being told. That is the same
 * bargain `{{word}}` makes, narrowed: naming each filler one at a time is
 * filing rather than teaching, and the card already answered the question
 * when it said what kind of word it was.
 *
 * Which names those are is *not* known here, and deliberately: the
 * category is a string on the card, the same shape as `fills`, and which
 * strings a language declares is the language pack's business. So a hole
 * is filled by a card whose own answer matches its name, and a pack that
 * declares no categories fills none of them. A teacher whose language has
 * no `noun` may still name a blank `noun` and write the cards that fill it,
 * exactly as before.
 *
 * **A sentence is not a filler**, whatever kind it reads as and whatever it
 * says it fills. A card with a hole in it dropped into somebody else's
 * hole is a sentence with a gap where the point was, and if the frame is
 * the one being filled it is a sentence inside itself. That was the stated
 * rule from the start and the code kept an exception to it: a frame that
 * named a slot by hand went on standing in other cards' holes. The
 * exception is gone as of 0.139, which is the release that made a card of
 * blanks a thing a teacher sets out to write.
 *
 * Asked of the card and not of its braces, since 0.176: a sentence written
 * before its first blank is still a sentence, and lending it out would be
 * the one thing this rule exists to stop. See isSentence.
 */
export function fillsOf(card: WithSlots | null | undefined, kind = ""): string[] {
  if (isSentence(card)) return [];
  /* A row of the People screen fills the blanks for its people and no
     other: "em · anh" is two words, and neither is a pronoun to drop into
     `{{pronoun}}`. See people.ts. */
  if (isPeopleCard(card)) return peopleSlotsOf(card);
  const out = fillNames(card);
  /* And the card's own ID, which is the one name that reaches this card
     and no other: `{{colour-red}}` is a sentence asking for that word
     rather than for any word of a kind. See cardRef — the ID is the
     teacher's, and the same shape as everything else that goes in braces,
     which is what lets it be written into one. */
  const own = cardRef(card);
  if (own && !out.includes(own)) out.push(own);
  if (kind === WORD_SLOT && !out.includes(WORD_SLOT)) out.push(WORD_SLOT);
  const said = String((card && card.category) || "").toLowerCase();
  if (said && !out.includes(said)) out.push(said);
  /* And a number filler the runs of stretches its own is inside: a filler
     from 10 to 19 stands in `{{0-99}}` and `{{10-999}}`. See spans.ts. */
  for (const name of [...out]) {
    for (const span of spansThrough(name)) if (!out.includes(span)) out.push(span);
  }
  /* And a pronoun fills the blanks that read it with *to be*, and an
     adjective the one that says it about a person — the same cards, with
     a different English — under every name that reaches it: its kind,
     its group tags and its own ID. See readingNames. */
  for (const name of [...out]) {
    for (const slot of readingNames(said, name)) if (!out.includes(slot)) out.push(slot);
  }
  /* And a noun whose classifier is written, the blanks that ask for it
     with one — under every name of its own, and never under `{{word}}`. */
  if (said === NOUN_SLOT && (formsOf(card) as WithSlots[]).some((f) => text(f, "classifier").trim())) {
    for (const name of [said, own, ...fillNames(card)]) {
      const slot = name ? `${name}${CLASSIFIER_READING}` : "";
      if (slot && !out.includes(slot)) out.push(slot);
    }
  }
  return out;
}

/*
 * The other ways a name can be read, for a card of one kind.
 *
 * `{{pronoun-is}}`, `{{is-pronoun}}` and `{{adjective-is}}` were three
 * names of their own, reached only through the kind of word. A teacher who
 * gathers their adjectives of feeling under a tag, or wants one adjective
 * by its ID, wants the same choice — *tired* or *I am tired* — and the
 * blank's name is the only place it can be written. So the reading is an
 * affix on any name: `{{feelings-is}}`, `{{tired-is}}`, `{{is-ana}}`. The
 * three built-in names are this rule applied to the kind, and read exactly
 * as before.
 *
 * A pronoun reads `-is` as *I am* and `is-` as *am I*, a
 * demonstrative as *this is* and *is this*, and a noun as *my house is*
 * and *is my house*; an adjective reads `-is` about each person in turn;
 * nothing else reads either. `{{word}}` has no readings: every word fills it, and
 * a reading of it would be a kind of word under another name.
 */
export function readingNames(kind: string, name: string): string[] {
  if (!name || name === WORD_SLOT) return [];
  if (readsWithBe(kind)) return [`${name}-is`, `is-${name}`];
  if (kind === ADJECTIVE_SLOT) return [`${name}-is`];
  return [];
}

/**
 * The name a reading is a reading of, and which: `feelings-is` is the
 * `is` of `feelings`, `is-ana` the `ask` of `ana`. Null for a name with
 * neither affix. Says nothing about whether anything answers to it —
 * see readingOf, which asks a card.
 */
export function readingBase(slot: string): { base: string; reads: "is" | "ask" } | null {
  if (slot.length > 3 && slot.endsWith("-is")) return { base: slot.slice(0, -3), reads: "is" };
  if (slot.length > 3 && slot.startsWith("is-")) return { base: slot.slice(3), reads: "ask" };
  return null;
}

/**
 * How one card stands in one blank: as itself (""), or read with *to be*
 * ("is", "ask") because the blank is a reading of a name that reaches it.
 * A name the card answers to as it is wins over a reading of a shorter
 * one, so a tag that happens to end in `-is` is still that tag.
 */
export function readingOf(card: WithSlots | null | undefined, slot: string): "" | "is" | "ask" {
  const kind = String((card && card.category) || "").toLowerCase();
  if (!readsWithBe(kind) && kind !== ADJECTIVE_SLOT) return "";
  const read = readingBase(slot);
  if (!read) return "";
  if (fillNames(card).includes(slot) || cardRef(card) === slot) return "";
  return readingNames(kind, read.base).includes(slot) && fillsOf(card).includes(read.base) ? read.reads : "";
}

/** Whether one card stands in one blank as an adjective said about a
    person — see aboutPersons in languages.ts. */
export const aboutPerson = (card: WithSlots | null | undefined, slot: string): boolean =>
  String((card && card.category) || "").toLowerCase() === ADJECTIVE_SLOT && readingOf(card, slot) === "is";

/*
 * One value as it stands in one blank: a pronoun or a demonstrative in a
 * reading of any name carries the English of that reading under the
 * blank's own name, which is the key fillText reads. Its readings are
 * worked out under its kind's built-in names — see readingsOf — and
 * copied across here.
 */
export function readAs(card: WithSlots | null | undefined, value: Value, slot: string): Value {
  const reads = readingOf(card, slot);
  const kind = String((card && card.category) || "").toLowerCase();
  if (!reads || !readsWithBe(kind)) return value;
  const [isSlot, askSlot] = readingNames(kind, kind);
  const key = reads === "is" ? isSlot : askSlot;
  const said = value.readings && value.readings[key];
  if (!said || key === slot) return value;
  return { ...value, readings: { ...value.readings, [slot]: said } };
}

/*
 * A name that can go between braces, narrowed to what a slot may be.
 *
 * One rule, in one place: the blanks a card fills, the ID it answers to
 * and the name a teacher is typing are all the same kind of string, and
 * they are all matched against the braces in somebody else's card. Lower
 * case, letters, digits, dash and underscore, and short enough to read on
 * a phone. Written before it is stored and again on the way in, so what
 * the editor shows and what the server keeps cannot come apart.
 */
export const slotName = (raw: unknown): string => {
  const name = String(raw == null ? "" : raw)
    .toLowerCase()
    .replace(/[^a-z0-9_-]/g, "");
  /* A reading of a name may run past the limit by its affix: an ID of the
     full length, read as `{{…-is}}`, is still that ID. See readingNames. */
  const base = (readingBase(name) || { base: classifierBase(name) }).base;
  return base && base.length <= 24 ? name : name.slice(0, 24);
};

/**
 * The ID a teacher gave this card, as anything asking for it by name
 * reads it.
 *
 * A card has always had an id the app minted, which nobody types and
 * nobody sees. This is the other one: the name the teacher chooses, so
 * that a sentence can borrow *this* word rather than a word of a kind —
 * "{{colour-red}} is heavy". It is narrowed like every other name that
 * goes in braces and is empty on a card written before the ID was asked
 * for, which simply fills nothing by name.
 */
export const cardRef = (card: WithSlots | null | undefined): string =>
  slotName(card ? card.ref : "");

/*
 * Whether a name is already answered to by something else.
 *
 * Everything that reaches a card reaches it between braces — a card's ID,
 * a group tag, a kind of word, and the built-in `{{word}}` — so the four
 * share one namespace and a name has to be free of all of them. Comes back
 * as what holds it, so the editor can say which card that is rather than
 * "taken"; null where the name is free.
 *
 * `self` is the card being edited, which is never a clash with itself.
 * `{{word}}` is spoken for by every word in the language, so nothing may
 * be called it.
 *
 * `kinds` is the parts of speech the language declares, which fill a hole
 * of their own name without anybody ticking anything — see fillsOf. They
 * are passed in for the reason the kind of a card is: which strings a
 * language declares is the language pack's business and this module knows
 * no language. Left out, they are not checked, which is what every caller
 * got before 0.189 — and what let a card be given the ID `noun` while
 * every noun went on filling the same hole.
 */
export function refClash(
  name: string,
  pool: WithSlots[],
  self = "",
  kinds: string[] = [],
): { kind: "card" | "group" | "category"; card?: WithSlots } | null {
  const want = slotName(name);
  if (!want) return null;
  if (want === WORD_SLOT) return { kind: "group" };
  /* The two ways of reading a pronoun are spoken for as `{{word}}` is:
     every pronoun fills them already. And an adjective's, by every
     adjective. */
  if (RESERVED_READINGS.includes(want) || isPeopleSlot(want)) return { kind: "category" };
  if (kinds.includes(want)) return { kind: "category" };
  for (const card of pool || []) {
    if (String((card && card.id) || "") === self) continue;
    if (cardRef(card) === want) return { kind: "card", card };
    if (fillNames(card).includes(want)) return { kind: "group", card };
  }
  /* And a reading of a name an adjective or a pronoun answers to —
     `tired-is` beside the ID `tired` — is that name read another way, not
     a name of its own. A name no such card would read, `name-is`, is
     free. See readingNames. */
  if (classifierBase(want)) {
    const held = (pool || []).find((c) => String((c && c.id) || "") !== self && asksClassifier(c, want) && fillsOf(c).includes(want));
    if (held) return { kind: "group", card: held };
  }
  if (!readingBase(want)) return null;
  for (const card of pool || []) {
    if (String((card && card.id) || "") === self) continue;
    if (!readingOf(card, want)) continue;
    const own = readingNames(String(card.category || "").toLowerCase(), cardRef(card)).includes(want);
    return { kind: own ? "card" : "group", card };
  }
  return null;
}

/*
 * One card, with a name rewritten wherever it is written or ticked.
 *
 * What "everywhere" means when a teacher renames an ID or a group tag: the
 * sentences that ask for it by that name are asking for something that no
 * longer answers, and a tag renamed on one card is a group of one. So both
 * are rewritten by the same walk — the braces in every field of every form
 * and every turn, and the tags a card carries.
 *
 * Null where nothing moved, which is the answer for almost every card in
 * the collection: the caller saves what comes back and lets the rest
 * alone.
 */
export function renamedIn<T extends WithSlots>(card: T, from: string, to: string): T | null {
  const was = slotName(from);
  const now = slotName(to);
  if (!was || !now || was === now || !card) return null;
  let moved = false;
  const rewrite = (form: WithSlots): WithSlots => {
    let next: WithSlots | null = null;
    for (const field of FILLED_FIELDS) {
      const written = text(form, field);
      if (!written) continue;
      /* And where the name is asked for with its classifier. */
      const after = renameSlot(renameSlot(written, was, now), `${was}${CLASSIFIER_READING}`, `${now}${CLASSIFIER_READING}`);
      if (after === written) continue;
      next = next || { ...form };
      next[field] = after;
    }
    if (next) {
      moved = true;
      /* And which blank goes with which, on either end of the link. */
      const links = form.agrees;
      if (links && typeof links === "object") {
        next.agrees = Object.fromEntries(
          Object.entries(links as Record<string, string>).map(([a, b]) => [a === was ? now : a, b === was ? now : b]),
        );
      }
    }
    return next || form;
  };
  const out: Record<string, unknown> = { ...card };
  if (Array.isArray(card.forms)) out.forms = (card.forms as WithSlots[]).map(rewrite);
  else {
    const lead = rewrite(card as WithSlots);
    if (lead !== card) for (const field of FILLED_FIELDS) out[field] = lead[field];
  }
  if (Array.isArray(card.lines)) out.lines = (card.lines as WithSlots[]).map(rewrite);
  /* A verb's examples of its tenses may hold one blank beside the verb. */
  if (Array.isArray(card.tenseExamples)) out.tenseExamples = (card.tenseExamples as WithSlots[]).map(rewrite);
  const tags = fillNames(card);
  if (tags.includes(was)) {
    const swapped: string[] = [];
    for (const tag of tags) {
      const one = tag === was ? now : tag;
      if (!swapped.includes(one)) swapped.push(one);
    }
    out.fills = swapped;
    moved = true;
  }
  return moved ? (out as T) : null;
}

/*
 * One card, with a group tag taken off it.
 *
 * What "take this group off every card" means, and the whole of it: the
 * tags a card carries, never the braces a sentence writes. A sentence
 * asking for `{{colour}}` goes on asking for it — the name is still a
 * blank, now with nothing behind it — because a teacher taking a group off
 * their words has said nothing about the sentences that use it, and
 * rewriting those would be acting on an absence. It is also why the app
 * calls this taking a group off every card rather than deleting a tag: the
 * name outlives the last card that filled it for exactly as long as some
 * sentence still asks for it.
 *
 * Null where nothing moved, as renamedIn is, which is the answer for
 * almost every card in the collection: the caller saves what comes back
 * and lets the rest alone.
 */
export function droppedIn<T extends WithSlots>(card: T, name: string): T | null {
  const want = slotName(name);
  if (!want || !card) return null;
  const tags = fillNames(card);
  if (!tags.includes(want)) return null;
  return { ...card, fills: tags.filter((tag) => tag !== want) } as unknown as T;
}

/*
 * One card, with a group tag put on it.
 *
 * droppedIn the other way, for tagging many cards at once from the card
 * list: the editor's own rules, held here so a bulk tag cannot do what a
 * card's own screen would refuse. A sentence fills nothing — see fillsOf —
 * so it takes no tag; a name already there is not added twice; and no card
 * goes past MAX_FILLS.
 *
 * Null where nothing moved, so the caller saves only the cards that
 * changed and can say why the rest did not.
 */
export function taggedIn<T extends WithSlots>(card: T, name: string): T | null {
  const want = slotName(name);
  if (!want || !card || isSentence(card)) return null;
  const tags = fillNames(card);
  if (tags.includes(want) || tags.length >= MAX_FILLS) return null;
  return { ...card, fills: tags.concat([want]) } as unknown as T;
}

/** One string, with one slot renamed — `{{name}}` to `{{name-is}}`. */
export function renameSlot(value: string | null | undefined, from: string, to: string): string {
  const was = slotName(from);
  const now = slotName(to);
  if (!was || !now || was === now) return String(value || "");
  return String(value || "").replace(SLOT, (whole, name) =>
    String(name).toLowerCase() === was ? `{{${now}}}` : whole,
  );
}

/* ------------------------------------------------------------------
   Putting a blank into a field, and moving it about in one

   A blank used to be typed: you wrote the braces yourself, into each of
   the three fields, and a name that did not match the one on the other
   cards matched nothing for ever. The editor puts them in now — tapped in
   at the caret, or dragged to where they belong — and these are the three
   string operations that takes. Here rather than in the editor because
   they are about a string and a name, a test can ask them without a
   screen, and the same rule then holds however the blank arrives.

   **A blank is a word, and is spaced like one.** Dropped between two
   letters it takes a space on each side; taken out, it leaves one space
   rather than two, and none at all where it was the whole field. Getting
   that wrong is not cosmetic: the script is what a student's answer is
   marked against, so a doubled space is a sentence nobody can type.
   ------------------------------------------------------------------ */

/**
 * Where each blank sits in one string, in the order they are written.
 *
 * Every occurrence, not one per name — "{{a}} and {{a}}" is two places a
 * thing can be moved from, where `slotsIn` is right to call it one hole
 * filled twice. Start and end are the braces themselves, so the text
 * between them can be cut out whole.
 */
export function slotSpans(
  value: string | null | undefined,
): { name: string; start: number; end: number }[] {
  const out: { name: string; start: number; end: number }[] = [];
  for (const m of String(value || "").matchAll(SLOT)) {
    const start = m.index || 0;
    out.push({ name: m[1].toLowerCase(), start, end: start + m[0].length });
  }
  return out;
}

/* Two halves of a string put back together where something between them
   has gone: one space where each half offered one, and no space left
   hanging off either end. */
const rejoin = (before: string, after: string): string => {
  if (!before) return after.replace(/^\s+/, "");
  if (!after) return before.replace(/\s+$/, "");
  if (/\s$/.test(before) && /^\s/.test(after)) return before + after.replace(/^\s+/, "");
  return before + after;
};

/**
 * One string with a blank written into it, at a character offset.
 *
 * The offset is where the teacher put it — a caret, or the point a chip
 * was dropped at — so it can land anywhere, including inside the braces of
 * a blank that is already there. **A blank never lands inside another**:
 * an offset within one snaps to whichever end of it is nearer, because
 * "{{na{{me}}me}}" is not a thing anybody meant and is not a thing any
 * reader here could make sense of.
 */
export function withSlotAt(
  value: string | null | undefined,
  name: string,
  at: number,
): string {
  const slot = slotName(name);
  const whole = String(value || "");
  if (!slot) return whole;
  let cut = Math.max(0, Math.min(whole.length, Math.round(Number(at) || 0)));
  for (const span of slotSpans(whole)) {
    if (cut > span.start && cut < span.end) {
      cut = cut - span.start < span.end - cut ? span.start : span.end;
      break;
    }
  }
  const before = whole.slice(0, cut);
  const after = whole.slice(cut);
  const lead = before && !/\s$/.test(before) ? " " : "";
  const tail = after && !/^\s/.test(after) ? " " : "";
  return `${before}${lead}{{${slot}}}${tail}${after}`;
}

/** The same string with a blank's first appearance taken out of it. */
export function withoutSlot(value: string | null | undefined, name: string): string {
  const slot = slotName(name);
  const whole = String(value || "");
  if (!slot) return whole;
  const span = slotSpans(whole).find((s) => s.name === slot);
  if (!span) return whole;
  return rejoin(whole.slice(0, span.start), whole.slice(span.end));
}

/** One field, cut into what is written in it and the places a blank may go. */
export interface DropRail {
  /** Each word, and each blank already standing, in the order written. */
  pieces: { text: string; slot?: string }[];
  /**
   * The offsets a blank may be put down at: before the first piece, after
   * each of them. One more than there are pieces, always — an empty field
   * has the one place, which is the start of it.
   */
  points: number[];
}

/**
 * The places in a field a blank can be dropped, as things on a screen.
 *
 * A blank is dragged to where it belongs, and **the unit it is dragged
 * between is a word, not a character.** Two reasons, and the second is the
 * one that settles it. A gap between words is what a teacher is aiming
 * for — nobody puts a hole in the middle of a word — so word-sized targets
 * ask for the accuracy a thumb actually has. And working out which
 * character a point on the screen is over means measuring text the browser
 * has already laid out, which for a script that runs right to left and
 * joins its letters is measuring it a second way and getting a second
 * answer. Handing the browser real elements to lay out, and asking which
 * one the finger is on, has one answer and it is the right one in every
 * script.
 *
 * A blank already in the field is one piece, not the six characters of its
 * braces: it is a thing that can be dragged, and a drop point inside
 * `{{name}}` is not a place.
 */
export function dropRail(value: string | null | undefined): DropRail {
  const whole = String(value || "");
  const pieces: { text: string; slot?: string; start: number; end: number }[] = [];
  let at = 0;
  for (const run of splitSlots(whole)) {
    if (run.slot) {
      pieces.push({ text: run.text, slot: run.slot, start: at, end: at + run.text.length });
      at += run.text.length;
      continue;
    }
    const words = /\S+/g;
    let found = words.exec(run.text);
    while (found) {
      pieces.push({ text: found[0], start: at + found.index, end: at + found.index + found[0].length });
      found = words.exec(run.text);
    }
    at += run.text.length;
  }
  return {
    pieces: pieces.map((p) => (p.slot ? { text: p.text, slot: p.slot } : { text: p.text })),
    points: pieces.length ? [pieces[0].start, ...pieces.map((p) => p.end)] : [0],
  };
}

/**
 * And the same blank picked up and put down somewhere else in the string.
 *
 * The offset is read against the string as it stands *now* — with the
 * blank still in it, which is what the teacher is looking at while they
 * drag — so a drop past where it came from is shifted by what taking it
 * out removes. Dropping it on itself leaves the string alone, which is
 * what a drag that goes nowhere should cost.
 */
export function movedSlot(
  value: string | null | undefined,
  name: string,
  at: number,
): string {
  const slot = slotName(name);
  const whole = String(value || "");
  if (!slot) return whole;
  const span = slotSpans(whole).find((s) => s.name === slot);
  if (!span) return withSlotAt(whole, slot, at);
  const cut = Math.max(0, Math.min(whole.length, Math.round(Number(at) || 0)));
  if (cut >= span.start && cut <= span.end) return whole;
  const gone = withoutSlot(whole, slot);
  const shrank = whole.length - gone.length;
  return withSlotAt(gone, slot, cut < span.start ? cut : cut - shrank);
}

/**
 * How many blanks one card may say it fills.
 *
 * A limit rather than none, because `fills` is written by a teacher and
 * stored by a server, and neither wants a card carrying a thousand names.
 * Twelve is past anything a word plausibly stands in — a name that is also
 * a greeting and a subject is three — and short enough to draw as chips on
 * a phone without the section becoming the card.
 */
export const MAX_FILLS = 12;

/**
 * The blanks a card *says* it fills, in the order the teacher named them.
 *
 * One name or several. It began as one, because one is what a value is
 * usually for: Raphael fills `name` and nothing else. But a word stands in
 * more than one kind of hole as soon as a teacher writes a second frame
 * about it — a city is a `place` and a `name-is`, a colour is a `colour`
 * and a `describes` — and the only way to say so was a second card
 * carrying the same word, which is the same word learnt twice and two
 * schedules for it.
 *
 * So `fills` is a list. A card written before this carries a single
 * string, which is that list with one name in it, and is read here without
 * anything being migrated: every card ever stored goes through this
 * function and comes back as the same shape.
 *
 * Narrowed to what a slot may be named — the braces in a card are matched
 * on exactly these characters — and lowered, so {{Name}} and {{name}} are
 * one blank rather than two that look alike. Deduplicated and capped, so
 * what the editor draws and what the server stores cannot come apart.
 * The server reads it through this too, which is what keeps that true.
 */
export function fillNames(card: WithSlots | null | undefined): string[] {
  const said = card ? card.fills : null;
  const raw: unknown[] = Array.isArray(said) ? said : [said];
  const out: string[] = [];
  for (const one of raw) {
    const name = slotName(one);
    if (name && !out.includes(name)) out.push(name);
    if (out.length >= MAX_FILLS) break;
  }
  return out;
}

/* A form, a card, or the half-written thing in an editor — anything with
   those three fields to read. Open for the same reason answers.ts is. */
export type WithSlots = Record<string, unknown>;

/** One card standing in for a slot: its words, in the three fields. */
export interface Value {
  id?: string;
  ar: string;
  en: string;
  lat: string;
  /**
   * What the language declares about it — its number, its gender. Carried
   * because a verb standing in the same sentence has to agree with it:
   * "Sarah ___ an apple" wants the feminine singular of the verb, and the
   * only thing that knows Sarah is one is Sarah's own card.
   *
   * Nested rather than spread flat beside the words, so a grammar field
   * can never be mistaken for one of the three fields a hole is filled
   * from. Empty for a value whose card declares nothing, which is most.
   */
  grammar?: Record<string, string>;
  /**
   * The English this value reads as in a blank that asks for something
   * other than its plain English — a pronoun's *I am* in `{{pronoun-is}}`
   * and *am I* in `{{is-pronoun}}`. By the blank's name. Absent on every
   * value that is not a pronoun, which reads as its English everywhere.
   */
  readings?: Record<string, string>;
  /**
   * Which form it is, in words, where its English cannot say — an
   * adjective standing in `{{adjective-is}}` reads *I am tired* whether it
   * is تعبان or تعبانة, and this is "masculine" or "feminine". Shown
   * beside the sentence, never written into it. See aboutPersons.
   */
  tag?: string;
  /**
   * Whether it is a name — a person or a place — and so keeps its capital
   * wherever it stands in a sentence. See fitCase.
   */
  proper?: boolean;
  /**
   * Whether its English keeps the capitals it was written with, wherever
   * it stands: the teacher ticked "keeps its capital letters" on the card
   * — Monday, English, TV, on Monday — or it is a verb's form under *I*,
   * or the pronoun *I* itself, which nobody ticks and which is never
   * "i eat". Raised at the start of
   * a sentence like anything else, and otherwise left alone. The English
   * only: the word in the language being learnt is cased as before. See
   * fitEnglish.
   */
  keepsCase?: boolean;
  /**
   * The blank written straight after this one that it has said already —
   * a counting blank counting the noun beside it, *3 dogs* standing for
   * `{{count-0-9}} {{animal}}`. That blank is dropped where it follows
   * this one, and filled as itself anywhere else. See countTook.
   */
  swallows?: string;
  /**
   * Which column of a table it is, where it is a cell of one — "she" for
   * تاكل. What its English is put together from in `{{verb-who}}` and
   * `{{verb-to}}`: see verbReading. Absent on a value that is no cell.
   */
  col?: string;
  /**
   * The verb as English says it bare — *eat* — off the name the teacher
   * gave the verb card ("to eat"). What `{{verb-plain}}` and `{{verb-to}}`
   * read. Absent on a value whose card has no name.
   */
  plain?: string;
  /**
   * Whether this is a pronoun or a verb's *I* whose sentence is said one
   * way by a man and another by a woman (0.851), so the sentence says
   * which under it: "Said by a man". See speakerVariants in review.ts.
   */
  speaker?: boolean;
  /** Who is meant, in a line of its own, where the value is one of a pair
      of people: "Said to a man a little older" (0.925). See people.ts. */
  said?: string;
  /** Which of the two can say it, where only one can; and when it opens. */
  by?: Speaker;
  step?: number;
  /** A name's, or the person's a word for *I*, *you*, *he* or *she* is
      about, where the card says (0.964). See unfitName in review.ts. */
  sex?: Speaker;
  /** A noun's English for more than one: "" where its card owes one and
      has none, absent in a language whose plural is a form (0.964). */
  enMany?: string;
  /** Keeps "(f)" in its English wherever it stands: a verb's own example
      sentence, which has no line under it to say it instead (0.851). */
  keepsNote?: boolean;
}

/*
 * Who a sentence is said by, to, or about, where English cannot say it
 * (0.851). "You are tired" is the same English to a man and to a woman;
 * the Arabic is not. A quiet line under the sentence says which, and the
 * "(f)" that used to stand inside the English goes. Read by column id,
 * like PERSON_ENGLISH; a test holds the ids to the packs.
 */
const SAID_ALWAYS: Record<string, string> = {
  "i-f": "Said by a woman",
  "we-f": "Said by women",
  "you-m": "Said to a man",
  "you-f": "Said to a woman",
  "you-pl": "Said to several people",
  "you-pl-f": "Said to several women",
  "they-f": "About women",
};
/* Said only where the sentence has a woman's twin: a plain *I* is
   anybody's. */
const SAID_SPEAKER: Record<string, string> = { "i": "Said by a man", "we": "Said by men" };
/* The twin column of each, for a verb's lone *I* — see lentBy. */
const SPEAKER_TWIN: Record<string, string> = { "i": "i-f", "we": "we-f" };
/* A note on whom an English word is about, as teachers and the app write
   it: "you (f)", "you are (pl)", "you (f pl)". */
const PERSON_NOTE = /\s*\((?:m|f|pl|sg|m pl|f pl|m sg|f sg)\)/gi;

/** The column a value stands for, where it is a person: a cell's, or a
    pronoun's. */
export const personOfValue = (v: Value | null | undefined): string =>
  String((v && (v.col || (v.grammar && v.grammar.person))) || "");

/** The line a value adds under its sentence, or "". */
export function saidOf(v: Value | null | undefined): string {
  if (v && v.said) return v.said;
  const p = personOfValue(v);
  if (!p) return "";
  return SAID_ALWAYS[p] || (v && v.speaker ? SAID_SPEAKER[p] || "" : "");
}

/** Whether one of these lines already says a column's person: "Said to a
    man" says *you (m)*. */
export const saysOf = (lines: string[], person: string): boolean =>
  !!person && [SAID_ALWAYS[person], SAID_SPEAKER[person]].some((line) => !!line && lines.includes(line));

/* What each "Said to" line tells of the grammar of a *you* or a *your*. */
const LISTENER_GRAMMAR: Record<string, string[]> = {
  "you-m": ["masculine", "singular"],
  "you-f": ["feminine", "singular"],
  "you-pl": ["masculine", "plural"],
  "you-pl-f": ["feminine", "plural"],
};

/** Whether these lines already say what a tag says of a word addressed to
    somebody: "Your name: plural" beside "Said to several people". Only of
    English with a *you* or a *your* in it, since "book: masculine" is
    about the book. */
export const listenerSaid = (lines: string[], en: string, label: string): boolean =>
  /\byou(?:r|rs)?\b/i.test(en) &&
  Object.entries(LISTENER_GRAMMAR).some(
    ([person, words]) => lines.includes(SAID_ALWAYS[person]) && label.split(" ").every((w) => words.includes(w)),
  );

/* And of an *I* or a *we*. */
const SPEAKER_GRAMMAR: Record<string, string[]> = {
  "i": ["masculine", "singular"],
  "i-f": ["feminine", "singular"],
  "we": ["masculine", "plural"],
  "we-f": ["feminine", "plural"],
};

/** Whether one of these lines says a form's own gender and count: "Said to
    a woman" does of a feminine one. A form that has neither, no. */
export const linesSayTraits = (lines: string[], { gender, plural }: { gender: string; plural: boolean }): boolean =>
  (!!gender || plural) &&
  Object.entries({ ...LISTENER_GRAMMAR, ...SPEAKER_GRAMMAR }).some(
    ([person, [ofGender, count]]) => saysOf(lines, person) && plural === (count === "plural") && (!gender || gender === ofGender),
  );

/** The line for a sentence said to one of the *you*s, by its column, or ""
    for anybody else — see said-to.ts. */
export const saidToPerson = (person: string | null | undefined): string =>
  /^you-/.test(String(person || "")) ? SAID_ALWAYS[String(person)] || "" : "";

/** The same for who a sentence is said by: a man or a woman saying *I*. */
export const saidByPerson = (person: string | null | undefined): string =>
  /^i(?:-f)?$/.test(String(person || "")) ? SAID_SPEAKER[String(person)] || SAID_ALWAYS[String(person)] || "" : "";

/* Whether a value's English loses its note in a sentence. */
const saysPerson = (v: Value | null | undefined): boolean => {
  if (v && v.keepsNote) return false;
  const p = personOfValue(v);
  return !!p && (p in SAID_ALWAYS || p in SAID_SPEAKER);
};

const text =(form: WithSlots | null | undefined, field: string): string => {
  const v = form ? form[field] : "";
  return typeof v === "string" ? v : v == null ? "" : String(v);
};

/** The variables named in one string, in the order they are written, once
    each — "{{name}} and {{name}}" is one hole filled twice, not two. */
export function slotsIn(value: string | null | undefined): string[] {
  const out: string[] = [];
  for (const m of String(value || "").matchAll(SLOT)) {
    const name = m[1].toLowerCase();
    if (!out.includes(name)) out.push(name);
  }
  return out;
}

/*
 * One string, cut into what is written and what is a hole.
 *
 * Everywhere a card is *asked*, the holes are filled before anyone sees
 * them. Everywhere a card is *listed*, they are not: a tile shows the
 * frame as the teacher wrote it, braces and all, because that is what the
 * card is. The braces then have to be drawn, and a screen that draws them
 * has to be able to tell them from the words around them — which is a
 * question about pieces of the string, not about the string.
 *
 * So the cutting is here, with the pattern it depends on, and what to do
 * with each piece is the screen's business. Runs come back in order and
 * joining their text gives the original back, empty pieces and all
 * dropped; `slot` is the variable's name, lower-cased as everywhere else,
 * and absent on the plain runs.
 */
export function splitSlots(value: string | null | undefined): { text: string; slot?: string }[] {
  const whole = String(value || "");
  const out: { text: string; slot?: string }[] = [];
  let at = 0;
  for (const m of whole.matchAll(SLOT)) {
    const start = m.index || 0;
    if (start > at) out.push({ text: whole.slice(at, start) });
    out.push({ text: m[0], slot: m[1].toLowerCase() });
    at = start + m[0].length;
  }
  if (at < whole.length) out.push({ text: whole.slice(at) });
  return out;
}

/*
 * The blocks a right-to-left script is written in — Hebrew, Arabic,
 * Syriac, Thaana, N'Ko, Samaritan and the rest of that run, the Arabic
 * presentation forms, and the old right-to-left alphabets up past the
 * basic plane. Everything else that is a letter is read the other way,
 * which is the second test below and the only other answer there is.
 */
const RTL_LETTER = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF\u{10800}-\u{10FFF}\u{1E800}-\u{1EFFF}]/u;
const ANY_LETTER = /\p{L}/u;

/**
 * Which way a field reads, when some of what is in it is a blank.
 *
 * `dir="auto"` is the browser's answer to this question and it is the
 * wrong one on a field that holds blanks. It reads the first strong
 * character of everything inside the box, and a blank is drawn as a pill
 * whose name is Latin — `{{name}}`, always, because a blank is named in
 * the characters `slotName` allows and those are Latin. So an Arabic
 * sentence beginning with a blank was laid out left to right, with its
 * words in the wrong order and its caret at the wrong end; and a field
 * holding nothing *but* blanks — which every field of a frame is while it
 * is being written — lined its pills up from the left on a card whose
 * every other field starts at the right.
 *
 * A blank is not a word. It stands for whatever is poured into it, which
 * is a card in the language the frame is written in, so it says nothing
 * about which way the frame reads and is passed over here. What is left
 * is what the teacher actually wrote, and its first strong character
 * decides exactly as `dir="auto"` would have decided it — so a phrase
 * pasted in another script still lays itself out by what it is, which is
 * the thing `dir="auto"` was there for.
 *
 * Where nothing is written — an empty field, or one holding only blanks —
 * there is nothing to read and the caller's fallback stands: the
 * language's own direction, which is where its words will start.
 */
export function wordsDir(value: string | null | undefined, fallback: string): string {
  for (const run of splitSlots(value)) {
    if (run.slot) continue;
    for (const ch of run.text) {
      if (RTL_LETTER.test(ch)) return "rtl";
      if (ANY_LETTER.test(ch)) return "ltr";
    }
  }
  return fallback;
}

/**
 * Every variable a form names, across the fields it is written in.
 *
 * Asked of a whole card as well as of a form — "has this card a hole in
 * it" is what keeps a frame out of a matching grid and out of the words
 * offered as wrong answers — so it reads the card's own word, which since
 * 0.138 is the first of its forms rather than the card itself. A plain
 * form is its own lead, so both kinds of caller read the same.
 */
export function slotsOf(form: WithSlots | null | undefined): string[] {
  const word = leadOf(form) as WithSlots;
  const out: string[] = [];
  for (const field of FILLED_FIELDS) {
    for (const name of slotsIn(text(word, field))) if (!out.includes(name)) out.push(name);
  }
  /* `{{verb-who}}` beside `{{verb}}` is how the English reads that blank,
     not a blank of its own — see VERB_READINGS. */
  return foldReadings(out);
}

export const hasSlots = (form: WithSlots | null | undefined): boolean => slotsOf(form).length > 0;

/**
 * Whether this card is a sentence — a frame other cards are dropped into —
 * or a word.
 *
 * **The teacher's answer, and stored.** It used to be read off the braces
 * and nothing else, which made "is this a sentence" a fact about the text
 * rather than a decision anybody had made. The editor asked which kind of
 * card it was, offered three answers, stored none of them and worked the
 * answer out again from the words next time: a sentence written before its
 * first blank reopened as a word, and a blank typed into a word turned it
 * into a sentence whether or not that was meant. Neither is the teacher's
 * to be overruled on.
 *
 * **Absent means read it the old way**, which is the whole of the
 * migration and costs nothing: a card with a hole in it was a sentence
 * before this and is one now, and pins the answer the next time it is
 * saved. Nothing has to be rewritten, and a collection half-migrated reads
 * exactly like one that is not.
 *
 * Only `true` is ever stored. A word cannot have a blank in it — see
 * `strayHoles` in the editor, which is where a save is refused — so a card
 * carrying no holes and no answer has already said it is a word, and a
 * stored `false` would be a second way of saying the same thing.
 */
export const isSentence = (card: WithSlots | null | undefined): boolean => {
  const said = card ? card.sentence : undefined;
  return said === undefined || said === null ? hasSlots(card) : !!said;
};

/*
 * Whether the fields agree about their holes.
 *
 * Checked when a card is saved rather than when it is asked, because the
 * moment to hear about it is while the person who can fix it is looking at
 * it. A field with nothing in it is not disagreeing — a card with no
 * transliteration is an ordinary card, not a broken one.
 *
 * Comes back as the field that disagrees and what it is missing, or null
 * when they are in step, so the caller can say it in its own words.
 */
export function slotTrouble(
  form: WithSlots | null | undefined,
): { field: string; missing: string[]; extra: string[] } | null {
  const every = slotsOf(form);
  if (!every.length) return null;
  for (const field of FILLED_FIELDS) {
    const written = text(form, field).trim();
    if (!written) continue;
    /* *I thank you* is the English of every pair of people, so the English
       is written plainly, with no blank for them — see people.ts. The
       script is where they change. */
    const all = field === "ar" ? every : every.filter((s) => !isPeopleSlot(s) || slotsIn(written).includes(s));
    const here = slotsIn(written).map((n) => verbBlankOf(n, all) || n).filter((n, i, list) => list.indexOf(n) === i);
    const missing = all.filter((s) => !here.includes(s));
    const extra = here.filter((s) => !all.includes(s));
    if (missing.length || extra.length) return { field, missing, extra };
  }
  return null;
}

/*
 * The cards that can fill each of a form's slots.
 *
 * Kept to one language: a Vietnamese name in an Arabic frame is not a
 * variation on the sentence, it is a different sentence. The caller hands
 * in the cards it holds — the learner's own material, or the teacher's —
 * because who is asking decides where they come from, and this module has
 * no business knowing about either.
 *
 * A value with nothing in its script is not a value: it would fill the hole
 * with nothing and leave a sentence with a gap where the point was.
 */
export function valuesFor(
  form: WithSlots | null | undefined,
  pool: WithSlots[],
  lang?: string,
  /** What kind of card this is — see fillsOf. Without it, only named slots. */
  kindOf?: (card: WithSlots) => string,
  /** Which of a card's forms it lends — see lentBy. Without it, all of them. */
  lends?: (card: WithSlots, form: WithSlots) => boolean,
  /**
   * And which of those forms one blank of *this* frame admits, where the
   * frame has narrowed one — "Yesterday {{name}} {{verb}}" wanting the
   * past of its verbs and every form of everything else.
   *
   * A second question rather than a third argument to the first, because
   * the two are about different things: what a card lends is a fact about
   * the card, and this is a fact about the hole it is being offered to.
   * Which rows a hole admits is a language's answer — see blankAdmits —
   * so it is passed in; this module knows none.
   */
  admits?: (card: WithSlots, form: WithSlots, slot: string) => boolean,
  /**
   * And what one lent value stands in one blank as, where that is not
   * simply itself — an adjective in `{{adjective-is}}` is one value for
   * each form it takes about a person. A language's answer, so passed in;
   * see aboutPersons. Without it, every value is itself.
   */
  into?: (card: WithSlots, value: Value, slot: string) => Value[],
): Record<string, Value[]> {
  const wanted = slotsOf(form);
  const out: Record<string, Value[]> = {};
  for (const slot of wanted) out[slot] = [];
  if (!wanted.length) return out;
  const beside = besideAdjectives();
  for (const card of pool || []) {
    if (lang && card.lang && card.lang !== lang) continue;
    const slots = fillsOf(card, kindOf ? kindOf(card) : "");
    if (!slots.length) continue;
    /* Every form of it, not only its own word: a plural is a word a
       sentence can be about, and so is one cell of a verb's table. The
       form comes back beside the words it lends, because the hole may
       have something to ask about where in the table it sits. */
    for (const lent of lentBy(card, [], lends ? (f) => lends(card, f) : undefined)) {
      /* A card may stand in more than one hole now: the one it names, the
         kind of word it says it is, and the built-in that every word
         fills. */
      for (const slot of slots) {
        if (!out[slot]) continue;
        if (admits && !admits(card, lent.form, slot)) continue;
        const made = into ? into(card, lent.value, slot) : [readAs(card, lent.value, slot)];
        beside.saw(card, slot, made);
        out[slot].push(...made);
      }
    }
  }
  return beside.sift(out);
}

/*
 * A reading a noun and an adjective both answer to, and mean two things
 * by.
 *
 * `{{feelings-is}}` over a tag holding تعبان and حفلة: the adjective reads
 * it as *I am tired*, with nobody named, and the noun as *the party is*.
 * The first is what a tag of adjectives is read that way for, and was the
 * whole of it before nouns read with *to be* (0.387) — so where any
 * adjective says the blank about a person, the nouns in it stand aside,
 * as they always did. Kept as values are gathered, and applied once at
 * the end, since which cards are in a blank is known only then.
 */
export function besideAdjectives() {
  const about = new Set<string>();
  const nouns = new Map<string, Set<Value>>();
  return {
    saw(card: WithSlots | null | undefined, slot: string, made: Value[]) {
      const kind = String((card && card.category) || "").toLowerCase();
      if (aboutPerson(card, slot)) about.add(slot);
      else if (kind === NOUN_SLOT && readingOf(card, slot) === "is") {
        const had = nouns.get(slot) || new Set<Value>();
        for (const v of made) had.add(v);
        nouns.set(slot, had);
      }
    },
    sift(out: Record<string, Value[]>): Record<string, Value[]> {
      for (const slot of about) {
        const drop = nouns.get(slot);
        if (drop && out[slot]) out[slot] = out[slot].filter((v) => !drop.has(v));
      }
      return out;
    },
  };
}

/**
 * Whether a form may be lent to a card with a blank in it.
 *
 * Two questions live on a form, and they are not the same one: whether it
 * is asked on its own — *what does Raphael mean* — and whether it is lent
 * to somebody else's sentence — *my name is Raphael*. A name is worth the
 * second and is not a question at all as the first; a rare plural written
 * out for a student to read may be worth neither; and an ordinary word is
 * worth both.
 *
 * Until 0.179 `ask` answered both at once, so a form kept without being
 * asked lent nothing either — which was the only thing it could mean when
 * there was one answer between them. That is exactly what an absent
 * `lend` still means, so every card written before this is read as it was
 * written, and the editor stores the field only where the two differ.
 */
export const isLent = (form: WithSlots | null | undefined): boolean => {
  if (!form) return false;
  const said = form.lend;
  return typeof said === "boolean" ? said : form.ask !== false;
};

/*
 * Every form of a card, as the words that form lends — with the form it
 * came from, for a caller that has to ask it something else.
 *
 * A card is a word together with its other forms, and every one of them is
 * a word a sentence could be about: "{{noun}} are heavy" wants the plural,
 * and "{{verb}} it" wants one cell of the table. Until 0.139 a card lent
 * its own word and nothing else, so a sentence could never be about any of
 * them.
 *
 * Each lends under **its own name**, which is what makes the rest work: how
 * far the learner has climbed is a fact about a form, and so is a frame's
 * record of having met one. The card's own word answers to the card where
 * it carries no name of its own, because that is what it was called before
 * forms had names and what every record already written points at.
 *
 * A form the teacher keeps out of the frames — see `isLent` — lends
 * nothing.
 */
export function lentBy(
  card: WithSlots | null | undefined,
  fields: string[] = [],
  /**
   * Which of a card's forms it lends, where a caller has a view. A card
   * whose forms agree with what they stand beside lends its own word only:
   * the sentence picks the agreeing form, and a form that arrived by turn
   * would stand beside the wrong noun. Which cards those are is a
   * language's answer, so it is passed in; this module knows none.
   */
  lends: (form: WithSlots) => boolean = () => true,
): { form: WithSlots; value: Value }[] {
  const own = String((card && card.id) || "");
  const out: { form: WithSlots; value: Value }[] = [];
  formsOf(card).forEach((form, at) => {
    if (!isLent(form as WithSlots)) return;
    if (!lends(form as WithSlots)) return;
    const lent = withHost(card, form as WithSlots, valueOf(form as WithSlots, fields), fields);
    if (!lent.ar) return;
    /* The card's own word carries the card's person, where it has one —
       the form handed in above cannot know it. */
    const person = at === 0 ? text(card, "person").trim() : "";
    const asName = isProper(card) ? { ...lent, proper: true } : lent;
    /* And keeps its capitals, where the teacher ticked that or it is the
       verb's *I* — see keepsCase. */
    const kept = keepsCapitals(card) || speaksAsCard(at === 0 ? card : null, form as WithSlots)
      ? { ...asName, keepsCase: true }
      : asName;
    const placed0 = cellEnglish(card, form as WithSlots);
    /* A verb's lone *I* on a card whose *I (f)* is a different word is a
       man's (0.851): the sentence says so. */
    const placed = placed0.col && SPEAKER_TWIN[placed0.col] && hasTwinCell(card, form as WithSlots, SPEAKER_TWIN[placed0.col])
      ? { ...placed0, speaker: true }
      : placed0;
    const withPerson = person
      ? { ...kept, ...placed, grammar: { ...(kept.grammar || {}), person } }
      : { ...kept, ...placed };
    /* And the English it reads as in the blanks that add *to be*, where it
       is a pronoun — see readingsOf. */
    const readings = readingsOf(card, form as WithSlots, at === 0);
    const value = Object.keys(readings).length ? { ...withPerson, readings } : withPerson;
    /* The card's own word answers to the card where the form carries no
       name of its own. */
    const named = value.id || at > 0 ? value : { ...value, id: own };
    out.push({ form: form as WithSlots, value: named });
  });
  return out;
}

/* Whether a card has a word of its own written in `twin`'s column, in the
   same row and table as `form`, that is not the same word as `form`'s. */
function hasTwinCell(card: WithSlots | null | undefined, form: WithSlots, twin: string): boolean {
  const bare = (x: unknown) => String(x || "").normalize("NFC").replace(/\p{M}/gu, "").trim();
  const row = text(form, "row");
  const of = text(form, "of");
  return (formsOf(card) as WithSlots[]).some(
    (f) => text(f, "col") === twin && text(f, "row") === row && text(f, "of") === of &&
      !!bare(f.ar) && bare(f.ar) !== bare(form.ar),
  );
}

/*
 * What a noun is, it is in every form: أختي is as feminine as أخت, and
 * خوات as much a word for people. The teacher says it once, on the card's
 * own word — the editor writes whether it is people there and nowhere
 * else — and the other forms say only what is their own: a plural box its
 * number. Until 0.404 that is all they lent, so a demonstrative beside
 * "sisters" stood as هاد rather than هدول. A form takes what it leaves
 * unsaid from the card's own word.
 *
 * **A pronoun on the end says nothing of the noun at all**, so its cell
 * reads the noun it is on the end of (`of`, else the card's own word)
 * outright. The editor writes a cell's boxes as "doesn't apply" and "a
 * thing", which is about the pronoun, not the sister — and 0.404, which
 * filled only what a cell left empty, let those stand: هاد أختي went on
 * being made from real cards until 0.406. What a cell says counts only
 * where its noun says nothing — the reading nounNumberOf already gives a
 * pronoun on the end its number.
 */
function withHost(card: WithSlots | null | undefined, form: WithSlots, value: Value, fields: string[]): Value {
  const forms = formsOf(card) as WithSlots[];
  if (!fields.length || form === forms[0]) return value;
  const cell = !!(text(form, "row") && text(form, "col"));
  const of = cell ? text(form, "of").trim() : "";
  /* On a card led by the word for a kind, the word for one speaks for the
     rest: عنب is masculine and عنبة is not, so nothing but its own endings
     is read off the general word. */
  const lead = isGeneral(forms[0]) && !(cell && !of) ? forms.find((f) => text(f, "number").trim() === "singular") : forms[0];
  const hosts = [of && forms.find((f) => text(f, "id") === of), lead].filter(
    (f): f is WithSlots => !!f && f !== form,
  );
  const own = value.grammar || {};
  const grammar: Record<string, string> = cell ? {} : { ...own };
  for (const host of hosts) {
    const said = valueOf(host, fields).grammar || {};
    for (const field of fields) if (!grammar[field] && said[field]) grammar[field] = said[field];
  }
  for (const field of fields) if (!grammar[field] && own[field]) grammar[field] = own[field];
  if (own.person) grammar.person = own.person;
  return Object.keys(grammar).length ? { ...value, grammar } : value;
}

/** The same, as the values alone — which is what a pool wants. */
export const valuesOf = (
  card: WithSlots | null | undefined,
  fields: string[] = [],
  lends?: (form: WithSlots) => boolean,
): Value[] => lentBy(card, fields, lends).map((lent) => lent.value);

/*
 * One form, as the words it lends — or a whole card, as its own word does.
 *
 * The first accepted answer rather than the field as written: a value card
 * may accept two spellings, and "كتاب / سفر" dropped whole into a sentence
 * is not a sentence. The first is the one the teacher wrote first.
 *
 * Handed a card, this is its own word: what a list shows and what a
 * sentence borrowed before any other form could. Handed a form, it is that
 * form — see lentBy, which is how a card lends all of them.
 */
export function valueOf(card: WithSlots | null | undefined, fields: string[] = []): Value {
  /* The words come off the card's own word, which since 0.138 is the first
     of its forms rather than the card itself. A plain form handed in here
     — a line of a dialog, a unit the scheduler is holding — is its own
     lead, so both kinds of caller read the same. The id stays the card's:
     what a hole is filled with is *this card*, and the ladder a value is
     gated on is looked up by it. */
  const word = leadOf(card) as WithSlots;
  const first = (field: string) => (splitAlternatives(text(word, field))[0] || "").trim();
  /* Which fields hold a grammatical value is the language table's answer
     and not this module's, so the names are passed in, exactly as
     answers.ts is handed the fields it may narrow against. Read off the
     card rather than off its first answer: a value card is one word with
     one set of values, and the flat fields are what every writer of one —
     the editor, an import, the server — actually sets. */
  const grammar: Record<string, string> = {};
  for (const field of fields) {
    const value = text(word, field).trim();
    if (value) grammar[field] = value;
  }
  /* And which person it is, where it is a pronoun the Pronouns screen
     wrote: the verb beside it takes that column by name — see personFor.
     Kept on the card rather than on a form, because a pronoun is one word
     and the column is a fact about the card. */
  const person = text(card, "person").trim();
  if (person) grammar.person = person;
  /* And, where it is a pronoun, the English it reads as with *to be*. */
  const readings = readingsOf(card, word);
  return {
    id: String((card && card.id) || ""),
    ar: first("ar"),
    en: first("en"),
    lat: first("lat"),
    ...(Object.keys(grammar).length ? { grammar } : {}),
    ...(Object.keys(readings).length ? { readings } : {}),
    ...(isProper(card) ? { proper: true } : {}),
    ...(keepsCapitals(card) || speaksAsCard(card, word) ? { keepsCase: true } : {}),
  };
}

/** The greatest number both divide by. */
const commonOf = (a: number, b: number): number => (b ? commonOf(b, a % b) : a);

/* The blank that is the other half of this one's pair. */
const pairedWith = (slot: string): string =>
  slot === "person-i" ? "person-you" : slot === "person-you" ? "person-i" : "";

/** How many different fillings these blanks make: the product of what each
    can take, with the two halves of a pair of people counted once. */
export const combosIn = (slots: string[], have: Record<string, unknown[]>): number =>
  slots.length
    ? slots.reduce((n, slot, i) => n * (slots.slice(0, i).includes(pairedWith(slot)) ? 1 : ((have && have[slot]) || []).length), 1)
    : 0;

/*
 * Which value each slot takes, this time round.
 *
 * Every slot moves each time (0.869): the first four sentences of a card
 * with four foods and three describing words change both. As an odometer,
 * where the second moved only once the first had come round, a student met
 * all four foods with one describing word, and learnt the card on those.
 *
 * One index shared by every slot is not enough: with two slots of three
 * values it shows three of the nine sentences. So each time the slots have
 * all come back to where they began together, the later one is pushed on by
 * one, and every combination is still reached before any is repeated.
 *
 * Nothing is drawn. `turn` is a count the caller keeps — how often this
 * exercise has been answered right, in the app — so the same count is the
 * same sentence, and a sentence that was missed is the one asked again.
 *
 * Null when any slot has nothing to fill it: a sentence with a hole in it
 * is not a question, and unmetNeeds keeps it from being asked at all.
 */
export function valuesForTurn(
  slots: string[],
  have: Record<string, Value[]>,
  turn = 0,
): Record<string, Value> | null {
  const at = Math.abs(Math.round(Number(turn) || 0));
  const out: Record<string, Value> = {};
  /* How many combinations the slots before this one make. */
  let before = 1;
  for (const slot of slots) {
    /* *I* and *you* are one choice: the second takes the other word of the
       pair the first took. See people.ts. */
    const other = pairedWith(slot);
    if (other && out[other]) {
      const same = ((have && have[slot]) || []).find((v) => v.id === out[other].id);
      if (!same) return null;
      out[slot] = same;
      continue;
    }
    /* A number blank over several stretches takes them in turn — see
       mixed. */
    const list = mixed(slot, (have && have[slot]) || []);
    if (!list.length) return null;
    const turned = at % (before * list.length);
    const together = (before * list.length) / commonOf(before, list.length);
    out[slot] = list[(turned + Math.floor(turned / together)) % list.length];
    before *= list.length;
  }
  return out;
}

/*
 * Which values a learner is far enough along to meet in a hole.
 *
 * A hole was filled from every card that could fill it, in the order they
 * were written, whatever the learner had met. So "I like {{word}}" walked
 * the whole vocabulary — including the nine words in ten that have not been
 * dealt yet, because new cards arrive ten at a time — and *English → script*
 * on it asked somebody to write a sentence containing a word they had never
 * seen. There is no answer to that question. It is not a hard question, it
 * is an unanswerable one, and the card it was really about was the frame.
 *
 * So a value is a **building block** — a card used inside another card —
 * and a building block stands in a hole only once the learner has cleared
 * it. The two kinds of value answer that differently, because only one of
 * them has a ladder of its own:
 *
 *   * **A value that is drilled** — an ordinary word, which is what fills
 *     `{{word}}` — is read through `cleared`: whether it has been up every
 *     level of its own ladder, in the form that will be shown. One bar
 *     for every question the sentence asks. It used to be "as far along
 *     as the question", which let a word answered once, and missed, stand
 *     in a sentence asking what it means; the sentence then tested the
 *     word rather than the frame around it.
 *
 *   * **A value that is not drilled** — Raphael, which is in the deck to be
 *     borrowed and is never dealt on its own — has no ladder and never
 *     will, so it can never be cleared. The frame is the only place it is
 *     ever met, so what is read instead is the frame's own record of
 *     having met it: a value may stand one level above the highest it has
 *     already been seen at, and no higher. It enters on the bottom level,
 *     where nothing is below it to have been seen at, and climbs with the
 *     card that teaches it.
 *
 * `cleared` comes back null for the second kind, which is how they are
 * told apart — the caller knows what is drilled and this module knows what
 * the rule is.
 */
export function valuesAt(
  list: Value[],
  slot: string,
  level: number,
  cleared: (value: Value) => boolean | null,
  met?: Record<string, number> | null,
): Value[] {
  return (list || []).filter((value) => {
    const done = cleared(value);
    if (done === null || done === undefined) return metAt(met, slot, value) >= level - 1;
    return done;
  });
}

/*
 * Where a frame records having met one of its values.
 *
 * By the value's id, falling back to its script for a value carrying none —
 * the words are what the learner saw, and a value with no id is one nothing
 * else can point at either. Slot-first so the same card standing in two
 * different holes of one sentence is two records, which it is: meeting
 * Raphael as the speaker is not meeting him as the person spoken to.
 */
export const metKeyOf = (slot: string, ref: string): string => `${slot}:${ref || ""}`;

/* A value as the thing that points at it — its id, or its script where it
   carries none. The same string fillForm writes into `filled`, which is
   what lets a question be recorded from what it was asked with rather than
   by working the values out a second time. */
export const refOf = (value: Value): string => (value && (value.id || value.ar)) || "";

export const metKey = (slot: string, value: Value): string => metKeyOf(slot, refOf(value));

/** The highest level this frame has been asked at with a value. */
export const metAt = (
  met: Record<string, number> | null | undefined,
  slot: string,
  value: Value,
): number => Math.max(0, Math.round(Number((met || {})[metKey(slot, value)]) || 0));

/*
 * The record, with one asking written into it.
 *
 * A high-water mark, never a log: the only question asked of it is "how far
 * has this value been seen", so a level below one already recorded changes
 * nothing. That is also what makes it safe on two devices — max is the same
 * answer whichever order the two arrive in, which is the one thing sync
 * asks of anything it merges.
 *
 * Comes back **null** where nothing moved, which is the answer on every
 * card that leaves no hole — the overwhelming majority. Null rather than
 * the record it was given, because a form with no record has none to give
 * back, and returning a fresh empty object for it had every card in the
 * document start carrying an empty one the first time it was answered.
 */
export function noteMet(
  met: Record<string, number> | null | undefined,
  filled: Record<string, string> | null | undefined,
  level: number,
  keep: (ref: string) => boolean = () => true,
): Record<string, number> | null {
  const had = met || {};
  const at = Math.max(0, Math.round(Number(level) || 0));
  let out: Record<string, number> | null = null;
  for (const [slot, ref] of Object.entries(filled || {})) {
    if (!ref || !keep(ref)) continue;
    const key = metKeyOf(slot, ref);
    if ((Number(had[key]) || 0) >= at) continue;
    if (!out) out = { ...had };
    out[key] = at;
  }
  return out;
}

/* Two records of the same thing, from two devices. Max per key, for the
   reason noteMet is a high-water mark: it is the same answer whichever
   order they arrive in, and running it twice changes nothing. */
export function mergeMet(
  a: Record<string, number> | null | undefined,
  b: Record<string, number> | null | undefined,
): Record<string, number> | undefined {
  if (!a && !b) return undefined;
  const out: Record<string, number> = { ...(a || {}) };
  for (const [key, level] of Object.entries(b || {})) {
    const n = Math.max(0, Math.round(Number(level) || 0));
    if (n > (out[key] || 0)) out[key] = n;
  }
  return Object.keys(out).length ? out : undefined;
}

/* One string, with its holes filled. A slot nobody offered a value for is
   left standing rather than blanked: the caller is meant to have checked,
   and a visible {{name}} is a bug report where a silent gap is a mystery.

   The English of a blank that reads its value some other way — a pronoun
   in `{{pronoun-is}}` — is that reading rather than the plain English;
   the script and the transliteration are the word as it is. */
export function fillText(
  value: string | null | undefined,
  values: Record<string, Value>,
  field = "ar",
  cased = true,
  /** Whose wish each verb blank reads `{{verb-to}}` against — see
      CardForm.wish. */
  wish: Record<string, string> = {},
): string {
  return withoutSwallowed(String(value || ""), values).replace(SLOT, (whole, name, at: number, all: string) => {
    const slot = String(name).toLowerCase();
    const base = values && !values[slot] ? verbBlankOf(slot, Object.keys(values)) : "";
    const took = values && values[base || slot];
    if (!took) return whole;
    const read = base
      ? field === "en" ? verbReading(took, slot.slice(base.length + 1), (wish || {})[base] || "") : ""
      : field === "en" && took.readings ? took.readings[slot] : "";
    const own = (took as unknown as Record<string, string>)[field];
    /* A verb's form may mean two things (0.891), and stands in a sentence
       as the first, as a word's meanings do — see valueOf. */
    const raw = field === "en" ? splitAlternatives(read || own).find(Boolean) || own : read || own;
    /* "you (f)" reads "you" in a sentence shown, and the line under it
       says to whom (0.851). As written — `cased` off, which is what a
       sentence's review fingerprint is taken from — it keeps its note, so
       nothing a teacher approved before has to be approved again. */
    const word = cased && field === "en" && raw && saysPerson(took) ? raw.replace(PERSON_NOTE, "") : raw;
    if (word === undefined || word === "") return whole;
    if (!cased || field === "lat") return word;
    const start = startsSentence(all.slice(0, at));
    return field === "en" ? fitEnglish(word, start, !!took.proper, !!took.keepsCase) : fitCase(word, start, !!took.proper);
  });
}

/*
 * Whether a word standing in one of this string's blanks has nothing to
 * say in this field — a number nobody wrote a transliteration for, a name
 * with no English.
 *
 * Such a sentence has no line in that field, rather than a line with the
 * blank's name standing in it, and rather than not being a sentence: the
 * Arabic is whole, and a transliteration with a hole in it would be read
 * as the whole. A blank nothing was offered for at all is not this — that
 * is left standing, as fillText says. The script is never asked: a value
 * with nothing in its script is not a value.
 */
function wants(written: string, values: Record<string, Value>, field: string): boolean {
  for (const m of withoutSwallowed(written, values).matchAll(SLOT)) {
    const slot = m[1].toLowerCase();
    const took = values && values[slot];
    if (!took) continue;
    const read = field === "en" && took.readings ? took.readings[slot] : "";
    const word = read || (took as unknown as Record<string, string>)[field];
    if (!String(word || "").trim()) return true;
  }
  return false;
}

/** The fields a form writes that these values leave it without — see
    `wants`. What practice reads to keep a question that asks for one of
    them away from this filling. */
export function fieldsLost(form: WithSlots | null | undefined, values: Record<string, Value> | null): string[] {
  if (!values) return [];
  return ["en", "lat"].filter((field) => {
    const written = text(form, field);
    return !!written && wants(written, values, field);
  });
}

/* A string with every blank another one has said already taken out of
   it, with the space before it — see `swallows`. */
function withoutSwallowed(written: string, values: Record<string, Value>): string {
  let out = written;
  for (const [slot, value] of Object.entries(values || {})) {
    if (!value || !value.swallows) continue;
    out = out.replace(new RegExp(`(\\{\\{\\s*${slot}\\s*\\}\\})\\s*\\{\\{\\s*${value.swallows}\\s*\\}\\}`, "gi"), "$1");
  }
  return out;
}

/*
 * The English of a sentence whose blank reads more than one way.
 *
 * تعبان اليوم is *I am tired today*, *you are tired today* and *he is
 * tired today* at once — see ADJECTIVE_IS_SLOT — so the value standing in
 * `{{adjective-is}}` carries all three as alternatives. Dropped into the
 * frame whole they would read "I am tired / you are tired / he is tired
 * today", which splits into two half-sentences and one whole one. So each
 * alternative is put into the whole sentence, and the sentences are what
 * are joined: "I am tired today / You are tired today / He is tired today",
 * which every reader of a meaning already splits correctly.
 *
 * A sentence no blank of which reads more than one way is filled exactly
 * as fillText always filled it.
 */
function fillEnglish(written: string, values: Record<string, Value>, cased: boolean, wish: Record<string, string> = {}): string {
  const several = Object.keys(values).filter((slot) => {
    const read = values[slot] && values[slot].readings ? values[slot].readings![slot] : "";
    return splitAlternatives(read).filter(Boolean).length > 1;
  });
  if (!several.length) return fillText(written, values, "en", cased, wish);
  let each: Record<string, Value>[] = [values];
  for (const slot of several) {
    each = each.flatMap((vs) =>
      splitAlternatives(vs[slot].readings![slot]).filter(Boolean).map((one) => ({
        ...vs,
        [slot]: { ...vs[slot], readings: { ...vs[slot].readings, [slot]: one } },
      })),
    );
  }
  const out: string[] = [];
  for (const frame of splitAlternatives(written).filter(Boolean)) {
    for (const vs of each) {
      const said = fillText(frame, vs, "en", cased, wish);
      if (!out.includes(said)) out.push(said);
    }
  }
  return out.join(ALT_SEP);
}

/* The kinds of word that are names, and keep their capital mid-sentence:
   a person, a place, and the retired Name that meant either — which a
   card written before subtypes said by filling `{{name}}` by hand, as it
   said a person or a place by filling theirs (see subtype-tags.ts, which
   folds such a tag into the subtype). */
const PROPER_KINDS = ["person", "place", "name"];
const isProper = (card: WithSlots | null | undefined): boolean =>
  PROPER_KINDS.includes(text(card, "category").trim().toLowerCase()) ||
  fillNames(card).some((n) => PROPER_KINDS.includes(n));

/* Whether the teacher ticked "keeps its capital letters": the English is
   written the way English always writes it, so a sentence leaves it be.
   See Card.capitals. */
const keepsCapitals = (card: WithSlots | null | undefined): boolean => !!card && card.capitals === true;

/*
 * The columns of a verb table that are *I* — the speaker, a man or a
 * woman — by the ids every language's table gives them (see
 * SUBJECT_PERSONS and its kin in languages.ts; a test holds the two
 * together, since this module imports no language).
 *
 * A form under one of them keeps its capitals in a sentence's English:
 * "Yesterday I ate", never "i ate". It goes by where the teacher typed the
 * form, not by what they typed, so it is no list of words: as the owner
 * set it, a verb takes no tick, and its *I* is right without one.
 */
export const SPEAKER_COLUMNS: ReadonlySet<string> = new Set(["i", "i-f"]);
export const speaks = (form: WithSlots | null | undefined): boolean =>
  SPEAKER_COLUMNS.has(text(form, "col").trim());
/* And the pronoun the Pronouns screen wrote for that column — أنا, *I* —
   which is the same column named on the card rather than on a form. */
const speaksAsCard = (card: WithSlots | null | undefined, form: WithSlots | null | undefined): boolean =>
  speaks(form) || SPEAKER_COLUMNS.has(text(card, "person").trim());

/* Whether a blank written after `before` opens a sentence: nothing but
   space and opening marks since the start, or since a full stop, a
   question or an exclamation — or since the start of the answer it is in,
   each answer being a sentence of its own (see ALT_SEP). A slash is only
   a slash. */
const startsSentence = (before: string): boolean => {
  const cut = before.lastIndexOf(ALT_SEP);
  const own = cut < 0 ? before : before.slice(cut + ALT_SEP.length);
  const rest = own.replace(/[\s"'“‘«¿¡([\-–—]+$/u, "");
  return rest === "" || /[.!?]$/.test(rest);
};

const hasCase = (ch: string): boolean => ch.toUpperCase() !== ch.toLowerCase();

/*
 * A word's first letter, fitted to where it stands: a capital at the
 * start of a sentence, and small anywhere else unless it is a name.
 *
 * Only in a script that has capitals — Arabic and Hebrew letters have no
 * case, so this changes nothing there, which is what confines it to the
 * languages written in Latin letters. A word whose second letter is a
 * capital too is an abbreviation and keeps its capitals: TV is not tV.
 */
export function fitCase(word: string, start: boolean, proper: boolean): string {
  const [first, ...rest] = Array.from(word);
  if (!first || !hasCase(first)) return word;
  if (start) return first.toUpperCase() + rest.join("");
  if (proper) return word;
  const next = rest[0] || "";
  if (next && hasCase(next) && next === next.toUpperCase()) return word;
  return first.toLowerCase() + rest.join("");
}

/*
 * The English of a blank, cased the way English is written rather than
 * the way the teacher happened to type it.
 *
 * A card's meaning is written to be read on its own — "Coffee", "Big
 * house" — and was dropped into a sentence as it stood, which is how a
 * question came to say "I like Coffee". So, as the owner set it: a person
 * or a place keeps a capital wherever it stands; anything else has one at
 * the start of a sentence and none in the middle of it, in every word it
 * brings, not only its first — "Big house" is "a big house".
 *
 * Kept as written all the same: an abbreviation (TV), which fitCase
 * knows by its second letter being a capital too; and an English the
 * teacher marked as keeping its capitals — Monday, English, on Monday —
 * or a verb's form under *I* (see keepsCase). Those are raised at the
 * start of a sentence and left exactly as written everywhere else.
 *
 * Until 0.411 a list of words did that job — I, the days, the months, a
 * few language names — and missed every word nobody had thought of. The
 * owner had it taken out: the teacher knows which of their words English
 * capitalises, and says so with the tick. The cards the list used to
 * catch were ticked once, by the app (see capitals.ts).
 */
export function fitEnglish(phrase: string, start: boolean, proper: boolean, keep = false): string {
  let first = true;
  return phrase.replace(/[\p{L}\p{M}'’]+/gu, (word) => {
    const lead = first;
    first = false;
    if (keep) return lead && start ? fitCase(word, true, false) : word;
    /* A name keeps the rest of itself as written: the Gulf of Aqaba. */
    if (proper) return lead ? fitCase(word, true, false) : word;
    return fitCase(word, lead && start, false);
  });
}

/*
 * A meaning shown on its own, with the capital it would have opening a
 * sentence: "book" on a tile reads "Book".
 *
 * For the screen only. What is stored stays as the teacher wrote it, and
 * so does what an answer is marked against, so this cannot move a
 * sentence's review fingerprint or turn a right answer wrong. Each of the
 * ways a card is said gets its own capital — "Office · Desk", one to a box
 * and a dot between them on the screen — because each is read as a
 * meaning of its own. A word whose second letter is a
 * capital too is left as it is (iPhone, eBay), as is a meaning opening
 * with a blank or a figure, which has no first letter to raise.
 */
export function asMeaning(said: string | null | undefined): string {
  return String(said ?? "")
    .split(ALT_SEP)
    .map((one) =>
      one.replace(/^([\s"'“‘«¿¡([]*)(\p{L})(\p{L}?)/u, (whole, open: string, first: string, next: string) =>
        next && next === next.toUpperCase() && next !== next.toLowerCase()
          ? whole
          : open + first.toUpperCase() + next,
      ),
    )
    .filter((one) => one.trim())
    .join(SHOWN_SEP);
}

/*
 * The form, as the question asks it.
 *
 * Every field filled from the same values, which is the whole point: the
 * prompt says Raphael, the answer expects Raphael, and the screen after it
 * says Raphael. `filled` rides along so a caller can tell a question that
 * was filled from one that never had a hole — the editor's preview reads
 * it, and so does anything that must not offer to record this.
 */
/**
 * What a cell of a table carries into a sentence for the three words to
 * be made from — its column, and its verb as English says it bare — or
 * nothing for a form that is no cell. See verbReading.
 */
export function cellEnglish(
  card: WithSlots | null | undefined,
  form: WithSlots | null | undefined,
): { col?: string; plain?: string } {
  const col = text(form, "col").trim();
  if (!col || !text(form, "row").trim()) return {};
  const plain = verbPlain(text(card, "name"));
  return plain ? { col, plain } : { col };
}

/* Whose wish each of a form's verb blanks reads against — see
   CardForm.wish. Names lowered, as every blank's is. */
function wishOf(form: WithSlots | null | undefined): Record<string, string> {
  const said = form ? form.wish : null;
  const out: Record<string, string> = {};
  if (!said || typeof said !== "object" || Array.isArray(said)) return out;
  for (const [k, v] of Object.entries(said as Record<string, unknown>)) {
    if (typeof v === "string" && v.trim()) out[k.toLowerCase()] = v.trim();
  }
  return out;
}

/* A number out of a number system, with its commas for the screen — see
   grouped. Only those: a year a teacher wrote on a card stays as written. */
function commaed(values: Record<string, Value>): Record<string, Value> {
  return Object.fromEntries(Object.entries(values).map(([k, v]) =>
    v && v.en && String(v.id || "").startsWith("sys:") ? [k, { ...v, en: grouped(v.en) }] : [k, v]));
}

export function fillForm<T extends WithSlots>(
  form: T,
  held: Record<string, Value> | null,
  /** False for the words as written, with no capital fitted and no comma
      put into a number — what a sentence's review fingerprint is taken
      from. See sentenceKey. */
  cased = true,
): T {
  if (!held) return form;
  const values = cased ? commaed(held) : held;
  const out: Record<string, unknown> = { ...form };
  for (const field of FILLED_FIELDS) {
    const written = text(form, field);
    if (!written) continue;
    if (field !== "ar" && wants(written, values, field)) {
      out[field] = "";
      continue;
    }
    out[field] = field === "en" ? fillEnglish(written, values, cased, wishOf(form)) : fillText(written, values, field, cased);
  }
  /* The answers array is written from `ar` and would otherwise still hold
     the frame — see answersOf, which prefers it where the two agree. Filled
     the same way, from the same values, so they cannot disagree. */
  if (Array.isArray(form.answers)) {
    out.answers = (form.answers as Record<string, unknown>[]).map((a) => ({
      ...a,
      text: fillText(typeof a.text === "string" ? a.text : "", values, "ar", cased),
      lat: typeof a.lat === "string" && wants(a.lat, values, "lat") ? "" : fillText(typeof a.lat === "string" ? a.lat : "", values, "lat", cased),
    }));
  }
  out.filled = Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.id || v.ar]));
  /* And what a blank's value said it was, where its English could not —
     read by the screen that names the words in a sentence's blanks. */
  const tags = Object.entries(values).filter(([, v]) => v && v.tag);
  if (tags.length) out.tags = Object.fromEntries(tags.map(([k, v]) => [k, v.tag]));
  /* And who it is said by, to or about, where the English cannot say —
     the line under the sentence (0.851). Only for the blanks the English
     actually uses. */
  const english = text(form, "en");
  const used = new Set([...english.matchAll(SLOT)].map((m) => {
    const slot = m[1].toLowerCase();
    return values[slot] ? slot : verbBlankOf(slot, Object.keys(values)) || slot;
  }));
  const said = [...new Set(Object.entries(values).filter(([k]) => !english || used.has(k) || isPeopleSlot(k)).map(([, v]) => saidOf(v)).filter(Boolean))];
  if (said.length) out.said = said;
  return out as T;
}
