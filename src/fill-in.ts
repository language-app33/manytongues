/*
 * Filling in many cards, one after another (0.959): what can be asked of
 * the cards picked, which of them lack it, and the sentences to read at the
 * end. Nothing here draws or saves; fill-card.tsx is one card of the run and
 * fill-in-screen.tsx the run itself.
 */
import type { Card, Lang } from "./types.ts";
import {
  initialCategory, initialCells, initialForms, nounBoxes, nounGenderOf, nounKindOf, nounLayoutOf,
  baseName, categoryChoices, oneValuePerCard, placeNounForms, shapeOf, tableFor,
} from "./card-editor.tsx";
import type { CardShape, NounBox } from "./card-editor.tsx";
import { answerDims, asksLexical, cap, cardDims, categoryLabel, propertyLabel, specOf } from "./languages.ts";
import { citationOf, joinsOf, personsOf, tensesOf } from "./verbs.ts";
import type { VerbPerson, VerbSpec, VerbTense } from "./types.ts";
import { examplesRowOf } from "./examples.ts";
import { clipsOf } from "./shared.tsx";
import { pickedFrom } from "./dialogs.ts";
import { fillNames, hasSlots } from "./variables.ts";
import { isAsked } from "./scheduler.ts";
import { DESC } from "./description.ts";
import { leadOf } from "./cards.ts";
import { needsReview, reviewOf, stateFrom } from "./review.ts";
import type { PartSentences, Sentence } from "./review.ts";

/* ---- what a card is made of, as the run asks about it ---- */

/** Where a form of the draft is written back to. */
export type FormAt =
  | { kind: "form"; i: number }
  | { kind: "box"; box: NounBox }
  | { kind: "cell"; row: string; col: string; of: string }
  | { kind: "line"; i: number };

export interface Entry {
  key: string;
  /** "Plural", "she", "Line 2"; empty on a card of one form. */
  title: string;
  form: Record<string, any>;
  at: FormAt;
  /** The box that asks for this form where it is not written; empty for the
      word itself, which is always there. */
  box: string;
  boxLabel: string;
  written: boolean;
  /** Whether it has an English of its own. */
  english: boolean;
  /** Whether it may have pictures, and whether it can be recorded. */
  pictures: boolean;
  records: boolean;
}

/** A card laid out for editing: the card's own draft, or one being typed. */
export interface Laid {
  lang: Lang;
  shape: CardShape;
  forms: Record<string, any>[];
  cells: Record<string, any>[];
  category: string;
  lines: Record<string, any>[];
}

/* A form's box, by what it is called: the plural of a noun and of an
   adjective are written in different places and are one thing to tick. */
const boxOf = (label: string): string => `form:${label.toLowerCase()}`;
const said = (v: unknown): boolean => !!String(v || "").trim();

export function laidOut(card: Card, lang: Lang): Laid {
  const cells = initialCells(card, lang);
  return {
    lang,
    shape: shapeOf(card),
    forms: oneValuePerCard(lang, initialForms(card, null)),
    cells,
    category: initialCategory(card, lang, cells),
    lines: ((card.lines || []) as Record<string, any>[]),
  };
}

/* A table's columns in one row: those the row has, and not a copy of
   another column ("I (f)") unless the card writes it apart. */
function columnsIn(spec: VerbSpec, row: VerbTense, cellAt: (col: string) => Record<string, any> | null): VerbPerson[] {
  const all = personsOf(spec);
  const written = (id: string) => said((cellAt(id) || {}).ar);
  const copies = all.filter((p) => joinsOf(spec, p) && (!Array.isArray(p.joinsIn) || p.joinsIn.includes(row.id)) && !written(p.id));
  const plain = new Set(copies.map((p) => joinsOf(spec, p)));
  return all
    .filter((p) => !copies.includes(p))
    .filter((p) => !(Array.isArray(row.persons) && row.persons.length) || row.persons.includes(p.id) || written(p.id))
    .map((p) => (plain.has(p.id) && p.alone ? { ...p, label: p.alone } : p));
}

