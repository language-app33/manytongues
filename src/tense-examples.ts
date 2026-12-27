/*
 * The examples a verb's present, past and command are practised in (0.872).
 *
 * A form of a verb is learnt by saying it about somebody: هي بتكتب رسالة,
 * *she writes a letter*. The subjunctive always had that (see examples.ts);
 * the other tenses were asked only as words, and met in a sentence once the
 * whole tense was finished. So a verb card may carry up to three examples a
 * tense, written once for one person and asked of every person:
 *
 *     ar   {{pronoun}} {{verb}} رسالة
 *     en   {{verb-who}} {{verb}} a letter
 *
 * Three things differ from the subjunctive's. The person is always written:
 * the pronoun comes from the space's Pronouns screen, and where the teacher
 * left it out it goes in before the verb. The verb's English is the table's
 * own for each person, since these rows have one. And beside the verb there
 * may be one more blank, for a thing or a place, filled from words the
 * learner knows.
 *
 * A command names nobody — *you write a letter!* is not how it is said — so
 * its script has no pronoun, and its English says whom it is said to in
 * front: *You (f): write a letter!*
 *
 * Every one is optional: a tense with none is practised as it always was.
 *
 * Pure, and told the table and the pronouns rather than asking for them.
 */
import type { Form, TenseExample, VerbPerson, VerbSpec } from "./types.ts";
import type { ExampleSentence, Read } from "./examples.ts";
import { MAX_EXAMPLES, blankExample, colsOf, pronounsIn, spansOf, spellingsOf, spelt, swap, whoList } from "./examples.ts";
import { VERB_SLOT, cellsOf, colOf, personsOf, rowOf, tensesOf } from "./verbs.ts";
import {
  ADJECTIVE_SLOT, DEMONSTRATIVE_SLOT, PRONOUN_SLOT, RESERVED_READINGS, WORD_SLOT, personEnglish, slotName, slotsIn,
} from "./variables.ts";
import { splitAlternatives } from "./answers.ts";
import { verbAfterSubject } from "./subject-english.ts";

/** The row whose forms are said to somebody rather than about somebody. */
export const COMMAND_ROW = "command";

/** A pronoun as an example writes it. */
export interface PronounWord { ar: string; lat: string }
/** The space's pronouns, by the column of the verb table each is. */
export type PronounWords = Record<string, PronounWord>;

const str = (x: unknown): string => (typeof x === "string" ? x.trim() : "");
const first = (x: unknown): string => (splitAlternatives(str(x))[0] || "").trim();

/** The rows of a table that take these examples: every one that is not
    practised in the subjunctive's, on a table whose tenses are practised
    as a whole. */
export const tenseExampleRows = (spec: VerbSpec | null | undefined): string[] =>
  spec && (spec.practices || []).length ? tensesOf(spec).filter((t) => !t.examples).map((t) => t.id) : [];

/**
 * A card's examples of its tenses as stored: trimmed, the blank ones and
 * those of no row dropped, at most three a row. Anything else reads as none.
 */
export function tenseExamplesOf(card: unknown): TenseExample[] {
  const said = card && typeof card === "object" ? (card as Record<string, unknown>).tenseExamples : null;
  if (!Array.isArray(said)) return [];
  const count: Record<string, number> = {};
  const out: TenseExample[] = [];
  for (const one of said) {
    if (!one || typeof one !== "object" || blankExample(one)) continue;
    const ex = one as Record<string, unknown>;
    const row = str(ex.row);
    if (!row || (count[row] || 0) >= MAX_EXAMPLES) continue;
    count[row] = (count[row] || 0) + 1;
    const alt = Math.max(0, Math.round(Number(ex.alt) || 0));
    out.push({
      row,
      ar: str(ex.ar),
      ...(str(ex.lat) ? { lat: str(ex.lat) } : {}),
      en: str(ex.en),
      ...(alt ? { alt } : {}),
      ...(str(ex.as) ? { as: str(ex.as) } : {}),
    });
  }
  return out;
}

