/*
 * Improve (0.857): a text for an LLM that would raise a module's score, and
 * the LLM's answer read back into cards.
 *
 * The owner's answers (decision page "Improve a module"): the answer is
 * pasted in and checked before anything is saved, the teacher's own
 * material is used before anything new is made, changes to cards they have
 * are listed apart and never accepted for them, and a sentence with a blank
 * lists every sentence it makes, each with its own tick. Since 0.860 each
 * card is accepted, edited or rejected on its own. Since 0.865 the teacher
 * says what the module is about and how much may be added, and what comes
 * back beyond that is set apart. See DECISIONS.md, "Improve".
 *
 * Three steps, each pure, so all of it can be tested without a screen:
 *
 *   * `improveText` writes what the LLM is given;
 *   * `readAnswer` and `planFrom` turn its answer into entries to decide on,
 *     and say what was left out and why;
 *   * `resultOf` is what the accepted entries make: the cards as they would
 *     be. The new score is worked out from it and the save is made from it,
 *     so the two cannot disagree.
 *
 * What an LLM writes is not trusted: every word of it is checked against
 * the teacher's cards here, and nothing it says reaches a card unread.
 */
import type { Lang } from "./types.ts";
import { formsOf, leadOf, wordOf } from "./cards.ts";
import { answersOf } from "./answers.ts";
import { agreementOf, answerFields, categoriesOf, dimsFor, kindOf, splitForms, supportsContext } from "./languages.ts";
import { isDialog, isText, linesOf, pickedFrom, withPickedLines } from "./dialogs.ts";
import { isAsked } from "./scheduler.ts";
import { fillNames, fillsOf, isSentence, MAX_FILLS, RESERVED_READINGS, slotName, slotsIn, slotsOf, WORD_SLOT, cardRef } from "./variables.ts";
import { answersIn, formIn, formsToMeet, moduleQuality, SENTENCES_FOR_FORM, SENTENCES_FOR_WORD } from "./module-quality.ts";
import type { Quality, TaughtBy } from "./module-quality.ts";
import { cardSentences, REVIEW_CEILING } from "./review.ts";
import { longSentenceOf } from "./sentence-words.ts";
import { blankRow, rowToCard } from "./add-cards.ts";
import { remapIds, wordKey } from "./imports.ts";
import { isSetCard } from "./card-facts.ts";

type Held = Record<string, any>;

/** What the server keeps of a line of text, a scene, and its speakers. */
const MAX_CHARS = 400;
const MAX_LINES = 12;
const MAX_SPEAKERS = 4;
const MAX_USES = 24;
/** The longest note a teacher may add for the LLM. */
export const MAX_NOTE = 1000;
/** The longest line on what a module is about. */
export const MAX_TOPIC = 200;

/** What the teacher asks for (0.865, the owner's 15a, 16a and 17a): the
    module's topic, and how many new words and cards may come in at most;
    null is no limit. */
export interface Ask { topic: string; words: number | null; cards: number | null }
export const WORD_LIMITS = [0, 3, 10];
export const CARD_LIMITS = [5, 10, 20, null];
export const FIRST_ASK: Ask = { topic: "", words: 0, cards: 10 };
/** A new card's id before it is saved. */
export const NEW_ID = "new:";
export const isNew = (id: unknown): boolean => String(id || "").startsWith(NEW_ID);

const squeeze = (s: unknown): string => String(s ?? "").replace(/\s+/g, " ").trim();

/* ---- codes ---- */

/*
 * What a card is called in the text: "c" and six characters worked out
 * from its id. Worked out, not numbered, so an answer pasted a week later,
 * or on another device, still names the same cards. Two cards that come
 * out alike go by their whole ids.
 */
function shortOf(id: string): string {
  let h = 0x811c9dc5;
  let k = 0x3b9aca07;
  for (let i = 0; i < id.length; i++) {
    h = Math.imul(h ^ id.charCodeAt(i), 0x01000193) >>> 0;
    k = Math.imul(k ^ id.charCodeAt(i), 0x01000193) >>> 0;
  }
  const n = h.toString(36).padStart(7, "0") + k.toString(36).padStart(7, "0");
  return `c${n.slice(-10, -7)}${n.slice(-3)}`;
}

export function codesOf(cards: Held[]): { codeOf: (id: string) => string; idOf: (code: unknown) => string } {
  const byCode = new Map<string, string[]>();
  for (const c of cards) {
    const code = shortOf(String(c.id));
    byCode.set(code, (byCode.get(code) || []).concat([String(c.id)]));
  }
  const ids = new Set(cards.map((c) => String(c.id)));
  const alone = (code: string) => (byCode.get(code) || []).length === 1;
  return {
    codeOf: (id) => (alone(shortOf(id)) ? shortOf(id) : id),
    idOf: (raw) => {
      const said = String(raw ?? "").trim();
      if (ids.has(said)) return said;
      const code = said.toLowerCase();
      return alone(code) ? (byCode.get(code) as string[])[0] : "";
    },
  };
}

/** What a module is called in the text, so an answer pasted into another
    module can be told. */
export const moduleCode = (id: string): string => `m${shortOf(id).slice(1)}`;

/* ---- the text for the LLM ---- */

export interface ImproveContext {
  lang: Lang;
  module: { id: string; title: string };
  /** The module's cards. */
  held: Held[];
  /** The teacher's other cards in the language. */
  own: Held[];
  /** What counts as taught here — see QualityOptions.known. */
  known: Held[];
  /** Everything a blank can be filled from. */
  pool: Held[];
  taughtBy: TaughtBy;
  /** The names of the modules a card is in. */
  modulesOf?: (card: Held) => string[];
  /** Which of the module's cards another module teaches here too: taken
      out of this one, they still count as taught. */
  elsewhere?: Set<string>;
}

const q = (s: unknown) => JSON.stringify(squeeze(s));
const formNote = (form: Held, lang: Lang, kind: string): string => {
  const said = dimsFor(lang, kind).map((d) => {
    const v = String(form[d.field] || "");
    return v && v !== "na" ? v : "";
  }).filter(Boolean);
  const cell = [form.tense, form.person].map((x) => String(x || "")).filter(Boolean);
  return said.concat(cell).join(" ");
};

/* One card on one line: its code, what it is, its words, and what else
   an LLM needs to reuse it. */