/**
 * Every form of a card, written or not, in the order the card editor shows
 * them. A form nobody has written is there so that its box can be offered.
 */
export function entriesOf(d: Laid): Entry[] {
  const { lang, shape, forms, cells, category } = d;
  /* A pair of people is recorded a word at a time, on its own screen. */
  const records = (f: Record<string, any>) => !(category === "pronoun" && lang && lang.people && String(f.ar || "").includes("\u00b7")) && (!hasSlots(f) && isAsked(f as any)) || clipsOf(f).length > 0;
  if (shape === "scene") {
    return d.lines.flatMap((line, i) => (pickedFrom(line) || !said(line.ar) ? [] : [{
      key: `line:${line.id || i}`, title: `Line ${i + 1}`, form: line, at: { kind: "line" as const, i },
      box: "", boxLabel: "", written: true, english: true, pictures: false, records: records(line),
    }]));
  }
  const ofForm = (i: number, title: string, box = "", key = `form:${i}`): Entry => ({
    key, title, form: forms[i], at: { kind: "form", i }, box, boxLabel: title,
    written: said(forms[i].ar), english: true, pictures: true, records: records(forms[i]),
  });
  if (shape === "sentence") {
    return forms.map((f, i) => ofForm(i, i ? `Form ${i + 1}` : "The sentence")).filter((e, i) => !i || e.written);
  }
  const table = tableFor(lang, category);
  const spec = specOf(lang, table);
  const cellAt = (row: string, col: string, of: string) =>
    cells.find((c) => c.row === row && c.col === col && String(c.of || "") === of) || null;
  const ofCells = (of: string, name: (row: VerbTense, person: VerbPerson) => { title: string; box: string; boxLabel: string }, only = false): Entry[] =>
    tensesOf(spec).flatMap((row) => columnsIn(spec as VerbSpec, row, (col) => cellAt(row.id, col, of)).flatMap((person) => {
      const form = cellAt(row.id, person.id, of) || {};
      const written = said(form.ar);
      if (only && !written) return [];
      return [{
        key: `cell:${of}:${row.id}:${person.id}`, form, written, at: { kind: "cell" as const, row: row.id, col: person.id, of },
        english: row.id !== examplesRowOf(spec), pictures: false, records: records(form), ...name(row, person),
      }];
    }));
  /* The pronouns on a form's end: a box for the word's own, and whatever is
     already written on its other forms. */
  const pronouns = (i: number, owns = false): Entry[] => {
    if (!spec || !spec.perForm) return [];
    const of = i === 0 ? "" : String(forms[i].id || "");
    if (i && !of) return [];
    return ofCells(of, (_row, person) => ({
      title: `${i ? `Form ${i + 1} · ` : ""}${cap((owns && person.owns) || person.label || person.id)}`,
      box: i ? "" : boxOf(spec.label || "other forms"),
      boxLabel: cap(spec.label || "other forms"),
    }), i > 0);
  };

  /* A verb whose table stands in for its own word: a box for each tense. */
  if (spec && citationOf(spec)) {
    const many = personsOf(spec).some((p) => p.label);
    const rows = ofCells("", (row, person) => ({
      title: many && person.label ? `${cap(row.label)} · ${person.label}` : cap(row.label),
      box: row.id === examplesRowOf(spec) ? "" : boxOf(row.label),
      boxLabel: cap(row.label),
    }));
    /* A tense practised in the verb's own examples needs one written with
       it, which is the card's page's job: shown here only once written. */
    return rows.filter((e) => e.box || e.written)
      .concat(forms.map((_f, i) => ofForm(i, `Form ${i + 1}`)).filter((e, i) => i > 0 && e.written));
  }

  const layout = nounLayoutOf(lang, category, String((forms[0] || {}).human || ""), nounKindOf(lang, forms));
  if (layout) {
    const boxes = nounBoxes(lang, layout, nounKindOf(lang, forms) === "uncountable");
    const { at, extras } = placeNounForms(forms, boxes, layout);
    return boxes.flatMap((box): Entry[] => {
      const i = box.key in at ? at[box.key] : -1;
      if (i >= 0) {
        return [
          ofForm(i, box.title, i === 0 ? "" : boxOf(box.title), `box:${box.key}`),
          ...(box.unasked ? [] : pronouns(i, true)),
        ];
      }
      return [{
        key: `box:${box.key}`, title: box.title, form: {}, at: { kind: "box", box }, box: boxOf(box.title), boxLabel: box.title,
        written: false, english: true, pictures: true, records: !box.unasked,
      }];
    }).concat(extras.flatMap((i) => [ofForm(i, "Other form"), ...pronouns(i, true)]));
  }

  const own = forms.map((_f, i) => ofForm(i, i ? `Form ${i + 1}` : spec && !spec.perForm ? cap(baseName(spec)) : "The word"))
    .filter((e, i) => !i || e.written);
  if (!spec) return own;
  if (spec.perForm) return own.flatMap((e) => [e, ...pronouns((e.at as { i: number }).i)]);
  const named = tensesOf(spec).length > 1;
  return own.slice(0, 1).concat(ofCells("", (row, person) => {
    const name = person.label || person.id;
    const title = cap(named ? `${row.label} · ${name}` : name);
    return { title, box: boxOf(title), boxLabel: title };
  }), own.slice(1));
}

