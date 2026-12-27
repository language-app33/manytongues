/*
 * A verb's forms, as a table over the card's own sub-forms.
 *
 * A verb is not one thing to know. "To eat" in Palestinian Arabic is a
 * dozen words depending on who is eating and when; in Vietnamese it is one word
 * with a marker in front. What a learner needs is not the dictionary form
 * but the one that fits the sentence they are about to say.
 *
 * The table is a **view over sub-forms**, not a new kind of storage. A
 * card's `subs` are already the thing this wants: alternate forms, each
 * drilled on its own, each with its own recordings and its own progress.
 * A cell is one of those with two fields saying where it sits:
 *
 *     subs: [
 *       { id, ar: "أكلت",  en: "she ate",  lat: "akalat", row: "past", col: "she" },
 *       { id, ar: "بتاكلي", en: "you (f) eat", lat: "btākli", row: "present", col: "you-f" },
 *     ]
 *
 * Everything a cell needs — scheduling, marking, sync, recordings, the
 * card list, the export — therefore already works, and none of it had to
 * learn what a verb is. What is left, and what is here, is: where the rows
 * and columns come from, what a cell's English says, which cell a subject
 * calls for, and which rows are open yet.
 *
 * Which rows and columns exist is the language's answer, never this
 * module's. Arabic declares nine persons and three tenses; Vietnamese declares
 * one person and four; a language that declares none has no verb tables
 * and every function here comes back empty. Nothing below knows what a
 * tense is — only that a table has two axes, that the rows are in the
 * order they are taught, and that a cell is one thing to learn.
 *
 * A module of its own, importing nothing, for the reason answers.ts and
 * variables.ts are: it decides what a verb card holds, so it is somewhere
 * a test can reach and somewhere nothing can reach back into.
 */
import type { Form, VerbPerson, VerbSpec, VerbTense } from "./types.ts";
import { subFormsOf } from "./cards.ts";
import { agreesAs } from "./answers.ts";

/*
 * Everything below takes `unknown` and narrows it here.
 *
 * The same questions are asked of a stored card, of one of its sub-forms,
 * of a CardForm on its way to the server, and of the half-written thing in
 * an editor — four types that agree about nothing a compiler can see. The
 * alternative is an open record, which the two of them that carry no index
 * signature would fail, or a cast at every call site, which is the same
 * unchecked read written thirty times instead of once.
 *
 * So this is the narrowing boundary, in the way readAnswer is one: reading
 * a field off a value nothing has vouched for is exactly what it is for,
 * and a value that is not what it should be reads as absent rather than
 * throwing. A card is somebody's work, and half a table read is worth more
 * to them than an exception.
 */
const str = (x: unknown): string =>
  typeof x === "string" ? x.trim() : x == null ? "" : String(x).trim();

/** One field off something nothing has vouched for. */
const field = (form: unknown, name: string): unknown =>
  form && typeof form === "object" ? (form as Record<string, unknown>)[name] : undefined;

/** Where a sub-form sits in the table, or "" when it is not a cell. */
export const rowOf = (form: unknown): string => str(field(form, "row"));
export const colOf = (form: unknown): string => str(field(form, "col"));

/**
 * Whose table this cell is in: the id of the form it is a form of, or ""
 * for the card's own word.
 *
 * A verb's table is the card's — one table per card, and the card's word is
 * the verb — so every cell of one answers "". The pronouns a word takes on
 * its end are not like that: they are a property of a *form*, because the
 * plural takes the same endings as the singular and has its own eight of
 * them. So each form carries its own table, and a cell says which form's.
 *
 * Absent means the card's own word, which is what every cell written before
 * this said, so nothing saved has to be rewritten.
 */
export const ownerOf = (form: unknown): string => str(field(form, "of"));

/**
 * Whether a sub-form is a cell of a table at all.
 *
 * Both halves, because one without the other places nothing: a sub-form
 * carrying only a row is an ordinary alternate form that happens to have a
 * stray field, and guessing a column for it would put a word in the table
 * under a person nobody said it was.
 */
export const isCell = (form: unknown): boolean => !!rowOf(form) && !!colOf(form);

/**
 * The cells of a card, in no particular order.
 *
 * Read off `subs` rather than a list of its own, so there is one place a
 * form lives and no second copy to fall out of step. A card with no cells
 * is every card written before this existed, and comes back empty.
 */
export function cellsOf(card: unknown): Form[] {
  return subFormsOf(card).filter((sub) => isCell(sub));
}

/**
 * The row ids one table declares.
 *
 * A card may carry more than one table now — a verb's persons and tenses,
 * and the pronouns a word takes on its end — and they are told apart by the
 * row a cell sits in, because the rows of one table are names no other
 * declares. So this is the whole of "which table is this cell in": every
 * function below that is about one table takes the spec and asks it.
 */
export const rowIdsOf = (spec: VerbSpec | null | undefined): Set<string> =>
  new Set(tensesOf(spec).map((t) => t.id));

/**
 * The cells of a card that belong to one table, in no particular order.
 *
 * `of` names whose table: "" for the card's own word, a form's id for that
 * form's. **Left out, every owner's cells come back** — which is what the
 * card as a whole is asked (has this card any such table, what does a save
 * carry), as against what one table holds. The two are different questions
 * and "" is a real answer to the second, so the difference cannot be
 * carried by a default.
 */
export function cellsIn(
  card: unknown,
  spec: VerbSpec | null | undefined,
  of?: string,
): Form[] {
  const rows = rowIdsOf(spec);
  const owner = of === undefined ? null : str(of);
  return cellsOf(card).filter(
    (cell) => rows.has(rowOf(cell)) && (owner === null || ownerOf(cell) === owner),
  );
}

/**
 * Whether the card carries this table at all.
 *
 * Was `isVerb`, and read "has any cell", which was the same question while
 * a verb table was the only table there was. It is not any more: a word
 * with an attached-pronoun table has cells and is not a verb, and a
 * question that could not tell the two apart gated one by the other's rows
 * and closed it for ever.
 */