const OWN = [VERB_SLOT, `${VERB_SLOT}-who`, PRONOUN_SLOT];

/** The blank an example has beside the verb, or "". */
export const extraBlank = (ex: Partial<ExampleSentence> | null | undefined): string =>
  slotsIn(`${str(ex && ex.ar)} ${str(ex && ex.en)}`).find((s) => !OWN.includes(s)) || "";

/* Names a blank beside the verb cannot have: another person or verb would
   be a second subject, an adjective has nothing to agree with, and a number
   needs something to count. */
const REFUSED = [VERB_SLOT, PRONOUN_SLOT, ADJECTIVE_SLOT, DEMONSTRATIVE_SLOT, WORD_SLOT, ...RESERVED_READINGS];

/** Whether a blank of this name can stand in an example beside the verb. */
export const blankFits = (name: string): boolean =>
  !!slotName(name) && !REFUSED.includes(name) && !name.startsWith(`${VERB_SLOT}-`) && !/^(count|number)(-|$)/.test(name) && !/^\d/.test(name);

/** The written forms of one row, in the order the language lists its
    persons. */
export function rowCells(card: unknown, row: string, spec: VerbSpec | null | undefined): Form[] {
  const order = personsOf(spec).map((p) => p.id);
  return cellsOf(card)
    .filter((c) => rowOf(c) === row && order.includes(colOf(c)) && !str((c as Record<string, unknown>).of) && str(c.ar))
    .sort((a, b) => order.indexOf(colOf(a)) - order.indexOf(colOf(b)));
}

const personOf = (spec: VerbSpec | null | undefined, col: string): VerbPerson | undefined =>
  personsOf(spec).find((p) => p.id === col);

/** The pronoun one column is said with: its own, or that of the column it
    shares the word with — *I (f)* is said with the word for *I*. */
export function pronounFor(pronouns: PronounWords, spec: VerbSpec | null | undefined, col: string): PronounWord | null {
  const own = pronouns[col];
  if (own && own.ar) return own;
  const person = personOf(spec, col);
  const other = person && person.samePronoun && person.joins ? pronouns[String(person.joins)] : null;
  return other && other.ar ? other : null;
}

/*
 * Who a column is, in English: *she*, *you (f)*. Where two columns say the
 * same word and the table spells them apart — Hebrew's *I write* of a man
 * and of a woman — each says which it is, or the gap would have two answers.
 */
function whoIs(cell: Form, cells: Form[], spec: VerbSpec | null | undefined): string {
  const col = colOf(cell);
  const who = (personEnglish(col) || { who: "" }).who;
  if (!who || who.includes("(")) return who;
  const person = personOf(spec, col);
  const twin = cells.find((c) => {
    const p = personOf(spec, colOf(c));
    return c !== cell && !!p && (str(p.joins) === col || (!!person && str(person.joins) === p.id)) && str(c.ar) !== str(cell.ar);
  });
  return twin ? `${who} (${/-f$/.test(col) ? "f" : "m"})` : who;
}

/* The ways the table says one form's verb in English, without its person. */
function verbsOf(cell: Form, row: string): string[] {
  const said = splitAlternatives(str(cell.en)).map((s) => s.trim()).filter(Boolean);
  if (row === COMMAND_ROW) {
    return said
      .map((s) => s.replace(/\s*\([^)]*\)/g, "").replace(/^you\s*[:,]\s*/i, "").replace(/[!.\s]+$/, "").trim())
      .filter(Boolean);
  }
  return said.map((s) => verbAfterSubject(s, colOf(cell), row === "present")).filter(Boolean);
}

/*
 * One form's verb in English, as an example says it: the way the example
 * uses, or the form's first. A form with no English of its own says it as
 * the form the example was written for, agreeing with its own person.
 */