/* ---- the boxes to tick ---- */

/** The parts of a form, and the parts of a card. A form's own box has an
    id of its own: see Entry. */
export const PARTS = ["ar", "lat", "en", "rec", "img"] as const;
export type Part = (typeof PARTS)[number];
export const ABOUT = ["kind", "property", "lexical", "description", "groups"] as const;
export type About = (typeof ABOUT)[number];
export const SENTENCES = "sentences";

export interface TickBox {
  id: string;
  label: string;
  group: "word" | "about" | "forms";
  /** How many of the cards can hold it, and how many of those have not. */
  of: number;
  missing: number;
  note: string;
}

/** What is asked of one form, given the ticks. */
export function partsAsked(e: Entry, ticks: ReadonlySet<string>): Part[] {
  const own = !!e.box && ticks.has(e.box);
  if (e.box && !own && !e.written) return [];
  return PARTS.filter((p) => {
    if (p === "en" && !e.english) return false;
    if (p === "rec" && !e.records) return false;
    if (p === "img" && !e.pictures) return false;
    return ticks.has(p) || (own && (p === "ar" || p === "lat" || p === "en"));
  });
}

const lacks = (e: Entry, p: Part): boolean =>
  p === "rec" ? !clipsOf(e.form).length
    : p === "img" ? !((e.form.images || []).length) && !e.form.noPicture
      : !said(e.form[p]);

/** Which facts about the word a card can hold, and whether each is missing. */
export function aboutOf(d: Laid, card: Card): Partial<Record<About, boolean>> {
  if (d.shape !== "word") return {};
  const { lang, category, forms } = d;
  const lead = forms[0] || {};
  const out: Partial<Record<About, boolean>> = {};
  if (categoryChoices(lang).length) out.kind = !card.category;
  const dims = cardDims(lang, category);
  if (category && dims.length) {
    const layout = nounLayoutOf(lang, category, String(lead.human || ""), nounKindOf(lang, forms));
    const gender = layout === "single" && answerDims(lang, category).some((x) => x.field === "gender");
    out.property = dims.some((x) => !said(lead[x.field]) || lead[x.field] === "na") || (gender && (!said(nounGenderOf(forms)) || nounGenderOf(forms) === "na"));
  }
  const lexical = lang.lexical;
  if (lexical && asksLexical(lang, { category, value: lead[lexical.key] })) out.lexical = !said(lead[lexical.key]) || (!!lang.englishMany && !said(lead.enMany));
  out.description = !said(lead[DESC]);
  /* Groups are for blanks, which a language of plain cards has none of. */
  if (!hasSlots(lead) && !lang.basicOnly) out.groups = !fillNames(card).length;
  return out;
}