export const hasCells = (
  card: unknown,
  spec: VerbSpec | null | undefined,
  of?: string,
): boolean => cellsIn(card, spec, of).length > 0;

/**
 * The hole a verb card leaves for itself in its own sentence.
 *
 * A verb card may carry a sentence with its own place marked and holes
 * around it — "{{name}} {{verb}} {{object}}" — and what goes in that place
 * is decided by what goes in the others: Sarah wants the *she* form,
 * Ahmad the *he* form, the children the *they* form. So it is a slot like
 * any other to everything that reads a sentence, and the one slot no card
 * fills, because the card fills it out of its own table.
 *
 * A name rather than a syntax of its own, so a teacher writing one is
 * writing the thing they already know how to write, and every reader of a
 * sentence — the editor's own check that the three fields agree about
 * their holes, most of all — goes on working without being told.
 */
export const VERB_SLOT = "verb";

/**
 * A sentence the card asks itself in, rather than one of its cells.
 *
 * A row and no column: the row says when it happened, which is the frame's
 * to fix — a sentence that opens "Yesterday" wants the past whoever is in
 * it — while the column is the subject's and is not known until the
 * sentence is filled. A cell has both; an ordinary alternate form has
 * neither.
 */
export const isFrame = (form: unknown): boolean => !!rowOf(form) && !colOf(form);

/**
 * The hole this form fills out of its card's own table, where there is one.
 *
 * `{{verb}}` means two things, and which one it means is a fact about the
 * form the sentence is written on. On a card's own sentence — a frame, so
 * a row and no column — it is the card's own place, filled from the table
 * below it by whatever fills the subject, and no card in the deck fills it.
 * Anywhere else it is an ordinary blank named after a kind of word, filled
 * by the verbs the teacher has written, exactly as `{{noun}}` is filled by
 * the nouns.
 *
 * Until 0.139 it was always the first, which meant a sentence card could
 * name every kind of word its language declared except the one a sentence
 * most needs.
 */
export const ownSlot = (form: unknown): string => (isFrame(form) ? VERB_SLOT : "");

/** The sentences a card asks itself in. */
export function framesOf(card: unknown): Form[] {
  return subFormsOf(card).filter((sub) => isFrame(sub));
}

/**
 * Which hole the verb agrees with: the first one that is not its own.
 *
 * The subject, in every sentence anybody writes — "{{name}} {{verb}}
 * {{object}}" — and taken by position rather than asked for, because a
 * teacher who has just written the sentence has already said which comes
 * first and should not have to say it twice in a menu.
 *
 * "" where the sentence has no other hole, which is a sentence whose verb
 * agrees with nothing and cannot be filled.
 */
export const subjectSlot = (slots: string[]): string =>
  (slots || []).find((slot) => slot !== VERB_SLOT) || "";

/**
 * The form in one cell, or null where the language has no such form and
 * the teacher left it blank.
 *
 * A blank is not a hole to be filled later so much as a fact about the
 * language — there is no command for "I" — and it is never asked. Where
 * two sub-forms claim the same cell *of the same table*, the first wins: a
 * card can only be in that state by being edited somewhere that does not
 * know about tables, and picking one beats showing both.
 *
 * Which table is the `of` — and it is asked for by position rather than
 * defaulted away, because two forms of one word have a *me* apiece and
 * looking one up by row and column alone would hand back whichever was
 * typed first. "" is the card's own word, which is what a verb always
 * passes and what every cell written before this carries.
 */
export function cellAt(
  card: unknown,
  row: string,
  col: string,
  of: string = "",
): Form | null {
  const want = { row: str(row), col: str(col), of: str(of) };
  if (!want.row || !want.col) return null;
  return (
    cellsOf(card).find(
      (c) => rowOf(c) === want.row && colOf(c) === want.col && ownerOf(c) === want.of,
    ) || null
  );
}

/* ---- the axes, as the language declares them ---- */

/** The rows, in the order the language teaches them. Empty where it has none. */
export const tensesOf = (spec: VerbSpec | null | undefined): VerbTense[] =>
  (spec && Array.isArray(spec.tenses) ? spec.tenses : []).filter((t) => t && str(t.id));

/*
 * The columns a space has switched on (0.851). Some Palestinian dialects
 * have a feminine plural — إنتن, هن — and others do not, so those columns
 * are `optional`: there only where a teacher of the space ticked them on
 * the Pronouns screen. Held here, once for the whole app, because every
 * table is read through personsOf and a column that is not there should
 * be not there everywhere at once: in the editor, in a sentence, in the
 * practice. The server holds "all", so it never drops a cell anybody wrote.
 */
let SWITCHES: Set<string> | "all" = new Set();

/** Which optional columns are shown: a list of switch ids, or "all". */
export function setColumnSwitches(ids: string[] | "all"): void {
  SWITCHES = ids === "all" ? "all" : new Set((ids || []).map(str).filter(Boolean));
}

/** The switches on now, as a sorted list, or "all". */
export const columnSwitches = (): string[] | "all" =>
  SWITCHES === "all" ? "all" : [...SWITCHES].sort();

/** Whether a column is shown under the switches on now. */
export const columnShown = (person: VerbPerson | null | undefined): boolean => {
  const want = person && Array.isArray(person.optional) ? person.optional : null;
  if (!want || !want.length) return true;
  if (SWITCHES === "all") return true;
  const on = SWITCHES;
  return want.some((id) => on.has(id));
};

/** The columns. A language whose verbs do not vary by person declares one. */
export const personsOf = (spec: VerbSpec | null | undefined): VerbPerson[] =>
  (spec && Array.isArray(spec.persons) ? spec.persons : []).filter((p) => p && str(p.id) && columnShown(p));