function verbOfCell(cell: Form, cells: Form[], ex: TenseExample): string {
  const own = verbsOf(cell, ex.row);
  if (own.length) return own[ex.alt || 0] || own[0];
  const model = cells.find((c) => colOf(c) === str(ex.as)) || cells.find((c) => verbsOf(c, ex.row).length);
  const theirs = model ? verbsOf(model, ex.row) : [];
  const said = theirs[ex.alt || 0] || theirs[0] || "";
  return said && ex.row !== COMMAND_ROW ? verbAfterSubject(said, colOf(cell), ex.row === "present") : said;
}

const slotOf = (name: string): RegExp => new RegExp(`\\{\\{\\s*${name}\\s*\\}\\}`, "gi");
const put = (text: string, name: string, word: string): string => text.replace(slotOf(name), () => word);
const raised = (text: string): string => text.replace(/^(\P{L}*)(\p{Ll})/u, (_, a: string, b: string) => a + b.toUpperCase());

/**
 * One example with one form in it: what a question shows and marks against,
 * and where in the script the verb starts. A blank beside the verb is left
 * standing, for whoever knows which words the learner has. Null where the
 * form has no English to be told by.
 */
export function filledTense(
  cell: Form,
  ex: TenseExample,
  cells: Form[],
  spec: VerbSpec | null | undefined,
  pronouns: PronounWords,
): { ar: string; en: string; lat: string; before: string } | null {
  const word = first(cell.ar);
  const verb = verbOfCell(cell, cells, ex);
  const who = whoIs(cell, cells, spec);
  if (!word || !verb || !who) return null;
  const said = pronounFor(pronouns, spec, colOf(cell));
  /* A space with no word for this person has nothing to write there. */
  const withWho = (text: string, pronoun: string): string =>
    pronoun ? put(text, PRONOUN_SLOT, pronoun) : text.replace(new RegExp(`${slotOf(PRONOUN_SLOT).source}\\s*`, "gi"), "");
  const script = withWho(ex.ar, said ? said.ar : "");
  const lat = first(cell.lat);
  const latWhole = !!ex.lat && !!lat && (!said || !!said.lat || !slotsIn(ex.lat).includes(PRONOUN_SLOT));
  const english = put(put(ex.en, `${VERB_SLOT}-who`, who), VERB_SLOT, verb);
  return {
    ar: put(script, VERB_SLOT, word),
    en: ex.row === COMMAND_ROW ? `${raised(who)}: ${english.replace(/^(\p{Lu})(?=\p{Ll})/u, (l) => l.toLowerCase())}` : raised(english),
    lat: latWhole ? put(withWho(str(ex.lat), said ? said.lat : ""), VERB_SLOT, lat) : "",
    before: script.split(slotOf(VERB_SLOT))[0],
  };
}

/* The pronoun written in some text before the verb, made the blank it is —
   or the blank put in before the verb where none was written. Another
   person's pronoun right before the verb is the one mistake it can hold. */
function withPronoun(
  text: string,
  field: "ar" | "lat",
  col: string,
  spec: VerbSpec | null | undefined,
  pronouns: PronounWords,
): { text: string; wrong: string } {
  const gap = text.search(slotOf(VERB_SLOT));
  const before = text.slice(0, gap);
  const mine = pronounFor(pronouns, spec, col);
  const right = mine && mine[field] ? spansOf(before, spellingsOf(mine[field])).pop() : null;
  if (right) return { text: swap(text, right.at, right.end, `{{${PRONOUN_SLOT}}}`), wrong: "" };
  for (const other of Object.values(pronouns)) {
    const span = other && other[field] ? spansOf(before, spellingsOf(other[field])).pop() : null;
    if (span && !before.slice(span.end).trim()) return { text, wrong: before.slice(span.at, span.end) };
  }
  return { text: `${before}{{${PRONOUN_SLOT}}} ${text.slice(gap)}`, wrong: "" };
}

/* Which columns a pronoun in the English names: its own note where it has
   one — *I (f)* — and every column of that word otherwise. */