/** What one card is asked, given the ticks: nothing, where it can hold none
    of them. */
export const canBeAsked = (card: Card, lang: Lang, ticks: ReadonlySet<string>): boolean => {
  const d = laidOut(card, lang);
  const about = aboutOf(d, card);
  return ABOUT.some((a) => ticks.has(a) && a in about) || entriesOf(d).some((e) => partsAsked(e, ticks).length > 0);
};

const WORD_LABEL: Record<Part, string> = { ar: "The word", lat: "Transliteration", en: "English", rec: "Recording", img: "Image" };

/** The boxes these cards can hold, with how many lack each. */
export function boxesFor(cards: Card[], langOf: (card: Card) => Lang): TickBox[] {
  const found = new Map<string, TickBox & { kinds: Set<string> }>();
  const labels = new Map<string, Set<string>>();
  const count = (id: string, group: TickBox["group"], label: string, missing: boolean, kind = "") => {
    const b = found.get(id) || { id, group, label, of: 0, missing: 0, note: "", kinds: new Set<string>() };
    b.of += 1;
    if (missing) {
      b.missing += 1;
      b.kinds.add(kind);
    }
    found.set(id, b);
    labels.set(id, (labels.get(id) || new Set<string>()).add(label));
  };
  const forms: string[] = [];
  for (const card of cards) {
    const lang = langOf(card);
    const d = laidOut(card, lang);
    const entries = entriesOf(d);
    const written = entries.filter((e) => e.written || !e.box);
    for (const p of PARTS) {
      const can = written.filter((e) => partsAsked({ ...e, box: "" }, new Set([p])).length);
      if (!can.length) continue;
      const label = p === "ar" ? lang.scriptLabel : p === "lat" ? lang.translitLabel : WORD_LABEL[p];
      /* A picture belongs to the card: one on any form is enough. */
      count(p, "word", label || WORD_LABEL[p], p === "img" ? can.every((e) => lacks(e, p)) : can.some((e) => lacks(e, p)));
    }
    const about = aboutOf(d, card);
    for (const a of ABOUT) {
      if (!(a in about)) continue;
      const label = a === "kind" ? "Kind of word"
        : a === "property" ? propertyLabel(lang, d.category)
          : a === "lexical" ? `${cap((lang.lexical || { label: "" }).label)}${lang.englishMany ? ", and English for more than one" : ""}`
            : a === "description" ? `Description in ${lang.name}` : "Groups";
      count(a, "about", label, !!about[a]);
    }
    const kind = categoryLabel(lang, d.category).toLowerCase();
    for (const id of new Set(entries.map((e) => e.box).filter(Boolean))) {
      const own = entries.filter((e) => e.box === id);
      if (!forms.includes(id)) forms.push(id);
      count(id, "forms", own[0].boxLabel, !own.some((e) => e.written), kind);
    }
  }
  const order = [...PARTS, ...ABOUT, ...forms] as string[];
  return order.flatMap((id) => {
    const b = found.get(id);
    if (!b) return [];
    const { kinds, ...box } = b;
    const names = [...(labels.get(id) || [])];
    const one = kinds.size === 1 ? [...kinds][0] : "";
    const noun = b.group === "forms" && one ? one : "card";
    return [{
      ...box,
      label: names.length === 1 ? names[0] : id === "property" ? "What is true of the word" : WORD_LABEL[id as Part] || names[0],
      note: b.missing ? `Missing on ${b.missing} ${b.missing === 1 ? noun : `${noun}s`}` : b.of === 1 ? "Already there" : `On all ${b.of}`,
    }];
  });
}

/* ---- new cards, one after another (the owner's 10b) ---- */