/**
 * The columns that have a pronoun of their own (0.851): every column but
 * one whose pronoun is the same word as the column it joins. Arabic's أنا
 * is said by a man and by a woman alike, so the Pronouns list has one *I*;
 * the verb keeps both columns, for رايح and رايحة.
 */
export const pronounPersonsOf = (spec: VerbSpec | null | undefined): VerbPerson[] =>
  personsOf(spec).filter((p) => !p.samePronoun);

/** The same-word column that joins this one — "i-f" for "i" — or "". */
export function twinOf(spec: VerbSpec | null | undefined, personId: unknown): string {
  const id = str(personId);
  if (!id) return "";
  const twin = personsOf(spec).find((p) => p.samePronoun && str(p.joins) === id);
  return twin ? twin.id : "";
}

/** What a pronoun's row is called: plain "I" where *I (f)* has no row. */
export const pronounLabel = (person: VerbPerson): string => str(person.alone) || person.label;

/* ---- a column that is another's copy unless the card says otherwise ---- */

/**
 * The column a column joins, where it joins one the table has: "i" for
 * Arabic's *I (f)*. "" for every column that is always its own.
 */
export function joinsOf(spec: VerbSpec | null | undefined, person: VerbPerson | null | undefined): string {
  const to = str(person && person.joins);
  if (!to || to === str(person && person.id)) return "";
  return personsOf(spec).some((p) => p.id === to) ? to : "";
}

/*
 * A form as the letters that make it one word rather than another.
 *
 * The marks on top of the letters are spelling, not a second form: a
 * teacher who typed باكُل under one *I* and باكل under the other has
 * typed one word twice. Stripped by what Unicode calls a mark rather than
 * by a list of any one script's, because this module knows no language —
 * and only a column that joins another is ever compared this way.
 */
const bareLetters = (x: unknown): string => str(x).normalize("NFC").replace(/\p{M}/gu, "");

/**
 * Whether a card keeps a joining column apart from the one it joins: some
 * row has a word written in it that is not the word in the column it
 * joins. That is the whole of the teacher's "'I' has two forms" — a tick
 * with no different word behind it is one form typed twice, and is read
 * as one.
 *
 * Read off the cells rather than stored, so every card written before
 * this is read the right way without being opened: one typed twice is
 * one *I*, and a participle's رايح and رايحة are two.
 */
export function keepsApart(
  card: unknown,
  spec: VerbSpec | null | undefined,
  person: VerbPerson | null | undefined,
): boolean {
  const to = joinsOf(spec, person);
  if (!to || !person) return true;
  return cellsIn(card, spec, "").some((cell) => {
    if (colOf(cell) !== person.id || !str(field(cell, "ar"))) return false;
    const mate = cellAt(card, rowOf(cell), to);
    return !mate || bareLetters(mate.ar) !== bareLetters(field(cell, "ar"));
  });
}

/*
 * A column joined row by row (0.746). Hebrew's *I (f)* is a word of its own
 * in the present — אוכל and אוכלת — and a copy of *I (m)* in the past and
 * the future, where כתבתי is anybody's. So the column always stands, and
 * in the rows its `joinsIn` names each cell is decided on its own: a copy
 * unless a different word is written there. A column with no `joinsIn` is
 * joined or kept apart as a whole, as Arabic's *I (f)* has been since
 * 0.456. These four are the one answer to both; nothing else reads
 * `joinsIn`.
 */

/** The column `person` joins in this row, or "" where it stands alone. */
export function joinedInRow(
  spec: VerbSpec | null | undefined,
  person: VerbPerson | null | undefined,
  row: string,
): string {
  const to = joinsOf(spec, person);
  if (!to || !person) return "";
  if (!Array.isArray(person.joinsIn)) return to;
  return person.joinsIn.includes(str(row)) ? to : "";
}

/**
 * Whether a card keeps `person` apart in this row. A whole-column join is
 * answered for the whole column, by keepsApart; a row join by this row's
 * own two cells: apart only where a word is written that is not the word
 * of the column it joins.
 */
export function keepsApartIn(
  card: unknown,
  spec: VerbSpec | null | undefined,
  person: VerbPerson | null | undefined,
  row: string,
): boolean {
  const to = joinedInRow(spec, person, row);
  if (!to || !person) return true;
  if (!Array.isArray(person.joinsIn)) return keepsApart(card, spec, person);
  const own = cellAt(card, row, person.id);
  if (!own || !str(own.ar)) return false;
  const mate = cellAt(card, row, to);
  return !mate || bareLetters(mate.ar) !== bareLetters(own.ar);
}

/** Whether the cell at this row and column is a copy, neither shown nor asked. */
export function foldedAt(card: unknown, spec: VerbSpec | null | undefined, row: string, col: string): boolean {
  const person = personsOf(spec).find((p) => p.id === str(col));
  return !!joinedInRow(spec, person, row) && !keepsApartIn(card, spec, person, row);
}

/**
 * The person of one cell, under the name it goes by in that row: *I* in a
 * past where the verb has one *I*, *I (m)* in the present beside *I (f)*.
 */
export function personAt(
  card: unknown,
  spec: VerbSpec | null | undefined,
  row: string,
  col: string,
): VerbPerson | null {
  const all = personsOf(spec);
  const person = all.find((p) => p.id === str(col));
  if (!person) return null;
  const alone = all.some(
    (p) => p.id !== person.id && joinedInRow(spec, p, row) === person.id && !keepsApartIn(card, spec, p, row),
  );
  return alone && str(person.alone) ? { ...person, label: str(person.alone) } : person;
}

/**
 * The columns one card is laid out in: the table's, less every column that
 * joins another on a card that does not keep it apart, and with the column
 * it joins called by its plain name — *I*, rather than *I (m)* beside no
 * *I (f)*.
 */
