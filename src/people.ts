/*
 * The people a sentence is between (0.925), in a language whose words for
 * *I* and *you* are chosen for the two of them.
 *
 * Vietnamese has no one word for *I*: a younger person says *em* to a man
 * a little older and calls him *anh*, and he says *anh* back. So *I* and
 * *you* are one choice, not two, and that choice — a pair — is what a
 * teacher writes once on the People screen and a sentence is filled with:
 *
 *     ar:  {{person-i}} cảm ơn {{person-you}}
 *     en:  I thank you
 *
 * Each row of the screen is an ordinary card of the Pronoun kind whose
 * `person` says which row it is, exactly as an Arabic pronoun's says which
 * column — so it goes in a module, is recorded, practised, synced and
 * backed up with nothing new underneath. A pair is one form holding both
 * words, "em · anh": it is learnt as a pair, recorded a word at a time (see
 * wordClipsOf), and lent to a sentence as two values with the one id, which is what keeps the two
 * blanks of a sentence talking about the same two people.
 *
 * The English of such a sentence is written plainly — *I thank you* — since
 * English does not change; which pair it is, the line under the question
 * says ("Said to a man a little older").
 *
 * What a row fills is read off its id, so that variables.ts and the server
 * need no language to answer it. What a row says is the language's table.
 *
 * Pure, and imports nothing that knows a language.
 */

export type PeopleKind = "pair" | "he" | "she" | "both" | "we" | "us" | "they";
export type Speaker = "m" | "f";

export interface PeopleRow {
  /** The card's `person`: "pp-pair-em-anh". Its second part is its kind. */
  id: string;
  /** When it opens, first to last. A step waits for the one before it. */
  step: number;
  /** The usual word, or the two of a pair with PAIR_SEP between: never put
      in a teacher's boxes (0.929), only among the other tiles of "Who says
      what?", and what `also` is about. */
  ar: string;
  /** Whom a pair is said to, or what *he* or *she* is: "a man a little
      older", "a little older than you". */
  to: string;
  /** The same where the learner is not the one speaking: "his child". */
  theirs?: string;
  /** A pair only one of the two can say: *anh* for "I" is a man's word. */
  by?: Speaker;
  /** Whether the one a pair is said to is a man or a woman, where the word
      for *you* says so (0.965): a name of theirs has to fit it. */
  hearer?: Speaker;
  /** The line under a question, where `to` does not make it. */
  line?: string;
  /** Words some speakers would say here too: never put beside the right two
      as a wrong answer. */
  also?: string[];
  /** Two people of an age, who say the same words to each other: *tôi* and
      *bạn* both ways. Every other pair is answered with its words swapped. */
  mutual?: boolean;
}

/** Between the two words of a pair, on its card and on the screen. */
export const PAIR_SEP = " \u00b7 ";

export const PEOPLE_PREFIX = "pp-";
/** The start of a pair a teacher added, before who says it. */
const OWN_PAIR = "pp-pair-x-";

/* Each blank, what it reads as where a teacher sees it, and which kinds of
   row fill it. */
const SLOTS: { slot: string; label: string; en: string; kinds: PeopleKind[]; note: string }[] = [
  { slot: "person-i", label: "I", en: "I", kinds: ["pair"], note: "the word for \u201cI\u201d or \u201cme\u201d, for each pair of people" },
  { slot: "person-you", label: "you", en: "you", kinds: ["pair"], note: "the word for \u201cyou\u201d, for each pair of people" },
  { slot: "person-he", label: "he", en: "he", kinds: ["he", "both"], note: "\u201che\u201d or \u201chim\u201d, at each age" },
  { slot: "person-she", label: "she", en: "she", kinds: ["she", "both"], note: "\u201cshe\u201d or \u201cher\u201d, at each age" },
  { slot: "person-us", label: "we, and you too", en: "we", kinds: ["us"], note: "\u201cwe\u201d, with the person spoken to" },
  { slot: "person-we", label: "we, but not you", en: "we", kinds: ["we"], note: "\u201cwe\u201d, without the person spoken to" },
  { slot: "person-they", label: "they", en: "they", kinds: ["they"], note: "\u201cthey\u201d or \u201cthem\u201d" },
];