/** The boxes that only some kinds of word have, so the kind is asked too. */
export const needsKind = (id: string): boolean => id === "property" || id === "lexical" || id.startsWith("form:");

/**
 * What a new card can be asked, whatever kind of word it turns out to be:
 * the boxes of a card of every kind in this language. Its own word is not
 * among them, since no card is without one.
 */
export function boxesForNew(blank: Card, lang: Lang): TickBox[] {
  const kinds = ["", ...categoryChoices(lang).map((c) => c.value)];
  const cards = kinds.map((category) => ({ ...blank, category }) as Card);
  const names = new Map<string, string[]>();
  for (const card of cards) {
    const kind = categoryLabel(lang, String(card.category || ""));
    for (const id of new Set(entriesOf(laidOut(card, lang)).map((e) => e.box))) {
      if (id && kind) names.set(id, (names.get(id) || []).concat([kind]));
    }
  }
  return boxesFor(cards, () => lang)
    .filter((b) => b.id !== "ar")
    .map((b) => ({ ...b, missing: 0, note: (names.get(b.id) || []).join(", ") }));
}

/** Whether there is anything to ask about a new card: its word alone is not
    a question, so it waits as a draft (rowReady, for a card). */
export function readyCard(card: Card, lang: Lang): boolean {
  const all = ((card.forms || []) as Record<string, any>[]).filter((f) => said(f.ar));
  return all.some((f) => said(f.en) || said(f[DESC]) || (f.images || []).length > 0 || clipsOf(f).length > 0 ||
    (said(f.lat) && lang.translitDrilled !== false));
}

/* ---- the sentences to read at the end ---- */

export interface ReviewJob {
  card: Card;
  /** Too many to read: the blank is narrowed first. */
  over: boolean;
  /** From before sentences were reviewed: every one of them is here, since
      students see only the approved ones once any is saved. */
  legacy: boolean;
  parts: PartSentences[];
}

/**
 * The cards with sentences to read, and which (the owner's 7b and 9b): all
 * that wait on a sentence card that was picked, and on any other, those that
 * use one of the picked words. Worked out after the last card is filled in,
 * so the sentences those cards made are in it.
 */
export function reviewsFor(cards: Card[], partsFor: ReadonlyMap<string, PartSentences[]>, picked: ReadonlySet<string>): ReviewJob[] {
  const jobs: (ReviewJob & { own: boolean })[] = [];
  for (const card of cards) {
    const parts = partsFor.get(String(card.id));
    if (!parts || !needsReview(card)) continue;
    const state = stateFrom(card, parts);
    if (state.kind === "none" || !state.sentences) continue;
    const own = picked.has(String(card.id));
    const legacy = state.kind === "legacy";
    const review = reviewOf(card);
    const done = new Set([...((review && review.ok) || []), ...((review && review.no) || [])]);
    const waits = (s: Sentence) => legacy || !done.has(s.key);
    const uses = (s: Sentence) => own || Object.values(s.took || {}).some((t) => picked.has(String(t.card)));
    const lists = parts.map((p) => ({ ...p, list: p.list.filter((s) => waits(s) && uses(s)) }));
    if (!lists.some((p) => p.list.length)) continue;
    jobs.push({ card, own, legacy, over: state.over, parts: legacy ? parts : lists });
  }
  return jobs.sort((a, b) => Number(b.own) - Number(a.own)).map(({ own: _own, ...job }) => job);
}

/** How many sentences those are; one with too many to read counts for none. */
export const sentencesIn = (jobs: ReviewJob[]): number =>
  jobs.reduce((n, j) => n + (j.over ? 0 : j.parts.reduce((m, p) => m + p.list.length, 0)), 0);

/** A card's name for a heading: its word, and its English. */
export const faceOf = (card: Card): { ar: string; lat: string; en: string } => {
  const lead = leadOf(card) as Record<string, any>;
  return { ar: String(lead.ar || ""), lat: String(lead.lat || ""), en: String(lead.en || "") };
};