export function personsFor(card: unknown, spec: VerbSpec | null | undefined): VerbPerson[] {
  const all = personsOf(spec);
  /* A column joined row by row always stands; its rows are folded by
     tableOf, one cell at a time. */
  const folded = new Set(
    all.filter((p) => !Array.isArray(p.joinsIn) && joinsOf(spec, p) && !keepsApart(card, spec, p)).map((p) => p.id),
  );
  if (!folded.size) return all;
  const plain = new Set(all.filter((p) => folded.has(p.id)).map((p) => joinsOf(spec, p)));
  return all
    .filter((p) => !folded.has(p.id))
    .map((p) => (plain.has(p.id) && str(p.alone) ? { ...p, label: str(p.alone) } : p));
}

/**
 * A card's forms with every copy of a joined column taken out, and what
 * each one taken out went into.
 *
 * What a card is saved as, and what a learner's device holds it as: a
 * verb with one *I* has one *I* cell, so nothing downstream — the table,
 * the practices, the count of what is left to learn — has to know that a
 * second one was ever typed. A recording on the copy is moved onto the
 * cell it copies where that one has none, so nothing said into a box is
 * thrown away. `into` names, for each cell taken out, the cell that stays,
 * so a learner's progress on the copy can be weighed against it.
 *
 * Forms that are not cells of this table's own word are left as they are.
 */
export function foldJoined<T extends Record<string, any>>(
  forms: T[],
  spec: VerbSpec | null | undefined,
): { forms: T[]; into: Record<string, string> } {
  const list = forms || [];
  const rows = rowIdsOf(spec);
  const holder = { subs: list };
  const gone = new Map<T, T | null>();
  /* Cell by cell, each in its own row: a column joined in the past only
     loses its past copies and keeps every present cell (joinedInRow). */
  for (const person of personsOf(spec)) {
    if (!joinsOf(spec, person)) continue;
    for (const cell of list) {
      if (!rows.has(rowOf(cell)) || colOf(cell) !== person.id || ownerOf(cell)) continue;
      const to = joinedInRow(spec, person, rowOf(cell));
      if (!to || keepsApartIn(holder, spec, person, rowOf(cell))) continue;
      gone.set(cell, (cellAt(holder, rowOf(cell), to) as T | null) || null);
    }
  }
  if (!gone.size) return { forms: list, into: {} };
  const into: Record<string, string> = {};
  const heard = new Map<T, T>();
  for (const [copy, mate] of gone) {
    if (!mate) continue;
    if (str(copy.id) && str(mate.id)) into[str(copy.id)] = str(mate.id);
    const clips = (x: T, k: string) => (Array.isArray(x[k]) ? x[k] : []);
    const had = heard.get(mate) || mate;
    const lend = (k: string) => (!clips(had, k).length && clips(copy, k).length ? { [k]: clips(copy, k).slice() } : null);
    const next = { ...had, ...lend("clips"), ...lend("slowClips") } as T;
    /* The names of who is speaking go with the recordings (0.887). */
    if ((next.clips !== had.clips || next.slowClips !== had.slowClips) && copy.voices) {
      Object.assign(next, { voices: { ...copy.voices, ...had.voices } });
    }
    if (next.clips !== had.clips || next.slowClips !== had.slowClips) heard.set(mate, next);
  }
  return {
    forms: list.filter((f) => !gone.has(f)).map((f) => heard.get(f) || f),
    into,
  };
}

/*
 * What a cell means is typed, not composed.
 *
 * There was a function here that made one from the row's English and the
 * column's label — "she" and "ate" giving "she ate" — so that a teacher
 * wrote three words instead of nineteen. It is gone, and the reason is
 * worth keeping: it could not be right, and it was wrong in the place a
 * learner would meet first.
 *
 * English inflects the present and nothing else, so "eat" composed across
 * a row gave "I eat" and "we eat" correctly and "he eat" and "she eat"
 * beside them. A command composed across every column offered "I: eat!"
 * and "he: eat!", which nobody says. The fix each time was the teacher
 * correcting the app's own output, on every regular verb they ever wrote —
 * and a rule that knew better would be a rule about English, living in a
 * file whose whole point is that it knows no language at all.
 *
 * So each cell carries the words it was given. Nineteen boxes typed is
 * more work than three, and it is work that produces something true.
 */

/* ---- the citation form ---- */

/**
 * Which cell of the table is the verb as a dictionary names it, if any.
 *
 * Arabic has no infinitive: *to eat* is listed under the he-past, which is
 * a cell of this very table. Where a language says so, the card's own word
 * and that cell are the same word, and only one of them is a thing to
 * learn. Where it says nothing — Vietnamese cites the bare verb, which is a word
 * and not a cell — there is nothing to reconcile.
 */
export function citationOf(spec: VerbSpec | null | undefined): { row: string; col: string } | null {
  const cite = spec && spec.citation;
  const row = str(cite && cite.row);
  const col = str(cite && cite.col);
  if (!row || !col) return null;
  /* Only a cell the table actually has. A pack naming a row or a column it
     does not declare is naming nothing, and reconciling a card's word with
     a cell that cannot exist would silence the word for ever. */
  if (!tensesOf(spec).some((t) => t.id === row)) return null;
  if (!personsOf(spec).some((p) => p.id === col)) return null;
  return { row, col };
}

/** Whether this form is the cell the language cites. */
export function isCitation(spec: VerbSpec | null | undefined, cell: unknown): boolean {
  const cite = citationOf(spec);
  return !!cite && rowOf(cell) === cite.row && colOf(cell) === cite.col;
}

/**
 * The cell standing in for the card's own word, where there is one filled.
 *
 * Null where the language cites nothing, and null where it cites a cell
 * the teacher has left blank — in which case the card's word is all there
 * is of the verb, and goes on being practised as itself.
 */
export function citedCell(
  card: unknown,
  spec: VerbSpec | null | undefined,
): Form | null {
  const cite = citationOf(spec);
  if (!cite) return null;
  const cell = cellAt(card, cite.row, cite.col);
  return cell && str(cell.ar) ? cell : null;
}