export const PEOPLE_SLOTS: string[] = SLOTS.map((s) => s.slot);
export const isPeopleSlot = (name: string): boolean => PEOPLE_SLOTS.includes(name);
/** What a teacher sees on the blank: "I", "you". Nothing for any other. */
export const peopleSlotLabel = (name: string): string => (SLOTS.find((s) => s.slot === name) || { label: "" }).label;
/** The blanks as the sheet for putting one in offers them. */
export const peopleSlots = (): { slot: string; label: string; note: string }[] => SLOTS.map(({ slot, label, note }) => ({ slot, label, note }));

type Held = Record<string, unknown> | null | undefined;
const personId = (card: Held): string => String((card && card.person) || "");

/** Whether a card is a row of the People screen. */
export const isPeopleCard = (card: Held): boolean =>
  !!card && String(card.category || "") === "pronoun" && personId(card).startsWith(PEOPLE_PREFIX);

export const kindOfRow = (id: string): PeopleKind | "" => {
  const kind = String(id || "").startsWith(PEOPLE_PREFIX) ? id.slice(PEOPLE_PREFIX.length).split("-")[0] : "";
  return (["pair", "he", "she", "both", "we", "us", "they"] as string[]).includes(kind) ? (kind as PeopleKind) : "";
};
export const isPairCard = (card: Held): boolean => isPeopleCard(card) && kindOfRow(personId(card)) === "pair";

/** Whether a blank is *I* or *you*: one of the two of a conversation. */
export const isCoupleSlot = (name: string): boolean => name === "person-i" || name === "person-you";

/** The blanks one row fills, off its id. */
export const peopleSlotsOf = (card: Held): string[] => {
  if (!isPeopleCard(card)) return [];
  const kind = kindOfRow(personId(card));
  return SLOTS.filter((s) => (s.kinds as string[]).includes(kind)).map((s) => s.slot);
};

/** The two words of a pair, or the one word of any other row. */
export const wordsOfPair = (ar: string): { i: string; you: string } => {
  const [i = "", you = ""] = String(ar || "").split("\u00b7").map((x) => x.trim());
  return { i, you };
};
export const pairOf = (i: string, you: string): string => `${i.trim()}${PAIR_SEP}${you.trim()}`;

/*
 * A pair is recorded one word at a time, and a word once for every pair that
 * has it (0.964): *em* in "em · anh" is the *em* of "em · chị". Each card
 * holds its own copy of its two words' recordings, so a student with one
 * group in a module hears it whole without the others; what keeps the copies
 * the same is whoever writes one — the People screen, and the server where a
 * word is recorded from a list. Recordings are kept by what is in them, so a
 * copy is a name and no more sound.
 *
 * A pair recorded before, both words in one go, still has that in `clips`,
 * and it is what plays until both its words have their own.
 */
export type PairSide = "i" | "you";
export const PAIR_SIDES: PairSide[] = ["i", "you"];
export interface WordSound { clips: string[]; slowClips: string[] }

const hashes = (v: unknown): string[] => (Array.isArray(v) ? v.filter((h): h is string => typeof h === "string" && !!h) : []);
/** The recordings of each word of a pair, whatever the form holds. */
export function wordClipsOf(form: unknown): Record<PairSide, WordSound> {
  const held = ((form as Held) || {}).wordClips as Record<string, Record<string, unknown>> | undefined;
  const of = (side: PairSide): WordSound => ({ clips: hashes(held && held[side] && held[side].clips), slowClips: hashes(held && held[side] && held[side].slowClips) });
  return { i: of("i"), you: of("you") };
}
/** All of them, for whatever asks which recordings a form names. */
export const wordClipsIn = (form: unknown): string[] =>
  !form || !(form as Record<string, unknown>).wordClips ? [] : PAIR_SIDES.flatMap((s) => { const w = wordClipsOf(form)[s]; return [...w.clips, ...w.slowClips]; });
/** What plays for a pair, one word after the other: each word's takes, or
    null until both have one. A word said only slowly is played slowly. */
export function pairSeq(form: unknown): string[][] | null {
  const seq = PAIR_SIDES.map((s) => wordClipsOf(form)[s]).map((w) => (w.clips.length ? w.clips : w.slowClips));
  return seq.every((takes) => takes.length) ? seq : null;
}
/** One word, however it was typed: what makes two boxes the same word. */
export const wordKey = (word: string): string => String(word || "").trim().normalize("NFC").toLocaleLowerCase();

/* A pair of the teacher's own: anyone's, a man's or a woman's to say, the
   group it was added to (0.928; one from before says none and is in the
   last), and whom it is said to in the teacher's words, which is the
   card's name. */