function cardLine(card: Held, ctx: ImproveContext, codeOf: (id: string) => string, full: boolean): string {
  const { lang } = ctx;
  const bits: string[] = [codeOf(String(card.id))];
  const groups = fillNames(card);
  if (isDialog(card)) {
    bits.push(isText(card) ? "text" : "conversation", q(leadOf(card).en || card.name));
    const lines = (linesOf(card) as Held[]).map((l, i) =>
      `  line ${i + 1}: ${q(l.ar)} | ${q(l.lat)} | ${q(l.en)}${(l.uses || []).length ? ` | uses ${(l.uses as string[]).map(codeOf).join(", ")}` : ""}${pickedFrom(l) ? ` | is sentence ${codeOf(pickedFrom(l))}` : ""}`);
    return [bits.join(" | "), ...(full ? lines : [])].join("\n");
  }
  const sentence = isSentence(card) || kindOf(card, lang) !== "word";
  const kind = String(card.category || "");
  bits.push(sentence ? "sentence" : kind ? `word, ${kind}` : "word");
  const asked = (formsOf(card) as Held[]).map((f, i) => ({ f, i })).filter(({ f }) => squeeze(f.ar) && isAsked(f as never));
  const shown = full ? asked : asked.slice(0, 1);
  bits.push(shown.map(({ f, i }) => {
    const note = formNote(f, lang, kind);
    return `${full && asked.length > 1 ? `form ${i + 1}: ` : ""}${q(splitForms(String(f.ar || "")).join(" / "))} | ${q(splitForms(String(f.lat || "")).join(" / "))} | ${q(splitForms(String(f.en || "")).join(" / "))}${note ? ` (${note})` : ""}`;
  }).join(" ; "));
  if (!full && asked.length > 1) bits.push(`${asked.length} forms`);
  if ((card.uses || []).length) bits.push(`uses ${(card.uses as string[]).map(codeOf).join(", ")}`);
  if (groups.length) bits.push(`groups ${groups.join(", ")}`);
  if (card.drill === false) bits.push("never practised on its own");
  return bits.join(" | ");
}

const taughtLine: Record<TaughtBy, string> = {
  unit: "Taught here means: this module's own words, and those of the units before it in the course.",
  course: "Taught here means: the words of any module in this module's course.",
  deck: "Taught here means: this module's own words only, because it is in no course.",
};

const CHECK_NAMES: Record<string, string> = {
  words: "Words met in sentences", untaught: "No sentence uses a word that is not taught", sentences: "Sentences are linked to their words, and their blanks work",
  earlier: "Sentences bring back words from earlier units", recordings: "Recordings (the teacher's to do)", pictures: "Pictures (the teacher's to do)",
  pronunciation: "Pronunciation written", reviewed: "Sentences made from blanks are checked (the teacher's to do)",
  repeats: "No word is on two cards", long: "No sentence is too long", scene: "Has a conversation or a text",
};

/** How many sentences one card with blanks is asked to make, and at most
    (0.869, 20a): a student meets about four before the card is learnt. */
export const BLANK_MAKES = 6;
export const BLANK_MOST = 12;