/**
 * The card's own word, taken off the cell that stands in for it.
 *
 * Where a language cites a cell, that cell holds everything the card's own
 * word does — the script, the pronunciation, the English, the recordings —
 * so the editor stops asking for them a second time and reads them off the
 * table instead. The card is still saved with a word of its own, which is
 * what a search matches and what the script line of a tile shows. This is
 * where that word comes from.
 *
 * Everything else about the form is kept. The word is what the cell knows;
 * whether the card is drilled, which variable it fills, what deck it is in
 * are facts about the card and are none of the cell's business.
 *
 * **An empty cell gives an empty word**, rather than the last one typed:
 * a card labelled with a word no cell holds would be the one thing worse
 * than a card with no word at all. That used to be what stopped the save,
 * because a card with no word had nothing to be listed as. It does not any
 * more — a verb is listed as its name, which is asked for instead, and the
 * cell a dictionary lists is an ordinary cell that may be left blank until
 * the teacher reaches that tense. See canSaveVerb in card-editor.tsx.
 */
export function citedWord<T extends Record<string, unknown>>(own: T, cell: unknown): T {
  return {
    ...own,
    ar: str(field(cell, "ar")),
    en: str(field(cell, "en")),
    lat: str(field(cell, "lat")),
    clips: field(cell, "clips") || [],
    slowClips: field(cell, "slowClips") || [],
    voices: field(cell, "voices"),
  };
}

/* ---- agreement: which cell a subject calls for ---- */

/**
 * The column a filler's grammar calls for, or null where nothing does.
 *
 * This is what makes a verb card's own sentence agree with what fills it.
 * "{{name}} [verb] {{object}}" filled with Sarah wants the *she* form,
 * with Ahmad the *he* form, with the children the *they* form — and the
 * app works that out from the grammar already recorded on the filler's
 * answer, so a name needs nothing added to it.
 *
 * The language says which values pick which column, by writing them on
 * the column:
 *
 *     { id: "she", label: "she", picks: { number: "singular", gender: "feminine" } }
 *
 * A column with no `picks` is never chosen this way, which is the right
 * answer for "I", "you" and "we": no noun dropped into a subject is ever
 * the first or second person, and a frame that wants one says so itself.
 *
 * The most specific match wins — a column asking for number *and* gender
 * beats one asking for number alone — so a language can declare a general
 * column and a narrower one without ordering them by hand. Ties go to
 * whichever the language declared first.
 */
export function personFor(
  spec: VerbSpec | null | undefined,
  grammar: Record<string, unknown> | null | undefined,
): VerbPerson | null {
  const had = grammar || {};
  /* A pronoun says which column it is, by name: أنا is *I*, and nothing
     about its number or gender could say so — "I" and "he" are both
     singular. So a subject that names a column the table has takes it,
     before any agreeing is tried. See the Pronouns screen, which is what
     writes the name onto a pronoun's card. */
  const named = str(had.person);
  if (named) {
    const own = personsOf(spec).find((p) => p.id === named);
    if (own) return own;
  }
  let best: VerbPerson | null = null;
  let bestAt = -1;
  for (const person of personsOf(spec)) {
    /* One set of values, or several: each alternative is a match on its
       own, and counts by its own keys. */
    for (const picks of picksOf(person)) {
      const keys = Object.keys(picks);
      if (!keys.length) continue;
      /* An uncountable noun is agreed with as the singular it is. */
      const said = (key: string) => (key === "number" ? agreesAs(had[key]) : str(had[key]));
      if (!keys.every((key) => said(key) === str(picks[key]))) continue;
      if (keys.length > bestAt) {
        best = person;
        bestAt = keys.length;
      }
    }
  }
  return best;
}

/** A column's picks as the list they are, whichever way they were written. */
export const picksOf = (person: VerbPerson | null | undefined): Record<string, string>[] => {
  const picks = person && person.picks;
  if (!picks) return [];
  return Array.isArray(picks) ? picks : [picks];
};

/**
 * The slot an agreeing filler reads: the first that is not its own.
 *
 * "{{noun}} {{adjective}}" has the adjective agree with the noun, and
 * "{{name}} {{verb}} {{object}}" has the verb agree with the name, by the
 * same rule: the one other hole the teacher wrote first. Taken by position
 * rather than asked for, because a teacher who has just written the
 * sentence has already said which comes first and should not have to say
 * it twice in a menu. subjectSlot is this rule for the verb's own place.
 */
export const agreeWith = (slots: string[], slot: string): string =>
  (slots || []).find((s) => s !== slot) || "";

/**
 * The blanks a sentence draws from the cards: every one but its own place.
 *
 * A verb card's own sentence fills its own place from its table, so that
 * slot is in the words and not in the draw. What is left is what the
 * odometer turns, what agreement reads, and what the count of sentences
 * multiplies — one list, so the three cannot disagree about it.
 */
export const drawnOf = (form: unknown, slots: string[]): string[] => {
  const own = ownSlot(form);
  return (slots || []).filter((s) => s !== own);
};

/**
 * The blank one of a sentence's blanks agrees with, or "" where it stands
 * alone: agreeWith, over the blanks actually drawn.
 *
 * Asked before a blank is filled as well as after, because the answer
 * decides what goes in the pool — a verb standing beside another blank
 * lends one form per tense, since the sentence picks the person — and the
 * pool is counted before anything is drawn.
 */
export function partnerOf(form: unknown, slots: string[], slot: string): string {
  const drawn = drawnOf(form, slots);
  const links = slotLinks(form);
  return linkedPartner(links, drawn, slot) ?? agreeWith(followable(links, drawn, slot), slot);
}

/**
 * What a blank linked to nothing is stored as: it follows no other blank,
 * and goes through all its forms in turn — a verb every person of it.
 */
export const NO_PARTNER = "-";

