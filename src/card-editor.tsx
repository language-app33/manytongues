/*
 * Editing a card.
 *
 * Everything the card editor is made of, and nothing else: the editor
 * itself, the pieces it is built from — accepted answers, a form's
 * recordings, the table a verb's forms are laid out in, the deck picker,
 * the blank picker — and the small pure rules about what a card is and
 * what can be saved. It came out of spaces.tsx as one piece so that the
 * teaching space is the teaching space and the editor is the editor.
 *
 * The stored card stays one thing; this file only decides how it is edited.
 */
import React, { createContext, useContext, useState, useEffect, useId, useLayoutEffect, useMemo, useRef } from "react";
import * as API from "./courses-api.ts";
import type { Card, Module, Form, GrammarDim, Item, Lang, TenseExample, VerbExample, VerbPerson, VerbSpec, VerbTense } from "./types.ts";
import type { ExampleSentence } from "./examples.ts";
import { blankFits, extraBlank, pronounWordsOf, readTenseExample, rowCells, tenseExampleRows, tenseExamplesOf, tenseOthers, tenseSentence, COMMAND_ROW } from "./tense-examples.ts";
import type { PronounWords } from "./tense-examples.ts";
import { MAX_EXAMPLES, blankSentence, exampleCells, examplesRowOf, filledExample, othersOf, readExample, sentenceOf, verbExamplesOf, wishOf } from "./examples.ts";
import { wordsOffered } from "./context-index.ts";
import { longSentenceOf, sentenceWords, wordCount } from "./sentence-words.ts";
import { cellsIn, citationOf, citedWord, foldJoined, framesOf, isCell, isFrame, joinsOf, keepsApartIn, linkLoops, NO_PARTNER, partnerOf, personsOf, rowIdsOf, slotLinks, slotRows, tensesOf, waitsOnWord } from "./verbs.ts";
import { formsOf, leadOf, nameBehind, nameInFront, progressName, standIn, subFormsOf, wordOf } from "./cards.ts";
import { asksListener, heldPersons, listenerOf, listenersOf } from "./said-to.ts";
import { cardMatches } from "./search.ts";
import type { Node } from "./shared.tsx";
import { primePicture } from "./pictures.ts";
import {
  KIND_COUNTS,
  asksLexical,
  categoriesOf,
  categoryOf,
  answerDims,
  categoryLabel,
  cap,
  briefOf,
  cardDims,
  dimValues,
  specOf,
  tablesOf,
  answerFields,
  guessKind,
  kindOf,
  labelFor,
  supportsContext,
  scriptVars,
  verbOf,
  BARE_ROW,
  endRowsOf,
  saysAboutPersons,
  untoldMeanings,
  hasMarks,
  hasArticle,
  plainWordOf, agreementOf,
} from "./languages.ts";
import { CONVERSATION, MAX_SPEAKERS, TEXT, gapTokens, isDialog, isText, namedPart, pickedFrom, pickedLine, proseOf, sceneKindOf, sideOf } from "./dialogs.ts";
import type { SceneKind } from "./dialogs.ts";
import { castFill, castOf, castReport, filledScene, memberBase, memberLabel, newMember, recast, roleIn } from "./cast.ts";
import { reviewPool, sentencesOf } from "./review.ts";
import { GENERAL, UNCOUNTABLE, answerRows, answersOf, firstOfEach, isGeneral, meaningsOf, packAnswers, shownAlternatives } from "./answers.ts";
import { ADJECTIVE_IS_SLOT, asMeaning, ADJECTIVE_SLOT, cardRef, DEMONSTRATIVE_READING_SLOTS, DEMONSTRATIVE_SLOT, dropRail, fillNames, fillsOf, isLent, isSentence, MAX_FILLS, movedSlot, NOUN_READING_SLOTS, NOUN_SLOT, nounNumberOf, PRONOUN_SLOT, readingBase, readingNames, READING_SLOTS, refClash, renameSlot, RESERVED_READINGS, saidToPerson, slotName, slotsIn, slotsOf, slotTrouble, SPEAKER_COLUMNS, splitSlots, withoutSlot, withSlotAt, WORD_SLOT, wordsDir } from "./variables.ts";
import { agreeingBlanks, combosOf, mainFormOnly, EXAMPLES_CEILING, examplesOf, fillersFor, rowsLine, tensedBlanks, whyStarved } from "./card-facts.ts";
import type { Value } from "./variables.ts";
import { liftSubtypeTags } from "./subtype-tags.ts";
import { basicCard, droppedByBasic, opensAdvanced } from "./basic-card.ts";
import { DESC, DESC_EN, DESC_MAX, givenAway, storedDescription } from "./description.ts";
import { subtypeTakesCapitals, tickCapitals } from "./capitals.ts";
import { readSpan, spanTag } from "./numbers/spans.ts";
import type { Span } from "./numbers/spans.ts";
import { NUMBER_RANGES } from "./numbers/types.ts";
import { LEARNING_LANGUAGE, buttonWord, cardsLike, cardsSharingChange, sharedWith, wordChanges } from "./meanings.ts";
import type { WordChange } from "./meanings.ts";
import { MAX_IMAGES, shrinkImage } from "./images.ts";
import type { Answer } from "./answers.ts";
import {
  Button,
  splitAlternatives,
  joinAlternatives,
  CheckList,
  useSnackbar,
  useReach,
  CLIP_KINDS,
  ClipList,
  clipsOf,
  voicedClips,
  Field,
  Help,
  Icon,
  IconButton,
  SearchBox,
  iconNode,
  KeysButton,
  RadioGroup,
  Notice,
  Screen,
  Segmented,
  plural,
  PlayButton,
  useClipPlayer,
  useOffline,
  usePicture,
  usePageLock,
  useModalHold,
  useBack,
  ConfirmModal,
  Overlay,
  PickSheet,
  ChoiceSwitch,
  Popover,
  ModuleSwitch,
  ModulePickScreen,
  Locked,
  Pressable,
  AudioPrompt,
  AskedMeanings,
  AskedScript,
  Tabs,
  MoreMenu,
  SongBar,
  base64ToBlob,
  useSong,
} from "./shared.tsx";
import { MAX_SONG_BYTES, cleanMarks, clock as songClock, lineAt, songStart, megabytes, songField, songMime, songName, songOf } from "./song.ts";
import type { Song } from "./song.ts";
import type { SongPlayer } from "./shared.tsx";
import { noConnection } from "./net.ts";

/* A blank form carries every grammatical value any language might use, so a
   card written in one language is not quietly stripped when opened in
   another. Which of them the editor actually shows is the language's call. */
const blankForm = () => ({ ar: "", en: "", lat: "", clips: [], slowClips: [], ...dimValues({}) });

/*
 * A name for a form, so that something can point at it.
 *
 * A form used to be known by where it sat in the list, which is a fact
 * about the list: the pronouns a form takes on its end had nothing to name
 * as their own, and a form inserted above another moved every student's
 * schedule down a place. So a form gets a name when it is made, and keeps
 * it.
 *
 * Short and made here rather than asked for: nobody sees it, and the only
 * thing it has to be is different from the names already on this card.
 * Letters and digits, which is the shape the server stores an id in.
 */
const formName = (taken: { id?: string }[]): string => {
  const used = new Set((taken || []).map((f) => String((f && f.id) || "")));
  for (let tries = 0; tries < 50; tries++) {
    const made = `f${Math.random().toString(36).slice(2, 8)}`;
    if (!used.has(made)) return made;
  }
  /* Fifty collisions in a row is not a thing that happens; a name that is
     certainly free beats a loop that could go round for ever. */
  return `f${Date.now().toString(36)}`;
};

/* A turn nobody has written yet. No grammar on it: a line of a dialog is a
   thing somebody says, and whether it is singular or plural is a question
   about a word. `uses` is per line rather than per card, because a line is
   where a word actually turns up. */
/* A turn nobody has written yet, named so that a student's progress on it
   can point at something. Named here rather than on save, because a turn
   added and then moved is the same turn. */
const blankLine = (taken: { id?: string }[] = []) => ({
  id: formName(taken),
  who: 0, ar: "", en: "", lat: "", clips: [], slowClips: [], uses: [],
});

/* One answer, or several: a field per accepted answer, a + after the last
   to add another and a − on every extra. The box is the only thing that
   separates two answers: whatever is typed in one — a slash, a comma, a
   semicolon — is part of that answer (0.439). Stored as one string, an
   answer to a line (see ALT_SEP), which a one-line box cannot hold. The
   list is local state seeded from the stored string —
   deriving it on every render would drop an added field the moment it was
   added, because an empty answer joins to nothing. */
function Alternatives({ value, onChange, render, of = "", addLabel = "Add another accepted answer", moreLabel = "", headed = null }: {
  /** The Basic tab: this heading over the boxes with the + on its line,
      and each box after the first headed "Another accepted answer" with
      its − on that line. */
  headed?: Node;
  value?: string;
  onChange: (value: string) => void;
  /* The third argument is what to call this box out loud, where the label
     above it does not say on its own — see `of`. A caller drawing
     something that carries its own name ignores it. */
  render: (value: string, onChange: (v: string) => void, label: string | undefined) => Node;
  /**
   * Which form these belong to, where saying so is the only way to tell
   * them apart.
   *
   * A card whose forms are laid out in a table has four blocks of
   * identical fields under four headings, and a heading is not a label:
   * somebody reading the screen aloud would meet four boxes all called
   * "English" with no way to know which was the feminine's.
   */
  of?: string;
  addLabel?: string;
  /** Said once over the boxes after the first, where there are any. */
  moreLabel?: string;
}) {
  const [list, setList] = useState(() => splitAlternatives(value || ""));
  const locked = useContext(Locked);
  /*
   * What this last handed up, so a change made anywhere else comes back
   * down.
   *
   * The rows were read off the prop once and never again, which was
   * invisible for as long as typing here was the only thing that ever
   * wrote to the field. It is not any more: a blank is put into the card's
   * three fields at once from outside, and against a list that had stopped
   * listening that wrote to the card and changed nothing on screen — then
   * the next keystroke saved the stale rows back over it.
   *
   * Compared against what went up rather than against the list itself, so
   * an empty row somebody has just added — which packs away to nothing and
   * would otherwise look like an outside change — is left where it is.
   */
  const sent = useRef(value || "");
  useEffect(() => {
    if ((value || "") === sent.current) return;
    sent.current = value || "";
    setList(splitAlternatives(value || ""));
  }, [value]);
  const commit = (next: string[]) => {
    setList(next);
    const joined = joinAlternatives(next);
    sent.current = joined;
    onChange(joined);
  };
  const named = (i: number) =>
    of ? `English${list.length > 1 ? ` of accepted answer ${i + 1}` : ""} for ${of}` : undefined;
  return (
    <div className="at-alts">
      {headed && (
        <div className="at-answerheadrow">
          <span className="at-answerheadtext">
            <h4 className="at-answerhead">{headed}</h4>
            {list.length > 1 && <span className="at-answerheadnote">Multiple accepted answers</span>}
          </span>
        </div>
      )}
      {headed ? list.map((v, i) => (
        <div className="at-altrow at-altstack" key={i}>
          <div className="at-altfield">
            {render(v, (nv) => commit(list.map((x, j) => (j === i ? nv : x))), named(i))}
          </div>
          {i > 0 && (
            <IconButton icon="remove" label="Remove this answer" onClick={() => commit(list.filter((_, j) => j !== i))} />
          )}
        </div>
      )) : list.map((v, i) => (
        <React.Fragment key={i}>
        {i === 1 && moreLabel && <p className="at-fieldlede at-altsmore">{moreLabel}</p>}
        <div className="at-altrow">
          <div className="at-altfield">
            {render(v, (nv) => commit(list.map((x, j) => (j === i ? nv : x))), named(i))}
          </div>
          {list.length > 1 && (
            <IconButton
              icon="remove"
              label={of ? `Remove this answer for ${of}` : "Remove this answer"}
              onClick={() => commit(list.filter((_, j) => j !== i))}
            />
          )}
          {i === list.length - 1 && (
            <IconButton
              icon="add"
              label={of ? `${addLabel} for ${of}` : addLabel}
              onClick={() => commit(list.concat([""]))}
            />
          )}
        </div>
        </React.Fragment>
      ))}
      {/* Headed (the Basic tab), another answer is a worded link under the
          last box once it has something in it, not a bare + in the heading
          (0.735, the owner's 9a): a + beside "English" read as adding a
          language, and an empty second box was never what was meant. */}
      {headed && !locked && String(list[list.length - 1] || "").trim() !== "" && (
        <button
          type="button"
          className="at-addanswer"
          aria-label={of ? `${addLabel} for ${of}` : addLabel}
          onClick={() => commit(list.concat([""]))}
        >
          <Icon name="add" size={18} />
          Another accepted answer
        </button>
      )}
    </div>
  );
}

/*
 * What an answer is grammatically: one axis to a line.
 *
 * Number on one line, gender on the next, each with its values beside its
 * name and exactly one of them chosen — which is what a radio button is
 * for, and what these have been all along. They were a track of segmented
 * buttons per axis, each stacked under a label of its own, so three axes
 * came to six rows of furniture under a word of two syllables, and the
 * panel they sat in was taller than the fields it belonged to.
 *
 * Where a line is too narrow for the names — a phone, or an axis with
 * three long values — the values read as the abbreviations the pack gives
 * them instead: "sg. pl. N/A", which is what the card list has always
 * called them. Both are written into every row and the width of the panel
 * picks, so nothing is measured in JavaScript and the choice is made again
 * whenever the panel is a different width — a phone turned on its side,
 * the same card opened on a laptop.
 *
 * An axis a language does not insist on gets one more button than it has
 * values — *not set*, at the front. A radio cannot be un-clicked, and a
 * gender chosen by mistake with no way back is worse than a gender
 * nobody said.
 */
function GrammarRadios({ dims, values, onPick, of, bare }: {
  dims: GrammarDim[];
  values: Record<string, any>;
  onPick: (field: string, value: string) => void;
  /** Which answer these belong to, as a screen reader should hear it.
      Left out where they belong to the card, which has only one of each
      and needs nothing said to tell them apart. */
  of?: string;
  /** Without the axis's name in the row, for a caller whose own label has
      already asked the question. The name stays on the group, so nothing
      is lost to a screen reader. */
  bare?: boolean;
}) {
  /* What makes a row exclusive to the browser. A card shows several forms
     at once and each shows every answer it accepts, so a name built out of
     the axis alone would put every gender on the screen into one group —
     and arrowing through it would walk out of the answer being edited. */
  const id = useId();
  return (
    <div className={`at-answerdims${bare ? " bare" : ""}`}>
      {dims.map((dim) => (
        <div
          className="at-dimrow"
          role="radiogroup"
          aria-label={of ? `${dim.label} ${of}` : dim.label}
          key={dim.field}
        >
          {!bare && <span className="at-dimname">{dim.label}</span>}
          <span className="at-dimpicks">
            {(dim.required ? [] : [["", "not set", "—"] as [string, string, string]])
              .concat(dim.options.map(([v, label]) => [v, label, briefOf(dim, v)]))
              .map(([value, label, brief]) => (
                <label className="at-dimpick" key={value || "unset"}>
                  <input
                    type="radio"
                    name={`${id}-${dim.field}`}
                    checked={String(values[dim.field] || "") === value}
                    onChange={() => onPick(dim.field, value)}
                    aria-label={label}
                  />
                  {/* Said twice and heard once: the input carries the name
                      a screen reader reads, and these two are what the eye
                      gets — whichever of them the line has room for. */}
                  <span className="at-dimlong" aria-hidden="true">{label}</span>
                  <span className="at-dimbrief" aria-hidden="true">{brief}</span>
                </label>
              ))}
          </span>
        </div>
      ))}
    </div>
  );
}

/*
 * What is true of the whole card, one axis to a toggle.
 *
 * The same toggle App preferences sets the theme with: a card has one
 * answer to each of these and a teacher sets it once, so it is asked the
 * way a setting is rather than as a row of radios beside each answer's
 * own grammar. Each axis under its own name; a value's name loses its
 * article, which reads as a sentence in a list and as clutter on a button
 * ("a thing" is *Thing*). An axis a language does not insist on starts
 * with *Not set*, so a value chosen by mistake can be taken back.
 */
function GrammarToggles({ dims, values, onPick, bare }: {
  dims: GrammarDim[];
  values: Record<string, any>;
  onPick: (field: string, value: string) => void;
  /** Without the axis's name, where the caller's own label asks the
      question. */
  bare?: boolean;
}) {
  const name = (label: string) => {
    const plain = String(label || "").replace(/^an? /i, "");
    return plain.charAt(0).toUpperCase() + plain.slice(1);
  };
  return (
    <div>
      {dims.map((dim) => (
        <Field key={dim.field} label={bare ? undefined : dim.label}>
          <Segmented
            label={dim.label}
            options={(dim.required ? [] : [{ value: "", label: "Not set" }]).concat(
              dim.options.map(([v, label]) => ({ value: v, label: name(label) })),
            )}
            value={String(values[dim.field] || "")}
            onChange={(v) => onPick(dim.field, String(v))}
          />
        </Field>
      ))}
    </div>
  );
}

/*
 * The same list, where the language also has a transliteration — and each
 * answer's own grammar.
 *
 * An accepted answer, how it is said and what it is grammatically are one
 * row, because they are one thing. Two spellings are two words: "I'm happy"
 * said by a man and by a woman differ by a syllable and by a gender, and a
 * single "masculine" written over the pair described one of them and lied
 * about the other. Adding an answer
 * adds every cell; removing one removes them all. That is the guard against
 * the stored lists drifting out of step, and it is here because here is the
 * only place any of them is written.
 *
 * The grammar sits behind a toggle per row rather than on the face of it:
 * most cards accept one answer and want the language's default, and four
 * pickers under every row would bury the words the card is actually about.
 */
function ScriptAnswers({ lang, dims, rows, of = "", onEdit, onCommit, onRecord, ownRecorders, blanks, onRemoveBlank, pictures, headed = false, required = false }: {
  /** The basic form, alone on its tab: each answer's three parts headed
      — the script, how it is said, and what goes with it — and each
      answer after the first headed with its number. */
  headed?: boolean;
  required?: boolean;
  lang: Lang;
  /**
   * Which form of the card these boxes belong to, where saying so is the
   * only way to tell them apart.
   *
   * A card's own word needs nothing: there is one of it, and the heading
   * above says which card. Its other forms are three blocks of identical
   * fields under three headings, and a heading is not a label — somebody
   * reading the screen aloud would meet four boxes all called the same
   * thing and no way to know which was the feminine.
   */
  of?: string;
  /* The axes this *answer* is asked about — the kind of word's own list
     and not the pack's, less whatever is true of the card rather than of
     one of its answers: a preposition has neither number nor gender, and
     person-or-thing is asked once beside the kind of word. See answerDims.
     What is stored is never narrowed by this. */
  dims: GrammarDim[];
  /**
   * The answers as they stand, held by the form above.
   *
   * Lifted out of here in 0.217, when the recording button moved up onto
   * the form's own heading: the button has to know how many answers there
   * are — with one it is the form's, with two it belongs beside the word
   * it is of — and two components cannot each keep their own count of the
   * same list without eventually disagreeing about it.
   */
  rows: Answer[];
  onEdit: (i: number, patch: Partial<Answer>) => void;
  onCommit: (next: Answer[]) => void;
  onRecord: (i: number) => void;
  /** Whether each answer carries its own recording button. False where
      there is one of them and it rides in the heading instead. */
  ownRecorders: boolean;
  /* What a sentence's fields need in order to have blanks put into them,
     and nothing on a word: only a sentence may have one. Two bars per row
     rather than one, because the script and how it is said are two fields
     that must leave the same blanks, and the whole point of the bar is
     that keeping them in step is a tap. */
  blanks?: BlankWiring;
  /** What the cross on a blank means here — see BlankText. */
  onRemoveBlank?: (name: string) => void;
  /** The form's Add image button, drawn beside the first answer's Record:
      a picture belongs to the form rather than to one of its spellings,
      so it is offered once. */
  pictures?: Node;
}) {
  /* What a box is called: the field, which of the accepted answers it is
     where there is more than one, and which form of the card. */
  const named = (base: string, i: number) =>
    [base, rows.length > 1 ? ` of accepted answer ${i + 1}` : "", of ? ` for ${of}` : ""].join("");
  const [open, setOpen] = useState<number | null>(null);
  const commit = onCommit;
  const edit = onEdit;
  /* Read, the grammar is said rather than offered, and a recording that
     is there is opened to be listened to rather than to be made. */
  const locked = useContext(Locked);
  const grammarOf = (row: Answer) =>
    dims.map((d) => labelFor({ [d.field]: row[d.field] }, lang)).filter(Boolean).join(" ");
  return (
    <div className="at-alts">
      {rows.map((row, i) => (
        <React.Fragment key={i}>
        {/* Over the extra answers, once: what the boxes below the first are. */}
        {!headed && i === 1 && <p className="at-fieldlede at-altsmore">Other {lang.name} answers</p>}
        <div className={`at-answerpair${headed ? " headed" : ""}${headed && i > 0 ? " extra" : ""}`}>
          {headed && i === 0 && (
            <div className="at-answerheadrow">
              <span className="at-answerheadtext">
                <h4 className="at-answerhead">{lang.scriptLabel}{required && <Req />}</h4>
                {rows.length > 1 && <span className="at-answerheadnote">Multiple accepted answers</span>}
              </span>
            </div>
          )}
          {/* A further answer's box and its −, one row the width of the
              list, as English's are. */}
          <div className={headed && i > 0 ? "at-altrow at-altstack at-scriptrow" : "at-scriptcell"}>
          <div className="at-altfield">
            {blanks ? (
              <BlankField
                wiring={blanks}
                value={row.text}
                onChange={(v) => edit(i, { text: v })}
                label={lang.scriptLabel}
                lang={lang}
                script
              >
                {(box) => (
                  <ScriptInput
                    lang={lang}
                    value={row.text}
                    onChange={(v) => edit(i, { text: v })}
                    box={box}
                    onRemoveBlank={onRemoveBlank}
                  />
                )}
              </BlankField>
            ) : (
              <ScriptInput
                lang={lang}
                value={row.text}
                label={of ? named(lang.scriptLabel, i) : undefined}
                /* The language's own name for itself, which is the only
                   thing on this line saying which script is wanted now
                   that the heading above says "Arabic" and not "Arabic
                   script and transliteration". */
                placeholder={lang.scriptNative}
                onChange={(v) => edit(i, { text: v })}
              />
            )}
          </div>
          {headed && i > 0 && (
            <IconButton icon="remove" label="Remove this answer" onClick={() => commit(rows.filter((_, j) => j !== i))} />
          )}
          </div>
          {/* The buttons take a column of their own so that the answer and
              its pronunciation, stacked in the column beside them, line up
              with each other rather than one running past the other. */}
          {!headed && <div className="at-answeracts">
            {rows.length > 1 && (
              <IconButton
                icon="remove"
                label="Remove this answer"
                onClick={() => commit(rows.filter((_, j) => j !== i))}
              />
            )}
            {i === rows.length - 1 && (
              <IconButton
                icon="add"
                label="Add another accepted answer"
                onClick={() => commit(rows.concat([{ text: "", lat: "" }]))}
              />
            )}
          </div>}
          {headed && locked && !String(row.lat || "").trim() ? null : headed && locked && !blanks ? (
            /* Read, plain words — as wide as they are, so the recordings
               beside them take whatever is left of the line. */
            <span className="at-answersaid at-readsaid">{row.lat}</span>
          ) : blanks ? (
            <div className="at-answersaid">
              <BlankField
                wiring={blanks}
                value={row.lat}
                onChange={(v) => edit(i, { lat: v })}
                label={lang.translitLabel}
                lang={lang}
              >
                {(box) => (
                  <BlankText
                    box={box}
                    className="at-input"
                    value={row.lat}
                    label={named(lang.translitLabel, i)}
                    placeholder={translitHint(lang)}
                    onChange={(v) => edit(i, { lat: v })}
                    onRemove={onRemoveBlank}
                  />
                )}
              </BlankField>
            </div>
          ) : (
            <input
              className="at-input at-answersaid"
              value={row.lat}
              aria-label={named(lang.translitLabel, i)}
              placeholder={translitHint(lang)}
              onChange={(e) => edit(i, { lat: e.target.value })}
            />
          )}
          {/* What is true of this answer rather than of the card: what
              grammar it carries, and how it sounds. Both are answers about
              one of the words above and not about the pair of them, and
              both are written small and under it for that reason.

              The recordings were a field of their own further down, level
              with the English — which said a recording was a third thing
              the card had, beside the word and its meaning. It is not: it
              is one of the accepted answers, said out loud, and a card
              that accepts two had one set of clips over the pair. */}
          {/* Headed, the recordings sit beside the transliteration they
              go with, in the buttons' column. */}
          <div className={`at-answerabout${headed ? " inline" : ""}`}>
            {dims.length > 0 && locked && grammarOf(row) && (
              <span className="at-answergram">{grammarOf(row)}</span>
            )}
            {dims.length > 0 && !locked && (
              <Button
                variant="ghost"
                size="sm"
                aria-label={
                  rows.length > 1 ? `Grammar of accepted answer ${i + 1}` : "Grammar of this answer"
                }
                onClick={() => setOpen((v) => (v === i ? null : i))}
              >
                {grammarOf(row) || "Grammar"}
                <Icon name={open === i ? "chevronUp" : "chevronDown"} />
              </Button>
            )}
            {/* Read, each recording is played where it is. */}
            {ownRecorders && locked && headed && <AudioPrompt compact recs={clipsOf(row)} />}
            {ownRecorders && !(locked && headed) && (
              <Button
                variant="ghost"
                size="sm"
                icon="mic"
                iconSize={17}
                /* A shade larger than the grammar button beside it, which
                   is a word and a chevron; this is the one thing on the
                   line a teacher taps to leave the screen, and it was
                   reading as the smaller of the two. Both keep the same
                   box, because the row stretches them together. */
                className="at-answerrec"
                reads={locked && clipsOf(row).length > 0}
                /* Nothing to record until there is a word to say. The same
                   rule a cell of a table follows — see CellFields. */
                disabled={!String(row.text || "").trim()}
                aria-label={soundLabel(clipsOf(row).length, named("Recordings", i))}
                onClick={() => onRecord(i)}
              >
                {soundOf(clipsOf(row).length)}
              </Button>
            )}
            {i === 0 && !headed && pictures}
          </div>
          {dims.length > 0 && open === i && (
            <div className="at-answergrammar">
              <GrammarRadios
                dims={dims}
                values={row}
                of={`of accepted answer ${i + 1}`}
                onPick={(field, v) => edit(i, { [field]: v })}
              />
            </div>
          )}
        </div>
        </React.Fragment>
      ))}
      {/* Headed, another spelling is a worded link under the last one once
          it is written (0.735, the owner's 9a), as English's is. */}
      {headed && !locked && String((rows[rows.length - 1] || { text: "" }).text || "").trim() !== "" && (
        <button
          type="button"
          className="at-addanswer"
          aria-label="Add another accepted answer"
          onClick={() => commit(rows.concat([{ text: "", lat: "" }]))}
        >
          <Icon name="add" size={18} />
          Another way to write it
        </button>
      )}
    </div>
  );
}

/* The empty transliteration box's example: its name, then one of the
   language's own, so a teacher sees what kind of thing goes there. */
export const translitHint = (lang: Lang): string => {
  const ex = lang.translitExample || ((lang.sample || []).find((x: any) => x.lat) || { lat: "" }).lat;
  const name = lang.translitLabel.toLowerCase();
  return ex ? `${name} (e.g. ${ex})` : name;
};
/* And English's: one of the language's own sample meanings. */
const englishHint = (lang: Lang): string =>
  `e.g. ${((lang.sample || [])[0] || { en: "book" }).en || "book"}`;

/*
 * A card's pictures, opened large (0.760, the owner's 11a and 14a): over
 * everything, on a dark ground, as large as the window allows. With more
 * than one, "2 of 3" at the top and dots under it; a swipe sideways or the
 * arrow keys go to the next or the one before. The cross or Escape closes
 * it, and the focus goes back where it was.
 *
 * Holds the screens' Escape while it is up (see useModalHold), so closing
 * the picture does not also close the card under it.
 */
export function PictureViewer({ hashes, start = 0, onClose }: { hashes: string[]; start?: number; onClose: () => void }) {
  const count = hashes.length;
  const [at, setAt] = useState(() => Math.min(Math.max(0, start), Math.max(0, count - 1)));
  const close = useRef<HTMLButtonElement | null>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  useModalHold();
  usePageLock();
  useBack(onClose);
  const step = (by: number) => setAt((i) => (count ? (i + by + count) % count : 0));
  const shut = useRef(onClose);
  shut.current = onClose;
  useEffect(() => {
    const before = typeof document !== "undefined" ? (document.activeElement as HTMLElement | null) : null;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        shut.current();
      } else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("keydown", key);
      if (before && typeof before.focus === "function" && before.isConnected) before.focus();
    };
    /* Once: the latest onClose is read through the ref. */
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  /* The cross takes the focus, so Tab starts inside and a screen reader
     says where it is — once it is on the page, which is after the portal. */
  useEffect(() => {
    if (close.current) close.current.focus();
  });
  if (!count) return null;
  return (
    <Overlay>
      <div
        className="at-viewer"
        role="dialog"
        aria-modal="true"
        aria-label={count > 1 ? `Picture ${at + 1} of ${count}` : "Picture"}
        data-el="picture-viewer"
        onPointerDown={(e) => {
          swipe.current = { x: e.clientX, y: e.clientY };
        }}
        onPointerUp={(e) => {
          const from = swipe.current;
          swipe.current = null;
          if (!from || count < 2) return;
          const dx = e.clientX - from.x;
          if (Math.abs(dx) >= 40 && Math.abs(dx) > Math.abs(e.clientY - from.y)) step(dx < 0 ? 1 : -1);
        }}
        onPointerCancel={() => {
          swipe.current = null;
        }}
      >
        <div className="at-viewertop">
          <button ref={close} type="button" className="at-viewerx" aria-label="Close" onClick={onClose}>
            <Icon name="close" />
          </button>
          {count > 1 ? <span className="at-viewercount" aria-live="polite">{`${at + 1} of ${count}`}</span> : null}
        </div>
        <div className="at-viewerpic">
          <StoredImage key={hashes[at]} hash={hashes[at]} alt={count > 1 ? `Picture ${at + 1}` : "Picture"} className="at-viewerimg" />
        </div>
        {count > 1 ? (
          <div className="at-viewerdots" aria-hidden="true">
            {hashes.map((h, i) => <span key={h} className={i === at ? "on" : undefined} />)}
          </div>
        ) : null}
      </div>
    </Overlay>
  );
}

/*
 * A row of a card's pictures, each a button that opens them large — in
 * the word's box at the top of a card being read, and in a row of the
 * forms table (0.760).
 */
function PictureRow({ hashes, className, picClass }: { hashes: string[]; className: string; picClass: string }) {
  const [open, setOpen] = useState<number | null>(null);
  if (!hashes.length) return null;
  return (
    <>
      <div className={className}>
        {hashes.map((h, k) => (
          <Pressable key={h} className="at-picbtn" aria-label={hashes.length > 1 ? `Open picture ${k + 1} of ${hashes.length}` : "Open picture"} onClick={() => setOpen(k)}>
            <StoredImage hash={h} alt="" className={picClass} />
          </Pressable>
        ))}
      </div>
      {open !== null && <PictureViewer hashes={hashes} start={open} onClose={() => setOpen(null)} />}
    </>
  );
}

/* What the button beside an answer reads, and what a screen reader is told
   it is. Written once because the two must agree: the count is the whole
   of what the button says, so a label saying something else would be the
   only description of a button whose text is "2 recordings". */
const soundOf = (made: number): string =>
  /* `plural` counts as well as pluralising — "1 recording", "2 recordings"
     — so the number is not written again in front of it. */
  made ? plural(made, "recording") : "Record";
const soundLabel = (made: number, of: string): string =>
  made ? `${of} — ${made} made` : `${of} — none yet`;

/* ------------------------------------------------------------------
   The field a blank stands in

   A blank is stored as `{{name}}` inside the words of a card — see
   variables.ts, which is where that string is read, moved and filled.
   That is how a card is *stored*, and until 0.179 it was also how one
   was read: the field showed the braces, and the bar under it showed
   the same blanks again as chips. Two pictures of one thing, and only
   the lower one could be acted on — the blank in the sentence was six
   characters of Latin punctuation a teacher had to drag through their
   own words, or delete a brace at a time.

   The blank is a pill in the sentence now, where it stands. Drag it to
   move it, and the cross on its end takes it off. What is left on the
   bar below is what the field cannot say: the blanks this card knows
   that this field has not got, and the button for one nobody has
   written yet.

   A box that draws pills is not an `<input>` — an input holds
   characters and nothing else — so these fields are contenteditable,
   with the app drawing what is in them. The rule that keeps that
   honest is that **nothing is repainted while anybody types**: what is
   read back off the box is compared with what was last painted into
   it, and on a keystroke they agree, so the caret is never moved out
   from under the person typing. A repaint happens only where the app
   itself changed the words.
   ------------------------------------------------------------------ */

/*
 * A width-less space, kept behind every pill.
 *
 * A box you type in cannot put the caret after something it may not edit
 * unless there is somewhere for the caret to be, and a blank put in at the
 * end of a sentence is the commonest one there is. This is that somewhere:
 * it is invisible, it is not a space, and readOut takes it back out, so
 * nothing outside this box ever sees one.
 */
const PARK = "\u200B";

/** What a box holds, with its pills read back as the braces they stand for. */
function readOut(from: HTMLElement | DocumentFragment | null): string {
  if (!from) return "";
  let out = "";
  const walk = (node: ChildNode) => {
    if (node.nodeType === 3) {
      out += String(node.nodeValue || "");
      return;
    }
    const el = node as HTMLElement;
    const slot = el.getAttribute ? el.getAttribute("data-slot") : null;
    if (slot) {
      out += `{{${slot}}}`;
      return;
    }
    /* A browser leaves a <br> in a box that has just been emptied, and a
       pasted line can arrive wrapped in anything at all. Neither is a
       thing a card's field holds: it is one line. */
    if (el.tagName === "BR") return;
    Array.from(el.childNodes).forEach(walk);
  };
  Array.from(from.childNodes).forEach(walk);
  /* A no-break space is what a browser leaves where a space was typed at
     the end of a line. Saved as one it is a character a student's answer
     would have to contain, so it never leaves this box. */
  return out.split(PARK).join("").replace(/\u00A0/g, " ");
}

/** One blank, as it stands in the sentence: its name, and its cross. */
/*
 * What a blank is called on the screen.
 *
 * Its own name, except the three ways a verb blank's English reads it in
 * the subjunctive — see VERB_READINGS — which are stored as `verb-who`,
 * `verb-plain` and `verb-to` and said in words: *person*, *verb*, *to +
 * verb*. The stored names read like code, and the owner chose the words.
 * A verb blank named anything else keeps its name in front: *verb2:
 * person*.
 */
export function blankLabel(name: string): string {
  const m = String(name || "").match(/^(.+)-(who|plain|to)$/);
  if (!m) return name;
  const [, base, read] = m;
  if (read === "plain") return base;
  if (read === "to") return `to + ${base}`;
  return base === "verb" ? "person" : `${base}: person`;
}

function pillNode(name: string): HTMLElement {
  const pill = document.createElement("span");
  pill.className = "at-blankpill";
  pill.setAttribute("data-slot", name);
  pill.setAttribute("contenteditable", "false");
  pill.setAttribute("aria-label", `The ${blankLabel(name)} blank. Drag to move it.`);
  const word = document.createElement("span");
  word.className = "at-blankpillname";
  word.textContent = blankLabel(name);
  pill.appendChild(word);
  const off = document.createElement("button");
  off.type = "button";
  off.className = "at-blankpilloff";
  off.setAttribute("data-off", name);
  /* Out of the tab order on purpose: inside a box you type in, the way to
     take the thing beside the caret off is the key that has always done
     it, and onKeyDown below makes backspace mean exactly this. */
  off.setAttribute("tabindex", "-1");
  off.setAttribute("aria-label", `Take the ${blankLabel(name)} blank out`);
  const cross = iconNode("close", 14);
  if (cross) off.appendChild(cross);
  pill.appendChild(off);
  return pill;
}

/** The box, drawn from the string it holds. */
function paint(host: HTMLElement, value: string) {
  host.textContent = "";
  splitSlots(value).forEach((run, i) => {
    if (!run.slot) {
      host.appendChild(document.createTextNode(run.text));
      return;
    }
    if (i === 0) host.appendChild(document.createTextNode(PARK));
    host.appendChild(pillNode(run.slot));
    host.appendChild(document.createTextNode(PARK));
  });
}

/*
 * Where in the string a place in the box is.
 *
 * Every edit here is worked out on the string and handed to the same
 * functions every other writer of a blank goes through — a blank is the
 * characters of `{{name}}` wherever it is drawn as a pill — so a point in
 * the box has to be able to say where it stands in those terms. Read by
 * cutting the box off there and asking what is written in the piece, which
 * is the question readOut already answers, so one place knows how a pill
 * counts.
 */
function offsetAt(host: HTMLElement, node: ChildNode | null, at: number): number {
  if (!node || !host.contains(node)) return readOut(host).length;
  const range = document.createRange();
  range.selectNodeContents(host);
  try {
    range.setEnd(node, at);
  } catch {
    return readOut(host).length;
  }
  return readOut(range.cloneContents()).length;
}

/** Where the caret stands, in the same terms. */
function caretOffset(host: HTMLElement): number {
  const sel = window.getSelection();
  if (!sel || !sel.rangeCount) return readOut(host).length;
  const range = sel.getRangeAt(0);
  return offsetAt(host, range.startContainer as ChildNode, range.startOffset);
}

/** And back: the caret put where a place in the string says. */
function placeCaret(host: HTMLElement, offset: number) {
  const sel = window.getSelection();
  if (!sel) return;
  const range = document.createRange();
  range.selectNodeContents(host);
  range.collapse(false);
  /* A box rather than a variable: it is written inside the walk, and a
     narrowing that held before the walk ran would not hold after it. */
  const found: { node: ChildNode | null; at: number } = { node: null, at: 0 };
  let at = 0;
  const walk = (parent: HTMLElement) => {
    for (const node of Array.from(parent.childNodes)) {
      if (at > offset) return;
      if (node.nodeType === 3) {
        const raw = String(node.nodeValue || "");
        /* Every place in this run that answers to the offset, the last
           winning — so the caret lands behind a parking space rather than
           in front of it, which is to say after the pill and not on it. */
        for (let i = 0; i <= raw.length; i++) {
          if (at + raw.slice(0, i).split(PARK).join("").length === offset) {
            found.node = node;
            found.at = i;
          }
        }
        at += raw.split(PARK).join("").length;
        continue;
      }
      const el = node as HTMLElement;
      const slot = el.getAttribute ? el.getAttribute("data-slot") : null;
      if (slot) {
        at += slot.length + 4;
        continue;
      }
      walk(el);
    }
  };
  walk(host);
  if (found.node) {
    range.setStart(found.node, found.at);
    range.collapse(true);
  }
  sel.removeAllRanges();
  sel.addRange(range);
}

/**
 * The place in the words under a point on the screen.
 *
 * Which is a question the browser answers about text it has itself laid
 * out — in any script, running either way — where the bar under the field
 * has to ask it of elements instead, having no way into an input's own
 * text. See dropRail, which is that other answer.
 *
 * Two names for the one thing and no browser has both. Neither exists in
 * the harness's DOM, where nothing is dragged, so "nowhere" is the answer
 * rather than a crash.
 */
function caretAt(x: number, y: number): Range | null {
  const doc = document as unknown as {
    caretRangeFromPoint?: (x: number, y: number) => Range | null;
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: ChildNode; offset: number } | null;
  };
  if (doc.caretRangeFromPoint) return doc.caretRangeFromPoint(x, y);
  if (doc.caretPositionFromPoint) {
    const spot = doc.caretPositionFromPoint(x, y);
    if (!spot) return null;
    const range = document.createRange();
    try {
      range.setStart(spot.offsetNode, spot.offset);
    } catch {
      return null;
    }
    range.collapse(true);
    return range;
  }
  return null;
}

/** What the bar below needs of the box above it. */
interface BlankBox {
  /** Where the caret last stood, for a blank put in by a tap. */
  caret: () => number;
  focus: () => void;
}

/*
 * What tapping a blank in a field does, where the card has a say: a number
 * blank opens on its ranges, to change them. Nothing anywhere else — the
 * Numbers screen draws these boxes too, and a pill there is only moved.
 */
const BlankTap = createContext<((name: string) => void) | null>(null);

/**
 * A card's field, with the blanks in it drawn where they stand.
 *
 * Stands where an `<input>` stood and is one everywhere it matters: the
 * same class, the same label, one line, and what it hands up is the string
 * the card is saved with.
 */
function BlankText({ value, onChange, onRemove, className = "", style, dir, lang, label, placeholder, box }: {
  value?: string;
  onChange: (value: string) => void;
  /**
   * What the cross on a pill means, where the card has a say in it.
   *
   * A blank belongs to the card rather than to one of its fields — every
   * field with words in it leaves the same blanks, which is what the save
   * has always enforced — so the cross hands the name up and the card
   * takes it out of all three. Left out, the field takes it out of
   * itself, which is all a field on its own can mean by it.
   */
  onRemove?: (name: string) => void;
  className?: string;
  style?: React.CSSProperties;
  dir?: string;
  lang?: string;
  label?: string;
  placeholder?: string;
  box?: React.MutableRefObject<BlankBox | null>;
}) {
  const mine: React.MutableRefObject<HTMLDivElement | null> = useRef(null);
  /* What was last drawn into the box, so a change from outside can be told
     from what somebody has just typed. */
  const painted = useRef<string | null>(null);
  /* Where the caret was when this box last had it. A box keeps its
     selection when it loses focus and a chip on the bar takes the focus
     away, so the bar reads this rather than the live selection. */
  const stood = useRef<number | null>(null);
  /* The blank being dragged, and the sentence as it would read if it were
     let go here — which is what is painted while the finger moves, so what
     is on the screen is what will be saved. */
  const carrying = useRef<{ name: string; x: number; y: number; moved: boolean } | null>(null);
  const preview = useRef<string | null>(null);
  const [moving, setMoving] = useState(false);
  const tapBlank = useContext(BlankTap);
  /* Not a form element, so a locked card's fieldset cannot reach it: it
     is told. See Locked. */
  const locked = useContext(Locked);
  const text = value || "";
  /* The string as the box draws it: a hole written `{{ Name }}` is one
     pill named `name`, and every offset below is counted against what is
     on the screen rather than against what was stored. */
  const shown = splitSlots(text).map((run) => (run.slot ? `{{${run.slot}}}` : run.text)).join("");

  useEffect(() => {
    const host = mine.current;
    if (!host || painted.current === text) return;
    const focused = document.activeElement === host;
    const at = focused ? caretOffset(host) : 0;
    painted.current = text;
    paint(host, text);
    if (focused) placeCaret(host, Math.min(at, shown.length));
  });

  /* The handle the bar below holds. Renewed on every render rather than
     made once, because what it answers about is the words as they stand
     now. */
  useEffect(() => {
    if (!box) return;
    box.current = {
      caret: () => {
        const host = mine.current;
        const live = host && document.activeElement === host ? caretOffset(host) : stood.current;
        return Math.max(0, Math.min(shown.length, typeof live === "number" ? live : shown.length));
      },
      focus: () => {
        if (mine.current) mine.current.focus();
      },
    };
  });

  const remember = () => {
    const host = mine.current;
    if (host && document.activeElement === host) stood.current = caretOffset(host);
  };

  const commit = (next: string) => {
    painted.current = next;
    if (next !== text) onChange(next);
  };

  /* Drawn again and handed up, for the edits the app makes itself: a blank
     moved or taken out, a paste flattened to one line. */
  const rewrite = (next: string, caret: number) => {
    const host = mine.current;
    if (host) {
      paint(host, next);
      if (document.activeElement === host) placeCaret(host, caret);
    }
    commit(next);
  };

  const takeOut = (name: string) => {
    const next = withoutSlot(shown, name);
    const host = mine.current;
    if (host) paint(host, next);
    painted.current = next;
    /* The card's answer where it has one: the same blank comes out of the
       other fields too, and this field's own new words arrive back down
       the way every other outside change does. */
    if (onRemove) onRemove(name);
    else if (next !== text) onChange(next);
  };

  const onInput = () => {
    const host = mine.current;
    if (!host) return;
    const next = readOut(host);
    const pills = host.querySelectorAll("[data-slot]").length;
    const holes = splitSlots(next).filter((run) => run.slot).length;
    /* Braces somebody typed out by hand become the blank they name — this
       screen stopped asking anybody to type them, but a teacher who knows
       them should not be made wrong — and the <br> a browser leaves in an
       emptied box goes, which is what lets the placeholder come back. */
    if (holes !== pills || (!next && host.childNodes.length > 0)) {
      const at = caretOffset(host);
      paint(host, next);
      placeCaret(host, at);
    }
    remember();
    commit(next);
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    /* One line: a card's field is one line wherever else it is shown. */
    if (e.key === "Enter") {
      e.preventDefault();
      return;
    }
    if (e.key !== "Backspace" && e.key !== "Delete") return;
    const host = mine.current;
    const sel = window.getSelection();
    if (!host || !sel || !sel.isCollapsed) return;
    const at = caretOffset(host);
    let pos = 0;
    for (const run of splitSlots(shown)) {
      const len = run.slot ? run.slot.length + 4 : run.text.length;
      /* Backspace with a pill in front of the caret, or delete with one
         behind it, means the blank — not the two braces nearest the
         caret, which is the only other thing it could mean and is not a
         thing anybody wants. */
      if (run.slot && at === (e.key === "Backspace" ? pos + len : pos)) {
        e.preventDefault();
        takeOut(run.slot);
        return;
      }
      pos += len;
    }
  };

  const onPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const host = mine.current;
    if (!host) return;
    e.preventDefault();
    const flat = String((e.clipboardData && e.clipboardData.getData("text/plain")) || "").replace(/\s+/g, " ");
    const at = caretOffset(host);
    rewrite(shown.slice(0, at) + flat + shown.slice(at), at + flat.length);
  };

  const onPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (!target.closest || e.button !== 0) return;
    /* The cross acts on the tap, like every other button; what the press
       must not do is drop the caret into the middle of a pill. */
    if (target.closest("[data-off]")) {
      e.preventDefault();
      return;
    }
    const pill = target.closest("[data-slot]") as HTMLElement | null;
    if (!pill) return;
    e.preventDefault();
    carrying.current = { name: pill.getAttribute("data-slot") || "", x: e.clientX, y: e.clientY, moved: false };
    preview.current = shown;
    setMoving(true);
  };

  const onClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    const off = target.closest ? target.closest("[data-off]") : null;
    if (!off) {
      remember();
      return;
    }
    e.preventDefault();
    takeOut(off.getAttribute("data-off") || "");
  };

  /*
   * Carrying a blank along the sentence.
   *
   * The sentence is redrawn as it would read with the blank where the
   * finger is, rather than a line being shown where it would land: what it
   * will say is the thing being decided, so it says it. Nothing is handed
   * up until the finger comes off, and letting go outside the words — or
   * pressing escape — leaves the card as it was.
   *
   * Pointer events rather than the desktop's drag and drop: a teacher
   * writing cards is as likely to be holding a phone, and a thumb raises
   * no dragstart at all.
   */
  useEffect(() => {
    const host = mine.current;
    if (!moving || !host) return;
    const move = (e: PointerEvent) => {
      const carried = carrying.current;
      if (!carried) return;
      if (!carried.moved &&
          Math.abs(e.clientX - carried.x) < DRAG_SLOP &&
          Math.abs(e.clientY - carried.y) < DRAG_SLOP) return;
      carried.moved = true;
      const place = caretAt(e.clientX, e.clientY);
      if (!place || !host.contains(place.startContainer)) return;
      const at = offsetAt(host, place.startContainer as ChildNode, place.startOffset);
      const next = movedSlot(shown, carried.name, at);
      if (next !== preview.current) {
        preview.current = next;
        paint(host, next);
      }
      const pill = host.querySelector(`[data-slot="${carried.name}"]`);
      if (pill) pill.classList.add("lifting");
    };
    const end = (keep: boolean) => {
      const carried = carrying.current;
      const next = keep && carried && carried.moved ? String(preview.current || shown) : shown;
      /* A press that never moved is a tap on the blank. */
      const tapped = keep && carried && !carried.moved ? carried.name : "";
      carrying.current = null;
      preview.current = null;
      setMoving(false);
      rewrite(next, next.length);
      if (tapped && tapBlank) tapBlank(tapped);
    };
    const drop = () => end(true);
    const stop = () => end(false);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") end(false);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", stop);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", drop);
      window.removeEventListener("pointercancel", stop);
      window.removeEventListener("keydown", key);
    };
  });

  return (
    <div
      ref={mine}
      className={`at-blanktext${className ? " " + className : ""}${moving ? " moving" : ""}`}
      contentEditable={!locked}
      suppressContentEditableWarning
      aria-readonly={locked || undefined}
      role="textbox"
      aria-multiline="false"
      aria-label={label}
      data-placeholder={placeholder || ""}
      spellCheck={false}
      dir={dir}
      lang={lang}
      style={style}
      /* Locked, nothing here may change the words: not a key, a paste, or
         a pill dragged along. */
      onInput={locked ? undefined : onInput}
      onKeyDown={locked ? undefined : onKeyDown}
      onKeyUp={remember}
      onBlur={remember}
      onPaste={locked ? undefined : onPaste}
      onPointerDown={locked ? undefined : onPointerDown}
      onClick={locked ? undefined : onClick}
    />
  );
}

/* Exported for the Numbers screen, which is fifty-five of these boxes in a
   grid and has exactly the same need: a field in the language's script,
   laid out by its direction, with the on-screen keys a click away. A
   second implementation of it there would be a second place for the caret
   handling and the direction rule to drift. */
export function ScriptInput({ lang, value, onChange, compact = false, label, box, onRemoveBlank, placeholder }: {
  lang: Lang;
  value?: string;
  onChange: (value: string) => void;
  /**
   * A handle on the box itself, for a caller that needs one — the blank
   * bar, which reads where the caret was when a chip was tapped. Its
   * presence is also what says this field may hold blanks: a sentence's
   * fields draw them as pills where they stand, and a verb's table and
   * the Numbers screen are grids of words that cannot have one. Handed
   * out rather than made public, so this component goes on owning the
   * keypad's focus handling and a caller cannot take it over by holding
   * the same ref.
   */
  box?: React.MutableRefObject<BlankBox | null>;
  /** What the cross on a blank means here — see BlankText. */
  onRemoveBlank?: (name: string) => void;
  /**
   * What to call this box where the label above it does not say — in a
   * table, where one heading stands over twenty-four boxes and only the row
   * and column say which is which. The two boxes beside it in a cell have
   * carried their own names since the table was written; this one had
   * none, which on the languages whose dictionary form is a cell now
   * leaves the field the whole card is identified by unnamed.
   */
  label?: string;
  /**
   * A shorter box, for where there are many of them. A verb's table is
   * twenty-four of these on one screen, and at the size a single field is
   * written at it scrolls for a thousand pixels. Only the script shrinks —
   * still the largest thing on its line, because it is the thing being
   * read — and only where a caller asks.
   */
  compact?: boolean;
  /**
   * What stands in the box while it is empty.
   *
   * Asked for rather than always the language's own name: a verb's table
   * is twenty-four of these, and the same word greyed out in every one of
   * them is noise. Where one box is the language — the card's own word —
   * it is the only thing on the line that says which script is wanted.
   */
  placeholder?: string;
}) {
  const [keys, setKeys] = useState(false);
  /* Either kind of box: an input, or the one a sentence's blanks are
     drawn in. All this holds it for is putting the focus back after an
     on-screen key, which both answer to. */
  const ref: React.MutableRefObject<HTMLElement | null> = useRef(null);
  /* The two are the same box to look at and to lay out, so what says so is
     written once and handed to whichever is drawn. */
  const look = {
    className: "at-input",
    lang: lang.id,
    placeholder: placeholder || undefined,
    /* The words decide, once there are any: the field is laid out by its
       own first strong character, so a pasted Arabic phrase reads
       right-to-left even if the deck is labelled with another language.
       Trusting the deck's direction is what put pasted words in the
       wrong order. What the browser's own `dir="auto"` would read and
       `wordsDir` does not is the blanks — their names are Latin, so a
       sentence starting with one, or a field still holding nothing else,
       came out running the wrong way. While there is nothing written
       there is nothing to go on, and the language's own direction places
       the pills and the caret. */
    dir: wordsDir(value, lang.direction),
    /* The room for the keys button is reserved by .at-inputwrap in the
       stylesheet — physical right, not logical, because the button is
       at right:8px whichever way the text runs. */
    style: {
      fontFamily: lang.fontStack,
      fontSize: compact ? 18 : 22,
      textAlign: "start" as const,
      ...scriptVars(lang),
    },
  };

  /* An on-screen key writes on the end of the field, which is where the
     caret is in the case it exists for — a box just typed into. A field
     that ends with a blank is the one place that would read wrong: the
     letter would land against the pill and fuse with it, so it is given
     the space a blank is spaced with everywhere else. */
  const append = (key: string) => {
    const had = String(value || "");
    onChange(/\}\}$/.test(had) ? `${had} ${key}` : `${had}${key}`);
    if (box && box.current) box.current.focus();
    else if (ref.current) ref.current.focus();
  };

  return (
    <>
      {/* The button belongs at the end of the line, which the deck's
          language decides — not the field's own dir, which is "auto" and
          would send the button across the field as soon as an English word
          was typed into an Arabic deck. */}
      <div className={`at-inputwrap${lang.direction === "rtl" ? " rtl" : ""}`}>
        {box ? (
          <BlankText
            {...look}
            box={box}
            label={label}
            value={value}
            onChange={onChange}
            onRemove={onRemoveBlank}
          />
        ) : (
          <input
            {...look}
            ref={(el) => {
              ref.current = el;
            }}
            aria-label={label}
            value={value}
            onChange={(e) => onChange(e.target.value)}
          />
        )}
        <KeysButton on={keys} onClick={() => setKeys((v) => !v)} />
      </div>
      {keys && (
        <div className="at-keypad" dir={lang.direction}>
          {lang.keys.rows
            .flat()
            .concat(lang.keys.extras)
            .map((k, i) => (
              <button
                key={i}
                className="at-key"
                style={{ fontFamily: lang.fontStack, ...scriptVars(lang) }}
                onClick={() => append(k)}
              >
                {k}
              </button>
            ))}
          {lang.keys.marks.map((m, i) => (
            <button
              key={"m" + i}
              className="at-key mark"
              onClick={() => append(m)}
            >
              {"\u25CC" + m}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

async function hashOf(blob: Blob) {
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function blobToDataUrl(blob: Blob) {
  return new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error("read-failed"));
    r.readAsDataURL(blob);
  });
}

/* Clips are addressed by the hash of their contents, so the same
   recording published twice is stored once. */

/* ==================================================================
   Pictures on a card
   ==================================================================

   A form may carry a few pictures — what the word means, shown rather
   than translated. Stored the way its recordings are: under the hash of
   their bytes, as a data URL, fetched by that hash and never changed once
   written. A form keeps the hashes in `images`.

   Shrunk before they leave the device. A phone's photo is several
   megabytes and four thousand pixels across, which every student would
   then download to see a thumbnail of a cup; a long side of 1024 pixels
   is sharp on any screen this app is read on, and a JPEG of that is a
   few hundred kilobytes. */


/** One stored picture, drawn once its bytes arrive. */
function StoredImage({ hash, alt, className = "" }: { hash: string; alt: string; className?: string }) {
  /* The one picture fetch — see usePicture. */
  const { src, lost } = usePicture(hash);
  if (lost) return <span className={`at-imgslot lost ${className}`}>Couldn&rsquo;t load</span>;
  if (!src) return <span className={`at-imgslot ${className}`} aria-busy="true" />;
  return <img className={className} src={src} alt={alt} />;
}

/* What the button beside Record reads, and what a screen reader hears. */
const picturesOf = (made: number): string => (made ? plural(made, "image") : "Add image");

/*
 * Adding them: a screen of its own, the way recordings are made.
 *
 * The pictures the form has, each large enough to judge and with a way to
 * take it off; under them, a way to choose one from the device and — on a
 * phone — to take one with the camera. Choosing opens the device's own
 * picker, which on a phone offers the camera anyway; the second button is
 * the shortcut for the teacher standing in front of the thing.
 *
 * A picture copied elsewhere — a screenshot, an image copied from a web
 * page — can be pasted straight in: Ctrl/⌘+V anywhere on the screen, or
 * the Paste button where the browser lets a page read the clipboard
 * (it asks the first time, or offers its own Paste bubble on a phone).
 */
export function ImageScreen({ title, images, onChange, onClose, noneFits }: {
  title: string;
  images: string[];
  onChange: (next: string[]) => void;
  onClose: () => void;
  /** On the card's own word (0.820): whether the teacher says no picture
      fits it, which the Quality score then does not ask for. Shown only
      while the form has no picture. */
  noneFits?: { on: boolean; set: (on: boolean) => void };
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const reach = useReach();
  const full = images.length >= MAX_IMAGES;
  /* Opened from a card being read: the pictures, and no way to change them. */
  const locked = useContext(Locked);

  async function add(file: File | undefined | null) {
    if (!file) return;
    setError("");
    if (!/^image\//.test(file.type || "")) {
      setError("That file isn't a picture.");
      return;
    }
    setBusy(true);
    try {
      const small = await shrinkImage(file);
      const hash = await hashOf(small);
      const data = await blobToDataUrl(small);
      /* Offline it is kept on this device and goes up before the card
         that names it, the same as a recording (0.659). */
      await API.putOrHold("image", hash, data);
      /* Into the one picture cache, so it is drawn without a fetch. */
      primePicture(hash, data);
      if (!images.includes(hash)) onChange(images.concat([hash]).slice(0, MAX_IMAGES));
      reach.ok();
    } catch (e) {
      if (reach.caught(e, () => addRef.current(file))) return;
      setError(
        e instanceof Error && e.message === "bad-image"
          ? "That picture couldn't be read. Try another, or save it as a JPEG or PNG first."
          : API.explain(e),
      );
    } finally {
      setBusy(false);
    }
  }

  /* The newest of add, for the paste listener set once below — and for
     Retry, whose add from the failed render reads the pictures as they
     were then. */
  const addRef = useRef(add);
  addRef.current = add;
  const canPaste = !locked && !busy && !full;
  useEffect(() => {
    if (!canPaste) return;
    const onPaste = (e: ClipboardEvent) => {
      /* A paste into a box of text is that box's, not a picture. */
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA)$/.test(t.tagName))) return;
      const items = Array.from((e.clipboardData && e.clipboardData.items) || []);
      const pic = items.find((it) => it.kind === "file" && /^image\//.test(it.type));
      if (pic) {
        e.preventDefault();
        addRef.current(pic.getAsFile());
      } else if (items.length) {
        setError("There's no picture on the clipboard. Copy an image first, then paste.");
      }
    };
    document.addEventListener("paste", onPaste);
    return () => document.removeEventListener("paste", onPaste);
  }, [canPaste]);

  /* The button's way: asks the browser for what was copied. */
  const readable = typeof navigator !== "undefined" && !!(navigator.clipboard && navigator.clipboard.read);
  async function pasteFromClipboard() {
    setError("");
    try {
      for (const item of await navigator.clipboard.read()) {
        const type = item.types.find((t) => /^image\//.test(t));
        if (type) {
          const blob = await item.getType(type);
          await add(new File([blob], `pasted.${type.split("/")[1] || "png"}`, { type }));
          return;
        }
      }
      setError("There's no picture on the clipboard. Copy an image first, then paste.");
    } catch {
      setError("The browser didn't let the app read the clipboard. Try Ctrl+V (⌘+V on a Mac) instead.");
    }
  }

  const picker = (label: string, icon: string, camera: boolean) => (
    <label className={`at-btn sm${camera ? " ghost" : ""}${busy || full ? " off" : ""}`}>
      <Icon name={icon} />
      {busy && !camera ? "Saving…" : label}
      <input
        type="file"
        accept="image/*"
        {...(camera ? { capture: "environment" } : {})}
        className="at-hidden"
        disabled={busy || full}
        onChange={(e) => {
          const f = e.target.files && e.target.files[0];
          e.target.value = "";
          add(f);
        }}
      />
    </label>
  );

  return (
    <Screen title={title} onBack={onClose} rise backLabel="Back to the card">
      <Help>
        A picture of what this form means, shown with it. Up to {MAX_IMAGES}. A card with no
        picture is still a card. A picture you have copied can be pasted here too.
      </Help>
      <Notice kind="error">{error}</Notice>
      <section className="at-panel">
        <p className="at-eyebrow">Images</p>
        {images.length ? (
          <div className="at-imggrid">
            {images.map((h, i) => (
              <figure className="at-imgtile" key={h}>
                <StoredImage hash={h} alt={`Image ${i + 1}`} />
                {!locked && (
                  <IconButton
                    icon="delete"
                    label={`Remove image ${i + 1}`}
                    onClick={() => onChange(images.filter((x) => x !== h))}
                  />
                )}
              </figure>
            ))}
          </div>
        ) : (
          <p className="at-hint">No image yet.</p>
        )}
        {!locked && (
          <div className="at-chips" style={{ marginTop: 12 }}>
            {picker("Choose an image", "image", false)}
            {picker("Take a photo", "camera", true)}
            {readable && (
              <button
                type="button"
                className={`at-btn sm ghost${busy || full ? " off" : ""}`}
                disabled={busy || full}
                onClick={pasteFromClipboard}
              >
                <Icon name="paste" />
                Paste
              </button>
            )}
          </div>
        )}
        {!locked && full && <Help>That is as many as one form may have. Remove one to add another.</Help>}
        {noneFits && !images.length && (
          <label className="at-tickrow" style={{ marginTop: 12 }} data-el="no-picture-fits">
            <input
              type="checkbox"
              checked={noneFits.on}
              disabled={!!locked}
              onChange={(e) => noneFits.set(e.target.checked)}
            />
            <span className="at-tickbody">
              <b>No picture fits this word</b>
              <i>For words like “freedom” or “because”. The Quality score stops asking for one.</i>
            </span>
          </label>
        )}
      </section>
    </Screen>
  );
}

/*
 * The recordings on one form, as the card editor shows them.
 *
 * Listening stays here, where the rest of the form is: the quickest way to
 * check that a card's audio is the right audio is to press play beside the
 * word it belongs to. Making one does not — recording and uploading are a
 * job with its own controls, its own permissions prompt and its own way of
 * going wrong, and they used to sit in the middle of a form as four
 * buttons, which is how a card editor becomes a console.
 */
function Recordings({ form, onOpen }: {
  form: { clips?: string[], slowClips?: string[], voices?: Record<string, string> };
  onOpen: () => void;
}) {
  const made = voicedClips(form);
  const locked = useContext(Locked);
  if (locked) {
    return (
      <Field label="Recordings">
        {made.length ? <ClipList clips={made} /> : <Help>None.</Help>}
      </Field>
    );
  }
  return (
    <Field label="Recordings">
      {/* What the field is for, under the name of it and above the button
          that does it — rather than under the button, where it read as a
          note about what had just been pressed. The speeds are not named
          here: choosing between them is done on the screen the button
          opens, and that screen says so. */}
      {!made.length && (
        <Help>
          A recording lets this form be practiced by ear as well as by sight.
        </Help>
      )}
      <ClipList clips={made} />
      <div className="at-chips" style={{ marginTop: made.length ? 10 : 0 }}>
        <Button size="sm" onClick={onOpen} icon="mic">
          {made.length ? "Record or upload" : "Add a recording"}
        </Button>
      </div>
    </Field>
  );
}

/*
 * Making them: a screen of its own, one section per speed.
 *
 * One recorder rather than two, pointed at whichever section asked for it —
 * two would mean two live microphones the moment somebody pressed the
 * second button while the first was still running.
 *
 * Exported because the number system's editor records the same way: a
 * word is a word, and a second recorder written for a second screen would
 * be two microphones, two quota checks and two ideas of what a recording
 * is. What it is handed is a thing with `clips` on it, which a card's
 * form and a system's lexeme both are.
 *
 * Its bar reads "Recording for" and the word being recorded, so a teacher
 * who has opened it from a card can see whose recordings these are without
 * going back to look. Named by the caller, which is the one that knows what
 * the word is: an accepted answer, a line of a scene, a cell of a table.
 */
export function RecordingScreen({ name, form, onChange, onClose, voices }: {
  /** The word these recordings are of, as written on the card. */
  name: string;
  form: { clips?: string[], slowClips?: string[] };
  /** With `voices` where the caller keeps who is speaking (0.632). */
  onChange: (next: { clips: string[], slowClips: string[], voices?: Record<string, string> }) => void;
  onClose: () => void;
  /**
   * Who is speaking on each recording, by hash, where the caller keeps it:
   * the screen then asks "Who is speaking?" and saves the name with each
   * recording made while the box holds one (0.632). Absent: not asked.
   */
  voices?: Record<string, string>;
}) {
  const [recording, setRecording] = useState<"clips" | "slowClips" | "">("");
  /* Who is speaking: the name on the most recent recording, to start. */
  const named = voices || {};
  const heardNow = [...(form.clips || []), ...(form.slowClips || [])];
  const [who, setWho] = useState(() => {
    for (let i = heardNow.length - 1; i >= 0; i--) if (named[heardNow[i]]) return named[heardNow[i]];
    return "";
  });
  const usedNames = [...new Set(heardNow.map((h) => named[h]).filter(Boolean))];
  /* The recording being named after it was made, and the name as typed. */
  const [naming, setNaming] = useState<{ id: string; said: string } | null>(null);
  const saveName = () => {
    if (!naming) return;
    const kept: Record<string, string> = {};
    for (const h of heardNow) {
      const name = h === naming.id ? naming.said.trim().slice(0, 40) : named[h];
      if (name) kept[h] = name;
    }
    onChange({ clips: form.clips || [], slowClips: form.slowClips || [], voices: kept });
    setNaming(null);
  };
  /* Opened from a card being read: the takes, to listen to, and nothing
     that makes or removes one. */
  const locked = useContext(Locked);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const reach = useReach();
  /* The latest store, for Retry: see ImageScreen's addRef. */
  const storeRef = useRef<(blobs: Blob[], key: "clips" | "slowClips") => Promise<void>>(async () => {});
  const rec: React.MutableRefObject<MediaRecorder | null> = useRef(null);
  const tick: React.MutableRefObject<ReturnType<typeof setInterval> | null> = useRef(null);

  useEffect(() => () => {
    if (tick.current) clearInterval(tick.current);
  }, []);

  const listOf = (key: "clips" | "slowClips"): string[] => form[key] || [];
  /* The names follow the recordings: one removed takes its name with it,
     one made while the box holds a name is saved with that name. */
  const put = (key: "clips" | "slowClips", next: string[], added: string[] = []) => {
    const clips = key === "clips" ? next : form.clips || [];
    const slowClips = key === "slowClips" ? next : form.slowClips || [];
    if (!voices) {
      onChange({ clips, slowClips });
      return;
    }
    const name = who.trim().slice(0, 40);
    const kept: Record<string, string> = {};
    for (const h of [...clips, ...slowClips]) {
      if (added.includes(h)) {
        if (name) kept[h] = name;
      } else if (named[h]) kept[h] = named[h];
    }
    onChange({ clips, slowClips, voices: kept });
  };

  /* Several at once, from a drop or a multiple pick, are saved one after
     another and added in a single change: adding each as it landed would
     read the list from before the last one was added, and keep only the
     final file. Whatever is not audio is left out and said so, rather than
     uploaded as a recording nobody can play. */
  async function store(blobs: Blob[], key: "clips" | "slowClips") {
    const audio = blobs.filter((b) => !b.type || b.type.startsWith("audio/"));
    const skipped = blobs.length - audio.length;
    setError(
      skipped
        ? `${plural(skipped, "file")} left out — only audio can be a recording`
        : ""
    );
    if (!audio.length) return;
    const added: string[] = [];
    try {
      for (const blob of audio) {
        setBusy(audio.length > 1 ? `Saving ${added.length + 1} of ${audio.length}…` : "Saving…");
        const hash = await hashOf(blob);
        /* Offline it is kept on this device and goes up before the card
           that names it, the same as a picture (0.659). */
        await API.putOrHold("clip", hash, await blobToDataUrl(blob));
        added.push(hash);
      }
      reach.ok();
    } catch (e) {
      /* Those that went up are kept below; Retry sends the rest. */
      const rest = audio.slice(added.length);
      if (!reach.caught(e, () => storeRef.current(rest, key))) setError(API.explain(e));
    } finally {
      if (added.length) put(key, listOf(key).concat(added), added);
      setBusy("");
    }
  }
  storeRef.current = store;

  async function begin(key: "clips" | "slowClips") {
    setError("");
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices) {
      setError("This browser won't let the app use the microphone");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mr = new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        store([new Blob(chunks, { type: mr.mimeType || "audio/webm" })], key);
      };
      rec.current = mr;
      setElapsed(0);
      setRecording(key);
      const from = Date.now();
      tick.current = setInterval(() => setElapsed(Date.now() - from), 100);
      mr.start();
      /* A slow reading is a longer one, so the cap allows for it: the old
         fifteen seconds was set when there was one speed to record. */
      setTimeout(() => mr.state !== "inactive" && end(), 25000);
    } catch (e) {
      setError(
        String(e && (e as any).name) === "NotAllowedError"
          ? "Microphone permission was refused"
          : "Couldn't reach the microphone"
      );
    }
  }

  function end() {
    if (tick.current) clearInterval(tick.current);
    setRecording("");
    if (rec.current && rec.current.state !== "inactive") rec.current.stop();
  }

  return (
    <Screen
      title={name.trim() ? `Recording for ${name.trim()}` : "Recording"}
      onBack={onClose}
      rise
      backLabel="Back to the card"
    >
      {locked ? (
        <Help>The recordings on this card. Press Edit on the card to add or remove one.</Help>
      ) : (
      <Help>
        You can make one at regular speed, a slow one, or both — or neither:
        a card with no recording is still a card, it just cannot be
        practiced by ear.
      </Help>
      )}
      <Notice kind="error">{error}</Notice>

      {voices && !locked && (
        <Field label="Who is speaking?" lede="Saved with each recording you make or upload while a name is here. For one already made, press its pencil.">
          <input className="at-input" value={who} maxLength={40} onChange={(e) => setWho(e.target.value)} aria-label="Who is speaking?" />
          {usedNames.length > 0 && (
            <div className="at-chips at-mt3">
              {usedNames.map((n) => (
                <Button key={n} size="sm" variant="ghost" onClick={() => setWho(n)}>{n}</Button>
              ))}
            </div>
          )}
        </Field>
      )}

      {CLIP_KINDS.map((kind) => {
        const list = listOf(kind.key);
        const mine = recording === kind.key;
        return (
          <section className="at-panel" key={kind.key}>
            <p className="at-eyebrow">{kind.title}</p>
            <Help>{kind.what}</Help>

            {/* Numbered takes rather than named speeds: which speed these
                are is the heading directly above them. */}
            <ClipList
              clips={list.map((id, i) => ({ id, named: !!named[id], label: named[id] ? `Take ${i + 1} · Recorded by ${named[id]}` : `Take ${i + 1}` }))}
              onName={voices && !locked ? (id) => setNaming({ id, said: named[id] || "" }) : undefined}
              onChange={locked ? undefined : (next) =>
                put(kind.key, next.map((c) => (typeof c === "string" ? c : c.id)))
              }
            />
            {locked && !list.length && <Help>None.</Help>}

            {!locked && (
            <>
            <div className="at-chips" style={{ marginTop: list.length ? 10 : 0 }}>
              {mine ? (
                <Button variant="danger" size="sm" onClick={end} icon="pause">
                  Stop — {(elapsed / 1000).toFixed(1)}s
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => begin(kind.key)}
                  disabled={!!busy || !!recording}
                  icon="mic"
                >
                  {busy || `Record ${kind.short.toLowerCase()}`}
                </Button>
              )}
            </div>

            {/* A box to drop files on beside every Record, because a
                teacher who has the files already should never have to play
                them into a microphone to get them onto the card. One per
                speed, so where a file is dropped is which speed it is.
                Pressed, it opens the file picker, which is how a phone —
                with nothing to drag — gets the same thing. */}
            <ClipDrop
              label={kind.short}
              disabled={!!busy || !!recording}
              onFiles={(files) => store(files, kind.key)}
            />
            </>
            )}
          </section>
        );
      })}

      {naming && (
        <PickSheet
          title="Who is speaking?"
          lede="Leave it empty for no name."
          onClose={() => setNaming(null)}
        >
          <input
            className="at-input"
            value={naming.said}
            maxLength={40}
            aria-label="Who is speaking on this recording?"
            onChange={(e) => setNaming({ ...naming, said: e.target.value })}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); saveName(); } }}
          />
          {usedNames.length > 0 && (
            <div className="at-chips at-mt3">
              {usedNames.map((n) => (
                <Button key={n} size="sm" variant="ghost" onClick={() => setNaming({ ...naming, said: n })}>{n}</Button>
              ))}
            </div>
          )}
          <div className="at-row at-mt4">
            <Button variant="primary" onClick={saveName}>Done</Button>
          </div>
        </PickSheet>
      )}
    </Screen>
  );
}

/*
 * A recording made in a row of Add cards (0.786, the owner's 16a): one
 * clip at normal speed, made where the card is written rather than on a
 * screen of its own. The same microphone, the same cap and the same
 * storing as RecordingScreen — this is that screen's begin, end and store,
 * for one take.
 *
 * Drawn once "+ Recording" is tapped, and records at once when it has no
 * clip yet. Recording: a red dot, the time, and Stop. Done: play, its
 * length where known, and Again, which records a new take in its place.
 * Only one row records at a time: starting here stops any other, and the
 * microphone is let go when this row goes away.
 */
let quickRecording: { stop: () => void } | null = null;

const clock = (ms: number): string => {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};

export function QuickRecord({ clip, onChange, name }: {
  clip: string;
  /** The new take's hash, or "" when none is kept. */
  onChange: (clip: string) => void;
  /** The word being recorded, for what a screen reader hears. */
  name: string;
}) {
  const [state, setState] = useState<"idle" | "recording" | "saving">("idle");
  const [elapsed, setElapsed] = useState(0);
  const [length, setLength] = useState(0);
  const [error, setError] = useState("");
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const capTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef(true);
  const change = useRef(onChange);
  change.current = onChange;
  const player = useClipPlayer(async (hash) => (await API.getClip(hash)).data);
  const me = useRef<{ stop: () => void }>({ stop: () => {} });

  const release = () => {
    if (tick.current) clearInterval(tick.current);
    if (capTimer.current) clearTimeout(capTimer.current);
    tick.current = null;
    capTimer.current = null;
    if (stream.current) stream.current.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (quickRecording === me.current) quickRecording = null;
  };

  const end = () => {
    if (tick.current) clearInterval(tick.current);
    if (capTimer.current) clearTimeout(capTimer.current);
    if (rec.current && rec.current.state !== "inactive") rec.current.stop();
    else release();
  };
  me.current.stop = end;

  async function begin() {
    setError("");
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices) {
      setError("This browser won't let the app use the microphone");
      return;
    }
    /* Another row recording stops first, and keeps what it had. */
    if (quickRecording && quickRecording !== me.current) quickRecording.stop();
    try {
      const got = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!live.current) {
        got.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = got;
      const mr = new MediaRecorder(got, { audioBitsPerSecond: 24000 });
      const chunks: Blob[] = [];
      const from = Date.now();
      mr.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
      mr.onstop = () => {
        const took = Date.now() - from;
        release();
        /* Gone already: the screen closed while it was recording, and
           nothing is kept of it. */
        if (!live.current) return;
        void keep(new Blob(chunks, { type: mr.mimeType || "audio/webm" }), took);
      };
      rec.current = mr;
      quickRecording = me.current;
      setElapsed(0);
      setState("recording");
      tick.current = setInterval(() => setElapsed(Date.now() - from), 200);
      mr.start();
      capTimer.current = setTimeout(() => mr.state !== "inactive" && end(), 25000);
    } catch (e) {
      release();
      setError(
        String(e && (e as any).name) === "NotAllowedError"
          ? "Microphone permission was refused"
          : "Couldn't reach the microphone"
      );
    }
  }

  async function keep(blob: Blob, took: number) {
    setState("saving");
    try {
      const hash = await hashOf(blob);
      /* Offline it is kept on this device and goes up before the card
         that names it, the same as RecordingScreen's (0.659). */
      await API.putOrHold("clip", hash, await blobToDataUrl(blob));
      if (!live.current) return;
      setLength(took);
      change.current(hash);
    } catch (e) {
      if (live.current) setError(API.explain(e));
    } finally {
      if (live.current) setState("idle");
    }
  }

  /* Tapped "+ Recording" with nothing kept: record straight away. Let go
     of the microphone when the row, or the screen, goes. */
  useEffect(() => {
    live.current = true;
    if (!clip) void begin();
    return () => {
      live.current = false;
      if (rec.current && rec.current.state !== "inactive") rec.current.stop();
      release();
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (state === "recording") {
    return (
      <div className="at-quickrec" role="status">
        <span className="at-quickrecdot" aria-hidden="true" />
        <span className="at-quickrectime">{`Recording\u2026 ${clock(elapsed)}`}</span>
        <Button size="sm" variant="danger" icon="pause" onClick={end}>Stop</Button>
      </div>
    );
  }
  return (
    <div className="at-quickrec">
      {state === "saving" ? <span className="at-quickrectime">Saving&hellip;</span> : clip ? (
        <>
          <PlayButton state={player.state as any} onClick={() => void player.play(clip)} label={`Play the recording of ${name || "this card"}`} />
          {length ? <span className="at-quickrectime">{clock(length)}</span> : null}
          <Button size="sm" variant="ghost" icon="mic" onClick={() => void begin()}>Again</Button>
        </>
      ) : (
        <Button size="sm" icon="mic" onClick={() => void begin()}>{error ? "Try again" : "Record"}</Button>
      )}
      {error ? <p className="at-hint at-quickrecerr" role="alert">{error}</p> : null}
    </div>
  );
}

/*
 * Where recording files are dropped, or picked, for one speed.
 *
 * A label around a hidden file input, so a press or Enter opens the picker
 * with nothing more written for it. Dragging sets a flag only to light the
 * box up; `depth` counts the enters and leaves, because the browser sends
 * a leave every time the pointer crosses onto the text inside.
 */
function ClipDrop({ label, disabled, onFiles }: {
  label: string;
  disabled: boolean;
  onFiles: (files: File[]) => void;
}) {
  const [over, setOver] = useState(false);
  const depth = useRef(0);
  const hasFiles = (e: React.DragEvent) =>
    Array.from(e.dataTransfer.types || []).includes("Files");
  return (
    <label
      className={`at-drop${over ? " over" : ""}${disabled ? " off" : ""}`}
      onDragEnter={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        depth.current += 1;
        if (!disabled) setOver(true);
      }}
      onDragOver={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        e.dataTransfer.dropEffect = disabled ? "none" : "copy";
      }}
      onDragLeave={() => {
        depth.current = Math.max(0, depth.current - 1);
        if (!depth.current) setOver(false);
      }}
      onDrop={(e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        depth.current = 0;
        setOver(false);
        if (!disabled) onFiles(Array.from(e.dataTransfer.files || []));
      }}
    >
      <Icon name="download" />
      <span>
        <strong>Drop {label.toLowerCase()} recordings here</strong>
        <span className="at-drop-sub">or press to choose files — several at once is fine</span>
      </span>
      <input
        type="file"
        accept="audio/*"
        multiple
        className="at-hidden"
        disabled={disabled}
        onChange={(e) => {
          const files = Array.from(e.target.files || []);
          if (files.length) onFiles(files);
          e.target.value = "";
        }}
      />
    </label>
  );
}

/*
 * Which words a phrase teaches.
 *
 * Shown only on a card that is a phrase or a sentence, because a single
 * word does not contain anything. The app proposes — every word card any
 * of whose forms it can find inside this one, a verb's conjugations and a
 * noun's plural as much as the word on the front — and the teacher accepts.
 * Only the front word was looked for once, so a sentence saying "she
 * wrote" never offered the card for "he wrote"; and the practice side
 * already looked through every form of a ticked card, so it was only the
 * offer that was missing. Where the form found is not the front word, the
 * row says which it was: a card offered for a word that is not in the
 * sentence would otherwise read as a mistake. It is
 * deliberately not automatic: finding a word inside another is done by
 * peeling prefixes, and in Arabic that occasionally lands on a different
 * real word. A wrong pairing would reach a learner as a question with no
 * right answer.
 *
 * A pairing already accepted stays whichever way the matcher later votes,
 * so improving the matcher can never silently drop a teacher's decision.
 */
function WordsUsed({ lang, text, cards, selfId, chosen, onChange, line = false, sentence = false }: {
  lang: Lang;
  /** A sentence card, which the list calls a sentence however short. */
  sentence?: boolean;
  text: string;
  cards: Card[];
  selfId?: string;
  chosen: string[];
  onChange: (ids: string[]) => void;
  /** A line of a conversation, which is asked even where it is one word. */
  line?: boolean;
}) {
  const kind = guessKind(text, lang);
  const found = useMemo(
    () => wordsOffered(text, (cards || []) as Item[], lang, selfId, { line }) as { card: Card; form: Form }[],
    [cards, lang, text, selfId, line],
  );
  const suggestions = found.map((m) => m.card);

  /* Anything ticked that the matcher no longer proposes — the phrase was
     edited, or it was ticked when the wording was different. It has to stay
     listed or there would be no way to untick it. */
  const kept = (chosen || []).filter((id) => !suggestions.some((c) => c.id === id));
  const keptCards = (cards || []).filter((c) => kept.includes(c.id));

  const locked = useContext(Locked);
  /* A sentence with nothing written yet still shows a word it was linked
     to on the way in (0.813), so the link can be seen and taken off. */
  const blank = !String(text || "").trim() || (kind === "word" && !line);
  if (!supportsContext(lang) || (blank && !(sentence && keptCards.length))) return null;
  /* Read with none ticked: left out, and named at the foot (0.759). */
  if (locked && !(chosen || []).length) return <Unfilled name="words with their own card" />;
  /* What this card is called in the list's line (0.776): a line of a
     conversation, a sentence, or — a word card of several words — a
     phrase. "Sentence" was said on all of them. */
  const self = line ? "line" : sentence || kind === "sentence" ? "sentence" : "phrase";
  if (!suggestions.length && !keptCards.length) {
    return (
      <div className="at-formblock at-mt5">
        <p className="at-eyebrow">Words with their own card</p>
        <Help>
          None of your single-word cards appear in this one. Add the word on its own card and it
          will be offered here.
        </Help>
      </div>
    );
  }

  /* Which form was found, where it is not the word on the front. */
  const foundAs = (c: Card): string => {
    const m = found.find((x) => x.card.id === c.id);
    const form = m && m.form;
    if (!form || form.ar === wordOf(c).ar) return "";
    const en = shownAlternatives(form.en);
    return en ? `found as ${shownAlternatives(form.ar)} (${en})` : `found as ${shownAlternatives(form.ar)}`;
  };
  /* A verb with its past *he* left blank is listed by the form it does
     have, under the name it was given — "to keep" — since its own word has
     no English either. A card's accepted answers, and its meanings, are
     shown with the dot between them; printed as stored they ran together
     with nothing in between. So the dot is theirs here, and "found as" is
     set off with a dash. */
  const options = suggestions.concat(keptCards).map((c) => ({
    id: String(c.id),
    title: shownAlternatives(wordOf(c).ar),
    note: [shownAlternatives(leadOf(c).en) || String(c.name || "") || shownAlternatives(wordOf(c).en), foundAs(c)]
      .filter(Boolean)
      .join(" — "),
  }));

  return (
    <div className="at-formblock at-mt5">
      {/* Named for what the words are (0.776, the owner's 5a): cards
          already made, not every word of the phrase. */}
      <p className="at-eyebrow">Words with their own card</p>
      {/* Said as the owner put it (0.740, and again 0.782, their 45a), and true: a word's own meaning
          is learnt in exercise group 1, and the in-a-phrase exercises are
          in groups 2 and 4 (levelOf), so they come after. A test holds
          the scheduler to it. */}
      <Help>Ticked words are learnt on their own first, then practised inside this {self}.</Help>
      <CheckList
        options={options}
        chosen={chosen || []}
        onToggle={(id, on) => onChange(on ? chosen.filter((x) => x !== id) : chosen.concat([id]))}
      />
    </div>
  );
}

/**
 * @param props  `scene` is which kind of card this opens as — turns instead of
 *   forms — and for a new card it is only the starting answer: the kind is
 *   a choice made here, in the one editor, rather than by having arrived
 *   through a different button. `draft` is a first line already written,
 *   for a card begun from a suggestion.
 */
/* A field of a card, in the words the editor labels it with. The script's
   name is the language's own and is a name; the other two are what they are
   called on the screen above. */
const fieldName = (field: string, lang: Lang): string =>
  field === "ar"
    ? (lang && lang.scriptLabel) || "The script"
    : field === "en"
    ? "English"
    : (lang && lang.translitLabel) || "The transliteration";

/*
 * A verb's forms, laid out the way the language lays them out.
 *
 * The table is the card's sub-forms seen through its two axes: a cell is a
 * sub-form carrying the row and column it sits in, and nothing more. So
 * this writes the same list the form blocks above write, and everything
 * downstream — the schedule, the recordings, the sync, the export — goes
 * on working without having been told what a verb is.
 *
 * Laid out down the page rather than across it. A grid of eight columns is
 * the way a grammar book prints one, and it is unusable on the phone this
 * app is mostly opened on; one line per cell, gathered under its tense,
 * says the same thing and can be typed with a thumb. The tenses are in the
 * order the language teaches them, which is the order they open in, and
 * the heading says so — a teacher filling in the past should know the
 * learner will not see it until the present is known.
 *
 * Each cell's English is typed. There was a row-level box that wrote all
 * of them from one word — "ate" giving "I ate", "she ate" — and it is gone
 * for the reason set out in verbs.ts: what it produced was wrong in the
 * present, where English inflects and the app must not know that it does.
 * Nineteen boxes is more typing than three and it is typing that produces
 * something true.
 */
/* What to call one cell out loud — "past · she". Read off the language's
   own labels, so a pack that names no persons says only its tense. */
function cellLabel(spec: VerbSpec | null, at: { row: string, col: string }) {
  const tense = tensesOf(spec).find((t) => t.id === at.row);
  const person = personsOf(spec).find((p) => p.id === at.col);
  return [tense ? tense.label : at.row, person ? person.label : ""].filter(Boolean).join(" · ");
}

/**
 * One cell written, added or dropped.
 *
 * A cell with nothing in any of its fields is not a blank the teacher is
 * coming back to — it is a form the language has not got — so it leaves
 * the list rather than being saved empty.
 *
 * In place, so a cell keeps where it sits in the list. Every keystroke
 * used to drop the cell and push it back on the end, which on a student's
 * device — where a form carrying no name of its own is known by its
 * position — handed the cells below it the schedules of their neighbours.
 * They carry names now, and the order is still worth keeping: it is what
 * carries a table written before they had one across its first save.
 *
 * Written here rather than inside the grid because the same cells are
 * also drawn as blocks, in the format the card's own word is written in —
 * two ways of showing one table, and one way of changing it.
 */
/**
 * One cell's boxes, and the one button that records it.
 *
 * The minimal way this app shows a form: the script, how it is said and
 * what it means on one line, and a microphone that lights when there is
 * something recorded. A list and an explanation under every one of a
 * verb's twenty-four cells would be the table's whole height again, so a
 * cell gets none — it says how many recordings there are and opens the
 * same screen the forms below open.
 *
 * Written once because two things show a cell: the grid a verb's table is
 * drawn as, and the short labelled list a card's other forms are drawn as
 * where there are only a few of them. Same boxes either way; what differs
 * is what stands over them.
 */
function CellFields({ lang, cell, which, saysHow, asksEnglish = true, several = false, onChange, onRecord }: {
  lang: Lang;
  cell: Record<string, any> | null;
  /** What to call this one where a label has to name it out loud — for a
      screen reader, and on the recording screen's title. */
  which: string;
  /** Whether this language has a pronunciation worth writing per cell. */
  saysHow: boolean;
  /** Whether the cell has an English of its own. Not a form met only in
      the verb's examples, whose English those make — see VerbExample. */
  asksEnglish?: boolean;
  /** Whether it may be given further accepted meanings: a verb's own. */
  several?: boolean;
  onChange: (patch: Record<string, any>) => void;
  onRecord: () => void;
}) {
  const locked = useContext(Locked);
  const written = !!(cell && String(cell.ar || "").trim());
  const heard = cell ? clipsOf(cell).length : 0;
  return (
    <>
      <div className="at-cellfields">
        <ScriptInput
          compact
          lang={lang}
          label={`${lang.scriptLabel} for ${which}`}
          value={(cell && cell.ar) || ""}
          onChange={(v) => onChange({ ar: v })}
        />
        {saysHow && (
          <input
            className="at-input"
            aria-label={`${lang.translitLabel} for ${which}`}
            value={(cell && cell.lat) || ""}
            placeholder={lang.translitLabel.toLowerCase()}
            onChange={(e) => onChange({ lat: e.target.value })}
          />
        )}
        {asksEnglish && (several ? (
          /* A verb's form may mean more than one thing, each accepted
             (0.891, the owner's 4b): *you like* and *you love*. */
          <Alternatives
            of={which}
            value={(cell && cell.en) || ""}
            onChange={(en) => onChange({ en })}
            render={(value, set, label) => (
              <input
                className="at-input"
                aria-label={label}
                value={value}
                placeholder="English"
                onChange={(e) => set(e.target.value)}
              />
            )}
          />
        ) : (
          <input
            className="at-input"
            aria-label={`English for ${which}`}
            value={(cell && cell.en) || ""}
            placeholder="English"
            onChange={(e) => onChange({ en: e.target.value })}
          />
        ))}
      </div>
      {/* Read, a cell's recordings are opened to be listened to; with none,
          there is nothing to open and the button is not there. */}
      {locked && heard ? (
        <Pressable
          className="at-icon at-cellmic on"
          title={`${plural(heard, "recording")} · ${which}`}
          aria-label={`${plural(heard, "recording")} · ${which}`}
          onClick={onRecord}
        >
          <Icon name="mic" />
        </Pressable>
      ) : (
        <IconButton
          icon="mic"
          label={heard ? `${plural(heard, "recording")} · ${which}` : `Record ${which}`}
          className={`at-cellmic${heard ? " on" : ""}`}
          disabled={!written}
          onClick={onRecord}
        />
      )}
    </>
  );
}

export function writeCell(
  { cells, of, mint }: {
    cells: Record<string, any>[];
    /** Whose table: "" for the card's own, a form's name for that form's. */
    of: string;
    mint: () => string;
  },
  row: string,
  col: string,
  patch: Record<string, any>,
): Record<string, any>[] {
  const ours = (c: Record<string, any>) => String(c.of || "") === of;
  const had = cells.find((c) => c.row === row && c.col === col && ours(c)) || null;
  const next = {
    ...(had || { ...blankForm(), row, col, ...(of ? { of } : null), id: mint() }),
    ...patch,
  };
  if (!["ar", "en", "lat"].some((f) => String(next[f] || "").trim())) {
    return cells.filter((c) => !(c.row === row && c.col === col && ours(c)));
  }
  return had ? cells.map((c) => (c === had ? next : c)) : cells.concat([next]);
}

function VerbTable({ lang, spec, of = "", ofLabel = "", inline = false, cells, mint, onChange, onRecord, pronouns, examples, exampleReads = [], exampleForms = [], onExamples, verbName = "", tenseExamples }: {
  lang: Lang;
  spec: VerbSpec;
  /** The verb's examples, where its table has a row practised in them —
      see ExampleDraft — what each was read as, the forms they can use,
      and how to change them. */
  examples?: ExampleDraft[];
  exampleReads?: ExampleRead[];
  exampleForms?: Form[];
  onExamples?: (next: ExampleDraft[]) => void;
  /** The verb's name, which the examples' English is found by. */
  verbName?: string;
  /** What each other tense's own examples need, where the table takes them
      (0.872) — see TenseExampleFields. */
  tenseExamples?: TenseExampleWiring;
  /** The pronoun written for each column, where the language has them —
      shown beside the column's name. Only a verb's table: its columns are
      who does it, which is what a pronoun is. */
  pronouns?: Record<string, string>;
  /* Whose table this is: "" for the card's own word, a form's name for
     that form's. A verb passes nothing — a verb's table is the card's, and
     there is one of it. A word that takes pronouns on its end has one per
     form, and two of them have a *me* apiece, so every read and every
     write below is against this one table and not against the list. */
  of?: string;
  /* What that form is called on screen — "Form 2" — for the labels a
     screen reader reads and the recording screen's title. Empty where the
     table is the only one there is. */
  ofLabel?: string;
  /* Whether it sits inside the block of the form it belongs to, rather
     than standing as a block of its own. */
  inline?: boolean;
  cells: Record<string, any>[];
  /* A name for a cell nobody has written yet, free across this whole card.
     Handed in rather than worked out here: a name has to be unlike every
     form's as well as every other cell's, and this component is shown one
     table of one form. */
  mint: () => string;
  onChange: (cells: Record<string, any>[]) => void;
  onRecord: (row: string, col: string) => void;
}) {
  const locked = useContext(Locked);
  const mine = (c: Record<string, any>) => String(c.of || "") === of;
  const at = (row: string, col: string) =>
    cells.find((c) => c.row === row && c.col === col && mine(c)) || null;

  const write = (row: string, col: string, patch: Record<string, any>) =>
    onChange(writeCell({ cells, of, mint }, row, col, patch));

  /*
   * The columns that are another's copy unless the teacher says otherwise
   * — Arabic's *I (f)* — and which of them this verb keeps apart.
   *
   * A verb has one *I*: باكل and أكلت are anybody's. Only a few words have
   * two, and those are the ones a tick opens the second box for. Opened
   * where the verb already has a different word written there, since that
   * is a verb with two; closed, it takes whatever was typed in the second
   * box away with it, because a box nobody can see is a box nobody would
   * know was saved. A form's table of pronouns joins nothing.
   */
  const joining = of ? [] : personsOf(spec).filter((p) => joinsOf(spec, p));
  /* Hebrew's *I (f)*, *we (f)* and *they (f)* join only in the past and
     the future (`joinsIn`): the column stays, and the tick decides those
     rows alone. Opened where one of those rows has a word written that is
     not its mate's, which is a verb with two. */
  const byRow = joining.filter((p) => Array.isArray(p.joinsIn));
  const [apart, setApart] = useState<Set<string>>(
    () =>
      new Set(
        joining
          .filter((p) =>
            Array.isArray(p.joinsIn)
              ? p.joinsIn.some((row) => keepsApartIn({ subs: cells }, spec, p, row))
              : cells.some((c) => c.col === p.id && mine(c) && String(c.ar || "").trim()),
          )
          .map((p) => p.id),
      ),
  );
  const keepApart = (person: VerbPerson, on: boolean) => {
    setApart((had) => {
      const next = new Set(had);
      if (on) next.add(person.id);
      else next.delete(person.id);
      return next;
    });
    /* A column joined row by row loses its boxes in those rows only: its
       present is a word of its own whatever the tick says. */
    const rows = person.joinsIn;
    if (!on) onChange(cells.filter((c) => !(c.col === person.id && mine(c) && (!rows || rows.includes(c.row)))));
  };
  const hidden = new Set(joining.filter((p) => !byRow.includes(p) && !apart.has(p.id)).map((p) => p.id));
  const plain = new Set(joining.filter((p) => hidden.has(p.id)).map((p) => joinsOf(spec, p)));
  const persons = personsOf(spec)
    .filter((p) => !hidden.has(p.id))
    .map((p) => (plain.has(p.id) && p.alone ? { ...p, label: p.alone } : p));
  /* A language whose verbs do not vary by person has one column and no
     word for it, and a line reading "any: đã ăn" would be naming something
     the language does not distinguish. */
  const named = persons.some((p) => p.label);
  /* The tick for each column that joins another, said about the word and
     not about who says it: "'I' has two forms", and the pair that shows
     which verbs those are. */
  const ticks = joining.map((person) => {
    const to = personsOf(spec).find((p) => p.id === joinsOf(spec, person));
    const name = (to && (to.alone || to.label)) || person.label;
    /* "in the past and future", for a column joined in those rows only. */
    const inRows = (person.joinsIn || []).map((row) => (tensesOf(spec).find((t) => t.id === row) || { label: row }).label);
    const where = inRows.length ? ` in the ${inRows.join(" and ")}` : "";
    return (
      <label className="at-tickrow" key={person.id} data-el="verb-two-forms">
        <input
          type="checkbox"
          checked={apart.has(person.id)}
          onChange={(e) => keepApart(person, e.target.checked)}
        />
        <span className="at-tickbody">
          <b>{`‘${name}’ has two forms${where}`}</b>
          {person.example ? (
            <i>
              {"Like "}
              <span lang={lang.id} dir={lang.direction}>{person.example}</span>
              {". Leave it off where one word is said by everyone."}
            </i>
          ) : null}
        </span>
      </label>
    );
  });
  /* A box for the pronunciation only where the language asks for one to be
     written. Vietnamese calls it a note and never drills it, so a column of them
     across a whole table would be twenty-four boxes nothing reads — the
     note belongs on the verb itself, which still has its own field below. */
  const saysHow = lang.translitDrilled !== false;

  /* One row of the table, whether it stands on its own or inside the block
     of the form it belongs to. A table hung off a form is a part of that
     form rather than a section beside it, so there it is a subsection of
     that block — the same thing the form's own fields and "Reference —
     never drilled" are in the blocks above. */
  /* A row that has fewer columns than the table — a command, said to
     *you* — offers boxes for those alone, and for any other a word was
     already written in, so nothing typed is ever out of sight. */
  const declared = (tense: VerbTense) =>
    Array.isArray(tense.persons) && tense.persons.length
      ? persons.filter((p) => tense.persons!.includes(p.id) || !!String((at(tense.id, p.id) || {}).ar || "").trim())
      : persons;
  /* And in a row where a column joined row by row is not ticked apart, its
     box is left out and its mate is called by its plain name — one "I" in
     the past — unless a word is already written in it. */
  const rowPersons = (tense: VerbTense) => {
    const folded = byRow.filter(
      (p) => !apart.has(p.id) && p.joinsIn!.includes(tense.id) && !String((at(tense.id, p.id) || {}).ar || "").trim(),
    );
    if (!folded.length) return declared(tense);
    const gone = new Set(folded.map((p) => p.id));
    const alone = new Set(folded.map((p) => joinsOf(spec, p)));
    return declared(tense)
      .filter((p) => !gone.has(p.id))
      .map((p) => (alone.has(p.id) && p.alone ? { ...p, label: p.alone } : p));
  };
  const row = (tense: VerbTense, at_: number) => (
    <>
      {rowPersons(tense).map((person) => {
            const cell = at(tense.id, person.id);
            /* What to call this one when a label has to name it out loud —
               for a screen reader, and on the recording screen's title.
               Whose table it is comes first where there is more than one of
               them on screen: two forms of a word have a *me* apiece, and
               a box labelled only "me" would be two boxes with one name. */
            const which = [ofLabel, tense.label, person.label].filter(Boolean).join(" · ");
            /* Nothing marks the cell a dictionary would list this verb
               under. It used to carry a gold label reading "· the
               dictionary form", which made one row of the table a
               different width and a different colour from the rest and
               asked the teacher to hold a piece of grammar theory in mind
               while typing. The cell is a cell. Where it matters — a verb
               cannot be saved without it — the editor says so at the
               moment it matters, and not before. */
            return (
              <div className="at-cellrow" key={person.id}>
                {named && (
                  <span className="at-celllabel">
                    {person.label}
                    {pronouns && pronouns[person.id] ? (
                      <span className="at-cellpronoun" lang={lang.id} dir={lang.direction}>
                        {pronouns[person.id]}
                      </span>
                    ) : null}
                  </span>
                )}
                <CellFields
                  lang={lang}
                  cell={cell}
                  which={which}
                  saysHow={saysHow}
                  asksEnglish={!tense.examples}
                  several={spec === verbOf(lang)}
                  onChange={(patch) => write(tense.id, person.id, patch)}
                  onRecord={() => onRecord(tense.id, person.id)}
                />
              </div>
            );
      })}
    </>
  );

  /* Inside the block of the form it belongs to, under a name the caller
     has already written across the top of the subsection. So the row is
     named here only where there is more than one of them to tell apart —
     a single row would be the subsection's own name said twice. */
  if (inline) {
    const rows = tensesOf(spec);
    return (
      <>
        {rows.map((tense, at_) => (
          <div key={tense.id}>
            {rows.length > 1 && <p className="at-groupline">{tense.label}</p>}
            {row(tense, at_)}
          </div>
        ))}
      </>
    );
  }

  /* Read (0.759): one table per tense, with only the persons written in,
     under the tense's name; a tense with none is left out and named at the
     foot of the tab. Its examples stay under it. */
  if (locked) {
    return (
      <>
        {ticks.length > 0 && <div className="at-mt5">{ticks}</div>}
        {tensesOf(spec).map((tense) => {
          const rows: ReadRow[] = rowPersons(tense).map((person) => ({
            key: person.id,
            name: [person.label, pronouns && pronouns[person.id] ? pronouns[person.id] : ""].filter(Boolean).join(" · ") || person.id,
            form: (at(tense.id, person.id) || NO_CELL) as Record<string, any>,
          }));
          if (!rows.some((r) => formWritten(r.form))) return <Unfilled key={tense.id} name={tense.label.toLowerCase()} />;
          return (
            <div className="at-formblock at-mt5" key={tense.id}>
              <div className="at-formhead">
                <span className="at-formnum">{tense.label}</span>
              </div>
              <ReadForms lang={lang} rows={rows} />
              {tense.examples && onExamples && (
                <ExampleFields
                  lang={lang}
                  spec={spec}
                  sample={tense.sample || null}
                  examples={examples || []}
                  reads={exampleReads}
                  onChange={onExamples}
                  verbName={verbName}
                  cells={exampleForms}
                  saysHow={saysHow}
                />
              )}
              {tenseExamples && tenseExamples.rows.includes(tense.id) && (
                <TenseExampleFields lang={lang} spec={spec} tense={tense} wiring={tenseExamples} saysHow={saysHow} />
              )}
            </div>
          );
        })}
      </>
    );
  }
  return (
    <>
      {ticks.length > 0 && <div className="at-mt5">{ticks}</div>}
      {tensesOf(spec).map((tense, at_) => (
        <div className="at-formblock at-mt5" key={tense.id}>
          <div className="at-formhead">
            <span className="at-formnum">{tense.label}</span>
            {/* Which row opens when, which is only worth saying where there
                is more than one of them: "taught first" over the single row
                of an attached-pronoun table names an order it is not in.
                What that one waits on is the word itself, and the line
                under the table says so. */}
            {tensesOf(spec).length > 1 && (
              <span className="at-formrole">
                {at_ === 0
                  ? "taught first"
                  : `opens once the ${tensesOf(spec)[at_ - 1].label} is known`}
              </span>
            )}
          </div>
          {row(tense, at_)}
          {tense.examples && onExamples && (
            <ExampleFields
              lang={lang}
              spec={spec}
              sample={tense.sample || null}
              examples={examples || []}
              reads={exampleReads}
              onChange={onExamples}
              verbName={verbName}
              cells={exampleForms}
              saysHow={saysHow}
            />
          )}
          {tenseExamples && tenseExamples.rows.includes(tense.id) && (
            <TenseExampleFields lang={lang} spec={spec} tense={tense} wiring={tenseExamples} saysHow={saysHow} />
          )}
        </div>
      ))}
    </>
  );
}

/*
 * The examples a verb's subjunctive is practised in, under its forms.
 *
 * Up to three, each met once for every form above it — see VerbExample.
 * Written the way a teacher says one: a sentence, for one person, with one
 * of the forms above in it — لازم تاكلي, *you must eat*. The app finds the
 * gap and the person in it (readExample), and under each is what two of
 * the other persons will read as, worked out the way a question works it
 * out: the teacher sees it was read right, before saving.
 *
 * Until 0.469 an example was written as the pattern itself — a chip for
 * the gap, three more for the English, and whose wish it was asked apart
 * — and the owner, who writes them, could not follow it. See "A
 * subjunctive example is written as a sentence" in DECISIONS.md.
 */

/**
 * One example on the screen. As stored, until the teacher changes it —
 * shown as the sentence it reads as for the person it was written for,
 * so it follows the forms above while they are edited — and from the
 * first change, as the sentence being written, read afresh each time.
 */
type ExampleDraft = { kept: VerbExample } | { said: ExampleSentence };
type ExampleRead = ReturnType<typeof readExample>;

const NO_SENTENCE: ExampleSentence = { ar: "", lat: "", en: "" };
const blankDraft = (d: ExampleDraft): boolean => ("kept" in d ? false : blankSentence(d.said));

function ExampleFields({ lang, spec, sample, examples, reads, onChange, verbName, cells, saysHow }: {
  lang: Lang;
  spec: VerbSpec;
  /** The language's own example of one, for the placeholders. */
  sample: { ar: string; lat?: string; en: string } | null;
  examples: ExampleDraft[];
  /** What each was read as, or what is wrong with it — see readExample. */
  reads: ExampleRead[];
  onChange: (next: ExampleDraft[]) => void;
  verbName: string;
  /** The forms of the row that are written, one of which an example has. */
  cells: Form[];
  saysHow: boolean;
}) {
  /* Always one to write in, so the section is never a button alone. */
  const drafts: ExampleDraft[] = examples.length ? examples : [{ said: NO_SENTENCE }];
  const shownOf = (d: ExampleDraft): ExampleSentence =>
    ("kept" in d ? sentenceOf(d.kept, cells, verbName, spec) : d.said);
  const write = (at: number, patch: Partial<ExampleSentence>) =>
    onChange(drafts.map((d, i) => (i === at ? { said: { ...shownOf(d), ...patch } } : d)));
  const drop = (at: number) => onChange(drafts.filter((_, i) => i !== at));
  /* The language's example, said for a person written above — "she"
     where she is, who reads plainest — for the line saying what to write
     and for the boxes' placeholders. */
  const sampleCell = cells.find((c) => c.col === "she") || cells[0];
  const shownSample = sample && sampleCell ? filledExample({ name: verbName }, sampleCell, sample, spec) : null;
  const eat = verbPlainShown(verbName);
  /*
   * A subsection of the subjunctive's own section, as a table's practice
   * ticks are of theirs: a well headed in the section's small capitals,
   * and each example a panel inside it. The heading says what the panel
   * is for, because that is the question a teacher arriving here has.
   */
  return (
    <div className="at-part at-mt4" data-el="editor-verb-examples">
      <p className="at-groupline">Sentences the subjunctive is practised in</p>
      <p className="at-hint">
        Students practise these forms inside short examples, never on their own. Write each
        example as you would say it, for any one person, with one of the forms above in it
        {shownSample ? <>: for example, <span lang={lang.id} dir={lang.direction}>{shownSample.ar}</span> — {shownSample.en}</> : null}.
      </p>
      <p className="at-hint">
        In the English, say who (I, she, her…) and write the verb as in its name: {eat}, or
        to {eat}. The app writes the example out for every other person, and shows you two of
        them under it.
      </p>
      {!cells.length && <p className="at-hint">Fill in the forms above first.</p>}
      {drafts.map((d, at) => {
        const ex = shownOf(d);
        const read: ExampleRead = reads[at] || { ok: null, trouble: "" };
        const which = `example ${at + 1}`;
        const others = read.ok ? othersOf(read.ok, cells, verbName, spec) : [];
        return (
          <div className="at-part" key={at} data-el="editor-verb-example">
            <div className="at-examplehead">
              <p className="at-groupline">{cap(which)}</p>
              {(drafts.length > 1 || !blankDraft(d)) && (
                <Button variant="ghost" size="sm" icon="delete" onClick={() => drop(at)}>
                  Remove
                </Button>
              )}
            </div>
            <Field label={lang.scriptLabel}>
              <ScriptInput
                lang={lang}
                label={`${lang.scriptLabel} for ${which}`}
                placeholder={shownSample ? shownSample.ar : undefined}
                value={ex.ar}
                onChange={(v) => write(at, { ar: v })}
              />
            </Field>
            {saysHow && (
              <Field label={lang.translitLabel}>
                <input
                  className="at-input"
                  aria-label={`${lang.translitLabel} for ${which}`}
                  placeholder={shownSample && shownSample.lat ? shownSample.lat : lang.translitLabel.toLowerCase()}
                  value={ex.lat || ""}
                  onChange={(e) => write(at, { lat: e.target.value })}
                />
              </Field>
            )}
            <Field label="English">
              <input
                className="at-input"
                aria-label={`English for ${which}`}
                placeholder={shownSample ? shownSample.en : "English"}
                value={ex.en}
                onChange={(e) => write(at, { en: e.target.value })}
              />
            </Field>
            {read.trouble && <p className="at-formneed unmet">{read.trouble}</p>}
            {others.length > 0 && (
              <ul className="at-hint at-examplekeys" data-el="editor-verb-example-preview">
                {others.map((p, i) => (
                  <li key={i}>
                    <span lang={lang.id} dir={lang.direction}>{p.ar}</span> — {p.en}
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
      {drafts.length < MAX_EXAMPLES && (
        <Button variant="ghost" size="sm" icon="add" className="at-mt3" onClick={() => onChange(drafts.concat([{ said: { ...NO_SENTENCE } }]))}>
          Add an example
        </Button>
      )}
    </div>
  );
}

/** One example of a tense on the screen: as stored until it is changed,
    then as it is being written — as ExampleDraft is. */
type TenseDraft = { row: string } & ({ kept: TenseExample } | { said: ExampleSentence });
type TenseRead = ReturnType<typeof readTenseExample>;

/** What the examples of a verb's tenses are written with. */
interface TenseExampleWiring {
  /** The rows that take them — see tenseExampleRows. */
  rows: string[];
  drafts: TenseDraft[];
  /** What each was read as, beside `drafts`. */
  reads: TenseRead[];
  onChange: (next: TenseDraft[]) => void;
  cellsOf: (row: string) => Form[];
  pronouns: PronounWords;
  /** What a blank beside the verb may be, and how many words are behind a
      name — the sentence's own list, without persons, verbs and numbers. */
  offers: BlankOffer[];
  behindOf: (name: string) => number;
}

/* The blanks a tense's example may have, off a sentence's list: a noun is
   put in as it is, with no question after it. */
const exampleBlanks = (offers: BlankOffer[]): BlankOffer[] =>
  offers
    .filter((o) => (o.kind === "category" || o.kind === "group" || o.kind === "card") && blankFits(o.name))
    .map(({ readings: _readings, ...o }) => o);

const saidOf = (d: TenseDraft): ExampleSentence | null => ("kept" in d ? null : d.said);

/*
 * The examples one of a verb's other tenses is practised in, under its
 * forms (0.872): the present, the past, a command.
 *
 * Every one is optional, so with none there is only the button. Written as
 * the subjunctive's are, for any one person; the pronoun is written by the
 * app where the teacher left it out, and the line under the boxes shows the
 * example as it will read. One blank may stand beside the verb, for a thing
 * or a place.
 */
function TenseExampleFields({ lang, spec, tense, wiring, saysHow }: {
  lang: Lang;
  spec: VerbSpec;
  tense: VerbTense;
  wiring: TenseExampleWiring;
  saysHow: boolean;
}) {
  const locked = useContext(Locked);
  const [putting, setPutting] = useState<{ put: (name: string) => void } | null>(null);
  const { drafts, reads, onChange, pronouns } = wiring;
  const cells = wiring.cellsOf(tense.id);
  const mine = drafts.map((d, i) => ({ d, i })).filter(({ d }) => d.row === tense.id);
  const command = tense.id === COMMAND_ROW;
  const shownOf = (d: TenseDraft): ExampleSentence => saidOf(d) || tenseSentence((d as { kept: TenseExample }).kept, cells, spec, pronouns);
  const write = (at: number, patch: Partial<ExampleSentence>) =>
    onChange(drafts.map((d, i) => (i === at ? { row: d.row, said: { ...shownOf(d), ...patch } } : d)));
  const add = () => onChange(drafts.concat([{ row: tense.id, said: { ...NO_SENTENCE } }]));
  const heading = <p className="at-groupline">Sentences the {tense.label} is practised in</p>;
  /* A blank in a line that only shows: its name, where its word will go. */
  const named = (text: string) => text.replace(/\{\{\s*([^{}]*?)\s*\}\}/g, (_, name) => `(${blankLabel(name)})`);
  const line = (p: ExampleSentence, key: number) => (
    <li key={key}>
      <span lang={lang.id} dir={lang.direction}>{named(p.ar)}</span> — {named(p.en)}
    </li>
  );
  if (locked) {
    if (!mine.length) return null;
    return (
      <div className="at-part at-mt4" data-el="editor-tense-examples">
        {heading}
        <ul className="at-hint at-examplekeys">{mine.map(({ d }, n) => line(shownOf(d), n))}</ul>
      </div>
    );
  }
  if (!mine.length) {
    return (
      <Button variant="ghost" size="sm" icon="add" className="at-mt3" data-el="editor-tense-example-add" onClick={add}>
        Add an example of the {tense.label}
      </Button>
    );
  }
  /* The words an example starts from, off a form written above: *she*
     where she is, who reads plainest. */
  const start = cells.find((c) => c.col === "she") || cells[0];
  const begun = start ? tenseSentence({ row: tense.id, ar: command ? "{{verb}} …" : "{{pronoun}} {{verb}} …", en: command ? "{{verb}} …" : "{{verb-who}} {{verb}} …", as: String(start.col || "") }, cells, spec, pronouns) : null;
  return (
    <div className="at-part at-mt4" data-el="editor-tense-examples">
      {heading}
      <p className="at-hint">
        Optional. Write each one for any one person, with one of the forms above in it
        {begun ? <>, such as <span lang={lang.id} dir={lang.direction}>{begun.ar}</span> — {begun.en}</> : "."}
        {command
          ? " The app writes it out for everyone it can be said to."
          : " The app writes it out for every other person, with their pronoun."}
        {" "}One blank may take the place of a thing or a place; students see only words they know in it.
      </p>
      {!cells.length && <p className="at-hint">Fill in the forms above first.</p>}
      {mine.map(({ d, i }, n) => {
        const ex = shownOf(d);
        const read: TenseRead = reads[i] || { ok: null, trouble: "" };
        const which = `${tense.label} example ${n + 1}`;
        const hole = extraBlank(ex) || slotsIn(ex.lat || "")[0] || "";
        const blanks: BlankWiring = {
          names: hole ? [hole] : [],
          ...(hole ? {} : { onNew: (put) => setPutting({ put }) }),
        };
        const removeBlank = (name: string) =>
          write(i, { ar: withoutSlot(ex.ar, name), lat: withoutSlot(ex.lat || "", name), en: withoutSlot(ex.en, name) });
        const shown = read.ok
          ? [tenseSentence(read.ok, cells, spec, pronouns), ...tenseOthers(read.ok, cells, spec, pronouns)]
          : [];
        return (
          <div className="at-part" key={i} data-el="editor-tense-example">
            <div className="at-examplehead">
              <p className="at-groupline">{`Example ${n + 1}`}</p>
              <Button variant="ghost" size="sm" icon="delete" onClick={() => onChange(drafts.filter((_, j) => j !== i))}>
                Remove
              </Button>
            </div>
            <Field label={lang.scriptLabel}>
              <BlankField wiring={blanks} value={ex.ar} onChange={(v) => write(i, { ar: v })} label={`${lang.scriptLabel} for ${which}`} lang={lang} script>
                {(box) => (
                  <ScriptInput
                    lang={lang}
                    label={`${lang.scriptLabel} for ${which}`}
                    value={ex.ar}
                    onChange={(v) => write(i, { ar: v })}
                    box={box}
                    onRemoveBlank={removeBlank}
                  />
                )}
              </BlankField>
            </Field>
            {saysHow && (
              <Field label={lang.translitLabel}>
                <BlankField wiring={blanks} value={ex.lat || ""} onChange={(v) => write(i, { lat: v })} label={`${lang.translitLabel} for ${which}`} lang={lang}>
                  {(box) => (
                    <BlankText
                      box={box}
                      className="at-input"
                      label={`${lang.translitLabel} for ${which}`}
                      placeholder={translitHint(lang)}
                      value={ex.lat || ""}
                      onChange={(v) => write(i, { lat: v })}
                      onRemove={removeBlank}
                    />
                  )}
                </BlankField>
              </Field>
            )}
            <Field label="English">
              <BlankField wiring={blanks} value={ex.en} onChange={(v) => write(i, { en: v })} label={`English for ${which}`} lang={lang}>
                {(box) => (
                  <BlankText
                    box={box}
                    className="at-input"
                    label={`English for ${which}`}
                    placeholder={englishHint(lang)}
                    value={ex.en}
                    onChange={(v) => write(i, { en: v })}
                    onRemove={removeBlank}
                  />
                )}
              </BlankField>
            </Field>
            {read.trouble && <p className="at-formneed unmet">{read.trouble}</p>}
            {shown.length > 0 && (
              <ul className="at-hint at-examplekeys" data-el="editor-tense-example-preview">{shown.map(line)}</ul>
            )}
          </div>
        );
      })}
      {mine.length < MAX_EXAMPLES && (
        <Button variant="ghost" size="sm" icon="add" className="at-mt3" onClick={add}>
          Add an example
        </Button>
      )}
      {putting && (
        <BlankScreen
          lang={lang}
          offers={wiring.offers}
          behindOf={wiring.behindOf}
          onPick={(name) => putting.put(name)}
          onClose={() => setPutting(null)}
        />
      )}
    </div>
  );
}

/*
 * What a sentence's English says for a verb blank that takes the
 * subjunctive: one of its three readings, offered as chips under the
 * English box — see the sentence's wiring — since the form has no English
 * of its own; and, for "to + verb" in a sentence with no subject for the
 * verb to follow, whose wish it is.
 */
function SubjunctiveEnglish({ slot, spec, english, alone, wish, onWish }: {
  slot: string;
  spec: VerbSpec;
  english: string;
  alone: boolean;
  wish: string;
  onWish: (who: string) => void;
}) {
  const words = slotsIn(english);
  const said = ["who", "plain", "to"].some((r) => words.includes(`${slot}-${r}`));
  const persons = personsOf(spec);
  return (
    <>
      <p className="at-hint" data-el="editor-subjunctive-english">
        {said
          ? "The subjunctive's English is put together for each person from the chips in the English."
          : `The subjunctive has no English of its own. In the English, use the chips under the box for this blank: ${blankLabel(`${slot}-who`)}, ${blankLabel(`${slot}-plain`)} or ${blankLabel(`${slot}-to`)}.`}
      </p>
      {alone && words.includes(`${slot}-to`) && (
        <Field label="Whose wish is it?" hint="Who wants, in “to + verb”: I want to eat, I want her to eat." className="at-mt3">
          <select
            className="at-input"
            aria-label={`Whose wish is it, for ${slot}`}
            value={wish || (persons[0] ? persons[0].id : "")}
            onChange={(e) => onWish(e.target.value)}
          >
            {persons.map((p) => (
              <option key={p.id} value={p.id}>{p.label || p.id}</option>
            ))}
          </select>
        </Field>
      )}
    </>
  );
}

/* The verb as the help line names it — *eat* — or a stand-in while the
   verb has no name yet. */
const verbPlainShown = (name: string): string => String(name || "").trim().replace(/^to\s+/i, "").trim() || "eat";

/*
 * Naming a blank, which is the one thing here nobody can do by choosing.
 *
 * The name of a blank is the one thing on this screen that has to match
 * something written on another card exactly, and it used to be a free-text
 * box on its own: typing `names` where every other card says `name` was
 * accepted, saved, and filled nothing for ever, with nothing on screen to
 * notice — the only silent failure the editor had. So every blank this
 * language already knows about is a row in a list beside this box, and
 * typing one out is what you do once, for the first of its kind.
 *
 * Both halves of the section have one, because both name blanks and
 * neither can offer a name nobody has written yet. What they do with it
 * differs and is the caller's business: one writes it into the card's
 * words, the other says the card fills it.
 *
 * Narrowed as it is typed to the shape a slot may have — see fillNames,
 * which narrows the same way on the way to disk. Doing it here is what
 * stops a teacher typing "Name Is!" and being handed "nameis" by a save
 * they have already forgotten about.
 */
function BlankNameBox({ label, placeholder, taken, onName, value, onType }: {
  label: string;
  placeholder: string;
  /** Names already on this list, which are chosen rather than typed again. */
  taken: string[];
  onName: (name: string) => void;
  /** What is typed, where the box is also a search and whatever it sits
      over needs to read it — see TagSheet. Held here otherwise. */
  value?: string;
  onType?: (typed: string) => void;
}) {
  const [own, setOwn] = useState("");
  const made = value ?? own;
  const setMade = (next: string) => (onType ? onType(next) : setOwn(next));
  const name = made.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24);
  const add = () => {
    if (!name || taken.includes(name)) return;
    onName(name);
    setMade("");
  };
  return (
    <div className="at-blanknew">
      <SearchBox
        value={made}
        placeholder={placeholder}
        aria-label={label}
        onChange={(next) => setMade(next.toLowerCase().replace(/[^a-z0-9_-]/g, "").slice(0, 24))}
        onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } }}
      />
      <Button variant="ghost" size="sm" disabled={!name || taken.includes(name)} onClick={add}>
        Add
      </Button>
    </div>
  );
}

/* ==================================================================
   Putting a blank into a sentence
   ==================================================================

   Writing "{{name}}" meant typing it — the braces, the spelling, and the
   same name again in each of the three fields, with nothing on screen to
   say whether it matched what the other cards call it. A name half a
   letter out matched nothing for ever and looked exactly like one that
   matched. That was the last silent failure on this screen.

   So a blank is put in rather than typed, and three things do it.

   * **The bar**, under every field a sentence has: a chip per blank the
     card knows, and a button for a blank it does not. A chip that is in
     this field already is marked as such; one that is not is a tap away
     from being in it. That is the whole of "the other fields should offer
     it": a blank belongs to the card, so the moment one field has it the
     rest are one tap from agreeing, which is the rule the save has always
     enforced and never helped anybody keep.
   * **The rail**, which appears under the field while a chip is being
     dragged: the sentence cut into its words, with a target in each gap.
     Where a tap puts a blank at the caret, a drag puts it exactly where
     it goes, and moves one already there. Word-sized targets, for the
     reasons in `dropRail`.
   * **The sheet**, for a blank nobody has written yet: every name that
     means something in this language, each saying what it would take and
     how many words are behind it today, over a box for a name of one's
     own.
   ================================================================== */

/** A blank the sheet can offer, and what choosing it would mean. */
interface BlankOffer {
  name: string;
  /** What would go in the hole, in the teacher's words. */
  note: string;
  /** How many words are behind it today — nothing is a hole that starves. */
  words: number;
  kind: "any" | "category" | "group" | "card" | "numbers";
  /** What the row is called, where that is not its name — Numbers, and
      Counting things, whose names are the blank that is every stretch. */
  label?: string;
  /** On a numbers row, whether it counts things. */
  counted?: boolean;
  /**
   * The ways this blank can be read, where it can be read more than one —
   * a pronoun as *I*, *I am* or *am I*. Choosing the blank then asks which,
   * and what is put in the field is the name of the one chosen. Absent on
   * every other blank, which is put in as it is.
   */
  readings?: Reading[];
  /** What the second step says above the ways it can be read. */
  readingsHint?: string;
  /** Whether those are a noun's, which ask about a pronoun on the end
      afterwards rather than instead — see endsReadings. */
  nounReads?: boolean;
}

/**
 * One way a blank can be read, offered once the blank is chosen.
 *
 * `name` is the blank put in the field — a pronoun's three readings are
 * three blanks. `rows`, where given, is what the sentence then narrows
 * that blank to, the way it narrows a verb blank to tenses: a noun read
 * with or without a pronoun on its end is one blank, narrowed.
 */
interface Reading {
  name: string;
  label: string;
  note: string;
  rows?: string[];
  /** How many words stand in the blank read this way, where that is fewer
      than stand in the blank. */
  words?: number;
  /** A further question once this one is chosen — a noun read with *to
      be* is then asked whether it has a pronoun on the end — and what
      that screen says above it. */
  next?: Reading[];
  nextHint?: string;
}

/** What a field needs in order to have blanks put into it. */
interface BlankWiring {
  /** Every blank this card knows, in the order the card writes them. */
  names: string[];
  /** What the English field's bar offers instead, where that differs: a
      verb blank taking the subjunctive is put into the English as one of
      its three readings, never as itself — see VERB_READINGS. */
  english?: string[];
  /** Opens the sheet, which hands back a name to put where it was asked
      for. Left out where no new blank can be made — a verb's examples,
      which have the one gap. */
  onNew?: (put: (name: string) => void) => void;
}

/*
 * A field, and the blanks under it.
 *
 * Owns the one thing the bar cannot do without and the input will not give
 * up: a handle on the box itself, for reading where the caret is when a
 * chip is tapped. A render prop rather than a wrapper that draws the input,
 * because the three fields a sentence has are three different boxes — one
 * of them in the language's own script with a keypad hanging off it — and
 * a component that drew all three would be a fourth description of them.
 */
function BlankField({ wiring, value, onChange, label, lang, script = false, children }: {
  wiring: BlankWiring;
  value: string;
  onChange: (v: string) => void;
  label: string;
  lang: Lang;
  /**
   * Whether this field is written in the taught script.
   *
   * The rail under it is the field's own words laid out again, so it is
   * laid out the way the field is or it is a picture of a different
   * sentence: the script's face and the script's direction on the field
   * that is in the script, and the page's own on the two beside it that
   * are Latin. It read every field as the script before this, so the
   * English of an Arabic card was dragged through back to front.
   */
  script?: boolean;
  children: (box: React.MutableRefObject<BlankBox | null>) => Node;
}) {
  const box: React.MutableRefObject<BlankBox | null> = useRef(null);
  return (
    <>
      {children(box)}
      <BlankBar
        wiring={wiring}
        value={value}
        onChange={onChange}
        label={label}
        lang={lang}
        script={script}
        box={box}
      />
    </>
  );
}

/* How far a finger may wander before it is a drag rather than a tap. Below
   this a press is a press: a thumb never holds perfectly still, and a chip
   that refused to be tapped because the hand moved two pixels would read
   as a chip that does not work. */
const DRAG_SLOP = 8;

function BlankBar({ wiring, value, onChange, label, lang, script = false, box }: {
  wiring: BlankWiring;
  value: string;
  onChange: (v: string) => void;
  label: string;
  lang: Lang;
  /** Whether the field above is in the taught script — see BlankField. */
  script?: boolean;
  box: React.MutableRefObject<BlankBox | null>;
}) {
  /* Which blank is being dragged, and which gap the finger is over. Null
     for both when nothing is happening, which is nearly always — the rail
     is not drawn until there is something to drop on it. */
  const [dragging, setDragging] = useState<string | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const from = useRef<{ x: number; y: number; moved: boolean } | null>(null);
  /* `{{verb-who}}` in the English is the verb blank read another way, so
     a field holding it holds the blank: no chip offers it again. See
     VERB_READINGS. */
  const written = slotsIn(value);
  const here = written.concat(written.map((n) => (n.match(/^(.+)-(?:who|plain|to)$/) || ["", ""])[1]).filter(Boolean));
  const rail = useMemo(() => dropRail(value), [value]);

  /*
   * Where a tapped blank goes: where the teacher last had the caret.
   *
   * Read off the box at the moment of the tap rather than tracked as it
   * moves, because a box keeps its selection when it loses focus and the
   * tap is what takes the focus away. Where there has never been a caret
   * in it — a field nobody has touched — the end of what is written is the
   * only answer that is not a guess.
   */
  const caret = (): number => {
    const at = box.current;
    return at ? at.caret() : value.length;
  };

  /* One blank put down at one offset: moved where it is already in this
     field, put in where it is not. Both go through the same two functions
     every other writer of a blank goes through. */
  const put = (name: string, at: number) =>
    onChange(here.includes(name) ? movedSlot(value, name, at) : withSlotAt(value, name, at));

  /*
   * Which blanks the bar has a chip for: the ones this field has not got.
   *
   * It used to carry one for every blank the card knows, marked as in or
   * out — which was the right answer while the field itself showed its
   * blanks as braces, and became two pictures of one thing the moment the
   * field started drawing them where they stand. A blank that is in the
   * field is *in the field*: it says its own name, it is dragged by its
   * own pill and taken off by its own cross. What is left here is the
   * half the field cannot say — the blanks the rest of the card leaves
   * and this field does not, each a tap from agreeing.
   */
  const offered = wiring.names.filter((name) => !here.includes(name));

  const tap = (name: string) => put(name, caret());

  /* The gap the finger is over, by asking the page what is under it. The
     targets are real elements laid out by the browser, so this is the same
     answer in a script that runs the other way — see dropRail. */
  const gapAt = (x: number, y: number): number | null => {
    const el = document.elementFromPoint(x, y);
    const target = el && el.closest ? el.closest("[data-blankdrop]") : null;
    if (!target) return null;
    const said = Number(target.getAttribute("data-blankdrop"));
    return Number.isFinite(said) ? said : null;
  };

  /*
   * A press that goes somewhere is a drag; one that goes nowhere is left
   * alone for the click to handle.
   *
   * **The tap is a click and not a pointer-up**, which is the whole reason
   * these are split. A chip is a button, and a button is pressed by a
   * keyboard as well as by a thumb: Enter and the space bar raise a click
   * and no pointer event at all, so a chip that acted on pointer-up would
   * have been a control nobody could reach without a mouse. The drag is
   * the part that genuinely needs the pointer, and it is the only part
   * that reads one.
   *
   * `dropped` is what stops a drag counting twice: a pointer released over
   * the chip it started on raises a click afterwards, which would put the
   * blank back where the caret is having just moved it where it was
   * dropped.
   */
  const dropped = useRef(false);

  const startDrag = (name: string) => (e: React.PointerEvent) => {
    /* The primary button only: a right-click is not a drag, and a
       secondary touch during one is not a second drag. */
    if (e.button !== 0) return;
    from.current = { x: e.clientX, y: e.clientY, moved: false };
    setDragging(name);
    setOver(null);
    /* So the moves keep coming when the finger leaves the chip, which on
       a chip the size of a word is immediately. */
    if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId);
  };

  const moveDrag = (e: React.PointerEvent) => {
    const start = from.current;
    if (!dragging || !start) return;
    if (!start.moved &&
        Math.abs(e.clientX - start.x) < DRAG_SLOP &&
        Math.abs(e.clientY - start.y) < DRAG_SLOP) return;
    start.moved = true;
    setOver(gapAt(e.clientX, e.clientY));
  };

  const endDrag = (name: string) => (e: React.PointerEvent) => {
    const start = from.current;
    from.current = null;
    setDragging(null);
    setOver(null);
    if (!start || !start.moved) return;
    const at = gapAt(e.clientX, e.clientY);
    dropped.current = true;
    if (at !== null) put(name, at);
  };

  const stopDrag = () => {
    from.current = null;
    setDragging(null);
    setOver(null);
  };

  return (
    <div className="at-blankbar">
      {/* The rail, only while something is being dragged. A row of targets
          under a field nobody is dragging onto is a row of buttons that
          do nothing, and this screen has had enough of those. */}
      {dragging && (
        <div
          className="at-blankrail"
          lang={script ? lang.id : undefined}
          /* The same answer the field above reached, from the same
             function, so the words on the rail stand where the words in
             the field stand — and the gap a finger is over is the gap it
             looks like it is over. */
          dir={script ? wordsDir(value, lang.direction) : undefined}
          style={script ? { fontFamily: lang.fontStack, ...scriptVars(lang) } : undefined}
        >
          {rail.points.map((at, i) => (
            <React.Fragment key={at}>
              <span
                className={`at-blankgap${over === at ? " on" : ""}`}
                data-blankdrop={at}
                aria-hidden="true"
              />
              {rail.pieces[i] && (
                <span className={`at-blankword${rail.pieces[i].slot ? " slot" : ""}`}>
                  {rail.pieces[i].slot ? blankLabel(rail.pieces[i].slot) : rail.pieces[i].text}
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      )}

      <div className="at-blankputs">
        {offered.map((name) => (
          <button
            key={name}
            type="button"
            className={`at-blankput${dragging === name ? " lifted" : ""}`}
            /* What the chip is for, said in full: a chip reading only
               "name" says nothing about what tapping it would do, and on
               a bar under a field the field it is under is the point. */
            aria-label={`Put the ${blankLabel(name)} blank into ${label}`}
            onPointerDown={startDrag(name)}
            onPointerMove={moveDrag}
            onPointerUp={endDrag(name)}
            onPointerCancel={stopDrag}
            onClick={() => {
              if (dropped.current) {
                dropped.current = false;
                return;
              }
              tap(name);
            }}
          >
            {blankLabel(name)}
          </button>
        ))}
        {wiring.onNew && (
          <button
            type="button"
            className="at-blankadd"
            aria-label={`Put a blank into ${label}`}
            onClick={() => wiring.onNew && wiring.onNew((name) => put(name, caret()))}
          >
            <Icon name="add" size={16} />
            Blank
          </button>
        )}
      </div>
    </div>
  );
}

/*
 * The three ways a pronoun blank reads, in the order they are offered.
 *
 * The same pronoun cards fill all three and the script is the same word in
 * each: what differs is the English, because Arabic says "I am tired" with
 * no word for "am" and asks a question without moving anything. See
 * READING_SLOTS in variables.ts. Offered the same under a group tag or a
 * card's ID with pronouns behind it, as readings of that name — see
 * readingNames.
 */
const pronounReadings = (name: string, pronouns?: number): Reading[] => {
  const [is, ask] = readingNames(PRONOUN_SLOT, name);
  const words = pronouns === undefined ? null : { words: pronouns };
  return [
    { name, label: "Pronoun", note: "I, he, they \u2014 I like coffee" },
    {
      name: is,
      label: "Pronoun with \u201cto be\u201d",
      note: "I am, he is, they are \u2014 I am tired",
      ...words,
    },
    {
      name: ask,
      label: "Pronoun with \u201cto be\u201d, as a question",
      note: "am I, is he, are they \u2014 am I tired?",
      ...words,
    },
  ];
};

/*
 * And a demonstrative's three, which are the pronoun's over *this* and
 * *these*: شو هاد؟ is *what is this?* — see DEMONSTRATIVE_SLOT.
 */
const demonstrativeReadings = (name: string, words?: number): Reading[] => {
  const [is, ask] = readingNames(DEMONSTRATIVE_SLOT, name);
  const counted = words === undefined ? null : { words };
  return [
    { name, label: "This", note: "this, these \u2014 I want this" },
    {
      name: is,
      label: "This with \u201cto be\u201d",
      note: "this is, these are \u2014 this is my house",
      ...counted,
    },
    {
      name: ask,
      label: "This with \u201cto be\u201d, as a question",
      note: "is this, are these \u2014 what is this?",
      ...counted,
    },
  ];
};

/*
 * And a noun's three, offered where a plural is behind the blank: the
 * *is* or *are* follows the form — see NOUN_SLOT. Whether it has a pronoun
 * on the end is asked after, not instead.
 */
const nounWithBe = (name: string, words?: number): Reading[] => {
  const [is, ask] = readingNames(NOUN_SLOT, name);
  const counted = words === undefined ? null : { words };
  return [
    { name, label: "Noun", note: "house, houses \u2014 I want my house" },
    {
      name: is,
      label: "Noun with \u201cto be\u201d",
      note: "house is, houses are \u2014 my house is big",
      ...counted,
    },
    {
      name: ask,
      label: "Noun with \u201cto be\u201d, as a question",
      note: "is house, are houses \u2014 is my house big?",
      ...counted,
    },
  ];
};

/* Naming the card's language, which is the one this was written beside. */
const nounHint = (lang: Lang): string =>
  `Choose what it reads as in English. With \u201cto be\u201d, the app writes \u201cis\u201d after one and \u201care\u201d after more than one \u2014 my house is, my houses are. The ${lang.scriptLabel} is the same in all three.`;

/*
 * The two ways an adjective blank reads: the word as it is — *a tired
 * man*, *the house is big* — and the word said about a person with no
 * pronoun, which goes through every person and puts in the form each one
 * calls for. See ADJECTIVE_IS_SLOT in variables.ts. Offered under a group
 * tag or a card's ID too, wherever an adjective is behind it; the reading
 * then holds the adjectives alone.
 */
const adjectiveReadings = (name: string, about: number): Reading[] => [
  { name, label: "Tired", note: "The adjective itself \u2014 a tired man, the house is big" },
  {
    name: readingNames(ADJECTIVE_SLOT, name)[0],
    label: "I am tired",
    note: "I am tired, you are tired, she is tired \u2026 \u2014 with no pronoun in the sentence",
    words: about,
  },
];

const ABOUT_HINT =
  "Choose what it reads as. \u201cI am tired\u201d goes through every person \u2014 I, you, she, we and the rest \u2014 with the adjective in the form each one calls for and no pronoun said. Turning it into English, any person that fits is right.";

/*
 * The screen a blank is chosen in.
 *
 * Every name that means something in this language, each saying what would
 * stand in the hole and how many words are behind it — because the one
 * thing a teacher cannot see from the name is whether the blank they are
 * about to write has anything to fill it, and a blank with nothing behind
 * it is a card that is never asked.
 *
 * The box at the top is a filter and a name at once, which is the same
 * gesture either way: you type what you are after, and either it is in the
 * list or it is not and typing it is how it comes to exist. A name nobody
 * has written is offered as what it would be — a group tag, waiting for
 * the cards that say they are in it.
 *
 * **A screen, not a sheet**, since 0.251. It was a sheet from the foot of
 * the window, which suited one short list. The list grew to a row for every
 * kind of word, and choosing a pronoun now asks a second question — how it
 * reads in English — which a sheet would have had to answer with a back
 * button of its own. A screen has one already, and Escape, and the whole
 * height of a phone for the list. It rises rather than arriving, as the
 * recordings do, because it is a step to the side of the card.
 *
 * **One pronoun, then how it reads.** A blank with `readings` — the pronoun
 * — is not put in when it is chosen: the screen turns to the ways it can
 * be read and puts in the one picked. Typing one of those names in the box
 * puts it straight in, since the teacher has already said which.
 */
function BlankScreen({ lang, offers, onPick, onClose, behindOf, start = null, taken = [] }: {
  lang: Lang;
  offers: BlankOffer[];
  /** The blank to put in, and what to narrow it to where the way it is
      read says — see Reading. */
  onPick: (name: string, rows?: string[]) => void;
  onClose: () => void;
  /** How many words are behind a blank of any name — for the number
      ranges, whose blanks are not rows of their own. */
  behindOf: (name: string) => number;
  /** A number blank already in the sentence, being changed: the screen
      opens on its ranges, ticked, rather than on the list. */
  start?: Span | null;
  /** The blanks the sentence already has, which a changed number blank
      may not turn into — that would make two blanks one. */
  taken?: string[];
}) {
  const [typed, setTyped] = useState("");
  /* The blank whose readings are being asked, once one with any is chosen. */
  const [asking, setAsking] = useState<BlankOffer | null>(null);
  /* Numbers or counting things, once one is chosen: which ranges. */
  const [ranging, setRanging] = useState<{ counted: boolean; picked: Span | null } | null>(
    start ? { counted: start.counted, picked: start } : null,
  );
  const name = slotName(typed);
  const readingsOf = (o: BlankOffer) => o.readings || [];
  /* A number row answers to any number blank typed, and to its own label. */
  const matches = (o: BlankOffer) =>
    o.name.includes(name) || readingsOf(o).some((r) => r.name.includes(name)) ||
    (o.kind === "numbers" && (String(o.label || "").toLowerCase().includes(name) ||
      (!!readSpan(name) && readSpan(name)!.counted === !!o.counted)));
  const shown = name ? offers.filter(matches) : offers;
  /* A name the list already answers to — its own, or one of the ways a
     row can be read — is not offered again as a new tag. */
  const exact = !!readSpan(name) || offers.some((o) => o.name === name || readingsOf(o).some((r) => r.name === name));
  const put = (chosen: string, rows?: string[]) => {
    onPick(chosen, rows);
    onClose();
  };
  const choose = (offer: BlankOffer) =>
    offer.kind === "numbers"
      ? setRanging({ counted: !!offer.counted, picked: null })
      : readingsOf(offer).length
        ? setAsking(offer)
        : put(offer.name);
  const KINDS: Record<BlankOffer["kind"], string> = {
    any: "Any word",
    category: "Kind of word",
    group: "Group",
    card: "One card",
    numbers: "Number ranges",
  };
  const behind = (words: number) => (
    <em className={words ? "" : "unmet"}>
      {words ? `${plural(words, "word")} behind it` : "nothing fills it yet"}
    </em>
  );

  if (ranging) {
    return (
      <RangeTicks
        counted={ranging.counted}
        picked={ranging.picked}
        onChange={(picked) => setRanging({ ...ranging, picked })}
        behindOf={behindOf}
        taken={taken}
        changing={!!start}
        onBack={start ? onClose : () => setRanging(null)}
        onDone={(name) => put(name)}
      />
    );
  }

  if (asking) {
    return (
      <Screen
        title={`How the ${asking.name} reads`}
        onBack={() => setAsking(null)}
        backLabel="Back to the blanks"
        rise
        className="blanks"
      >
        <p className="at-hint">
          {asking.readingsHint || (
            <>
              Choose what it reads as in English. The {lang.scriptLabel} is the same {asking.name} in
              all three, since &ldquo;am&rdquo; and &ldquo;is&rdquo; are often left unsaid and a
              question keeps the same word order.
            </>
          )}
        </p>
        <ul className="at-blanklist">
          {readingsOf(asking).map((r) => (
            <li key={`${r.name}:${(r.rows || []).join(",")}`}>
              <button
                onClick={() =>
                  r.next && r.next.length
                    ? setAsking({ ...asking, name: r.name, readings: r.next, readingsHint: r.nextHint })
                    : put(r.name, r.rows)}
                data-blank={r.name}
                data-rows={(r.rows || []).join(",")}
              >
                <b>{r.label}</b>
                <span className="at-sheetnote">{r.name}</span>
                <span>{r.note}</span>
                {behind(r.words ?? asking.words)}
              </button>
            </li>
          ))}
        </ul>
      </Screen>
    );
  }

  return (
    <Screen title="Put in a blank" onBack={onClose} backLabel="Back to the card" rise className="blanks">
      <p className="at-hint">
        A hole this sentence leaves, and the words that will stand in it.
      </p>

      <SearchBox
        value={typed}
        autoFocus
        placeholder="Find a blank, or name a new one"
        aria-label="Find a blank, or name a new one"
        onChange={setTyped}
        onKeyDown={(e) => {
          if (e.key !== "Enter") return;
          e.preventDefault();
          if (!name) return;
          /* The row's own name asks how it reads, as tapping it does. */
          const row = offers.find((o) => o.name === name);
          /* A number blank typed out in full — `0-99` — is the teacher
             having said which ranges already. */
          if (row && !(row.kind === "numbers" && readSpan(name))) choose(row);
          else put(name);
        }}
      />

      {/* A name nobody has written yet, offered as the thing it would
          be. Not where the list already has it: choosing it from the
          list and typing it out are the same answer, and two ways to
          give it on one screen is one too many. */}
      {name && !exact && (
        <button className="at-blankmake" onClick={() => put(name)}>
          <b>{name}</b>
          <span>
            A new group. Nothing fills it until a card is put in this group,
            which is a tick on that card.
          </span>
        </button>
      )}

      <ul className="at-blanklist">
        {shown.map((offer) => (
          <li key={offer.name}>
            <button onClick={() => choose(offer)} data-blank={offer.name}>
              <b
                lang={offer.kind === "card" ? lang.id : undefined}
                dir={offer.kind === "card" ? lang.direction : undefined}
              >
                {offer.label || offer.name}
              </b>
              <span className="at-sheetnote">{KINDS[offer.kind]}</span>
              <span>{offer.note}</span>
              {behind(offer.words)}
            </button>
          </li>
        ))}
      </ul>

      {!shown.length && !name && (
        <Help>
          No blank exists yet in {lang.name}. Type a name above and it
          becomes a group, which cards can then be put in.
        </Help>
      )}
    </Screen>
  );
}

/*
 * Which ranges a number blank covers, as ticks.
 *
 * One blank, however many are ticked: 0 to 9, 10 to 19 and 20 to 99 is
 * `{{0-99}}`, and each of the three comes up as often as the others — see
 * spans.ts. The ticks are kept together, because a blank is one unbroken
 * stretch of numbers and its name has to read as one: ticking a range past
 * a gap ticks the ones in between, and only an end can be taken off.
 */
function RangeTicks({ counted, picked, onChange, behindOf, taken, changing, onBack, onDone }: {
  counted: boolean;
  picked: Span | null;
  onChange: (picked: Span | null) => void;
  behindOf: (name: string) => number;
  taken: string[];
  /** Whether this is a blank already in the sentence being changed. */
  changing: boolean;
  onBack: () => void;
  onDone: (name: string) => void;
}) {
  const toggle = (at: number) => {
    if (!picked) return onChange({ counted, from: at, to: at });
    const { from, to } = picked;
    if (at < from || at > to) return onChange({ counted, from: Math.min(from, at), to: Math.max(to, at) });
    if (from === to) return onChange(null);
    if (at === from) return onChange({ counted, from: from + 1, to });
    if (at === to) return onChange({ counted, from, to: to - 1 });
  };
  const options = NUMBER_RANGES.map((r, at) => {
    const inner = !!picked && at > picked.from && at < picked.to;
    const words = behindOf(spanTag({ counted, from: at, to: at }));
    /* Nobody counts nought books, so counting starts at one. */
    const low = counted ? Math.max(1, r.from) : r.from;
    return {
      id: String(at),
      title: r.to >= NUMBER_RANGES[NUMBER_RANGES.length - 1].to
        ? `${low.toLocaleString("en")} and over`
        : `${low.toLocaleString("en")} to ${r.to.toLocaleString("en")}`,
      note: inner
        ? "Between two ranges you ticked, so it stays in"
        : words ? `${plural(words, counted ? "phrase" : "number")} ready` : "nothing ready yet",
      disabled: inner,
    };
  });
  const name = picked ? spanTag(picked) : "";
  const clash = !!name && taken.includes(name);
  const words = name ? behindOf(name) : 0;
  return (
    <Screen
      title={counted ? "Counting things" : "Numbers"}
      onBack={onBack}
      backLabel={changing ? "Back to the card" : "Back to the blanks"}
      rise
      className="blanks"
    >
      <p className="at-hint">
        {counted
          ? "Tick the ranges the number can come from. The blank is filled with a number and a thing counted, such as 3 books, in the right form."
          : "Tick the ranges the number can come from. Each range comes up about as often as the others."}{" "}
        Ranges next to each other only, so the blank covers one unbroken stretch.
      </p>
      <CheckList
        options={options}
        chosen={picked ? options.filter((_, at) => at >= picked.from && at <= picked.to).map((o) => o.id) : []}
        onToggle={(id) => toggle(Number(id))}
      />
      {name && (
        <p className={`at-formneed at-mt3${clash || !words ? " unmet" : ""}`}>
          {clash
            ? <>This sentence already has a <BlankNames names={[name]} /> blank. Choose other ranges, or take that one out first.</>
            : <>The blank will be <BlankNames names={[name]} />, with {words ? plural(words, counted ? "phrase" : "number") : "nothing"} behind it.</>}
        </p>
      )}
      <div className="at-row">
        <Button variant="primary" disabled={!name || clash} onClick={() => onDone(name)}>
          {changing ? "Change the blank" : "Put in the blank"}
        </Button>
      </div>
    </Screen>
  );
}

/*
 * What a card is, in two questions.
 *
 * The kind — a word or phrase, or a conversation — and then, for a word,
 * whether the language lays some set of its forms out in a table. Those are
 * two questions and not one, which is what 0.120 got wrong by making Verb a
 * third answer to the first: as soon as there was a second table to offer
 * there were four answers, on a track that already ran off a phone at
 * three, and "verb" and "conversation" were never alternatives in the same
 * sense anyway. A conversation is a different shape of card; a verb is a
 * word with more said about it.
 *
 * Underneath there are still no such things. A verb card is a word card
 * whose forms carry cells in the verb's rows, and a word with attached
 * pronouns is one whose forms carry cells in that table's row — which is
 * all hasCells has ever read. Both are derived here rather than stored, so
 * nothing saved knows either word.
 */
export type CardShape = "word" | "sentence" | "scene";

/**
 * Which table a word's forms are laid out in, where any are — by the name
 * the language declares it under, or "" for none.
 *
 * Not a thing a teacher chooses: it follows from what they say the word is
 * — see tableFor. A card still carries no such label; the table is read
 * off the rows its cells sit in, as it always was. A name rather than one
 * of two words, because the two words were the whole reason a third table
 * meant a third branch in fourteen places.
 */
export type CardForms = string;

/**
 * Which of the three a card is.
 *
 * A conversation by its turns, as everything else reads one. A **sentence**
 * by the teacher's own answer, kept on the card — see `isSentence`, which
 * carries the rule and the reading of a card written before there was
 * anything to keep. Anything else is a word.
 *
 * It was read off the braces until 0.176, and that is the thing this no
 * longer does. The editor asked which kind of card this was, offered three
 * answers and stored none of them, so the answer was worked out again from
 * the words every time the card was opened: a sentence typed out before
 * its first blank came back as a word, and a blank typed into a word with
 * a table under it came back as a sentence, hid the table and offered to
 * drop it. Reading a card is not the same as being told, and the kind of
 * card is something a teacher is entitled to say.
 *
 * Asked of a card that exists. A card being made has been answered before
 * this screen opened — see NewCardKind — and the answer is handed in.
 */
export const shapeOf = (card: Card | null | undefined): CardShape =>
  isDialog(card as any) ? "scene" : isSentence(card) ? "sentence" : "word";

/*
 * What a word can be, as the radio asks it.
 *
 * Straight from the language pack — see WORD_CATEGORIES in languages.ts —
 * because parts of speech are a language's answer. A pack that declares
 * none is asked nothing, and its cards go on saying what they are by what
 * they hold.
 *
 * This replaced a question about machinery. The radio used to ask which
 * *table* a word laid its forms out in — "Just this word", "A verb",
 * "Attached pronouns" — which is the app's vocabulary rather than a
 * teacher's, and left what a card *is* to be guessed from what happened to
 * be filled in. That guess is what let a saved pronoun card open as a verb
 * and lose its pronouns on the next save. A teacher says what the word is;
 * the table follows.
 */
export const categoryChoices = (
  lang: Lang | null | undefined,
): { value: string; label: string; note: string }[] =>
  categoriesOf(lang)
    /* A kind that is no longer asked about is still read — a card saved
       while it was offered goes on saying what it is — but it is not one
       of the answers. See WordCategory.retired. */
    .filter((c) => !c.retired)
    .map((c) => ({ value: c.id, label: c.label, note: c.note }));

/**
 * And which of them the radio actually offers.
 *
 * Everything the language declares, on a card whose table is still empty.
 * On a card that already has one, the kinds that lay out **that same
 * table**: the table is the content, so offering a kind that lays out
 * another is offering to throw it away — which is 0.120's rule and does
 * not move. But a noun and a preposition take the same pronouns, so
 * choosing between those two loses nothing, and it was the one answer a
 * teacher could not correct.
 *
 * That mattered because the kind of an older card is guessed rather than
 * stored (see initialCategory), and the guess is the first kind declaring
 * the table — so every preposition written before the question existed
 * opened as a noun, was saved as one, and from 0.139 began filling
 * `{{noun}}`. This is where it can be said otherwise.
 *
 * One answer is not a question: where a table has only one kind that lays
 * it out, nothing is offered and the line underneath says what the card is
 * instead.
 */
export function categoryOffers(
  lang: Lang | null | undefined,
  { worded, storedForms }: { worded: boolean; storedForms: CardForms },
): { value: string; label: string; note: string }[] {
  if (!worded) return [];
  const all = categoryChoices(lang);
  if (!storedForms) return all;
  const same = all.filter((c) => tableFor(lang, c.value) === storedForms);
  return same.length > 1 ? same : [];
}

/**
 * And which table that answer lays out, where the pack has one.
 *
 * A noun and a preposition take the pronouns on their end; a verb has its
 * persons and tenses. Everything else is the word and whatever forms the
 * teacher writes — and so is a noun in a language that attaches nothing,
 * which is what a category naming a table its pack has not got means.
 */
export const tableFor = (
  lang: Lang | null | undefined,
  category: string | null | undefined,
): CardForms => {
  const table = (categoryOf(lang, category) || { table: "" }).table || "";
  return specOf(lang, table) ? table : "";
};


/*
 * The three kinds of card, and what each of them is.
 *
 * **What kind of card this is, is settled once and never again.** Since
 * 0.187 it is settled before the editor opens at all: New card asks which
 * of the three, and what comes up is a screen for making that one — see
 * NewCardKind. From the first save it is a fact about the card, shown and
 * not offered, and it never was offered afterwards.
 *
 * A conversation was already like this — a scene with four turns on it
 * would have nowhere to put them — and a word with a table was half like
 * it, because the table is content and offering to call the card a
 * sentence was offering to throw it away. What stayed open was the pair
 * that looked harmless: a word with no table could be called a sentence
 * and back again. It is not harmless. A card is what a student's whole
 * record is attached to and what every other card's blanks are written
 * against, and the three kinds are asked, dealt and filled in three
 * different ways — so a card changing kind under them is a card whose
 * past means something it no longer is.
 *
 * Whoever wanted the other one wants a new card, which costs them the
 * typing and costs nobody a schedule.
 */
export const shapeChoices = (): { value: CardShape; label: string; note: string; icon: string }[] =>
  [
    { value: "word", label: "Word or phrase", note: shapeHelp("word"), icon: "cards" },
    { value: "sentence", label: "Sentence", note: shapeHelp("sentence"), icon: "menu" },
    { value: "scene", label: "Scene", note: shapeHelp("scene"), icon: "group" },
  ];

/** What one of them is called, for the screen that is making one. */
export const shapeLabel = (shape: CardShape): string =>
  (shapeChoices().find((c) => c.value === shape) || { label: "card" }).label;

/* What each of the three is, in one sentence — said to somebody choosing
   between them and to somebody reading what their card already is, which
   is the same sentence and so is written once. One line each since 0.740
   (the owner's wording), with an example a teacher recognises. */
export const shapeHelp = (shape: CardShape): string =>
  shape === "scene"
    ? "Several lines in order: a conversation between people, or a short text to read."
    : shape === "sentence"
      ? "A full sentence with a gap, like “I am from ___”. Your other cards take turns filling it."
      : "One thing to learn, like “house” or “good morning”.";

/* ------------------------------------------------------------------
   What a card is, before anything is drawn

   The rules the editor stands on, as plain functions of a card or a draft:
   which forms it opens with, which table it lays out, what a save carries
   and whether there is anything to save. Kept out of the component so a
   test can ask them without a screen, and so the editors below read one
   answer rather than each working it out.
   ------------------------------------------------------------------ */

/* A form that is kept and lent but never asked on its own. Written out
   rather than left to the fallback, because with `ask` off an absent
   `lend` reads as "not lent" — see setPartFlags, which is the same rule
   said once. */
export const keptNotAsked = (f: Record<string, any>): Record<string, any> =>
  setPartFlags(f, false, partLends(f));

/* And the way back, for the one case that goes back — see `guess`. */
export const askedAgain = (f: Record<string, any>): Record<string, any> =>
  setPartFlags(f, true, partLends(f));

/*
 * A card stored as a value rather than as a question, opened as one.
 *
 * `drill: false` on the card is the card-wide way of saying "this is
 * Raphael, and *what does Raphael mean* is not a question". It used to be
 * a tick of its own in the Blanks block — one answer for the whole card,
 * in a different place from the per-form ticks and asking a question that
 * read like theirs. Since 0.179 there is one question, asked of each part
 * where that part is edited, so what the card carries is read back into
 * those ticks on the way in: nothing asked on its own, everything still
 * lent. Saving writes the card's flag back out the same way — see
 * writtenCard.
 */
const asValue = (
  card: Card | null,
  list: Record<string, any>[],
): Record<string, any>[] =>
  card && card.drill === false ? list.map(keptNotAsked) : list;

/*
 * The forms a card opens with: its own word first, then every sub-form
 * that is not a cell of a table.
 *
 * A card started from a suggestion arrives with its first line already
 * written — the word the phrases keep using — and everything else blank,
 * which is the shape of the job left to do.
 *
 * The cells of a verb's table are sub-forms too, and are edited in the
 * table rather than as blocks — so they are held apart while the editor is
 * open and put back on save. A form written before forms had names is
 * given one on the way in, so that a table can be hung off it here and
 * now. Naming it changes nothing the student has done: a renamed form is
 * matched back to its schedule by where it sits — see foldForms in
 * shared.tsx.
 */
export function initialForms(
  card: Card | null,
  draft: Record<string, any> | null,
): Record<string, any>[] {
  if (!card) {
    /* `uses` seeds the card's links, not its first form (0.813). */
    const { uses: _links, ...first } = draft || {};
    return [{ ...blankForm(), ...first }];
  }
  /*
   * Through leadOf, which is how every reader asks for the card's own word.
   *
   * This read it off the top of the card — `card.ar`, its recordings, its
   * grammar — which is where the word lived until 0.138 moved it into the
   * first of one list of forms. Nothing has written there since, so a card
   * saved by this build opened with an empty first block and a Save that
   * stayed grey; a card written before it and re-saved since opened with
   * the word it had *before* that save, and saving again wrote the stale
   * copy back over the real one, recordings and all. A card still stored
   * the old way reads the same either way: leadOf hands back the card
   * itself.
   */
  const word = leadOf(card) as Record<string, any>;
  const out: Record<string, any>[] = [
    {
      /* Its name only where that says whose progress it carries. */
      ...(progressName(word.id, true) ? { id: String(word.id) } : null),
      ar: word.ar || "",
      en: word.en || "",
      lat: word.lat || "",
      ...dimValues(word),
      /* What each accepted answer is, grammatically — kept rather than
         left to be rebuilt from the delimited strings, which carry the
         words and not the grammar. Without it the feminine of a card
         accepting two spellings came back as whatever the form's own
         values were, every time the card was opened. It is what a
         sub-form has always carried through the spread below; the strings
         still win where the two disagree, as answersOf insists. */
      ...(Array.isArray(word.answers) ? { answers: word.answers } : null),
      clips: word.clips || [],
      slowClips: word.slowClips || [],
      /* And who is speaking on each. Missing from this copy until 0.887,
         so a card opened and saved again lost every name on its word. */
      ...(word.voices ? { voices: word.voices } : null),
      /* Its pictures — see ImageScreen. Only where it has some. */
      ...(Array.isArray(word.images) && word.images.length ? { images: word.images } : null),
      /* And its description and that description's English, where it has
         one (0.697) — read back, or the next save would drop them. */
      ...storedDescription(word),
      /* Whether the card's own word is asked about. Carried only where it
         is off, which is what the field means everywhere else too. */
      ...(word.ask === false ? { ask: false } : null),
      /*
       * And whether it is lent to sentences, which is the other half of
       * the same answer and was not carried here at all.
       *
       * A sub-form is spread whole below and so has always kept it; the
       * card's own word is copied field by field, and the field was
       * missing from the copy. What that cost is the card the split was
       * made for: a name is stored `ask: false, lend: true`, opened with
       * an absent `lend` — which beside `ask: false` reads as *not lent*
       * — and saved back unlent, so every sentence asking for {{name}}
       * quietly lost it. The reverse went the same way: a word kept out
       * of sentences on purpose was lent again by being opened. Carried
       * only where it was said, because absent is a reading and not a
       * gap — see isLent.
       */
      ...(typeof word.lend === "boolean" ? { lend: word.lend } : null),
    },
  ];
  /*
   * And the forms under it — but not a cell of a table, which is edited as
   * a table, and not the verb's own sentence, which is neither.
   *
   * A frame carries a row and no column (see isFrame): it is the sentence
   * a verb stands in its own place in, `{{name}} {{verb}} {{object}}`. It
   * is not a cell, so it used to land here among the ordinary forms — and
   * a card that is not a sentence with braces in one of its forms is
   * exactly what `strayHoles` refuses to save. So a verb card carrying one
   * could not be saved at all, whatever the teacher had come to change,
   * and the only way out the screen offered was to delete the braces,
   * which is to delete the sentence. Kept aside and put back untouched at
   * save — see `keptFrames`.
   */
  for (const s of subFormsOf(card).filter((f) => !isCell(f) && !isFrame(f))) {
    out.push({ ...blankForm(), ...s, id: String(s.id || "") || formName(out) });
  }
  return asValue(card, out);
}

/*
 * A verb's own sentences, kept exactly as they were stored.
 *
 * Nothing on this screen writes one and nothing on it edits one, so the
 * whole of what the editor owes them is not to lose them: they are lifted
 * out before the forms are drawn and put back when the card is saved.
 */
export function initialFrames(card: Card | null): Record<string, any>[] {
  return card ? framesOf(card).map((f) => ({ ...f })) : [];
}

/*
 * Which tenses each of a sentence's blanks already asks its verbs for.
 *
 * Read off the card's own word, which is where the save writes it, and
 * through the same answer the question itself reads it through — see
 * slotRows, which narrows each row to a name and reads an absent answer as
 * every tense. A card that has narrowed nothing opens with nothing, which
 * is every card written before the teacher was asked.
 */
export function initialRows(card: Card | null): Record<string, string[]> {
  const lead = card ? leadOf(card) : null;
  const out: Record<string, string[]> = {};
  for (const slot of slotsOf(lead)) {
    const rows = slotRows(lead, slot);
    if (rows.length) out[slot] = rows;
  }
  return out;
}

/*
 * The same forms, each saying what its blanks ask their verbs for.
 *
 * One answer for the card written onto every form of it, because the
 * blanks are the card's and every field that has words in it leaves the
 * same ones. Stored only where something is actually narrowed: a blank
 * admitting every tense says nothing, which is what an absent answer has
 * always meant and what keeps a card the teacher has not touched byte for
 * byte what it was.
 *
 * And only for the blanks the card still leaves, so a tense picked for a
 * blank that has since been taken out of the words goes with it rather
 * than sitting on the card answering for a hole nobody can see.
 */
export function withRows(
  forms: Record<string, any>[],
  rows: Record<string, string[]>,
  holes: string[],
): Record<string, any>[] {
  const said: Record<string, string[]> = {};
  for (const slot of holes) {
    const picked = (rows || {})[slot] || [];
    if (picked.length) said[slot] = picked;
  }
  const any = Object.keys(said).length > 0;
  return forms.map((form) => {
    const next = { ...form };
    if (any) next.tenses = said;
    else delete next.tenses;
    return next;
  });
}

/*
 * Which blank each of a sentence's blanks has been linked to follow, read
 * off the card's own word as the tenses are — see slotLinks. Nothing
 * linked is the first-other-blank rule, and every card before this.
 */
export function initialLinks(card: Card | null): Record<string, string> {
  return card ? slotLinks(leadOf(card)) : {};
}

/*
 * The same forms, each saying which blank its blanks follow: one answer
 * for the card, as withRows writes the tenses. Only for blanks the card
 * still leaves, linked to a blank it still leaves or to nothing, so a
 * link outlives neither end of it.
 */
export function withLinks(
  forms: Record<string, any>[],
  links: Record<string, string>,
  holes: string[],
): Record<string, any>[] {
  const said: Record<string, string> = {};
  for (const slot of holes) {
    const to = (links || {})[slot];
    if (to && to !== slot && (to === NO_PARTNER || holes.includes(to))) said[slot] = to;
  }
  const any = Object.keys(said).length > 0;
  return forms.map((form) => {
    const next = { ...form };
    if (any) next.agrees = said;
    else delete next.agrees;
    return next;
  });
}

/*
 * Whose wish each of a sentence's verb blanks reads `{{verb-to}}` against,
 * read off the card's own word as the links are — see CardForm.wish.
 */
export function initialWish(card: Card | null): Record<string, string> {
  const said = card ? (leadOf(card) as Record<string, any>).wish : null;
  const out: Record<string, string> = {};
  if (!said || typeof said !== "object") return out;
  for (const [k, v] of Object.entries(said)) if (typeof v === "string" && v) out[k] = v;
  return out;
}

/*
 * The same forms, each saying whose wish its verb blanks read against:
 * one answer for the card, as withLinks writes the links. Only for a blank
 * the card still leaves, whose English still asks — `{{blank-to}}` — and
 * which follows no other blank: one that agrees with a subject is in that
 * subject's person, so whoever wants is whoever does, and a choice left
 * over from before the subject was added would say otherwise.
 */
export function withWish(
  forms: Record<string, any>[],
  wish: Record<string, string>,
  holes: string[],
  /* Whose wish it is where the teacher has not chosen — the first person
     the verb table lists, which is what the picker shows. */
  fallback = "",
): Record<string, any>[] {
  const lead = forms[0] || {};
  const said: Record<string, string> = {};
  for (const slot of holes) {
    const who = (wish || {})[slot] || fallback;
    if (!who || !slotsIn(String(lead.en || "")).includes(`${slot}-to`)) continue;
    if (partnerOf(lead, holes, slot)) continue;
    said[slot] = who;
  }
  const any = Object.keys(said).length > 0;
  return forms.map((form) => {
    const next = { ...form };
    if (any) next.wish = said;
    else delete next.wish;
    return next;
  });
}

/*
 * One value per card for the axes that are about the card.
 *
 * Whether a noun is a person or a thing is as true of its plural as of its
 * singular — see perCard — so the draft settles it on the way in rather
 * than leaving one answer on each form to disagree with the next. What a
 * card already says is what it settles on: the first answer that names the
 * axis, because the picker this replaces wrote onto answers, and the lead
 * form's own value otherwise, which is what an import, the server and
 * every card written before that picker existed set.
 *
 * It goes onto every form, where `valueOf` reads a word's grammar and
 * where the agreement rules therefore find it, and comes off the answers,
 * which have no business holding a fact about the whole card.
 */
export function oneValuePerCard(
  lang: Lang | null | undefined,
  forms: Record<string, any>[],
): Record<string, any>[] {
  const dims = cardDims(lang, null);
  if (!dims.length) return forms;
  const fields = answerFields();
  const lead = forms[0] || {};
  const settled: Record<string, string> = {};
  for (const dim of dims) {
    const said = answersOf(lead, fields)
      .map((a) => String(a[dim.field] || "").trim())
      .find(Boolean);
    settled[dim.field] = said || String(lead[dim.field] || "").trim();
  }
  return forms.map((form) => ({
    ...form,
    ...settled,
    ...(Array.isArray(form.answers) ? { answers: form.answers.map(withoutCardDims(dims)) } : null),
  }));
}

/** An accepted answer with the card's own axes taken off it. */
const withoutCardDims = (dims: GrammarDim[]) => (answer: Record<string, any>) => {
  const out = { ...answer };
  for (const dim of dims) delete out[dim.field];
  return out;
};

/* ---- a noun's boxes ----

   A noun is a word and a few shapes of it, and which shapes is the
   language's to say rather than the teacher's to remember: the singular,
   the plural and the pair, where the language counts in pairs. So a noun's
   card is laid out as one box per shape, already marked, rather than as a
   word and an "Add a form" button whose forms each had to be marked by hand
   — and a plural nobody marked was a plural no counting question could
   find.

   Gender is the other axis, and it is two different things depending on
   the word. A thing has one gender — كتاب is masculine and ساعة feminine,
   and there is no feminine *book* — so it is asked once, for the whole
   card. A person or an animal comes in both — معلم and معلمة, قط and قطة —
   so the card has a side for each, every box of it again.

   Nothing new is stored. A box is read off the number and gender a form
   already carries, so a card written before the boxes opens with its
   marked forms in them, and a form that matches no free box is shown under
   them as it was. What a box adds is written onto the form when the card
   is saved — see stampNounForms. */

/** How a noun card's forms are laid out: one gender, two sides, or the
    word for the kind beside the word for one. */
export type NounLayout = "single" | "paired" | "collective" | "";

/** What a noun works like, as its card asks: a book, grapes or water. */
export type NounKind = "countable" | "collective" | "uncountable";

/** One box: the shape of the word it holds, and what it is called. */
export interface NounBox {
  key: string;
  number: string;
  /** The side it is on, where the word has two. Empty where gender is
      the card's. */
  gender: string;
  title: string;
  /** Said under the box, where its number has something to say. */
  help?: string;
  /** Whether a form written into it starts out of practice. */
  unasked?: boolean;
}

/**
 * Whether a card is laid out in boxes, and which way.
 *
 * Only a noun, and only in a language whose nouns are asked their number:
 * Vietnamese marks none, and its nouns stay the word and whatever forms a teacher
 * writes. A person or an animal has two sides; anything else, one. A noun
 * that works like grapes has the one set of boxes whatever it is: عنب and
 * عنبة differ in gender, but they are not a male and a female.
 */
export function nounLayoutOf(
  lang: Lang | null | undefined,
  category: string | null | undefined,
  human: string | null | undefined,
  kind: NounKind = "countable",
): NounLayout {
  if (category !== "noun") return "";
  const dims = answerDims(lang, category);
  if (!dims.some((d) => d.field === "number")) return "";
  if (kind === "collective") return "collective";
  const paired = (human === "person" || human === "animal") && sidesOf(dims).length > 1;
  return paired ? "paired" : "single";
}

/**
 * What a noun may work like, in this language: grapes only where the pack
 * makes one word from the other (`collective`), and never a person.
 */
export function nounKindsOf(lang: Lang | null | undefined, human: string | null | undefined): NounKind[] {
  const offered = (v: string) => answerDims(lang, "noun").some((d) => d.field === "number" && d.options.some(([o]) => o === v));
  return [
    "countable",
    ...(lang && lang.collective && offered(GENERAL) && human !== "person" ? ["collective" as const] : []),
    ...(offered(UNCOUNTABLE) ? ["uncountable" as const] : []),
  ];
}

/** What a noun's card says it works like, read off its forms: water where
    its own word is uncountable, grapes where it has a word for the kind —
    written yet or not — and a book otherwise. */
export function nounKindOf(lang: Lang | null | undefined, forms: Record<string, any>[]): NounKind {
  if (nounUncountable(forms)) return "uncountable";
  const human = String((forms[0] || {}).human || "");
  return forms.some(isGeneral) && nounKindsOf(lang, human).includes("collective") ? "collective" : "countable";
}

/* The boxes of a noun that works like grapes, each with what it is for.
   Named as the questions name them, but for One, which a question calls
   "just one" (0.891): over a box there is nothing to mistake it for. */
const KIND_BOXES: [string, string][] = [
  [GENERAL, "As in \u201cI love grapes\u201d or \u201ca kilo of grapes\u201d."],
  ["singular", "As in \u201ca grape\u201d."],
  ["dual", "As in \u201ctwo grapes\u201d."],
  ["plural", "As in \u201cthree grapes\u201d."],
];

/* The two sides a person or an animal comes in, from the language's own
   genders. A neuter is not a side. */
const sidesOf = (dims: GrammarDim[]): [string, string][] =>
  ((dims.find((d) => d.field === "gender") || { options: [] }).options as [string, string][])
    .filter(([v]) => v === "masculine" || v === "feminine");

/**
 * The boxes, in the order they are drawn: every number the language offers
 * but "doesn't apply" — on each side, where there are two. One box, the
 * word's own, where the card says it is uncountable.
 */
export function nounBoxes(lang: Lang | null | undefined, layout: NounLayout, uncountable = false): NounBox[] {
  if (!layout) return [];
  const dims = answerDims(lang, "noun");
  const dim = dims.find((d) => d.field === "number");
  /* An uncountable word has one shape, so one box — on each side, where
     there are two — and is never itself a box beside the others: it is
     the tick over them. See nounUncountable. */
  const numbers = uncountable
    ? ([[UNCOUNTABLE, "word"]] as [string, string][])
    : ((dim || { options: [] }).options as [string, string][]).filter(([v]) => v !== "na" && v !== UNCOUNTABLE && v !== GENERAL);
  /* Without the plural after three to ten, which no such noun has: there
     عنبات is what is counted. */
  if (layout === "collective") {
    const offered = ((dim || { options: [] }).options as [string, string][]).map(([v]) => v);
    return KIND_BOXES.filter(([v]) => offered.includes(v))
      .map(([v, help]) => ({ key: v, number: v, gender: "", title: v === "singular" ? "One" : cap(KIND_COUNTS[v]), help }));
  }
  /* What a value says about its box — Arabic's plural after three to ten
     has a name longer than its radio's, a line under it, and is not asked
     on its own. */
  const ruleOf = (v: string) => (dim && dim.optionRules && dim.optionRules[v]) || {};
  const extra = (v: string) => {
    const rule = ruleOf(v);
    return { ...(rule.help ? { help: rule.help } : null), ...(rule.unasked ? { unasked: true } : null) };
  };
  const named = (v: string, label: string) => ruleOf(v).box || label;
  if (layout === "single") {
    return numbers.map(([v, label]) => ({ key: v, number: v, gender: "", title: cap(named(v, label)), ...extra(v) }));
  }
  return sidesOf(dims).flatMap(([g, side]) =>
    numbers.map(([v, label]) => ({
      key: `${g}:${v}`,
      number: v,
      gender: g,
      title: cap(`${side} ${named(v, label)}`),
      ...extra(v),
    })),
  );
}

/**
 * What one form says it is: its number and gender, where every answer it
 * accepts says the same. Null where they differ — two answers of one form
 * marked singular and plural — which is a form no single box describes.
 */
export function formSays(form: Record<string, any> | null | undefined): { number: string; gender: string } | null {
  const f = form || {};
  const answers = answersOf(f, answerFields());
  const read = (a: Record<string, any>, k: string) => String(a[k] || f[k] || "").trim();
  if (!answers.length) return { number: read({}, "number"), gender: read({}, "gender") };
  const number = read(answers[0], "number");
  const gender = read(answers[0], "gender");
  if (answers.some((a) => read(a, "number") !== number || read(a, "gender") !== gender)) return null;
  return { number, gender };
}

/**
 * Which form is in which box, and which forms are in none.
 *
 * The card's own word always has a box: where it says no number it is the
 * singular, which is what a noun's own word is, and where its answers
 * disagree its first one decides. Any other form goes where its number and
 * gender say — and a form that says no gender is on the side the word is
 * on, which is what a plural nobody marked means. The first form to claim
 * a box has it, a form with words before an empty one; the rest are
 * `extras`, shown under the boxes as they always were, so nothing a card
 * carries goes missing. An empty form in no box is not shown at all: it
 * holds nothing, and the save drops it.
 */
export function placeNounForms(
  forms: Record<string, any>[],
  boxes: NounBox[],
  layout: NounLayout,
): { at: Record<string, number>; extras: number[] } {
  const at: Record<string, number> = {};
  const extras: number[] = [];
  if (!boxes.length || !forms.length) return { at, extras };
  const keys = new Set(boxes.map((b) => b.key));
  const lead = forms[0] || {};
  const leadSays = formSays(lead) || leadFirstAnswer(lead);
  const side = layout === "paired"
    ? (boxes.some((b) => b.gender === leadSays.gender) ? leadSays.gender : boxes[0].gender)
    : "";
  const keyOf = (i: number): string => {
    const says = i === 0 ? leadSays : formSays(forms[i]);
    if (!says) return "";
    let number = says.number;
    if (!number || number === "na") {
      if (i !== 0) return "";
      number = layout === "collective" ? "singular" : boxes[0].number;
    }
    /* The word for a kind where the card has no box for one — it became a
       person, or is in a language that makes no such pair: the singular. */
    if (number === GENERAL && !keys.has(GENERAL) && i === 0) number = "singular";
    const key = layout === "paired" ? `${says.gender || side}:${number}` : number;
    return keys.has(key) ? key : "";
  };
  const order = [0]
    .concat(forms.map((_, i) => i).filter((i) => i > 0 && hasWords(forms[i])))
    .concat(forms.map((_, i) => i).filter((i) => i > 0 && !hasWords(forms[i])));
  for (const i of order) {
    const key = keyOf(i);
    if (key && !(key in at)) at[key] = i;
    else if (i > 0 && hasWords(forms[i])) extras.push(i);
  }
  return { at, extras: extras.sort((a, b) => a - b) };
}

/* The card's own word read by its first answer alone, for a word whose
   answers disagree: it has to be somewhere. */
const leadFirstAnswer = (form: Record<string, any>): { number: string; gender: string } => {
  const first = answersOf(form, answerFields())[0] || {};
  const read = (k: string) => String((first as Record<string, any>)[k] || form[k] || "").trim();
  return { number: read("number"), gender: read("gender") };
};

/**
 * The forms as they will be saved: each in a box marked as that box.
 *
 * The number is the box's, and so is the gender on a card with two sides;
 * on a card with one, the gender is the card's, written onto every box so
 * the plural agrees with what the singular is. Taken off the answers at
 * the same time, where they all said the same thing anyway, because an
 * answer's own grammar wins over its form's and a stale one would win.
 *
 * A form whose answers disagree is left exactly as it is, in a box or not:
 * marking it would be saying one thing about two words.
 */
export function stampNounForms(
  forms: Record<string, any>[],
  boxes: NounBox[],
  layout: NounLayout,
  gender: string,
): Record<string, any>[] {
  if (!layout) return forms;
  const { at } = placeNounForms(forms, boxes, layout);
  const genderOf = (box: NounBox) =>
    layout === "paired" ? box.gender : layout === "collective" ? kindGender(forms, at, box.number) : gender;
  const out = forms.slice();
  for (const box of boxes) {
    const i = at[box.key];
    if (i === undefined || !formSays(out[i])) continue;
    const form = out[i];
    out[i] = {
      ...form,
      number: box.number,
      gender: genderOf(box),
      ...(Array.isArray(form.answers) ? { answers: form.answers.map(withoutNumberAndGender) } : null),
    };
  }
  return out;
}

const withoutNumberAndGender = (answer: Record<string, any>) => {
  const { number: _n, gender: _g, ...rest } = answer || {};
  return rest;
};

/**
 * A card that works like grapes, saved in the order of its boxes, so a
 * learner reading it meets in general, one, two and several however it was
 * put together. The word in front stays there.
 *
 * Not while the stored card has a form with no name: its progress is found
 * by its place in the list, once, on the save that names it (see foldForms
 * in shared.tsx), so that save leaves the places alone.
 */
function inBoxOrder(forms: Record<string, any>[], boxes: NounBox[], layout: NounLayout, card: Card | null): Record<string, any>[] {
  if (layout !== "collective" || (card && subFormsOf(card).some((f) => !isCell(f) && !f.id))) return forms;
  const { at } = placeNounForms(forms, boxes, layout);
  const boxed = boxes.map((b) => at[b.key]).filter((i) => i > 0);
  return [forms[0], ...boxed.map((i) => forms[i]), ...forms.filter((_, i) => i > 0 && !boxed.includes(i))];
}

/**
 * The gender of one box on a card that works like grapes.
 *
 * The word for the kind has its own — عنب is masculine — and so does the
 * word for one, عنبة, which the two and the several of it follow. Where
 * nobody has written the word for one, whichever of those two says.
 */
export function kindGender(forms: Record<string, any>[], at: Record<string, number>, number: string): string {
  const said = (key: string) => {
    const form = key in at ? forms[at[key]] : null;
    return form ? (formSays(form) || leadFirstAnswer(form)).gender : "";
  };
  if (number === GENERAL) return said(GENERAL);
  return "singular" in at ? said("singular") : said("dual") || said("plural");
}

/** The gender a noun with one gender has: its own word's. */
export const nounGenderOf = (forms: Record<string, any>[]): string => {
  const lead = forms[0] || {};
  return (formSays(lead) || leadFirstAnswer(lead)).gender;
};

/**
 * Whether a noun's card says it has no plural: its own word is marked
 * uncountable. Asked of the card's own word alone, as its gender is —
 * it is the form that cannot be removed.
 */
export const nounUncountable = (forms: Record<string, any>[]): boolean => {
  const lead = forms[0] || {};
  return (formSays(lead) || leadFirstAnswer(lead)).number === UNCOUNTABLE;
};

const withoutNumber = (answer: Record<string, any>) => {
  const { number: _n, ...rest } = answer || {};
  return rest;
};

/** What a change of kind took out of the draft — see changeNounKind. */
export interface Shelved {
  forms: Record<string, any>[];
  cells: Record<string, any>[];
  /** What the word was before it was marked uncountable. */
  was?: string;
}
export const NOTHING_SHELVED: Shelved = { forms: [], cells: [] };

/* The number a form says it is, a noun's own word being the singular where
   it says none. */
const numberAt = (form: Record<string, any>, i: number): string => {
  const said = (formSays(form) || (i === 0 ? leadFirstAnswer(form) : { number: "" })).number;
  return i === 0 && (!said || said === "na") ? "singular" : said;
};

/**
 * A noun's forms, made to work like a book, like grapes or like water.
 *
 * Whatever an earlier change shelved comes back first, so going there and
 * back is where the card started. Then, for the kind asked for:
 *
 *   * a book: the singular, the pair and the plural as they are. The word
 *     for the kind has no box there, so it becomes the singular where none
 *     is written, and is shelved where one is;
 *   * grapes: the same three are its one, two and several, and an empty
 *     word for the kind goes on the card, which is what says the card is
 *     one of these until a word is typed;
 *   * water: the word for the kind where there is one, else the word in
 *     each singular box, becomes the uncountable word, and the forms in
 *     every other box are shelved.
 *
 * What is shelved goes with the pronoun cells on the end of it, and is
 * dropped by a save. A form in no box is left alone: nothing said what it
 * was.
 */
export function changeNounKind(
  to: NounKind,
  lang: Lang | null | undefined,
  forms: Record<string, any>[],
  cells: Record<string, any>[],
  shelved: Shelved = NOTHING_SHELVED,
): { forms: Record<string, any>[]; cells: Record<string, any>[]; shelved: Shelved } {
  const marked = (form: Record<string, any>, number: string): Record<string, any> => ({
    ...form,
    number,
    ...(Array.isArray(form.answers) ? { answers: form.answers.map(withoutNumber) } : null),
  });
  const wasBefore = shelved.was || (to === "collective" ? GENERAL : "singular");
  let all = forms.map((f, i) => (numberAt(f, i) === UNCOUNTABLE ? marked(f, wasBefore) : f)).concat(shelved.forms);
  let ends = cells.concat(shelved.cells);
  const lead = (at: number) => {
    ({ forms: all, cells: ends } = putInFront(all, ends, at));
  };
  const general = all.findIndex(isGeneral);
  const written = general >= 0 && hasWords(all[general]);
  const gone = new Set<Record<string, any>>();

  if (to === "collective") {
    if (general < 0 && !all.some(hasWords)) all = all.map((f, i) => (i === 0 ? marked(f, GENERAL) : f));
    else if (general < 0) {
      all = all.map((f, i) => (i === 0 ? marked(f, numberAt(f, 0)) : f)).concat([
        { ...blankForm(), human: String(all[0].human || ""), number: GENERAL, gender: "", id: formName([...all, ...ends]) },
      ]);
    }
    return { ...leadWith(all, ends), shelved: NOTHING_SHELVED };
  }

  if (to === "countable" && general >= 0) {
    const one = all.findIndex((f, i) => hasWords(f) && numberAt(f, i) === "singular");
    if (one >= 0 || !written) {
      /* An empty box in front, on a card with nothing written, is simply
         the singular's again. */
      if (one >= 0) lead(one);
      const at = all.findIndex(isGeneral);
      if (at > 0) gone.add(all[at]);
      else all = all.map((f, i) => (i === 0 ? marked(f, "singular") : f));
    } else {
      all = all.map((f, i) => (i === general ? marked(f, "singular") : f));
    }
  }

  if (to === "uncountable") {
    if (written) lead(general);
    else all = all.filter((f, i) => i === 0 || !isGeneral(f));
    const layout = written ? "collective" : nounLayoutOf(lang, "noun", String((all[0] || {}).human || ""));
    const boxes = nounBoxes(lang, layout);
    const { at } = placeNounForms(all, boxes, layout);
    const kept = new Set<number>([0]);
    for (const box of boxes) {
      const i = at[box.key];
      if (i === undefined || i === 0) continue;
      if (box.number === "singular" && !written) kept.add(i);
      else gone.add(all[i]);
    }
    all = all.map((f, i) => (kept.has(i) ? marked(f, UNCOUNTABLE) : f));
  }

  const goneIds = new Set([...gone].map((f) => String(f.id || "")).filter(Boolean));
  const isGone = (c: Record<string, any>) => goneIds.has(String(c.of || ""));
  return {
    forms: all.filter((f) => !gone.has(f)),
    cells: ends.filter((c) => !isGone(c)),
    shelved: {
      forms: all.filter((f) => gone.has(f) && hasWords(f)),
      cells: ends.filter(isGone),
      ...(to === "uncountable" ? { was: written ? GENERAL : "singular" } : null),
    },
  };
}

/**
 * The same forms with another of them in front, where the card's own word
 * is read from, each keeping what learners know of it.
 *
 * Unlike leadFirst below, which swaps a word into an empty front: here both
 * have words, and learners may know either. So each takes a name that says
 * whose progress it carries — see progressName — and the pronouns on the
 * end of each follow it.
 */
export function putInFront(
  forms: Record<string, any>[],
  cells: Record<string, any>[],
  at: number,
): { forms: Record<string, any>[]; cells: Record<string, any>[] } {
  if (at <= 0 || !forms[at]) return { forms, cells };
  const { id: inFront, ...old } = forms[0];
  const { id: had, ...next } = forms[at];
  const front = nameInFront(had);
  const behind = nameBehind(inFront, formName([...forms, ...cells]));
  return {
    forms: [
      front ? { ...next, id: front } : next,
      ...forms.slice(1).map((f, i) => (i + 1 === at ? { ...old, id: behind } : f)),
    ],
    cells: cells.map((c) => {
      const of = String(c.of || "");
      if (!of) return { ...c, of: behind };
      return of === String(had || "") ? { ...c, of: "" } : c;
    }),
  };
}

/**
 * A card that works like grapes, led by the word it goes by: the word for
 * the kind, else the word for one, else the first box with a word in it.
 */
export function leadWith(
  forms: Record<string, any>[],
  cells: Record<string, any>[],
): { forms: Record<string, any>[]; cells: Record<string, any>[] } {
  for (const [number] of KIND_BOXES) {
    const at = forms.findIndex((f, i) => hasWords(f) && numberAt(f, i) === number);
    if (at >= 0) return putInFront(forms, cells, at);
  }
  return { forms, cells };
}

/**
 * The card's own word, kept on a box with something in it.
 *
 * The card's own word is the first form, and it has to be written for the
 * card to be saved. On a person or an animal either side is enough — a
 * teacher who knows قطة and not its masculine writes the feminine and
 * nothing else — so where the first form is empty and a box further down
 * is not, the two change places. Everything but the name goes with the
 * words, and the pronouns on the end of each go with it too, so nothing is
 * lost: the empty one is left behind in the box it was in, and an empty
 * form is not saved.
 */
export function leadFirst(
  forms: Record<string, any>[],
  cells: Record<string, any>[],
  boxed: number[],
): { forms: Record<string, any>[]; cells: Record<string, any>[] } {
  if (!forms.length || hasWords(forms[0])) return { forms, cells };
  const j = boxed.filter((i) => i > 0 && hasWords(forms[i])).sort((a, b) => a - b)[0];
  if (j === undefined) return { forms, cells };
  const id = String(forms[j].id || "");
  const { id: _id, ...moved } = forms[j];
  const out = forms.slice();
  out[0] = moved;
  out[j] = { ...forms[0], id };
  return {
    forms: out,
    cells: cells.map((c) => {
      const of = String(c.of || "");
      if (id && of === id) return { ...c, of: "" };
      if (!of) return { ...c, of: id };
      return c;
    }),
  };
}

/*
 * The cells a card opens with — every sub-form that sits in a table.
 *
 * Only a card whose table cites a cell has its dictionary form seeded, and
 * only where the card already carries that table: a plain word has no
 * table, and seeding one would be answering the selector on the teacher's
 * behalf. That table and not any card with a cell — a word with pronouns
 * on its end has cells too, and seeding the dictionary form into one of
 * those opened it on the verb table with its pronouns put aside, which the
 * next save then dropped.
 */
export function initialCells(
  card: Card | null,
  lang: Lang | null | undefined,
): Record<string, any>[] {
  /*
   * Every cell gets a name on the way in, the way a plain form does.
   *
   * A cell had none. It was the one kind of form this app could not point
   * at, so on a student's device it was known by where it sat in the list
   * — and a teacher fixing a typo in one box of a verb's table handed
   * every cell below it the schedule of the cell above. 0.131 gave forms
   * names for exactly that reason and the table was left out of it.
   *
   * Naming them changes nothing a student has done: the order is kept, and
   * a form whose name is new is matched back to its schedule by where it
   * sits — see foldForms in shared.tsx, which was written for the release
   * that named the others.
   */
  const had: Record<string, any>[] = [];
  const taken = () => subFormsOf(card).concat(had as any);
  for (const s of subFormsOf(card).filter((s) => isCell(s))) {
    had.push({ ...blankForm(), ...s, id: String(s.id || "") || formName(taken()) });
  }
  /* And a verb's *I* typed twice opens as the one *I* it is, with the
     tick for two forms off — see foldJoined. Saving it stores it so. */
  const folded = foldJoined(had, verbOf(lang)).forms;
  had.splice(0, had.length, ...folded);
  const cited = Object.values(tablesOf(lang)).find(
    (spec) => citationOf(spec) && cellsIn({ subs: had }, spec).length,
  );
  /* The card's own word, through leadOf as everything else reads it. */
  return asValue(card, cited ? seedCited(had, leadOf(card), cited, taken()) : had);
}

/*
 * What a card says it is when it is opened.
 *
 * The teacher's answer where there is one — and where there is not, what
 * the card holds says it instead: a verb's table makes it a verb, and the
 * pronouns on the end of a word make it a noun, which is what the radio
 * this replaced read off the very same cells. Anything else has not been
 * said, and the teacher is asked rather than guessed at.
 *
 * Shown selected, not written: nothing is stored until the card is saved,
 * so a card written before the question existed is told what it looks like
 * and can say otherwise.
 */
export function initialCategory(
  card: Card | null,
  lang: Lang | null | undefined,
  cells: Record<string, any>[],
): string {
  const said = categoryOf(lang, card && card.category);
  if (said) return said.id;
  /* What the card holds, read the way the tables are declared: the first
     table its cells sit in names the first kind of word that lays that
     table out — a verb's rows make it a verb, and the pronouns on the end
     of a word make it a noun, because the noun is declared before the
     preposition. */
  for (const [name, spec] of Object.entries(tablesOf(lang))) {
    if (!cellsIn({ subs: cells }, spec).length) continue;
    const kind = categoriesOf(lang).find((c) => c.table === name);
    if (kind) return kind.id;
  }
  return "";
}

/*
 * What the stored card already carries, which is what the radio may no
 * longer take away.
 *
 * Asked of the saved card rather than of the editor, on purpose: a table
 * typed into a card that has never been saved is not yet anybody's work,
 * and locking a teacher into a shape because they filled one box to see
 * what it did would be the opposite of the point.
 *
 * And a card with no id has not been saved, whatever it arrives holding:
 * another meaning of a word comes in with the original's whole table (see
 * anotherMeaningOf), and the second meaning of an adjective may well be a
 * noun — صغير is "small" and "a child". Choosing one there puts the table
 * aside, and the line under the radio counts what that drops.
 */
export function storedFormsOf(
  card: Card | null,
  lang: Lang | null | undefined,
): CardForms {
  if (!card || !card.id) return "";
  for (const [name, spec] of Object.entries(tablesOf(lang))) {
    if (subFormsOf(card).some((f) => rowIdsOf(spec).has(String(f.row || "")))) return name;
  }
  return "";
}

/*
 * How much of a table is being held aside — nothing, on every card that
 * has none. What the line under the radio counts: every form's table of
 * the kind not on screen, because a word with pronouns on its end carries
 * one per form, and the warning counts what saving the card the other way
 * would drop.
 */
export function asideOf(
  cells: Record<string, any>[],
  specs: (VerbSpec | null)[],
  shownSpec: VerbSpec | null,
  /* The forms the card still carries, for the cells hanging off one that
     has gone. Left out, only the other table is counted. */
  forms: Record<string, any>[] = [],
): number {
  const other = specs
    .filter((spec): spec is VerbSpec => !!spec && spec !== shownSpec)
    .reduce(
      (n, spec) =>
        n + cellsIn({ subs: cells }, spec).filter((c) => String(c.ar || "").trim()).length,
      0,
    );
  /* And the cells of the table on screen that the save drops anyway: one
     hanging off a form no longer on the card is a word with a pronoun on
     the end of nothing, and tableCellsOf leaves it out. Dropping it is
     right; dropping it without the line above saying so was the one thing
     a save took away in silence. */
  const shown = cellsIn({ subs: cells }, shownSpec).filter((c) => String(c.ar || "").trim()).length;
  const kept = tableCellsOf(cells, shownSpec, forms).filter((c) => String(c.ar || "").trim()).length;
  return other + Math.max(0, shown - kept);
}

/*
 * The cells of the table on screen, as they will be saved.
 *
 * Only the table on screen, so changing which one the card lays out puts
 * the other away rather than saving a hidden one — and a card can never be
 * saved carrying both.
 *
 * And only cells whose form is still here and still says something. A
 * form with nothing typed into it is dropped on the way out, so its
 * pronouns would otherwise be saved hanging off a name no form on the card
 * answers to: drilled, never opened, and waiting for ever on a word that
 * is not there.
 */
export function tableCellsOf(
  cells: Record<string, any>[],
  shownSpec: VerbSpec | null,
  forms: Record<string, any>[],
): Record<string, any>[] {
  if (!shownSpec) return [];
  const kept = cellsIn({ subs: cells }, shownSpec).filter((c) => {
    const of = String(c.of || "");
    if (!of) return true;
    const owner = forms.find((f) => String(f.id || "") === of);
    return !!owner && !!(String(owner.ar || "").trim() || String(owner.en || "").trim());
  });
  /* And a second *I* that says what the first one does, which is one *I*
     typed twice whether or not the tick for two forms is on: saved as the
     one, with any recording made under the copy kept — see foldJoined. */
  return foldJoined(kept, shownSpec).forms;
}

/* ---- what is drilled, and where ----

   A card is one word and a pile of forms of it: other spellings, the
   pronouns a language puts on its end, every person and tense of a verb.
   Until 0.134 all of it was drilled, and the only way to stop any of it
   being drilled was to delete it — which takes its recordings and every
   student's progress with it.

   So each of those is a thing that can be switched off and kept: written
   on the card, shown to a student who opens it, and never asked about.
   What is stored is the switched-off ones, on the forms themselves, so a
   card written before this and a form added after are both asked — see
   `ask` in types.ts.

   Two questions, since 0.179, because they were always two: whether a
   form is asked **on its own** — what does it mean, how is it written —
   and whether it is lent **inside sentence cards**, standing in the blank
   another card leaves. A name is worth the second and is no question at
   all as the first; a rare plural kept for reference is worth neither; an
   ordinary word is worth both. One tick answered both until now, so
   keeping a form without asking it also took it out of every frame. See
   `lend` in types.ts and isLent in variables.ts.

   And they are asked where the answer applies — under the fields of the
   form they are about, and under the table on the end of it — rather
   than in one list at the foot of the screen naming parts by the words
   the editor happens to call them. */

/** One part of the card: what it covers, and the two answers about it. */
export interface AskPart {
  /** What it covers, in the editor's own terms — see setAskPart. */
  id: string;
  title: string;
  note: string;
  /** Asked as a question of its own. */
  on: boolean;
  /** Lent to the cards that leave a blank of its name. */
  lends: boolean;
}

/** Whether a form of the draft is asked about. Absent means yes. */
export const partAsked = (form: { ask?: boolean } | null | undefined): boolean =>
  !!form && form.ask !== false;

/** And whether it is lent to sentence cards — see isLent, which is the
    one answer and which this only narrows to the draft's shape. */
export const partLends = (form: Record<string, any> | null | undefined): boolean =>
  !!form && isLent(form);

/*
 * The two answers written onto one form, together.
 *
 * Always together, because what `lend` means when it is absent is
 * whatever `ask` says — so writing one without the other could turn the
 * teacher's answer to the second question into its opposite. Left off
 * where the fallback already says the same thing, so an ordinary form
 * gains no field and a card that passes through this editor untouched is
 * stored exactly as it arrived.
 */
export const setPartFlags = (
  form: Record<string, any>,
  ask: boolean,
  lend: boolean,
): Record<string, any> => {
  const next = { ...form };
  if (ask) delete next.ask;
  else next.ask = false;
  if (lend === ask) delete next.lend;
  else next.lend = lend;
  return next;
};

/** A form nobody has typed anything into is not a part of anything yet. */
const hasWords = (f: { ar?: string; en?: string }): boolean =>
  !!(String(f.ar || "").trim() || String(f.en || "").trim());

/*
 * The parts of a card that can be asked about, in the order they are on
 * screen.
 *
 * One line per form, and one under it for whatever table hangs off that
 * form — which is what a card is: a word, and forms of the word, and for
 * each of them the pronouns it takes on its end. A verb is the other
 * shape: its table belongs to the card rather than to a form, so it is one
 * line at the end.
 *
 * A form's table is only offered while the form itself is. The pronouns on
 * the end of a word wait on that word being known, so a table under a form
 * nobody is asked about could never open — offering it would be offering
 * something that does nothing. Switching the form off switches its table
 * off with it, which is what that line of the section then says.
 *
 * Nothing is listed for a table nobody has written yet: an empty table is
 * not asked about either way, and a card being written from scratch would
 * otherwise open with a section about forms that do not exist.
 */
export function askParts(
  { forms, cells, spec }: {
    forms: Record<string, any>[];
    cells: Record<string, any>[];
    /** The table on screen, where there is one. */
    spec: VerbSpec | null;
  },
): AskPart[] {
  const out: AskPart[] = [];
  /* Two facts about the table say how its cells are listed: whether every
     form carries one, and whether the card's own word is one of its cells.
     A table that cites is a verb's, in every pack today, which is what the
     wording below says. */
  const perForm = !!(spec && spec.perForm);
  const cite = citationOf(spec);
  forms.forEach((f, i) => {
    out.push({
      id: `form:${i}`,
      title: i === 0 ? (cite ? "The verb" : "The main form") : `Form ${i + 1}`,
      note: String(f.ar || "").trim() || String(f.en || "").trim() || "nothing written yet",
      on: partAsked(f),
      lends: partLends(f),
    });
    /* This form's own table, where every form carries one — the pronouns
       on its end. Under the form it belongs to, at the same level as the
       table is on screen. */
    if (!perForm || !spec || !partAsked(f)) return;
    const of = i === 0 ? "" : String(f.id || "");
    const mine = cellsIn({ subs: cells }, spec, of).filter(hasWords);
    if (!mine.length) return;
    out.push({
      id: `table:${of}`,
      title: tableHeading(spec),
      note: `${plural(mine.length, "form")} written`,
      on: mine.some(partAsked),
      lends: mine.some(partLends),
    });
  });
  if (spec && !perForm) {
    /* The table the card carries. Every cell but the one the card's own
       word is: that cell is the word, and it is the line above. */
    const table = cellsIn({ subs: cells }, spec).filter(
      (c) => hasWords(c) && !(cite && c.row === cite.row && c.col === cite.col),
    );
    if (table.length) {
      out.push({
        id: "table:",
        title: cite ? "The conjugated forms" : tableHeading(spec),
        note: `${plural(table.length, "form")} written`,
        on: table.some(partAsked),
        lends: table.some(partLends),
      });
    }
  }
  return out;
}

/*
 * Whether a word can be saved: its script and its English, and no field
 * disagreeing about the blanks it leaves. English, not "English or a
 * transliteration": a card carrying only the script and a romanisation
 * supports one exercise type, and no student could ever practise it.
 */
/* Or, since 0.786, a description in the language, on a card whose word is
   its only form — where a description is asked (see descriptionAsked). */
export const canSaveWord = (
  main: { ar?: string; en?: string; desc?: string },
  trouble: unknown,
  oneForm = true,
): boolean => !!(String(main.ar || "").trim() && (String(main.en || "").trim() || soundOrPicture(main) || (oneForm && described(main))) && !trouble);

/* Whether the word has a description to be asked from (0.786). */
const described = (main: Record<string, any> | null | undefined): boolean => !!String((main && main[DESC]) || "").trim();

/* Whether the word has a recording or a picture — any of its accepted
   answers, either speed. With one, English is optional: the card can be
   heard or seen, and is asked only what needs no meaning. */
export const soundOrPicture = (main: Record<string, any> | null | undefined): boolean =>
  !!main && ((Array.isArray(main.images) && main.images.length > 0) || /"(?:slowClips|clips)":\["/.test(JSON.stringify(main)));

/*
 * Whether a verb whose table stands in for its own word can be saved.
 *
 * **Not one particular box of it.** Until 0.200 it was the cell a
 * dictionary lists the verb under — Arabic's he-past — because that cell
 * was also the card's own word and its face in every list, so a card
 * without it had nothing to be listed as and no meaning to be asked
 * about. A teacher writing the present tense of a verb whose past they
 * have not taught was writing half a card, and the editor said so.
 *
 * What a verb is listed as is its **name** now, which is a thing about
 * the whole card and the only thing on a verb that can be one. So that is
 * what is asked for, and the box a dictionary happens to list is an
 * ordinary box of the table like the other twenty-three.
 *
 * The rest is what every card has always been held to, asked of the table
 * as a whole rather than of one cell: **one form written, with its
 * English**. A table with nothing in it teaches nothing, and a form
 * carrying only the script supports one exercise nobody could ever
 * practise — which is the reason canSaveWord gives above, unchanged.
 * Which form it is, is the teacher's business.
 */
export const canSaveVerb = (
  name: string,
  cells: { ar?: string; en?: string; row?: string }[],
  trouble: unknown,
  /* Whether a cell's meaning is said — by its English, or, for a form
     asked only in the verb's examples, by those. */
  meant: (c: { ar?: string; en?: string; row?: string }) => boolean = (c) => !!String(c.en || "").trim(),
): boolean =>
  !!(
    String(name || "").trim() &&
    cells.some((c) => String(c.ar || "").trim() && meant(c)) &&
    !trouble
  );

/* A conversation needs a name and two turns. One line with the reply
   missing is a phrase card in the wrong editor. A text needs only one
   sentence: nobody replies to prose, and everything a text is asked — the
   whole of it read through, a word taken out, a sentence's meaning — is
   asked of one sentence as well as of several. */
export const canSaveScene = (title: string, written: unknown[], text = false): boolean =>
  !!title.trim() && written.length >= (text ? 1 : 2);

/* The turns that will be saved: the ones somebody has written. */
export const writtenLines = <T extends { ar?: string }>(lines: T[]): T[] =>
  lines.filter((l) => (l.ar || "").trim());

/*
 * What to call one form's table out loud, where there is more than one on
 * screen — "the word", "form 2" — and nothing where the table is the only
 * one there is.
 */
export const ownerLabel = (i: number, count: number): string =>
  count > 1 ? (i === 0 ? "the word" : `form ${i + 1}`) : "";

/* ------------------------------------------------------------------
   The draft

   Everything a teacher has typed but not yet saved, in two hooks: the word
   and its forms, and the conversation. Both are held by the editor's shell
   whichever kind of card is showing — a new card can be turned from a word
   into a conversation and back, or from a word into a verb and back, and
   what was typed the first time is still there the second. That was true
   when all of this was one component's state, and it stays true because
   the two hooks are called unconditionally, not because anything is put
   in escrow.

   The hooks own state and the rules over it; the editors below draw it.
   ------------------------------------------------------------------ */

/**
 * A blank this language knows about, and what it is worth.
 *
 * Two numbers, because they answer two different questions a teacher has
 * while choosing one: how many words fill it, and how many cards leave it.
 * `built` marks the ones nobody writes on a card — `{{word}}`, and one per
 * kind of word the language declares — which a card fills by being what it
 * already said it was rather than by being told to.
 */
export interface Blank {
  name: string;
  /** Cards that can fill it. */
  words: number;
  /** Cards that leave it — how many sentences would borrow a word put here. */
  used: number;
  /** Cards that named it in `fills`: whether anybody wrote this blank by hand. */
  wrote: number;
  /* `reading` is a pronoun read with *to be* — `{{pronoun-is}}` and
     `{{is-pronoun}}`, which the same cards fill as `{{pronoun}}` — or an
     adjective said about a person, `{{adjective-is}}`. */
  built?: "any" | "category" | "reading";
}

/**
 * One example of a card with a blank in it, as a student will meet it: the
 * frame with its holes filled, in each of the three fields it is written
 * in. A field the card leaves empty comes back empty.
 *
 * How many of them any screen draws at once, and the filling itself, are
 * `EXAMPLES_CEILING` and `examplesOf` in card-facts.ts: the read-out asks
 * the same question about the same card, and two answers to it would be two
 * accounts of what a teacher has written.
 */
export interface Asked {
  ar: string;
  lat: string;
  en: string;
}

/* One empty list rather than a new one per render, so a card with no
   blanks in it holds the memos below still. */
const NO_HOLES: string[] = [];
/* The same, for the filled examples while the section is folded away. */
const NO_ASKED: Asked[] = [];

/** The word, its forms, its tables and everything asked of them. */
export function useWordDraft({ card: given, lang, allCards, draft, shape }: {
  card: Card | null;
  lang: Lang;
  allCards: Card[];
  draft: Record<string, any> | null;
  /* Which of the three the card is being written as just now, which a
     word's rules read: a conversation leaves no blanks and has nothing to
     save as a word, and a sentence is asked no part of speech and lays out
     no table, because it is not a word. */
  shape: CardShape;
}) {
  /* The card as it is to be kept: a custom tag named for a subtype folded
     into the subtype — see subtype-tags.ts — so the screen never offers
     the tag, and saving stores the card without it. The server does the
     same to every stored card; this covers one it has not reached. */
  const card = useMemo(() => (given && liftSubtypeTags(given, lang)) || given, [given, lang]);
  const scene = shape === "scene";
  /* The two answers a table and a part of speech belong to. A sentence is
     neither: what fills its blanks is other cards. */
  const worded = shape === "word";
  /* The axes this language uses, straight from its declaration. Arabic gets
     number and gender; Vietnamese gets the addressee and no gender at all. */
  const drillsTranslit = (lang || {}).translitDrilled !== false;
  const [forms, setForms] = useState(() => oneValuePerCard(lang, initialForms(card, draft)));
  /* The card's cells, whichever tables they sit in. Kept beside `forms`
     rather than inside it because the two are edited in different shapes
     — a list of blocks, and a table — and joined again at save. */
  const [cells, setCells] = useState<Record<string, any>[]>(() => initialCells(card, lang));
  /* And the verb's own sentences, which this screen neither writes nor
     edits and must not drop — see initialFrames. */
  const [keptFrames] = useState<Record<string, any>[]>(() => initialFrames(card));
  /* What the teacher says this word is — see initialCategory — and, from
     that, which table it lays its forms out in. */
  const [category, setCategory] = useState<string>(() => initialCategory(card, lang, cells));
  const table = tableFor(lang, category);
  /* Whichever table the card is showing, or none. Named once because
     everything below reads "the table on screen" rather than which one it
     is — and what it needs to know about that table it asks the table. A
     conversation and a sentence lay out nothing: they have turns and
     blanks where a word has forms. */
  const shownSpec = worded ? specOf(lang, table) : null;
  /*
   * Whether this kind of word lays something out everywhere *but here*.
   *
   * A category names a table, and a pack declares the tables it has: an
   * adjective agrees in the two Semitic languages and nothing agrees in
   * Vietnamese, so an adjective there is the word and whatever forms a teacher
   * writes. That is right, and it was silent — the screen came out
   * identical to "Something else", which is indistinguishable from the
   * app having lost the table. Said out loud below.
   */
  const tableMissing =
    worded && !!(categoryOf(lang, category) || { table: "" }).table && !table;
  /* Whether every form carries the table, or the card does. */
  const perForm = !!(shownSpec && shownSpec.perForm);
  /* Whether this is a noun laid out in boxes, one per shape of the word —
     and with a side for each gender, where it is a person or an animal.
     See nounBoxes. Which form is in which box is read off the forms on
     every render, so a form marked plural is in the plural box the moment
     it says so. */
  const nounKind = nounKindOf(lang, forms);
  const nounLayout: NounLayout = worded
    ? nounLayoutOf(lang, category, String((forms[0] || {}).human || ""), nounKind)
    : "";
  /* Whether the card says the word has no plural, which leaves it one box
     — see nounUncountable. */
  const uncountable = !!nounLayout && nounKind === "uncountable";
  const nounBoxList = useMemo(() => nounBoxes(lang, nounLayout, uncountable), [lang, nounLayout, uncountable]);
  const nounPlaced = placeNounForms(forms, nounBoxList, nounLayout);
  /* What changing how the word works took out of the draft, kept until the
     card is saved or closed so that changing back returns it. Never saved. */
  const [shelved, setShelved] = useState<Shelved>(NOTHING_SHELVED);
  /* What the stored card already carries, which is what the radio may no
     longer take away — see storedFormsOf. */
  const storedForms: CardForms = storedFormsOf(card, lang);
  /* What this language lets a word be — see categoryOffers. */
  const categoryOffer = categoryOffers(lang, { worded, storedForms });
  /*
   * And what this card says it is, from the language's whole list rather
   * than from what the radio offers.
   *
   * A saved card whose table only one kind of word lays out is offered
   * nothing — one answer is not a question — and still has an answer,
   * which the screen has to be able to show. Read off the list of every
   * kind so that the two cannot come apart: the offer is about what may
   * be changed, this is about what the card is.
   */
  /* From every kind the language declares, retired ones included: a Name
     card saved before Person and Place existed is still a Name, and says
     so, rather than reading as a card nobody had answered. */
  const categorySaid = (worded && categoriesOf(lang)
    .filter((c) => c.id === category)
    .map((c) => ({ value: c.id, label: c.label, note: c.note, retired: !!c.retired }))[0]) || null;
  /* How much of a table is being held aside — what the line under the
     radio counts. */
  const aside = asideOf(cells, Object.values(tablesOf(lang)), shownSpec, forms);
  /* A name for a cell nobody has written yet, free of every name this card
     already uses — its forms' and its other cells'. One place, because a
     cell and a form are told apart by nothing but their names. */
  const mintCell = () => formName([...forms, ...cells]);
  /*
   * Whether the table holds the card's own word as well as its forms.
   *
   * Arabic and Hebrew have no infinitive: a dictionary lists the he-past,
   * which is a cell of this very table, and the pack says so. So on those
   * two the cell carries everything the card's own word does — the script,
   * the pronunciation, the English and the recordings — and a block asking
   * for them again was asking the teacher to type the same word twice and
   * then keep the two in step by hand. It is not shown. Vietnamese cites the bare
   * verb, which is a word and not a cell, so there the block is the verb
   * and stays.
   *
   * What the card is saved as comes off the cell, which is what makes the
   * block safe to take away: the face in every list, the meaning, the
   * recordings. Everything that reads a card goes on reading a card.
   */
  const cite = citationOf(shownSpec);
  const citedAt = cite ? cells.find((c) => c.row === cite.row && c.col === cite.col) || null : null;
  const standsIn = !!cite;
  /* Which cell of which table has the recording screen open, by where it
     sits rather than by its place in the list: the list is rewritten
     whenever a cell is typed into, so an index would point at a different
     form by the time the screen came back.

     Whose table, as well as which box of it. Two forms of one word each
     have a *me*, so a row and a column name two cells between them and the
     mic on the second would have opened the first. */
  const [recordingCell, setRecordingCell] = useState<{ of: string, ofLabel: string, row: string, col: string } | null>(null);
  const cellHere = recordingCell
    ? cells.find(
        (c) =>
          c.row === recordingCell.row &&
          c.col === recordingCell.col &&
          String(c.of || "") === recordingCell.of,
      ) || null
    : null;
  const [note] = useState((card && card.note) || "");
  /* What to call the card in a list. Asked of the two cards whose own words
     do not name them — a verb whose word is a cell of its table, and a
     sentence, which is a frame — see the block that asks for it. */
  const [name, setName] = useState(((card && card.name) || "") as string);
  /* The examples a verb's subjunctive is practised in — see VerbExample
     and ExampleDraft. Held as typed, blank ones included, and tidied on
     the way out. */
  const [examples, setExamples] = useState<ExampleDraft[]>(() => verbExamplesOf(card).map((kept) => ({ kept })));
  /* And those of its other tenses (0.872) — see TenseExample. */
  const [tenseDrafts, setTenseDrafts] = useState<TenseDraft[]>(() => tenseExamplesOf(card).map((kept) => ({ row: kept.row, kept })));
  /*
   * On the way in to a table that cites a cell — a verb's — the card's own
   * word moves into the cell about to hold it, rather than being left
   * behind in a block that has just disappeared; and only into an empty
   * cell, because a card that already has a table knows better than the
   * block does. Nothing of the sort for a table that cites nothing: the
   * word stays the word, and the cells are forms of it rather than a
   * stand-in for it.
   *
   * The name is not touched: it is asked first, before any word is
   * written, and is the teacher's own answer.
   */
  const chooseCategory = (next: string) => {
    setCategory(next);
    const spec = specOf(lang, tableFor(lang, next));
    if (!citationOf(spec)) return;
    setCells((x) => seedCited(x, forms[0], spec, forms));
  };
  /* Which blanks this card fills, where it is a value rather than
     something to learn: "Raphael" fills `name`, and every phrase with a
     {{name}} in it can borrow it. A list, because a word stands in more
     than one kind of hole as soon as a teacher writes a second frame about
     it; a card written when it was one name reads as a list of one, which
     fillNames is the one answer to. */
  const [fills, setFills] = useState<string[]>(() => fillNames(card));
  /*
   * Naming a blank this card fills, and taking one off.
   *
   * By name rather than by where it sits in the list, because the screen
   * that says so is a list of every blank there is with this card's ticked
   * — an index would be an index into the wrong list. Two one-liners
   * rather than the screen reaching into the state, because the same rules
   * hold for both and holding them in one place is how they cannot be kept
   * differently by whoever draws the next control: a name appears once,
   * and no card carries more than MAX_FILLS of them, which is the cap the
   * server stores by, read from the same constant so the two cannot
   * disagree.
   */
  /*
   * What a new card looks like, until the teacher says.
   *
   * "Raphael" is written to fill *my name is {{name}}*, and *what does
   * Raphael mean* is not a question — so a card that joins a group, and
   * has never said anything else about what is drilled, looks like a
   * value: lent, and not asked on its own. Leaving that group again makes
   * it look like an ordinary word once more.
   *
   * That has been the default since values existed. What changed in 0.179
   * is where it is kept. It used to be a third state of one card-wide
   * toggle — `null`, meaning "whatever this card looks like" — which
   * nobody was ever shown; now it is written into the ticks under each
   * form, where the teacher can read it and say otherwise. So it has to
   * stop guessing the moment they do, which is what `said` is: the first
   * tick touched is the teacher answering, and the app stops answering
   * for them. On a card already saved it never guesses at all.
   */
  const [said, setSaid] = useState(false);
  const guess = (how: (f: Record<string, any>) => Record<string, any>) => {
    if (card || said) return;
    setForms((x) => x.map(how));
    setCells((x) => x.map(how));
  };
  const addFill = (name: string) => {
    if (name && !fills.includes(name) && !fills.length) guess(keptNotAsked);
    setFills((was) =>
      !name || was.includes(name) || was.length >= MAX_FILLS ? was : was.concat([name]),
    );
  };
  const dropFill = (name: string) => {
    if (fills.length === 1 && fills[0] === name) guess(askedAgain);
    setFills((was) => was.filter((had) => had !== name));
  };
  /*
   * The ID this card answers to, the box it is typed in, and whether that
   * box is shut.
   *
   * Shut is the state a saved card opens in: an ID is written once and
   * read a hundred times, and a box you can type in is a box you can type
   * in by accident. It opens on the pencil and shuts on the tick, and the
   * tick only lights on a name nobody else answers to — which is the whole
   * of what "unique" means here, said while the teacher is still looking
   * at it rather than by a refusal at save.
   */
  /* Whether the teacher said the card's own word needs no vowel marks
     (0.770). Only ever true while the word has none: marks written in
     undo it, so a word that loses them again is asked about again. */
  /* Who a sentence is said to, where the teacher says — see ListenerRow. */
  const [saidTo, setSaidTo] = useState<string>(() => String((card && card.saidTo) || ""));
  const [noMarksSaid, setMarksNotNeeded] = useState<boolean>(() => !!(card && (card as any).marksNotNeeded === true));
  const savedRef = useMemo(() => cardRef(card), [card]);
  const [ref, setRef] = useState<string>(savedRef);
  const [refOpen, setRefOpen] = useState<boolean>(!savedRef);
  const refName = slotName(ref);
  /* The names nothing else may be called, which is the same list a blank
     can be written against: the kinds of word this language declares fill
     a hole of their own name with nothing ticked, so a card called `noun`
     would be one more thing answering to `{{noun}}`. */
  const kindNames = useMemo(() => categoriesOf(lang).map((c) => c.id), [lang]);
  /* What already answers to the name being typed — another card's ID, a
     group tag, or a kind of word. All of them go between braces, so a name
     is free of all of them or it is not free. */
  const refHeld = useMemo(
    () => (refName ? refClash(refName, (allCards || []) as unknown as Record<string, unknown>[], (card && card.id) || "", kindNames) : null),
    [refName, allCards, card, kindNames],
  );
  const refFree = !!refName && !refHeld;
  /* The same question asked of any name, for the other half of the
     section: a group tag renamed onto a card's ID would be two things
     answering to one `{{x}}`, which is the whole of what the ID is for
     preventing. */
  const nameHeld = (name: string) =>
    refClash(name, (allCards || []) as unknown as Record<string, unknown>[], (card && card.id) || "", kindNames);
  /*
   * A rename the teacher has said should follow the name everywhere.
   *
   * The editor cannot save anybody else's card and does not try to: it
   * carries the answer out with the card being saved, and the screen that
   * owns the collection does the walking. See writtenCard.
   */
  const [spread, setSpread] = useState<{ from: string; to: string }[]>([]);
  /*
   * One entry per name the rest of the collection still knows, whatever
   * the teacher does to it before saving.
   *
   * Renaming twice in a sitting is two answers to one question, and kept
   * as two entries they would fight: `a → b` followed by `a → c` rewrites
   * the other cards to b and then finds no a left to make c, leaving this
   * card called c and everything pointing at b. So a second rename of the
   * same name replaces the first, a rename of where one landed extends it,
   * and a name renamed back to itself is not a rename at all.
   */
  const spreadWith = (from: string, to: string) =>
    setSpread((was) => {
      const same = was.findIndex((r) => r.from === from);
      const chain = was.findIndex((r) => r.to === from);
      const next =
        same >= 0
          ? was.map((r, i) => (i === same ? { from, to } : r))
          : chain >= 0
            ? was.map((r, i) => (i === chain ? { ...r, to } : r))
            : was.concat([{ from, to }]);
      return next.filter((r) => r.from !== r.to);
    });
  /* The question itself, while it is up: what is being renamed, from what,
     to what. Null the rest of the time, which is almost always. */
  const [asking, setAsking] = useState<{ kind: "id" | "group"; from: string; to: string } | null>(null);
  /* Shutting the box on a name that differs from the saved one is a
     rename, and a rename is a question. A card being given its first ID is
     not: there is nowhere for the old name to still be written. */
  const shutRef = () => {
    if (!refFree) return;
    if (savedRef && savedRef !== refName) setAsking({ kind: "id", from: savedRef, to: refName });
    else setRefOpen(false);
  };
  const openRef = () => setRefOpen(true);
  /* And the same question for a group tag, asked from the row it is on. */
  const renameFill = (from: string, to: string) => {
    const now = slotName(to);
    if (!from || !now || now === from) return;
    setAsking({ kind: "group", from, to: now });
  };
  const swapFill = (from: string, to: string) =>
    setFills((was) => {
      const out: string[] = [];
      for (const had of was) {
        const one = had === from ? to : had;
        if (!out.includes(one)) out.push(one);
      }
      return out;
    });
  /*
   * The answer.
   *
   * *Everywhere* is the rename following the name into every card that
   * writes it or carries it; *here* leaves those cards alone, which for an
   * ID means the sentences go on asking for the old name and nothing
   * answers, and for a tag means this card leaves the group rather than
   * the group being renamed. Both are real answers, so both are offered
   * and neither is the default.
   */
  const answerAsk = (everywhere: boolean) => {
    const ask = asking;
    if (!ask) return;
    if (everywhere) spreadWith(ask.from, ask.to);
    if (ask.kind === "group") swapFill(ask.from, ask.to);
    else setRefOpen(false);
    setAsking(null);
  };
  const dropAsk = () => setAsking(null);
  /*
   * And the groups the teacher has taken off every card.
   *
   * The same journey a rename everywhere makes, and for the same reason: a
   * tag is a name several cards share, the only place a stale one is
   * visible is a card that carries it, and the editor holds one card. So
   * the answer is carried out with the card being saved and the screen
   * that owns the collection does the walking.
   *
   * There is no "only here" to ask for: taking this one card out of the
   * group is the tick on the row, two rows up from the question. So the
   * one question is whether to do it at all, and what it costs is the
   * cards that fill the group and the sentences left asking for it.
   */
  const [stripped, setStripped] = useState<string[]>([]);
  /* The group being taken off, while the question is up, with the two
     counts the answer turns on. Null the rest of the time. */
  const [dropping, setDropping] = useState<{ name: string; fills: number; leaves: number } | null>(null);
  const askStrip = (name: string, fillCount: number, leaveCount: number) =>
    setDropping({ name, fills: fillCount, leaves: leaveCount });
  const dropStrip = () => setDropping(null);
  const answerStrip = () => {
    if (!dropping) return;
    /* Where the name will have got to by the time this is carried out: the
       screen applies the renames first, so a tag renamed everywhere and
       then taken off in one sitting has to be taken off where it lands.
       The rename itself stands — it rewrote the sentences' braces too, and
       taking a group off the words says nothing about those. */
    const landed = spread.find((r) => r.from === dropping.name);
    const target = landed ? landed.to : dropping.name;
    setStripped((was) => (was.includes(target) ? was : was.concat([target])));
    dropFill(dropping.name);
    if (target !== dropping.name) dropFill(target);
    setDropping(null);
  };
  /* Which words this phrase teaches. Confirmed, never assumed: the matcher
     below proposes and the teacher decides, because peeling prefixes off an
     Arabic word occasionally lands on a different real one. */
  /* A new sentence written from a module's Quality tab arrives already
     linked to the word it is for (0.813), and the link can be taken off. */
  const [uses, setUses] = useState((card && card.uses) || (!card && draft && draft.uses) || []);
  /* No "which form's recordings are being made" here any more. Recordings
     belong to an accepted answer, and the rows an answer is edited in live
     inside ScriptAnswers — so the screen for them opens from there, over
     this one, the way every other Screen in the app does. The cells of a
     table still open theirs from here: a cell is one box and holds no
     list of answers. */

  /*
   * Which tenses each of this sentence's blanks wants its verbs in.
   *
   * One answer for the card, kept beside `fills` and the ID rather than
   * inside `forms`, because a blank is a fact about the sentence and every
   * form of it leaves the same ones — which is what the save has always
   * insisted on. Written onto each form at the end, where the reader that
   * fills a hole looks; see `withRows` and the note on CardForm.tenses.
   *
   * Read back off the card's own word, which is where it was written. A
   * card that has narrowed nothing carries nothing and starts empty, which
   * is every card written before this.
   */
  const [blankRows, setBlankRows] = useState<Record<string, string[]>>(() => initialRows(card));
  /* One blank's answer, replaced. An empty list is stored as no answer at
     all — see withRows — so unticking the last tense is how a teacher says
     "any tense" again, and there is no third state to explain. */
  const setBlankRow = (slot: string, rows: string[]) =>
    setBlankRows((was) => ({ ...was, [slot]: rows }));
  /* Which blank each blank agrees with, where the teacher has said — see
     withLinks. "" takes a link off, back to the first-other-blank rule. */
  const [blankLinks, setBlankLinks] = useState<Record<string, string>>(() => initialLinks(card));
  const setBlankLink = (slot: string, to: string) =>
    setBlankLinks((was) => {
      const next = { ...was };
      if (to) next[slot] = to;
      else delete next[slot];
      return next;
    });
  /* Whose wish each verb blank reads `{{verb-to}}` against — see
     withWish. "" takes the choice off. */
  const [blankWish, setBlankWish] = useState<Record<string, string>>(() => initialWish(card));
  const setBlankWishFor = (slot: string, who: string) =>
    setBlankWish((was) => {
      const next = { ...was };
      if (who) next[slot] = who;
      else delete next[slot];
      return next;
    });
  /* Whether a blank's words carry a pronoun on the end, which the sentence
     narrows in the same list as its tenses — see BARE_ROW. Put in place of
     any answer the blank had to this question, beside whatever tenses it
     asks for; an empty list takes the answer off, which is every form. */
  const isEndRow = (row: string) => row === BARE_ROW || endRowsOf(lang).has(row);
  const setBlankEnds = (slot: string, rows: string[]) =>
    setBlankRows((was) => ({
      ...was,
      [slot]: (was[slot] || []).filter((r) => !isEndRow(r)).concat(rows.filter(isEndRow)),
    }));

  /*
   * The card's own word — off the cited cell where the table stands in for
   * it, and the block's own fields everywhere else.
   *
   * Derived rather than written into `forms` as the teacher types: a copy
   * kept in step by an effect is a copy that can fall out of step, and
   * everything below this line — what can be saved, which holes the card
   * leaves, what is sent — then reads one value whichever kind of card it
   * is. The clips travel with it so the card's face can still be heard.
   */
  const lead = standsIn ? citedWord(forms[0], citedAt) : forms[0];
  /* English, not "English or a transliteration": with typing the
     transliteration retired, a card carrying only the script and a
     romanisation supports one exercise type, and no student could ever
     practice it. Better to say so here than to save something inert. */
  /* A conversation needs a name and two turns. One line with the reply
     missing is a phrase card in the wrong editor. */
  /* Which variables the card names, and whether its fields agree about
     them. A frame whose English has a hole and whose script has not is a
     question that asks for a name and marks an answer that never contained
     one, so it is not a card that can be saved. */
  /*
   * Memoised for what reads it below: a fresh array every render would
   * re-fill the preview sentences on every keystroke in any field.
   *
   * On its own contents and not on the form it was read from. `main` is a
   * new object every render — a keystroke makes one, and on a card saved
   * as a cited cell it is built fresh whether anybody typed or not — so a
   * memo held against it was a memo that never hit, and the whole of the
   * preview was rebuilt on every character. Which blanks a card leaves
   * changes when somebody puts one in or takes one out, and that is what
   * this key says.
   */
  const holeNames = scene ? NO_HOLES : slotsOf(lead);
  const holeKey = holeNames.join("\u0000");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const holes = useMemo(() => holeNames, [holeKey]);
  /* The card's word as it will be saved, then whatever else it carries —
     so a hole the cited cell leaves is checked against the fields beside
     it rather than against a block nobody is filling in. Each of them
     carrying what its blanks ask their verbs for, which is one answer for
     the card and is written where the reader of a blank looks. */
  const ownForms = withWish(
    withLinks(
      withRows(
        /* A noun's boxes marked as the boxes they are — see stampNounForms. */
        inBoxOrder(
          stampNounForms([lead].concat(forms.slice(1)), nounBoxList, nounLayout, nounGenderOf(forms)),
          nounBoxList,
          nounLayout,
          card,
        ),
        blankRows,
        holes,
      ),
      blankLinks,
      holes,
    ),
    blankWish,
    holes,
    (personsOf(verbOf(lang))[0] || { id: "" }).id,
  );
  /* And the card's own word as it will be saved, which is what everything
     below reads: the holes it leaves, the words behind them, the sentences
     it is met as, and what the save sends. */
  const main = ownForms[0];
  /* What the narrowing comes to as one string, for the memos below: a
     fresh map every render would re-fill the preview on every keystroke,
     and what they actually depend on is which tenses are ticked. */
  const rowsKey = holes
    .map((slot) => `${slot}:${(blankRows[slot] || []).join(",")}>${blankLinks[slot] || ""}~${blankWish[slot] || ""}`)
    .join("\u0000");
  /*
   * Every blank this card stands in, as it stands right now.
   *
   * Asked of fillsOf over the draft, because that is the one answer to
   * what a card fills: nothing on this screen can come to disagree with
   * what actually happens at question time, and all of it follows a group
   * being joined, an ID being typed or a kind of word being answered
   * without being told.
   */
  const ownFills = useMemo(
    () =>
      scene
        ? []
        : fillsOf(
            { fills, category, ref: refName, sentence: shape === "sentence" },
            guessKind(main.ar || main.en || main.lat, lang),
          ),
    [scene, fills, category, refName, shape, main, lang],
  );
  /*
   * And so, whether "inside sentence cards" is a question worth asking of
   * this card at all.
   *
   * A tick that does nothing is worse than no tick, and on two kinds of
   * card the answer is settled before anybody reaches it. A sentence is
   * never a filler — one dropped into somebody else's hole is a sentence
   * with a gap where the point was. And a card that stands in no hole at
   * all — one in no group, with no ID, saying it is no kind of word, and
   * whose own word is too long to be the one every frame borrows — is
   * lent nowhere whatever is ticked.
   */
  const canLend = ownFills.length > 0;
  /* The cells of the table on screen, as they will be saved — see
     tableCellsOf. */
  const tableCells = tableCellsOf(cells, shownSpec, forms);
  const trouble = scene ? null : ownForms.map((f) => slotTrouble(f)).find(Boolean) || null;
  /*
   * The verb's examples, and what they hold the save to.
   *
   * A subjunctive form is asked only inside an example — see VerbExample
   * — so a verb with one written and no example would carry a form no
   * question could ever be asked of. That is the save the owner asked to
   * be stopped. And an example the app cannot read is stopped too, said
   * in the example itself: one whose form or person it cannot find would
   * be asked as nonsense.
   */
  const exampleRow = standsIn ? examplesRowOf(shownSpec) : "";
  const exampleForms = exampleRow ? exampleCells({ forms: [{}, ...cells] }, shownSpec) as Form[] : [];
  const exampleReads = examples.map((d): ExampleRead => ("kept" in d
    ? { ok: d.kept, trouble: "" }
    : readExample(d.said, exampleForms, name, shownSpec)));
  const writtenExamples = exampleRow
    ? exampleReads.flatMap((r) => (r.ok ? [r.ok] : []))
    : [];
  const subjunctiveWritten = !!exampleRow && tableCells.some(
    (c) => c.row === exampleRow && !String(c.of || "") && String(c.ar || "").trim(),
  );
  const needsExamples = subjunctiveWritten && !examples.some((d) => !blankDraft(d));
  const examplesWrong = !!exampleRow && exampleReads.some((r) => !!r.trouble);
  /* The other tenses' examples, which nothing requires; only one that
     cannot be read holds the save. */
  const tenseRows = standsIn && !shownSpec?.perForm ? tenseExampleRows(shownSpec) : [];
  const pronounsSaid = useMemo(() => pronounWordsOf((allCards || []).filter((c) => c && c.lang === lang.id)), [allCards, lang.id]);
  const tenseCellsOf = (row: string): Form[] => rowCells({ forms: [{}, ...cells] }, row, shownSpec);
  const tenseReads = tenseDrafts.map((d): TenseRead => ("kept" in d
    ? { ok: d.kept, trouble: "" }
    : readTenseExample(d.said, d.row, tenseCellsOf(d.row), shownSpec, pronounsSaid, lang.scriptLabel)));
  const writtenTenseExamples = tenseReads.flatMap((r) => (r.ok && tenseRows.includes(r.ok.row) ? [r.ok] : []));
  const tenseExamplesWrong = tenseReads.some((r, i) => !!r.trouble && tenseRows.includes(tenseDrafts[i].row));
  /* A form of that row counts as written with its meaning once there is an
     example to mean it in: it has no English box of its own. */
  const meant = (c: { row?: string; en?: string }) =>
    !!String(c.en || "").trim() || (!!exampleRow && c.row === exampleRow && writtenExamples.length > 0);

  /*
   * The blanks on a card that is not a sentence, which is a card that
   * cannot be saved.
   *
   * **Only a sentence may have a blank in it.** A word is a thing to learn
   * and a sentence is a frame to meet it in, and a blank is what makes the
   * second one a frame — so a hole in a word is one of two mistakes, and
   * the teacher is the only one who knows which. Either they meant to
   * write a sentence, and the answer is one tap on the kind above; or they
   * typed braces into a word, and the answer is to take them out.
   *
   * Until 0.176 the app answered for them, by quietly calling any card
   * with braces in it a sentence. That was wrong in both directions at
   * once: it turned a word into a sentence nobody had asked for, and on a
   * word with a table under it, it hid the table and offered to drop every
   * box in it on the next save — a verb's whole conjugation, and every
   * student's progress on it, one tap away.
   *
   * Every form the card carries and not only its own word, because a
   * second form is the same card said another way and a blank in it is the
   * same mistake. The table's cells are not looked at: a sentence a card
   * asks itself in is written on a cell, and is the one place a blank
   * belongs on a word.
   */
  const strayHoles = useMemo(() => {
    if (scene || shape === "sentence") return [];
    const out: string[] = [];
    for (const form of ownForms) {
      for (const slot of slotsOf(form)) if (!out.includes(slot)) out.push(slot);
    }
    return out;
    /* eslint-disable-next-line react-hooks/exhaustive-deps -- ownForms is a
       fresh array every render; what it is made of is what matters. */
  }, [scene, shape, main, forms]);

  /*
   * How many cards stand in each name, counted the one way it is counted.
   *
   * Through `fillsOf`, which is the answer the question itself fills a
   * hole from: a card's group tags, its ID, the kind of word it says it
   * is, and `{{word}}` where it is one. Anything that counts a name by
   * reading only one of those is counting a half — which is what the rows
   * below did until 0.189, each keeping its own half and neither being
   * the number a teacher wanted.
   */
  const behind = useMemo(() => {
    const out = new Map<string, number>();
    for (const c of allCards || []) {
      if (lang && c.lang && c.lang !== lang.id) continue;
      for (const name of fillsOf(c, kindOf(c, lang))) out.set(name, (out.get(name) || 0) + 1);
    }
    return out;
  }, [allCards, lang]);

  /* How many of those are demonstratives, which word the readings of a
     tag or an ID as *this is* rather than *I am* — see readingsBehind. */
  const demonstrativesBehind = useMemo(() => {
    const out = new Map<string, number>();
    for (const c of allCards || []) {
      if (lang && c.lang && c.lang !== lang.id) continue;
      if (String(c.category || "").toLowerCase() !== DEMONSTRATIVE_SLOT) continue;
      for (const name of fillsOf(c, kindOf(c, lang))) out.set(name, (out.get(name) || 0) + 1);
    }
    return out;
  }, [allCards, lang]);

  /* How many nouns are behind each name, and how many of those lend a
     plural: a noun blank asks whether it reads with *to be* only where
     the *is* could be an *are* — see readingsBehind. */
  const nounsBehind = useMemo(() => {
    const all = new Map<string, number>();
    const many = new Map<string, number>();
    for (const c of allCards || []) {
      if (lang && c.lang && c.lang !== lang.id) continue;
      if (String(c.category || "").toLowerCase() !== NOUN_SLOT || isSentence(c)) continue;
      const plural = formsOf(c).some(
        (f) => !(f.row && f.col) && isLent(f) && String(f.ar || "").trim() && nounNumberOf(c, f),
      );
      for (const name of fillsOf(c, kindOf(c, lang))) {
        all.set(name, (all.get(name) || 0) + 1);
        if (plural) many.set(name, (many.get(name) || 0) + 1);
      }
    }
    return { all, many };
  }, [allCards, lang]);

  /*
   * The blanks with a word behind them that takes the pronouns on its end,
   * and what those look like on one of them.
   *
   * What decides whether choosing a blank asks a second question — the
   * word itself, or its forms with a pronoun on the end — which is only
   * worth asking where some word in the hole has those forms written:
   * "name", and "my name, your name, his name". Keyed by every name that
   * reaches such a card, through fillsOf, for the reason `behind` is.
   */
  const endsBehind = useMemo(() => {
    const out = new Map<string, { word: string; ends: string[]; cards: number }>();
    const spec = specOf(lang, "attached");
    if (!spec || !endRowsOf(lang).size) return out;
    const order = personsOf(spec).map((p) => p.id);
    const at = (cell: Record<string, any>) => {
      const i = order.indexOf(String(cell.col || ""));
      return i < 0 ? order.length : i;
    };
    for (const c of allCards || []) {
      if (lang && c.lang && c.lang !== lang.id) continue;
      if (isSentence(c)) continue;
      /* Only the forms its card lets into sentences: a form kept out of
         them on its own card is never what a blank is filled with, so
         counting it would promise a word the sentence never gets. */
      const cells = (cellsIn(c, spec) as Record<string, any>[]).filter(
        (cell) => String(cell.ar || "").trim() && isLent(cell),
      );
      if (!cells.length) continue;
      /* The word's own endings where it has them, before a plural's. */
      const own = cells.filter((cell) => !String(cell.of || "").trim());
      const ends = (own.length ? own : cells)
        .slice()
        .sort((a, b) => at(a) - at(b))
        .map((cell) => String(cell.en || cell.ar || "").trim())
        .filter(Boolean)
        .slice(0, 3);
      const lead = leadOf(c);
      const word = String(lead.en || lead.ar || "").trim();
      for (const name of fillsOf(c, kindOf(c, lang))) {
        const had = out.get(name);
        out.set(name, had ? { ...had, cards: had.cards + 1 } : { word, ends, cards: 1 });
      }
    }
    return out;
  }, [allCards, lang]);

  /*
   * The names one card each answers to, which nothing else may take.
   *
   * An ID reaches one card and no other, and that is the whole of what it
   * is for — so a group tag of the same name is a second thing answering
   * to one `{{x}}`, and neither can be pointed at afterwards. The ID box
   * has refused a name a group already holds since it was written; the
   * group box refused only the groups, so the same collision was one tap
   * away on the other side of the screen.
   *
   * IDs and nothing else. A group tag may share a name with a kind of word
   * the language declares, and does: Arabic declares `name`, and
   * `{{name}}` is the oldest frame in the app.
   */
  const refsTaken = useMemo(() => {
    const out = [];
    for (const c of allCards || []) {
      if (lang && c.lang && c.lang !== lang.id) continue;
      const own = cardRef(c);
      if (own) out.push(own);
    }
    return out;
  }, [allCards, lang]);

  /*
   * The blanks this language already knows about, and what each is worth.
   *
   * Two numbers, because they answer two different questions a teacher has
   * while choosing one: how many words fill it, which is whether a card
   * using it can be practised at all, and how many cards leave it, which
   * is whether this is the name everybody else is using or a near miss of
   * it. Read off the cards in hand rather than kept anywhere — a blank is
   * not a thing that is declared, it is a name two cards happen to agree
   * on.
   */
  const blanksAround = useMemo(() => {
    const named = new Map<string, number>();
    const used = new Map<string, number>();
    for (const c of allCards || []) {
      if (lang && c.lang && c.lang !== lang.id) continue;
      /* Which names a card writes on itself, as against which it fills:
         `wrote` is the one fact that tells a group somebody named from a
         kind of word the language declares, and the two can be the same
         string. A sentence writes none — it is a sentence, not a word. */
      if (!isSentence(c)) {
        for (const name of fillNames(c)) named.set(name, (named.get(name) || 0) + 1);
      }
      for (const slot of slotsOf(c)) used.set(slot, (used.get(slot) || 0) + 1);
    }
    /* The blanks nobody writes on a card, so the ones a teacher cannot
       find by looking at their own: any word at all, and one per kind of
       word this language declares.

       `wrote` is the one fact that tells them apart from a blank somebody
       actually wrote, and it is kept on every row rather than only on
       these: a language may declare a kind of word whose name a teacher
       also uses as a blank by hand — Arabic declares `name`, and
       "{{name}}" is the oldest frame in the app — so "is this a kind of
       card" and "has anybody written this blank" are two questions and a
       row has to answer both. */
    const builtIn = [
      {
        name: WORD_SLOT,
        words: behind.get(WORD_SLOT) || 0,
        used: used.get(WORD_SLOT) || 0,
        wrote: named.get(WORD_SLOT) || 0,
        built: "any" as const,
      },
      ...categoriesOf(lang).map((c) => ({
        name: c.id,
        words: behind.get(c.id) || 0,
        used: used.get(c.id) || 0,
        wrote: named.get(c.id) || 0,
        built: "category" as const,
      })),
      /* And a pronoun read with *to be*, where the language has pronouns
         to read — see READING_SLOTS. */
      ...(categoriesOf(lang).some((c) => c.id === PRONOUN_SLOT) ? READING_SLOTS : []).map((name) => ({
        name,
        words: behind.get(name) || 0,
        used: used.get(name) || 0,
        wrote: named.get(name) || 0,
        built: "reading" as const,
      })),
      /* And a demonstrative the same, where the language has them. */
      ...(categoriesOf(lang).some((c) => c.id === DEMONSTRATIVE_SLOT) ? DEMONSTRATIVE_READING_SLOTS : []).map((name) => ({
        name,
        words: behind.get(name) || 0,
        used: used.get(name) || 0,
        wrote: named.get(name) || 0,
        built: "reading" as const,
      })),
      /* And a noun the same, where the language has them. */
      ...(categoriesOf(lang).some((c) => c.id === NOUN_SLOT) ? NOUN_READING_SLOTS : []).map((name) => ({
        name,
        words: behind.get(name) || 0,
        used: used.get(name) || 0,
        wrote: named.get(name) || 0,
        built: "reading" as const,
      })),
      /* And an adjective said about a person, where the language's verbs
         say which person is which — see saysAboutPersons. */
      ...(saysAboutPersons(lang) ? [ADJECTIVE_IS_SLOT] : []).map((name) => ({
        name,
        words: behind.get(name) || 0,
        used: used.get(name) || 0,
        wrote: named.get(name) || 0,
        built: "reading" as const,
      })),
    ];
    /* A reading of a tag or an ID — `{{feelings-is}}` — is that name read
       another way, offered under it, and not a tag of its own. Unless
       somebody did tag a card with it, which is then what it is. */
    const refs = new Set((allCards || []).map((c) => cardRef(c)).filter(Boolean));
    const isReading = (n: string) => {
      const read = readingBase(n);
      return !!read && !named.has(n) && (named.has(read.base) || refs.has(read.base));
    };
    const names = [...new Set([...named.keys(), ...used.keys()])]
      .filter((n) => !builtIn.some((b) => b.name === n) && !isReading(n))
      .sort();
    /* One row shape over both kinds, so a reader can ask any row whether
       it is built in — the list that leaves the built-in ones out reads
       that field, and a union of two shapes cannot be asked. */
    const rows: Blank[] = [
      ...builtIn,
      ...names.map((name) => ({
        name,
        words: behind.get(name) || 0,
        used: used.get(name) || 0,
        wrote: named.get(name) || 0,
      })),
    ];
    return rows;
  }, [allCards, lang, behind]);

  /*
   * The blanks this card can be offered to fill: the ones somebody wrote.
   *
   * A kind of word is not one of them. A card fills `{{noun}}` by saying
   * it is a noun and `{{word}}` by being a word — fillsOf adds both with
   * nothing ticked — so a list that offered every kind the language
   * declares made the commonest thing a teacher could do on this screen a
   * tick that did nothing, under the impression they had just taught the
   * card something.
   *
   * *Written*, not *not built in*, which is the distinction that took the
   * thinking: a language may declare a kind of word whose name a teacher
   * also uses as a blank by hand. Arabic declares `name` and "{{name}}" is
   * the oldest frame in the app, so a list that dropped every category id
   * would have dropped the one blank everybody actually uses. A blank is
   * offered when some card leaves it or some card says it fills it —
   * which is what "a blank that exists" has always meant here, a blank
   * being a name two cards happen to agree on rather than a thing
   * declared. `{{word}}` is never offered: every word fills it already.
   *
   * Plus whatever this card carries that nothing else does — a name just
   * typed, or one an older release ticked — because a list that hides what
   * the card holds is a list you cannot take it off in.
   */
  /*
   * The tags a card wears without being given them.
   *
   * A card fills `{{noun}}` by saying it is a noun and `{{word}}` by being
   * a word — fillsOf adds both with nothing ticked — so these are not
   * things to answer here. They are shown all the same, since 0.189,
   * because leaving them out left a teacher reading a list of the blanks
   * their card fills that did not have the blanks their card fills in it:
   * the commonest two, on most cards. Grouped, and flat rather than
   * ticked, because the answer is the kind of word above and there is
   * nothing on this row to press.
   */
  const defaultTags = useMemo(
    () =>
      categoriesOf(lang)
        .map((c) => ({
          name: c.id,
          what: `Any ${c.label.toLowerCase()}`,
          words: behind.get(c.id) || 0,
        }))
        .concat([{
          name: WORD_SLOT,
          what: "Any single word",
          words: behind.get(WORD_SLOT) || 0,
        }]),
    [lang, behind],
  );

  const fillsOffer = useMemo(() => {
    /* Never a subtype's name, nor `word`: a card fills those by being what
       it is, and they are listed under Default tags. A sentence with a
       {{name}} blank is asking for Names, not for a custom tag. */
    const kinds = new Set(categoriesOf(lang).map((c) => c.id));
    const custom = (name: string) => name !== WORD_SLOT && !kinds.has(name) && !RESERVED_READINGS.includes(name);
    const written = blanksAround.filter(
      (b) => custom(b.name) && (b.used > 0 || b.wrote > 0),
    );
    const held = fills
      .filter(custom)
      .filter((name) => !written.some((b) => b.name === name))
      .map((name) => ({ name, words: 0, used: 0, wrote: 0 }));
    return written.concat(held).sort((a, b) => a.name.localeCompare(b.name));
  }, [blanksAround, fills, lang]);

  /*
   * Every blank the sheet can offer, and what each of them would take.
   *
   * Four kinds of name reach a card, and they are four because each
   * answers a different question a teacher has. `{{word}}` takes anything
   * they have written. A kind of word takes the nouns, or the verbs, with
   * nothing to tick. A group tag takes the cards that say they are in the
   * group. And a card's own ID takes that one card and no other. Which is
   * which matters on this list and nowhere else: the trainer fills a hole
   * from whatever says it fills it, and `fillsOf` is the one answer to
   * that — this is a way of choosing a name, not a second opinion about
   * what a name means.
   *
   * A sentence's ID is not offered. A sentence fills nothing, so a blank
   * asking for one by name would be a hole nothing could ever stand in;
   * and this card's own ID least of all, which would be a sentence inside
   * itself.
   */
  const blankOffer = useMemo(() => {
    const named = (id: string) =>
      (categoriesOf(lang).find((c) => c.id === id) || { label: id }).label;
    /* How many words are behind each name — `behind`, which counts the way
       the question will: through fillsOf, and once for the whole screen. */
    /* A group tag or a card's ID asks the same second question as the kind
       of word, where adjectives or pronouns are behind it: an adjective
       first, since a tag gathering both is a tag of things said about
       somebody. Counted through fillsOf, which gives a pronoun both
       readings and an adjective the one — so the pronouns are the `is-`
       count, and the adjectives what the `-is` count has besides. */
    const pronounKind = categoriesOf(lang).some((c) => c.id === PRONOUN_SLOT || c.id === DEMONSTRATIVE_SLOT);
    const readingsBehind = (name: string): Partial<BlankOffer> => {
      const withBe = behind.get(`is-${name}`) || 0;
      const adjectives = (behind.get(`${name}-is`) || 0) - withBe;
      if (adjectives > 0 && saysAboutPersons(lang)) {
        return { readings: adjectiveReadings(name, adjectives), readingsHint: ABOUT_HINT };
      }
      const nouns = nounsBehind.all.get(name) || 0;
      if (withBe - nouns > 0 && pronounKind) {
        /* Worded as *this* where every word read with *to be* is a
           demonstrative, and as a pronoun otherwise. */
        const thisOnly = withBe - nouns === (demonstrativesBehind.get(name) || 0);
        return { readings: thisOnly ? demonstrativeReadings(name, withBe) : pronounReadings(name, withBe) };
      }
      /* And nouns, where one of them has a plural to say *are* after. */
      if (nouns > 0 && (nounsBehind.many.get(name) || 0) > 0) {
        return { readings: nounWithBe(name, nouns), readingsHint: nounHint(lang), nounReads: true };
      }
      return {};
    };
    const rows: BlankOffer[] = [];
    for (const b of blanksAround) {
      const words = b.words;
      if (b.built === "any") {
        rows.push({ name: b.name, kind: "any", words, note: "Any word in the language" });
      } else if (b.built === "category") {
        /* A pronoun is one blank on this list and three in a sentence: the
           same cards, read as *I*, *I am* or *am I*. Which is asked once it
           is chosen — see BlankScreen — rather than laid out here as three
           rows a teacher has to tell apart before they know why. */
        const reads = b.name === PRONOUN_SLOT && blanksAround.some((r) => r.built === "reading" && READING_SLOTS.includes(r.name));
        /* And a demonstrative is one blank read three ways the same. */
        const these = b.name === DEMONSTRATIVE_SLOT &&
          blanksAround.some((r) => r.built === "reading" && DEMONSTRATIVE_READING_SLOTS.includes(r.name));
        /* And an adjective is one blank too, asked once chosen whether it
           is the word or the word said about a person. */
        const about = b.name === ADJECTIVE_SLOT && blanksAround.find((r) => r.name === ADJECTIVE_IS_SLOT);
        /* And a noun, where a plural is behind it — see readingsBehind. */
        const nouns = b.name === NOUN_SLOT && blanksAround.some((r) => r.built === "reading" && NOUN_READING_SLOTS.includes(r.name))
          ? readingsBehind(b.name)
          : {};
        rows.push({
          name: b.name,
          kind: "category",
          words,
          note: reads
            ? "Any pronoun \u2014 then choose how it reads in English"
            : these
              ? "Any demonstrative \u2014 then choose how it reads in English"
              : about
              ? "Any adjective \u2014 then choose whether it says who"
              : nouns.readings
                ? "Any noun \u2014 then choose how it reads in English"
                : `Any ${named(b.name).toLowerCase()}`,
          ...(reads ? { readings: pronounReadings(b.name) } : null),
          ...(these ? { readings: demonstrativeReadings(b.name) } : null),
          ...(about ? { readings: adjectiveReadings(b.name, about.words), readingsHint: ABOUT_HINT } : null),
          ...nouns,
        });
      } else if (b.built === "reading") {
        /* Offered under the pronoun, the demonstrative or the noun, above. */
      } else if (readSpan(b.name)) {
        /* A number blank, of any stretch or run of them: offered as the two
           rows below, which ask which stretches once chosen. */
      } else if (b.used > 0 || b.wrote > 0) {
        rows.push({ name: b.name, kind: "group", words, note: "The cards tagged with it", ...readingsBehind(b.name) });
      }
    }
    /* Numbers, and counting things: one row each, where the language has
       numbers to put in a sentence — which stretches is asked once chosen,
       as ticks. Named by the blank that is all of them. */
    const numbersHere = (counted: boolean) =>
      blanksAround.some((b) => {
        const span = readSpan(b.name);
        return !!span && span.counted === counted && (b.used > 0 || b.wrote > 0);
      });
    if (numbersHere(false)) {
      rows.push({
        name: spanTag({ counted: false, from: 0, to: NUMBER_RANGES.length - 1 }),
        label: "Numbers",
        kind: "numbers",
        counted: false,
        words: behind.get("number") || 0,
        note: "A number, written out — then choose which ranges",
      });
    }
    if (numbersHere(true)) {
      rows.push({
        name: spanTag({ counted: true, from: 0, to: NUMBER_RANGES.length - 1 }),
        label: "Counting things",
        kind: "numbers",
        counted: true,
        words: behind.get("count") || 0,
        note: "A number and a thing counted, such as 3 books — then choose which ranges",
      });
    }
    for (const c of allCards || []) {
      if (lang && c.lang && c.lang !== lang.id) continue;
      if (card && c.id === card.id) continue;
      if (isSentence(c)) continue;
      const own = cardRef(c);
      if (!own || rows.some((r) => r.name === own)) continue;
      const word = leadOf(c);
      rows.push({
        name: own,
        kind: "card",
        words: behind.get(own) || 1,
        note: [word.ar, word.en].filter(Boolean).join(" · ") || "This card alone",
        ...readingsBehind(own),
      });
    }
    /* And a blank some word in which takes the pronouns on its end asks,
       once chosen, whether the sentence wants the word or those forms —
       see endsBehind. The pronoun's own question is its own. */
    const endRow = [...endRowsOf(lang)][0];
    const ENDS_HINT =
      "Some words in this blank have a pronoun on the end written out. Choose whether this sentence uses the word itself or those forms \u2014 for every word in the blank. A form kept out of sentences on its own card stays out either way.";
    const endsReadings = (name: string): Reading[] | null => {
      const seen = endRow ? endsBehind.get(name) : undefined;
      if (!seen) return null;
      return [
        {
          name,
          label: "Main form",
          note: `${seen.word || "the word"} \u2014 the word itself, and its other forms such as the plural`,
          rows: [BARE_ROW],
        },
        {
          name,
          label: "With a pronoun on the end",
          note: seen.ends.length ? `${seen.ends.join(", ")}\u2026` : "my \u2026, your \u2026, his \u2026",
          rows: [endRow],
          words: seen.cards,
        },
      ];
    };
    for (const row of rows) {
      /* A noun read with *to be* or without is then asked the same, as a
         second step: the two are separate questions. */
      if (row.nounReads && row.readings) {
        row.readings = row.readings.map((r) => {
          const next = endsReadings(r.name);
          return next ? { ...r, next, nextHint: ENDS_HINT } : r;
        });
        continue;
      }
      const ends = endsReadings(row.name);
      if (!ends || row.readings) continue;
      row.readings = ends;
      row.readingsHint = ENDS_HINT;
    }
    /* Numbers and counting things together, at the top, numbers first;
       the rest by name. */
    const rank = (r: BlankOffer) => (r.kind === "numbers" ? (r.counted ? 1 : 0) : 2);
    return rows.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  }, [blanksAround, behind, demonstrativesBehind, nounsBehind, allCards, lang, card, endsBehind]);

  /*
   * The words each of this card's blanks can be filled with, today.
   *
   * Worked out once and read three ways — the example sentences below, the
   * blanks nothing fills yet, and the list a teacher gets by hovering a
   * blank. It was worked out twice, identically, by the first two of those,
   * which is two answers to one question waiting to disagree.
   */
  /* Against the blanks rather than against `main`, which is a new object
     on every keystroke: what comes back is a function of the names in the
     holes, the tenses they ask for and the collection, and fillersFor reads
     nothing else off the form it is handed. */
  const fillers = useMemo(() => {
    if (scene || !holes.length) return {} as Record<string, Value[]>;
    return fillersFor(main, allCards || [], lang);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, holes, rowsKey, allCards, lang]);

  /*
   * And which of those blanks have words with tenses behind them — the
   * ones there is anything to ask a teacher about.
   *
   * Asked of the collection rather than of the blank's name, so a teacher
   * who gathers their verbs under a tag of their own is asked too; empty in
   * a language whose verbs take one form, where the question means nothing.
   * See tensedBlanks, which is the one answer to it.
   */
  const tensed = useMemo(() => {
    if (scene || !holes.length) return new Map<string, VerbSpec>();
    return tensedBlanks(main, allCards || [], lang);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, holes, allCards, lang]);

  /* And which of them can be told which blank to agree with: those whose
     words change form to agree — see agreeingBlanks. */
  const agreeing = useMemo(() => {
    if (scene || !holes.length) return new Set<string>();
    return agreeingBlanks(main, allCards || [], lang);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [scene, holes, allCards, lang]);

  /*
   * How many sentences this card is met as: every word behind one blank,
   * every pair of words behind two, and so on — which is what `{{noun}}
   * {{adjective}}` costs a teacher who writes it, in one number, and the
   * one thing the section could never say while it printed three examples
   * and stopped. Counted rather than built, so it is there while the list
   * below it is still folded away.
   */
  const combos = useMemo(
    () => (scene ? 0 : combosOf(holes, fillers)),
    [scene, holes, fillers],
  );

  /*
   * The sentences a student will be asked, filled from the words that
   * exist today.
   *
   * This is the explanation the section used to attempt in ninety words.
   * All of them, in a subsection of their own that opens folded: three
   * examples read as "and so on" and answered nothing beyond it, and the
   * question a teacher actually has — is the right vocabulary behind this
   * blank, and does every one of these sentences say something — is asked
   * of the whole list or not at all.
   *
   * How the list is built, what shortens it and what it does with a field
   * nothing fills are all `examplesOf` in card-facts.ts, which the
   * view-only screen draws the same sentences with. Two accounts of what a
   * teacher has written is one too many.
   *
   * Built where it is read — see BlanksBlock, which knows whether the
   * section is open — and not here, where nothing knew. A frame the whole
   * collection fills is met as hundreds of sentences, each of them three
   * strings to fill and compare, and all of them were being built on
   * every keystroke in any field of the card, behind a fold that was shut.
   * The count above is what the shut section shows, and that is counted
   * rather than built.
   */

  /* Which blanks have nothing to put in them — the reason a card with a
     hole in it is never asked, named rather than left to be discovered. */
  const starved = useMemo(
    () => holes.filter((slot) => !(fillers[slot] || []).length),
    [holes, fillers],
  );
  /* And why, for each of them — see whyStarved. A form reaches a sentence
     only if its word lends it and the blank asks for its kind, and each
     way out is different, so the warning says which one shut it. */
  const starvedWhy = useMemo(
    () => Object.fromEntries(starved.map((slot) => [slot, whyStarved(main, slot, allCards || [], lang)])),
  // eslint-disable-next-line react-hooks/exhaustive-deps
    [starved, rowsKey, allCards, lang],
  );
  /* On a noun in boxes, the card's own word is kept on a box with words in
     it — see leadFirst — so writing only the feminine of a person is a card
     that can be saved. Read off the forms as they stand, because the move
     changes the cells as well as the forms and the two have to agree. */
  const settle = (next: Record<string, any>[]) => {
    if (!nounLayout) {
      setForms(next);
      return;
    }
    const placed = placeNounForms(next, nounBoxList, nounLayout);
    const moved = nounLayout === "collective"
      ? leadWith(next, cells)
      : leadFirst(next, cells, Object.values(placed.at));
    setForms(moved.forms);
    if (moved.cells !== cells) setCells(moved.cells);
  };
  const setForm: (i: number, next: any) => void = (i, next) =>
    nounLayout
      ? settle(forms.map((x, j) => (j === i ? next : x)))
      : setForms((f) => f.map((x, j) => (j === i ? next : x)));
  /*
   * A box nobody has written in, as the form it would be.
   *
   * Not kept in the draft until something is typed into it: six empty
   * forms on every person, each with a table of pronouns under it, would
   * be six forms for the save to drop and for every list of the card's
   * parts to step over. The box is drawn from this, and the first thing
   * typed makes it real — see fillBox.
   */
  const emptyBox = (box: NounBox): Record<string, any> => {
    const form = {
      ...blankForm(),
      ...cardGrammar(),
      number: box.number,
      gender: nounLayout === "paired" ? box.gender
        : nounLayout === "collective" ? kindGender(forms, nounPlaced.at, box.number)
        : nounGenderOf(forms),
    };
    /* A box whose word is only said inside something bigger — the plural
       after three to ten, inside a counted phrase — starts out of practice
       on its own and out of sentences. Its ticks are still there. */
    return box.unasked ? setPartFlags(form, false, false) : form;
  };
  const fillBox = (box: NounBox, next: Record<string, any>) =>
    settle(forms.concat([{ ...emptyBox(box), ...next, id: formName(forms) }]));
  /* What the word works like, answered over its boxes: which boxes there
     are, and what goes with the ones there are not — see changeNounKind. */
  const setNounKind = (to: NounKind) => {
    if (!nounLayout || to === nounKind) return;
    const next = changeNounKind(to, lang, forms, cells, shelved);
    setForms(next.forms);
    setCells(next.cells);
    setShelved(next.shelved);
  };
  /* A word typed as the one, the two or the several that is really the word
     for the kind: moved there with everything on it, a learner's progress
     included, since it is the same form. */
  const moveToGeneral = (i: number) => settle(
    forms.filter((f, j) => j === i || !isGeneral(f)).map((f) =>
      f === forms[i]
        ? { ...f, number: GENERAL, ...(Array.isArray(f.answers) ? { answers: f.answers.map(withoutNumber) } : null) }
        : f),
  );
  /* The gender of one box on a card that works like grapes. An empty box
     becomes a form to hold it, which a save drops if nothing is written. */
  const setBoxGender = (box: NounBox, gender: string) => {
    const i = nounPlaced.at[box.key];
    const said = (f: Record<string, any>) => ({
      ...f,
      gender,
      ...(Array.isArray(f.answers) ? { answers: f.answers.map(({ gender: _g, ...a }: Record<string, any>) => a) } : null),
    });
    if (i === undefined) fillBox(box, { gender });
    else setForm(i, said(forms[i]));
  };
  /* A thing's gender, which is the card's: on every form in a box, and off
     their answers, where an older card may have said it one answer at a
     time. */
  const setNounGender = (value: string) => {
    const boxed = new Set(Object.values(nounPlaced.at));
    setForms((f) =>
      f.map((form, i) =>
        boxed.has(i) && formSays(form)
          ? {
              ...form,
              gender: value,
              ...(Array.isArray(form.answers)
                ? { answers: form.answers.map(({ gender: _g, ...a }: Record<string, any>) => a) }
                : null),
            }
          : form,
      ),
    );
  };

  /*
   * An axis that belongs to the card, answered for all of it at once.
   *
   * Person or thing is one fact with one answer — see perCard — so it is
   * written onto every form, which is where every reader of a word's
   * grammar looks, and taken off the answers, which are not where a fact
   * about the whole card belongs. A form added later starts from the
   * card's answer for the same reason: see blankForm's callers below.
   */
  const setCardDim = (field: string, value: string) => {
    /* A person never works like grapes, so the card is a plain noun again
       first, rather than one holding a word it has no box for. */
    const plain = field === "human" && nounKind === "collective" && !nounKindsOf(lang, value).includes("collective")
      ? changeNounKind("countable", lang, forms, cells, shelved)
      : null;
    if (plain) {
      setCells(plain.cells);
      setShelved(plain.shelved);
    }
    setForms((f) =>
      (plain ? plain.forms : f).map((form) => ({
        ...form,
        [field]: value,
        ...(Array.isArray(form.answers)
          ? { answers: form.answers.map(withoutCardDims(cardDims(lang, null))) }
          : null),
      })),
    );
  };
  /* What the card says today, read off its own word: every form carries
     the same answer, and the lead form is the one that cannot be removed. */
  const cardGrammar = (): Record<string, string> => {
    const lead = forms[0] || {};
    const out: Record<string, string> = {};
    for (const dim of cardDims(lang, null)) out[dim.field] = String(lead[dim.field] || "");
    return out;
  };

  /*
   * Take a blank out of a form, in all three of its fields at once.
   *
   * The cross on a pill, and backspace beside one. The other half of the
   * bar under each field: putting a blank in is a tap per field because a
   * teacher may want it in a different place in each of them, and taking
   * one off is one gesture because there is no such thing as taking it off
   * *somewhere*. A form and not the card, because "every field with words
   * in it leaves the same blanks" is a rule about one form's fields —
   * slotTrouble reads a form — and a second way of saying the same word
   * may leave its blanks somewhere else.
   *
   * withoutSlot is what closes the gap it leaves, as it does for every
   * other writer of a blank.
   */
  /*
   * One blank changed for another, everywhere the card has it: every
   * field of every form, and what was said about it — the tenses it asks
   * for, and which blank it agrees with or is agreed with by. What a number
   * blank's ranges are changed through; renameSlot leaves every other
   * blank as it was.
   */
  const renameBlank = (from: string, to: string) => {
    if (!from || !to || from === to) return;
    setForms((f) =>
      f.map((form) => ({
        ...form,
        ar: renameSlot(form.ar, from, to),
        en: renameSlot(form.en, from, to),
        lat: renameSlot(form.lat, from, to),
      })),
    );
    setBlankRows((was) => {
      if (!(from in was)) return was;
      const next = { ...was, [to]: was[from] };
      delete next[from];
      return next;
    });
    setBlankLinks((was) => {
      const next: Record<string, string> = {};
      for (const [slot, other] of Object.entries(was)) next[slot === from ? to : slot] = other === from ? to : other;
      return next;
    });
  };

  const dropBlank = (at: number, name: string) => {
    setForms((f) =>
      f.map((form, i) =>
        i === at
          ? {
              ...form,
              ar: withoutSlot(form.ar, name),
              en: withoutSlot(form.en, name),
              lat: withoutSlot(form.lat, name),
            }
          : form,
      ),
    );
  };

  /*
   * And the ID, which a card may have and does not need.
   *
   * It is a name for reaching *this one card* from somebody else's blank —
   * `{{colour-red}}` rather than any colour — and most cards are never
   * reached that way. A card is its words; a name for pointing at it is a
   * thing a teacher wants when they are writing the sentence that points,
   * which is usually another day.
   *
   * Every new card was made to have one, which made the commonest job on
   * the screen — write a word, save it — wait on a decision about a card
   * that did not exist yet, with a Save that stayed grey and nothing
   * saying why. The one part of this that was ever load-bearing is the
   * other half: a name that is **taken** stops a save whatever the card's
   * age, because two cards answering to one `{{x}}` is the one thing an ID
   * is for preventing. That half stands.
   */
  const refOk = !refName || refFree;
  /* What the card is short of, where it is a verb the table stands in for:
     the two things such a card is held to, each said where it is asked for
     rather than both at the foot of the table. */
  const needsName = !name.trim();
  const needsForm = standsIn && !tableCells.some(
    (c) => String(c.ar || "").trim() && meant(c),
  );
  const canSave = (standsIn ? canSaveVerb(name, tableCells, trouble, meant) : canSaveWord(main, trouble, ownForms.length === 1))
    && !needsName && refOk && !strayHoles.length && !needsExamples && !examplesWrong && !tenseExamplesWrong;

  /* Another form, named so that its own cells can point at it. No number
     override beyond the name: blankForm takes the language's declared
     default, so what a new form starts as is settled in one place. What
     the card has already said about itself comes with it, though — a
     plural of the word is as much a person as the word is, and a form
     starting on the default would be the card disagreeing with itself
     about something it was never asked twice. */
  const addForm = () =>
    setForms((f) => f.concat([{ ...blankForm(), ...cardGrammar(), id: formName(f) }]));
  /* A second form usually differs from the first in a field or two, so it
     starts from the one in hand rather than empty, directly beneath its
     source. A name of its own, no recordings and no table: the copy is a
     different word, so the original's audio and the pronouns on its end
     would both be wrong for it. */
  const duplicateForm = (i: number) =>
    setForms((x) =>
      x
        .slice(0, i + 1)
        /* Its pictures come with it — a picture of a cup is a picture of
           cups — where its recordings, which say one word, do not. */
        .concat([{ ...x[i], id: formName(x), clips: [], slowClips: [] }])
        .concat(x.slice(i + 1)),
    );
  /* And the table it carried goes with it. A cell whose form has gone is a
     word with a pronoun on the end of nothing: it would be saved, drilled,
     and never opened, because what it waits on no longer exists. */
  const removeForm = (i: number) => {
    const gone = forms[i];
    setForms((x) => x.filter((_, j) => j !== i));
    if (gone && gone.id) setCells((x) => x.filter((c) => String(c.of || "") !== gone.id));
  };

  /* Which parts of this card can be asked about, and which are — see
     askParts. Read off the draft, so a form typed into a moment ago is
     listed and an empty table is not. */
  const parts = askParts({ forms, cells, spec: shownSpec });
  /*
   * Switching one of them off, or back on — either question, one path.
   *
   * The answer goes on the forms the part covers, because that is where
   * everything reads it. A part is the editor's word for a group of forms
   * and nothing more; storing the grouping as well would be a second
   * answer to what a card is made of, which is the thing this codebase
   * keeps having to remove.
   *
   * `which` names the question being answered; the other one is read off
   * the form as it stands, so answering one never silently changes the
   * other — which is exactly what an absent `lend` beside a switched-off
   * `ask` would do. setPartFlags is where that is settled.
   *
   * Two parts cover more than they appear to. Where a language cites a
   * cell of the table, the card's own word *is* that cell — one word in
   * two places — so both carry the answer and cannot come apart. And a
   * form's table of pronouns follows the form off: those wait on the word
   * they are on the end of being known, so under a form nobody is asked
   * about they could never open, and a tick that does nothing is worse
   * than no tick. Not back on with it, though: what is asked about is the
   * teacher's to say, and a table that switched itself on would be the app
   * answering for them.
   *
   * The cascade is the *asked* question's alone. Lending waits on
   * nothing: a form nobody is taught can still be the word a frame is
   * met with, which is what a value card is.
   */
  const setPart = (id: string, which: "ask" | "lend", on: boolean) => {
    const set = (f: Record<string, any>) =>
      which === "ask"
        ? setPartFlags(f, on, partLends(f))
        : setPartFlags(f, partAsked(f), on);
    /* Only the table on screen. The other one is being held aside whole,
       and is saved by nobody until it is the one being looked at. */
    const inShown = (c: Record<string, any>) =>
      !!shownSpec && rowIdsOf(shownSpec).has(String(c.row || ""));
    const isCited = (c: Record<string, any>) =>
      !!cite && c.row === cite.row && c.col === cite.col;
    /* A table, whichever form it hangs off — the card's own word where
       the id names none. Every cell but the one that is the card's own
       word, which is the line about the word. */
    if (id.startsWith("table:")) {
      const of = id.slice("table:".length);
      setCells((x) =>
        x.map((c) => (inShown(c) && !isCited(c) && String(c.of || "") === of ? set(c) : c)),
      );
      return;
    }
    const i = Number(id.slice("form:".length));
    const mine = i === 0 ? "" : String((forms[i] || {}).id || "");
    setForms((x) => x.map((f, j) => (j === i ? set(f) : f)));
    setCells((x) =>
      x.map((c) => {
        if (!inShown(c)) return c;
        if (i === 0 && isCited(c)) return set(c);
        /* A table whose cells wait on the word follows the word off: under
           a form nobody is asked about they could never open. */
        if (which === "ask" && !on && waitsOnWord(shownSpec) && String(c.of || "") === mine) {
          return setPartFlags(c, false, partLends(c));
        }
        return c;
      }),
    );
  };
  const setAskPart = (id: string, on: boolean) => {
    setSaid(true);
    setPart(id, "ask", on);
  };
  const setLendPart = (id: string, on: boolean) => {
    setSaid(true);
    setPart(id, "lend", on);
  };

  return {
    addForm,
    duplicateForm,
    removeForm,
    setCardDim,
    cardGrammar,
    /* A noun's boxes — see nounBoxes — and what is in them. */
    nounLayout,
    nounBoxList,
    nounPlaced,
    nounGender: nounGenderOf(forms),
    setNounGender,
    nounKind,
    nounKinds: nounKindsOf(lang, String((forms[0] || {}).human || "")),
    setNounKind,
    moveToGeneral,
    setBoxGender,
    /* How many written forms the choice is holding back. */
    shelvedForms: shelved.forms.length,
    emptyBox,
    fillBox,
    drillsTranslit,
    forms,
    setForms,
    cells,
    setCells,
    mintCell,
    category,
    tableMissing,
    setCategory,
    table,
    shownSpec,
    perForm,
    cite,
    storedForms,
    categoryOffer,
    categorySaid,
    /* This language's pronouns, by the verb column each is — so a verb's
       table can put the word for "I" under its I column rather than leave
       the teacher to remember which goes with which. From the Pronouns
       screen's cards. */
    pronounWords: Object.fromEntries(
      (allCards || [])
        .filter((c) => c && c.lang === lang.id && (c as any).person)
        .map((c) => [String((c as any).person), String((formsOf(c)[0] || {}).ar || "")])
        .filter(([, w]) => w),
    ) as Record<string, string>,
    /* Which verb column the card is, by the column's own name, where it is
       a pronoun the Pronouns screen wrote — "I", "she". Empty otherwise. */
    pronounOf: (() => {
      const id = String((card && (card as any).person) || "");
      if (!id) return "";
      const found = personsOf(verbOf(lang)).find((p) => p.id === id);
      return found ? found.label : id;
    })(),
    aside,
    saidTo,
    setSaidTo,
    marksNotNeeded: noMarksSaid && worded && !!lang.marks && !!String((main || {}).ar || "").trim() && !hasMarks(String((main || {}).ar || ""), lang),
    setMarksNotNeeded,
    chooseCategory,
    standsIn,
    needsName,
    needsForm,
    recordingCell,
    setRecordingCell,
    cellHere,
    note,
    name,
    setName,
    examples,
    setExamples,
    exampleRow,
    exampleForms,
    exampleReads,
    writtenExamples,
    writtenTenseExamples,
    tenseExamples: {
      rows: tenseRows,
      drafts: tenseDrafts,
      reads: tenseReads,
      onChange: setTenseDrafts,
      cellsOf: tenseCellsOf,
      pronouns: pronounsSaid,
      offers: exampleBlanks(blankOffer),
      behindOf: (name: string) => behind.get(name) || 0,
    } as TenseExampleWiring,
    needsExamples,
    fills,
    setFills,
    canLend,
    addFill,
    dropFill,
    fillsOffer,
    defaultTags,
    refsTaken,
    ownFills,
    ref,
    setRef,
    refName,
    refHeld,
    refFree,
    refOpen,
    openRef,
    shutRef,
    savedRef,
    nameHeld,
    renameFill,
    asking,
    answerAsk,
    dropAsk,
    spread,
    stripped,
    dropping,
    askStrip,
    answerStrip,
    dropStrip,
    uses,
    setUses,
    main,
    holes,
    /* Whether the teacher has called this a sentence, which is the one
       answer to what may have a blank in it and what may not. The shape is
       the shell's state; every block below reads it from here so that none
       of them works it out again. */
    sentence: shape === "sentence",
    strayHoles,
    ownForms,
    tableCells,
    keptFrames,
    trouble,
    blanksAround,
    blankOffer,
    behindOf: (name: string) => behind.get(name) || 0,
    renameBlank,
    dropBlank,
    combos,
    starved,
    starvedWhy,
    fillers,
    /* And the collection the fillers came from, for the block that draws
       the sentences themselves once somebody asks to see them. */
    pool: allCards || [],
    /* Which tenses each blank asks its verbs for, which blanks there is
       anything to ask about, and how one of them is answered. */
    blankRows,
    setBlankRow,
    tensed,
    /* And which blank each one agrees with, where the teacher linked it. */
    blankLinks,
    setBlankLink,
    agreeing,
    /* And whose wish a verb blank's `{{verb-to}}` reads against. */
    blankWish,
    setBlankWishFor,
    /* And whether a blank's words carry a pronoun on the end, where some
       word in it has those forms — see endsBehind and setBlankEnds. */
    endsBehind,
    setBlankEnds,
    canSave,
    setForm,
    parts,
    setAskPart,
    setLendPart,
  };
}

/** The scene: what kind it is, who is in it, what is said, and whose
    part it is — and, where a line was picked from a sentence card, that
    sentence as it is now. */
export function useSceneDraft({ card, allCards = [] }: { card: Card | null; allCards?: Card[] }) {
  /* A conversation or a text. Asked of a new scene, because the app has no
     opinion about which; a scene that exists answers for itself, and every
     scene written before texts is a conversation. */
  const [sceneKind, setSceneKind] = useState<SceneKind | null>(card ? sceneKindOf(card) : null);
  /* A text's song (0.843), as the card stores it, or none. */
  const [song, setSong] = useState<Song | null>(() => {
    const s = card ? songOf(card) : null;
    return s ? songField(s.clip, s.name, s.secs) : null;
  });
  /* ---- a conversation, where the card is one ----
     Two people and two empty turns to begin with: an empty scene with an
     "add a line" button is a form that has to be assembled before it can
     be filled in.

     Nobody's part to begin with, either. Naming one is a real decision — a
     scene where only one side is worth producing — and most are not that;
     asking for it before the second line is written is asking a question
     the teacher has no reason to have an answer to yet. Left open, the
     question takes the parts in turn. */
  const [speakers, setSpeakers] = useState(() =>
    card && (card.speakers || []).length ? (card.speakers || []).slice() : ["A", "B"]
  );
  const [you, setYou] = useState<number | null>(card ? namedPart(card) : null);
  const [lines, setLines] = useState(() => {
    /* Each turn named on the way in, the way a form is — and one written
       before turns had names is given one here, which changes nothing a
       student has done: an unrecognised name folds back to its position.
       See foldForms in shared.tsx. */
    const out: Record<string, any>[] = [];
    /* A line picked from a sentence card is read from that card as it is
       now, so the teacher sees what a student will — and one whose sentence
       has gone is kept as its last words, typed into the scene, and says
       so. The server makes the same two decisions on the next save. */
    const sources = new Map(allCards.map((c) => [String(c.id), c]));
    for (const l of card ? card.lines || [] : []) {
      let line: Record<string, any> = { ...blankLine(out), ...l, id: String(l.id || "") || formName(out) };
      const from = pickedFrom(line);
      if (from) {
        const source = sources.get(from);
        if (source && !isDialog(source) && isSentence(source)) line = pickedLine(line, source);
        else if (allCards.length) {
          const { from: _gone, ...typed } = line;
          line = { ...typed, lost: true };
        }
      }
      out.push(line);
    }
    if (out.length) return out;
    const first = blankLine();
    return [{ ...first, who: 0 }, { ...blankLine([first]), who: 1 }];
  });
  /* A scene's name is the card's own English: a conversation has no word
     of its own to put there. A scene has no setting any more — see the
     save, which clears one an older card still holds. */
  const [title, setTitle] = useState(String((card && leadOf(card).en) || ""));
  const [recordingLine, setRecordingLine] = useState<number | null>(null);
  /* A line whose words change loses the words it hid (0.841): they were
     places in the old words. */
  const setLine: (i: number, next: any) => void = (i, next) => setLines((x) => x.map((l, j) => {
    if (j !== i) return l;
    if (next && Array.isArray(next.holes) && String(next.ar || "") !== String(l.ar || "")) {
      const { holes: _gone, ...rest } = next;
      return rest;
    }
    return next;
  }));
  const written = writtenLines(lines);
  /* Which side of the page a turn is written on, as the class that puts it
     there — empty for a scene of three or four, which stays a list. Asked
     of the draft rather than of the stored card, so the sides are the ones
     the teacher is looking at. */
  const turnSide = (who?: number) => {
    const side = sideOf({ lines, speakers }, who || 0);
    return side === null ? "" : ` side${side}`;
  };

  const text = sceneKind === TEXT;
  const canSave = !!sceneKind && canSaveScene(title, written, text);

  /* Whoever did not speak last — which is what a conversation does on its
     own. Nobody, in a text. */
  const nextWho = (x: Record<string, any>[]) =>
    !text && x.length && speakers.length > 1 ? ((Number(x[x.length - 1].who) || 0) + 1) % speakers.length : 0;

  /* Another turn, said by whoever did not speak last. */
  const addLine = () => setLines((x) => x.concat([{ ...blankLine(x), who: nextWho(x) }]));
  const removeLine = (i: number) => setLines((x) => x.filter((_, j) => j !== i));

  /*
   * A sentence card, as the next line.
   *
   * Into the first line nobody has written anything in, where there is one
   * — a new scene opens with two, and picking a sentence should not leave
   * them standing empty above it — and on the end otherwise. It keeps that
   * line's name and speaker, which are the scene's.
   */
  const pickSentence = (source: Card) =>
    setLines((x) => {
      const empty = x.findIndex(
        (l) => !pickedFrom(l) && !String(l.ar || "").trim() && !String(l.en || "").trim() && !String(l.lat || "").trim(),
      );
      const base = empty >= 0 ? x[empty] : { ...blankLine(x), who: nextWho(x) };
      const { lost: _lost, ...kept } = base;
      const line = pickedLine({ ...kept, from: String(source.id) }, source);
      return empty >= 0 ? x.map((l, j) => (j === empty ? line : l)) : x.concat([line]);
    });

  /* A picked line turned into a typed one, with the sentence's words as
     they stand, for a scene that wants to say it differently. */
  const unpick = (i: number) =>
    setLines((x) =>
      x.map((l, j) => {
        if (j !== i) return l;
        const { from: _from, ...typed } = l;
        return typed;
      }),
    );

  /* Which member of the cast a blank of a line plays. */
  const castBlank = (i: number, slot: string, member: string) =>
    setLines((x) => x.map((l, j) => (j === i ? recast(l, slot, member) : l)));

  return {
    sceneKind,
    setSceneKind,
    song,
    setSong,
    text,
    pickSentence,
    unpick,
    castBlank,
    addLine,
    removeLine,
    speakers,
    setSpeakers,
    you,
    setYou,
    lines,
    setLines,
    title,
    setTitle,
    recordingLine,
    setRecordingLine,
    setLine,
    written,
    turnSide,
    canSave,
  };
}

/* ------------------------------------------------------------------
   The blocks

   The editor's screen, cut at the rules it already had: each block is one
   of the framed sections a teacher sees, drawn from the draft and nothing
   else. The four editors below are lists of these.
   ------------------------------------------------------------------ */

/** What the hooks above hand out, which is what every block reads. */
export type WordDraft = ReturnType<typeof useWordDraft>;
export type SceneDraft = ReturnType<typeof useSceneDraft>;

/*
 * What kind of card this is — the first thing about it, and for a new one
 * the first decision — then what a word lays its forms out in, and which
 * decks it goes in. The one block every editor shares, drawn by the shell.
 */
/*
 * What kind of word this is: a list to choose from, and then the answer.
 *
 * The list is the language's own — noun, verb, adjective, name — and every
 * answer carries a line saying what it means, which is why it is a list of
 * rows rather than a track of segments. It was a column of those rows
 * standing open on the screen, which is right while the question is being
 * answered and wrong every other time: on most cards it is answered once
 * and then read, and five rows of radio buttons above the word itself is
 * five rows of a decision nobody is making, in the way of the fields they
 * came to fill in.
 *
 * So it is a drop-down. Answered, it shuts to the answer with a pencil on
 * the end — the same row the card's ID wears, because it is the same
 * state: a thing decided once, read often, and changed on purpose rather
 * than by a stray tap. Unanswered, it is the button that opens the list,
 * and says so.
 *
 * Which answers the list holds is categoryOffers, and where it holds none
 * this draws nothing: a card whose table only one kind lays out is not
 * asked a question with one answer.
 */
/* What answering it gets you, said before it is answered: the answer
   decides which fields, which forms and which table the card is laid out
   with, and none of that is guessable from the list of words. */
const SUBTYPE_LEDE = "Noun, verb, adjective… Choosing one adds the right boxes for its forms.";

function WordKind({ word }: { word: WordDraft }) {
  const { category, chooseCategory, categoryOffer, categorySaid, pronounOf } = word;
  /* The answer, even where it is no longer one of the answers offered: a
     retired kind is still what the card is until somebody changes it. */
  const said = categoryOffer.find((c) => c.value === category) || categorySaid || null;
  const retired = !!(categorySaid && categorySaid.retired);
  /*
   * Where there is nothing to choose between, the answer is shown and not
   * asked.
   *
   * A saved card whose table only one kind of word lays out — a verb, in
   * every pack today — is offered no list, because offering a kind that
   * lays out another table is offering to throw the table away and a list
   * of one is not a question. This section used to disappear with the
   * list, so a teacher opening a verb they had saved was shown no answer
   * to *what kind of word is this* at all, and the card's plainest fact
   * went missing from the one screen that knows it.
   *
   * So it reads the way the kind of card above it reads when it is
   * settled: the answer, with a padlock where the pencil would be. What
   * would unlock it is emptying the table. A verb no longer spells that
   * out at the foot of the block (see storedHelp); other tables still do.
   *
   * Nothing at all only where there is nothing to say: a conversation and
   * a sentence are not kinds of word, and a card whose language declares
   * no kinds has never been asked.
   */
  if (!categoryOffer.length) {
    if (!categorySaid) return null;
    return (
      <div className="at-field at-mt3">
        <label className="at-label">What kind of word this is</label>
        <p className="at-fieldlede">
          The kind of word cannot be changed while the card carries its table.
        </p>
        <div className="at-shutrow">
          <Icon name="tune" />
          <span className="at-shutname" data-el="kind-line">{categorySaid.label}</span>
          <span className="at-shutlock" aria-hidden="true">
            <Icon name="lock" />
          </span>
        </div>
      </div>
    );
  }
  /* A pronoun the Pronouns screen wrote: which person it is was settled
     there, and changing its kind here would leave a card that says it is
     "I" and is a noun. So it is shown and not asked, the way a table
     locks its subtype. */
  if (pronounOf) {
    return (
      <div className="at-field at-mt3">
        <label className="at-label">What kind of word this is</label>
        <p className="at-fieldlede">
          Written on the Pronouns screen, as the word for &ldquo;{pronounOf}&rdquo;.
        </p>
        <div className="at-shutrow">
          <Icon name="tune" />
          <span className="at-shutname" data-el="kind-line">Pronoun · {pronounOf}</span>
          <span className="at-shutlock" aria-hidden="true">
            <Icon name="lock" />
          </span>
        </div>
      </div>
    );
  }
  /* Shut is the state an answered question sits in, and the pencil is the
     way back into it — so the list is on screen only while it is being
     read, and the answer is on screen the rest of the time. ChoiceSwitch
     is that shape, shared with the Build a session screen's mode. */
  return (
    <ChoiceSwitch
      ask="What kind of word this is"
      label="What kind of word this is"
      lede={SUBTYPE_LEDE}
      icon="tune"
      name="card-category"
      options={categoryOffer}
      value={category}
      said={said ? <span data-el="kind-line">{said.label}</span> : undefined}
      changeLabel="Change what kind of word this is"
      onChange={chooseCategory}
    >
      {/* A kind no longer offered: the card keeps working as it is, and
          this is the nudge to move it across when there is a moment. */}
      {said && retired && (
        <Help>
          {category === "name"
            ? "Name is no longer offered for new cards. When you can, choose Person or Place instead."
            : category === "pronoun"
              ? "Pronoun is no longer offered for new cards. Pronouns are now written once for the language, on the Pronouns screen beside Numbers in Cards."
              : `${said.label} is no longer offered for new cards. When you can, choose another kind.`}
        </Help>
      )}
    </ChoiceSwitch>
  );
}

/*
 * What is true of the word itself, under the answer that decides whether
 * it is asked at all.
 *
 * Whether a noun is a person or a thing is not a fact about one of its
 * spellings, or about its singular as against its plural: it is one fact
 * about the card, and what it decides is what agrees with it — in Arabic a
 * plural of things takes the feminine singular adjective and a plural of
 * people the plural. It was asked of every accepted answer of every form,
 * which is a card invited to disagree with itself about something it
 * cannot disagree about, and asked where nobody would look for it.
 *
 * Here, because here is where the question it follows from was answered: a
 * noun is asked, and nothing else is. Which axes those are is the
 * language's to say — see perCard — so nothing here names one.
 *
 * Silent until the kind of word is settled, where the language has kinds
 * to offer: the axes are read off that answer, so asking before it is
 * given would be asking on the strength of the whole pack's list.
 */
function WordGrammar({ lang, word, bare = false }: { lang: Lang; word: WordDraft; bare?: boolean }) {
  const { category, categoryOffer, cardGrammar, setCardDim, nounLayout, nounGender, setNounGender } = word;
  const dims = cardDims(lang, category);
  if (!dims.length || (categoryOffer.length && !category)) return null;
  /*
   * And a thing's gender, beside whether it is one.
   *
   * A noun with one gender has it for the whole word — كتاب is masculine,
   * and so is كتب — so it is asked here, once, rather than of each box. A
   * person or an animal is not asked it at all: its two sides are its
   * gender. Never required. A teacher who does not know can leave it, and
   * the word is kept out of the sentences and counting questions that
   * would have had to guess.
   */
  const genderDim = nounLayout === "single"
    ? answerDims(lang, category).find((d) => d.field === "gender") || null
    : null;
  if (genderDim) {
    return (
      <Field label={bare ? undefined : `${categoryLabel(lang, category) || "Word"} property`} className={bare ? "" : "at-mt3"}>
        <GrammarToggles
          dims={[...dims, { ...genderDim, required: false }]}
          values={{ ...cardGrammar(), gender: nounGender }}
          onPick={(field, value) => (field === "gender" ? setNounGender(value) : setCardDim(field, value))}
        />
        <Help>
          {dims[0] && dims[0].help ? `${dims[0].help} ` : ""}
          Leave the gender unset if you don&apos;t know it: the word is then left out of
          sentences and counting questions that need it.
        </Help>
      </Field>
    );
  }
  /* Named for the kind of word it is about, because that is what decides
     which axes these are — and where there is only one of them, the field's
     own name is the question, so the axis does not say it again over a row
     of two radios. A language declaring two gets its names back. */
  const only = dims.length === 1 ? dims[0] : null;
  return (
    <Field
      label={bare ? undefined : `${categoryLabel(lang, category) || "Word"} property`}
      lede={only ? only.help : ""}
      className={bare ? "" : "at-mt3"}
    >
      <GrammarToggles dims={dims} values={cardGrammar()} onPick={setCardDim} bare={!!only} />
      {only ? null : (
        <Help>
          True of the whole card, its other forms included. It is what the
          words beside it agree with.
        </Help>
      )}
    </Field>
  );
}

/*
 * What is true of the whole word, as an answered field (0.776, the owner's
 * 4a): its label over a box holding what is chosen — "thing · masculine" —
 * with the pencil that opens WordGrammar in place and the tick that shuts
 * it, the way a card's ID opens and shuts. Open on a new card, whose word
 * has to be described before its forms make sense; shut on a saved one.
 * Opening and shutting it is not a change to the card.
 */
function WordGrammarRow({ lang, word, startOpen }: { lang: Lang; word: WordDraft; startOpen: boolean }) {
  const [open, setOpen] = useState(startOpen);
  const { category, categoryOffer } = word;
  if (!cardDims(lang, category).length || (categoryOffer.length && !category)) return null;
  const label = `${categoryLabel(lang, category) || "Word"} property`;
  const said = grammarParts(lang, word).join(" · ");
  if (open) {
    return (
      <div className="at-field at-mt3" data-el="word-grammar">
        <div className="at-descrow">
          <label className="at-label">{label}</label>
          <IconButton icon="check" label={`Done with the ${label.toLowerCase()}`} aria-expanded="true" data-el="grammar-toggle" onClick={() => setOpen(false)} />
        </div>
        <WordGrammar lang={lang} word={word} bare />
      </div>
    );
  }
  return (
    <div className="at-field at-mt3" data-el="word-grammar">
      <label className="at-label">{label}</label>
      <div className="at-shutrow">
        <Icon name="tune" />
        <span className="at-shutname">
          {said ? <span data-el="kind-line">{said}</span> : <i className="at-readoff">Not set</i>}
        </span>
        <IconButton icon="edit" label={`Change the ${label.toLowerCase()}`} aria-expanded="false" data-el="grammar-toggle" onClick={() => setOpen(true)} />
      </div>
    </div>
  );
}

/*
 * What kind of scene this is: a conversation, or a text.
 *
 * Asked the way a word's subtype is — a list with a line under each answer,
 * shut to the answer once it is given, with the pencil that opens it again
 * — because it is the same sort of question: one fact about the whole
 * card, which decides what else the card is asked.
 *
 * Unlike the kind of card above it, it can be changed. A scene is lines in
 * order either way and every line keeps what the student has learnt; what
 * changes is which questions it is asked. Turning a conversation into a
 * text drops its speakers and the student's part, and says so.
 */
const SCENE_KINDS: { value: SceneKind; label: string; note: string }[] = [
  {
    value: CONVERSATION,
    label: "Conversation",
    note: "People taking turns. Each line has a speaker, and the student is asked to choose the reply and to put the scene back in order as well as to read it.",
  },
  {
    value: TEXT,
    label: "Text",
    note: "Prose nobody speaks: a short story, a description, a message. It is read as one paragraph and asked as a whole.",
  },
];

function SceneKindField({ talk, card }: { talk: SceneDraft; card: Card | null }) {
  const [open, setOpen] = useState(false);
  const said = SCENE_KINDS.find((k) => k.value === talk.sceneKind) || null;
  const lede = "A conversation has speakers and more to ask; a text is read as a whole.";
  const sheet = open ? (
    <PickSheet title="Conversation or text" lede={lede} className="at-kindsheet" onClose={() => setOpen(false)}>
      <RadioGroup
        quiet
        label="Conversation or text"
        name="scene-kind"
        options={SCENE_KINDS}
        value={talk.sceneKind}
        onChange={(v) => {
          talk.setSceneKind(v);
          setOpen(false);
        }}
      />
    </PickSheet>
  ) : null;
  /* What turning a saved conversation into a text costs, said while it can
     still be undone by choosing again. */
  const dropping = !!card && isDialog(card) && !isText(card) && talk.sceneKind === TEXT;
  if (said) {
    return (
      <div className="at-field at-mt3">
        <label className="at-label">Conversation or text<Req /></label>
        <p className="at-fieldlede">{lede}</p>
        <div className="at-shutrow">
          <Icon name="tune" />
          <span className="at-shutname" data-el="kind-line">{said.label}</span>
          <IconButton icon="edit" label="Change what kind of scene this is" onClick={() => setOpen(true)} />
        </div>
        {dropping && (
          <Help>
            Saved as a text, it loses its speakers and whose part the student plays. Every line
            keeps what students have learnt.
          </Help>
        )}
        {sheet}
      </div>
    );
  }
  return (
    <div className="at-field at-mt3">
      <label className="at-label">Conversation or text<Req /></label>
      <p className="at-fieldlede">{lede}</p>
      <div className="at-chooser">
        <button
          className="at-choosebtn"
          aria-expanded={open}
          aria-label="Conversation or text. Not set. Choose one."
          onClick={() => setOpen(true)}
        >
          <Icon name="tune" size={16} />
          <span className="at-choosemark">Choose</span>
          <Icon name="chevronDown" size={16} />
        </button>
      </div>
      {sheet}
    </div>
  );
}

function KindBlock({ card, lang, scene, shape, word, talk, typeLocked, onPick, dropsWord }: {
  card: Card | null;
  lang: Lang;
  scene: boolean;
  shape: CardShape;
  word: WordDraft;
  talk: SceneDraft;
  /** Whether the type is settled: from the first save, as it always was. */
  typeLocked: boolean;
  onPick: (shape: CardShape) => void;
  /** Whether the word written on the Basic tab is dropped by the type
      chosen here, if the card is saved this way. */
  dropsWord: boolean;
}) {
  const { aside, storedForms } = word;
  const locked = useContext(Locked);
  /* Read, what the card is is the grey line in the word's box at the top
     (0.760, the owner's 9a), so nothing here. */
  if (locked) return null;
  /* Which answer says what the card is, for the tests' reading of it: the
     type, unless a kind of word or of conversation says more. */
  const namesIt = shape === "sentence" || (shape === "word" && !word.category && !word.categorySaid && !word.pronounOf);
  /* Each question as the answered field it is (0.776, the owner's 4a):
     its label over a box holding the answer, with a padlock where it is
     settled and a pencil where it can still be changed — the way the kind
     of word, a conversation's kind and a card's ID were already shown.
     This replaced the one line with Change beside it (0.757), which read
     as a heading with nothing under it. */
  return (
    <div className="at-formblock" data-el="card-kind">
        {/* What kind of card it is. Asked here now rather than before the
            screen opens: a quick card is a word, and only a teacher building
            an advanced card is asked. Free until the first save, then a fact
            with a padlock on it — a card is what a student's record of it
            hangs on. */}
        {typeLocked ? (
          <Field label="What type of card" lede="The type of card cannot be changed">
            <div className="at-shutrow">
              <Icon name="cards" />
              <span className="at-shutname" data-el={namesIt ? "kind-line" : undefined}>{shapeLabel(shape)}</span>
              <span className="at-shutlock" aria-hidden="true">
                <Icon name="lock" />
              </span>
            </div>
          </Field>
        ) : (
          <div className="at-field">
            <RadioGroup
              label="What type of card"
              name="card-type"
              /* Each kind with its picture before its name (0.740). */
              options={shapeChoices().map((c) => ({
                ...c,
                label: <span className="at-shapename"><Icon name={c.icon} size={18} />{c.label}</span>,
              }))}
              value={shape}
              onChange={onPick}
            />
            <p className="at-fieldlede">It cannot be changed once the card is saved.</p>
          </div>
        )}

        {/* ---- and what kind of word it is ----

            Noun, verb, adjective, name — the language's own list. It is
            the one thing about a card no amount of reading the script
            will tell you. What follows from it is the table; nothing is
            stored saying "verb", so the answer only decides what the
            teacher is shown. A conversation's subtype is whether it is a
            text. */}
        {scene ? <SceneKindField talk={talk} card={card} /> : <WordKind word={word} />}
        {/* And what follows from the answer that is about the word rather
            than about its forms — see WordGrammar. */}
        {shape === "word" && <WordGrammarRow lang={lang} word={word} startOpen={!typeLocked} />}
        {/* And where it cannot be asked, because the card already has
            one: the table is the content, so offering the change would
            be offering to throw it away. */}
        {!scene && storedForms && storedHelp(specOf(lang, storedForms)) && (
          <Help className="at-mt3">{storedHelp(specOf(lang, storedForms))}</Help>
        )}
      {/* What saving it this way would drop, said whether or not the
          choices are open, while it can still be undone. */}
      {!locked && dropsWord && (
        <p className="at-formneed unmet">
          The word from the Basic tab is dropped when the card is saved this way. Choose{" "}
          {shapeLabel("word")} to keep it.
        </p>
      )}
      {/* A table put aside is not thrown away until the card is saved, and
          saying so is the only warning there is. */}
      {!locked && aside > 0 && (
        <p className="at-formneed unmet">
          {word.shownSpec ? "Its other table is" : "Its table is"} put aside —{" "}
          {plural(aside, "box", "boxes")} filled in. Saving it this way drops them.
        </p>
      )}
    </div>
  );
}

/*
 * What a card is, as one line (0.757): the labels of what is chosen, the
 * same the controls show, joined by " · " — "Noun · thing · masculine",
 * "Verb", "Sentence", "Conversation". Whatever is left unset is left out.
 */
function kindLine(lang: Lang, shape: CardShape, word: WordDraft, talk: SceneDraft): string {
  if (shape === "scene") {
    const kind = SCENE_KINDS.find((k) => k.value === talk.sceneKind);
    return kind ? kind.label : shapeLabel("scene");
  }
  if (shape === "sentence") return shapeLabel("sentence");
  const { category, categoryOffer, categorySaid, pronounOf } = word;
  const said = categoryOffer.find((c) => c.value === category) || categorySaid || null;
  return [pronounOf ? `Pronoun · ${pronounOf}` : categoryLabel(lang, category) || (said ? said.label : shapeLabel("word"))]
    .concat(grammarParts(lang, word)).join(" · ");
}

/* What is chosen of the whole word's grammar, as the labels the toggles
   show — ["thing", "masculine"]. Nothing until the kind of word is
   settled, as WordGrammar asks nothing until then. */
function grammarParts(lang: Lang, word: WordDraft): string[] {
  const { category, categoryOffer, cardGrammar, nounLayout, nounGender } = word;
  const parts: string[] = [];
  if (!(categoryOffer.length && !category)) {
    const plain = (label: string) => String(label || "").replace(/^an? /i, "");
    const values: Record<string, any> = cardGrammar();
    const dims = cardDims(lang, category).concat(
      nounLayout === "single" ? answerDims(lang, category).filter((d) => d.field === "gender") : [],
    );
    for (const dim of dims) {
      const value = dim.field === "gender" && nounLayout === "single" ? nounGender : values[dim.field];
      const found = dim.options.find(([v]) => v === String(value || ""));
      if (found) parts.push(plain(found[1]));
    }
  }
  return parts;
}

/*
 * The Basic tab: the card's name, whether it is an advanced card, the word
 * itself where it is not, and its decks.
 *
 * The word is the first form of the card, written in exactly the fields
 * the Content tab writes it in — so ticking the box carries it over
 * without anything to copy: it is the same form.
 */
/*
 * The card itself, drawn at the top of a card being read (0.732, the
 * owner's 4a): its word large, how it is said, what it means, and its
 * Export behind three dots in the corner. Only while the editor is
 * locked; the fields under it are the same editor held still.
 */
function CardHero({ lang, word, talk, scene, shape, alone, allCards }: {
  lang: Lang;
  allCards: Card[];
  word: WordDraft;
  talk: SceneDraft;
  scene: boolean;
  shape: CardShape;
  /** Whether the card's word stands alone, with no forms table under it,
      so the grammar a row of that table would have said is said here. */
  alone: boolean;
}) {
  const form = (word.forms[0] || {}) as Record<string, any>;
  /* One accepted answer of each kind, as a card's tile shows it. */
  const lead = firstOfEach(form);
  const name = scene ? talk.title : word.name;
  const sentence = shape === "sentence";
  const face = scene || sentence ? "" : lead.ar;
  /* The others, on the same line as the first and lighter (0.761, the
     owner's 16): further spellings beside the word, their sayings beside
     its saying, further meanings beside its meaning. */
  const answers = scene || sentence ? [] : answersOf(form, answerFields());
  const otherTexts = answers.slice(1).map((a) => String(a.text || "").trim()).filter(Boolean);
  const otherLats = answers.slice(1).map((a) => String(a.lat || "").trim()).filter(Boolean);
  const otherEns = scene || sentence ? [] : meaningsOf(form).slice(1).filter((e) => String(e || "").trim());
  const others = (list: string[], script = false) => list.map((t, k) => (
    <span className="at-heroalt" key={k}>
      {" · "}
      {script ? <bdi dir="auto" style={{ fontFamily: lang.fontStack }}>{t}</bdi> : t}
    </span>
  ));
  /* Its pictures and recordings, the first form's (0.760, the owner's
     11a and 12a): an answer's own recordings, or the form's where its
     answers have none — as a row of the forms table reads them. */
  const images: string[] = !scene && Array.isArray(form.images) ? form.images : [];
  const own = scene ? [] : answersOf(form, answerFields()).flatMap((a) => clipsOf(a));
  const recs = scene ? [] : own.length ? own : clipsOf(form);
  return (
    <div className="at-formblock at-cardhero" data-el="card-hero">
      {images.length ? (
        <PictureRow hashes={images} className={`at-heropics${images.length > 1 ? " several" : ""}`} picClass="at-heropic" />
      ) : null}
      {sentence ? (
        <>
          <HeroSentence lang={lang} name={name} lead={lead} />
          <Locked.Provider value><ListenerRow word={word} lang={lang} allCards={allCards} /></Locked.Provider>
        </>
      ) : face ? (
        <p className="at-cardheroword"><bdi dir="auto" style={{ fontFamily: lang.fontStack }}>{face}</bdi>{others(otherTexts, true)}</p>
      ) : (
        <p className="at-cardheroword">{name || "Untitled"}</p>
      )}
      {!scene && !sentence && (lead.lat || otherLats.length) ? <p className="at-cardherolat">{lead.lat}{others(otherLats)}</p> : null}
      {!scene && !sentence && lead.en ? <p className="at-cardheroen">{lead.en}{others(otherEns)}</p> : null}
      {/* The card's name, only where it is not just its English (0.740,
          the owner's choice): a name that repeats the meaning says
          nothing the line above has not. */}
      {!scene && !sentence && String(name || "").trim() && String(name).trim().toLowerCase() !== String(lead.en || "").trim().toLowerCase() ? (
        <p className="at-cardherolisted" data-el="listed-as">{`Listed as: ${String(name).trim()}`}</p>
      ) : null}
      <HeroKind lang={lang} shape={shape} word={word} talk={talk} form={form} alone={alone} />
      {recs.length ? (
        <div className="at-heroplay">
          <AudioPrompt compact recs={recs} />
        </div>
      ) : null}
    </div>
  );
}

/*
 * What the card is and its grammar, as one grey line under the meaning
 * (0.760, the owner's 9a) — "Noun · thing · masculine". Not on a sentence,
 * and not where all it would say is the catch-all kind. Where the word has
 * no forms table, what that table's one row said under the word is said
 * here: its grammar and what the language keeps beside it.
 */
function HeroKind({ lang, shape, word, talk, form, alone }: {
  lang: Lang;
  shape: CardShape;
  word: WordDraft;
  talk: SceneDraft;
  form: Record<string, any>;
  alone: boolean;
}) {
  if (shape === "sentence") return null;
  const line = kindLine(lang, shape, word, talk);
  const parts = line.split(" · ");
  if (shape === "word" && alone) {
    const said = new Set(parts.map((p) => p.trim().toLowerCase()));
    const first = answersOf(form, answerFields())[0] || {};
    /* In full, as the line's own words are: "singular", not "sg.". */
    const gram = answerDims(lang, word.category).flatMap((d) => {
      const value = String(first[d.field] || "");
      const found = value && value !== "na" ? d.options.find(([v]) => v === value) : null;
      return found ? [String(found[1])] : [];
    });
    const lexical = lang.lexical || null;
    const kept = lexical && String(form[lexical.key] || "").trim() ? `${lexical.label}: ${String(form[lexical.key]).trim()}` : "";
    for (const g of gram.concat(kept ? [kept] : [])) {
      const plain = g.replace(/^an? /i, "").trim();
      if (plain && !said.has(plain.toLowerCase())) {
        said.add(plain.toLowerCase());
        parts.push(plain);
      }
    }
  }
  /* The catch-all on its own, or a word whose kind is not chosen, says
     nothing worth a line. */
  if (shape === "word" && parts.length === 1 && (parts[0] === categoryLabel(lang, "other") || parts[0] === shapeLabel("word"))) return null;
  return <p className="at-herokind" data-el="kind-line">{parts.join(" · ")}</p>;
}

/*
 * A sentence with blanks, in the word's box (0.760, the owner's 4a): its
 * name as the title, then the sentence once — the script, how it is said,
 * the English — each blank drawn as the pill it is in the sentence's own
 * field, and no line drawn twice. A sentence that is only blanks says so.
 */
function HeroSentence({ lang, name, lead }: { lang: Lang; name: string; lead: { ar: string; lat: string; en: string } }) {
  const title = String(name || "").trim();
  const seen = new Set<string>(title ? [title] : []);
  const once = (text: string) => {
    const t = String(text || "").trim();
    if (!t || seen.has(t)) return "";
    seen.add(t);
    return t;
  };
  const ar = once(lead.ar);
  const lat = once(lead.lat);
  const en = once(lead.en);
  const runs = splitSlots(lead.ar);
  const blanks = runs.filter((r) => r.slot).length;
  const onlyBlanks = blanks > 0 && runs.every((r) => r.slot || !String(r.text || "").trim());
  return (
    <>
      <p className="at-herotitle">{title ? <PillText text={title} /> : "Untitled"}</p>
      {ar ? (
        <p className="at-herosentence"><bdi lang={lang.id} dir={lang.direction} style={{ fontFamily: lang.fontStack }}><PillText text={ar} /></bdi></p>
      ) : null}
      {lat ? <p className="at-cardherolat"><PillText text={lat} /></p> : null}
      {en ? <p className="at-herosentence en"><PillText text={en} /></p> : null}
      {onlyBlanks ? <p className="at-herokind">{`A sentence made of ${plural(blanks, "blank")}.`}</p> : null}
    </>
  );
}

/*
 * Words with their blanks drawn as pills, for a sentence shown rather than
 * written: the pill a sentence's own field draws (see pillNode), named the
 * same way, without the cross that takes it out.
 */
function PillText({ text }: { text: string }) {
  return (
    <>
      {splitSlots(text).map((run, i) =>
        run.slot ? (
          <span className="at-blankpill still" key={i} data-slot={run.slot}>
            <span className="at-blankpillname">{blankLabel(run.slot)}</span>
          </span>
        ) : (
          <React.Fragment key={i}>{run.text}</React.Fragment>
        ),
      )}
    </>
  );
}

function BasicBlock({ lang, scene, sentence = false, word, talk, advanced, canUntick, onAdvanced, drops, modules, chosen, onToggleModule, onSetModules, onCreateModule, onDelete, onEdit, onMarksNotNeeded, setOnly = false, made = "", part, children, afterWord }: {
  /** Under the word on a basic card: the note that it looks like a card
      already made (0.810). */
  afterWord?: Node;
  /** Read: the teacher says the card's word needs no vowel marks, saved
      at once (0.770, the owner's 1a and 3a). */
  onMarksNotNeeded?: () => void;
  /** "Made by … · last changed by …" (0.711), under the heading; empty while creating. */
  made?: string;
  /**
   * Read, which end of the card this draws (0.760, the owner's 1a and 6a):
   * "top" is what to improve and the word's own parts, "foot" its modules,
   * what is not filled in (the children) and who made it. Being edited it
   * draws everything, as it always has.
   */
  part?: "top" | "foot";
  children?: Node;
  /** A sentence card: shown bare from the start, so no word on its vowel
      marks. */
  sentence?: boolean;
  /** Turn the screen to editing, from a card being read (0.732). */
  onEdit?: () => void;
  /** In personal sets and nothing else: the advanced card is not offered,
      unless the card is one already (0.634). */
  setOnly?: boolean;
  lang: Lang;
  scene: boolean;
  word: WordDraft;
  talk: SceneDraft;
  advanced: boolean;
  /** False on a saved sentence or scene, which has no basic version. */
  canUntick: boolean;
  onAdvanced: (on: boolean) => void;
  /** What saving as a basic card would drop — see droppedByBasic. */
  drops: string[];
  modules: Module[];
  chosen: string[];
  onToggleModule: (id: string, on: boolean) => void;
  /** Every deck the card is in at once — what Done on the decks screen
      leaves ticked. */
  onSetModules: (ids: string[]) => void;
  /** Make a deck in the card's language, from the decks screen. */
  onCreateModule?: (title: string) => Promise<Module | null | undefined>;
  /** Delete the card — on a saved card being edited, at the foot. */
  onDelete?: () => void;
}) {
  /* Read, the panel for a card in no deck says so and offers nothing. */
  const locked = useContext(Locked);
  /* The decks ticked on the decks screen while it is open, and null while
     it is shut. A draft, so Cancel leaves the card's decks as they were
     (0.594). */
  const [picking, setPicking] = useState<string[] | null>(null);
  const top = !locked || part !== "foot";
  const foot = !locked || part !== "top";
  const lead = (word.forms[0] || {}) as Record<string, any>;
  /* What is left to improve, while read: the no-vowel-marks note the
     word's own box gives while editing. One amber line under the word and
     a link to write them in, with no heading (0.760, the owner's 6a). */
  const leadAr = String(lead.ar || "");
  const unmarked = locked && !!lang.marks && !sentence && !scene && !!leadAr.trim() && !hasMarks(leadAr, lang) && !word.marksNotNeeded;
  return (
    <>
    {top && unmarked && lang.marks && (
      <div className="at-formblock at-readimprove" data-el="card-to-improve">
        <p className="at-formneed unmet">
          {`No ${lang.marks.name} yet.`}
          {onEdit ? <>{" "}<Pressable className="at-linkbtn" onClick={onEdit}>{`Add ${lang.marks.name}`}</Pressable></> : null}
          {onEdit && onMarksNotNeeded ? <>{" · "}<Pressable className="at-linkbtn" data-el="marks-not-needed" onClick={onMarksNotNeeded}>{`This word doesn't have ${lang.marks.name}`}</Pressable></> : null}
        </p>
      </div>
    )}
    {picking && (
      <ModulePickScreen
        title="Add this card to…"
        modules={modules}
        chosen={picking}
        onToggle={(id, on) => setPicking((x) => (x ? (on ? x.filter((y) => y !== id) : x.concat([id])) : x))}
        onCreate={
          onCreateModule
            ? async (title) => {
                /* Made, then ticked: the deck just named is the one this
                   card was about to go in. */
                const made = await onCreateModule(title);
                if (made) setPicking((x) => (x ? x.concat([made.id]) : x));
                return made;
              }
            : undefined
        }
        newHint={`It will be a ${lang.name} deck.`}
        confirm="Done"
        onCancel={() => setPicking(null)}
        onConfirm={() => {
          onSetModules(picking);
          setPicking(null);
        }}
        empty={`No ${lang.name} modules yet. Make a deck with New deck, above.`}
      />
    )}
    {/* Read, "This card", its Export and the advanced box wait for Edit;
        the card itself is drawn above them — see CardHero (0.732, the
        owner's 4a). Its name is not drawn either since 0.740 (the
        owner's choice): the card at the top says "Listed as" where the
        name differs from its English, so the block would be an empty
        band under the card, and it goes. */}
    {locked ? null : (
    <div className="at-formblock">
      {locked ? null : (
      <div className="at-formhead">
        <span className="at-formnum">This card</span>
      </div>
      )}
      {made && !locked ? <Help>{made}</Help> : null}
      {/* ---- basic or advanced ----
          The one question between a quick card and the whole editor, first
          because the rest of the screen follows from it. Said in no more
          than its own words; only where it cannot be unticked does it say
          why. */}
      {locked ? null : setOnly && !advanced ? (
        <Help>A personal set uses a card&rsquo;s name, its photos and its recordings, so its cards are always basic.</Help>
      ) : (
      <CheckList
        options={[{
          id: "advanced",
          title: "Build an advanced card",
          /* One line saying what it is for (0.735, the owner's 8a). */
          note: canUntick
            ? "For several forms, a sentence with blanks, a verb table or a conversation."
            : "A sentence or a scene is always an advanced card.",
          disabled: !canUntick && advanced,
        }]}
        chosen={advanced ? ["advanced"] : []}
        onToggle={(_, wasOn) => onAdvanced(!wasOn)}
      />
      )}
      {/* Said while it can still be undone by ticking the box again:
          nothing is lost until the card is saved. */}
      {!advanced && drops.length > 0 && (
        <p className="at-formneed unmet">
          Saving it as a basic card drops {joinList(drops)} from the other tabs. Tick the box
          again to keep {drops.length === 1 && !/^\d/.test(drops[0]) ? "it" : "them"}.
        </p>
      )}
      {/* ---- what it is called ----
          Every card has a name, whatever its kind. */}
      <div className={locked ? "" : "at-mt5"}>
        <NameBlock word={word} talk={talk} scene={scene} />
      </div>
    </div>
    )}

    {/* ---- the word itself ----
        The card's own word, as the first form of the Content tab is
        written — the same form, so nothing is copied either way. */}
    {/* Read, a word the card at the top already says all of has no
        Content block under it; one with a recording, a picture or another
        answer keeps it, so none of that is out of sight (0.732). */}
    {/* Since 0.760 the box shows the word's pictures and recordings too, so
        all that keeps the block is a second answer or a second meaning. */}
    {top && !advanced && !(locked && heroSaysAll(lead)) && (
      <div className="at-formblock at-mt5">
        <div className="at-formhead">
          <span className="at-formnum">Content</span>
        </div>
        {/* No fold: on its own here, the word is always open to write. */}
          <FormBlock
            word={word}
            lang={lang}
            index={0}
            form={word.forms[0] || {}}
            title=""
            role=""
            canCopy={false}
            dims={[]}
            bare
          />
          {afterWord}
          {setOnly && (
            <Help className="at-mt3">In a personal set the English is optional: only how the name is spelt in English.</Help>
          )}
      </div>
    )}
    {top && !advanced && !setOnly && !scene && <DescriptionBlock word={word} lang={lang} alone />}

    {/* ---- and where it goes ---- */}
    {foot && (
    <div className="at-formblock at-mt5" data-el="card-modules">
      <div className="at-formhead">
        <span className="at-formnum">Modules this card belongs to</span>
        {locked ? null : <span className="at-formrole">Manage what modules this card belongs to.</span>}
      </div>
      {/* In no deck, the list stands in the Nudge panel's dress; built by
          hand rather than with Nudge so the list keeps its place in the
          tree — swapped for another, it would close the picker the moment
          the first deck was chosen. */}
      <div className={chosen.length ? "at-deckhold" : "at-nudge attention"}>
        {!chosen.length && (
          <span className="at-nudgeico" aria-hidden="true">
            <Icon name="folder" size={22} />
          </span>
        )}
        <div className={chosen.length ? "at-deckhold" : "at-nudgebody"}>
          {!chosen.length && (
            <p className="at-nudgetext">Not in a module yet, so no students can see it. Add it to a module to share it.</p>
          )}
          {chosen.length || !locked ? (
            <div className={chosen.length ? "at-deckhold" : "at-nudgeact"}>
              <ModuleSwitch modules={modules} chosen={chosen} onToggle={onToggleModule} onAdd={() => setPicking(chosen.slice())} />
            </div>
          ) : null}
        </div>
      </div>
    </div>
    )}

    {/* What is not filled in, one line for the whole card (0.760). */}
    {locked && foot ? children : null}
    {/* Who made it, at the foot while read (0.732). */}
    {made && locked && foot ? <div className="at-formblock at-mt5 at-readmade"><Help>{made}</Help></div> : null}

    {/* ---- and the way out of it altogether ----
        At the foot, away from everyday taps, and only while editing a
        saved card. It still asks first. */}
    {onDelete && (
      <div className="at-formblock at-mt5">
        <div className="at-formhead">
          <span className="at-formnum">Delete card</span>
        </div>
        <p className="at-dangerline">Deleting a card is permanent and cannot be undone.</p>
        <Button variant="danger" icon="delete" onClick={onDelete}>Delete card</Button>
      </div>
    )}
    </>
  );
}

/* "a, b and c". */
const joinList = (xs: string[]): string =>
  xs.length < 2 ? xs.join("") : `${xs.slice(0, -1).join(", ")} and ${xs[xs.length - 1]}`;

/* What a saved card's table makes it, in the words the table gives. A
   verb says nothing: the padlock on its subtype already says why it is
   settled, and the line spelling out what a verb is only got in the way. */
const storedHelp = (spec: VerbSpec | null): string => {
  if (!spec) return "";
  if ((spec.gate || "word") === "rows") return "";
  const name = spec.label ? spec.label[0].toUpperCase() + spec.label.slice(1) : "Its table";
  return spec.perForm
    ? `${name}: every form of the word carries a table of them, each one practised in its own right. Empty the tables and it is an ordinary word again.`
    : `${name}: the word, with a table of them beside it, each practised in its own right. Empty the table and it is a word again.`;
};

/*
 * What to call a card its own words do not name.
 *
 * Two cards are in that position and they got there the same way: what is
 * saved on them is not what they are about. A verb in a language with no
 * infinitive is saved as the cell a dictionary lists, and a sentence is
 * saved as a frame with a hole in it. One field, asked in both places,
 * because it is one question — what goes at the top of the tile — and a
 * teacher who has met it on a verb has met it here.
 *
 * Which of the two is asking decides only the wording: what a blank one
 * falls back to is the one thing the teacher needs told, and it is a
 * different sentence in each place. The editor says which it is; nothing
 * here reads the card to find out.
 *
 * A field rather than a section of its own. What a card is called is a fact
 * about the card, in the same class as what kind of card it is and what
 * kind of word — so it is asked where those are asked, under the answer it
 * follows from, and wears the same heading they do. A framed block with one
 * text box in it, standing between the card and its words, read as a stage
 * of the form rather than as the label it is.
 */
/* The red asterisk on a field that must be filled in before Save works.
   Drawn by the stylesheet, so the field's name reads the same as ever. */
const Req = () => <span className="at-reqstar" aria-hidden="true" />;

function NameBlock({ word, talk, scene }: { word: WordDraft; talk: SceneDraft; scene: boolean }) {
  /* A scene's name is its title, kept where it always was. */
  const value = scene ? talk.title : word.name;
  const set = scene ? talk.setTitle : word.setName;
  return (
    <Field
      label={<>Card name<Req /></>}
      lede="How this card is listed and searched."
    >
      <input
        className="at-input at-namefield"
        value={value}
        placeholder={scene ? (talk.text ? "Our street" : "At the door") : "saying where you live"}
        onChange={(e) => set(e.target.value)}
      />
      {/* Only while it is in the way, like every other line that unblocks
          Save on this screen: a demand standing there before anybody has
          typed reads as a telling-off for opening the screen. */}
    </Field>
  );
}

/* The table a card carries — a verb's, an adjective's — and the one line
   that unblocks Save while the whole of it is empty. */
/* A cell nobody has written yet, so an unwritten shape is still something
   ScriptAnswers can open on. Shared and never changed: writing goes
   through writeCell, which mints the real one. */
const NO_CELL: Record<string, any> = {};

/*
 * The other forms a word takes, each a section of its own.
 *
 * This took four goes. They sat under a heading of their own further down
 * the page, as though they were a second subject; then they were written
 * as full blocks, which put them where they belong and made three shapes
 * of one word take three screens; then they went short, as a name and
 * three small boxes, which read as a list but said these were something
 * less than the word above them; then the word was folded into that list,
 * which cost it a second accepted answer and its recordings.
 *
 * The answer was that the boxes were too big, not that a shape of a word
 * is a lesser thing. They are a section each now, written in exactly the
 * fields the card's own word is written in — the same component, the same
 * accepted answers, the same recording per answer — and the boxes are the
 * short ones the whole editor now uses. A feminine is a form of the word
 * in every sense the app has, and it is worth the same room.
 *
 * Which shape each section is, is the language's word for it: the column
 * labels a pack declares. Nothing here is written in the editor's voice.
 *
 * The grid stays where a grid earns its keep: a verb's persons and tenses,
 * and the pronouns on the end of every form of a word. Twenty-four cells
 * are a table; three are three forms.
 */
function AgreementFields({ word, lang }: { word: WordDraft; lang: Lang }) {
  const { shownSpec, cells, setCells, mintCell, drillsTranslit } = word;
  if (!shownSpec || shownSpec.perForm) return null;
  const rows = tensesOf(shownSpec);
  const persons = personsOf(shownSpec);
  /* A table with one row says nothing by naming it — an adjective's row is
     called "agreement", which is the table and not a fact about the cell.
     Two or more and the row is half of where a cell sits, so it is said. */
  const named = rows.length > 1;
  const at = (row: string, col: string) =>
    cells.find((c) => c.row === row && c.col === col && !String(c.of || "")) || NO_CELL;

  return (
    <>
      {rows.flatMap((row) =>
        persons.map((person) => {
          const name = person.label || person.id;
          const which = named ? `${row.label} · ${name}` : name;
          return (
            <div className="at-formblock at-formtile" key={`${row.id}|${person.id}`}>
              <FormFields
                lang={lang}
                form={at(row.id, person.id)}
                /* None. What this shape is grammatically is the column it
                   is in — that is the whole of what the table says — and
                   asking a teacher to say it again under the box would be
                   the screen asking a question it already knows. */
                dims={[]}
                of={which}
                title={cap(which)}
                drillsTranslit={drillsTranslit}
                onChange={(patch) =>
                  setCells(writeCell({ cells, of: "", mint: mintCell }, row.id, person.id, patch))
                }
              />
            </div>
          );
        }),
      )}
    </>
  );
}

/*
 * How the card is practised: one line per form, and per table, with its
 * two ticks — the first thing on the Exercises tab.
 *
 * The ticks used to sit with what they are about: folded at the foot of
 * each form, under each table of pronouns, under a verb's table. Each was
 * the same two questions asked again a screen apart, and none of them was
 * where the exercises they decide were. Gathered here they read as what
 * they are, a list of what gets practised, directly above the exercises
 * that follow from it. Each answer is still the form's own.
 *
 * `skipLead` on a verb whose table stands in for its word: that word is a
 * cell of the table, and the table's line already answers for it.
 */
function PracticeList({ word, lang, skipLead }: { word: WordDraft; lang: Lang; skipLead: boolean }) {
  const { parts, canLend, setAskPart, setLendPart } = word;
  const locked = useContext(Locked);
  const shown = parts.filter((p) => !(skipLead && p.id === "form:0"));
  if (!shown.length) return null;
  /* Read, one row per form saying in words where it comes up; the
     tick-boxes come back with Edit (0.732, the owner's 5a). */
  if (locked) {
    const where = (on: boolean, lends: boolean) =>
      on && lends ? "On its own and in sentences"
      : on ? (canLend ? "On its own only" : "On its own")
      : lends ? "In sentences only"
      : "Not practised";
    return (
      <div className="at-formblock">
        <div className="at-formhead"><span className="at-formnum">How each form is practised</span></div>
        <div className="at-practice said">
          {shown.map((part) => {
            const lends = canLend && part.lends;
            const off = !part.on && !lends;
            return (
              <div className={`at-practicerow${off ? " off" : ""}`} key={part.id}>
                <span className="at-practicename">
                  <span className="at-practicetitle">{part.title}</span>
                  <bdi
                    className={`at-practicenote${part.id.startsWith("form:") ? "" : " count"}`}
                    dir="auto"
                    style={part.id.startsWith("form:") ? { fontFamily: lang.fontStack } : undefined}
                  >
                    {part.note}
                  </bdi>
                  <span className="at-practicesaid">{where(part.on, lends)}</span>
                </span>
              </div>
            );
          })}
        </div>
      </div>
    );
  }
  return (
    <div className="at-formblock">
      <div className="at-formhead">
        <span className="at-formnum">How each form is practised</span>
        <span className="at-formrole">
          Choose where each form comes up in practice.
          {canLend ? " " + LEND_LEDE : null}
        </span>
      </div>
      <div className={`at-practice${canLend ? " lends" : ""}`} role="table" aria-label="How each form is practised">
        <div className="at-practicerow head" role="row">
          <span role="columnheader">Form</span>
          <span role="columnheader">On its own</span>
          {canLend && <span role="columnheader">In sentences</span>}
        </div>
        {shown.map((part) => {
          const off = !part.on && !(canLend && part.lends);
          return (
            <div className={`at-practicerow${off ? " off" : ""}`} role="row" key={part.id}>
              <span className="at-practicename" role="cell">
                <span className="at-practicetitle">{part.title}</span>
                {/* A form's own words, or how much of a table is written. */}
                <bdi
                  className={`at-practicenote${part.id.startsWith("form:") ? "" : " count"}`}
                  dir="auto"
                  style={part.id.startsWith("form:") ? { fontFamily: lang.fontStack } : undefined}
                >
                  {part.note}
                </bdi>
                {off && <span className="at-practiceoff">Never asked or lent</span>}
              </span>
              <span role="cell">
                <input
                  type="checkbox"
                  className="at-practicetick"
                  checked={part.on}
                  aria-label={`${part.title}: on its own`}
                  onChange={() => setAskPart(part.id, !part.on)}
                />
              </span>
              {canLend && (
                <span role="cell">
                  <input
                    type="checkbox"
                    className="at-practicetick"
                    checked={part.lends}
                    aria-label={`${part.title}: in sentences`}
                    onChange={() => setLendPart(part.id, !part.lends)}
                  />
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TableBlock({ word, lang }: { word: WordDraft; lang: Lang }) {
  const { shownSpec, cells, setCells, mintCell, setRecordingCell, needsForm, exampleRow, examples, setExamples, exampleForms, exampleReads, name, needsExamples } = word;
  if (!shownSpec || shownSpec.perForm) return null;
  return (
    <>
    {/* ---- the verb's table ----
        The question that opens this is the selector in the block above,
        where the other question about what a card is lives. Nothing
        here but the table: what a blank cell means and which rows
        open first are read off the table itself — an empty box is
        plainly an empty box, and the rows are labelled in the order
        they are taught. */}
      <>
        {word.standsIn && (
          <>
            <label className="at-label">Forms<Req /></label>
            <p className="at-fieldlede">Fill in at least one form.</p>
          </>
        )}
        <VerbTable
          lang={lang}
          spec={shownSpec}
          cells={cells}
          mint={mintCell}
          onChange={setCells}
          onRecord={(row, col) => setRecordingCell({ of: "", ofLabel: "", row, col })}
          pronouns={shownSpec === verbOf(lang) ? word.pronounWords : undefined}
          examples={examples}
          exampleReads={exampleReads}
          exampleForms={exampleForms}
          onExamples={exampleRow ? setExamples : undefined}
          verbName={name}
          tenseExamples={word.tenseExamples}
        />
        {/* The one thing a subjunctive form cannot be saved without: an
            example to be asked in. Only while it is true. */}
        {needsExamples && (
          <p className="at-formneed unmet" data-el="editor-needs-examples">
            Write at least one example for the subjunctive. Its forms are practised only inside
            examples, so without one they could never be asked.
          </p>
        )}
        {/* Only when it is in the way, and never about one box. It
            used to read "Fill in past · he, plus its English" — the
            cell a dictionary lists the verb under, demanded because
            that cell was also the card's own word. It is an ordinary
            cell now: any one of them, written with its English, is a
            verb worth saving, and which one is the teacher's
            business. A Save that stays grey with nothing saying why
            is worse than a line, so the line is here at the moment it
            is true and not before. */}
        {needsForm && (
          <p className="at-formneed unmet">
            Write at least one form of the verb, with its English. Any of
            them — the table is filled in as you teach it.
          </p>
        )}
      </>
    </>
  );
}

/* The scene: what it is called, who is in it, and whose part the student
   takes. */
function SceneBlock({ talk }: { talk: SceneDraft }) {
  const { speakers, setSpeakers, you, setYou, text } = talk;
  return (
    <>
    <div className="at-formblock main">
      <div className="at-formhead">
        <span className="at-formnum">{text ? "The text" : "The scene"}</span>
      </div>

      {/* Nobody speaks a text, so there is nobody to name and no part to
          play. */}
      {!text && (
      <>

      <Field label="People in this conversation">
        <div className="at-row">
          {speakers.map((name, i) => (
            <input
              key={i}
              className="at-input"
              value={name}
              placeholder={`Speaker ${i + 1}`}
              aria-label={`Speaker ${i + 1}`}
              onChange={(e) =>
                setSpeakers((x) => x.map((n, j) => (j === i ? e.target.value : n)))
              }
            />
          ))}
        </div>
        {speakers.length < MAX_SPEAKERS && (
          <Button
            variant="ghost"
            size="sm"
            className="at-mt2"
            onClick={() => setSpeakers((x) => x.concat([""]))}
            icon="add"
          >
            Add someone
          </Button>
        )}
      </Field>

      <Field label="Who the student plays">
        <Segmented
          label="Who the student plays"
          options={[
            { value: null, label: speakers.length > 2 ? "Any of them" : "Either" },
            ...speakers.map((n, i) => ({ value: i, label: n || `Speaker ${i + 1}` })),
          ]}
          value={you}
          onChange={(v) => setYou(v === null ? null : Number(v))}
        />
        <Help>
          {you === null
            ? "Whose turns the student produces when the whole scene is asked. Left open, the question takes the parts in turn — so a scene met twice has been held up from both ends. Name one where only that side is worth producing."
            : "Whose turns the student produces when the whole scene is asked. Everything else is said to them."}
        </Help>
      </Field>
      </>
      )}
    </div>
    </>
  );
}

/* A line's words with its blanks drawn as the pills they are everywhere
   else, for a line the editor shows rather than edits. */
function WithHoles({ text }: { text?: string }) {
  return (
    <>
      {splitSlots(text).map((run, i) =>
        run.slot ? (
          <span className="at-slot" key={i}>
            {run.slot}
          </span>
        ) : (
          <React.Fragment key={i}>{run.text}</React.Fragment>
        ),
      )}
    </>
  );
}

/*
 * Who each blank of a line is.
 *
 * One row per blank, already answered: a blank plays the member named
 * after it unless somebody says otherwise, which is what almost every
 * blank in almost every scene wants, so the row is there to be read and
 * changed rather than filled in. Offered the members named after the same
 * blank, any member it already plays, and somebody new of its kind.
 */
function CastChoice({ talk, index: i, line: l }: { talk: SceneDraft; index: number; line: Record<string, any> }) {
  const holes = slotsOf(l);
  if (!holes.length) return null;
  const all = castOf({ lines: talk.lines }).map((m) => m.member);
  return (
    <Field
      label="Who each blank stands for"
      lede="Every blank playing the same one is filled with the same word, all through the scene."
    >
      {holes.map((slot) => {
        const now = roleIn(l, slot);
        const same = all.filter((m) => memberBase(m) === memberBase(slot) || m === now);
        const fresh = newMember({ lines: talk.lines }, slot);
        const options = [...new Set([...same, now])].map((m) => ({ value: m, label: cap(memberLabel(m, all)) }));
        return (
          <div className="at-castpick" key={slot}>
            <span className="at-castslot">
              <span className="at-slot">{slot}</span>
            </span>
            <Segmented
              label={`Who ${slot} is in line ${i + 1}`}
              options={[...options, { value: fresh, label: "Someone new" }]}
              value={now}
              onChange={(v) => talk.castBlank(i, slot, String(v))}
            />
          </div>
        );
      })}
    </Field>
  );
}

/* Each turn sits on its speaker's side, the way the scene
    will read to a student. A column of identical blocks made
    a teacher check the "who says it" picker on every one of
    them to see the shape of what they had written; the shape
    is now the shape of the page. The blocks keep most of
    their width — a form is fields, and half a phone is not
    enough for one — so what carries the side is the indent,
    the coloured edge and the name. */

function TurnBlock({ talk, lang, allCards, selfId, index: i, line: l }: {
  talk: SceneDraft;
  lang: Lang;
  allCards: Card[];
  selfId: string;
  index: number;
  line: Record<string, any>;
}) {
  const { lines, speakers, you, setLine, removeLine, setRecordingLine, turnSide, text } = talk;
  const picked = !!pickedFrom(l);
  const source = picked ? allCards.find((c) => String(c.id) === pickedFrom(l)) || null : null;
  return (
    <>
    <div className={`at-formblock${text ? "" : turnSide(l.who)}`}>
      <div className="at-formhead">
        <span className="at-formnum">{text ? `Sentence ${i + 1}` : `Line ${i + 1}`}</span>
        {/* A text needs one sentence, a conversation two lines. */}
        {i < (text ? 1 : 2) && <Req />}
        {!text && (
          <span className={`at-speaker s${(l.who || 0) % 4}`}>
            {speakers[l.who || 0] || `Speaker ${(l.who || 0) + 1}`}
          </span>
        )}
        {/* Silent where no part is named: with either side up
            for grabs, no turn is "theirs" until the question
            picks, and labelling one would be a guess. */}
        <span className="at-formrole" data-fact="">
          {text || you === null ? "" : (l.who || 0) === you ? "The student's turn." : "Said to them."}
        </span>
        <span className="at-formacts">
          {lines.length > (text ? 1 : 2) && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => removeLine(i)}
            >
              Remove
            </Button>
          )}
        </span>
      </div>

      {!text && (
        <Field label="Speaker">
          <Segmented
            label={`Who says line ${i + 1}`}
            options={speakers.map((n, j) => ({ value: j, label: n || `Speaker ${j + 1}` }))}
            value={l.who || 0}
            onChange={(v) => setLine(i, { ...l, who: Number(v) })}
          />
        </Field>
      )}

      {l.lost && (
        <p className="at-formneed unmet">
          The sentence card this line was picked from is gone. The line is kept with its last
          words, typed into the scene, and is reviewed with the scene now.
        </p>
      )}

      {picked ? (
        /* A picked line is the sentence card's words: shown here, edited
           there, so one sentence says the same thing in every scene it is
           in. The recordings, the words it teaches and its review come with
           it; what is the scene's own is who says it and who its blanks
           are. */
        <div className="at-field">
          <label className="at-label">
            Sentence this line comes from: {source ? `“${String(source.name || leadOf(source).en || "a sentence card")}”` : "a sentence card"}
          </label>
          <p className="at-fieldlede">
            Its words, recordings and review belong to the sentence card, and change here when they
            change there.
          </p>
          <p className="at-arabic phrase" lang={lang.id} dir={lang.direction}
            style={{ fontFamily: lang.fontStack, direction: lang.direction }}>
            <WithHoles text={l.ar} />
          </p>
          {l.lat ? <p className="at-scenemeaning"><WithHoles text={l.lat} /></p> : null}
          {l.en ? <p className="at-scenemeaning"><WithHoles text={asMeaning(l.en)} /></p> : null}
          <Button variant="ghost" size="sm" className="at-mt2" onClick={() => talk.unpick(i)}>
            Type it here instead
          </Button>
        </div>
      ) : (
      <>
      <Field label={lang.scriptLabel}>
        <ScriptInput lang={lang} value={l.ar} onChange={(v) => setLine(i, { ...l, ar: v })} />
      </Field>

      <Field label={lang.translitLabel}>
        <input
          className="at-input"
          value={l.lat}
          aria-label={`How line ${i + 1} sounds`}
          onChange={(e) => setLine(i, { ...l, lat: e.target.value })}
        />
      </Field>

      <Field label="English">
        <input
          className="at-input"
          value={l.en}
          aria-label={`What line ${i + 1} means`}
          onChange={(e) => setLine(i, { ...l, en: e.target.value })}
        />
      </Field>

      <div className="at-field">
        <Recordings form={l} onOpen={() => setRecordingLine(i)} />
      </div>

      {/* Which of the teacher's own words this line contains.
          Confirmed here, line by line, because a line is where
          a word actually turns up — and it is what lets a word
          be practised inside a real exchange. A reply of one
          word, عفواً, is asked too. */}
      <WordsUsed
        line
        lang={lang}
        text={l.ar}
        cards={allCards}
        selfId={selfId}
        chosen={l.uses || []}
        onChange={(next) => setLine(i, { ...l, uses: next })}
      />
      </>
      )}

      {text && <SentenceCheck lang={lang} text={l.ar} cards={allCards} selfId={selfId} />}
      {/* The words this sentence hides in the whole text with holes
          (0.841). They belong to the line, picked or typed. */}
      {text && String(l.ar || "").trim() && (
        <HoleWords text={String(l.ar || "")} holes={Array.isArray(l.holes) ? l.holes : []} lang={lang}
          onChange={(holes) => setLine(i, { ...l, holes })} />
      )}

      <CastChoice talk={talk} index={i} line={l} />
    </div>
    </>
  );
}

/*
 * The words of a text's sentence a teacher taps to hide in the whole text
 * with holes (0.841, the owner's 17d): one chip per word with a letter in
 * it, pressed or not. None pressed and the text is not asked that way.
 * Shown on a text's sentence in the editor and on Add cards' text check.
 */
export function HoleWords({ text, holes, lang, onChange }: {
  text: string;
  holes: number[];
  lang: Lang;
  onChange: (holes: number[]) => void;
}) {
  const locked = useContext(Locked);
  const words = gapTokens(text);
  if (!words.some((t) => /\p{L}/u.test(t.word))) return null;
  const on = new Set(holes);
  const flip = (k: number) =>
    onChange(on.has(k) ? holes.filter((x) => x !== k) : holes.concat([k]).sort((a, b) => a - b));
  return (
    <div className="at-holewords">
      <p className="at-label">Words to hide in the last exercise</p>
      <div className="at-holewordlist" lang={lang.id} dir={lang.direction}>
        {words.map((t, k) =>
          /\p{L}/u.test(t.word) ? (
            <button type="button" key={k} className={`at-holeword${on.has(k) ? " on" : ""}`} data-el="text-hole-word"
              aria-pressed={on.has(k)} disabled={locked}
              style={{ fontFamily: lang.fontStack, ...scriptVars(lang) }}
              onClick={() => flip(k)}>
              {t.word}
            </button>
          ) : null,
        )}
      </div>
    </div>
  );
}

/*
 * What a student will meet in a sentence of a text, said while it is
 * written: whether it is long, and which of its words no card teaches.
 *
 * Since 0.434 a text is asked a sentence at a time, so a long sentence is
 * a long question; and since 0.435 a sentence waits until most of its
 * words are known, which only the words with a card can ever be. A word
 * with none is met unlearnt and is not counted, so a sentence made mostly
 * of them comes up early and is hard. Both are said rather than refused: a
 * name or a word worth meeting in passing is the teacher's call. Read off
 * the teacher's own collection, in the text's language, with the matcher
 * "Words this teaches" uses, so the two lists cannot disagree.
 */
function SentenceCheck({ lang, text, cards, selfId }: {
  lang: Lang;
  text: string;
  cards: Card[];
  selfId: string;
}) {
  const bare = useMemo(() => {
    const mine = (cards || []).filter((c) => !c.lang || c.lang === lang.id) as Item[];
    return sentenceWords(text, mine, lang, selfId).bare;
  }, [text, cards, lang, selfId]);
  const words = wordCount(text, lang);
  const most = longSentenceOf(lang);
  if (words <= most && !bare.length) return null;
  const unique = [...new Set(bare)];
  return (
    <>
      {words > most && (
        <p className="at-formneed unmet" data-el="sentence-long">
          This sentence is {words} words long. Students are asked each sentence as one question, so
          a sentence over {most} words is easier to learn split in two.
        </p>
      )}
      {unique.length > 0 && (
        <p className="at-formneed unmet" data-el="sentence-bare">
          {unique.length === 1 ? "One word has" : `${unique.length} words have`} no card:{" "}
          <span lang={lang.id} dir={lang.direction}>{unique.join(" · ")}</span>. Students will meet{" "}
          {unique.length === 1 ? "it" : "them"} without having learnt {unique.length === 1 ? "it" : "them"}, and{" "}
          {unique.length === 1 ? "it does" : "they do"} not count when deciding whether a student is ready
          for this sentence.
        </p>
      )}
    </>
  );
}

/* On a verb, a form outside the table is a form nothing knows
    the person or tense of: it is never gated by its row and
    never agrees with a sentence, and a teacher who wants the
    past tense and is offered "Add a form" will use it for one.
    So a verb is not offered one — see the button below.

    Shown, though, wherever one exists. This used to be put away
    behind a reveal, which made the button a teacher pressed do
    nothing at all: it could only ever be showing while there was
    nothing to show, because a card that already had extra forms
    opened with them out. Hiding a form the card carries would
    also read as having lost it, and it is still saved.

    One form of the word: its accepted answers, its English, its recordings
    and, on the card's own word, the reference field. `title` and `role` are
    the editor's to say — "Form 2" on a word, "The verb" on a verb — and
    `children` sit after the fields, which is where a form's own pronoun
    table goes. */
/*
 * What the card's own word is called on a card whose forms are a table.
 *
 * The language's word for it — an adjective's own word is the masculine —
 * because the shapes beside it are named that way and one of the four
 * named after the screen instead was the odd one out. A table that has
 * not said keeps the app's own name rather than guessing, which is the
 * rule the dual column follows too.
 */
export const baseName = (spec: VerbSpec | null): string =>
  (spec && spec.base) || "The main form";

/*
 * One form, under its name: the language, what it means, and how it
 * sounds.
 *
 * Written once because a card has more than one kind of form and they are
 * all the same thing to write. The card's own word is one. So is each
 * shape it takes beside a noun — an adjective's feminine is a form of the
 * word in every sense that matters here, and drawing it in a smaller,
 * different set of boxes said it was something less.
 *
 * What differs between them is only where the words are read from and
 * written back to, which is the caller's business and arrives as
 * `onChange`. `children` sit at the foot, which is where a form's own
 * practice ticks go on the cards that keep them there.
 *
 * The heading is drawn here rather than by the block, and the form's
 * accepted answers are held here rather than inside ScriptAnswers, for
 * one reason: the recording button sits at the right of the heading while
 * there is a single answer to record, and beside the word it is of once
 * there are two. Whoever draws the heading has to know the count.
 */
function FormFields({ lang, form: f, dims, of = "", title, role = "", acts, drillsTranslit, blanks, onRemoveBlank, onChange, more = false, required = false, plain = false, marksNotNeeded = false, onMarksNotNeeded, children }: {
  /** The teacher said this word needs no vowel marks (0.770): no warning. */
  marksNotNeeded?: boolean;
  /** Saying so from the warning itself (0.776). Only the card's own word
      can be, so only its form is handed this. */
  onMarksNotNeeded?: () => void;
  /** The one form on the Basic tab: no heading row over it, and each
      answer's parts headed instead — see ScriptAnswers' `headed`. */
  plain?: boolean;
  lang: Lang;
  form: Record<string, any>;
  /** The axes each accepted answer is asked about — see answerDims. */
  dims: GrammarDim[];
  /** Which form these boxes are, where a label has to say out loud — a
      shape of the word has three boxes with the same names as the word's
      own. Empty where there is only one form on the screen. */
  of?: string;
  /** What this form is called across the top of its block. */
  title: string;
  /** And the sentence under it, where there is anything to say. */
  role?: string;
  /** Whatever else belongs at the right of the heading — Duplicate,
      Remove. */
  acts?: Node;
  drillsTranslit: boolean;
  blanks?: BlankWiring;
  onRemoveBlank?: (name: string) => void;
  /** What changed, to be merged into whatever holds this form. */
  onChange: (patch: Record<string, any>) => void;
  /** Whether something written under the fields — the pronouns on the
      form's end — counts as the form having been written in, for whether
      it opens folded. See FoldsForms. */
  more?: boolean;
  /** The card's own word: its script and English are marked required. */
  required?: boolean;
  children?: Node;
}) {
  const fields = answerFields();
  const setOnly = useContext(SetOnly);
  /* Folded under its name inside the Forms section, unless anything at all
     is written in it — see FoldsForms. Decided once, when the screen opens:
     a form opened to be written in stays open while it is, and one emptied
     out does not shut under the teacher's fingers. */
  const drawn = useContext(FoldsForms);
  const folds = !!drawn;
  const locked = useContext(Locked);
  const [open, setOpen] = useState(() =>
    !drawn || (!drawn.folded && (drawn.drawn.current || more || formWritten(f))));
  const [rows, setRows] = useState(() => answerRows(f, fields));
  /* Which answer's recordings are being made, where any are. The screen is
     rendered from here rather than beside the editor's other two, because
     the rows live in this component's own state and a screen that wrote
     into the card behind them would be overwritten by the next keystroke.
     It is a Screen, so it stands over the editor wherever it is drawn. */
  const [heard, setHeard] = useState<number | null>(null);
  /* And whether its pictures are open — see ImageScreen. The form's own,
     so kept on the form rather than on one of its answers. */
  const [seeing, setSeeing] = useState(false);
  const images: string[] = Array.isArray(f.images) ? f.images : [];
  /* The same rule as Alternatives above, and for the same reason: these
     rows were read off the form once, and a blank written into the card
     from outside would otherwise change the card and not the screen. What
     went up is what an outside change is measured against. */
  const sent = useRef(`${f.ar || ""}\u0000${f.lat || ""}`);
  useEffect(() => {
    const now = `${f.ar || ""}\u0000${f.lat || ""}`;
    if (now === sent.current) return;
    sent.current = now;
    setRows(answerRows(f, fields));
  }, [f, fields]);
  const commit = (next: Answer[]) => {
    setRows(next);
    const packed = packAnswers(next, fields);
    sent.current = `${packed.ar}\u0000${packed.lat}`;
    onChange(packed);
  };
  const edit = (i: number, patch: Partial<Answer>) =>
    commit(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  /* The recording button is each answer's, beside its grammar, however
     many answers there are. With one it used to sit in the heading, beside
     Duplicate and Remove — which put a thing about the word among things
     about the panel, and moved it the moment a second answer appeared. */
  return (
    <>
    {/* ---- the form, in a panel with its name across the top ----
       `evenfields` sets the three boxes of one answer to one height — see
       the stylesheet, where the reason is. Not on a sentence: its fields
       hold blanks as pills and wrap to as many lines as the sentence
       needs, and a fixed height would cut the second one off.

       The name used to stand outside the panel, at section size, with a
       rule between one form and the next. On a card with four of them
       that was four page-level headings for four boxes of two fields —
       the screen announcing each form as though it were a subject of its
       own. Inside and a size down, they are what they are: the panels are
       the forms, and the section heading above them says so once. */}
    <div className={`at-part${blanks ? "" : " evenfields"}${plain ? " plain" : ""}`}>
      {!plain && (
      <div className="at-formhead">
        {folds ? (
          /* The name is the heading that opens it, the way a form's
             attached pronouns are opened, with what is written in it said
             under the name — so a card of folded forms still reads as the
             words it holds. */
          <Pressable
            className="at-groupfold at-formfold"
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
          >
            <span className="at-formnum">{title}</span>
            <span className="at-groupcount">
              {String(f.ar || "").trim() || String(f.en || "").trim() || (more || formWritten(f) ? "written" : "none yet")}
            </span>
            <Icon name={open ? "chevronUp" : "chevronDown"} size={24} />
          </Pressable>
        ) : (
          <span className="at-formnum">{title}</span>
        )}
        {/* Only where there is something to say. A panel whose heading is
            the language's own word for the form needs no sentence under
            it telling a teacher what they can read. And only while the form
            is open: it is about what to write in the fields, so a folded
            form is its name and what is written in it, and nothing else. */}
        {role && open ? <span className="at-formrole">{role}</span> : null}
        {/* Kept together so the pair stays whole and the role text beside
            them shortens instead of collapsing into a column. */}
        {acts ? <span className="at-formacts">{acts}</span> : null}
      </div>
      )}
      {open && (
      <>
      {/* An accepted answer, how it is said and how it sounds are written
          together, because one transliteration under two spellings belongs
          to one of them and lies about the other, and so does one
          recording. Where the language has no transliteration to write,
          this is the plain list it always was.

          Headed with the language and nothing else. It used to name two of
          the boxes under it — "Arabic script and transliteration" — which
          was a heading doing the work of labels and still left the box
          itself blank; the box says what it is now, in the language, and
          the heading says which language. */}
      <Field label={plain ? undefined : <>{lang.scriptLabel}{required && <Req />}</>}>
        <ScriptAnswers
          headed={plain}
          required={required}
          lang={lang}
          dims={dims}
          rows={rows}
          of={of}
          onEdit={edit}
          onCommit={commit}
          onRecord={setHeard}
          ownRecorders
          pictures={
            <Button
              variant="ghost"
              size="sm"
              icon="image"
              iconSize={17}
              className="at-answerrec"
              reads={locked && images.length > 0}
              aria-label={`${of ? `Images for ${of}` : "Images"} — ${images.length ? `${images.length} added` : "none yet"}`}
              onClick={() => setSeeing(true)}
            >
              {picturesOf(images.length)}
            </Button>
          }
          blanks={blanks}
          onRemoveBlank={onRemoveBlank}
        />
      </Field>
      {/* A word written without its vowel marks, in a language whose
          students learn to read without them (0.608). Students see a word
          with its marks while they learn what it means and bare once they
          know it — so a word with none written is never seen vowelled.
          Said rather than refused: some words need none. Not on a
          sentence, which students are shown bare from the start. Said in
          the words a card being read uses, with the same "This word doesn't
          have …" (0.776, the owner's 2a; worded so in 0.807, the owner's
          1b, as "Not needed" read as if the reminder was unwanted): the
          long explanation it carried was a paragraph under every such
          word. */}
      {!blanks && !locked && !marksNotNeeded && lang.marks && String(f.ar || "").trim() && !hasMarks(String(f.ar), lang) && (
        <p className="at-formneed unmet" data-el="editor-no-marks">
          {`No ${lang.marks.name} yet.`}
          {onMarksNotNeeded ? <>{" "}<Pressable className="at-linkbtn" data-el="marks-not-needed" onClick={onMarksNotNeeded}>{`This word doesn't have ${lang.marks.name}`}</Pressable></> : null}
        </p>
      )}

      <Field className={plain ? "at-softrule" : ""} label={plain ? undefined : <>English{required && !soundOrPicture(f) && !described(f) && !setOnly && <Req />}</>}>
        <Alternatives
          headed={plain ? <>English{required && !soundOrPicture(f) && !described(f) && !setOnly && <Req />}</> : null}
          value={f.en}
          of={of}
          moreLabel="Other English answers"
          onChange={(v) => onChange({ en: v })}
          render={(v, set, label) =>
            blanks ? (
              <BlankField wiring={blanks.english ? { ...blanks, names: blanks.english } : blanks} value={v} onChange={set} label="English" lang={lang}>
                {(box) => (
                  <BlankText
                    box={box}
                    className="at-input"
                    label="English"
                    value={v}
                    onChange={set}
                    onRemove={onRemoveBlank}
                  />
                )}
              </BlankField>
            ) : (
              <input
                className="at-input"
                aria-label={label}
                placeholder={englishHint(lang)}
                value={v}
                onChange={(e) => set(e.target.value)}
              />
            )
          }
        />
      </Field>

      {/* The card's picture, for the whole card rather than for one of its
          answers — so under Content, after them, as a part of its own. */}
      {plain && locked && images.length > 0 && (
        <Field className="at-softrule" label="Image">
          <PictureRow hashes={images} className="at-readthumbs" picClass="at-readthumb" />
        </Field>
      )}
      {plain && !locked && (
        <Field className="at-softrule" label="Image">
          <Button
            variant="ghost"
            size="sm"
            icon="image"
            iconSize={17}
            className="at-answerrec"
            reads={locked && images.length > 0}
            aria-label={`Images — ${images.length ? `${images.length} added` : "none yet"}`}
            onClick={() => setSeeing(true)}
          >
            {picturesOf(images.length)}
          </Button>
        </Field>
      )}

      {/* No Recordings field here. It stood level with the English, which
          said a recording was a third thing the card had beside the word
          and its meaning — and gave a card with two accepted answers one
          set of clips over the pair. It is the form's, at the right of the
          form's own name; where there are two answers it is each answer's,
          beside the word it is of. */}

      {children}
      </>
      )}
    </div>
    {heard !== null && rows[heard] && (
      <RecordingScreen
        name={String(rows[heard].text || "")}
        form={rows[heard] as { clips?: string[]; slowClips?: string[] }}
        /* Who is speaking is the form's, kept beside the recordings it
           names (0.632). */
        voices={(f.voices as Record<string, string>) || {}}
        onChange={({ voices: said, ...next }) => {
          const rowsNext = rows.map((r, j) => (j === heard ? { ...r, ...next } : r));
          setRows(rowsNext);
          const packed = packAnswers(rowsNext, fields);
          sent.current = `${packed.ar}\u0000${packed.lat}`;
          /* Every name of every answer's recordings: this answer's from the
             screen, the others' as they were. */
          const others = rowsNext.filter((_r, j) => j !== heard).flatMap((r) => [...((r as Answer).clips || []), ...((r as Answer).slowClips || [])]);
          const was = (f.voices as Record<string, string>) || {};
          const all: Record<string, string> = { ...Object.fromEntries(others.filter((h) => was[h]).map((h) => [h, was[h]])), ...(said || {}) };
          onChange({ ...packed, voices: all });
        }}
        onClose={() => setHeard(null)}
      />
    )}
    {seeing && (
      <ImageScreen
        title={of ? `Images · ${of}` : "Images"}
        images={images}
        onChange={(next) => onChange({ images: next })}
        onClose={() => setSeeing(false)}
        {...(required ? { noneFits: { on: !!f.noPicture, set: (on: boolean) => onChange({ noPicture: on || undefined }) } } : null)}
      />
    )}
    </>
  );
}

/*
 * The section the card's forms live in.
 *
 * One heading over all of them, at the size the card's other sections are
 * headed. Before it there was none: each form was a section of the screen
 * in its own right, ruled off from the one above, with its name set at
 * page-heading size — which on a card with four forms was the screen
 * announcing four subjects where there is one.
 *
 * The panels are the forms now, close together with nothing between them,
 * and this says once what they all are.
 */
/*
 * Whether the forms drawn here fold under their names.
 *
 * Inside the Forms section they do, and start folded unless anything at all
 * is written in them: a noun's six boxes, or a word's four forms, were
 * screens of empty fields before anything the card actually says, and the
 * name with what is written under it is the thing worth seeing. Anywhere
 * else — a sentence's own words — a form is the whole of the screen and
 * stays open.
 */
/* Null outside the section. Inside, whether the section has been drawn
   once already: a form that arrives after that — "Add a form" — opens,
   since it was asked for to be written in. And whether every form starts
   folded, written in or not — see NounEditor. */
/* Whether the card being edited is in personal sets and nothing else
   (0.634): its English is optional then — a name needs no translation —
   and the advanced card is not offered, a set using none of it. */
const SetOnly = createContext(false);

const FoldsForms = createContext<{ drawn: { current: boolean }; folded: boolean } | null>(null);

/* Whether anything at all is written in a form: a word in any of its
   boxes, an accepted answer, a recording or a picture. */
function formWritten(f: Record<string, any>): boolean {
  const said = (v: unknown) => String(v || "").trim() !== "";
  const some = (v: unknown) => Array.isArray(v) && v.length > 0;
  return said(f.ar) || said(f.lat) || said(f.en) ||
    some(f.clips) || some(f.slowClips) || some(f.images) ||
    (Array.isArray(f.answers) && f.answers.some((a: any) => a && (said(a.text) || said(a.lat))));
}

/* ------------------------------------------------------------------
   Reading a word's forms (0.759, the owner's 4a, 5a, 6a and 11a)

   While a card is read, a word's forms are a table, one row per form
   that has anything written in it: its name, the word with how it is
   said, its English, and its recordings. Several accepted answers are one
   per line, the main one first and the others lighter under it.

   Drawn from the same draft the editor writes — the forms, the table's
   cells — never from a copy of the card, so reading cannot fall behind
   editing. tests/card-read-parity.test.mjs holds it to that.
   ------------------------------------------------------------------ */

/** One row of the reading table. */
type ReadRow = {
  key: string;
  /** The form's name: Singular, Plural, the person of a verb. */
  name: string;
  form: Record<string, any>;
  /** The grammar to say under the word, where the row's name does not
      already say it. */
  dims?: GrammarDim[];
  /** A row that belongs to the one above it: a form's attached pronouns. */
  sub?: boolean;
};

/*
 * A part left out while the card is read, because nothing is written in
 * it. Named in the words its heading uses; TabPanel gathers these into the
 * one line at the foot of the tab — "Not filled in: dual, clue." — beside
 * the button that turns the screen to editing.
 */
function Unfilled({ name }: { name: string }) {
  return <span data-unfilled={name} hidden />;
}

/*
 * Whether the word's box at the top of a card being read says all there
 * is to say about a form (0.760, the owner's 5a): one accepted answer and
 * one meaning at most. Its pictures, recordings and grammar are in the
 * box as well, so they no longer keep a table.
 */
export function heroSaysAll(form: Record<string, any> | null | undefined): boolean {
  /* Since 0.761 (the owner's 16) the box shows every accepted answer and
     meaning, on the same line as the first, so how many there are no
     longer keeps a table. Answers that differ in their grammar — one
     masculine, one feminine — still do: the box has one grey line. */
  const grams = answersOf(form || {}, answerFields()).map(grammarKey);
  return grams.every((g) => g === grams[0]);
}

/* What an accepted answer says about its grammar, as one string to compare. */
const NOT_GRAMMAR = new Set(["text", "lat", "clips", "slowClips", "voices", "id"]);
const grammarKey = (a: Record<string, any>): string =>
  JSON.stringify(Object.keys(a || {}).filter((k) => !NOT_GRAMMAR.has(k) && a[k] && a[k] !== "na").sort().map((k) => [k, a[k]]));

/* A sentence is drawn in the box once, with its first answer only, so it
   stays in its own part whenever it has more (0.760). */
const oneOfEach = (form: Record<string, any> | null | undefined): boolean => {
  const f = form || {};
  return answersOf(f, answerFields()).length <= 1 && meaningsOf(f).length <= 1;
};

/*
 * Whether a reading table would be one row that is only the card's own
 * word, which the box at the top already shows whole (0.760): then there
 * is no table, and no "Forms" over it. `hero` is the card's first form,
 * where the table's rows can hold it.
 */
function onlyTheHero(rows: ReadRow[], hero?: Record<string, any>): boolean {
  if (!hero) return false;
  const shown = rows.filter((r) => formWritten(r.form));
  return shown.length === 1 && !shown[0].sub && shown[0].form === hero && heroSaysAll(hero);
}

function ReadForms({ lang, rows, hero }: { lang: Lang; rows: ReadRow[]; hero?: Record<string, any> }) {
  const script = { fontFamily: lang.fontStack };
  const lexical = lang.lexical || null;
  const shown = rows.filter((r) => formWritten(r.form));
  if (!shown.length || onlyTheHero(rows, hero)) return null;
  return (
    <table className="at-readforms" data-el="read-forms">
      <tbody>
        {shown.map((r) => {
          const f = r.form;
          const answers = answersOf(f, answerFields());
          const ens = meaningsOf(f);
          /* Each answer's own recordings; a form that keeps them on itself
             rather than on an answer plays them once, for the row. */
          const own = answers.map((a) => clipsOf(a));
          const rowClips = own.some((c) => c.length) ? [] : clipsOf(f);
          const images: string[] = Array.isArray(f.images) ? f.images : [];
          const gram = (a: Record<string, any>) =>
            (r.dims || []).map((d) => labelFor({ [d.field]: a[d.field] || f[d.field] }, lang)).filter(Boolean).join(" ");
          const kept = lexical && String(f[lexical.key] || "").trim() ? `${lexical.label}: ${String(f[lexical.key]).trim()}` : "";
          return (
            <tr key={r.key} className={r.sub ? "sub" : undefined}>
              <th scope="row">{r.sub ? <span className="at-readsubmark" aria-hidden="true">↳ </span> : null}{r.name}</th>
              <td className="at-readword">
                {answers.map((a, k) => (
                  <div key={k} className={k ? "at-readalt" : "at-readmain"}>
                    <bdi lang={lang.id} dir={lang.direction} style={script}>{a.text}</bdi>
                    {a.lat ? <span className="at-readformsaid">{a.lat}</span> : null}
                    {gram(a) ? <span className="at-readgram">{gram(a)}</span> : null}
                  </div>
                ))}
                {kept ? <div className="at-readgram">{kept}</div> : null}
                <PictureRow hashes={images} className="at-readpics" picClass="at-readpic" />
              </td>
              <td className="at-readen">
                {ens.map((e, k) => (
                  <div key={k} className={k ? "at-readalt" : "at-readmain"}>{e}</div>
                ))}
              </td>
              <td className="at-readplay">
                {own.map((c, k) => (c.length ? <AudioPrompt key={k} compact recs={c} /> : null))}
                {rowClips.length ? <AudioPrompt compact recs={rowClips} /> : null}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

/*
 * A form's attached pronouns, as rows under it in the reading table — the
 * cells of its own table, in the order the table lists its persons.
 *
 * On a noun the ending says whose the thing is, so the row is named "my",
 * "his" rather than "me", "him" (0.803, the owner's 1a): أخوي is "my
 * brother", and a row called "me" read as if it meant "me". A preposition's
 * ending is the person itself — معي, with me — and keeps its name, and the
 * editor's table keeps the person's name throughout (the owner's 3b).
 */
function pronounRows(word: WordDraft, i: number, f: Record<string, any>, owned = false): ReadRow[] {
  const spec = word.shownSpec;
  if (!spec || !spec.perForm) return [];
  const of = i === 0 ? "" : String(f.id || "");
  const mine = cellsIn({ subs: word.cells }, spec, of);
  return tensesOf(spec).flatMap((tense) =>
    personsOf(spec).flatMap((person) => {
      const cell = mine.find((c) => c.row === tense.id && c.col === person.id);
      return cell ? [{ key: `${i}:${tense.id}:${person.id}`, name: (owned && person.owns) || person.label || person.id, form: cell as Record<string, any>, sub: true }] : [];
    }),
  );
}

/* Whether any form on the card has any of its attached pronouns written. */
/* What the pronouns on a form's end are called, as their heading says it
   ("Its attached pronouns"), for the line naming what is not filled in. */
const pronounsName = (word: WordDraft): string =>
  String((word.shownSpec && word.shownSpec.label) || "table").toLowerCase();

const anyPronouns = (word: WordDraft): boolean =>
  !!(word.shownSpec && word.shownSpec.perForm) &&
  word.forms.some((f, i) => pronounRows(word, i, f).some((r) => formWritten(r.form)));

function FormsSection({ lang, folded = false, bare = false, children }: {
  lang: Lang;
  folded?: boolean;
  /** Read, with no table under it because the box at the top shows the
      word whole (0.760): no block and no heading, only what it holds that
      is not drawn — what it names as not filled in. */
  bare?: boolean;
  children?: Node;
}) {
  const drawn = useRef(false);
  useEffect(() => {
    drawn.current = true;
  }, []);
  if (bare) return <>{children}</>;
  return (
    <div className="at-formblock">
      {/* What a form is, said once over all of them. Each panel used to say
          it for itself — "the main form of the card", then "another form
          of the same card" on every one after — which was one sentence
          about the section written out once per panel. */}
      <div className="at-formhead">
        <span className="at-formnum">Forms</span>
        {/* In the language's own terms: a plural means nothing in Vietnamese. */}
        <span className="at-formrole">{lang.formsNote}</span>
      </div>
      <FoldsForms.Provider value={{ drawn, folded }}>{children}</FoldsForms.Provider>
    </div>
  );
}

/*
 * The one thing kept about the card's own word that is never asked.
 *
 * A Vietnamese noun's classifier: part of knowing the word, and not an
 * answer to anything — so it sits under a line saying as much rather than
 * among the fields a student will meet. Number and gender used to stand
 * here too, one set for the whole form. They belong to an answer — two
 * spellings are two words, and one of them may be the feminine — so they
 * went up beside the answer they are about, and the transliteration with
 * them.
 *
 * Written on its own because two screens show it: a form block, and the
 * one list a card whose forms are a table is written as. No pack today
 * has both a classifier and such a table, and the day one does, the field
 * should be there rather than quietly gone.
 */
function ReferenceField({ word, lang }: { word: WordDraft; lang: Lang }) {
  const { forms, setForm, category, sentence } = word;
  const f = forms[0];
  const lexical = lang && lang.lexical;
  if (!f || !lexical) return null;
  /* Only on the kinds of word it belongs to — a classifier is a noun's,
     and a box for one on a verb or a sentence asks for something nobody
     can write. */
  if (!asksLexical(lang, { category, sentence, value: (f as any)[lexical.key] })) return null;
  /* No ticks under this one: it is never drilled and never lent, and the
     name across the top is the whole of what there is to say. */
  return (
    <div className="at-part">
      <p className="at-groupline">Kept for reference, never asked</p>
      <Field label={lexical.label}>
        <input
          className="at-input"
          value={(f as any)[lexical.key] || ""}
          placeholder={lexical.help || ""}
          onChange={(e) => setForm(0, { ...f, [lexical.key]: e.target.value })}
        />
      </Field>
    </div>
  );
}

function FormBlock({ word, lang, index: i, form: f, title, role, of = "", canCopy = true, canRemove = true, blanks, dims, onFill, bare = false, children }: {
  word: WordDraft;
  lang: Lang;
  /** Where the form sits in the draft — or -1 for a noun's box nobody has
      written in yet, which `onFill` makes real. */
  index: number;
  form: Record<string, any>;
  title: string;
  role: string;
  /** What to call this form's boxes out loud, where the screen holds
      several blocks of identical fields — see FormFields. Empty on a card
      whose word is the only form written this way. */
  of?: string;
  /**
   * Whether this form may be copied into another.
   *
   * False on a card whose forms are a table. Add-a-form was taken off
   * those cards on the grounds that the table is the forms and a second
   * spelling is an accepted answer — and Duplicate was left alone on the
   * grounds that it is "a way out for somebody who has one, rather than
   * an invitation to everybody who has not". That reasoning holds on a
   * plain card, where Duplicate is only ever met on a second form somebody
   * went and made. It does not hold here: the card's own word is a form
   * block, so the invitation was on every adjective in the app, under a
   * line telling teachers to accept it. Shutting the front door and
   * leaving the side door open is not shutting the door.
   *
   * A form such a card already carries keeps its Remove: no new way in,
   * and the way out stays.
   */
  canCopy?: boolean;
  /** Whether it may be removed, where it is not the card's own word: not
      the word for a kind, whose box says what the card is while empty. */
  canRemove?: boolean;
  /* Handed down only by the sentence editor: a blank belongs in a sentence
     and nowhere else, so the bar is not drawn on a word, a verb or a
     conversation. What refuses a blank on those is the save — see
     `strayHoles` — and this is the other half of the same rule, which is
     that a teacher is never offered what they will then be refused. */
  blanks?: BlankWiring;
  /** The axes each accepted answer is asked about, where the caller knows
      better than the kind of word: a noun's box is already marked, so its
      answers are asked nothing. */
  dims?: GrammarDim[];
  /** What the first thing typed into an empty box does with it. */
  onFill?: (next: Record<string, any>) => void;
  /** The basic form: no classifier under it — grammar of every kind is on
      the Content tab. */
  bare?: boolean;
  children?: Node;
}) {
  const { drillsTranslit, setForm, duplicateForm, removeForm, dropBlank, shownSpec, cells } = word;
  /* Whether any of the pronouns on this form's end are written, which is
     the form written in too — see FormFields' fold. */
  const pronouns = !!(i >= 0 && shownSpec && shownSpec.perForm) &&
    cellsIn({ subs: cells }, shownSpec, i === 0 ? "" : String(f.id || ""))
      .some((c) => String(c.ar || "").trim() || String(c.en || "").trim());
  /*
   * The cross on a blank takes it out of this form's three fields, not out
   * of the one it was tapped in.
   *
   * A blank is a fact about the sentence: "every field with words in it
   * leaves the same blanks" is what the save has always insisted on, and
   * the bar under each field is there to make agreeing a tap. A cross that
   * took a blank out of the English alone would put the card straight back
   * into the state the whole section exists to keep it out of, and leave
   * the teacher two more crosses to find.
   */
  const takeOff = (name: string) => dropBlank(i, name);
  return (
    <>
  <div className={`at-formblock at-formtile${i === 0 ? " main" : ""}${bare ? " plain" : ""}`}>
    <FormFields
      lang={lang}
      form={f}
      dims={dims || answerDims(lang, word.category)}
      of={of}
      title={title}
      role={role}
      acts={
        <>
          {/* A second form usually differs from the first in a field
              or two, so start it from the one in hand rather than
              empty. The copy lands directly beneath its source, where
              the eye already is. Recordings are not carried over: the
              copy is a different word, so the original's audio would
              be wrong for it, and a wrong recording is worse than a
              missing one. */}
          {/* Icons, named out loud: the heading is the form's, and two
              worded buttons beside it outweighed it — on a phone they
              pushed it onto a line of its own. */}
          {canCopy && (
            <IconButton icon="copy" label="Duplicate this form" onClick={() => duplicateForm(i)} />
          )}
          {i > 0 && canRemove && (
            <IconButton icon="delete" label="Remove this form" onClick={() => removeForm(i)} />
          )}
        </>
      }
      drillsTranslit={drillsTranslit}
      blanks={blanks}
      onRemoveBlank={takeOff}
      more={pronouns}
      required={i === 0 && !word.standsIn}
      marksNotNeeded={i === 0 && !!word.marksNotNeeded}
      onMarksNotNeeded={i === 0 ? () => word.setMarksNotNeeded(true) : undefined}
      plain={bare}
      onChange={(patch) => (i < 0 && onFill ? onFill({ ...f, ...patch }) : setForm(i, { ...f, ...patch }))}
    >
      {/* Whatever else belongs to this form — its table of attached
          pronouns — inside its panel, under its fields. How the form is
          practised is on the Exercises tab, with every other form's. */}
      {children}
    </FormFields>

    {i === 0 && !bare && <ReferenceField word={word} lang={lang} />}
  </div>
    </>
  );
}

function PronounTable({ word, lang, index: i, form: f }: {
  word: WordDraft;
  lang: Lang;
  index: number;
  form: Record<string, any>;
}) {
  const { forms, parts, shownSpec, cells, setCells, mintCell, setRecordingCell } = word;
  /* Whether the table is open. Folded to start with — see below. */
  const [open, setOpen] = useState(false);
  if (!shownSpec || !shownSpec.perForm) return null;
  const of = i === 0 ? "" : String(f.id || "");
  /* This table's own line of what is drilled. Absent while the table is
     empty, and absent again once the form above it is switched off —
     these wait on that word being known, so there would be nothing for a
     tick to open. See askParts. */
  const mine = parts.find((p) => p.id === `table:${of}`);
  const filled = cellsIn({ subs: cells }, shownSpec, of).filter(
    (c) => String(c.ar || "").trim() || String(c.en || "").trim(),
  ).length;
  const written = filled > 0;
  const total = tensesOf(shownSpec).length * personsOf(shownSpec).length;
  /* ---- the pronouns this form takes on its end ----

      Part of the form rather than a section beside it, which is
      what it is: the singular has its pronouns and the plural
      has its own, and a single table hanging off the card said
      the plural's were the singular's. It sits under the form's own fields, which
      is the order they are learnt in — the word first, and each
      of these once the word is known.

      A subsection of that form's block since 0.179, with its name
      across the top and its own ticks at the foot: it is one of the
      things on the card that is drilled or not, and the answer belongs
      where the table is rather than in a list at the bottom of the
      screen naming it in the editor's words.

      The same component the verb's table uses, because it is
      the same thing: cells of a table over the card's own
      sub-forms. Inline, so the eye reads it as belonging to the
      block it is in.

      Inside the form's own panel since 0.319, rather than a panel
      beside it in the form's tile — the table is the form's, so it
      sits in the form's subsection, under its fields and ticks. And
      folded, with the same heading-that-opens-it the filled examples
      use: a table of eight or more rows under every form made a card
      with a plural two screens of boxes before anything else on it,
      and the heading says how much of it is written, which is the
      thing worth knowing without opening it. */
  return (
    <div className="at-part">
      <Pressable
        className="at-groupline at-groupfold"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <span>{tableHeading(shownSpec)}</span>
        <span className="at-groupcount">
          {written ? `${filled} of ${total} written` : "none yet"}
        </span>
        <Icon name={open ? "chevronUp" : "chevronDown"} size={24} />
      </Pressable>
      {open && (
      <>
      <VerbTable
        inline
        lang={lang}
        spec={shownSpec}
        of={of}
        ofLabel={ownerLabel(i, forms.length)}
        cells={cells}
        mint={mintCell}
        onChange={setCells}
        onRecord={(row, col) =>
          setRecordingCell({
            of,
            ofLabel: ownerLabel(i, forms.length),
            row,
            col,
          })
        }
      />
      {/* Said once, under the first table: it is the same
          sentence about every one of them, and a copy under
          each would be the page's own advice repeating. */}
      {i === 0 && (
        <p className="at-formneed">
          Each of these is practised in its own right, once the
          form it is on the end of is known. Leave out the ones
          you do not teach.
        </p>
      )}
      {!mine && written ? (
        /* Named rather than left as a missing tick: the reason these are
           not asked is a decision made on the Exercises tab, and it is not
           visible from here. */
        <p className="at-formneed">
          Not drilled while the form above is switched off on the Exercises
          tab — these wait on that word being known.
        </p>
      ) : null}
      </>
      )}
    </div>
  );
}

function AddFormButton({ word, lang }: { word: WordDraft; lang: Lang }) {
  const { addForm } = word;
  /* Forms sharing a meaning with nothing to say which is which — see
     untoldMeanings. Said here, under the forms, because the fix is on
     them: a gender or a number on each. */
  const untold = useMemo(
    () => untoldMeanings({ forms: word.forms }, lang),
    [word.forms, lang],
  );
  return (
    <>
    {untold.length > 0 && (
      <Help data-el="editor-untold-forms">
        {untold.length === 1 ? `“${untold[0]}” is` : `${untold.map((m) => `“${m}”`).join(", ")} are`} the
        meaning of more than one form here, and nothing says which form is which. A question
        asking for it can't say which one it wants, so it accepts any of them. Mark each form
        masculine, feminine or plural to have it asked for by name.
      </Help>
    )}
    {/* Not on a card whose forms are laid out in a table.

        A verb's forms are the table — and where the language cites
        one of its cells, the card's own word is the table too — so
        the only thing left to add is a form outside it, which is the
        one thing a verb card should not have. This was a
        quieter-worded button rather than none, on the grounds that a
        verb may genuinely have a second spelling; but a spelling is
        an accepted answer, written beside the one it is an
        alternative to, and never a form of its own.

        A noun is not offered one since 0.320: its forms are its boxes,
        one per number and a side per gender — see NounEditor. What is
        left on the attached editor is a preposition.

        A word that takes a pronoun on its end is offered one again.
        0.130 took the offer away, on the grounds that the plural
        takes the same endings and so was "not one more form but a
        second table" — which was true, and the conclusion should have
        been to give it one. Every form now carries its own table, so
        adding a form adds the whole thing: the plural, and the eight
        pronouns on the end of the plural.

        Duplicate, on a block already on screen, is left alone: it is
        a way out for somebody who has one, rather than an invitation
        to everybody who has not. And a form the card already carries
        stays on screen, because it is saved either way and hiding it
        would read as having lost it. */}
      <Button variant="ghost" size="sm"
        /* No number override beyond the name: blankForm takes the
           language's declared default, so what a new form starts as
           is settled in one place. The name is what its own cells
           will point at. */
        onClick={addForm}
        icon="add"
      >
        Add a form
      </Button>
    </>
  );
}

/*
 * What is drilled, and where.
 *
 * This was once one section at the bottom of the screen naming every part
 * by the editor's own word for it — "The main form", "Its attached
 * pronouns" — so a teacher had to scroll away and work out which line
 * meant what; then it was asked beside each thing it is about, which put
 * the same two questions a screen apart all down the card. It is one list
 * again, on the Exercises tab (see PracticeList), and each line now shows
 * the form's own words, which is what made the old list hard to read.
 *
 * Two ticks, because there are two questions and a word may be worth
 * either without the other:
 *
 *   * **on its own** — dealt as a question, what it means, how it is
 *     written, how it sounds.
 *   * **inside sentence cards** — lent to the frames that leave a blank
 *     of its name, so *my name is ____* is met with this word in it.
 *
 * The second is only offered where the card stands in a blank at all —
 * see canLend, and a tick that does nothing is worse than no tick.
 */
/* See PracticeList. The sentence's half is the blank's own choice — a tense,
   or a pronoun on the end or not — and a form is used only where both
   allow it. */
const LEND_LEDE = "Inside sentence cards lets any sentence use it; each sentence chooses which kinds of form it wants.";

/*
 * The one thing the card-wide list did that no subsection can: say that
 * between them the ticks have switched the whole card off.
 *
 * Every part is drilled until somebody says otherwise, so this is silent
 * on every card anybody is writing — it is the warning at the end of a
 * road nobody takes by accident, not a section to fill in.
 */
function NothingAsked({ word }: { word: WordDraft }) {
  const { parts, canLend } = word;
  if (!parts.length) return null;
  if (parts.some((p) => p.on || (canLend && p.lends))) return null;
  return (
    <Notice kind="warn">
      Nothing on this card is drilled. It is still shown wherever the card
      is, but no session will deal it and no sentence will borrow it.
    </Notice>
  );
}

/*
 * How many fillers a hovered blank lists before it stops counting them out.
 *
 * `{{word}}` is filled by every word in the language, so the list is as
 * long as the vocabulary and a panel that printed all of it would cover
 * the card. Eight is enough to recognise what is behind the blank — that
 * these are the names, or the colours, or the wrong list entirely — and
 * the rest are counted rather than named.
 */
const FILLERS_SHOWN = 8;

/*
 * A blank the card leaves, and the words that will be put in it.
 *
 * The chip said the blank's name and stopped there, and the name is the
 * least of what a teacher wants to know about it. Whether anything fills
 * it at all is answered below, in one line, for the blanks where the
 * answer is nothing; which words those are was answerable only by leaving
 * the card and reading the list of every card in the language. The
 * sentences above show three of them standing in the frame; this shows
 * them as the words they are, on the thing already named after them.
 *
 * Hover, keyboard focus and a tap all open it, because a chip on a phone
 * has no hover and a chip reached by keyboard has no pointer. Nothing in
 * it can be chosen — it is something to read, not another control — so it
 * goes away on the way out and takes nothing with it.
 */
/*
 * A blank named in a line of prose about it.
 *
 * The editor used to print the braces — "English is missing {{name}}" —
 * which was the only way to say which blank it meant while braces were
 * what a teacher saw in the field. They are not any more: a blank is a
 * pill where it stands, so a line naming one draws it the same way, at
 * the size of the words around it.
 */
function BlankName({ name }: { name: string }) {
  return <span className="at-blankname">{name}</span>;
}

/** Several of them, in a sentence: "name and food". */
function BlankNames({ names, joiner = "and" }: { names: string[]; joiner?: string }) {
  return (
    <>
      {names.map((name, i) => (
        <React.Fragment key={name}>
          {i > 0 ? ` ${joiner} ` : ""}
          <BlankName name={name} />
        </React.Fragment>
      ))}
    </>
  );
}

function BlankChip({ slot, values, lang }: {
  slot: string;
  values: Value[];
  lang: Lang;
}) {
  const [open, setOpen] = useState(false);
  const shown = values.slice(0, FILLERS_SHOWN);
  const said = values.length
    ? `${plural(values.length, "word")} fill it`
    : "nothing fills it yet";
  return (
    <span
      className="at-blankwrap"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <Pressable
        className="at-blankchip"
        aria-expanded={open}
        /* The name alone, to a screen reader, is the chip saying nothing a
           sighted teacher is not also told by what opens under it. */
        aria-label={`${slot} · ${said}`}
        onClick={() => setOpen((v) => !v)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
      >
        {slot}
      </Pressable>
      {open && (
        <Popover className="at-blankfills" role="tooltip">
          <p className="at-eyebrow">{`${slot} · ${said}`}</p>
          {shown.length > 0 && (
            <ul className="at-filllist">
              {shown.map((value, i) => (
                <li key={`${value.id || value.ar}-${i}`}>
                  <b
                    lang={lang.id}
                    dir={lang.direction}
                    style={{ fontFamily: lang.fontStack, ...scriptVars(lang) }}
                  >
                    {value.ar}
                  </b>
                  {value.lat ? <em>{value.lat}</em> : null}
                  {value.en ? <i>{asMeaning(value.en)}</i> : null}
                </li>
              ))}
            </ul>
          )}
          {values.length > shown.length && (
            <Help>and {plural(values.length - shown.length, "word")} more.</Help>
          )}
          {!values.length && (
            <Help>
              Write a card that says it fills this blank, and it joins in
              without this card being touched.
            </Help>
          )}
        </Popover>
      )}
    </span>
  );
}

/*
 * The card's ID: typed once, then shut.
 *
 * Two states and one control between them. Open, it is a box with a tick
 * beside it, and the tick lights only on a name nobody else answers to —
 * so the check that matters is made while the teacher is looking at the
 * name rather than by a refusal after they have moved on. Shut, it is the
 * name with a pencil beside it, which is what a saved card opens as.
 *
 * What it says back is as short as it can be. A name that is free gets no
 * congratulation: the green rim is the whole of "yes", and the only
 * sentence here is the one for a name that is already taken, which names
 * what has it.
 */
/*
 * Folded away as optional since 0.740 (the owner's choice): one row with
 * its title, "Optional" and Add, until Add is pressed. A card that has an
 * ID shows it open.
 */
function IdBox({ word }: { word: WordDraft }) {
  const { ref, setRef, refName, refHeld, refFree, refOpen, openRef, shutRef } = word;
  const locked = useContext(Locked);
  const [adding, setAdding] = useState(false);
  const lead = refHeld && refHeld.card ? leadOf(refHeld.card) : null;
  const who = lead ? [lead.en, lead.ar].filter(Boolean).join(" · ") : "";
  if (!refName && !String(ref || "").trim() && !adding) {
    /* Read with none, left out and named at the foot of the tab (0.759). */
    if (locked) return <Unfilled name="card ID" />;
    return (
      <div className="at-idfold" data-el="id-fold">
        <span className="at-idfoldtext">
          <b>Card ID</b>
          <i>Optional</i>
        </span>
        {locked ? null : (
          <Button size="sm" icon="add" onClick={() => { setAdding(true); openRef(); }}>Add</Button>
        )}
      </div>
    );
  }
  return (
    <>
      <p className="at-groupline">Card ID</p>
      {/* Not "a name" (0.809): the card already has one on Basic, and two
          names read as one thing asked twice. */}
      <Help>Type <code>{`{{${refName || "colour-red"}}}`}</code> in a sentence to use this card and no other.</Help>
      {refOpen ? (
        <>
          <div className="at-idrow">
            <input
              className={`at-input${refFree ? " ok" : refHeld ? " no" : ""}`}
              value={ref}
              aria-label="Card ID"
              placeholder="colour-red"
              autoComplete="off"
              spellCheck={false}
              onChange={(e) => setRef(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); shutRef(); } }}
            />
            <IconButton
              icon="check"
              label="Lock this ID"
              disabled={!refFree}
              onClick={shutRef}
            />
          </div>
          {refHeld && (
            <p className="at-formneed unmet">
              {refHeld.kind === "card"
                ? `Taken — ${who || "another card"} already has this ID. Choose another.`
                : refHeld.kind === "category"
                  ? "Taken — that is a kind of word, and every word of that kind already fills it. Choose another."
                  : "Taken — a group already answers to this name. Choose another."}
            </p>
          )}
          {refName && refName !== ref && (
            <Help>
              Kept as <code>{refName}</code> — lower case letters, numbers, - and
              _ only.
            </Help>
          )}
        </>
      ) : (
        <div className="at-shutrow">
          <Icon name="key" />
          <span className="at-shutname at-idname">{refName}</span>
          <IconButton icon="edit" label="Edit this ID" onClick={openRef} />
        </div>
      )}
    </>
  );
}

/*
 * The tags this card has, read as pills — and the way to change them.
 *
 * Both runs are shown the same way now: Default tags, which follow from
 * the kind of card, and Custom tags, which a teacher chose. Neither is a
 * control on this screen. Choosing a custom tag, creating one, renaming
 * one and taking one off every card all happen in a sheet of their own —
 * see TagSheet — opened by the one button under the pills, the way a
 * sentence's blanks are put in from a sheet rather than typed into the
 * page.
 */
function TagList({ word, rows, maker, full, open, onOpen, onClose }: {
  word: WordDraft;
  rows: { name: string; used: number; wrote: number }[];
  /** The box that creates a custom tag, drawn at the top of the sheet. It
      is the sheet's search as well, so the sheet holds what is typed. */
  maker?: (typed: string, onType: (typed: string) => void) => Node;
  /** Whether the card already carries as many tags as it may. */
  full: boolean;
  open: boolean;
  onOpen: () => void;
  onClose: () => void;
}) {
  const locked = useContext(Locked);
  const { fills, defaultTags, ownFills } = word;
  /* Only the default tags this card actually has, as plain labels: nothing
     on them can be pressed — the answer is the kind of card, above. */
  const worn = defaultTags.filter((t) => ownFills.includes(t.name));
  const row = (name: string) => rows.find((b) => b.name === name);
  /* Read (0.761, the owner's 18a): one line, "Fills blanks for" and the
     groups, the kind of card's and the teacher's own in one row, with no
     sub-headings over two chips. */
  if (locked) {
    const all = worn.map((t) => t.name).concat(fills.filter((n) => !worn.some((t) => t.name === n)));
    return (
      <>
        {!fills.length ? <Unfilled name="your groups" /> : null}
        {all.length ? (
          <p className="at-readfills" data-el="read-fills">
            <span>Fills blanks for</span>
            {all.map((n) => <span className="at-tagchip" key={n}>{n}</span>)}
          </p>
        ) : null}
      </>
    );
  }
  return (
    <div className="at-ticklist at-cardtags">
      {/* What each run is, said under its own heading rather than after
          the rows, where it read as a note on whatever came next. */}
      {locked && !worn.length ? null : <p className="at-eyebrow">Groups based on the kind of card</p>}
      {locked && !worn.length ? null : <Help>These follow from the kind of card this is.</Help>}
      {locked && !worn.length ? null : worn.length ? (
        <div className="at-tagchips">
          {worn.map((t) => (
            <span
              className="at-tagchip"
              key={t.name}
              title={`${t.what} · ${t.words ? `${plural(t.words, "word")} fill${t.words === 1 ? "s" : ""} it` : "nothing fills it yet"}`}
            >
              {t.name}
            </span>
          ))}
        </div>
      ) : (
        <p className="at-hint">None.</p>
      )}
      {locked && !fills.length ? <Unfilled name="groups you added" /> : <p className="at-eyebrow">Groups you added</p>}
      {locked && !fills.length ? null : <Help>Put this card in a group that already exists, or make a new one.</Help>}
      {/* The ones this card has, dressed as the default ones are: which
          tags a card carries is one kind of fact whichever run it is in. */}
      {fills.length ? (
        <div className="at-tagchips at-customchips">
          {fills.map((name) => {
            const b = row(name);
            return (
              <span
                className="at-tagchip"
                key={name}
                title={b && b.used ? `Used in ${plural(b.used, "card")}` : "Not used in any card yet"}
              >
                {name}
              </span>
            );
          })}
        </div>
      ) : null}
      {locked ? null : (
      <div>
        {/* Drawn as the deck button at the top of the card is — the same
            dotted outline of something not there yet — because it is the
            same act: putting this card somewhere it will be found. */}
        <button type="button" className="at-tagadd" onClick={onOpen}>
          <Icon name="add" size={17} />
          Add a group
        </button>
      </div>
      )}
      {open && (
        <TagSheet word={word} rows={rows} maker={maker} full={full} onClose={onClose} />
      )}
    </div>
  );
}

/*
 * The sheet custom tags are chosen, made, renamed and taken off in.
 *
 * A bottom sheet, as the blank picker was before it became a screen:
 * a box for a new name at the top, then every tag there is, each with its
 * tick, the pencil that renames it and — where cards actually carry it —
 * the bin that takes it off all of them. A tick list with a second control
 * on every row, which is why it is not the shared CheckList: the tick and
 * the pencil are different questions about the same tag, and a row that
 * answered the second by being tapped anywhere would rename a tag every
 * time somebody meant to apply one.
 *
 * The two questions a rename and a bin ask are drawn in here while it is
 * open, so they stand over the sheet rather than under it.
 */
function TagSheet({ word, rows, maker, full, onClose }: {
  word: WordDraft;
  rows: { name: string; used: number; wrote: number }[];
  maker?: (typed: string, onType: (typed: string) => void) => Node;
  full: boolean;
  onClose: () => void;
}) {
  const { fills, addFill, dropFill, renameFill, nameHeld, askStrip, asking, dropping } = word;
  usePageLock();
  const [renaming, setRenaming] = useState<{ from: string; to: string } | null>(null);
  /* The box at the top names a new tag and finds an old one: what is typed
     there narrows the list under it, as the blank screen's box does, so a
     tag that exists already is found before a second one is made. Only
     while the box is there — on a full card it is not, and neither is the
     narrowing. */
  const [typed, setTyped] = useState("");
  const find = maker ? slotName(typed) : "";
  const shown = find ? rows.filter((b) => b.name.includes(find)) : rows;
  /* Escape shuts the sheet — unless it is shutting something inside it
     first: a rename being typed, or one of the two questions. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !renaming && !asking && !dropping) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, renaming, asking, dropping]);
  /* A back swipe shuts a rename being typed first, then the sheet (0.766).
     The two questions are confirmations, which answer it themselves. */
  useBack(renaming ? () => setRenaming(null) : onClose);
  /* A tag may be renamed onto another tag — two tags becoming one is a
     thing a teacher may mean — but never onto a card's ID, which would
     leave two different things answering to one `{{x}}`. */
  const clash = renaming ? nameHeld(slotName(renaming.to)) : null;
  const canRename = !!renaming && !!slotName(renaming.to) &&
    slotName(renaming.to) !== renaming.from && (!clash || clash.kind === "group");
  return (
    <Overlay>
      <div className="at-modalback sheet" onClick={onClose}>
        <div
          className="at-sheet at-tagsheet"
          role="dialog"
          aria-modal="true"
          aria-label="Your groups"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="at-sheettop">
            <h3 className="at-modaltitle">Your groups</h3>
            <IconButton icon="close" label="Close" onClick={onClose} />
          </div>
          <p className="at-hint">
            Tick the groups this card is in. Type to find one, or to
            make a new one.
          </p>
          {maker && maker(typed, setTyped)}
          {full && (
            <Notice kind="warn">
              That is as many groups as one card may be in. Take one off to
              add another.
            </Notice>
          )}
          <div className="at-ticklist at-tagsheetlist">
            {!rows.length && (
              <p className="at-hint">
                No group exists yet — the first one has to be made by
                somebody.
              </p>
            )}
            {rows.length > 0 && !shown.length && (
              <p className="at-hint">
                No group has &ldquo;{find}&rdquo; in its name.
              </p>
            )}
            {shown.map((b) => {
              const on = fills.includes(b.name);
              if (renaming && renaming.from === b.name) {
                return (
                  <div className="at-tagrow" key={b.name}>
                    <input
                      className="at-input"
                      value={renaming.to}
                      aria-label={`A new name for the group ${b.name}`}
                      autoFocus
                      onChange={(e) => setRenaming({ from: b.name, to: e.target.value })}
                      onKeyDown={(e) => {
                        if (e.key === "Escape") setRenaming(null);
                        if (e.key !== "Enter") return;
                        e.preventDefault();
                        if (!canRename) return;
                        renameFill(b.name, renaming.to);
                        setRenaming(null);
                      }}
                    />
                    <IconButton
                      icon="check"
                      label={`Rename the group ${b.name}`}
                      disabled={!canRename}
                      onClick={() => {
                        renameFill(b.name, renaming.to);
                        setRenaming(null);
                      }}
                    />
                    <IconButton icon="close" label="Leave the name as it is" onClick={() => setRenaming(null)} />
                  </div>
                );
              }
              return (
                <div className="at-tagrow" key={b.name}>
                  <label className="at-tickrow">
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => (on ? dropFill(b.name) : addFill(b.name))}
                    />
                    <span className="at-tickbody">
                      <b>{b.name}</b>
                      {/* Two facts, each of which is a reason to tick or
                          not: how many sentences would borrow this word,
                          and whether anybody else's card already stands in
                          that hole. */}
                      <i>
                        {[
                          b.used ? `used in ${plural(b.used, "card")}` : "not used in any card yet",
                          b.wrote ? `${plural(b.wrote, "card")} already fill it` : "",
                        ]
                          .filter(Boolean)
                          .join(" · ")}
                      </i>
                    </span>
                  </label>
                  <IconButton
                    icon="edit"
                    label={`Rename the group ${b.name}`}
                    onClick={() => setRenaming({ from: b.name, to: b.name })}
                  />
                  {/* And the bin, beside the pencil: a tag nobody wants any
                      more is only visible from a card that has it. Only
                      where cards actually carry it — on a name a sentence
                      leaves and nothing fills, there is nothing to take off
                      anybody. Taking this one card out is the tick. */}
                  {b.wrote > 0 && (
                    <IconButton
                      icon="delete"
                      label={`Take every card out of the group ${b.name}`}
                      onClick={() => askStrip(b.name, b.wrote, b.used)}
                    />
                  )}
                </div>
              );
            })}
            {/* Said rather than left as a tick that will not press: a card
                answers to that name already. */}
            {clash && clash.kind === "card" && (
              <p className="at-formneed unmet">
                A card&rsquo;s ID is that name already, and one{" "}
                <BlankName name={slotName((renaming || { to: "" }).to)} /> cannot be
                two things.
              </p>
            )}
          </div>
        </div>
        {/* Over the sheet, and outside its own click-catcher, so answering
            one does not also shut the sheet. */}
        <div onClick={(e) => e.stopPropagation()}>
          <RenameAsk word={word} />
          <StripAsk word={word} />
        </div>
      </div>
    </Overlay>
  );
}

/*
 * The one question a rename has to ask.
 *
 * A name is written in two sorts of place: on this card, and in every
 * other card that asks for it. Changing it here and nowhere else is a
 * real answer — a tag renamed on one card is that card leaving the group,
 * and an ID renamed alone is a card that has been given a new name while
 * the old sentences go on asking for the old one — and so is changing it
 * everywhere. Neither is safe to assume, so neither is the default and
 * both buttons say what they will do rather than yes and no.
 */
function RenameAsk({ word }: { word: WordDraft }) {
  const { asking, answerAsk, dropAsk } = word;
  if (!asking) return null;
  const what = asking.kind === "id" ? "name" : "group";
  return (
    <ConfirmModal
      danger={false}
      title={`Rename this ${what}?`}
      body={
        <>
          <p>
            <BlankName name={asking.from} /> becomes <BlankName name={asking.to} />.
          </p>
          <p>
            {asking.kind === "id"
              ? "Other cards ask for this one by its ID. Change it everywhere and those sentences follow it; change it only here and they go on asking for the old name, which nothing will answer to."
              : "A group is a name several cards share. Change it everywhere and every card in it is renamed with it; change it only here and this card leaves it for one of the new name."}
          </p>
        </>
      }
      altLabel="Only here"
      onAlt={() => answerAsk(false)}
      confirmLabel="Change it everywhere"
      onCancel={dropAsk}
      onConfirm={() => answerAsk(true)}
    />
  );
}

/*
 * And the one question taking a group off every card has to ask.
 *
 * Not "are you sure" — "here is what it costs". The two numbers on the row
 * are the two halves of that: how many cards fill the group, which is what
 * loses the tag, and how many leave a blank of the name, which is what
 * goes on asking for a word that will not come. The second is the half
 * nobody would think of, and the half that is not undone by ticking the
 * group back on to one card.
 *
 * What is *not* lost is worth as many words as what is: a tag is a name,
 * and taking it off a card takes nothing else off — not the word, not its
 * recordings, and not a day of anybody's progress on it.
 */
function StripAsk({ word }: { word: WordDraft }) {
  const { dropping, answerStrip, dropStrip } = word;
  if (!dropping) return null;
  return (
    <ConfirmModal
      danger
      title={`Take every card out of ${dropping.name}?`}
      confirmLabel="Take them all out"
      body={
        <>
          {/* Counted rather than made the subject of a sentence: "1 card
              lose the tag" is what writing it the other way round gets
              you, on the one card that is the commonest case of all. */}
          <p>
            <strong>{plural(dropping.fills, "card")}</strong> leave the group,
            and nothing else goes with it — the words, the recordings and
            every day of progress a student has made on them stay exactly as
            they are.
          </p>
          {dropping.leaves ? (
            <p>
              A <BlankName name={dropping.name} /> blank is left by{" "}
              {plural(dropping.leaves, "card")}, and it goes on being asked.
              With nothing filling it, there is no word to put in the hole
              until something fills it again.
            </p>
          ) : (
            <p>
              No card leaves a <BlankName name={dropping.name} /> blank, so
              the name goes with the last card that filled it.
            </p>
          )}
        </>
      }
      onCancel={dropStrip}
      onConfirm={answerStrip}
    />
  );
}

/* A word's table, as its heading names it: "With attached pronouns" (0.780,
   the owner's own wording), and "Its …" for the others. */
function tableHeading(spec: { label?: string } | null | undefined): string {
  if (spec && spec.label === "attached pronouns") return "With attached pronouns";
  return `Its ${(spec && spec.label) || "table"}`;
}

function BlanksBlock({ word, lang, capitals = null }: {
  word: WordDraft;
  lang: Lang;
  /* Whether the English keeps its capitals once the word is dropped into a
     sentence: a fact about using the card in sentences, so one line in this
     section rather than a section of its own (0.780, the owner's 47a). */
  capitals?: { on: boolean; onChange: (on: boolean) => void } | null;
}) {
  const {
    holes, starved, starvedWhy, combos, fillers, pool, fills, fillsOffer, addFill,
    main, trouble, sentence, strayHoles, tensed, blankRows, setBlankRow,
    endsBehind, setBlankEnds, blankLinks, setBlankLink, agreeing, blankWish, setBlankWishFor,
  } = word;
  /* The tenses a blank asks for, as against whether its words carry a
     pronoun on the end — two answers kept in one list. See BARE_ROW. */
  const endRows = endRowsOf(lang);
  const isEnd = (row: string) => row === BARE_ROW || endRows.has(row);
  /*
   * Whether the filled examples are open. Folded away to start with, and
   * on every card: the list is now as long as the vocabulary behind the
   * blanks — hundreds of sentences on a card the whole collection fills —
   * and a section that opened on it would put the rest of the card, and
   * the half that offers this word to other blanks, below the fold on a
   * screen nobody asked to scroll. The heading says how many are in there,
   * which is the thing worth knowing without opening it.
   */
  const locked = useContext(Locked);
  const [examplesOpen, setExamplesOpen] = useState(false);
  /* Whether the custom tags sheet is open — see TagSheet. Held here because
     the two questions a tag asks are drawn here while it is shut. */
  const [tagsOpen, setTagsOpen] = useState(false);
  /*
   * And the sentences themselves, built only once somebody asks to see
   * them.
   *
   * A frame the whole collection fills is met as hundreds of sentences,
   * each of them three strings to fill; building them all is what the
   * fold exists to put off, and the list was being built on every
   * keystroke in any field of the card with the fold still shut. The
   * heading's count is `combos`, which is counted and not built, so
   * nothing above needs this.
   */
  const asked = useMemo(
    () => (examplesOpen ? examplesOf(null, main, pool, lang) : NO_ASKED),
    [examplesOpen, main, pool, lang],
  );
  /* And the words that list shows in their main form alone, though they
     have others — said under it, since the setting that changes it is
     on this card and easy to forget. See mainFormOnly. */
  const onlyMain = useMemo(
    () => (examplesOpen && sentence ? mainFormOnly(main, pool, lang) : null),
    [examplesOpen, sentence, main, pool, lang],
  );
  /* A sentence fills nothing — see fillsOf, which is the one answer to
     that and which this only reports. So the second subsection has nothing
     to offer one, except where it already carries names, which it has to go
     on showing or they are stranded.

     Asked of the kind rather than of the braces, since 0.176: a sentence
     is a sentence before its first blank is in it, and offering to lend it
     out in that gap was offering the one thing the rule forbids. */
  const canFill = !sentence || fills.length > 0;
  /* On such a card, only what it already carries — so it can be taken off
     and nothing else can be added to a list that fills nothing. */
  const offered = sentence ? fillsOffer.filter((b) => fills.includes(b.name)) : fillsOffer;
  const full = fills.length >= MAX_FILLS;
  return (
    <>
    {/* ---- blanks ----
        A card with a gap in it — "My name is {{name}}" — and the
        cards that fill the gap. One fact about the whole card, so it
        stands on its own rather than beside a field.

        It was called Variables, which is the word the code uses, and
        it did two opposite jobs in one block under ninety words of
        explanation. They are named subsections now, and the
        explaining is done by showing the sentences a student will
        actually be asked.

        **The subsections are not the same shape, and that is the
        point.** What a card *leaves* is read off its own words — the
        braces are in the text, so the holes are a fact about the card
        and there is nothing to decide. That one is a readout: the
        holes, and what will go in each of them. What the card *is*
        once they are filled — all of it, as a student meets it, folded
        away until it is asked for — is the third, and a list to read
        down rather than a preface to the holes it was appended to.
        What a card *fills* is nowhere in its words and nothing can be
        read off: it is the teacher's answer, so that one is the list
        they answer it on.

        0.161 had both as tick lists, which made the first one a list
        of every blank in the language with two of them ticked — and a
        tick beside `{{verb}}` on a card that has no verb in it says
        the card has something to do with verbs, under a heading that
        says these are the blanks in this card. Neither was true. */}
      <div className="at-formblock at-mt5">
        <div className="at-formhead">
          {/* Named for what it does on each kind of card (0.740, the
              owner's choice): a word is used in sentences; a sentence has
              blanks. */}
          <span className="at-formnum">{sentence ? "Blanks other cards fill" : "How sentences can use this card"}</span>
          {/* On a sentence, a fact about it — how many blanks, how many
              sentences it makes — and kept while it is read (0.759). */}
          <span className="at-formrole" data-fact={sentence ? "" : undefined}>
            {!sentence && strayHoles.length
              ? "Only a sentence can have a blank."
              : sentence && holes.length
                ? `${plural(holes.length, "blank")} · ${
                    /* Every filling the card has, counted — not the examples
                       drawn, which the list below says for itself and which
                       stop at a ceiling. "Met as three sentences" was what
                       this said while three were printed, on a card met as
                       two hundred. */
                    starved.length ? "nothing fills it yet" : `met as ${plural(combos, "sentence")}`
                  }`
                : sentence
                  ? "no blank in it yet"
                  /* The same line however many tags the card has: it says
                     what the section is for, and the tags below say which. */
                  : "A sentence can leave a gap for any word in a group, like colours or foods."}
          </span>
        </div>

        {/* ---- a blank on a card that is not a sentence ----

            Only a sentence may have one, and this is where a word that has
            got one says so. It is a refusal and not a warning: the save is
            off until it is answered, because the two things it could mean
            are opposite and only the teacher knows which. Both answers are
            named, in the order they are likely — a card with braces typed
            into it is usually a sentence somebody has just started
            writing.

            It replaces the old silence, which was the app answering for
            them: a word with braces in it was quietly renamed a sentence,
            and on a word with a table under it that hid the table and
            offered to drop every box in it. */}
        {!sentence && strayHoles.length > 0 && (
          <>
            <p className="at-formneed unmet">
              {`${strayHoles.map((s) => `{{${s}}}`).join(" and ")} ${
                strayHoles.length > 1 ? "are blanks" : "is a blank"
              }, and only a sentence can have one.`}
            </p>
            {/* One way out, since 0.187: what kind of card this is was
                answered before the screen opened, so there is nothing here
                to call a sentence. */}
            <Help>Take the braces out of its words, or start a new card and pick Sentence.</Help>
          </>
        )}

        {/* Each half of this section, and each half of each half, is a
            subsection of its own: a panel with its name ruled across the
            top, rather than a coloured line that read as a label on
            whatever happened to follow it. */}
        {sentence && (
          <div className="at-part">
        <p className="at-groupline">Blanks in this card</p>

        {sentence && holes.length > 0 && (
          <>
            {/* Named, because it is the reason the card is never
                asked and the teacher cannot see it from here. */}
            {(() => {
              /* Said by cause, because each has its own way out: nothing
                 fills the name; the words that do keep the forms asked for
                 out of sentences on their own cards; or none of them has a
                 form of the kind this blank asks for. See whyStarved. */
              const by = (why: string) => starved.filter((slot) => (starvedWhy[slot] || "nothing") === why);
              const none = by("nothing").concat(starved.filter((slot) => starvedWhy[slot] === ""));
              const kept = by("kept-out");
              const shapeless = by("no-such-form");
              const asked = (slot: string) => rowsLine(lang, blankRows[slot] || []);
              return (
                <>
                  {none.length > 0 && (
                    <p className="at-formneed unmet">
                      Nothing fills <BlankNames names={none} joiner="or" /> yet, so
                      this card cannot be practised. Write a card that says it fills
                      it.
                    </p>
                  )}
                  {kept.map((slot) => (
                    <p className="at-formneed unmet" key={`kept-${slot}`}>
                      <BlankNames names={[slot]} /> asks for the {asked(slot)}, and the
                      words behind it keep those forms out of sentences. Tick
                      &ldquo;Inside sentence cards&rdquo; on those forms, or change what
                      the blank uses below.
                    </p>
                  ))}
                  {shapeless.map((slot) => (
                    <p className="at-formneed unmet" key={`shape-${slot}`}>
                      <BlankNames names={[slot]} /> asks for the {asked(slot)}, and no
                      word behind it has one written. Write those forms on a word,
                      or change what the blank uses below.
                    </p>
                  ))}
                </>
              );
            })()}
            <Help>One card, met as a sentence for every word that fills it. {locked ? null : <BlanksGuide lang={lang} />}</Help>
          </>
        )}

        {/* The holes the card has, as facts about it — each one saying,
            when it is pointed at, what will be put in it. */}
        {sentence && holes.length > 0 && (
          <div className="at-blankrow">
            {holes.map((slot) => (
              <BlankChip key={slot} slot={slot} values={fillers[slot] || []} lang={lang} />
            ))}
          </div>
        )}

        {/* ---- which tenses a blank asks its verbs for ----

            The one thing in this subsection that is not a readout, and it
            is here because it is a fact about the blank rather than about
            the words behind it: "Yesterday {{name}} {{verb}} an apple" is
            met as the present, the past and the command one after another,
            and two of those say something nobody means. The sentence is
            the only place that can say so — the verb card is right to
            carry every tense, and the frame is what fixes when it
            happened.

            Only where there is something to ask: a blank with no tensed
            word behind it, and a language whose verbs take one form, are
            offered nothing rather than an empty list of ticks. See
            tensedBlanks.

            Nothing ticked is every tense, which is what a card written
            before this says and what a frame about nothing in particular
            wants — so unticking the last one is how a teacher takes the
            narrowing off, and there is no third state to explain. */}
        {sentence && holes.map((slot) => {
          const spec = tensed.get(slot);
          if (!spec) return null;
          const all = blankRows[slot] || [];
          const picked = all.filter((r) => !isEnd(r));
          const kept = all.filter(isEnd);
          const rows = tensesOf(spec);
          return (
            <Field
              key={slot}
              label={<>Tenses the <BlankNames names={[slot]} /> blank is asked in</>}
              hint={
                picked.length
                  ? `Only the ${rowsLine(lang, picked)}.`
                  : rows.some((t) => t.onlyWhenTicked)
                    ? `Any tense but the ${rowsLine(lang, rows.filter((t) => t.onlyWhenTicked).map((t) => t.id))}, which is used only where it is ticked.`
                    : "Any tense, until you tick one or more."
              }
            >
              <CheckList
                options={rows.map((t) => ({ id: t.id, title: t.label || t.id }))}
                chosen={picked}
                onToggle={(id, wasOn) =>
                  setBlankRow(
                    slot,
                    kept.concat(
                      wasOn ? picked.filter((r) => r !== id) : rows.map((t) => t.id).filter((r) => r === id || picked.includes(r)),
                    ),
                  )
                }
              />
              {/* A form with no English of its own — the subjunctive, see
                  VerbExample — ticked here: what the English should say
                  for it, and, where that is {{verb-to}} with nobody in
                  the sentence to want, whose wish it is. */}
              {rows.some((t) => t.examples && picked.includes(t.id)) && (
                <SubjunctiveEnglish
                  slot={slot}
                  spec={spec}
                  english={String((main && main.en) || "")}
                  alone={!partnerOf(main, holes, slot)}
                  wish={blankWish[slot] || ""}
                  onWish={(who) => setBlankWishFor(slot, who)}
                />
              )}
            </Field>
          );
        })}

        {/* ---- whether a blank's words carry a pronoun on the end ----

            Where some word behind the blank has its attached pronouns
            written out — "name", and "my name, your name" — the sentence
            says which it wants, as it says which tenses. Asked when the
            blank is put in, and here so it can be changed. A blank that
            has not said, which is every sentence written before this,
            takes both. */}
        {sentence && holes.map((slot) => {
          const seen = endsBehind.get(slot);
          const endRow = [...endRows][0];
          if (!seen || !endRow) return null;
          const said = (blankRows[slot] || []).filter(isEnd);
          const value = said.includes(BARE_ROW) ? "bare" : said.length ? "ends" : null;
          return (
            <Field
              key={`ends-${slot}`}
              label={<>What <BlankNames names={[slot]} /> uses</>}
              hint={
                value
                  ? "For every word in this blank."
                  : "Both, until you choose: the word itself and its forms with a pronoun on the end."
              }
            >
              <RadioGroup
                quiet
                label={`What ${slot} uses`}
                name={`ends-${slot}`}
                options={[
                  { value: "bare", label: "Main form", note: seen.word || undefined },
                  {
                    value: "ends",
                    label: "With a pronoun on the end",
                    note: seen.ends.length ? `${seen.ends.join(", ")}\u2026` : undefined,
                  },
                ]}
                value={value}
                onChange={(v) => setBlankEnds(slot, v === "bare" ? [BARE_ROW] : [endRow])}
              />
            </Field>
          );
        })}

        {/* ---- which blank a blank agrees with ----

            The first other blank, unless the teacher says otherwise.
            Palestinian Arabic drops the pronoun before an adjective —
            "thirsty, I want water" with no "I" — so the adjective has to
            follow the verb, which comes second; and a verb beside its object should follow
            nothing and go through its persons. Offered under each blank
            whose words change to agree, never a choice that would have a
            blank end up following itself. See slotLinks.

            A sentence's only blank has nothing to follow, and is asked
            the one question left: its words as written, or every form of
            them in turn — "what is {{this}}?" as هاد, هاي and هدول. */}
        {sentence && holes.length === 1 && agreeing.has(holes[0]) && (() => {
          const slot = holes[0];
          const said = blankLinks[slot] === NO_PARTNER ? NO_PARTNER : "";
          return (
            <Field
              key={`agrees-${slot}`}
              label={<>Which forms <BlankNames names={[slot]} /> uses</>}
              hint={
                said === NO_PARTNER
                  ? "Every form of its words in turn — masculine, feminine, plural."
                  : "Its words as written, for a sentence that writes out the word they describe."
              }
            >
              <RadioGroup
                quiet
                label={`Which forms ${slot} uses`}
                name={`agrees-${slot}`}
                options={[
                  { value: "", label: "Main form", note: "as written" },
                  { value: NO_PARTNER, label: "Every form in turn", note: "a sentence each" },
                ]}
                value={said}
                onChange={(v) => setBlankLink(slot, v)}
              />
            </Field>
          );
        })()}
        {sentence && holes.length > 1 && holes.map((slot) => {
          if (!agreeing.has(slot)) return null;
          const said = blankLinks[slot] || "";
          const unlinked = { ...blankLinks };
          delete unlinked[slot];
          const byRule = partnerOf({ ...main, agrees: unlinked }, holes, slot);
          const others = holes.filter((s) => s !== slot && !linkLoops(blankLinks, slot, s));
          return (
            <Field
              key={`agrees-${slot}`}
              label={<>What the <BlankNames names={[slot]} /> blank agrees with</>}
              hint={
                said === NO_PARTNER
                  ? "Nothing: every form of its words in turn."
                  : said
                    ? "Its words take the form that blank calls for."
                    : "The first other blank, until you choose."
              }
            >
              <RadioGroup
                quiet
                label={`What the ${slot} blank agrees with`}
                name={`agrees-${slot}`}
                options={[
                  {
                    value: "",
                    label: "The first other blank",
                    note: byRule ? <BlankNames names={[byRule]} /> : "nothing, here",
                  },
                  ...others.map((s) => ({ value: s, label: <BlankNames names={[s]} /> })),
                  { value: NO_PARTNER, label: "Nothing", note: "every form in turn" },
                ]}
                value={said}
                onChange={(v) => setBlankLink(slot, v)}
              />
            </Field>
          );
        })}

        {/* Still possible on a card written before the button, or by
            typing the braces by hand, so still said — in one line. Only on
            a sentence: on a word every blank is already the wrong thing to
            have, and saying the fields disagree about them as well would be
            two complaints where there is one thing to do. */}
        {sentence && trouble && (
          <p className="at-formneed unmet">
            {trouble.missing.length ? (
              <>
                {fieldName(trouble.field, lang)} is missing{" "}
                <BlankNames names={trouble.missing} /> — every field with words
                in it leaves the same blanks.
              </>
            ) : (
              <>
                {fieldName(trouble.field, lang)} names{" "}
                <BlankNames names={trouble.extra} />, which no other field does.
              </>
            )}
          </p>
        )}

        {/* A sentence before its first blank, which is a real state and
            used to be an impossible one: a card with no braces in it read
            as a word, so this screen could not be reached from it. What it
            says is where the blanks are put in, which is beside the words
            themselves rather than here. */}
        {sentence && holes.length === 0 && (
          <Help>None yet. Tap &ldquo;+ Blank&rdquo; under a line to leave a gap that other cards fill.</Help>
        )}

        {sentence && holes.length > 0 && (main.clips || []).length > 0 && (
          <Help>
            Listening exercises are not offered on a card with a blank in it:
            the recording says one of the words, and the next asking wants another.
            The recording is kept, and comes back if the blank goes.
          </Help>
        )}
          </div>
        )}

        {/* ---- the card with its blanks filled ----

            Its own named subsection, because it is not a fact about the
            holes: it is the card itself, as a student will meet it, with
            every blank standing as one of the words actually behind it.
            It sat above the holes as a wordless preface to them, which is
            where the one thing on this screen worth reading down was
            hardest to recognise as a thing to read. All of them, each in
            the script, in how it is said and in what it means, and
            nothing else on the line — so the list is read as a list.

            Folded, and the heading is what opens it: all of them is as
            many sentences as there are words behind the blanks, which is
            a screenful on the smallest card that has any, and the rest of
            the section is underneath it.

            Only on a card that leaves a blank: a card with no hole in it
            is met as what it says, and a heading offering examples of it
            would be a heading over the card's own words. */}
        {sentence && holes.length > 0 && (
          <div className="at-part">
            {/* The one heading here that is a control, because it is the
                one that has something behind it: what it says while it is
                shut is how many sentences the card is met as, which is the
                answer a teacher wants oftener than the sentences
                themselves. */}
            <Pressable
              className="at-groupline at-groupfold"
              aria-expanded={examplesOpen}
              onClick={() => setExamplesOpen((v) => !v)}
            >
              <span>Sentences students will see</span>
              <span className="at-groupcount">
                {combos ? plural(combos, "example") : "none yet"}
              </span>
              <Icon name={examplesOpen ? "chevronUp" : "chevronDown"} size={24} />
            </Pressable>
            {examplesOpen && (asked.length > 0 ? (
              <>
                <ol className="at-asked">
                  {asked.map((line, i) => (
                    <li className="at-askedline" key={i}>
                      <span className="at-askedsays">
                        <AskedScript line={line} lang={lang} />
                        <AskedMeanings en={line.en} />
                      </span>
                    </li>
                  ))}
                </ol>
                {/* Only where a card is met as more sentences than a screen
                    will draw — see EXAMPLES_CEILING. Said rather than left
                    to be counted, because a list that stopped without
                    saying so is a list a teacher would read as all of them. */}
                {combos > EXAMPLES_CEILING && (
                  <Help>
                    The first {plural(asked.length, "example")} of{" "}
                    {plural(combos, "example")}, which is as many as one screen
                    will draw.
                  </Help>
                )}
                {onlyMain && (
                  <Help>Only the main form of {onlyMain.words.join(", ")} is used here.</Help>
                )}
                {/* Where these go next. Since 0.246 a sentence reaches a
                    student only once a teacher has read it — see review.ts
                    — and this list is where a teacher first meets them, so
                    it says where they are approved. */}
                <Help>Students see these sentences only once you approve them.</Help>
              </>
            ) : (
              <Help>None yet.</Help>
            ))}
          </div>
        )}

        {/* ---- the card's ID ----

            The name this one card answers to, which is the other half of
            how a blank is filled: a group is a set of words a sentence
            will take any of, and this is the one word it asks for. Here
            rather than at the top of the screen because that is what it is
            for — a teacher looking for how this card gets borrowed finds
            both answers in one section. */}
        {/* Read with no name, the box goes too, not only what is in it. */}
        {locked && !word.refName && !String(word.ref || "").trim() ? (
          <IdBox word={word} />
        ) : (
          <div className="at-part">
            <IdBox word={word} />
          </div>
        )}

        {/* The other job. Named and always on screen, so that a teacher
            looking for where a word is offered to other cards finds the
            question rather than the absence of it — on a card that leaves
            a blank of its own, what they find is the reason there is
            nothing to answer. */}
        {/* Not drawn at all on a card that cannot fill a blank (0.740, the
            owner's choice): a box that does not apply is not shown. */}
        {canFill && (
        <div className="at-part">
        {locked ? null : <p className="at-groupline">Blanks this card can fill</p>}

          <>
            {holes.length > 0 && (
              <p className="at-formneed unmet">
                This card leaves a blank of its own, so it fills none while it
                does — these names do nothing until the blank above goes.
              </p>
            )}

            <Help>Wherever a sentence has a blank for one of these groups, this card can fill it.</Help>

            <TagList
              word={word}
              rows={offered}
              full={full}
              open={tagsOpen}
              onOpen={() => setTagsOpen(true)}
              onClose={() => setTagsOpen(false)}
              /* The box that creates a custom tag, under that heading: it
                 was at the top of the section, over the default tags it
                 has nothing to do with. */
              maker={
                !holes.length && !full ? (typed, onType) => (
                  <BlankNameBox
                    label="Find or make a group"
                    placeholder="Find a group, or name a new one"
                    value={typed}
                    onType={onType}
                    /* Every name already on the list, the default tags
                       included — a tag called `noun` would be a second
                       thing answering to `{{noun}}` — and every ID a card
                       answers to, for the same reason (see refsTaken). */
                    taken={offered
                      .map((b) => b.name)
                      .concat(word.defaultTags.map((t) => t.name))
                      .concat(word.refsTaken)
                      .concat(word.refName ? [word.refName] : [])}
                    onName={addFill}
                  />
                ) : undefined
              }
            />

          </>
        </div>
        )}
        {capitals && <CapitalsLine on={capitals.on} onChange={capitals.onChange} />}
      </div>
      {/* And the two questions that are about cards this screen is not
          editing, so neither can be answered beside the row it came
          from: where a rename follows the name to, and whether a group
          comes off the collection. */}
      {/* Drawn in the tag sheet instead while that is open, so they stand
          over it. */}
      {!tagsOpen && <RenameAsk word={word} />}
      {!tagsOpen && <StripAsk word={word} />}
    </>
  );
}

/*
 * The recording screens, over the editor rather than instead of it:
 * closing one puts the form back exactly as it was left, scroll position
 * included. Drawn by the shell after the Screen, so they stand above it.
 */
function RecordingOverlays({ word, talk }: { word: WordDraft; talk: SceneDraft }) {
  const { recordingCell, setRecordingCell, cellHere, setCells, shownSpec } = word;
  const { lines, recordingLine, setRecordingLine, setLine } = talk;
  return (
    <>
    {/* Above the editor rather than instead of it: closing it puts the
        form back exactly as it was left, scroll position included. */}
    {recordingLine !== null && lines[recordingLine] && (
      <RecordingScreen
        name={String(lines[recordingLine].ar || "") || `line ${recordingLine + 1}`}
        form={lines[recordingLine]}
        voices={(lines[recordingLine] as { voices?: Record<string, string> }).voices || {}}
        onChange={(next) => setLine(recordingLine, { ...lines[recordingLine], ...next })}
        onClose={() => setRecordingLine(null)}
      />
    )}
    {/* A form's own screen used to stand here. Recordings belong to an
        accepted answer now, and ScriptAnswers opens theirs itself — it
        owns the rows they are written into, and a screen reaching past it
        into the card would be overwritten by the next keystroke. */}
    {recordingCell && cellHere && (
      <RecordingScreen
        /* Named by the word in the cell — the button that opens this is
           off until there is one. The cell's name in the table stands in
           only if that word has since been cleared. */
        name={
          String(cellHere.ar || "") ||
          [recordingCell.ofLabel, cellLabel(shownSpec, recordingCell)].filter(Boolean).join(" · ")
        }
        form={cellHere}
        voices={cellHere.voices || {}}
        onChange={(next) =>
          setCells((x) =>
            x.map((c) =>
              c.row === recordingCell.row &&
              c.col === recordingCell.col &&
              String(c.of || "") === recordingCell.of
                ? { ...c, ...next }
                : c,
            ),
          )
        }
        onClose={() => setRecordingCell(null)}
      />
    )}
    </>
  );
}

/*
 * What a save carries, off the two drafts.
 *
 * The table's cells go back into the one list of forms they came out of: a
 * cell is a sub-form, and the save path has no idea there is such a thing
 * as a verb or a pronoun on the end of a word. Only the table on screen, so
 * changing which one the card lays out puts the other away rather than
 * saving a hidden one — and a card can never be saved carrying both.
 *
 * The name only where it was asked for — a verb whose own word is a cell
 * of its table, and a sentence — because every other card is named by its
 * own word, and a name left behind from a card that briefly was one of the
 * two would go on labelling it.
 */
export function writtenCard({ word, talk, shape, chosen }: {
  word: WordDraft;
  talk: SceneDraft;
  shape: CardShape;
  chosen: string[];
}) {
  const scene = shape === "scene";
  const { shownSpec, ownForms, tableCells, keptFrames = [], forms, note, name, uses, fills, category, refName, spread, stripped, writtenExamples = [], writtenTenseExamples = [] } = word;
  /* And the verb's own sentences back on the end, exactly as they were
     found: this screen does not write them, so the whole of what it owes
     them is not to lose them — see initialFrames. */
  const written = (shownSpec ? ownForms.concat(tableCells as typeof forms) : ownForms)
    .concat(keptFrames as typeof forms);
  return {
    forms: written,
    note,
    /* What the teacher says it is — asked only of a word. A conversation
       has turns where a word has a part of speech, and a sentence is not a
       word at all: what fills its blanks is other cards, and a sentence
       that claimed to be a noun would be offering itself to fill one. */
    category: shape === "word" ? category : "",
    /* And whether it is a sentence, which until 0.176 was worked out from
       the braces every time the card was read rather than being the
       teacher's answer to keep. Carried as a plain yes or no, so a
       sentence with no blank in it yet is still one — which is the state
       every sentence passes through while it is being written, and the one
       the old reading could not hold. */
    sentence: shape === "sentence",
    /* And who it is said to, where the teacher picked: "" is the app's own
       reading of it, and clears a pick taken off. */
    saidTo: shape === "sentence" ? word.saidTo : "",
    /* And what to call it: every card has a name of its own. A scene's is
       its title, saved with the scene. */
    name: scene ? "" : name.trim(),
    /* And the examples its subjunctive is practised in, on a verb that
       has the row — each as read, with whose wish it is settled where
       its English asks, and who it was written for. See VerbExample. */
    examples: shape === "word" ? writtenExamples.map((ex: VerbExample) => {
      const wish = wishOf(ex, shownSpec);
      return {
        ar: ex.ar.trim(),
        ...(String(ex.lat || "").trim() ? { lat: String(ex.lat).trim() } : {}),
        en: ex.en.trim(),
        ...(wish ? { wish } : {}),
        ...(String(ex.as || "").trim() ? { as: String(ex.as).trim() } : {}),
      };
    }) : [],
    /* And those of its other tenses, as each was read. */
    tenseExamples: shape === "word" ? writtenTenseExamples as TenseExample[] : [],
    decks: chosen,
    uses,
    fills,
    /* The ID the teacher gave it, which another card's blank may ask for
       by name. A conversation is not borrowed by anybody — its turns are
       the lesson — so it carries none. */
    ref: scene ? "" : refName,
    /* And that its word needs no vowel marks, where the teacher said so
       and it still has none (0.770). Absent otherwise, which clears it. */
    ...(shape === "word" && word.marksNotNeeded ? { marksNotNeeded: true } : null),
    /* And the renames the teacher said should follow the name into every
       other card. The editor holds one card and saves one card; this is
       what it hands the screen that holds the rest. */
    spread: scene ? [] : spread,
    /* And the groups the teacher took off the collection altogether, which
       travel the same way and are applied after the renames. */
    stripped: scene ? [] : stripped,
    /*
     * And whether the card is a question at all, which is no longer a
     * question anybody is asked.
     *
     * `drill` is card-wide and reaches further than the per-form ticks
     * do: a card marked as a value stays out of the matching grids and
     * out of the wrong answers a learner is asked to tell apart, not
     * merely out of the deal. It used to be a tick of its own in the
     * Blanks block, which asked the same question as the ticks under
     * each form in different words and in another place. So it is read
     * off them: a card is a question exactly while something on it is
     * asked on its own. A card opened with it off is read back the same
     * way — see asValue.
     */
    drill: written.some(partAsked),
    /* A text has nobody in it and nobody's part to play, and every line
       of it is the first speaker's, which is what a scene with no speakers
       reads. What only the screen needed — that a line's sentence has
       gone — stays on the screen. */
    scene: scene
      ? {
          title: talk.title.trim(),
          sceneKind: talk.sceneKind || CONVERSATION,
          /* A text's song; a conversation never has one. */
          song: talk.text ? talk.song : null,
          speakers: talk.text ? [] : talk.speakers,
          you: talk.text ? null : talk.you,
          lines: talk.written.map(({ lost: _lost, ...l }) => (talk.text ? { ...l, who: 0 } : l)),
        }
      : null,
  };
}

/* ------------------------------------------------------------------
   The four editors

   One per kind of card, and each is only a list: which blocks, in which
   order, over the draft it is handed. Nothing in here asks what kind of
   card it is looking at — the shell below decided that by choosing which
   of the four to draw — so a block is never shown or hidden by a flag
   inside another block, which is what made the one big editor hard to
   keep right.

   Switching a new card between these (word to verb and back, say)
   redraws the blocks; what was typed is in the draft and comes back, an
   open keypad or grammar panel does not. That is accepted: the old fixed
   layout kept those open across a switch only by keeping every kind's
   blocks on the same screen at once.
   ------------------------------------------------------------------ */

/** A word or phrase: its forms, then its blanks and the words it teaches. */
function WordEditor({ word, lang, allCards, selfId }: {
  word: WordDraft;
  lang: Lang;
  allCards: Card[];
  selfId: string;
}) {
  const locked = useContext(Locked);
  if (locked) {
    const dims = answerDims(lang, word.category);
    const rows: ReadRow[] = word.forms.map((f, i) => ({ key: String(i), name: `Form ${i + 1}`, form: f, dims }));
    const hero = word.forms[0];
    return (
      <>
        <FormsSection key="read" lang={lang} bare={onlyTheHero(rows, hero)}>
          <ReadForms lang={lang} rows={rows} hero={hero} />
        </FormsSection>
        <WordsUsed lang={lang} text={word.main.ar} cards={allCards} selfId={selfId} chosen={word.uses} onChange={word.setUses} />
      </>
    );
  }
  return (
    <>
      {word.tableMissing ? (
        <Help>
          In {lang.name} this kind of word lays nothing out: it is the word and whatever forms you
          write. Saying what it is still matters — it is how a sentence knows what may stand in its
          blanks.
        </Help>
      ) : null}
      <FormsSection lang={lang}>
        {word.forms.map((f, i) => (
          <FormBlock
            key={i}
            word={word}
            lang={lang}
            index={i}
            form={f}
            title={`Form ${i + 1}`}
            role=""
          />
        ))}
        <AddFormButton word={word} lang={lang} />
      </FormsSection>
      <WordsUsed
        lang={lang}
        text={word.main.ar}
        cards={allCards}
        selfId={selfId}
        chosen={word.uses}
        onChange={word.setUses}
      />
    </>
  );
}

/*
 * A verb: its table first, then any form the card already carried outside
 * the table. Where the language cites a cell of the table as the dictionary
 * form, the card's own word is that cell and has no block of its own — and
 * what to call the card instead is asked up in "This card", with the other
 * facts about the card. No form can be added: a verb's forms are its
 * table, and a spelling is an accepted answer, not a form.
 */
function VerbEditor({ word, lang, allCards, selfId }: {
  word: WordDraft;
  lang: Lang;
  allCards: Card[];
  selfId: string;
}) {
  /* Where the table stands in for the verb's own word, that word has no
     block here — and on the usual verb, with nothing outside its table,
     that left a "Forms" heading over nothing. So the section is drawn only
     when some form is left to show in it. */
  const shown = word.forms.map((f, i) => ({ f, i })).filter(({ i }) => !(i === 0 && word.standsIn));
  const locked = useContext(Locked);
  return (
    <>
      <TableBlock word={word} lang={lang} />
      {locked ? (
        shown.some(({ f }) => formWritten(f)) && (() => {
          const rows: ReadRow[] = shown.map(({ f, i }) => ({ key: String(i), name: i === 0 ? "The verb" : `Form ${i + 1}`, form: f, dims: answerDims(lang, word.category) }));
          /* The box shows the verb's first form only where nothing of the
             table stands in for it. */
          const hero = word.cells.some(formWritten) ? undefined : word.forms[0];
          return (
            <FormsSection key="read" lang={lang} bare={onlyTheHero(rows, hero)}>
              <ReadForms lang={lang} rows={rows} hero={hero} />
            </FormsSection>
          );
        })()
      ) : shown.length > 0 && (
        <FormsSection lang={lang}>
          {shown.map(({ f, i }) => (
            <FormBlock
              key={i}
              word={word}
              lang={lang}
              index={i}
              form={f}
              title={i === 0 ? "The verb" : `Form ${i + 1}`}
              role=""
            />
          ))}
        </FormsSection>
      )}
      <WordsUsed
        lang={lang}
        text={word.main.ar}
        cards={allCards}
        selfId={selfId}
        chosen={word.uses}
        onChange={word.setUses}
      />
    </>
  );
}

/*
 * A word with a table of its forms beside it that cites nothing — an
 * adjective's feminine and plural. The verb's editor without the verb: no
 * name to list it under, and the card's own word keeps its block, because
 * the table is forms of it rather than a stand-in for it. No form can be
 * added, for the reason a verb's cannot: the table is the forms, and a
 * spelling is an accepted answer. A form the card already carries is still
 * shown rather than quietly dropped.
 */
function TableEditor({ word, lang, allCards, selfId }: {
  word: WordDraft;
  lang: Lang;
  allCards: Card[];
  selfId: string;
}) {
  const locked = useContext(Locked);
  if (locked) {
    const spec = word.shownSpec;
    const rows = spec ? tensesOf(spec) : [];
    const persons = spec ? personsOf(spec) : [];
    const cellAt = (row: string, col: string) =>
      (word.cells.find((c) => c.row === row && c.col === col && !String(c.of || "")) || NO_CELL) as Record<string, any>;
    const table: ReadRow[] = [
      { key: "0", name: cap(baseName(spec)), form: word.forms[0] || {}, dims: answerDims(lang, word.category) },
      ...rows.flatMap((row) => persons.map((person) => {
        const name = person.label || person.id;
        return { key: `${row.id}|${person.id}`, name: cap(rows.length > 1 ? `${row.label} · ${name}` : name), form: cellAt(row.id, person.id) };
      })),
      ...word.forms.slice(1).map((f, j) => ({ key: String(j + 1), name: `Form ${j + 2}`, form: f, dims: answerDims(lang, word.category) })),
    ];
    return (
      <>
        <FormsSection key="read" lang={lang} bare={onlyTheHero(table, word.forms[0])}>
          <ReadForms lang={lang} rows={table} hero={word.forms[0]} />
          {table.filter((r) => !formWritten(r.form)).map((r) => <Unfilled key={r.key} name={r.name.toLowerCase()} />)}
        </FormsSection>
        <WordsUsed lang={lang} text={word.main.ar} cards={allCards} selfId={selfId} chosen={word.uses} onChange={word.setUses} />
      </>
    );
  }
  return (
    <>
      {/* Four sections, one per shape of the word, and the card's own word
          is the first of them. It was "Form 1", then "The main form", and
          both were the app naming its own layout while the three boxes
          under it were named after the language — so it is named after the
          language too, out of `VerbSpec.base`.

          And no line under the heading. It said what the word was and
          where its other shapes were written; the headings below say both,
          in fewer words and in the language's own. A sentence explaining a
          screen is worth having exactly while the screen cannot say it
          itself. */}
      <FormsSection lang={lang}>
        <FormBlock
          word={word}
          lang={lang}
          index={0}
          form={word.forms[0] || {}}
          title={cap(baseName(word.shownSpec))}
          role=""
          /* Named out loud like the shapes below it: four panels of the
             same fields under four headings are four boxes called "Arabic"
             to anybody reading the screen aloud, and a heading is not a
             label. */
          of={baseName(word.shownSpec).toLowerCase()}
          canCopy={false}
        />
        <AgreementFields word={word} lang={lang} />
        {/* A loose form from before the table: still shown, still
            removable, and still numbered, because there it really is one of
            several. It comes after the shapes so that the paradigm stays
            together. */}
        {word.forms.slice(1).map((f, j) => (
          <FormBlock
            key={j + 1}
            word={word}
            lang={lang}
            index={j + 1}
            form={f}
            title={`Form ${j + 2}`}
            role=""
            canCopy={false}
          />
        ))}
      </FormsSection>
      <WordsUsed
        lang={lang}
        text={word.main.ar}
        cards={allCards}
        selfId={selfId}
        chosen={word.uses}
        onChange={word.setUses}
      />
    </>
  );
}

/*
 * A word with pronouns on its end: the word editor with a table of them
 * under every form. Its own editor rather than a switch inside the word's,
 * so that the shell's choice is the one place the kinds are told apart.
 */
function AttachedEditor({ word, lang, allCards, selfId }: {
  word: WordDraft;
  lang: Lang;
  allCards: Card[];
  selfId: string;
}) {
  const locked = useContext(Locked);
  if (locked) {
    const dims = answerDims(lang, word.category);
    const rows: ReadRow[] = word.forms.flatMap((f, i) => [{ key: String(i), name: `Form ${i + 1}`, form: f, dims }, ...pronounRows(word, i, f)]);
    return (
      <>
        <FormsSection key="read" lang={lang} bare={onlyTheHero(rows, word.forms[0])}>
          <ReadForms lang={lang} rows={rows} hero={word.forms[0]} />
          {!anyPronouns(word) && <Unfilled name={pronounsName(word)} />}
        </FormsSection>
        <WordsUsed lang={lang} text={word.main.ar} cards={allCards} selfId={selfId} chosen={word.uses} onChange={word.setUses} />
      </>
    );
  }
  return (
    <>
      <FormsSection lang={lang}>
        {word.forms.map((f, i) => (
          <FormBlock
            key={i}
            word={word}
            lang={lang}
            index={i}
            form={f}
            title={`Form ${i + 1}`}
            role=""
          >
            <PronounTable word={word} lang={lang} index={i} form={f} />
          </FormBlock>
        ))}
        <AddFormButton word={word} lang={lang} />
      </FormsSection>
      <WordsUsed
        lang={lang}
        text={word.main.ar}
        cards={allCards}
        selfId={selfId}
        chosen={word.uses}
        onChange={word.setUses}
      />
    </>
  );
}

/*
 * What the word works like, by three words that do (0.888, the owner's
 * 6a, 7a and 8f): the choice that decides which boxes a noun has. Named by
 * example because "collective" and "uncountable" are words a teacher may
 * not know, and the line under it gives the name and what it means. The
 * middle one only in a language that makes one word from the other, whose
 * own pair it shows.
 */
const KIND_LABEL: Record<NounKind, string> = { countable: "A book", collective: "Grapes", uncountable: "Water" };

function NounKindRow({ lang, kinds, value, onPick, shelved }: {
  lang: Lang;
  kinds: NounKind[];
  value: NounKind;
  onPick: (kind: NounKind) => void;
  /** How many written forms a save would now remove. */
  shelved: number;
}) {
  if (kinds.length < 2) return null;
  const pair = lang.collective;
  const script = { fontFamily: lang.fontStack };
  const said: Record<NounKind, Node> = {
    countable: "Countable: a book, two books, books.",
    collective: pair ? (
      <>
        Collective: one word for the kind, another for a single one, like{" "}
        <bdi lang={lang.id} style={script}>{pair[0]}</bdi> and <bdi lang={lang.id} style={script}>{pair[1]}</bdi>.
      </>
    ) : null,
    uncountable: "Uncountable: you can\u2019t put a number before it.",
  };
  return (
    <Field label="It works like">
      <Segmented
        data-el="noun-kind"
        label="It works like"
        options={kinds.map((k) => ({ value: k, label: KIND_LABEL[k] }))}
        value={value}
        onChange={onPick}
      />
      <Help>
        {said[value]}
        {shelved ? ` Saving removes the ${shelved === 1 ? "other form" : `${shelved} other forms`} written here; change back to keep ${shelved === 1 ? "it" : "them"}.` : ""}
      </Help>
    </Field>
  );
}

/*
 * A noun: one box per shape of the word, already marked — the singular,
 * the plural and the pair — and a side for each gender where it is a
 * person or an animal. See nounBoxes.
 *
 * The attached editor laid out by the language rather than by the teacher.
 * Each box is a form with its own pronouns on the end, as before; what has
 * gone is "Add a form", for the reason an adjective has none: the boxes are
 * the forms, and a second spelling of one of them is a second accepted
 * answer in its box. An empty box is never asked. A form the card already
 * carries that fits no free box is still shown, under them, with its
 * grammar where it can be changed — mark it as a box that is free and it
 * moves there.
 */
function NounEditor({ word, lang, allCards, selfId }: {
  word: WordDraft;
  lang: Lang;
  allCards: Card[];
  selfId: string;
}) {
  const { forms, nounBoxList, nounPlaced, emptyBox, fillBox, nounKind, nounKinds, setNounKind, moveToGeneral, setBoxGender, shelvedForms } = word;
  const grapes = nounKind === "collective";
  /* The boxes that say their own gender, on a card where the word for the
     kind and the word for one can differ in it. */
  const genderDim = grapes ? answerDims(lang, word.category).find((d) => d.field === "gender") || null : null;
  const ownGender = (box: NounBox) => (genderDim && (box.number === GENERAL || box.number === "singular") ? genderDim : null);
  /* A person has every box twice, a side for each gender, and opened
     wherever something was written it was a screen of fields and pronoun
     tables before anything else the card says. So every box starts under
     its name, written in or not, and opens where the teacher asks. */
  const person = String((forms[0] || {}).human || "") === "person";
  const locked = useContext(Locked);
  if (locked) {
    const rows: ReadRow[] = [];
    const empty: string[] = [];
    for (const box of nounBoxList) {
      const i = box.key in nounPlaced.at ? nounPlaced.at[box.key] : -1;
      if (i < 0 || !formWritten(forms[i])) {
        empty.push(box.title.toLowerCase());
        continue;
      }
      const dim = ownGender(box);
      rows.push({ key: box.key, name: box.title, form: forms[i], ...(dim ? { dims: [dim] } : null) });
      if (!box.unasked) rows.push(...pronounRows(word, i, forms[i], true));
    }
    nounPlaced.extras.forEach((i, k) => {
      rows.push({
        key: String(forms[i].id || `extra-${i}`),
        name: nounPlaced.extras.length > 1 ? `Other form ${k + 1}` : "Other form",
        form: forms[i],
        dims: answerDims(lang, word.category),
      });
      rows.push(...pronounRows(word, i, forms[i], true));
    });
    return (
      <>
        <FormsSection key="read" lang={lang} bare={nounKind === "countable" && onlyTheHero(rows, word.forms[0])}>
          {nounKind === "countable" ? null : <p className="at-readfact">{grapes ? "Collective" : "Uncountable"}</p>}
          <ReadForms lang={lang} rows={rows} hero={nounKind === "countable" ? word.forms[0] : undefined} />
          {empty.map((name) => <Unfilled key={name} name={name} />)}
          {!anyPronouns(word) && <Unfilled name={pronounsName(word)} />}
        </FormsSection>
        <WordsUsed lang={lang} text={word.main.ar} cards={allCards} selfId={selfId} chosen={word.uses} onChange={word.setUses} />
      </>
    );
  }
  return (
    <>
      <FormsSection lang={lang} folded={person}>
        {/* Over the boxes, because it decides which there are. */}
        <NounKindRow lang={lang} kinds={nounKinds} value={nounKind} onPick={setNounKind} shelved={shelvedForms} />
        {nounKind !== "countable" ? null : (
          <Help>
            A word for a group goes in the box the words beside it agree with:
            &ldquo;family&rdquo; in Singular, &ldquo;people&rdquo; in Plural.
          </Help>
        )}
        {nounBoxList.map((box) => {
          const i = box.key in nounPlaced.at ? nounPlaced.at[box.key] : -1;
          const f = i >= 0 ? forms[i] : emptyBox(box);
          return (
            <FormBlock
              /* By the box and not by where its form sits: the card's own
                 word can change places with another box's (see leadFirst),
                 and the box being typed into must not be drawn afresh under
                 the teacher's fingers. */
              key={box.key}
              word={word}
              lang={lang}
              index={i}
              form={f}
              title={box.title}
              /* What to write, then — where the box is asked and nothing is
                 in it yet — that it is not asked until it is. A box that is
                 never asked on its own (the plural after three to ten) says
                 so in its own line, so only that line. */
              role={[box.help || "", i < 0 && !box.unasked ? "Empty — never asked." : ""].filter(Boolean).join(" ")}
              of={box.title.toLowerCase()}
              canCopy={false}
              canRemove={box.number !== GENERAL}
              /* Already marked: the box says what it is. A card whose answers
                 disagree with each other keeps the question, so what it says
                 can still be read and changed. */
              dims={i >= 0 && !formSays(f) ? undefined : []}
              onFill={(next) => fillBox(box, next)}
            >
              {ownGender(box) ? (
                <GrammarToggles
                  dims={[{ ...(ownGender(box) as GrammarDim), required: false }]}
                  values={{ gender: (formSays(f) || f).gender }}
                  onPick={(_, value) => setBoxGender(box, value)}
                />
              ) : null}
              {/* The one box whose word is easily typed in the wrong place:
                  a card made before there was a box for it. */}
              {grapes && box.number !== GENERAL && i >= 0 && formWritten(f) && !forms.some((g) => isGeneral(g) && formWritten(g)) ? (
                <p className="at-help">
                  <Pressable className="at-linkbtn" data-el="move-to-general" onClick={() => moveToGeneral(i)}>Move to In general</Pressable>
                </p>
              ) : null}
              {/* Not under a box whose word is only said inside a counted
                  phrase: nobody says "my tiyyām". */}
              {i >= 0 && !box.unasked && <PronounTable word={word} lang={lang} index={i} form={f} />}
            </FormBlock>
          );
          /* A box nearly every noun leaves empty — the plural after three
             to ten — had a fold of its own wrapped round it. Every box
             folds under its name now, and opens where it is written in, so
             it is one more of them. */
        })}
        {nounPlaced.extras.map((i, k) => (
          <FormBlock
            key={String(forms[i].id || `extra-${i}`)}
            word={word}
            lang={lang}
            index={i}
            form={forms[i]}
            title={nounPlaced.extras.length > 1 ? `Other form ${k + 1}` : "Other form"}
            role={k === 0 ? "In no box: its grammar matches none of them, or a box that is already filled." : ""}
            canCopy={false}
          >
            <PronounTable word={word} lang={lang} index={i} form={forms[i]} />
          </FormBlock>
        ))}
      </FormsSection>
      <WordsUsed
        lang={lang}
        text={word.main.ar}
        cards={allCards}
        selfId={selfId}
        chosen={word.uses}
        onChange={word.setUses}
      />
    </>
  );
}

/*
 * What a blank does to a card, for the teacher writing one (0.869, 21a):
 * a link, and the sheet it opens. The points are the practice's own rules,
 * so a change to one of those changes what is said here.
 */
export function BlanksGuide({ lang }: { lang: Lang }) {
  const [open, setOpen] = useState(false);
  const agrees = categoriesOf(lang).some((c) => agreementOf(lang, c.id));
  const points: [string, string][] = [
    ["One card, many sentences.", "4 foods and 3 describing words make 12."],
    ["One progress for them all.", "Each right answer brings a different sentence, with every blank changed. Students usually meet about 4 before the card counts as learnt, and the rest in reviews."],
    ["About 6 is a good size.", "For example 3 words in one blank and 2 in the other. To practise more, make a second card."],
    ["You approve each sentence.", "Students never see one you haven\u2019t approved."],
    ["Words come first.", "A word goes in a blank only once a student has practised it by itself."],
    ...(agrees ? [["Gender and number match by themselves,", "if they are filled in on the words\u2019 own cards."] as [string, string]] : []),
  ];
  return (
    <>
      <button type="button" className="at-linkbtn" data-el="blanks-guide" onClick={() => setOpen(true)}>How blanks work ›</button>
      {open ? (
        <PickSheet title="How blanks work" onClose={() => setOpen(false)}>
          {points.map(([head, text]) => <Help key={head} className="at-mt3"><b>{head}</b> {text}</Help>)}
        </PickSheet>
      ) : null}
    </>
  );
}

/*
 * A sentence: what it says, and the blanks other cards fill in it.
 *
 * "{{noun}} is heavy" is a sentence somebody can say about anything heavy,
 * which is what makes it worth more than one sentence learnt whole — and
 * writing one has until now meant typing the braces by hand into three
 * fields and hoping. Its own editor, so that what the card is for is what
 * is on screen: the words, then the blanks with what fills each and the
 * sentences a student will actually be asked.
 *
 * What to call it is asked up in "This card", as it is on a verb and for
 * the same reason: what is saved on the card is a frame with a hole in it,
 * so a list of sentences reads as a list of holes unless the teacher says
 * what each one is for — which is a fact about the card rather than about
 * its words.
 *
 * No part of speech and no table, because a sentence is not a word. No
 * button to add another form either — a second way of saying the same
 * sentence is a second sentence — though a card that already carries one
 * still shows it rather than having it quietly dropped.
 */
/*
 * Who a sentence with "you" in it is said to (0.891, the owner's 1a).
 *
 * English has one *you* where the language has several, so a question asked
 * from the English says which under it. The app reads it off the sentence
 * where it can — see said-to.ts — and says here what it read; the teacher
 * picks where it cannot, or read it wrong. Read from this teacher's cards,
 * so a student without that verb may see nothing until it is picked, which
 * is why the line says so.
 */
const LISTENER_NAME: Record<string, string> = {
  "you-m": "A man", "you-f": "A woman", "you-pl": "Several people", "you-pl-f": "Several women",
};

function ListenerRow({ word, lang, allCards }: { word: WordDraft; lang: Lang; allCards: Card[] }) {
  const locked = useContext(Locked);
  const people = listenersOf(lang);
  const main = word.main as Record<string, any>;
  const en = String(main.en || "");
  const ar = String(main.ar || "");
  const held = useMemo(() => heldPersons(allCards, lang), [allCards, lang]);
  if (!people.length || word.holes.length || (!asksListener(en) && !word.saidTo)) return null;
  const read = saidToPerson(listenerOf({ ar, en, lang, ...held }));
  const line = saidToPerson(word.saidTo) || read;
  /* Read, the box at the top says it, under the sentence. */
  if (locked) return line ? <p className="at-cardherolisted" data-el="card-said-to">{line}</p> : null;
  return (
    <Field label="Said to">
      <select className="at-input" aria-label="Who the sentence is said to" data-el="said-to" value={word.saidTo} onChange={(e) => word.setSaidTo(e.target.value)}>
        <option value="">{read ? `From the sentence: ${read.replace(/^Said to /, "")}` : "Not said"}</option>
        {people.map((p) => <option key={p} value={p}>{LISTENER_NAME[p]}</option>)}
      </select>
      <Help>
        {word.saidTo
          ? `Students see \u201c${line}\u201d under the question.`
          : read
          ? `Students who have this verb see \u201c${read}\u201d under the question. Pick it here to show it to everyone.`
          : "The sentence doesn\u2019t show which \u201cyou\u201d it is. Pick one and students see it under the question."}
      </Help>
    </Field>
  );
}

function SentenceEditor({ word, lang, allCards, selfId }: {
  word: WordDraft;
  lang: Lang;
  allCards: Card[];
  selfId: string;
}) {
  /*
   * The sheet, and where what it hands back is to go.
   *
   * One sheet for the whole card rather than one per field: it is the same
   * question wherever it is asked from, and the field that asked is
   * remembered instead — as the thing to do with the answer, so the sheet
   * itself knows nothing about fields. Held here rather than in each bar,
   * because a sheet raised from inside a field would be unmounted by the
   * very change it makes.
   */
  const [putting, setPutting] = useState<{ put: (name: string) => void } | null>(null);
  /*
   * The blanks a chip is offered for: the ones this card already writes,
   * in any of its fields, plus none.
   *
   * The card's own word and not the form in hand, so the bar under form
   * two offers what form one leaves — which is the rule the save enforces
   * ("every field with words in it leaves the same blanks") shown as the
   * one tap that keeps it.
   */
  const wiring: BlankWiring = {
    names: word.holes,
    /* A blank whose verbs take the subjunctive is put into the English as
       person, verb or to + verb — the form has no English of its own. */
    english: word.holes.flatMap((h) => {
      const row = examplesRowOf(word.tensed.get(h) || null);
      return row && (word.blankRows[h] || []).includes(row) ? [`${h}-who`, `${h}-plain`, `${h}-to`] : [h];
    }),
    onNew: (put) => setPutting({ put }),
  };
  /* A number blank already in the sentence, tapped: its ranges, to change. */
  const [changing, setChanging] = useState<string | null>(null);
  const tapBlank = (name: string) => {
    if (readSpan(name)) setChanging(name);
  };
  /* Read, the sentence itself is in the box at the top (0.760, the
     owner's 4a), so it is not drawn again here unless it has more in it
     than the box shows. */
  const locked = useContext(Locked);
  return (
    <BlankTap.Provider value={tapBlank}>
      {word.forms.map((f, i) => (locked && i === 0 && oneOfEach(f)) ? null : (
        <FormBlock
          key={i}
          word={word}
          lang={lang}
          index={i}
          form={f}
          title={i === 0 ? "The sentence" : `Form ${i + 1}`}
          role={
            i === 0
              ? "This is the sentence, with a blank where a word goes."
              : "Another way of saying it."
          }
          blanks={wiring}
        />
      ))}
      {locked ? null : <ListenerRow word={word} lang={lang} allCards={allCards} />}
      {!locked && word.holes.length > 1 ? (
        <Notice>
          {/* One run of text: the notice lays its children side by side. */}
          <span>
          <b>{word.combos ? `${plural(word.holes.length, "blank")} · ${plural(word.combos, "sentence")}, one progress.` : `${plural(word.holes.length, "blank")}, one progress.`}</b>{" "}
          {word.combos > 4 ? "Students usually meet about 4 before it\u2019s learnt. " : ""}
          <BlanksGuide lang={lang} />
          </span>
        </Notice>
      ) : null}
      {changing && (
        <BlankScreen
          lang={lang}
          offers={word.blankOffer}
          behindOf={word.behindOf}
          start={readSpan(changing)}
          taken={word.holes.filter((h) => h !== changing)}
          onPick={(name) => word.renameBlank(changing, name)}
          onClose={() => setChanging(null)}
        />
      )}
      {putting && (
        <BlankScreen
          lang={lang}
          offers={word.blankOffer}
          behindOf={word.behindOf}
          onPick={(name, rows) => {
            putting.put(name);
            /* And where the way it is read narrows the blank — a noun with
               or without a pronoun on its end — the narrowing, in place of
               any the blank had on that question and beside its tenses. */
            if (rows) word.setBlankEnds(name, rows);
          }}
          onClose={() => setPutting(null)}
        />
      )}
      <WordsUsed
        lang={lang}
        text={word.main.ar}
        cards={allCards}
        selfId={selfId}
        chosen={word.uses}
        onChange={word.setUses}
        sentence
      />
    </BlankTap.Provider>
  );
}

/** A scene: what it is, then its lines in order, then who is who. */
/* ------------------------------------------------------------------
   A text's song (0.843)

   One music file a text is sung to, added by the teacher, heard above the
   whole text by the learner. Sent the moment it is chosen, as a picture is,
   but never kept on this device to send later: it is megabytes, and the
   hold is sized for recordings. So adding one needs a connection.
   ------------------------------------------------------------------ */

/* The files chosen in this tab, by hash, so a teacher hears a song the
   moment it is added rather than fetching back what they just sent. */
const SONG_FILES = new Map<string, Blob>();

/** How long a music file plays, in seconds; 0 where it can't be played. */
export function songLength(blob: Blob): Promise<number> {
  return new Promise((res) => {
    let url = "";
    let done = false;
    const end = (n: number) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
      res(n);
    };
    const timer = setTimeout(() => end(0), 10000);
    try {
      url = URL.createObjectURL(blob);
      const el = new Audio();
      el.preload = "metadata";
      el.addEventListener("loadedmetadata", () => end(Number.isFinite(el.duration) && el.duration > 0 ? el.duration : 0));
      el.addEventListener("error", () => end(0));
      el.src = url;
    } catch (e) {
      end(0);
    }
  });
}

/* Where a teacher's screen hears a song: the file chosen here, or the
   server's copy, fetched on the first press of play. */
async function teacherSongUrl(hash: string) {
  const here = SONG_FILES.get(hash);
  if (here) return URL.createObjectURL(here);
  const r = await API.getClip(hash, true);
  const blob = r && r.data ? base64ToBlob(r.data) : null;
  return blob ? URL.createObjectURL(blob) : null;
}

/** The lines of a text as the timing panel needs them (0.844). */
export type SongTimingLines = { id: string; text: string; at: number[] }[];

/*
 * Timing the lines (0.844; a screen of its own since 0.847): the song
 * plays, and the teacher taps each line as it begins — the line itself,
 * not a "next" button, so a chorus is tapped each time it comes round and
 * a missed line is just tapped late.
 *
 * Its own screen because, inside the text's form, the Publish bar sat over
 * the lines and Done, and a tap meant for a line could publish the text
 * half timed. Here the player is held at the top, Undo and Done at the
 * foot, and the line to tap next is kept in the middle as the song goes.
 *
 * A time once tapped can be picked and moved earlier or later by half a
 * second, or taken away, and "Watch as a student" plays the song with the
 * lines lit as a learner will see them, before Done. Undo steps back
 * through all of it. Kept here until Done; leaving changes nothing.
 */
const NUDGE = 0.5;
/* A tapped time to the tenth, "0:02.4": a nudge of half a second has to
   show, and whole seconds would hide it. */
const tenthClock = (t: number) => {
  const tenths = Math.round(t * 10);
  return `${songClock(Math.floor(tenths / 10))}.${tenths % 10}`;
};

function SongTiming({ player, lines, lang, onDone, onCancel }: {
  player: SongPlayer;
  lines: SongTimingLines;
  lang?: Lang;
  onDone: (marks: Record<string, number[]>) => void;
  onCancel: () => void;
}) {
  const [marks, setMarks] = useState<Record<string, number[]>>(() =>
    Object.fromEntries(lines.map((l) => [l.id, cleanMarks(l.at)])),
  );
  /* Every change before this one, newest last, for Undo. */
  const [was, setWas] = useState<Record<string, number[]>[]>([]);
  /* The line tapped last, so the one after it is the cue. */
  const [last, setLast] = useState<string | null>(null);
  /* A time picked to move or take away: its line and the time. */
  const [picked, setPicked] = useState<{ id: string; t: number } | null>(null);
  const [watching, setWatching] = useState(false);
  const [hint, setHint] = useState(false);
  const playing = player.state === "playing";
  const hush = () => { if (player.state === "playing") player.toggle(); };
  const nextId = last ? (lines[lines.findIndex((l) => l.id === last) + 1] || { id: "" }).id : lines.length ? lines[0].id : "";
  const sungNow = watching ? lineAt(lines.map((l) => ({ id: l.id, at: marks[l.id] || [] })), player.time) : null;
  const focus = watching ? sungNow : playing ? nextId : null;
  const rows = useRef<Record<string, HTMLLIElement | null>>({});
  useEffect(() => {
    const el = focus ? rows.current[focus] : null;
    if (el && typeof el.scrollIntoView === "function") el.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [focus]);
  const script = lang
    ? { lang: lang.id, dir: "auto" as const, style: { fontFamily: lang.fontStack, ...scriptVars(lang) } }
    : { dir: "auto" as const };
  const change = (next: Record<string, number[]>) => {
    setWas((x) => x.concat([marks]));
    setMarks(next);
  };
  const tap = (id: string) => {
    if (watching) return;
    if (!playing) {
      setHint(true);
      return;
    }
    setHint(false);
    const t = Math.round(player.time * 10) / 10;
    change({ ...marks, [id]: cleanMarks([...(marks[id] || []), t]) });
    setLast(id);
  };
  const move = (by: number) => {
    if (!picked) return;
    const list = (marks[picked.id] || []).filter((m) => m !== picked.t);
    const t = Math.max(0, Math.round((picked.t + by) * 10) / 10);
    change({ ...marks, [picked.id]: cleanMarks([...list, t]) });
    setPicked({ id: picked.id, t });
    player.playFrom(Math.max(0, t - 1));
  };
  const drop = () => {
    if (!picked) return;
    change({ ...marks, [picked.id]: (marks[picked.id] || []).filter((m) => m !== picked.t) });
    setPicked(null);
  };
  const undo = () => {
    const back = was[was.length - 1];
    if (!back) return;
    setWas((x) => x.slice(0, -1));
    setMarks(back);
    setPicked(null);
  };
  const timed = lines.filter((l) => (marks[l.id] || []).length > 0).length;
  const footer = watching ? (
    <Button size="sm" className="at-songtimingbtn" data-el="song-timing-stop-watching" onClick={() => {
      hush();
      setWatching(false);
    }}>Back to timing</Button>
  ) : (
    <>
      <Button variant="ghost" size="sm" className="at-songtimingbtn" onClick={undo} disabled={!was.length}>Undo</Button>
      <Button size="sm" className="at-songtimingbtn" data-el="song-timing-done" onClick={() => {
        hush();
        onDone(Object.fromEntries(lines.map((l) => [l.id, marks[l.id] || []])));
      }}>Done</Button>
    </>
  );
  return (
    <Screen title={watching ? "As a student sees it" : "Time the lines"} onBack={() => {
      hush();
      onCancel();
    }} backIcon="close" backLabel="Leave without saving the timing" rise className="at-songtimingscreen" footer={footer}>
      <div className="at-songtiming" data-el="song-timing">
        <div className="at-songtimingbar">
          <SongBar player={player} />
          {watching ? (
            <Help>The lines light up as they are sung.</Help>
          ) : hint ? (
            <Help>Press play first.</Help>
          ) : (
            <Help>Play the song and tap each line as it begins. A line sung again is tapped again. Tap a time to move it.</Help>
          )}
        </div>
        <ol className="at-timelines">
          {lines.map((l) => {
            const at = marks[l.id] || [];
            const lit = watching ? l.id === sungNow : l.id === nextId && playing;
            return (
              <li key={l.id} ref={(el) => { rows.current[l.id] = el; }}>
                <button type="button" className={`at-timeline${lit ? " next" : ""}`} onClick={() => tap(l.id)} disabled={watching}>
                  <span className="at-timelinetext" {...script}>{l.text}</span>
                  {!at.length && !watching && <span className="at-timelinemarks">tap when it starts</span>}
                </button>
                {at.length > 0 && !watching && (
                  <div className="at-timemarks">
                    {at.map((n) => {
                      const on = !!picked && picked.id === l.id && picked.t === n;
                      return (
                        <button key={n} type="button" className={`at-timemark${on ? " on" : ""}`} aria-pressed={on}
                          aria-label={`Sung at ${tenthClock(n)}${on ? ", picked" : ""}`}
                          onClick={() => setPicked(on ? null : { id: l.id, t: n })}>
                          {tenthClock(n)}
                        </button>
                      );
                    })}
                  </div>
                )}
                {picked && picked.id === l.id && !watching && (
                  <div className="at-row at-timenudge" data-el="song-timing-nudge">
                    <Button variant="ghost" size="sm" onClick={() => move(-NUDGE)}>Earlier</Button>
                    <Button variant="ghost" size="sm" onClick={() => move(NUDGE)}>Later</Button>
                    <Button variant="ghost" size="sm" icon="delete" onClick={drop}>Remove</Button>
                  </div>
                )}
              </li>
            );
          })}
        </ol>
        {!watching && timed > 0 && (
          <div className="at-row">
            <Button variant="ghost" size="sm" icon="play" data-el="song-timing-watch" onClick={() => {
              setPicked(null);
              setWatching(true);
              player.playFrom(songStart(lines.map((l) => ({ at: marks[l.id] || [] }))));
            }}>Watch as a student</Button>
            <Button variant="ghost" size="sm" onClick={() => {
              change(Object.fromEntries(lines.map((l) => [l.id, []])));
              setLast(null);
              setPicked(null);
            }}>Clear all</Button>
          </div>
        )}
      </div>
    </Screen>
  );
}

/** A text's song, to add, hear, replace or remove — and, given `timing`,
    its lines to time (0.844). Replacing or removing the song is the
    caller's to clear the timing on, in the same change. */
export function SongField({ song, onSong, timing, lang }: {
  song: Song | null;
  onSong: (song: Song | null) => void;
  timing?: { lines: SongTimingLines; onMarks: (marks: Record<string, number[]>) => void };
  lang?: Lang;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [timingOpen, setTimingOpen] = useState(false);
  const locked = useContext(Locked);
  const now = songOf({ song });
  const player = useSong(now, teacherSongUrl);
  const timedCount = timing ? timing.lines.filter((l) => cleanMarks(l.at).length > 0).length : 0;

  async function add(file: File | undefined | null) {
    if (!file) return;
    setError("");
    const mime = songMime(file.name, file.type);
    if (!mime) {
      setError("That isn't a kind of file every phone can play. Use an MP3 or M4A file.");
      return;
    }
    if (file.size > MAX_SONG_BYTES) {
      setError(`That file is ${megabytes(file.size)}. A song can be up to 8 MB.`);
      return;
    }
    setBusy(true);
    try {
      const length = await songLength(file);
      if (!(length > 0)) {
        setError("That file couldn't be played. Use an MP3 or M4A file.");
        return;
      }
      const hash = await hashOf(file);
      /* The type every phone knows it by, not the file's own: some phones
         report none, and a recording with none is taken for another kind. */
      const read = await blobToDataUrl(file);
      const data = `data:${mime};base64,${read.slice(read.indexOf(",") + 1)}`;
      try {
        await API.putSong(hash, data);
      } catch (e) {
        setError(noConnection(e) ? "Adding a song needs a connection. Try again when you're online." : API.explain(e));
        return;
      }
      SONG_FILES.set(hash, file);
      onSong(songField(hash, songName(file.name), length));
    } catch (e) {
      setError(API.explain(e));
    } finally {
      setBusy(false);
    }
  }

  const picker = (label: string) => (
    <label className={`at-btn sm ghost${busy ? " off" : ""}`} data-el="song-pick">
      <Icon name="add" />
      {busy ? "Sending the song…" : label}
      <input
        type="file"
        accept="audio/mpeg,audio/mp4,audio/aac,audio/x-m4a,.mp3,.m4a,.aac"
        className="at-hidden"
        disabled={busy}
        onChange={(e) => {
          const f = e.target.files && e.target.files[0];
          e.target.value = "";
          void add(f);
        }}
      />
    </label>
  );

  /* The timing opens over everything, as a screen of its own (0.847); the
     field stays where it is underneath. */
  const timingScreen = now && timing && timingOpen && !locked ? (
        <SongTiming
          player={player}
          lines={timing.lines}
          lang={lang}
          onCancel={() => setTimingOpen(false)}
          onDone={(marks) => {
            timing.onMarks(marks);
            setTimingOpen(false);
          }}
        />
  ) : null;

  return (
    <div className="at-songfield" data-el="song-field">
      {now ? (
        <>
          <p className="at-songfieldname">{`${now.name} · ${songClock(now.secs)}`}</p>
          <SongBar player={player} />
          {timing && (
            <p className="at-songfieldtimed" data-el="song-timed">
              {timedCount ? `${timedCount} of ${timing.lines.length} lines timed` : "Not timed"}
            </p>
          )}
          {/* What timing buys (0.848, the owner's 16a): a line is heard on
              its own for a listening question only once it is timed. */}
          {timing && !locked && timedCount < timing.lines.length && (
            <Help data-el="song-untimed-note">
              {timedCount
                ? "Lines that aren't timed get no listening questions. Time them to give learners some."
                : "Time the lines to give learners listening questions."}
            </Help>
          )}
          {!locked && (
            <div className="at-row">
              {timing && (
                <Button variant="ghost" size="sm" onClick={() => setTimingOpen(true)}>
                  {timedCount ? "Time the lines again" : "Time the lines"}
                </Button>
              )}
              {picker("Replace")}
              <Button variant="ghost" size="sm" icon="delete" onClick={() => onSong(null)}>
                Remove
              </Button>
            </div>
          )}
          {timing && !locked && <Help>Replacing or removing the song clears the timing.</Help>}
        </>
      ) : locked ? null : (
        <>
          <div className="at-row">{picker("Add the song")}</div>
          <Help>An MP3 or M4A file, up to 8 MB. Only add music you may share with your students.</Help>
        </>
      )}
      {error ? <Notice kind="error">{error}</Notice> : null}
      {timingScreen}
    </div>
  );
}

function SceneEditor({ talk, lang, allCards, selfId }: {
  talk: SceneDraft;
  lang: Lang;
  allCards: Card[];
  selfId: string;
}) {
  const [picking, setPicking] = useState(false);
  return (
    <>
      <SceneBlock talk={talk} />
      {talk.lines.map((l, i) => (
        <TurnBlock
          key={i}
          talk={talk}
          lang={lang}
          allCards={allCards}
          selfId={selfId}
          index={i}
          line={l}
        />
      ))}
      <div className="at-row">
        <Button
          variant="ghost"
          size="sm"
          onClick={talk.addLine}
          icon="add"
        >
          {talk.text ? "Add a sentence" : "Add a line"}
        </Button>
        <Button variant="ghost" size="sm" onClick={() => setPicking(true)} icon="add">
          Pick a sentence card
        </Button>
      </div>

      {talk.text && (
        <div className="at-formblock">
          <div className="at-formhead">
            <span className="at-formnum">The song (optional)</span>
          </div>
          <SongField
            song={talk.song}
            lang={lang}
            /* Another song, or none: the old one's timing means nothing. */
            onSong={(s) => {
              talk.setSong(s);
              talk.setLines((x) => x.map(({ at: _gone, ...l }) => l));
            }}
            timing={{
              lines: talk.lines
                .filter((l) => String(l.ar || "").trim())
                .map((l) => ({ id: String(l.id), text: String(l.ar || ""), at: Array.isArray(l.at) ? l.at : [] })),
              onMarks: (marks) =>
                talk.setLines((x) => x.map((l) => {
                  const { at: _old, ...rest } = l;
                  const at = cleanMarks(marks[String(l.id)]);
                  return at.length ? { ...rest, at } : rest;
                })),
            }}
          />
        </div>
      )}

      <CastBlock talk={talk} lang={lang} allCards={allCards} />

      <Help className="at-mt3">
        No recordings needed. A scene with none is still drilled every
        way there is; where a line has one, it can be heard as well as
        read.
      </Help>

      {picking && (
        <SentencePicker
          lang={lang}
          allCards={allCards}
          selfId={selfId}
          onPick={(c) => talk.pickSentence(c)}
          onClose={() => setPicking(false)}
        />
      )}
    </>
  );
}

/*
 * The cast: every member, the lines it is in, and how many words could
 * play it — and the scene read through once, filled the way a student
 * will first meet it.
 *
 * Counted from the teacher's own collection the way the review list
 * counts, so a member with no word behind it is found here and not by a
 * student who is never shown the scene. Two ways that happens are said
 * outright: nothing fits every blank a member plays, and fewer different
 * words than there are members of one kind — two people who would have to
 * be the same person.
 */
function CastBlock({ talk, lang, allCards }: { talk: SceneDraft; lang: Lang; allCards: Card[] }) {
  /* Worked out again only when something a filling reads has changed, not
     on every keystroke in a field it does not: a scene's cast walks the
     whole collection. */
  const shape = JSON.stringify(
    talk.written.map((l) => [l.id, l.ar, l.en, l.lat, l.roles || null, l.tenses || null]),
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const scene = useMemo(() => ({ lines: talk.written }), [shape]);
  const wiring = useMemo(() => {
    const owners = new Map<string, { card: Record<string, any>; form: Record<string, any> }>();
    return {
      card: scene,
      poolOf: (line: Record<string, any>) => {
        const { values, owner } = reviewPool(line, allCards, lang);
        for (const [k, v] of owner) owners.set(k, v);
        return values;
      },
      ownerOf: (v: Value) => owners.get(String(v.id || v.ar)) || null,
      langFor: () => lang,
    };
  }, [scene, allCards, lang]);
  const report = useMemo(() => castReport(wiring), [wiring]);
  const example = useMemo(() => {
    if (!report.members.length) return null;
    const took = castFill({ ...wiring, turn: 0 });
    return took ? filledScene(scene, took) : null;
  }, [wiring, report, scene]);
  if (!report.members.length) return null;
  return (
    <div className="at-formblock">
      <div className="at-formhead">
        <span className="at-formnum">Who is who</span>
        <span className="at-formrole">The scene&rsquo;s blanks, filled once for the whole scene.</span>
      </div>
      <ul className="at-blanklist">
        {report.members.map((m) => (
          <li key={m.member}>
            <div className="at-castrow">
              <b>{cap(m.label)}</b>
              <span className="at-sheetnote">
                {m.parts.length === 1 ? "line" : "lines"}{" "}
                {[...new Set(m.parts.map((p) => p.line + 1))].join(", ")}
              </span>
              <em className={m.words ? "" : "unmet"}>
                {m.words ? `${plural(m.words, "word")} could be ${m.label}` : "No word fits every blank this plays"}
              </em>
            </div>
          </li>
        ))}
      </ul>
      {report.short.map((base) => (
        <p className="at-formneed unmet" key={base}>
          There are not enough different words for every {base} here to be somebody else.
        </p>
      ))}
      {example ? (
        <Field label="How it reads with blanks filled" lede="The first way a student meets it. Each time round it is filled differently.">
          {talk.text ? (
            /* A text reads as the paragraph a student is shown. */
            <div className="at-scene prose">
              <p className="at-arabic phrase" lang={lang.id} dir={lang.direction}
                style={{ fontFamily: lang.fontStack, direction: lang.direction }}>
                {proseOf(example.lines, "ar")}
              </p>
              <p className="at-scenemeaning">
                {proseOf(example.lines, "en")}
              </p>
            </div>
          ) : (
          <div className="at-scene">
            {example.lines.map((line: Record<string, any>, i: number) => (
              <div className="at-sceneline" key={line.id || i}>
                <div className="at-scenesaid">
                  <p className="at-arabic phrase" lang={lang.id} dir={lang.direction}
                    style={{ fontFamily: lang.fontStack, direction: lang.direction }}>
                    {line.ar}
                  </p>
                  {line.en ? <p className="at-scenemeaning">{asMeaning(line.en)}</p> : null}
                </div>
              </div>
            ))}
          </div>
          )}
        </Field>
      ) : (
        <p className="at-formneed unmet">
          As it stands this scene cannot be filled, so students are not shown it. Each line on its
          own may still be fine: look at the counts above.
        </p>
      )}
    </div>
  );
}

/*
 * A sentence card, chosen to be the next line.
 *
 * Every sentence in the scene's language, with its blanks as pills and one
 * way it is filled underneath, so a teacher can see what the line will say
 * before choosing it. Searched by its name and its words.
 */
function SentencePicker({ lang, allCards, selfId, onPick, onClose }: {
  lang: Lang;
  allCards: Card[];
  selfId: string;
  onPick: (card: Card) => void;
  onClose: () => void;
}) {
  const [typed, setTyped] = useState("");
  const sentences = useMemo(
    () =>
      allCards.filter(
        (c) => String(c.id) !== selfId && !isDialog(c) && isSentence(c) && (!c.lang || c.lang === lang.id),
      ),
    [allCards, selfId, lang.id],
  );
  const q = typed.trim().toLowerCase();
  const shown = q
    ? sentences.filter((c) => cardMatches(c, q))
    : sentences;
  const exampleOf = (c: Card) => {
    const part = leadOf(c) as Record<string, any>;
    if (!slotsOf(part).length) return null;
    return sentencesOf(c, part, allCards, lang, 1).list[0] || null;
  };
  return (
    <Screen title="Pick a sentence card" onBack={onClose} backLabel="Back to the scene" rise className="blanks">
      <p className="at-hint">
        The sentence becomes the next line. Its words stay the sentence card&rsquo;s, so editing the
        card changes every scene it is in.
      </p>
      <SearchBox
        value={typed}
        autoFocus
        placeholder="Find a sentence"
        aria-label="Find a sentence"
        onChange={setTyped}
      />
      <ul className="at-blanklist">
        {shown.map((c) => {
          const ex = exampleOf(c);
          return (
            <li key={c.id}>
              <button
                data-sentence={c.id}
                onClick={() => {
                  onPick(c);
                  onClose();
                }}
              >
                <b className="at-picksentence" lang={lang.id} dir={lang.direction} style={{ fontFamily: lang.fontStack }}>
                  <WithHoles text={leadOf(c).ar} />
                </b>
                {c.name ? <span className="at-sheetnote">{c.name}</span> : null}
                <span>
                  <WithHoles text={asMeaning(leadOf(c).en)} />
                </span>
                {ex ? <em>For example: {asMeaning(ex.en) || ex.ar}</em> : null}
              </button>
            </li>
          );
        })}
      </ul>
      {!shown.length && (
        <Help>
          {sentences.length
            ? "No sentence card matches that."
            : `There are no sentence cards in ${lang.name} yet. Make one from New card, then pick it here.`}
        </Help>
      )}
    </Screen>
  );
}

/*
 * The card's own word, put into the cell that stands in for it.
 *
 * On a language that cites a cell the block asking for the word is not
 * shown, so the word has to be somewhere the teacher can see and edit it,
 * and the cell a dictionary would list it under is that place. Run when a
 * plain word is first called a verb, and when a card written before this
 * is opened — a table whose cited cell nobody ever filled would otherwise
 * hide the card's word behind a block that is no longer on screen.
 *
 * Never over a cell that already says something: a table the teacher has
 * filled in knows better than a word field they have not looked at in
 * weeks. Never from an empty word either, which is every new card.
 */
const seedCited = (
  cells: Record<string, any>[],
  word: Record<string, any> | null | undefined,
  spec: VerbSpec | null | undefined,
  /* The names already spoken for on this card — its forms and its other
     cells — so the cell this mints cannot answer to one of them. */
  taken: { id?: string }[] = [],
): Record<string, any>[] => {
  const to = citationOf(spec);
  if (!to || !word || !String(word.ar || "").trim()) return cells;
  if (cells.some((c) => c.row === to.row && c.col === to.col && String(c.ar || "").trim())) return cells;
  return cells
    .filter((c) => !(c.row === to.row && c.col === to.col))
    .concat([{
      ...blankForm(),
      ar: word.ar || "",
      en: word.en || "",
      lat: word.lat || "",
      clips: word.clips || [],
      slowClips: word.slowClips || [],
      ...(word.voices ? { voices: word.voices } : null),
      row: to.row,
      col: to.col,
      /* Named like every other cell — see initialCells. */
      id: formName(cells.concat(taken as any)),
    }]);
};

/*
 * Which of the three is being made — asked before the editor opens.
 *
 * It was the first field *inside* the editor, which put a teacher in a
 * screen for making a card and then asked what sort of card it was going
 * to be. The three are not variations on one form: a conversation has
 * speakers and turns where a word has forms, a sentence has blanks and
 * fills nothing, and each is dealt and filled by a different path. So the
 * question belongs before the door, and what opens is a screen for making
 * that one — titled with it, laid out for it, and asking nothing further
 * about it.
 *
 * A screen rather than a menu because each answer needs a line saying what
 * it is, which is the same reason what kind of word it is, is a list of
 * rows; and because this is the one decision about a card that cannot be
 * taken back once it is saved (see shapeChoices), so it is worth the tap
 * it costs to read the three.
 */
export function NewCardKind({ onPick, onClose }: {
  onPick: (shape: CardShape) => void;
  onClose: () => void;
}) {
  /* Nothing is chosen to begin with. A card is one of three things and the
     app has no opinion about which; a preselected answer here would be the
     app answering the one question it cannot work out. */
  const [shape, setShape] = useState<CardShape | null>(null);
  return (
    <Screen title="New card" onBack={onClose}>
      <RadioGroup
        label="What kind of card is this?"
        name="new-card-kind"
        options={shapeChoices()}
        value={shape}
        onChange={setShape}
      />
      <Help>
        It cannot be changed afterwards: a card is what a student&rsquo;s
        record of it hangs on, and what other cards&rsquo; blanks are
        written against.
      </Help>
      <div className="at-row at-mt5">
        <Button variant="ghost" onClick={onClose}>
          Cancel
        </Button>
        <Button variant="primary" disabled={!shape} onClick={() => shape && onPick(shape)}>
          Start the card
        </Button>
      </div>
    </Screen>
  );
}

/*
 * "Keeps its capital letters": one tick, on a word or phrase.
 *
 * A word dropped into a sentence is written the way English writes it: a
 * capital at the start, none in the middle — "I like coffee", not "I like
 * Coffee". The words English capitalises wherever they stand are the
 * teacher's to say, since the owner had the app's list of them taken out:
 * ticked, the English is left exactly as it was typed, and only raised
 * where it opens a sentence. The English only — the word being learnt is
 * cased by its own language's rule.
 */
function CapitalsLine({ on, onChange }: { on: boolean; onChange: (on: boolean) => void }) {
  /* Read and off: nothing to say, so left out and named (0.759). */
  const locked = useContext(Locked);
  if (locked && !on) return <Unfilled name="capital letters" />;
  return (
    <div className="at-part" data-el="editor-capitals">
      <CheckList
        options={[{
          id: "capitals",
          title: "Keeps its capital letters in sentences",
          note: "For words English always writes with a capital: Monday, English, TV. Left as you typed them in the middle of a sentence.",
        }]}
        chosen={on ? ["capitals"] : []}
        onToggle={(_, wasOn) => onChange(!wasOn)}
      />
    </div>
  );
}

/*
 * One card per meaning: the other cards that share this one's word or its
 * meaning, the clue that tells them apart, and the two ways to add
 * another. On the Settings tab.
 *
 * Which cards share a side is read off what is on the screen, every time,
 * rather than stored — see meanings.ts. So the line follows the typing:
 * write صَبِر into a new card and the cactus card appears under it.
 *
 * The two buttons are mirror images. "Add another meaning of صَبِر" saves
 * this card and opens a new one with the word, its forms and recordings
 * already in it and every meaning empty; "Add another Arabic word for
 * “cactus”" saves this card and opens a new one with the meaning in it and the word
 * empty. Both start in no deck: a meaning is put where it belongs, on
 * purpose.
 */
function MeaningsBlock({ lang, selfId, lead, allCards, clue, onClue, canAdd, onAnother, onOpen }: {
  lang: Lang;
  selfId: string;
  lead: Record<string, any>;
  allCards: Card[];
  clue: string;
  onClue: (text: string) => void;
  canAdd: boolean;
  onAnother: (which: "meaning" | "word") => void;
  onOpen?: (card: Card) => void;
}) {
  const locked = useContext(Locked);
  const shared = useMemo(
    () => sharedWith(allCards, { id: selfId, lang: lang.id }, lead as any),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allCards, selfId, lang.id, lead.ar, lead.en],
  );
  const named = (list: Card[], field: "en" | "ar") =>
    list.map((c, i) => {
      const said = splitAlternatives(String((leadOf(c) as Record<string, any>)[field] || "")).filter(Boolean)[0] || "(blank)";
      return (
        <span key={c.id}>
          {i ? ", " : ""}
          {onOpen ? (
            <Pressable className="at-linkbtn" data-shared={c.id} onClick={() => onOpen(c)}>
              {said} ›
            </Pressable>
          ) : (
            said
          )}
        </span>
      );
    });
  const sharing = shared.word.length + shared.meaning.length > 0;
  /* The buttons name the word and the meaning they start from, since
     "this word" did not say which language's — see buttonWord. */
  const ownWord = buttonWord(lead.ar);
  const meaning = buttonWord(lead.en);
  /* Read (0.759): which cards share it, and the clue where there is one.
     With neither, the section is left out and the clue named. */
  if (locked && !sharing && !clue.trim()) return <Unfilled name="clue" />;
  return (
    <div className="at-formblock at-mt5">
      {locked && !clue.trim() ? <Unfilled name="clue" /> : null}
      <div className="at-formhead">
        <span className="at-formnum">Meanings</span>
        <span className="at-formrole">One card for each meaning, each learnt on its own.</span>
      </div>
      {shared.word.length > 0 && (
        <p className="at-sharedline">
          <b>Same word:</b> {named(shared.word, "en")}
        </p>
      )}
      {shared.meaning.length > 0 && (
        <p className="at-sharedline">
          <b>Same {LEARNING_LANGUAGE}:</b>{" "}
          <span lang={lang.id} dir={lang.direction} style={{ fontFamily: lang.fontStack }}>
            {named(shared.meaning, "ar")}
          </span>
        </p>
      )}
      <Field
        label="Clue when another card looks or means the same"
        optional
        lede="A few words saying which meaning this card is. Shown under a question only when another card a student studies shows the same word or the same meaning."
      >
        <input
          className="at-input"
          value={clue}
          maxLength={80}
          placeholder="For example: the plant"
          aria-label="Clue"
          onChange={(e) => onClue(e.target.value)}
        />
      </Field>
      {sharing && !clue.trim() && (
        <Help>
          Without a clue, a question that could mean either card names the other one instead
          {shared.word.length
            ? ` — “More than one meaning — not ${splitAlternatives(String(leadOf(shared.word[0]).en || "")).filter(Boolean)[0] || "…"}”`
            : ""}
          .
        </Help>
      )}
      {locked ? null : (
      <div className="at-row at-mt3">
        <Button variant="ghost" size="sm" icon="add" disabled={!canAdd} onClick={() => onAnother("meaning")}>
          {ownWord ? (
            <>
              Add another meaning of{" "}
              <bdi lang={lang.id} dir={lang.direction} style={{ fontFamily: lang.fontStack }}>{ownWord}</bdi>
            </>
          ) : (
            "Add another meaning of this word"
          )}
        </Button>
        <Button variant="ghost" size="sm" icon="add" disabled={!canAdd} onClick={() => onAnother("word")}>
          {meaning
            ? `Add another ${lang.scriptLabel} word for “${meaning}”`
            : `Add another ${lang.scriptLabel} word for this meaning`}
        </Button>
      </div>
      )}
      {!locked && <Help>Either one saves this card first, then opens the new one.</Help>}
    </div>
  );
}

/*
 * Another card, as the two questions below show it (0.810, the owner's 1a
 * and 4a): its picture, its word, its English — or, with none, its
 * transliteration or "Recording only", as a tile in a deck says — and its
 * decks and status, so a teacher can tell which card it is without
 * leaving the question. With no picture, no space is kept for one.
 */
const STATUS_WORD: Record<string, string> = { draft: "Draft", review: "Ready for review" };
function OtherCard({ card, lang, modules }: { card: Card; lang: Lang; modules: Module[] }) {
  const lead = firstOfEach(leadOf(card) as Record<string, any>);
  const pics = (leadOf(card) as Record<string, any>).images;
  const pic = Array.isArray(pics) && pics.length ? String(pics[0]) : "";
  const stand = standIn(card);
  const named = String((card as Record<string, any>).name || "").trim();
  const decks = (card.decks || []).map((id) => (modules.find((m) => m.id === id) || { title: "" }).title).filter(Boolean);
  const where = [decks.join(", "), card.status && card.status !== "published" ? STATUS_WORD[card.status] || "" : "Published"]
    .filter(Boolean)
    .join(" · ");
  return (
    <span className="at-othercard" data-card={card.id}>
      {pic ? <StoredImage hash={pic} alt="" className="at-otherpic" /> : null}
      <span className="at-tickbody">
        <bdi className="at-otherword" lang={lang.id} dir={lang.direction} style={{ fontFamily: lang.fontStack }}>
          {lead.ar || "(no word)"}
        </bdi>
        {lead.en ? (
          <b>{lead.en}</b>
        ) : named ? (
          <b>{named}</b>
        ) : stand && stand.kind === "lat" ? (
          <b className="at-otherlat">{stand.text}</b>
        ) : stand && stand.kind === "recording" ? (
          <b className="at-otherlat">Recording only</b>
        ) : stand && stand.kind === "picture" ? (
          <b className="at-otherlat">Picture only</b>
        ) : null}
        {where ? <i>{where}</i> : null}
      </span>
    </span>
  );
}

/*
 * The question a change to a word asks, where the same word means
 * something else on another card.
 *
 * Fixing a spelling or a recording on صَبِر = cactus says nothing about
 * whether صَبِر = patience was wrong too — usually it was, since one was
 * copied from the other, but only the teacher knows. So it asks (the
 * owner's 7a), showing each card (1a), what would change on it (2a), and
 * a tick on each, all ticked to start (3a). Worded as the owner wrote it
 * (5, 11a). A card with the same word and the same meaning is a copy, not
 * another meaning, and is never asked about — see cardsSharingChange.
 */
function CarryAsk({ cards, changes, lang, modules, onAnswer, onCancel }: {
  cards: Card[];
  changes: WordChange[];
  lang: Lang;
  modules: Module[];
  onAnswer: (ids: string[]) => void;
  onCancel: () => void;
}) {
  const [on, setOn] = useState<string[]>(() => cards.map((c) => c.id));
  const one = cards.length === 1;
  /* What changes, once over: the card's own word is what is shown, and a
     form further down is named by its spelling. */
  const spelt = changes.filter((ch) => "ar" in ch.to);
  const heard = changes.some((ch) => "clips" in ch.to || "slowClips" in ch.to || "voices" in ch.to);
  const saidHow = changes.some((ch) => "lat" in ch.to);
  const script = { lang: lang.id, dir: lang.direction, style: { fontFamily: lang.fontStack } };
  return (
    <ConfirmModal
      danger={false}
      title={one
        ? "Also update the card that carries the same word with a different meaning?"
        : "Also update the cards that carry the same word with different meanings?"}
      body={
        <div className="at-carry">
          <p>{one ? "Untick to leave it as it is." : "Untick any to leave as it is."}</p>
          <div className="at-ticklist">
            {cards.map((c) => (
              <label className="at-tickrow" key={c.id}>
                <input
                  type="checkbox"
                  checked={on.includes(c.id)}
                  aria-label={`Update ${firstOfEach(leadOf(c) as Record<string, any>).en || firstOfEach(leadOf(c) as Record<string, any>).ar || "this card"}`}
                  onChange={(e) => setOn((x) => (e.target.checked ? x.concat([c.id]) : x.filter((y) => y !== c.id)))}
                />
                <OtherCard card={c} lang={lang} modules={modules} />
              </label>
            ))}
          </div>
          <div className="at-carrywhat">
            <span className="at-eyebrow">{one ? "What changes on it" : "What changes on the ticked cards"}</span>
            {spelt.map((ch) => (
              <span className="at-carryrow" key={`${ch.at}:${ch.id}`}>
                <span>Spelling</span>
                <span>
                  <bdi {...script}>{String(ch.from.ar || "")}</bdi>
                  {" → "}
                  <bdi {...script}>{String(ch.to.ar || "") || "(empty)"}</bdi>
                </span>
              </span>
            ))}
            {saidHow ? (
              <span className="at-carryrow">
                <span>Transliteration</span>
                <span>Yours, as you wrote it</span>
              </span>
            ) : null}
            {heard ? (
              <span className="at-carryrow">
                <span>Recordings</span>
                <span>Yours, as you recorded them</span>
              </span>
            ) : null}
          </div>
        </div>
      }
      confirmLabel="Save"
      onCancel={onCancel}
      onConfirm={() => onAnswer(on)}
    />
  );
}

/*
 * A new card that looks like one already made (0.810, the owner's 8a, 9c
 * and 10a): said under the word while it is written, with the card it
 * looks like, a way to open that card, and a cross to put the note away.
 * It never stops the save — a second copy is sometimes wanted. Put away,
 * it stays away for that card; a word or meaning that comes to match a
 * different card brings it back for that one.
 */
export function LooksLike({ cards, lang, modules, onOpen, onDismiss }: {
  cards: Card[];
  lang: Lang;
  modules: Module[];
  onOpen?: (card: Card) => void;
  onDismiss: () => void;
}) {
  if (!cards.length) return null;
  return (
    <div className="at-looksalike" data-el="looks-like" role="status">
      <div className="at-looksalikehead">
        <b>{cards.length === 1 ? "This looks like a card you already have" : "This looks like cards you already have"}</b>
        <IconButton icon="close" label="Dismiss" ghost onClick={onDismiss} />
      </div>
      {cards.map((c) => (
        <div className="at-looksalikecard" key={c.id}>
          <OtherCard card={c} lang={lang} modules={modules} />
          {onOpen ? (
            <Pressable className="at-linkbtn" onClick={() => onOpen(c)}>Open it ›</Pressable>
          ) : null}
        </div>
      ))}
    </div>
  );
}

/*
 * A new word typed with its article in front (0.839, the owner's 11a and
 * 12a): offered without it, never changed without a press. Cards hold the
 * plain word, and the app still finds it with the article in a sentence and
 * marks it right with the article in an answer. A name such as Jerusalem
 * keeps its article, so Keep is always there. Shown in the card editor and
 * under a row of Add cards.
 */
export function PlainOffer({ word, lang, onPlain, onKeep }: {
  word: string;
  lang: Lang;
  onPlain: (plain: string) => void;
  onKeep: () => void;
}) {
  if (!hasArticle(word, lang)) return null;
  const plain = plainWordOf(word, lang);
  const typed = String(word || "").trim();
  const script = (text: string) => (
    <span dir="auto" lang={lang.id} style={{ fontFamily: lang.fontStack, ...scriptVars(lang) }}>{text}</span>
  );
  return (
    <div className="at-plainoffer" data-el="plain-offer" role="status">
      <b>Save it as {script(plain)}?</b>
      <p>
        Cards hold the plain word. The app still knows it with {script(lang.article || "")} in front.
      </p>
      <div className="at-plainofferacts">
        <Button size="sm" variant="ghost" onClick={onKeep}>Keep {script(typed)}</Button>
        <Button size="sm" onClick={() => onPlain(plain)}>Save as {script(plain)}</Button>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------
   The card screen's tabs

   Overview, the card's own words, Exercises and Settings. The editor was
   one long sheet of sections, all of them at the same weight: on a phone
   the first screen of a word was its type, its subtype and its decks, and
   the word itself was four sections down. The tabs keep every section and
   put each where it is looked for.
   ------------------------------------------------------------------ */

/* Since 0.755 what was the Advanced tab is three (the owner's 1a, 3c, 8a,
   9a, 12a): Content, the card's kind and its own words; "sentences", how
   blanks reach it — "In sentences" on a word, "Blanks" on a sentence; and
   More, what most cards never need. See tabsFor. */
type CardTab = "overview" | "content" | "sentences" | "more" | "exercises" | "settings";

/*
 * The word's description, in the language itself (0.697) — see
 * src/description.ts. On the Basic tab of a basic card and the More tab
 * of an advanced word or phrase; never on a sentence or a scene. Written on
 * the card's own word, the same form both tabs write, so ticking "Build an
 * advanced card" carries it over with nothing to copy.
 */
function DescriptionBlock({ word, lang, alone, className = "at-formblock at-mt5" }: {
  word: WordDraft;
  lang: Lang;
  /** Whether the card is one form, which is when it is asked. */
  alone: boolean;
  className?: string;
}) {
  const f: Record<string, any> = word.forms[0] || {};
  const set = (patch: Record<string, any>) => word.setForm(0, { ...f, ...patch });
  const desc = String(f[DESC] || "");
  const shown = givenAway(f, lang);
  /* Read with none written, nothing: an empty section only said what a
     teacher could add (0.732). */
  const locked = useContext(Locked);
  /* Being written with none yet, one row with Add (0.735, the owner's
     10a): a section of two optional boxes was a lot to wade past for
     something most cards never have. Decided once, when the block first
     draws, so emptying the boxes while typing does not fold them away
     under the teacher's fingers. */
  const [open, setOpen] = useState(() => !!(desc.trim() || String(f[DESC_EN] || "").trim()));
  if (locked && !desc.trim()) return <Unfilled name="description" />;
  if (!locked && !open) {
    return (
      <div className={className} data-el="editor-description">
        <div className="at-formhead at-descrow">
          <span className="at-formnum">Description in {lang.name}</span>
          <span className="at-formrole">Optional. Adds two kinds of exercise.</span>
          <span className="at-formacts">
            <Button size="sm" icon="add" onClick={() => setOpen(true)}>Add</Button>
          </span>
        </div>
      </div>
    );
  }
  return (
    <div className={className} data-el="editor-description">
      <div className="at-formhead">
        <span className="at-formnum">Description in {lang.name}</span>
        <span className="at-formrole">Students choose and write the word from it.</span>
      </div>
      <Field
        label={`In ${lang.name}`}
        optional
        lede={`A few words in ${lang.name} saying what it is, without the word itself — no English.`}
      >
        <ScriptInput lang={lang} value={desc} label="Description" onChange={(v) => set({ [DESC]: v.slice(0, DESC_MAX) })} />
      </Field>
      {shown && (
        <p className="at-formneed unmet" data-el="editor-description-gives-away">
          The description uses the word itself (
          <bdi lang={lang.id} dir={lang.direction} style={{ fontFamily: lang.fontStack }}>{shown}</bdi>
          ), which gives the answer away.
        </p>
      )}
      {desc.trim() && !alone && (
        <p className="at-formneed" data-el="editor-description-not-asked">
          Not used in exercises while the card has more than one form.
        </p>
      )}
      <Field label="In English" optional lede="Students can tap to see it, in courses that show English." className="at-mt3">
        <input
          className="at-input"
          value={String(f[DESC_EN] || "")}
          maxLength={DESC_MAX}
          placeholder="For example: where you buy bread"
          aria-label="Description in English"
          onChange={(e) => set({ [DESC_EN]: e.target.value })}
        />
      </Field>
    </div>
  );
}

/*
 * What a save would send, cut by the tab each part of it is changed on —
 * so a tab can say it has a change on it, and the whole of it still says
 * whether the card has one. Every field is in exactly one piece.
 *
 * Some of what is changed on one tab is written on the forms: how each
 * form is practised (Exercises), what a sentence's blanks ask for and agree
 * with (In sentences / Blanks), and the description, kept on the first
 * form (More on an advanced card, Basic on a basic one). Those are taken
 * off the forms and counted on their own tab.
 */
export function byTab(written: ReturnType<typeof writtenCard>, clue: string, capitals: boolean | null, advanced = true): Record<CardTab, string> {
  const { forms, name, category, decks: modules, examples, tenseExamples, uses, sentence, note, stripped, drill, fills, ref, spread, scene } = written;
  const marksNotNeeded = !!(written as Record<string, any>).marksNotNeeded;
  const saidTo = String((written as Record<string, any>).saidTo || "");
  const all = forms as Record<string, any>[];
  const elsewhere = ["ask", "lend", "tenses", "agrees", "wish", DESC, DESC_EN];
  const bare = all.map((f) => {
    const rest = { ...f };
    for (const k of elsewhere) delete rest[k];
    return rest;
  });
  const practice = all.map((f) => [f.ask, f.lend]);
  const blanks = all.map((f) => [f.tenses, f.agrees, f.wish]);
  const described = all.map((f) => [f[DESC], f[DESC_EN]]);
  const { sceneKind, ...sceneRest } = scene || ({} as Record<string, any>);
  return {
    overview: JSON.stringify([name, modules, bare.slice(0, 1), advanced ? null : described, ...(marksNotNeeded ? ["no marks"] : [])]),
    content: JSON.stringify([bare.slice(1), category, sceneKind || null, examples, tenseExamples, uses, sentence, note, scene ? sceneRest : null, ...(saidTo ? [saidTo] : [])]),
    sentences: JSON.stringify([fills, ref, spread, stripped, blanks, capitals]),
    more: JSON.stringify([clue, advanced ? described : null]),
    exercises: JSON.stringify([practice, drill]),
    settings: "",
  };
}

/*
 * The tabs a card shows, in order (0.755). A basic card is its word and its
 * exercises; an advanced word or phrase has all five; a sentence has no More,
 * since nothing on it belongs there; a conversation or text has its turns
 * and nothing about blanks. Never a tab with nothing on it while editing.
 */
/*
 * The tabs a card shows while it is read (0.760, the owner's 1a and 8b):
 * the card on one page, and its exercises behind a second tab. Basic,
 * Content, More and In sentences (Blanks) are drawn one under the other on
 * Card; editing keeps them apart, as tabsFor says.
 */
export function readTabs(): [CardTab, string, string][] {
  return [["overview", "Card", "cards"], ["exercises", "Exercises", "school"]];
}

export function tabsFor(advanced: boolean, shape: CardShape): [CardTab, string, string][] {
  const tabs: [CardTab, string, string][] = [["overview", "Basic", "cards"]];
  if (advanced) {
    tabs.push(["content", "Content", "tune"]);
    if (shape !== "scene") tabs.push(["sentences", shape === "sentence" ? "Blanks" : "In sentences", "group"]);
    if (shape === "word") tabs.push(["more", "More", "more"]);
  }
  tabs.push(["exercises", "Exercises", "school"]);
  return tabs;
}

/*
 * One tab's sections. Every tab stays drawn and the others are hidden, so
 * what is half-typed on one is still there on coming back, and a tab out
 * of sight can still say it has something in the way of saving — see the
 * dots in CardEditor.
 *
 * Locked inside, as the whole sheet was; `after` is drawn outside the lock,
 * for the exercises a teacher tries on a card they are only reading.
 */
/*
 * Whether a tap while the card is read landed on something that would
 * change it — a box, a tick, a control the lock holds still — as against
 * something that works on a card being read: a recording to play, an
 * exercise to try, a tab. Those are buttons the lock leaves alive.
 */
export function tapWouldChange(target: EventTarget | null): boolean {
  const el = target as Element | null;
  if (!el || typeof el.closest !== "function") return false;
  if (!el.closest("fieldset.at-cardlock, fieldset.at-readlock")) return false;
  /* A button the lock leaves alive — a recording, Export — does its job. */
  const live = el.closest("button, a, [role=button]");
  if (live && !live.matches(":disabled")) return false;
  return !!el.closest("input, textarea, select, label, [contenteditable], button, .at-tickrow, .at-chooser, .at-field");
}

function TabPanel({ id, tab, locked, panel, before, after, onLockedTap, onUnfilled, children }: {
  id: CardTab;
  tab: CardTab;
  locked: boolean;
  panel: React.MutableRefObject<HTMLDivElement | null>;
  /** Read, what is left out of this panel because nothing is written in
      it, named and joined ("dual, clue") — or "" — for the one line at
      the foot of the card that says so (0.760, the owner's 6a). */
  onUnfilled?: (names: string) => void;
  /** Above the fields and outside their lock, so its buttons work on a
      card being read: the card drawn at the top (0.732). */
  before?: Node;
  after?: Node;
  /** A tap on something that would change the card, while it is read. */
  onLockedTap?: () => void;
  children?: Node;
}) {
  /* Read, a field is its words under its label, and an empty one is left
     out — the nearest thing it stands in (a field, an English answer, a
     transliteration) is marked and hidden, and unmarked for editing. */
  const box = useRef<HTMLFieldSetElement | null>(null);
  /* What is left out of the tab while it is read, in the order it would
     have been drawn — see Unfilled — as last handed up. */
  const unfilled = useRef("");
  const tell = (names: string) => {
    if (unfilled.current === names) return;
    unfilled.current = names;
    if (onUnfilled) onUnfilled(names);
  };
  /* After every draw, on purpose: what is left out is read off the tab as
     drawn, and handed up only when the names change, so it settles after
     one more draw. */
  useEffect(() => {
    const root = box.current;
    if (!root) return;
    root.querySelectorAll(".at-readempty, .at-readoff").forEach((el) => el.classList.remove("at-readempty", "at-readoff"));
    if (!locked) {
      tell("");
      return;
    }
    root.querySelectorAll<HTMLElement>("input:not([type=checkbox]):not([type=radio]), textarea, .at-blanktext").forEach((el) => {
      const text = "value" in el ? String((el as HTMLInputElement).value || "") : el.textContent || "";
      if (String(text).trim()) return;
      const holder = el.closest(".at-altstack, .at-answersaid, .at-field") || el;
      holder.classList.add("at-readempty");
    });
    /* Read, a tick that is off says nothing and is left out; one that is
       on is its label in plain words (0.759, see the CSS). */
    root.querySelectorAll<HTMLInputElement>(".at-tickrow input[type=checkbox]").forEach((tick) => {
      if (!tick.checked) (tick.closest(".at-tickrow") as HTMLElement).classList.add("at-readoff");
    });
    const names = [...new Set([...root.querySelectorAll<HTMLElement>("[data-unfilled]")].map((el) => el.dataset.unfilled || ""))]
      .filter(Boolean).join(", ");
    tell(names);
  });
  return (
    <div ref={panel} role="tabpanel" data-tab={id} aria-label={id} hidden={tab !== id}
      onPointerDown={locked && onLockedTap ? (e) => { if (tapWouldChange(e.target)) onLockedTap(); } : undefined}>
      {before}
      <fieldset ref={box} className="at-cardlock" disabled={locked}>
        <Locked.Provider value={locked}>{children}</Locked.Provider>
      </fieldset>
      {after}
    </div>
  );
}

export function CardEditor({ card, lang, modules, inModules, onCreateModule, allCards, onSave, onDelete, onClose, onOpenCard, busy, confirming, making = "word", draft = null, locked = false, onUnlock, onRelock, onMarksNotNeeded, status, onExport, onToSpace, about, below, error = null, made = "" }: {
  card: Card | null;
  /** Save that the card's word needs no vowel marks, and that alone, from
      the card being read (0.776). Resolves to whether it was saved, or
      kept to send once there is a connection. */
  onMarksNotNeeded?: () => Promise<boolean>;
  /** Who made the card and who last changed it, as one line (0.711); empty while creating. */
  made?: string;
  /** Why the last save failed, said inside this screen, which covers the
      space it opened from (0.580, audit finding 12). */
  error?: string | null;
  lang: Lang;
  modules: Module[];
  inModules?: string[];
  /** Make a deck in this card's language from its decks screen, so a card
      written for a deck not yet made need not be left to make it (0.594).
      Resolves to the deck made, or nothing where it could not be. */
  onCreateModule?: (title: string) => Promise<Module | null | undefined>;
  allCards: Card[];
  onSave: (written: { forms: any, note: string, name: string, examples: VerbExample[], tenseExamples?: TenseExample[], category: string, sentence: boolean, decks: string[], uses: string[], fills: string[], ref: string, spread: { from: string, to: string }[], stripped: string[], drill: boolean, scene: { title: string, sceneKind: SceneKind, song?: Song | null, speakers: string[], you: number | null, lines: any[] } | null, clue: string, capitals?: boolean, carry: { ids: string[], changes: WordChange[] } | null, next: "meaning" | "word" | null, exit: boolean, publish: boolean }) => void;
  /** Open another of the teacher's cards in place of this one — the
      cards the Meanings block names. */
  onOpenCard?: (card: Card) => void;
  onDelete?: () => void;
  onClose: () => void;
  busy?: boolean;
  confirming?: Node;
  /**
   * Which of the three is being made, where a card is being made.
   *
   * A conversation used to have a button of its own, which made it read as
   * a separate sort of thing rather than a kind of card — and meant the
   * Cards tab, with one New button, could not make one at all. Then the
   * question was the first field inside this screen, which put a teacher
   * in a screen for making a card before asking what sort of card it was
   * going to be. It is asked before the door now: New card asks, and this
   * opens for the answer — see NewCardKind. Read only when `card` is null;
   * a card that exists says what it is itself.
   */
  making?: CardShape;
  draft?: Record<string, any> | null;
  /**
   * A card read rather than edited: the same screen, with every field
   * inside a disabled fieldset. In the teaching space this is how a card
   * opens — reading a card and editing it cannot look different, because
   * they are the same screen. Edit (`onUnlock`) opens it; Cancel
   * (`onRelock`) shuts it again, the screen drawing it afresh from the
   * card so nothing typed is left behind.
   */
  locked?: boolean;
  onUnlock?: () => void;
  onRelock?: () => void;
  /** A card's status menu, beside the buttons — off while there are
      changes, which a status would not carry. See StatusMenu in spaces.tsx. */
  status?: (off: boolean) => Node;
  /** Export this card, beside Edit while it is locked. */
  onExport?: () => void;
  /** A My space card into the space (0.549): copy or move it into a deck. */
  onToSpace?: (move: boolean) => void;
  /** Drawn over the tabs, and on the Exercises tab, and never locked: the
      line about sentences waiting for review, and the exercises to try. */
  about?: Node;
  below?: Node;
}) {
  /* And from here down there is one kind of card on this screen and it
     does not change. It is the card's own answer where there is a card,
     and the answer given before this opened where there is not. */
  /* What the card was saved as, or what it was started as. A saved card's
     type is settled; a new one's is picked on the Content tab. */
  const base = card ? shapeOf(card) : making;
  const typeLocked = !!(card && card.id);
  const [picked, setPicked] = useState<CardShape>(base);
  /* Whether this is an advanced card — see opensAdvanced. A basic card is
     always a word. */
  const [advanced, setAdvanced] = useState(() => (card ? opensAdvanced(card) : base !== "word"));
  const shape: CardShape = advanced ? picked : "word";
  const scene = shape === "scene";
  /* Two drafts: the word, and the sentence or scene. Choosing another type
     on a new card puts the other aside rather than throwing it away, so
     choosing back before saving brings it back; only what the card is
     saved as is sent. */
  const wordDraft = useWordDraft({ card: base === "word" ? card : null, lang, allCards, draft: base === "word" ? draft : null, shape: "word" });
  const textDraft = useWordDraft({
    card: base === "word" ? null : card,
    lang,
    allCards,
    draft: base === "word" ? null : draft,
    shape: picked === "scene" ? "scene" : "sentence",
  });
  const word = shape === "word" ? wordDraft : textDraft;
  const talk = useSceneDraft({ card: base === "scene" ? card : null, allCards });
  const [chosen, setChosen] = useState(inModules || []);
  /* A basic card is held to its name and its word, which is all it shows. */
  const canSave = scene
    ? talk.canSave
    : advanced
      ? word.canSave
      : canSaveWord(word.main, slotTrouble(word.main)) && !word.needsName;
  /* Which of the seven editors this card gets: a conversation, a
     sentence, a noun laid out in its boxes, or a word — plainly, or with a
     table, and the table says which editor: one every form carries, one
     whose rows open one at a time, or one the card carries beside the
     word. */
  const layout = scene
    ? "scene"
    : shape === "sentence"
      ? "sentence"
      : word.nounLayout
        ? "noun"
        : !word.shownSpec
          ? "word"
          : word.perForm
            ? "attached"
            : (word.shownSpec.gate || "word") === "rows"
              ? "verb"
              : "table";
  const selfId = (card && card.id) || "";
  /* A card that exists, as against one being made — which a copy made
     for another meaning is, though it arrives with words in it. */
  const stored = !!(card && card.id);
  /* Where the screen is, for Screen's scroll: the card, but a new card
     keeps its place when it is first saved and gains an id. Opening
     another card is somewhere new. */
  const scrollAt = useRef({ key: (card && card.id) || "new", id: (card && card.id) || "" });
  {
    const id = (card && card.id) || "";
    if (id !== scrollAt.current.id) {
      if (scrollAt.current.id) scrollAt.current.key = id || "new";
      scrollAt.current.id = id;
    }
  }
  /* Which meaning this card is, for the questions another card shares —
     see MeaningsBlock. Only on a word: a sentence and a conversation
     carry their own context. */
  const [clue, setClue] = useState(String((card && card.clue) || ""));
  /* Whether its English keeps the capitals it was typed with — see
     CapitalsLine. The teacher's answer where there is one; otherwise
     ticked where the app would tick it once anyway (see tickCapitals), so
     opening and saving a card does not undo what the server is about to
     do. */
  const [capitals, setCapitals] = useState(() =>
    card && typeof card.capitals === "boolean" ? card.capitals : !!(card && tickCapitals(card)),
  );
  /* Asked of a word whose subtype takes it — not a person or a place,
     which keep their capital already, and not a verb, whose *I* is kept by
     its column. Sent only where it is asked, so a card turned into a
     person drops the answer rather than carrying one nobody can see. */
  const asksCapitals = advanced && shape === "word" && subtypeTakesCapitals(word.category) &&
    /* Nor the pronoun *I* the Pronouns screen wrote, which keeps its
       capital by its column, as a verb's *I* does. */
    !(card && SPEAKER_COLUMNS.has(String(card.person || "")));
  /* The question a change to a shared word asks, while it is being asked:
     what would be saved, and which cards it would be offered to. */
  const [carrying, setCarrying] = useState<{ written: ReturnType<typeof writtenCard>, cards: Card[], changes: WordChange[], next: "meaning" | "word" | null, exit: boolean, publish: boolean } | null>(null);
  const meanings = advanced && shape === "word";
  /* A new card that looks like one already made (0.810): worked out from
     what is typed, and put away card by card with its cross. */
  const [waved, setWaved] = useState<string[]>([]);
  const [peek, setPeek] = useState<Card | null>(null);
  const leadNow = (word.forms[0] || {}) as Record<string, any>;
  const alike = useMemo(
    () => (stored || locked || shape === "scene" ? [] : cardsLike(allCards, { id: selfId, lang: lang.id }, leadNow as any, (w) => plainWordOf(w, lang))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [allCards, stored, locked, shape, selfId, lang.id, leadNow.ar, leadNow.en],
  ).filter((c) => !waved.includes(c.id));
  const looksLike = alike.length ? (
    <LooksLike
      cards={alike}
      lang={lang}
      modules={modules || []}
      onOpen={setPeek}
      onDismiss={() => setWaved((x) => x.concat(alike.map((c) => c.id)))}
    />
  ) : null;
  /* A new word typed with its article (0.839): offered without it, under
     the same conditions as the note above, and only on a word. Keep puts
     it away for this editing. */
  const [keepWhole, setKeepWhole] = useState(false);
  const plainOffer = !stored && !locked && shape === "word" && !keepWhole && hasArticle(String(leadNow.ar || ""), lang) ? (
    <PlainOffer
      word={String(leadNow.ar || "")}
      lang={lang}
      onPlain={(plain) => word.setForm(0, { ...(word.forms[0] || {}), ar: plain } as any)}
      onKeep={() => setKeepWhole(true)}
    />
  ) : null;
  /* The card as a save would write it — a basic card cut down to its word. */
  const written = () => {
    const w = writtenCard({ word, talk, shape, chosen });
    return advanced ? w : basicCard(w, word.main);
  };
  /* The name follows the card from one type to another: it is the one
     field every type has. */
  const nameOf = (s: CardShape) => (s === "scene" ? talk.title : s === "word" ? wordDraft.name : textDraft.name);
  const nameTo = (s: CardShape, v: string) =>
    s === "scene" ? talk.setTitle(v) : s === "word" ? wordDraft.setName(v) : textDraft.setName(v);
  const reshape = (next: CardShape, on: boolean) => {
    const to = on ? next : "word";
    if (to !== shape) nameTo(to, nameOf(shape));
    setPicked(next);
    setAdvanced(on);
  };
  /* Only what has something written in it is worth a warning. */
  const asideWritten = picked === "sentence"
    ? textDraft.forms.some(formWritten)
    : picked === "scene" && (talk.written as Record<string, any>[]).some(formWritten);
  const drops = advanced ? [] : droppedByBasic(wordDraft, clue, asideWritten ? picked : "word");
  /*
   * Whether anything has changed: the card as written now, against the card
   * as it was when the editor opened — or when it was last saved, since
   * Save keeps it open. Both saves wait on it, so a card nobody has touched
   * is not saved again, and a new card waits for something to be written.
   *
   * Measured through writtenCard, the same function that writes the save,
   * so what counts as a change is exactly what a save would send.
   */
  const pieces = byTab(written(), meanings ? clue.trim() : "", asksCapitals ? capitals : null, advanced);
  const snapshot = JSON.stringify(pieces);
  const [savedAs, setSavedAs] = useState(snapshot);
  /* What a Save sent, kept until the card comes back saved — the screen
     hands the editor the saved card, which is what makes it the new
     starting point. A save that fails leaves the card changed. */
  const sending = useRef<string | null>(null);
  useEffect(() => {
    if (sending.current === null) return;
    setSavedAs(sending.current);
    sending.current = null;
  }, [card]);
  const changed = snapshot !== savedAs;
  /* Whether the grey Save has been tapped: until then a card that cannot
     be saved yet says nothing about it — see `dots`. */
  const [, setNameAsked] = useState(false);
  const snack = useSnackbar();
  /* What is short, as against what is wrong: an empty field a red
     asterisk marks, or a mistake that already has its own red line. */
  /* In personal sets and nothing else (0.634): see SetOnly. */
  const setOnly = chosen.length > 0 && chosen.every((id) => !!((modules || []).find((d) => d.id === id) || {}).set);
  const missing = (() => {
    if (scene) return !talk.title.trim() || !talk.sceneKind || !canSaveScene(talk.title, talk.written, talk.text);
    if (word.needsName) return true;
    if (advanced && word.standsIn) return word.needsForm;
    return !String(word.main.ar || "").trim() || (!String(word.main.en || "").trim() && !soundOrPicture(word.main) && !described(word.main) && !setOnly);
  })();
  /* A tap on a field of a card being read. */
  /* Read fields are plain words now, so a tap on one needs no answer. */
  const viewOnly = () => {};
  /* Which of the two floating buttons sent the save under way, so only
     that one says it is busy. */
  const [publishing, setPublishing] = useState(false);
  /* The floating Save, and Save and publish beside it: saves where it can,
     and otherwise says why not. */
  const trySave = (publish = false) => {
    if (busy) return;
    if (canSave && changed) {
      setPublishing(publish);
      save(null, false, publish);
      return;
    }
    setNameAsked(true);
    if (!changed) snack("No changes to save.");
    else if (missing) snack("Some required fields are missing. They're marked with *.", "warn");
    else snack("Something needs fixing before saving.", "warn");
  };
  /* Cancel with changes on the card: asked first. */
  const [discarding, setDiscarding] = useState(false);
  const quit = () => (stored && onRelock ? onRelock() : onClose());
  const leave = () => (changed ? setDiscarding(true) : quit());
  /* `exit` is Save and exit: the card is saved and the editor closes.
     Save alone keeps it open on the card as saved. */
  /* `publish` is Save and publish: the same save, sent out to students in
     the same request. */
  const save = (next: "meaning" | "word" | null = null, exit = false, publish = false) => {
    sending.current = snapshot;
    const out = written();
    const extra = {
      clue: meanings ? clue.trim() : "",
      next: meanings ? next : null,
      capitals: asksCapitals ? capitals : undefined,
    };
    const changes = stored && shape === "word" ? wordChanges(card, out.forms as any) : [];
    const others = cardsSharingChange(allCards, { id: selfId, lang: lang.id }, changes, out.forms as any);
    if (others.length) {
      setCarrying({ written: out, cards: others, changes, next: extra.next, exit, publish });
      return;
    }
    onSave({ ...out, ...extra, carry: null, exit, publish });
  };
  /* Whether there is a connection, for the line above the first field. */
  const offline = useOffline();
  /* "Not needed" beside "Add them" on a card being read (0.770): the word
     is marked as needing no vowel marks and saved straight away, kept
     outside the versions so a published card gains no unpublished changes.
     Saved on its own, naming that one field (0.776): it went through the
     whole card's Save, which refused whenever anything else on the card
     would hold Save back while editing — a card with no name, as older
     cards have — and the teacher was told only to try again. */
  const [markSaving, setMarkSaving] = useState(false);
  const sayMarksNotNeeded = () => {
    if (markSaving) return;
    word.setMarksNotNeeded(true);
    setMarkSaving(true);
  };
  useEffect(() => {
    if (!markSaving || !word.marksNotNeeded || !onMarksNotNeeded) return;
    /* The card as it is with the mark, which is what is saved now. */
    const target = snapshot;
    void onMarksNotNeeded().then((ok) => {
      setMarkSaving(false);
      if (ok) setSavedAs(target);
      else {
        word.setMarksNotNeeded(false);
        snack("Couldn't save that just now. Try again in a moment.", "warn");
      }
    });
  }, [markSaving, word.marksNotNeeded]); // eslint-disable-line react-hooks/exhaustive-deps

  /* The tabs. Always opened on the first, which says what the card is. */
  const [tab, setTab] = useState<CardTab>("overview");
  /* Basic, then — while the box is ticked, see opensAdvanced — Content, In
     sentences (Blanks on a sentence) and More, as the card has them; then
     Exercises. See tabsFor. */
  const editTabs = tabsFor(advanced, shape);
  /* Read, two: Card and Exercises (0.760). */
  const tabList = locked ? readTabs() : editTabs;
  /* A tab the card no longer has — the box unticked, the kind of card
     changed while looking at it, or the card turned back to reading: back
     to the first. */
  const shownTab: CardTab = tabList.some(([k]) => k === tab) ? tab : "overview";
  /* Which panels the card has: the editing ones, drawn one under the other
     on Card while it is read. */
  const has = (k: CardTab) => editTabs.some(([t]) => t === k);
  /* The tab a panel is told is showing: while read, Card shows the three
     after Basic as well. */
  const tabFor = (k: CardTab): CardTab => (locked && shownTab === "overview" ? k : shownTab);
  /* What each of those panels leaves out while read — see TabPanel — for
     the one line at the foot of the card (0.760, the owner's 6a). */
  const [unfilledBy, setUnfilledBy] = useState<Partial<Record<CardTab, string>>>({});
  const unfilledOf = (k: CardTab) => (names: string) =>
    setUnfilledBy((x) => (x[k] === names ? x : { ...x, [k]: names }));
  const UNFILLED_ORDER: CardTab[] = ["content", "more", "sentences"];
  const unfilledNames = [...new Set(UNFILLED_ORDER.filter(has).flatMap((k) => String(unfilledBy[k] || "").split(", ")).filter(Boolean))];
  /* Add, on that line: editing, on the first tab with something missing. */
  const fillIn = () => {
    const first = UNFILLED_ORDER.find((k) => has(k) && String(unfilledBy[k] || "").trim());
    if (first) setTab(first);
    if (onUnlock) onUnlock();
  };
  /* Whether the card's word has no forms table under it while read, so the
     box at the top says its grammar (0.760, the owner's 5a and 9a). */
  const heroAlone = shape === "word" && heroSaysAll(word.forms[0]) &&
    word.forms.filter(formWritten).length <= 1 && !word.cells.some(formWritten);
  /*
   * A dot on a tab with something on it the teacher should know about while
   * looking at another: a change not yet saved, or a line saying what is in
   * the way of saving. One Save covers every tab, so without it a field
   * changed two tabs back, or a missing English, would be out of sight.
   *
   * Which tab has a change is read off the same snapshot the Save buttons
   * wait on, cut by tab — see byTab. What is in the way is read off the tab
   * itself, the same red line the block shows, so there is no second list
   * of reasons to keep in step; and where Save is grey with no line saying
   * why, it is the card's own words that are short, which are on the
   * second tab.
   */
  const panels = {
    overview: useRef<HTMLDivElement | null>(null),
    content: useRef<HTMLDivElement | null>(null),
    sentences: useRef<HTMLDivElement | null>(null),
    more: useRef<HTMLDivElement | null>(null),
    exercises: useRef<HTMLDivElement | null>(null),
    settings: useRef<HTMLDivElement | null>(null),
  };
  const [, setUnmet] = useState("");
  /* Read again whenever anything on a tab is redrawn, which is when one of
     those lines can come or go. Nothing is in the way of a card being read. */
  const watched = useRef(panels);
  useLayoutEffect(() => {
    if (locked) {
      setUnmet("");
      return;
    }
    const all = watched.current;
    const check = () =>
      setUnmet(
        (Object.keys(all) as CardTab[])
          .filter((k) => !!(all[k].current && all[k].current!.querySelector(".at-formneed.unmet")))
          .join(" "),
      );
    check();
    const seen = new MutationObserver(check);
    for (const k of Object.keys(all) as CardTab[]) {
      const el = all[k].current;
      if (el) seen.observe(el, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    }
    return () => seen.disconnect();
  }, [locked]);
  /* While a card is read, its Card tab is all of these: the card's own
     words, More, its blanks and the foot (its modules, what is not filled
     in, who made it). They are drawn inside the Card panel, after the
     hero, rather than beside it, so the Card tab is one box: a swipe back
     to it from Exercises carries all of it in, where it used to bring the
     first part and let the rest appear once the swipe was over (0.777).
     While editing, each is its own tab, drawn beside the others as
     before. Inside the Card panel, a tap is that panel's to answer, so
     each leaves onLockedTap to it. */
  const contentPanel = has("content") ? (
          <TabPanel id="content" tab={locked ? "content" : tabFor("content")} locked={locked} panel={panels.content} onLockedTap={locked ? undefined : viewOnly} onUnfilled={unfilledOf("content")}>
            {/* The type and subtype first: everything below follows from
                them. */}
            <KindBlock
              card={card}
              lang={lang}
              scene={scene}
              shape={shape}
              word={word}
              talk={talk}
              typeLocked={typeLocked}
              onPick={(next) => reshape(next, true)}
              dropsWord={!typeLocked && shape !== "word" && formWritten(wordDraft.forms[0] || {})}
            />
            {advanced ? plainOffer : null}
            {advanced ? looksLike : null}
            <div className="at-mt5">
            {layout === "scene" ? (
              <SceneEditor talk={talk} lang={lang} allCards={allCards} selfId={selfId} />
            ) : layout === "sentence" ? (
              <SentenceEditor word={word} lang={lang} allCards={allCards} selfId={selfId} />
            ) : layout === "verb" ? (
              <VerbEditor word={word} lang={lang} allCards={allCards} selfId={selfId} />
            ) : layout === "noun" ? (
              <NounEditor word={word} lang={lang} allCards={allCards} selfId={selfId} />
            ) : layout === "attached" ? (
              <AttachedEditor word={word} lang={lang} allCards={allCards} selfId={selfId} />
            ) : layout === "table" ? (
              <TableEditor word={word} lang={lang} allCards={allCards} selfId={selfId} />
            ) : (
              <WordEditor word={word} lang={lang} allCards={allCards} selfId={selfId} />
            )}
            </div>
          </TabPanel>
          ) : null;
  const morePanel = has("more") ? (
          <TabPanel id="more" tab={locked ? "more" : tabFor("more")} locked={locked} panel={panels.more} onLockedTap={locked ? undefined : viewOnly} onUnfilled={unfilledOf("more")}>
            {meanings && <DescriptionBlock word={word} lang={lang} alone={written().forms.length <= 1} className="at-formblock" />}
            {meanings && (
              <MeaningsBlock
                lang={lang}
                selfId={selfId}
                lead={word.forms[0] || {}}
                allCards={allCards}
                clue={clue}
                onClue={setClue}
                canAdd={canSave && !busy}
                onAnother={(which) => save(which)}
                onOpen={onOpenCard}
              />
            )}
          </TabPanel>
          ) : null;
  const sentencesPanel = has("sentences") ? (
          <TabPanel id="sentences" tab={locked ? "sentences" : tabFor("sentences")} locked={locked} panel={panels.sentences} onLockedTap={locked ? undefined : viewOnly} onUnfilled={unfilledOf("sentences")}>
            <BlanksBlock word={word} lang={lang} capitals={asksCapitals ? { on: capitals, onChange: setCapitals } : null} />
          </TabPanel>
          ) : null;
  /* The foot was never answered as a tap on a read card (its module list
     says what it can); inside the Card panel it keeps that by not letting
     the tap reach the panel. */
  const readFoot = locked ? (
            <div className="at-readfoot" onPointerDown={(e) => e.stopPropagation()}>
              <fieldset className="at-cardlock" disabled>
                <Locked.Provider value={true}>
                  <BasicBlock
                    made={made}
                    lang={lang}
                    scene={scene}
                    word={word}
                    talk={talk}
                    advanced={advanced}
                    canUntick={false}
                    onAdvanced={() => {}}
                    drops={[]}
                    modules={modules || []}
                    chosen={chosen}
                    onToggleModule={() => {}}
                    onSetModules={() => {}}
                    sentence={shape === "sentence"}
                    setOnly={setOnly}
                    part="foot"
                  >
                    {unfilledNames.length ? (
                      <div className="at-formblock at-readunfilled" data-el="read-unfilled">
                        <p className="at-formneed">
                          {`Not filled in: ${unfilledNames.join(", ")}.`}
                          {onUnlock ? <>{" "}<Pressable className="at-linkbtn" onClick={fillIn}>Add</Pressable></> : null}
                        </p>
                      </div>
                    ) : null}
                  </BasicBlock>
                </Locked.Provider>
              </fieldset>
            </div>
          ) : null;
  return (
    /* "over" puts this above the mode selector and the corner menu, so
       editing a card is the only thing on screen. */
    <>
      {confirming}
      <Screen
        /* One card, whichever kind it is. The editor used to be named
           after the thing it happened to be editing, which made a
           conversation read as a different sort of object rather than a
           card with turns on it. What kind it is, is said inside. */
        /* Named for what is being made, which is settled before this
           opens: a screen for writing a conversation should not be called
           "New card" and then be full of turns. */
        /* What is being done, not which card: the name is the first
           thing in "This card". */
        title={locked ? "Card" : stored ? "Edit card" : "Create card"}
        scrollKey={scrollAt.current.key}
        /* One sheet, ruled into sections — see .at-screen.cardform. The
           editor is the only screen laid out that way, so it is the only
           one that asks for it. */
        className={locked ? "cardform reading" : "cardform"}
        /* Being edited, the way out is Cancel, as on a deck — a cross
           where the back arrow was, asking first when there is something
           to lose. A stored card goes back to being read; a new one
           closes. */
        onBack={locked ? onClose : leave}
        backIcon={locked ? "back" : "close"}
        backLabel={locked ? "Back" : "Cancel"}
        /* On the right of the title, only the status, and only while the
           card is read: a status is a fact about the card as saved. Edit
           and Save float in the bottom corner — see ScreenFab. */
        /* And, since 0.761 (the owner's 15), the card's ⋮ menu beside it,
           with no outline: it acts on the whole card. */
        action={locked ? (
          <>
            {status ? status(false) : null}
            <MoreMenu
              bare
              label="More for this card"
              title={(shape === "word" ? firstOfEach((word.forms[0] || {}) as Record<string, any>).ar : "") || nameOf(shape) || "This card"}
              items={[
                onExport ? { label: "Export", icon: "download", onClick: onExport } : null,
                onToSpace ? { label: "Copy to the space", icon: "copy", onClick: () => onToSpace(false) } : null,
                onToSpace ? { label: "Move to the space", icon: "upload", onClick: () => onToSpace(true) } : null,
              ]}
            />
          </>
        ) : null}
        fab={
          locked
            ? onUnlock ? { icon: "edit", label: "Edit", onClick: onUnlock } : null
            : [
                /* Save and publish is the main button since 0.740 (the
                   owner's choice), on the right; the quieter one beside it
                   saves without sending anything to students. Both are off
                   whenever there is nothing to save — changes already
                   waiting are published from the status menu. */
                { icon: "save", label: "Save as draft", second: true, off: !canSave || !changed || (!!busy && publishing), busy: !!busy && !publishing, onClick: () => trySave(false) },
                { icon: "verify", label: "Save and publish", busyLabel: "Publishing…", off: !canSave || !changed || (!!busy && !publishing), busy: !!busy && publishing, onClick: () => trySave(true) },
              ]
        }
      >
          {error && <Notice kind="error">{error}</Notice>}
          {about}
          {/* Said before the typing rather than after it. Everything on
              the card — its pictures and recordings too, since 0.659 — is
              kept on this device and goes up when the connection returns. */}
          {offline && (
            <Notice kind="warn">
              You&apos;re offline. What you write, record and add here is saved on this device
              and will be sent when you&apos;re back online.
            </Notice>
          )}
          {/* Outside the lock: a card being read is moved round as freely
              as one being written. */}
          <div className="at-cardtabs">
            <Tabs tabs={tabList} value={shownTab} onChange={(k) => setTab(k as CardTab)} label="Part of the card" />
          </div>

          {/* ---- Basic ----
              The name, whether it is an advanced card, the word itself on
              a basic one, and its decks. */}
          <TabPanel id="overview" tab={shownTab} locked={locked} panel={panels.overview} onLockedTap={viewOnly}
            before={locked ? (
              <CardHero lang={lang} word={word} talk={talk} scene={scene} shape={shape} alone={heroAlone} allCards={allCards} />
            ) : null}
            after={locked ? <>{contentPanel}{morePanel}{sentencesPanel}{readFoot}</> : null}>
            <SetOnly.Provider value={setOnly}>
            <BasicBlock
              made={made}
              lang={lang}
              scene={scene}
              word={word}
              talk={talk}
              advanced={advanced}
              canUntick={!(typeLocked && base !== "word")}
              onAdvanced={(on) => reshape(picked, on)}
              drops={drops}
              modules={modules || []}
              chosen={chosen}
              onToggleModule={(id, on) =>
                setChosen((x) => (on ? x.filter((y) => y !== id) : x.concat([id])))
              }
              onSetModules={setChosen}
              onCreateModule={onCreateModule}
              onDelete={!locked && stored && onDelete ? onDelete : undefined}
              onEdit={locked ? onUnlock : undefined}
              afterWord={advanced ? null : <>{plainOffer}{looksLike}</>}
              onMarksNotNeeded={locked && shape === "word" && onMarksNotNeeded ? sayMarksNotNeeded : undefined}
              sentence={shape === "sentence"}
              setOnly={setOnly}
              part="top"
            />
            </SetOnly.Provider>
          </TabPanel>

          {/* ---- The card's own words ----
              One editor, whichever kind of card this is. Told apart here
              and nowhere else: every block draws what it is handed, and
              which blocks that is, is each editor's list. */}
          {!locked && contentPanel}

          {/* ---- More: what most cards never need ----
              The word's description, the other meanings of its word and
              the clue that tells them apart, and how its English is
              capitalised. Only on a word or phrase. */}
          {!locked && morePanel}

          {/* ---- In sentences, or Blanks on a sentence ----
              How other cards' blanks reach this one — its groups and its
              card ID — or, on a sentence, its own blanks.
              A scene has none. */}
          {!locked && sentencesPanel}

          {/* ---- The foot of a card being read (0.760) ----
              Its modules, the one line naming what is not filled in, and
              who made it — after everything else on Card, held still as
              the panels are. */}
          

          {/* ---- Exercises ----
              What is practised, form by form, and then what that makes of
              it: the exercises, to try. The exercises are never locked —
              trying one changes nothing on the card. */}
          <TabPanel
            id="exercises"
            tab={shownTab}
            locked={locked}
            panel={panels.exercises}
            onLockedTap={viewOnly}
            after={
              <>
                {below}
                {!stored && (
                  <Help className="at-mt3">Save the card to try its exercises.</Help>
                )}
              </>
            }
          >
            {!scene && (
              <>
                <PracticeList word={word} lang={lang} skipLead={layout === "verb" && word.standsIn} />
                <NothingAsked word={word} />
              </>
            )}
          </TabPanel>
      </Screen>
      {discarding && (
        <ConfirmModal
          title="Discard your changes?"
          body={<p>{stored ? "The card goes back to how it was last saved." : "The card is not made."}</p>}
          confirmLabel="Discard changes"
          onCancel={() => setDiscarding(false)}
          onConfirm={() => {
            setDiscarding(false);
            quit();
          }}
        />
      )}
      {/* Opened from a cell or a line while the card is read, they only
          play — see RecordingScreen. */}
      <Locked.Provider value={locked}>
        <RecordingOverlays word={word} talk={talk} />
      </Locked.Provider>
      {/* The card a new one looks like, opened to read over it (0.810, the
          owner's 10a): closing it comes back to the new card as it was
          left, to finish or to cancel. */}
      {peek && (
        <CardEditor
          card={peek}
          lang={lang}
          modules={modules}
          inModules={peek.decks || []}
          allCards={allCards}
          locked
          onSave={() => {}}
          onClose={() => setPeek(null)}
        />
      )}
      {carrying && (
        <CarryAsk
          cards={carrying.cards}
          changes={carrying.changes}
          lang={lang}
          modules={modules || []}
          onCancel={() => setCarrying(null)}
          onAnswer={(ids) => {
            const { written, cards, changes, next, exit, publish } = carrying;
            setCarrying(null);
            onSave({
              ...written,
              clue: meanings ? clue.trim() : "",
              capitals: asksCapitals ? capitals : undefined,
              next,
              exit,
              publish,
              carry: ids.length ? { ids: cards.map((c) => c.id).filter((id) => ids.includes(id)), changes } : null,
            });
          }}
        />
      )}
    </>
  );
}