/** What the LLM is given. */
export function improveText(ctx: ImproveContext, quality: Quality, note = "", ask: Ask = FIRST_ASK): string {
  const { lang, held, own, known, module } = ctx;
  const all = held.concat(own);
  const { codeOf } = codesOf(all);
  const say = String(lang.translitLabel || "Pronunciation").toLowerCase();
  const kinds = categoriesOf(lang).map((c) => c.id).filter((id) => id !== "verb" && id !== "pronoun");
  const knownIds = new Set(known.map((c) => String(c.id)));
  const taught = own.filter((c) => knownIds.has(String(c.id)) && !isDialog(c) && !isSentence(c) && kindOf(c, lang) === "word");
  const taughtIds = new Set(taught.map((c) => String(c.id)));
  /* With no new words asked for, the other words are of no use to it, and
     listing them invites them in (0.865). */
  const newWords = ask.words !== 0;
  const isWordCard = (c: Held) => !isDialog(c) && !isSentence(c) && kindOf(c, lang) === "word";
  const rest = own.filter((c) => !taughtIds.has(String(c.id)) && (newWords || !isWordCard(c)));
  const topic = squeeze(ask.topic).slice(0, MAX_TOPIC) || squeeze(module.title);
  const where = (c: Held) => {
    const names = ctx.modulesOf ? ctx.modulesOf(c) : [];
    return names.length ? ` | in ${names.map(q).join(", ")}` : "";
  };
  const listOf = (cards: Held[], full: boolean) =>
    cards.length ? cards.map((c) => cardLine(c, ctx, codeOf, full) + (full ? "" : where(c))).join("\n") : "(none)";
  const ours = new Set(all.map((c) => String(c.id)));

  const score: string[] = [];
  score.push(`Score now: ${quality.score === null ? "none yet" : `${quality.score} out of 100`}.`);
  score.push("", "Each part, and how much of it is earned:");
  for (const c of quality.checks) {
    if (c.applies) score.push(`- ${CHECK_NAMES[c.key] || c.key}: ${Math.round(c.share * 100)}%`);
  }
  score.push("", "What would raise it, most points first:");
  if (!quality.fixes.length) score.push("(nothing left)");
  for (const f of quality.fixes) {
    const about = (f.cards || []).filter((id) => ours.has(id)).map(codeOf);
    score.push(`- +${Math.max(1, Math.round(f.gain))} points: ${f.title}. ${f.text}${about.length ? ` Cards: ${about.join(", ")}.` : ""}`);
  }
  const short = quality.words.filter((w) => w.share < 1);
  if (short.length) {
    score.push("", "Sentences each word still needs, by form:");
    for (const w of short) {
      const lacks = w.forms.filter((f) => f.met < f.need).map((f) => `${q(splitForms(f.ar).join(" / "))} needs ${f.need - f.met} more`);
      if (lacks.length) score.push(`- ${codeOf(w.id)}: ${lacks.join("; ")}`);
    }
  }
  if (quality.untaught.length) {
    score.push("", "Words used in sentences here that are not taught here:");
    for (const u of quality.untaught) {
      score.push(`- ${codeOf(u.id)}${u.line !== undefined ? ` line ${u.line + 1}` : ""}: ${u.words.map((w) => {
        const have = ((u.have || {})[w] || []).filter((id) => ours.has(id));
        return `${q(w)}${have.length && newWords ? ` (the teacher has a card: ${have.map(codeOf).join(", ")})` : ""}`;
      }).join(", ")}`);
    }
  }
  if (quality.spotted.length) {
    score.push("", "Words that seem to be in a sentence but are not linked to it:");
    for (const s of quality.spotted) score.push(`- ${codeOf(s.cardId)}${s.line !== null ? ` line ${s.line + 1}` : ""} seems to use ${codeOf(s.wordId)}`);
  }
  const ready = Object.entries(quality.ready || {});
  if (ready.length) {
    score.push("", "Sentences the teacher already has, outside this module, that hold a word it needs:");
    for (const [word, ids] of ready) score.push(`- ${codeOf(word)}: ${ids.slice(0, 8).map(codeOf).join(", ")}`);
  }

  /* The kinds of word whose card holds a form for what they stand beside. */
  const agreeing = categoriesOf(lang).filter((c) => agreementOf(lang, c.id)).map((c) => `a word of kind ${c.id}`);
  const nounGender = dimsFor(lang, "noun").some((d) => d.field === "gender");
  const rules = [
    `This module is about: ${q(topic)}. It is small and focused on purpose. Keeping it on that topic matters more than the score: never add a card that isn't about it, even one that would win points.`,
    `Within that, raise the score. ${ask.cards === null ? "Add only the cards the score needs" : `Add ${ask.cards} cards at most in this answer, counting every \`word\`, \`sentence\`, \`conversation\`, \`text\` and \`add\` line. The teacher can ask again for more`}. Put the ones worth most points first, each word just before the first card that uses it. Fewer cards are better than weak ones. \`link\`, \`change\` and \`remove\` lines aren't counted.`,
    newWords
      ? `Bring in ${ask.words === null ? "as few new words as you can" : `${ask.words} new words at most`}, counting both \`word\` lines and \`add\` lines for word cards. None is better, if the module can do without.`
      : "Bring no new words into this module: no `word` lines, and no `add` lines for word cards. Where a sentence here uses a word that isn't taught, don't add the word, whatever a suggestion below says: use a `change` line that says it with words that are taught.",
    `Reuse before you create, in this order: (a) link words to sentences already in the module; (b) add a sentence the teacher already has; (c) write a new sentence from words that are already taught${newWords ? "; (d) add a word card the teacher already has; (e) make a new word card only when none of these works" : ""}.`,
    `Each word needs ${SENTENCES_FOR_WORD} sentences in this module, and each of its other forms ${SENTENCES_FOR_FORM}. Let one sentence serve several words where it stays natural.`,
    `Use only words that are taught here. ${taughtLine[ctx.taughtBy]} ${newWords ? "A card you add to the module counts as taught. " : ""}Common grammar words (in, on, from, not) don't need a card.`,
    ...(newWords ? [`If a new word is unavoidable, make its card and enough sentences for it to reach ${SENTENCES_FOR_WORD}, within the limits above.`] : []),
    `Keep every sentence to ${longSentenceOf(lang)} words or fewer, and natural in ${lang.name} exactly: not another dialect, and not a more formal version of the language. No filler, and no near copies of one sentence.`,
    `If the module has no conversation or text, write one from its words, ${MAX_LINES} lines at most.`,
    `Give every card its meaning in English and its ${say}, spelled the way the teacher's cards spell them.`,
    `Prefer sentences with blanks: one card then practises many words, so the module stays small. Use two blanks where a pattern allows it ("{{food}} is {{quality}}"), one where it doesn't, never more than two. Each card should make about ${BLANK_MAKES} sentences and never more than ${BLANK_MOST}: 3 words in one blank and 2 in the other, not 8 and 5. For more words, write another card with a different pattern, so that a word is met in different ways.`,
    "In a blank, list only words that make a natural sentence with every word of the other blank. Write out every sentence the card should make: the teacher approves each one, and those you did not write are left out.",
    "A blank's name is a group its words belong to, shared by every card: all the words of that name fill every blank of that name. So use a new name whenever the set of words differs.",
    ...(agreeing.length ? [
      `Agreement is done for you: ${agreeing.join(", ")} in a blank takes the form its card has for the word in the other blank. Name the card once, and write the form that agrees in \`makes\`. It works only if the noun's gender is written on its card and the other card has that form; where one is missing, use that word in an ordinary sentence instead.${nounGender ? " If a noun here has no gender after its meaning, suggest it with a `change` line." : ""}`,
    ] : []),
    "Don't write only blanks: add an ordinary sentence or two for words that fit no blank, and for variety.",
    "Never make a second card for a word that has one with the same meaning.",
    "Do not make verb cards: a verb needs a whole table, which the teacher writes. Use the verbs that are here.",
    "Link a sentence only to cards whose word is really in it.",
    "If you are not sure a native speaker would say something, still give it if it is useful, and mark it \"sure\": false.",
    "If a card in the module is clearly not about its topic, suggest taking it out with a `remove` line, and say why in a few words. Never suggest it for a word the module's other sentences use, unless they should go too, nor for one that is only general (a greeting, a number, a common verb). Most modules need none.",
    "Do not make recordings or pictures. The teacher does those.",
  ];
  /* The word an example leans on, where it may bring one in. */
  const n1 = newWords ? "n1" : "c777777";

  const example = [
    `{"do":"answer","module":"${moduleCode(module.id)}"}`,
    `{"do":"link","sentence":"c111111","words":["c222222","c333333"]}`,
    `{"do":"link","sentence":"c444444","line":2,"words":["c222222"]}`,
    `{"do":"add","card":"c555555","words":["c222222"]}`,
    ...(newWords ? [`{"do":"word","id":"n1","text":"…","say":"…","meaning":"…","kind":"noun"}`] : []),
    `{"do":"sentence","id":"n2","text":"…","say":"…","meaning":"…","words":["c222222","${n1}"]}`,
    `{"do":"sentence","id":"n3","text":"{{food}} {{quality}}","say":"{{food}} {{quality}}","meaning":"{{food}} is {{quality}}","words":[],"blanks":{"food":["c222222","c333333","${n1}"],"quality":["c444444","c555555"]},"makes":["…","…","…","…","…","…"]}`,
    `{"do":"conversation","id":"n4","title":"…","speakers":["…","…"],"lines":[{"who":1,"text":"…","say":"…","meaning":"…","words":["${n1}"]},{"who":2,"sentence":"n2"}]}`,
    `{"do":"text","id":"n5","title":"…","lines":[{"text":"…","say":"…","meaning":"…","words":["${n1}"]}]}`,
    `{"do":"change","card":"c111111","text":"…","say":"…","meaning":"…","words":["c222222"],"why":"…"}`,
    `{"do":"change","card":"c222222","form":2,"say":"…","why":"the pronunciation was missing"}`,
    ...(nounGender ? [`{"do":"change","card":"c222222","gender":"feminine","why":"its gender was missing"}`] : []),
    `{"do":"remove","card":"c888888","why":"…"}`,
  ];

  const nounDims = dimsFor(lang, "noun");
  const kindsLine = kinds.length ? `\`kind\` is one of: ${kinds.join(", ")}. Leave it out if none fits.` : "Leave `kind` out.";
  return [
    `# Improve a ${lang.name} module`,
    "",
    `You are helping a teacher of ${lang.name}. Below is one of their modules, "${squeeze(module.title)}": its cards, its quality score, what would raise it, and the rest of the teacher's material. Answer with the cards that would raise the score. The teacher will paste your answer into their app and check every card.`,
    "",
    "## Your instructions",
    "",
    ...rules.map((r, i) => `${i + 1}. ${r}`),
    ...(squeeze(note) ? ["", "## From the teacher", "", String(note).trim().slice(0, MAX_NOTE)] : []),
    "",
    "## How to answer",
    "",
    "Answer with one code block and nothing the teacher needs outside it. Each line in it is one JSON object on its own. The first line names the module. The kinds of line, with made-up codes:",
    "",
    "```",
    ...example,
    "```",
    "",
    "- Cards that exist are named by the code at the start of their line below (c and six characters). Cards you make are named n1, n2 and so on. Make a card before a line that uses it.",
    `- \`text\` is the ${lang.name}, \`say\` its ${say}, \`meaning\` its English.`,
    "- `words` names the word cards a sentence uses. A sentence with no `words` earns almost nothing.",
    ...(newWords ? [`- ${kindsLine} A noun may also say ${nounDims.length ? nounDims.map((d) => `"${d.field}" (${d.options.map((o) => o[0]).filter((v) => v !== "na").join(", ")})`).join(", ") : "nothing more"}.`] : []),
    "- `blanks` names, for each {{blank}}, the word cards that may fill it. The blank's name is a short English word, small letters. If a group listed on the cards already fits, use its name. The blank must be in `text`, `say` and `meaning`.",
    "- `makes` is every sentence the blank should make, written out in full.",
    "- `change` rewords a sentence the teacher already has, or fills in a missing pronunciation, meaning or gender. Leave out what stays the same. Use `form` or `line` for a card with several. Only change what wins points.",
    "- `remove` takes a card out of this module. It is not deleted.",
    "",
    "## The score",
    "",
    ...score,
    "",
    `## The module's cards (${held.length})`,
    "",
    `Each line: code | what it is | the ${lang.name} | the ${say} | the meaning | what else is known.`,
    "",
    listOf(held, true),
    "",
    `## Words from the teacher's other modules that are taught here (${taught.length})`,
    "",
    "Sentences may use these freely.",
    "",
    listOf(taught, false),
    "",
    `## The rest of the teacher's material (${rest.length})`,
    "",
    "Use these with an `add` line, which puts the card in this module.",
    "",
    listOf(rest, false),
    "",
  ].join("\n");
}