/**
 * Whether the teacher linked this blank to nothing. Different from a blank
 * that merely has no partner: "the weather is {{adjective}}" has none, and
 * wants the word as it is, where "what is {{this}}?" linked to nothing
 * wants هاد, هاي and هدول in turn. See blankAdmits in languages.ts.
 */
export const linkedToNothing = (form: unknown, slot: string): boolean =>
  slotLinks(form)[str(slot).toLowerCase()] === NO_PARTNER;

/**
 * Which blank each of a sentence's blanks has been told to agree with.
 *
 * "{{noun}} {{adjective}}" needs nothing said: the first other blank is
 * the right one. Palestinian Arabic drops the pronoun before an adjective
 * — عطشان، بدي مي — and in "{{adjective}}، {{verb}} مي" the adjective has
 * to follow the verb, which comes second. So a sentence may link a blank
 * to another by name, or to NO_PARTNER, and this is where that is read.
 *
 * Written on the form beside `tenses`, for the same reasons. **Absent
 * means the first-other-blank rule**, so nothing written before this is
 * read any differently. A link to itself is no link.
 */
export function slotLinks(form: unknown): Record<string, string> {
  const said = field(form, "agrees");
  const out: Record<string, string> = {};
  if (!said || typeof said !== "object" || Array.isArray(said)) return out;
  for (const [name, to] of Object.entries(said as Record<string, unknown>)) {
    const slot = str(name).toLowerCase();
    const target = typeof to === "string" ? str(to).toLowerCase() : "";
    if (slot && target && target !== slot) out[slot] = target;
  }
  return out;
}

/**
 * The partner a link names, among the blanks actually drawn: the blank,
 * "" for NO_PARTNER, or undefined where nothing usable is said — no link,
 * or one to a blank the sentence no longer has — and the rule decides.
 */
export function linkedPartner(
  links: Record<string, string>,
  drawn: string[],
  slot: string,
): string | undefined {
  const to = links[slot];
  if (!to) return undefined;
  if (to === NO_PARTNER) return "";
  return to !== slot && drawn.includes(to) ? to : undefined;
}

/**
 * The blanks the first-other-blank rule may pick for one blank: all but
 * those linked to it. A blank something follows is what decides the form,
 * so it is not turned round to follow its follower — the verb that an
 * adjective is linked to goes through its persons rather than waiting on
 * an adjective that has none to give.
 */
export const followable = (links: Record<string, string>, slots: string[], slot: string): string[] =>
  (slots || []).filter((s) => links[s] !== slot);

/**
 * Whether linking `slot` to `to` would have a blank end up following
 * itself: A to B while B is linked to A, or round a longer ring. The
 * editor offers no such choice.
 */
export function linkLoops(links: Record<string, string>, slot: string, to: string): boolean {
  let at = to;
  const seen = new Set<string>([slot]);
  while (at && at !== NO_PARTNER) {
    if (seen.has(at)) return true;
    seen.add(at);
    at = links[at] || "";
  }
  return false;
}

/**
 * What a filler is to a word that agrees with it, once the person it is
 * in is known: its own grammar, with what the language says that person
 * is laid over it — see `is` on a column. A pronoun card carries its
 * person; a verb's cell is in one. Unchanged where no person is known or
 * the table says nothing about it.
 */
export function asSubject(
  spec: VerbSpec | null | undefined,
  grammar: Record<string, unknown> | null | undefined,
  person?: string,
): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(grammar || {})) if (str(v)) out[k] = str(v);
  const named = str(person) || out.person || "";
  const column = named ? personsOf(spec).find((p) => p.id === named) : null;
  if (!column) return out;
  return { ...out, ...(column.is || {}), person: named };
}

/**
 * The cell that stands for one row of a table, where a blank wants one
 * form per row rather than every cell of it.
 *
 * A verb beside a subject blank is asked for its tense and not its person
 * — the person is the subject's to pick — so lending all eight persons of
 * the present would be lending the same sentence eight times over, and
 * counting it eight times. One cell stands for the row: the first filled
 * one the card lends, in the order the language lists its persons, or the
 * first filled one at all where none is lent, so that a row kept out of
 * sentences reads as kept out rather than as missing. Null for a row with
 * nothing in it.
 */
export function rowLead(
  card: unknown,
  spec: VerbSpec | null | undefined,
  row: string,
  lent: (cell: Form) => boolean = () => true,
  of: string = "",
): Form | null {
  const filled = filledRow(card, spec, row, of);
  return filled.find((cell) => lent(cell)) || filled[0] || null;
}

/*
 * The filled cells of one row of a card's table, kept with the card.
 *
 * A sentence's blank asks rowLead of every cell of every verb that could
 * stand in it, and the trainer asks about every blank of every sentence
 * each time it works out what can be dealt — after every answer. Building
 * the whole table again for each of those cells is what made 0.262 and
 * everything after it three times slower to move on from an answer: a
 * verb's table was read once per cell, per sentence, per question type.
 *
 * Held against the card object itself. Nothing in the app edits a card in
 * place — an edit, an answer, a sync and a course refresh all hand back a
 * new object — so a card that changes is a card this has never seen, and
 * the old answer goes with the old object. Something that wrote into a
 * card where it stands would be read stale here, so nothing may; the
 * edit the app does make is walked in tests/blank-pools.test.mjs.
 */
const FILLED_ROWS: WeakMap<object, WeakMap<object, Map<string, Form[]>>> = new WeakMap();
function filledRow(card: unknown, spec: VerbSpec | null | undefined, row: string, of: string): Form[] {
  const read = () =>
    tableOf(card, spec, of)
      .filter((c) => c.row === str(row) && c.form && str(c.form.ar))
      .map((c) => c.form as Form);
  if (!card || typeof card !== "object" || !spec) return read();
  let bySpec = FILLED_ROWS.get(card);
  if (!bySpec) {
    bySpec = new WeakMap();
    FILLED_ROWS.set(card, bySpec);
  }
  let rows = bySpec.get(spec);
  if (!rows) {
    rows = new Map();
    bySpec.set(spec, rows);
  }
  const key = `${str(row)}\u0000${str(of)}`;
  let held = rows.get(key);
  if (!held) {
    held = read();
    rows.set(key, held);
  }
  return held;
}