function colsNamed(p: ReturnType<typeof pronounsIn>[number], spec: VerbSpec | null | undefined): string[] {
  const noted = colsOf(p, "who", spec);
  if (noted.length || !p.noted) return noted;
  const all = colsOf({ ...p, noted: false }, "who", spec);
  return /\(f\b/.test(p.said) ? all.filter((c) => /-f$/.test(c)) : all.filter((c) => !/-f$/.test(c));
}

/**
 * A sentence a teacher wrote for one person, read as the example it is, or
 * what is wrong with it in the teacher's words. The verb is found by the
 * row's forms, the person by the English, and both are made blanks.
 */
export function readTenseExample(
  said: Partial<ExampleSentence> | null | undefined,
  row: string,
  cells: Form[],
  spec: VerbSpec | null | undefined,
  pronouns: PronounWords,
  scriptName = "Arabic",
): Read<TenseExample> {
  const fail = (trouble: string) => ({ ok: null, trouble }) as const;
  if (!said || blankExample(said)) return fail("");
  const ar = str(said.ar);
  const lat = str(said.lat);
  const en = str(said.en);
  const command = row === COMMAND_ROW;
  if (!ar) return fail(`Write the example in ${scriptName}.`);
  if (!cells.length) return fail("Fill in the forms above first, then write the example with one of them in it.");
  /* The blank beside the verb, before anything is read. */
  const holes = [...new Set([...slotsIn(ar), ...slotsIn(en), ...slotsIn(lat)])];
  if (holes.length > 1) return fail("An example can have one blank beside the verb.");
  const hole = holes[0] || "";
  if (hole && !blankFits(hole)) return fail("The blank can only be a thing or a place, not a person, a verb, a number or a describing word.");
  if (hole && !slotsIn(ar).includes(hole)) return fail(`Put the {{${hole}}} blank in the ${scriptName} too.`);
  if (hole && en && !slotsIn(en).includes(hole)) return fail(`Put the {{${hole}}} blank in the English too.`);
  if (hole && lat && !slotsIn(lat).includes(hole)) return fail(`Put the {{${hole}}} blank in the transliteration too.`);
  if ([ar, en, lat].some((t) => (t.match(/\{\{/g) || []).length > 1)) return fail("Put the blank in once.");

  const found = cells.map((cell) => ({ cell, spans: spansOf(ar, spellingsOf(cell.ar)) })).filter((f) => f.spans.length);
  if (!found.length) return fail("Write the example with one of the forms above in it, spelt as it is there.");
  const places = new Set(found.flatMap((f) => f.spans.map((s) => `${s.at}:${s.end}`)));
  if (places.size > 1) return fail(`Put the verb in the ${scriptName} once.`);
  const { at, end } = found[0].spans[0];
  const form = ar.slice(at, end);
  if (!en) return fail("Write what the example means in English.");

  /* Who it is said about, from the English; a command is said to whoever
     its form is for. */
  let cell = found[0].cell;
  let english = command ? en.replace(/^you\s*(\([^)]*\))?\s*[:,]\s*/i, "") : en;
  let who: { at: number; end: number } | null = null;
  if (!command) {
    const subjects = pronounsIn(en).filter((p) => colsNamed(p, spec).length);
    const forms = found.map((f) => colOf(f.cell));
    const subject = subjects.find((p) => colsNamed(p, spec).some((c) => forms.includes(c)));
    if (!subject) {
      return subjects.length
        ? fail(`The English says “${en.slice(subjects[0].at, subjects[0].end)}”, but ${form} is ${whoList(forms)}.`)
        : fail(`Say who in the English, such as ${whoList(forms.slice(0, 1))}, so it can change for each person.`);
    }
    const cols = colsNamed(subject, spec);
    cell = (found.find((f) => cols.includes(colOf(f.cell))) || found[0]).cell;
    who = subject;
  }
  const ways = verbsOf(cell, row);
  if (!ways.length) return fail(`Write what ${form} means in English above first.`);
  const from = who ? who.end : 0;
  /* The longest first: *write down* before *write*. */
  const hit = ways
    .map((way, alt) => ({ alt, way, span: spelt(english.slice(from), way) }))
    .filter((h) => h.span)
    .sort((a, b) => b.way.length - a.way.length)[0];
  if (!hit || !hit.span) {
    return fail(`Write the verb in the English as it is above: ${ways.map((w) => `“${w}”`).join(" or ")}.`);
  }
  english = swap(english, from + hit.span.at, from + hit.span.end, `{{${VERB_SLOT}}}`);
  if (who) english = swap(english, who.at, who.end, `{{${VERB_SLOT}-who}}`);

  /* And the pronoun, which every example but a command writes. */
  const col = colOf(cell);
  let script = swap(ar, at, end, `{{${VERB_SLOT}}}`);
  if (!command) {
    if (!pronounFor(pronouns, spec, col)) {
      return fail(`Add the word for ${whoList([col])} on the Pronouns screen first. The app writes it in the example for each person.`);
    }
    const read = withPronoun(script, "ar", col, spec, pronouns);
    if (read.wrong) return fail(`The ${scriptName} says “${read.wrong}”, but the English says ${whoList([col])}.`);
    script = read.text;
  }
  let latGap = "";
  if (lat) {
    const spellings = spellingsOf(cell.lat);
    if (!spellings.length) return fail(`Add the transliteration of ${form} to the form above, or leave this box empty.`);
    const spans = spansOf(lat, spellings);
    if (!spans.length) return fail(`Write the verb in the transliteration as it is above: ${spellings[0]}.`);
    if (new Set(spans.map((s) => `${s.at}:${s.end}`)).size > 1) return fail("Put the verb in the transliteration once.");
    latGap = swap(lat, spans[0].at, spans[0].end, `{{${VERB_SLOT}}}`);
    if (!command) latGap = withPronoun(latGap, "lat", col, spec, pronouns).text;
  }
  return {
    ok: { row, ar: script, ...(latGap ? { lat: latGap } : {}), en: english, ...(hit.alt ? { alt: hit.alt } : {}), as: col },
    trouble: "",
  };
}

/** A stored example as the sentence a teacher reads and edits, said for the
    person it was written for. */
export function tenseSentence(
  ex: TenseExample,
  cells: Form[],
  spec: VerbSpec | null | undefined,
  pronouns: PronounWords,
): ExampleSentence {
  const cell = cells.find((c) => colOf(c) === str(ex.as)) || cells[0];
  const filled = cell ? filledTense(cell, ex, cells, spec, pronouns) : null;
  if (filled) return { ar: filled.ar, lat: filled.lat, en: filled.en };
  const gap = (text: unknown) => OWN.reduce((t, name) => put(t, name, "…"), str(text));
  return { ar: gap(ex.ar), lat: gap(ex.lat), en: gap(ex.en) };
}

/** What an example comes out as for the persons it was not written for. */
export function tenseOthers(
  ex: TenseExample,
  cells: Form[],
  spec: VerbSpec | null | undefined,
  pronouns: PronounWords,
  count = 2,
): ExampleSentence[] {
  return cells
    .filter((c) => colOf(c) !== str(ex.as))
    .map((c) => filledTense(c, ex, cells, spec, pronouns))
    .filter((f): f is NonNullable<typeof f> => !!f)
    .slice(0, count);
}

/** The space's pronouns, off its cards — see Card.person. */
export function pronounWordsOf(cards: unknown[]): PronounWords {
  const out: PronounWords = {};
  for (const card of cards || []) {
    const c = (card || {}) as Record<string, any>;
    const col = str(c.person);
    if (!col || out[col]) continue;
    const lead = (Array.isArray(c.forms) && c.forms[0]) || c;
    const ar = first(lead.ar);
    if (ar) out[col] = { ar, lat: first(lead.lat) };
  }
  return out;
}