/* ---- reading the answer ---- */

/*
 * Every JSON object in a pasted answer, wherever it stands: one a line as
 * asked, in one array, spread over several lines, or with talk around it.
 * Found by its braces, minding strings, so `{{drink}}` inside one is not
 * mistaken for an object. One that cannot be read costs itself alone.
 */
export function readAnswer(raw: string): { items: Held[]; broken: number } {
  /* Invisible marks a chat may put round text written right to left. */
  const text = String(raw || "").replace(/[\u200e\u200f\u202a-\u202e\u2066-\u2069\ufeff]/g, "");
  const items: Held[] = [];
  let broken = 0;
  const take = (chunk: string): boolean => {
    for (const t of [chunk, chunk.replace(/,\s*([}\]])/g, "$1").replace(/[\r\n]+/g, " ")]) {
      try {
        const v = JSON.parse(t);
        if (!v || typeof v !== "object") return false;
        const inner = Object.values(v).find((x) => Array.isArray(x) && x.some((y) => y && typeof y === "object" && "do" in y));
        if ("do" in v) items.push(v);
        else if (inner) for (const x of inner as unknown[]) if (x && typeof x === "object") items.push(x as Held);
        else return false;
        return true;
      } catch {
        /* Tried again tidied, then given up on. */
      }
    }
    return false;
  };
  let i = 0;
  while (i < text.length) {
    if (text[i] !== "{") { i++; continue; }
    let depth = 0;
    let inside = false;
    let end = -1;
    for (let j = i; j < text.length; j++) {
      const ch = text[j];
      if (inside) {
        if (ch === "\\") j++;
        else if (ch === '"') inside = false;
      } else if (ch === '"') inside = true;
      else if (ch === "{") depth++;
      else if (ch === "}" && --depth === 0) { end = j; break; }
    }
    const line = text.indexOf("\n", i);
    if (end >= 0 && take(text.slice(i, end + 1))) { i = end + 1; continue; }
    /* Unreadable, or cut short: on to the next line, counting it only
       where it looked like one of ours. */
    if (/^\{\s*"?do/.test(text.slice(i, i + 12))) broken++;
    i = line < 0 ? text.length : line + 1;
  }
  return { items, broken };
}

/* ---- the plan ---- */

export type EntryKind = "add" | "word" | "sentence" | "scene" | "link" | "change" | "remove";

/** One thing the LLM proposes, with a tick of its own. */
export interface Entry {
  /** Its kind and its line of the answer, so the same answer read again
      gives the same keys and what was decided still fits. */
  key: string;
  /** Which of the answer's items it came from: what an edit rewrites. */
  item: number;
  kind: EntryKind;
  /** The card it makes, or the id of the one it is about. */
  id: string;
  card?: Held;
  /** Which of a conversation's lines, from 0. */
  line?: number;
  form?: number;
  /** For a card the teacher has, put in the module: whether it is a word. */
  isWord?: boolean;
  /** The word cards a link, or an added sentence, is linked to. */
  words: string[];
  /** For a change: what it says now, and what it would say. */
  was?: { ar: string; lat: string; en: string };
  now?: { ar: string; lat: string; en: string; gender?: string };
  why?: string;
  /** Whether a recording is of words that would change. */
  losesRecording?: boolean;
  unsure?: boolean;
  /** For a sentence with a blank: the words each blank is to take. */
  blanks?: Record<string, string[]>;
  /** And every sentence it makes, with whether the LLM wrote it out. */
  makes?: { key: string; ar: string; lat: string; en: string; meant: boolean }[];
}

export interface Plan {
  entries: Entry[];
  /** What was left out, each in a line for the teacher. */
  problems: string[];
  /** The answer was written for another module. */
  otherModule: boolean;
}

const bareText = (s: string) => squeeze(String(s || "").normalize("NFC").replace(/[\p{M}\p{P}\p{S}]/gu, " ")).toLowerCase();
/* Marks written over a letter join nothing: taken out, not spaced. */
const plainText = (s: string) => bareText(String(s || "").normalize("NFD").replace(/\p{M}/gu, ""));
const field = (x: unknown) => squeeze(typeof x === "string" ? x : "").slice(0, MAX_CHARS);
const noBraces = (s: string) => s.replace(/\{\{|\}\}/g, "");
const listed = (x: unknown): unknown[] => (Array.isArray(x) ? x : x === undefined || x === null ? [] : [x]);

/** The cards a blank would be filled from once `cards` are in place. */
const poolWith = (pool: Held[], cards: Held[]): Held[] => {
  const by = new Map(cards.map((c) => [String(c.id), c]));
  const out = pool.map((c) => by.get(String(c.id)) || c);
  const had = new Set(pool.map((c) => String(c.id)));
  return out.concat(cards.filter((c) => !had.has(String(c.id))));
};

/** A group's name put on a card, where it can be: not already there, and
    not past what a card may carry. */
const grouped = (card: Held, name: string): Held => {
  const had = fillNames(card);
  return fillsOf(card).includes(name) || had.length >= MAX_FILLS ? card : { ...card, fills: [...had, name] };
};

/** What the teacher wrote over the answer's items, by the item's place. */
export type Edits = Record<string, Held>;

export function planFrom(items: Held[], ctx: ImproveContext, edits: Edits = {}): Plan {
  const { lang, held, own, pool } = ctx;
  const all = held.concat(own);
  const { idOf } = codesOf(all);
  const byId = new Map(all.map((c) => [String(c.id), c]));
  const here = new Set(held.map((c) => String(c.id)));
  const entries: Entry[] = [];
  const problems: string[] = [];
  const made = new Map<string, Held>();
  let otherModule = false;
  let at = 0;
  let item = 0;

  const nameOf = (c: Held | undefined) => (c ? squeeze(splitForms(String(leadOf(c).ar || ""))[0] || leadOf(c).en || c.name) : "");
  const cardOf = (raw: unknown): Held | undefined => {
    const said = String(raw ?? "").trim();
    return made.get(said.toLowerCase()) || byId.get(idOf(said));
  };
  const isWord = (c: Held | undefined): boolean => !!c && !isDialog(c) && !isSentence(c) && kindOf(c, lang) === "word";
  /* The cards whose word is really in these texts: a link to any other
     would be said on the card and count for nothing. */
  const wordsIn = (raw: unknown, texts: string[], label: string): string[] => {
    const out: string[] = [];
    for (const r of listed(raw)) {
      const c = cardOf(r);
      if (!c || !isWord(c)) {
        problems.push(`${label}: linked to a word card that doesn't exist, so that link was left out.`);
        continue;
      }
      if (supportsContext(lang) && !texts.some((t) => formIn(t, formsToMeet(c).length ? formsToMeet(c) : [{ ar: wordOf(c).ar || "" }] as never, lang))) {
        problems.push(`${label}: ${nameOf(c)} isn't in it, so that link was left out.`);
        continue;
      }
      if (!out.includes(String(c.id)) && out.length < MAX_USES) out.push(String(c.id));
    }
    return out;
  };
  const fresh = (raw: unknown): string => {
    at += 1;
    const said = String(raw ?? "").trim().toLowerCase();
    return said && !made.has(said) ? said : `x${at}`;
  };
  const push = (e: Omit<Entry, "key" | "item">) => { entries.push({ key: `${e.kind}:${item}`, item, ...e }); };
  const textsOf = (c: Held) => (formsOf(c) as Held[]).filter((f) => isAsked(f as never)).flatMap((f) => answersIn(f.ar));

  const addWord = (x: Held) => {
    const ar = noBraces(field(x.text));
    if (!ar) return void problems.push("A new word with no word written was left out.");
    const kind = String(x.kind || "").trim().toLowerCase();
    const known = categoriesOf(lang).some((c) => c.id === kind);
    if (kind === "verb" || kind === "pronoun") return void problems.push(`${ar}: a new ${kind} card has to be written by hand, so it was left out.`);
    const row = { ...blankRow(), ar, en: field(x.meaning), lat: field(x.say) };
    const card: Held = { ...rowToCard(row, lang), id: `${NEW_ID}${fresh(x.id)}`, category: known ? kind : "" };
    if (kind === "noun") {
      for (const d of dimsFor(lang, kind)) {
        const v = String(x[d.field] || "").trim().toLowerCase();
        if (d.options.some((o) => o[0] === v)) card.forms[0][d.field] = v;
      }
    }
    /* A word the teacher has, by the import's own rule: the card they
       have stands in for it, so reusing wins even where the LLM missed it. */
    const twin = all.concat([...made.values()]).find((c) => isWord(c) && wordKey(c as never) === wordKey(card as never) &&
      meanings(c).some((m) => meanings(card).includes(m)));
    const code = String(x.id ?? "").trim().toLowerCase();
    if (twin) {
      if (code) made.set(code, twin);
      if (!here.has(String(twin.id)) && !isNew(twin.id) && !entries.some((e) => e.kind === "add" && e.id === twin.id)) {
        push({ kind: "add", id: String(twin.id), words: [], isWord: true });
      }
      return;
    }
    made.set(card.id.slice(NEW_ID.length), card);
    push({ kind: "word", id: card.id, card, words: [], unsure: x.sure === false });
  };

  const addSentence = (x: Held) => {
    const ar = field(x.text);
    if (!ar) return void problems.push("A new sentence with nothing written was left out.");
    const slots = slotsIn(ar);
    const card: Held = {
      ...rowToCard({ ...blankRow(), ar: noBraces(ar), en: noBraces(field(x.meaning)), lat: noBraces(field(x.say)) }, lang),
      id: `${NEW_ID}${fresh(x.id)}`, sentence: true,
      /* A sentence is listed by its name; its meaning, until the teacher
         writes another (0.860). */
      name: noBraces(field(x.name) || squeeze(splitForms(field(x.meaning))[0])).slice(0, 120),
    };
    const label = squeeze(ar);
    if (!slots.length) {
      const twin = all.find((c) => !isDialog(c) && (isSentence(c) || kindOf(c, lang) !== "word") && textsOf(c).some((t) => plainText(t) === plainText(ar)));
      if (twin) {
        const code = String(x.id ?? "").trim().toLowerCase();
        if (code) made.set(code, twin);
        const words = wordsIn(x.words, textsOf(twin), label);
        if (!here.has(String(twin.id))) push({ kind: "add", id: String(twin.id), words });
        else if (words.some((w) => !(twin.uses || []).includes(w))) push({ kind: "link", id: String(twin.id), words });
        return;
      }
      card.uses = wordsIn(x.words, [ar], label);
      made.set(card.id.slice(NEW_ID.length), card);
      return void push({ kind: "sentence", id: card.id, card, words: card.uses, unsure: x.sure === false });
    }

    /* A blank: its name as the app writes one, in all three texts. */
    const blanks: Record<string, string[]> = {};
    const asked: Held = x.blanks && typeof x.blanks === "object" ? x.blanks : {};
    const rename = (s: unknown) => field(s).replace(/\{\{([^{}]*)\}\}/g, (_, name) => `{{${slotName(name)}}}`);
    Object.assign(card.forms[0], { ar: rename(x.text), lat: rename(x.say), en: rename(x.meaning) });
    for (const slot of slotsOf(card.forms[0])) {
      const names = Object.keys(asked).filter((k) => slotName(k) === slot);
      blanks[slot] = [...new Set(names.flatMap((k) => listed(asked[k])).map(cardOf).filter(isWord).map((c) => String((c as Held).id)))];
    }
    const texts = [ar.replace(/\{\{[^{}]*\}\}/g, " ")];
    card.uses = wordsIn(x.words, texts, label);
    const fillers = fillersOf(blanks, (id) => byId.get(id) || [...made.values()].find((c) => c.id === id), all);
    if (typeof fillers === "string") return void problems.push(`${label}: ${fillers}, so it was left out.`);
    const parts = cardSentences(card, poolWith(pool, [...made.values()].concat(fillers)), lang);
    const list = parts.flatMap((p) => p.list);
    if (!list.length) return void problems.push(`${label}: no word fits its blank, so it was left out.`);
    if (parts.some((p) => p.cut) || list.length > REVIEW_CEILING) {
      return void problems.push(`${label}: its blank takes too many words to check, so it was left out.`);
    }
    const meant = new Set(listed(x.makes).map((s) => plainText(String(s))));
    made.set(card.id.slice(NEW_ID.length), card);
    push({
      kind: "sentence", id: card.id, card, words: card.uses, unsure: x.sure === false, blanks,
      makes: list.map((s) => ({ key: s.key, ar: s.ar, lat: s.lat, en: s.en, meant: meant.has(plainText(s.ar)) })),
    });
  };

  const addScene = (x: Held, text: boolean) => {
    const title = noBraces(field(x.title)).slice(0, 120);
    const people = text ? [] : listed(x.speakers).map((s) => squeeze(s).slice(0, 40)).filter(Boolean).slice(0, MAX_SPEAKERS);
    const label = title || (text ? "A text" : "A conversation");
    const lines: Held[] = [];
    for (const l of listed(x.lines) as Held[]) {
      if (!l || typeof l !== "object") continue;
      const from = l.sentence !== undefined ? cardOf(l.sentence) : undefined;
      const picked = from && !isDialog(from) && !isWord(from) ? from : undefined;
      const lead: Held = picked ? leadOf(picked) : {};
      const ar = picked ? squeeze(splitForms(String(lead.ar || ""))[0]) : noBraces(field(l.text));
      if (!ar || (picked && slotsIn(ar).length)) continue;
      const n = Math.round(Number(l.who)) || 1;
      lines.push({
        id: `l${lines.length + 1}`,
        who: text ? 0 : Math.max(0, Math.min(Math.max(people.length, 2) - 1, n - 1)),
        ar,
        en: picked ? squeeze(splitForms(String(lead.en || ""))[0]) : noBraces(field(l.meaning)),
        lat: picked ? squeeze(splitForms(String(lead.lat || ""))[0]) : noBraces(field(l.say)),
        clips: [], slowClips: [],
        uses: picked ? (picked.uses || []).slice() : wordsIn(l.words, [ar], label),
        ...(picked ? { from: String(picked.id) } : {}),
      });
    }
    if (lines.length < 2) return void problems.push(`${label}: fewer than two lines could be read, so it was left out.`);
    if (lines.length > MAX_LINES) problems.push(`${label}: only its first ${MAX_LINES} lines were kept.`);
    const card: Held = {
      id: `${NEW_ID}${fresh(x.id)}`, lang: lang.id, forms: [{ ar: "", en: title || label, lat: "" }], note: "", uses: [],
      speakers: text ? [] : people.length >= 2 ? people : ["A", "B"], you: null,
      ...(text ? { sceneKind: "text" } : {}),
      lines: lines.slice(0, MAX_LINES),
    };
    made.set(card.id.slice(NEW_ID.length), card);
    push({ kind: "scene", id: card.id, card, words: [], unsure: x.sure === false });
  };

  const lineAt = (card: Held, raw: unknown): { line?: number; lost?: boolean } => {
    if (!isDialog(card)) return {};
    const n = Math.round(Number(raw)) - 1;
    return n >= 0 && n < linesOf(card).length ? { line: n } : { lost: true };
  };

  const addLink = (x: Held) => {
    const card = cardOf(x.sentence ?? x.card);
    if (!card || isNew(card.id) || !here.has(String(card.id)) || isWord(card)) {
      return void problems.push("A link to a sentence that isn't in this module was left out.");
    }
    const { line, lost } = lineAt(card, x.line);
    if (lost) return void problems.push(`${nameOf(card)}: a link didn't say which line, so it was left out.`);
    const part: Held = line === undefined ? card : (linesOf(card) as Held[])[line];
    /* A line picked from a sentence has that sentence's links, read from
       it at every save: written on the line they would be gone again, so
       they go on the sentence. */
    if (line !== undefined && pickedFrom(part)) {
      const source = byId.get(pickedFrom(part));
      if (!source) return void problems.push(`${nameOf(card)}: a line of it is somebody else's sentence, so a link was left out.`);
      const links = wordsIn(x.words, textsOf(source), nameOf(source)).filter((w) => !(source.uses || []).includes(w));
      if (links.length) push({ kind: "link", id: String(source.id), words: links });
      return;
    }
    const texts = line === undefined ? textsOf(card) : answersIn(part.ar);
    const words = wordsIn(x.words, texts, nameOf(card)).filter((w) => !(part.uses || []).includes(w));
    if (words.length) push({ kind: "link", id: String(card.id), words, ...(line === undefined ? {} : { line }) });
  };

  const addOld = (x: Held) => {
    const card = cardOf(x.card);
    if (!card || isNew(card.id)) return void problems.push("A card that isn't in your material was left out.");
    if (here.has(String(card.id)) || entries.some((e) => e.kind === "add" && e.id === String(card.id))) return;
    const words = isWord(card) || isDialog(card) ? [] : wordsIn(x.words, textsOf(card), nameOf(card));
    push({ kind: "add", id: String(card.id), words, ...(isWord(card) ? { isWord: true } : {}) });
  };

  /* Out of this module only, and one by one (0.865, 19a). A word set's
     cards come and go as the set. */
  const addRemove = (x: Held) => {
    const card = cardOf(x.card);
    if (!card || !here.has(String(card.id))) return void problems.push("A card to take out that isn't in this module was left out.");
    if (isSetCard(card)) return void problems.push(`${nameOf(card)}: it is part of a word set, so take the set out by hand if you agree.`);
    if (entries.some((e) => e.kind === "remove" && e.id === String(card.id))) return;
    push({ kind: "remove", id: String(card.id), words: [], why: field(x.why) });
  };

  const addChange = (x: Held) => {
    const card = cardOf(x.card);
    if (!card || isNew(card.id)) return void problems.push("A change to a card that isn't yours was left out.");
    const name = nameOf(card);
    const byHand = (why: string) => void problems.push(`${name}: ${why}, so change it by hand if you agree.`);
    if (!here.has(String(card.id))) return byHand("it isn't in this module");
    const { line, lost } = lineAt(card, x.line);
    if (lost) return void problems.push(`${name}: a change didn't say which line, so it was left out.`);
    const form = line === undefined ? Math.max(0, (Math.round(Number(x.form)) || 1) - 1) : undefined;
    const part = (line !== undefined ? (linesOf(card) as Held[])[line] : (formsOf(card) as Held[])[form as number]) as Held | undefined;
    if (!part) return void problems.push(`${name}: a change named a form it doesn't have, so it was left out.`);
    if (line !== undefined && pickedFrom(part)) return byHand("that line is a sentence card of its own");
    /* A noun's gender, only where nobody has written one (0.869). */
    const genders = line === undefined && !part.gender && isWord(card) ? dimsFor(lang, String(card.category || "")).find((d) => d.field === "gender") : undefined;
    const gender = genders && genders.options.map((o) => o[0]).find((v) => v !== "na" && v === String(x.gender || "").trim().toLowerCase());
    const was = { ar: squeeze(part.ar), lat: squeeze(part.lat), en: squeeze(part.en) };
    const now: NonNullable<Entry["now"]> = { ar: field(x.text) || was.ar, lat: field(x.say) || was.lat, en: field(x.meaning) || was.en };
    const sameWords = now.ar === was.ar && now.lat === was.lat && now.en === was.en;
    if (sameWords && !gender) return;
    if (!sameWords && answersOf(part, answerFields()).length > 1) return byHand("it accepts several answers");
    if (gender) now.gender = gender;
    if (now.ar !== was.ar) {
      if (line === undefined && isWord(card)) return byHand("the LLM would change the word itself");
      if (slotsIn(was.ar).length || slotsIn(now.ar).length) return byHand("it has a blank");
    }
    /* The links it has whose word is still there, in this or another of
       its versions. */
    const stillIn = (): string[] => {
      const texts = answersIn(now.ar).concat(line !== undefined ? [] : (formsOf(card) as Held[]).filter((_, i) => i !== form).flatMap((f) => answersIn(f.ar)));
      return ((line !== undefined ? part.uses : card.uses) || []).filter((id: string) => {
        const w = byId.get(id);
        return !!w && isWord(w) && texts.some((t) => formIn(t, formsToMeet(w), lang));
      });
    };
    const words = now.ar === was.ar ? [] : [...new Set(wordsIn(x.words, [now.ar], name).concat(stillIn()))];
    const recorded = ["clips", "slowClips", "recs"].some((k) => Array.isArray(part[k]) && part[k].length);
    push({
      kind: "change", id: String(card.id), was, now, words, why: field(x.why), unsure: x.sure === false,
      ...(line === undefined ? { form } : { line }),
      ...(now.ar !== was.ar && recorded ? { losesRecording: true } : {}),
    });
  };

  for (const [i, written] of items.entries()) {
    item = i;
    const x = edits[i] || written;
    const what = String(x.do || "").trim().toLowerCase();
    if (what === "answer") otherModule = !!x.module && String(x.module).trim().toLowerCase() !== moduleCode(ctx.module.id);
    else if (what === "word") addWord(x);
    else if (what === "sentence") addSentence(x);
    else if (what === "conversation" || what === "text") addScene(x, what === "text");
    else if (what === "link") addLink(x);
    else if (what === "add") addOld(x);
    else if (what === "change") addChange(x);
    else if (what === "remove") addRemove(x);
    else problems.push("A line the app doesn't understand was left out.");
  }
  return { entries, problems: [...new Set(problems)], otherModule };
}

const meanings = (c: Held): string[] => splitForms(String(wordOf(c).en || "")).map((m) => m.trim().toLowerCase()).filter(Boolean);

/* The cards that fill these blanks, carrying the blank's name as a group;
   or why they cannot. A name the app keeps for itself (a kind of word, a
   reading), or another card's own ID, is not a group to put on a card. */
function fillersOf(blanks: Record<string, string[]>, find: (id: string) => Held | undefined, cards: Held[]): Held[] | string {
  const out = new Map<string, Held>();
  for (const [slot, ids] of Object.entries(blanks)) {
    for (const id of ids) {
      const card = out.get(id) || find(id);
      if (!card) continue;
      if (fillsOf(card, WORD_SLOT).includes(slot)) continue;
      const kept = slot === WORD_SLOT || RESERVED_READINGS.includes(slot) ||
        cards.some((c) => cardRef(c) === slot || String(c.category || "") === slot);
      if (kept) return `its blank is named "${slot}", which the app already uses for something else`;
      out.set(id, grouped(card, slot));
    }
  }
  return [...out.values()];
}

/** What was decided on each entry, by key. One not in it is still to
    check, and is not added (the owner's 10a). */
export type Said = Record<string, "ok" | "no">;

/** Whether an entry is only ever accepted by itself: a change to a card
    the teacher has (5a), one to take out (19a), or one more than was asked
    for (18a). */
export const byItself = (e: Entry, extra: Set<string>): boolean => e.kind === "change" || e.kind === "remove" || extra.has(e.key);

/** The rest accepted, all but those. */
export function restAccepted(plan: Plan, said: Said, extra: Set<string> = new Set()): Said {
  const out: Said = { ...said };
  for (const e of plan.entries) if (!byItself(e, extra) && !out[e.key]) out[e.key] = "ok";
  return out;
}

/**
 * What the answer holds beyond what was asked for (0.865), by key: words
 * past the limit on words, cards past the limit on cards, and any card
 * that uses a word so left over. In the answer's order, which the text asks
 * to be the most useful first. Only counted, never judged: whether a card
 * is on the topic is the teacher's to say.
 */
export function extrasOf(plan: Plan, ask: Ask): Set<string> {
  const extra = new Set<string>();
  const joins = plan.entries.filter((e) => ["add", "word", "sentence", "scene"].includes(e.kind));
  const isWord = (e: Entry) => e.kind === "word" || !!e.isWord;
  const uses = (e: Entry) => joins.some((w) => isWord(w) && extra.has(w.key) && w.key !== e.key && wordsOf(e).includes(w.id));
  for (const e of ask.words === null ? [] : joins.filter(isWord).slice(ask.words)) extra.add(e.key);
  let n = 0;
  for (const e of joins) {
    if (extra.has(e.key)) continue;
    if (uses(e) || (ask.cards !== null && n >= ask.cards)) extra.add(e.key);
    else n += 1;
  }
  /* A word named after the card that uses it, and past the limit itself. */
  for (const e of joins) if (!isWord(e) && uses(e)) extra.add(e.key);
  return extra;
}

/** Whether one of a blank's sentences is ticked: as the teacher left it, or
    else where the LLM wrote it out. */
export const makeOn = (e: Entry, m: { key: string; meant: boolean }, makes: Record<string, boolean>): boolean =>
  makes[`${e.key}|${m.key}`] ?? m.meant;

/** The accepted entries and the ticked sentences of theirs, for resultOf. */
export function ticksOf(plan: Plan, said: Said, makes: Record<string, boolean> = {}): Set<string> {
  const out = new Set<string>();
  for (const e of plan.entries) {
    if (said[e.key] !== "ok") continue;
    out.add(e.key);
    for (const m of e.makes || []) if (makeOn(e, m, makes)) out.add(`${e.key}|${m.key}`);
  }
  return out;
}

/** The word cards an entry leans on: linked, on its lines, or in a blank. */
export const wordsOf = (e: Entry): string[] => [...new Set([
  ...e.words,
  ...(((e.card && e.card.lines) || []) as Held[]).flatMap((l) => (l.uses || []) as string[]),
  ...Object.values(e.blanks || {}).flat(),
])];

/** The other proposals that use a word, not yet rejected: what rejecting
    it leaves with a word nobody teaches (12a). */
export const usersOf = (plan: Plan, e: Entry, said: Said): Entry[] =>
  plan.entries.filter((o) => o.key !== e.key && said[o.key] !== "no" && wordsOf(o).includes(e.id));

/** How an answer names a card: the code it gave a new one, or an id. */
export const refOf = (id: string): string => (isNew(id) ? id.slice(NEW_ID.length) : id);

/** The word cards really in a text, of these: what an edited sentence may
    be linked to. */
export function wordsFound(text: string, cards: Held[], lang: Lang): Held[] {
  const bare = text.replace(/\{\{[^{}]*\}\}/g, " ");
  if (!squeeze(bare) || !supportsContext(lang)) return [];
  return cards.filter((c) => {
    if (isDialog(c) || isSentence(c) || kindOf(c, lang) !== "word") return false;
    const forms = formsToMeet(c);
    return !!formIn(bare, (forms.length ? forms : [{ ar: String(wordOf(c).ar || "") }]) as { ar: string }[], lang);
  });
}

/* ---- what the ticked entries make ---- */

export interface Result {
  /** New cards, words first, then sentences, then scenes: the order they
      are saved in, so each names only cards already there. */
  made: Held[];
  /** Cards the teacher has, linked, grouped or put in the module: their
      words untouched. */
  touched: Held[];
  /** Which of those were accepted into the module, by id: what is published
      with the new cards where it isn't already (0.863). */
  added: string[];
  /** Which leave the module, by id: they are among `touched`. */
  removed: string[];
  /** And those whose words change, as they would be. */
  changed: Held[];
  /** Which made sentences are approved and which struck, by card. */
  reviews: Record<string, { ok: string[]; no: string[] }>;
}

export function resultOf(plan: Plan, ticked: Set<string>, ctx: ImproveContext): Result {
  const old = new Map(ctx.held.concat(ctx.own).map((c) => [String(c.id), c]));
  const on = plan.entries.filter((e) => ticked.has(e.key));
  const news = new Set(on.filter((e) => e.card).map((e) => e.id));
  /* A card of the module's, as far as this goes: one that exists, or a
     new one that is ticked. */
  const stands = (id: string) => !isNew(id) || news.has(id);
  const touched = new Map<string, Held>();
  const now = (id: string): Held => touched.get(id) || (old.get(id) as Held);
  const uses = (had: string[] | undefined, more: string[]) => [...new Set((had || []).concat(more.filter(stands)))].slice(0, MAX_USES);
  const made = new Map<string, Held>();
  const reviews: Result["reviews"] = {};
  const into = (c: Held): Held => ({ ...c, decks: [...new Set((c.decks || []).concat([ctx.module.id]))] });

  for (const kind of ["word", "sentence", "scene"] as EntryKind[]) {
    for (const e of on) {
      if (e.kind !== kind || !e.card) continue;
      const card = into({ ...e.card, uses: uses([], e.card.uses || []) });
      if (card.lines) {
        card.lines = card.lines.map((l: Held) => {
          const { from, ...rest } = l;
          return { ...rest, uses: uses([], l.uses || []), ...(from && stands(from) ? { from } : {}) };
        });
      }
      if (e.makes) {
        const ok = e.makes.filter((m) => ticked.has(`${e.key}|${m.key}`)).map((m) => m.key);
        const no = e.makes.filter((m) => !ticked.has(`${e.key}|${m.key}`)).map((m) => m.key);
        card.review = { ok, no };
        reviews[e.id] = { ok, no };
      }
      made.set(e.id, card);
    }
  }
  for (const e of on) {
    if (e.kind === "remove") {
      const card = now(e.id);
      touched.set(e.id, { ...card, decks: (card.decks || []).filter((id: string) => id !== ctx.module.id) });
    } else if (e.kind === "add") {
      const card = now(e.id);
      touched.set(e.id, into(e.words.some(stands) ? { ...card, uses: uses(card.uses, e.words) } : card));
    } else if (e.kind === "link") {
      if (!e.words.some(stands)) continue;
      const card = now(e.id);
      touched.set(e.id, e.line === undefined
        ? { ...card, uses: uses(card.uses, e.words) }
        : { ...card, lines: (linesOf(card) as Held[]).map((l, i) => (i === e.line ? { ...l, uses: uses(l.uses as string[], e.words) } : l)) });
    }
    /* A word that fills a ticked blank carries the blank's name. */
    for (const [slot, ids] of Object.entries(e.blanks || {})) {
      for (const id of ids) {
        const card = made.get(id) || (isNew(id) ? undefined : now(id));
        if (!card || fillsOf(card, WORD_SLOT).includes(slot)) continue;
        const next = grouped(card, slot);
        if (next === card) continue;
        if (made.has(id)) made.set(id, next);
        else touched.set(id, next);
      }
    }
  }
  const changed = new Map<string, Held>();
  for (const e of on) {
    if (e.kind !== "change" || !e.now) continue;
    const card = changed.get(e.id) || now(e.id);
    const reworded = !!e.was && e.was.ar !== e.now.ar;
    const patch = (part: Held): Held => {
      /* `answers` says the old words answer by answer, and a recording
         is of the words that were there. */
      const { answers, voices, ...rest } = part;
      if (!reworded) {
        const one = Array.isArray(answers) && answers.length === 1;
        /* Several answers are only here for a gender: they stay. */
        const kept = one ? { answers: [{ ...answers[0], lat: e.now!.lat }] } : Array.isArray(answers) && answers.length ? { answers } : {};
        return { ...rest, ...(voices ? { voices } : {}), ...kept, ...e.now };
      }
      return { ...rest, ...e.now, clips: [], slowClips: [], ...(part.recs ? { recs: [] } : {}) };
    };
    changed.set(e.id, e.line !== undefined
      ? { ...card, lines: (linesOf(card) as Held[]).map((l, i) => (i === e.line ? { ...patch(l), ...(reworded ? { uses: uses([], e.words) } : {}) } : l)) }
      : { ...card, forms: (formsOf(card) as Held[]).map((f, i) => (i === e.form ? patch(f) : f)), ...(reworded ? { uses: uses([], e.words) } : {}) });
  }
  return { made: [...made.values()], touched: [...touched.values()], added: on.filter((e) => e.kind === "add").map((e) => e.id),
    removed: on.filter((e) => e.kind === "remove").map((e) => e.id), changed: [...changed.values()], reviews };
}

/** The module and the pool as the result would leave them. */
export function after(result: Result, ctx: ImproveContext): { held: Held[]; pool: Held[]; known: Held[] } {
  const next = result.touched.filter((t) => !result.changed.some((c) => c.id === t.id)).concat(result.changed, result.made);
  /* A line picked from a sentence this touches says what the sentence
     now says, as the server will have it. */
  const byId = new Map(next.map((c) => [String(c.id), c]));
  const held = poolWith(ctx.held, next).filter((c) => (c.decks || []).includes(ctx.module.id))
    .map((c) => withPickedLines(c, (id) => byId.get(id) as Held));
  const ids = new Set(held.map((c) => String(c.id)));
  /* Taken out, a card is no longer taught here, unless another module that
     counts teaches it too. */
  const gone = new Set(result.removed.filter((id) => !ctx.elsewhere?.has(id)));
  return { held, pool: poolWith(ctx.pool, next), known: ctx.known.filter((c) => !ids.has(String(c.id)) && !gone.has(String(c.id))).concat(held) };
}

/** The module's quality once the result is in. */
export function qualityAfter(result: Result, ctx: ImproveContext, earlier: Held[] = []): Quality {
  const next = after(result, ctx);
  const byId = new Map(next.pool.concat(next.held).map((c) => [String(c.id), c]));
  return moduleQuality(next.held, {
    lang: ctx.lang, pool: next.pool, known: next.known, taughtBy: ctx.taughtBy,
    ...(earlier.length ? { earlier } : {}),
    cardById: (id) => byId.get(id),
  });
}

/** A card as it is sent once some new ones have their ids. */
export const settled = <T,>(card: T, ids: Map<string, string>): T => remapIds(card, ids);