/** Whether this cell is the one that stands for its row — see rowLead. */
export function isRowLead(
  card: unknown,
  spec: VerbSpec | null | undefined,
  form: unknown,
  lent: (cell: Form) => boolean = () => true,
): boolean {
  const lead = rowLead(card, spec, rowOf(form), lent, ownerOf(form));
  return !!lead && colOf(lead) === colOf(form);
}

/**
 * The form an agreeing card stands in a hole as, once what it agrees with
 * is known.
 *
 * `own` is the card's own word, which is what the pool lent; `partner` is
 * the value in the slot it agrees with, whose grammar picks a column. No
 * column picking is the word itself — a masculine singular noun beside an
 * adjective wants the masculine singular, which is the word — and a column whose cell the
 * teacher left blank is null, which is the caller's cue to ask this
 * sentence of nobody: the rule a verb's own sentence already follows.
 *
 * One row, because that is what an agreeing table is: the pronouns on the
 * end of a word pick nothing, and a verb's three rows need a sentence to
 * say which. See agreementOf in languages.ts, which is the one answer to
 * "does this kind of word agree".
 */
export function agreedValue(
  card: unknown,
  spec: VerbSpec | null | undefined,
  own: { id?: string; ar: string; en: string; lat: string; proper?: boolean; keepsCase?: boolean },
  partner: { grammar?: Record<string, string> } | null | undefined,
): { id?: string; ar: string; en: string; lat: string; proper?: boolean; keepsCase?: boolean } | null {
  const rows = tensesOf(spec);
  if (rows.length !== 1) return own;
  const grammar = partner ? partner.grammar : null;
  const person = personFor(spec, grammar);
  if (!person) return genderUnsaid(spec, grammar) ? null : own;
  const cell = cellAt(card, rows[0].id, person.id);
  if (!cell || !String(cell.ar || "").trim()) return null;
  /* The other form is still this card, so it is cased as the card is: an
     adjective ticked as keeping its capitals — Arabic — keeps them in its
     feminine as in its own word. */
  return {
    id: cell.id, ar: cell.ar, en: cell.en, lat: cell.lat,
    ...(own.proper ? { proper: true } : {}),
    ...(own.keepsCase ? { keepsCase: true } : {}),
  };
}

/*
 * Whether the word beside an agreeing one left out the one thing that
 * would have chosen its form.
 *
 * A noun whose gender nobody has said is a noun the app cannot pair with
 * an adjective: كتاب wants كبير and ساعة wants كبيرة, and with no gender
 * the word itself — the masculine — used to be taken, so a feminine noun
 * nobody had finished was met beside the wrong form. Now, where saying
 * either gender would have picked a column, the sentence is not asked
 * with that word until the gender is set — the rule a verb beside such a
 * noun already followed, since neither *he* nor *she* picks it. A gender
 * that would have changed nothing — a dual, a plural of things — leaves
 * the word as it was.
 */
const genderUnsaid = (
  spec: VerbSpec | null | undefined,
  grammar: Record<string, unknown> | null | undefined,
): boolean => {
  if (!grammar || str(grammar.gender)) return false;
  return ["masculine", "feminine"].some((gender) => !!personFor(spec, { ...grammar, gender }));
};

/**
 * The form a sentence should stand in its verb's place, this time round.
 *
 * The row is the frame's — a sentence that starts "Yesterday" wants the
 * past, whatever fills it — and the column is the subject's, by the rule
 * above. Null where the pair names a cell the teacher left blank, which
 * is the caller's cue not to ask this sentence of this filler at all.
 */
export function agreedCell(
  card: unknown,
  spec: VerbSpec | null | undefined,
  row: string,
  grammar: Record<string, unknown> | null | undefined,
): Form | null {
  const person = personFor(spec, grammar);
  if (!person) return null;
  /* A column the card does not keep apart is the column it joins: a
     sentence about a woman speaker takes the verb's one *I*. Handed back
     under the column asked for, so what agrees with the verb after it —
     an adjective linked to it — still reads a woman speaker. */
  const to = joinedInRow(spec, person, row);
  if (!to || keepsApartIn(card, spec, person, row)) return cellAt(card, row, person.id);
  const mate = cellAt(card, row, to);
  return mate ? ({ ...mate, col: person.id } as Form) : null;
}

/* ---- which tenses a sentence wants its verbs in ---- */

/**
 * The rows a sentence admits in one of its blanks.
 *
 * "{{name}} {{verb}} an apple" is met as every form of every verb — the
 * present, then the past, then the command — which is right for a frame
 * about nothing in particular and wrong for "Yesterday {{name}} {{verb}}
 * an apple", where two of those three say something nobody means. So a
 * sentence may narrow a blank to the rows it wants its verbs in, and this
 * is where that answer is read.
 *
 * Written on the form that leaves the blank, beside the blank itself, for
 * the reason a frame's record of what it has already met lives there: it
 * is a fact about the sentence rather than about the words that fill it.
 *
 * **Empty means every row**, which is what every card written before this
 * says and what a teacher who has narrowed nothing means. The narrowing is
 * stored only where there is one, so there is nothing to migrate and a
 * blank nobody has thought about is filled exactly as it was.
 */
export function slotRows(form: unknown, slot: string): string[] {
  const want = str(slot);
  const said = field(form, "tenses");
  if (!want || !said || typeof said !== "object") return [];
  const list = (said as Record<string, unknown>)[want];
  const out: string[] = [];
  for (const one of Array.isArray(list) ? list : []) {
    const row = str(one);
    if (row && !out.includes(row)) out.push(row);
  }
  return out;
}