export const ownPairId = (by: Speaker | "", seed: string, step?: number): string =>
  `${OWN_PAIR}${by || "x"}${(PEOPLE_GROUPS[(step || 0) - 1] || { key: "" }).key}-${seed}`.slice(0, 24);
export const isOwnPair = (id: string): boolean => String(id || "").startsWith(OWN_PAIR);

/** The last step, which a teacher's own pair joins where it names none. */
export const lastStep = (rows: PeopleRow[]): number => Math.max(1, ...rows.map((r) => r.step));

/** The table's row for a card, or the one its own fields make. */
export function peopleRowOf(card: Held, rows: PeopleRow[] | undefined): PeopleRow | null {
  if (!isPeopleCard(card)) return null;
  const id = personId(card);
  const known = (rows || []).find((r) => r.id === id);
  if (known) return known;
  if (!isOwnPair(id)) return null;
  const [by = "", at = ""] = id.slice(OWN_PAIR.length).split("-")[0];
  return {
    id,
    step: PEOPLE_GROUPS.findIndex((g) => g.key === (KEY_BEFORE[at] || at)) + 1 || lastStep(rows || []),
    ar: "",
    to: String((card && card.name) || "").trim() || "someone",
    ...(by === "m" || by === "f" ? { by } : {}),
  };
}

const SPEAKER: Record<Speaker, string> = { m: "a man", f: "a woman" };

/** The line under a question that says who is meant (the owner's 3b, 8a
    and 9a). `slot` tells *he* from *she* where one word is both. */
export function peopleLine(row: PeopleRow, slot: string): string {
  if (row.line) return row.line;
  const kind = kindOfRow(row.id);
  if (kind === "pair") return row.by ? `Said by ${SPEAKER[row.by]} to ${row.theirs || row.to}` : `Said to ${row.to}`;
  if (kind === "he" || kind === "she" || kind === "both") return `${slot === "person-she" ? "She" : "He"} is ${row.to}`;
  return "";
}

/** What the teacher's screen calls a row: "To a man a little older". */
export function peopleLabel(row: PeopleRow): string {
  const said = kindOfRow(row.id) === "pair"
    ? row.by ? `${SPEAKER[row.by]}, to ${row.theirs || row.to}` : `to ${row.to}`
    : peopleEnglish(row);
  return said.charAt(0).toUpperCase() + said.slice(1);
}

/** The English on a row's card. */
export function peopleEnglish(row: PeopleRow): string {
  const kind = kindOfRow(row.id);
  if (kind === "pair") return row.by ? `I and you: ${SPEAKER[row.by]} to ${row.theirs || row.to}` : `I and you: to ${row.to}`;
  if (kind === "both") return `he or she: ${row.to}`;
  if (kind === "he" || kind === "she") return `${kind}: ${row.to}`;
  return row.to;
}

/** What "Who says what?" puts up. A learner who says a pair themselves is
    told it is them; the other pair is somebody else's. */
export function peopleScene(row: PeopleRow, self: Speaker | ""): string {
  return !row.by || row.by === self
    ? `You are talking to ${row.to}.`
    : `${row.by === "m" ? "A man" : "A woman"} is talking to ${row.theirs || row.to}.`;
}

/** What stands in a blank for one row. */
export interface PeopleValue { ar: string; en: string; said: string; step: number; by?: Speaker; sex?: Speaker }
export function peopleValue(card: Held, ar: string, slot: string, rows: PeopleRow[] | undefined): PeopleValue | null {
  const row = peopleRowOf(card, rows);
  if (!row || !peopleSlotsOf(card).includes(slot)) return null;
  const pair = kindOfRow(row.id) === "pair" ? wordsOfPair(ar) : null;
  if (pair && (!pair.i || !pair.you)) return null;
  const word = pair ? (slot === "person-i" ? pair.i : pair.you) : String(ar || "").trim();
  if (!word) return null;
  const kind = kindOfRow(row.id);
  const sex: Speaker | undefined = slot === "person-i" ? row.by : slot === "person-you" ? row.hearer
    : kind === "he" || slot === "person-he" ? "m" : kind === "she" || slot === "person-she" ? "f" : undefined;
  return {
    ar: word,
    en: (SLOTS.find((s) => s.slot === slot) as { en: string }).en,
    said: peopleLine(row, slot),
    step: row.step,
    ...(row.by ? { by: row.by } : {}),
    ...(sex ? { sex } : {}),
  };
}