/**
 * Whether one form of a card may stand in a blank narrowed to those rows.
 *
 * `spec` is the table the card is laid out in tenses by, where it is laid
 * out in any — null for a name, a noun, a word of a kind with no rows, and
 * for a language whose verbs have one form. **Such a word is untouched by
 * the narrowing**: a name standing in a blank that verbs also fill is in no
 * tense at all, and dropping it would answer a question nobody asked.
 *
 * A word that *is* laid out in tenses stands in a narrowed blank through
 * its table and nowhere else. Its own word is not one of the rows — Vietnamese
 * cites the bare verb, and Arabic cites a cell the table already lends — so
 * a blank asking for the past is filled with the past forms, and not with
 * everything that merely belongs to a verb.
 */
export function standsInRows(
  spec: VerbSpec | null | undefined,
  form: unknown,
  rows: string[],
): boolean {
  if (!spec) return true;
  /* Nothing ticked is every row but the ones that wait to be ticked —
     see onlyWhenTicked on a row. */
  if (!rows.length) return !onlyWhenTicked(spec, rowOf(form));
  return rows.includes(rowOf(form));
}

/** Whether a row of this table stands in a blank only where it is ticked. */
export const onlyWhenTicked = (spec: VerbSpec | null | undefined, row: string): boolean =>
  tensesOf(spec).some((t) => t.id === str(row) && !!t.onlyWhenTicked);

/* ---- the gate: one tense of a verb is ever new at a time ---- */

/**
 * The rows a learner has reached, in teaching order.
 *
 * The rows are not as hard as each other and should not arrive together:
 * somebody who can say what they *do* has something to hang the past on,
 * and somebody handed present, past and future in one week has three
 * tables to confuse. So a row opens only once the row above it is
 * **mastered** — every cell of it, by whatever test the caller applies,
 * which is the same bar a level already asks of the level below it.
 *
 * The first row is always open, so a verb is never stuck at the gate. A
 * row the teacher left entirely blank is passed straight through, the way
 * a level a card has no material for is: there is nothing there to master,
 * and stopping at it would close the rows below it for ever.
 *
 * A lapse needs no code here. The caller's `mastered` reads the cell's
 * state as it now is, so a row that falls back closes the rows under it by
 * the same rule that opened them.
 */
export function openRows(
  card: unknown,
  spec: VerbSpec | null | undefined,
  mastered: (cell: Form) => boolean,
  of: string = "",
): string[] {
  const open: string[] = [];
  for (const tense of tensesOf(spec)) {
    open.push(tense.id);
    const cells = cellsIn(card, spec, of).filter((c) => rowOf(c) === tense.id);
    /* Nothing to master here, so the next row is not kept waiting on it. */
    if (!cells.length) continue;
    if (!cells.every((cell) => mastered(cell))) break;
  }
  return open;
}

/**
 * Whether one cell is open to be asked at all.
 *
 * The question every caller that deals a question actually has, and the
 * reason openRows above comes back as a list rather than a count: a cell
 * of a row nobody has reached is not a hard question, it is one that
 * should not be on the table yet.
 *
 * The cell a language cites is the exception, and has to be: it is the
 * word on the front of the card, met the day the card is. Arabic's is in
 * the past, which is the second row — so without this a learner would hold
 * a card reading *to eat* whose word they were not shown until they had
 * mastered the whole present tense. It is an ordinary cell of its row for
 * every other purpose, and the rest of that row still waits.
 */
export function cellIsOpen(
  card: unknown,
  spec: VerbSpec | null | undefined,
  cell: unknown,
  mastered: (cell: Form) => boolean,
): boolean {
  if (!isCell(cell)) return true;
  if (isCitation(spec, cell)) return true;
  /* Against its own table: a row of the plural's is held up by the plural's
     cells above it, and not by the singular's. */
  return openRows(card, spec, mastered, ownerOf(cell)).includes(rowOf(cell));
}

/**
 * Every cell a card could hold, filled or not, in teaching order.
 *
 * What the teacher's grid is drawn from, and the one place the two axes
 * are crossed. Row by row, and within a row in the order the language
 * lists its persons, so `I` and `you` come before `they` wherever a
 * caller deals from this.
 */
export function tableOf(
  card: unknown,
  spec: VerbSpec | null | undefined,
  of: string = "",
): { row: string; col: string; tense: VerbTense; person: VerbPerson; form: Form | null }[] {
  const out = [];
  /* The columns this card is laid out in — one *I* on a verb that has one
     word for it. See personsFor. Only the card's own word's table can be
     joined: a form's table of pronouns has no *I (f)* to fold. */
  const persons = str(of) ? personsOf(spec) : personsFor(card, spec);
  for (const tense of tensesOf(spec)) {
    for (const person of persons) {
      /* And a column joined row by row is left out of the rows where it is
         a copy, with its mate called by its plain name there: one *I* in
         Hebrew's past, *I (m)* and *I (f)* in its present. */
      if (!str(of) && foldedAt(card, spec, tense.id, person.id)) continue;
      out.push({
        row: tense.id,
        col: person.id,
        tense,
        person: (!str(of) && personAt(card, spec, tense.id, person.id)) || person,
        form: cellAt(card, tense.id, person.id, of),
      });
    }
  }
  return out;
}

/** How many cells the teacher has filled in, and how many they left blank. */
export function tableCount(
  card: unknown,
  spec: VerbSpec | null | undefined,
  of: string = "",
): { filled: number; blank: number } {
  const all = tableOf(card, spec, of);
  const filled = all.filter((c) => c.form && str(c.form.ar)).length;
  return { filled, blank: all.length - filled };
}

/* What a table's cells wait on, where it says nothing: the word — the rule
   every one-row table has followed since there was one. One reading for
   the trainer and the editor (0.580; it was written out in both). */
export const waitsOnWord = (spec: VerbSpec | null | undefined): boolean =>
  !!spec && (spec.gate || "word") === "word";