/** The blanks whose person a name in the same sentence can belong to, and
    how the editor says it is theirs. */
export const NAMED_BY: { slot: string; whose: string }[] = [
  { slot: "person-i", whose: "The speaker\u2019s" },
  { slot: "person-you", whose: "The listener\u2019s" },
  { slot: "person-he", whose: "His" },
  { slot: "person-she", whose: "Hers" },
];

/** Whether a learner says this themselves (the owner's 4a): everything
    until they have said which words are theirs. */
export const saidBySelf = (v: { by?: Speaker }, self: Speaker | ""): boolean => !v.by || !self || v.by === self;

/** Whether a row is switched off, its words cleared by the teacher (or
    unticked, before 0.961): kept, with its recordings and progress,
    and neither asked nor lent. */
export const isPersonOff = (card: Held): boolean => {
  if (!isPeopleCard(card)) return false;
  const lead = (Array.isArray((card as any).forms) && (card as any).forms[0]) || card;
  return (lead as any).ask === false && (lead as any).lend === false;
};

/** What a pair is asked, and what every other row is. A pair has two words
    and no one meaning to type; and *he* for a man a little older is not
    something English can be asked to type either. */
export const PAIR_TYPES = ["ar2pick", "whosays"];
export const PERSON_TYPES = ["ar2pick", "en2pick", "en2ar", "rec2ar"];
export const peopleMayAsk = (card: Held, type: string): boolean =>
  !isPeopleCard(card) ? type !== "whosays" : (isPairCard(card) ? PAIR_TYPES : PERSON_TYPES).includes(type);

/**
 * The tiles of "Who says what?": the pair's own two words, then others from
 * the learner's pairs. A pair that could be said to the same person by the
 * same speaker would be a second right answer: each row's scene is its own,
 * and the words a speaker might fairly say there as well (`also`) are left
 * out. Where the others start from differs by pair and by turn, or every
 * question would stand among the same four.
 */
export function whoTiles(ar: string, others: string[], turn: number, also: string[] = [], wanted = 6): string[] {
  const { i, you } = wordsOfPair(ar);
  const words = [...new Set([i, you])].filter(Boolean);
  const pool = [...new Set(others.flatMap((o) => Object.values(wordsOfPair(o))))].filter((w) => w && !words.includes(w) && !also.includes(w));
  const from = [...ar].reduce((sum, c) => sum + (c.codePointAt(0) || 0), 0) + turn * (wanted - 2);
  for (let n = 0; n < pool.length && words.length < wanted; n++) words.push(pool[(from + n) % pool.length]);
  /* In the alphabet's order, so where a tile stands says nothing. */
  return words.sort((a, b) => a.localeCompare(b, "vi"));
}

/**
 * The steps of the ladder, each a group with a page of its own, put in a
 * module by itself (0.928): the pairs by the age of who is spoken to, with
 * *we* and *they* early, since they need no other word, and *he* and *she*
 * once the words they are made of are met (0.929, the owner's order).
 *
 * `key` is what a teacher's own pair keeps of its group, so that a group
 * can move without taking the pairs in another with it.
 */
export const PEOPLE_GROUPS: { key: string; name: string }[] = [
  { key: "o", name: "Your own age" },
  { key: "n", name: "A little older or younger" },
  { key: "w", name: "We and they" },
  { key: "p", name: "Your parents\u2019 age" },
  { key: "g", name: "Your grandparents\u2019 age" },
  { key: "h", name: "He and she" },
  { key: "f", name: "Family and close friends" },
];
/* 0.928 kept the group's number, of the five there were. */
const KEY_BEFORE: Record<string, string> = { 1: "o", 2: "n", 3: "p", 4: "g", 5: "f" };
export const peopleStepName = (step: number): string => (PEOPLE_GROUPS[step - 1] || { name: "Others" }).name;
/** A group as a module's lists name it, beside "Numbers 0 to 10". */
export const peopleGroupName = (step: number): string => `People \u00b7 ${peopleStepName(step)}`;
/** Which group a card is in. A row the language no longer has is with the last. */
export const peopleStepOf = (card: Held, rows: PeopleRow[] | undefined): number =>
  (peopleRowOf(card, rows) || { step: lastStep(rows || []) }).step;
