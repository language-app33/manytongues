/*
 * One card's turn in Fill in cards (0.959): the boxes that were ticked, on
 * one screen, with what is in them already (the owner's 3b, 4a and 5b). The
 * draft is the card editor's own, so what is written here is what the card's
 * page would have written; only what is drawn differs.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type React from "react";
import * as API from "./courses-api.ts";
import type { Card, Lang, Module } from "./types.ts";
import type { Answer } from "./answers.ts";
import { answerRows, packAnswers } from "./answers.ts";
import { MAX_FILLS, slotTrouble } from "./variables.ts";
import { answerFields, asksLexical, hasArticle, hasMarks, plainWordOf } from "./languages.ts";
import { cardsLike } from "./meanings.ts";
import { DESC } from "./description.ts";
import { basicCard, opensAdvanced } from "./basic-card.ts";
import { cardBody } from "./card-body.ts";
import {
  Alternatives, BlankField, BlankText, DescriptionBlock, GroupTags, ImageScreen, LooksLike, NameBlock, PictureRow, PlainOffer, ReferenceField, RenameAsk,
  ScriptInput, StripAsk, WithHoles, WordGrammarRow, WordKind, englishHint, shapeOf, translitHint, useSceneDraft,
  useWordDraft, writeCell, writtenCard,
} from "./card-editor.tsx";
import type { BlankWiring } from "./card-editor.tsx";
import { Button, ClipList, Field, Icon, Notice, plural } from "./shared.tsx";
import { blobToDataUrl, hashOf, usePlayBack, useRecorder } from "./recording-screen.tsx";
import { aboutOf, entriesOf, faceOf, partsAsked } from "./fill-in.ts";
import type { Entry, Part } from "./fill-in.ts";

/** What the run reads off the card on screen when it moves on. */
export interface Filled {
  changed: boolean;
  /** Whether anything was written since it opened: a new card that came
      with words on it is worth saving before anybody touches it. */
  edited: boolean;
  /** Why it cannot be saved, in the teacher's words; empty when it can. */
  problem: string;
  card: Partial<Card>;
  /** The fields that differ from the card as it opened. */
  touched: string[];
  spread: { from: string; to: string }[];
  stripped: string[];
}

type Sounds = { clips?: string[]; slowClips?: string[] };

/*
 * Recording one word where it stands: a tap starts, a tap stops, and it is
 * played back. `busy` is another word's recording going on, and `onBusy`
 * says this one is, from the first tap until the sound is stored.
 */
function RecordHere({ label, sounds, off, busy, onBusy, onChange }: {
  label: string;
  sounds: Sounds;
  /** No word to say yet. */
  off: boolean;
  busy: boolean;
  onBusy: (on: boolean) => void;
  /** The lists as they are now, and the recording made, in place of which. */
  onChange: (next: { clips: string[]; slowClips: string[] }, made?: string, over?: string) => void;
}) {
  const back = usePlayBack();
  const [error, setError] = useState("");
  const over = useRef("");
  const clips = sounds.clips || [];
  const slow = sounds.slowClips || [];
  /* The latest, since a sound is stored a moment after it is heard. */
  const put = useRef<(hash: string) => void>(() => {});
  put.current = (hash) => {
    const swap = (list: string[]) => list.map((h) => (h === over.current ? hash : h));
    const held = clips.includes(over.current) || slow.includes(over.current);
    onChange(held ? { clips: swap(clips), slowClips: swap(slow) } : { clips: [...new Set([...clips, hash])], slowClips: slow }, hash, held ? over.current : "");
  };
  const mic = useRecorder(async (blob) => {
    try {
      const hash = await hashOf(blob);
      void back.play(hash, blob);
      await API.putOrHold("clip", hash, await blobToDataUrl(blob));
      put.current(hash);
    } catch (e) {
      setError(API.explain(e));
    } finally {
      onBusy(false);
    }
  });
  const begin = (again = "") => {
    setError("");
    over.current = again;
    back.stop();
    onBusy(true);
    void mic.begin();
  };
  /* Refused the microphone: nothing is going on after all. */
  const refused = mic.error;
  const free = useRef(onBusy);
  free.current = onBusy;
  useEffect(() => { if (refused) free.current(false); }, [refused]);
  const all = [...clips.map((id) => ({ id, slow: false })), ...slow.map((id) => ({ id, slow: true }))];
  return (
    <div className="at-field" data-el="fill-recording">
      <label className="at-label">Recording</label>
      <ClipList
        clips={all.map((c, i) => ({ id: c.id, label: `${c.slow ? "Slow recording" : "Recording"}${all.length > 1 ? ` ${i + 1}` : ""}` }))}
        onAgain={mic.on || busy ? undefined : begin}
        onChange={(next) => {
          const kept = next.map((c) => (typeof c === "string" ? c : c.id));
          onChange({ clips: clips.filter((h) => kept.includes(h)), slowClips: slow.filter((h) => kept.includes(h)) });
        }}
      />
      <div className="at-fillmic">
        <button
          type="button"
          className={`at-runbutton${mic.on ? " on" : ""}`}
          disabled={off || (busy && !mic.on)}
          aria-label={mic.on ? `Stop recording ${label}`.trim() : `Record ${label}`.trim()}
          onClick={() => { if (mic.on) { back.ready(); mic.end(); } else begin(); }}
        >
          <Icon name={mic.on ? "pause" : "mic"} size={24} />
        </button>
        <span role="status">
          {mic.on ? `Tap to stop · ${mic.seconds}s`
            : back.playing ? "Playing it back"
              : off ? "Write the word first"
                : all.length ? "Tap to record another" : "Tap to record"}
        </span>
      </div>
      <Notice kind="error">{error || mic.error}</Notice>
    </div>
  );
}

/* A word as it stands, where its boxes are not the ones being filled in. */
function Said({ lang, ar, lat, en }: { lang: Lang; ar?: string; lat?: string; en?: string }) {
  return (
    <>
      {ar ? <bdi lang={lang.id} dir={lang.direction} style={{ fontFamily: lang.fontStack }}><WithHoles text={ar} /></bdi> : null}
      {lat ? <i><WithHoles text={lat} /></i> : null}
      {en ? <span><WithHoles text={en.split("\n").join(", ")} /></span> : null}
    </>
  );
}

/** One form of the card, with the boxes asked for. */
function FormHere({ lang, entry, parts, alone, sentence, blanks, onRemoveBlank, who, busy, onBusy, onChange }: {
  lang: Lang;
  entry: Entry;
  parts: Part[];
  /** The only form there is: its word is at the top of the screen. */
  alone: boolean;
  /** A sentence's words may hold blanks; a word's may not. */
  sentence: boolean;
  blanks: BlankWiring;
  onRemoveBlank: (name: string) => void;
  who: string;
  /** Which form is being recorded, if any. */
  busy: string;
  onBusy: (key: string) => void;
  onChange: (patch: Record<string, any>) => void;
}) {
  const f = entry.form;
  const fields = answerFields();
  const line = entry.at.kind === "line";
  /* The accepted answers as they are typed: one emptied for a moment is
     still a box, though the card keeps no empty answer. */
  const [rows, setRows] = useState<Answer[]>(() => answerRows(f, fields));
  const sent = useRef(`${f.ar || ""}\u0000${f.lat || ""}`);
  const now = `${f.ar || ""}\u0000${f.lat || ""}`;
  useEffect(() => {
    if (now === sent.current) return;
    sent.current = now;
    setRows(answerRows(f, fields));
  }, [now, f, fields]);
  const commit = (next: Answer[], more: Record<string, any> = {}) => {
    setRows(next);
    const packed = packAnswers(next, fields);
    const { answers: _answers, ...plain } = packed;
    sent.current = `${packed.ar}\u0000${packed.lat}`;
    onChange({ ...(line ? plain : packed), ...more });
  };
  const edit = (i: number, patch: Partial<Answer>, more: Record<string, any> = {}) =>
    commit(rows.map((r, j) => (j === i ? { ...r, ...patch } : r)), more);
  const [seeing, setSeeing] = useState(false);
  const has = (p: Part) => parts.includes(p);
  const of = alone ? "" : entry.title;
  const named = (what: string, i = 0) => `${what}${rows.length > 1 ? ` ${i + 1}` : ""}${of ? ` for ${of}` : ""}`;
  const images: string[] = f.images || [];
  const voices = (f.voices || {}) as Record<string, string>;
  const field = (value: string, onText: (v: string) => void, label: string, placeholder: string) => sentence ? (
    <BlankField wiring={blanks.english && label.startsWith("English") ? { ...blanks, names: blanks.english } : blanks} value={value} onChange={onText} label={label} lang={lang}>
      {(box) => <BlankText box={box} className="at-input" value={value} label={label} placeholder={placeholder} onChange={onText} onRemove={onRemoveBlank} />}
    </BlankField>
  ) : (
    <input className="at-input" value={value} aria-label={label} placeholder={placeholder} onChange={(e) => onText(e.target.value)} />
  );
  return (
    <div className={alone ? "" : "at-formblock"} data-el="fill-form">
      {alone ? null : (
        <div className="at-formhead at-fillhead">
          <span className="at-formnum">{entry.title}</span>
          <span className="at-fillsaid">
            <Said lang={lang} ar={has("ar") ? "" : f.ar} lat={has("lat") ? "" : f.lat} en={has("en") ? "" : f.en} />
          </span>
        </div>
      )}
      {rows.map((row, i) => (
        <div key={i}>
          {has("ar") ? (
            <Field label={i ? `Another ${lang.scriptLabel} answer` : lang.scriptLabel}>
              {sentence ? (
                <BlankField wiring={blanks} value={row.text} onChange={(v) => edit(i, { text: v })} label={named(lang.scriptLabel, i)} lang={lang} script>
                  {(box) => <ScriptInput lang={lang} value={row.text} onChange={(v) => edit(i, { text: v })} box={box} onRemoveBlank={onRemoveBlank} />}
                </BlankField>
              ) : (
                <ScriptInput lang={lang} value={row.text} label={named(lang.scriptLabel, i)} placeholder={lang.scriptNative} onChange={(v) => edit(i, { text: v })} />
              )}
            </Field>
          ) : rows.length > 1 && (has("lat") || has("rec")) ? (
            <p className="at-fillsaid"><Said lang={lang} ar={row.text} /></p>
          ) : null}
          {!i && has("ar") && lang.marks && !sentence && !line && String(f.ar || "").trim() && !hasMarks(String(f.ar), lang)
            ? <p className="at-formneed unmet">{`No ${lang.marks.name} yet.`}</p> : null}
          {has("lat") ? (
            <Field label={lang.translitLabel}>
              {field(row.lat, (v) => edit(i, { lat: v }), named(lang.translitLabel, i), translitHint(lang))}
            </Field>
          ) : null}
          {has("rec") ? (
            <RecordHere
              label={of}
              sounds={row as Sounds}
              off={!String(row.text || "").trim()}
              busy={!!busy}
              onBusy={(on) => onBusy(on ? `${entry.key}/${i}` : "")}
              onChange={(next, made, over) => {
                const held = new Set(rows.flatMap((r, j) => { const s = (j === i ? next : r) as Sounds; return [...(s.clips || []), ...(s.slowClips || [])]; }));
                const kept = Object.fromEntries(Object.entries(voices).filter(([h]) => held.has(h)));
                /* One made again keeps the name of the one it replaces. */
                const name = over ? voices[over] : who;
                if (made && name) kept[made] = name;
                edit(i, next, { voices: kept });
              }}
            />
          ) : null}
        </div>
      ))}
      {has("en") ? (
        <Field label="English">
          <Alternatives value={f.en} of={of} moreLabel="Other English answers" onChange={(v) => onChange({ en: v })}
            render={(v, set, label) => field(v, set, label || (of ? `English for ${of}` : "English"), englishHint(lang))} />
        </Field>
      ) : null}
      {has("img") ? (
        <div className="at-field">
          <label className="at-label">Image</label>
          <PictureRow hashes={images} className="at-readthumbs" picClass="at-readthumb" />
          <Button icon="image" variant="ghost" className={images.length ? "at-mt3" : ""} aria-label={named(images.length ? "Change the images" : "Add an image")} onClick={() => setSeeing(true)}>
            {images.length ? "Change" : "Add an image"}
          </Button>
        </div>
      ) : null}
      {seeing ? (
        <ImageScreen
          title={of ? `Images · ${of}` : "Images"}
          images={images}
          onChange={(next) => onChange({ images: next })}
          onClose={() => setSeeing(false)}
          noneFits={{ on: !!f.noPicture, set: (on) => onChange({ noPicture: on || undefined }) }}
        />
      ) : null}
    </div>
  );
}

const same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

export function FillCard({ card, lang, allCards, modules = [], ticks, who, live, onChanged, onBusy }: {
  /** A new card has no id yet. */
  card: Card;
  lang: Lang;
  allCards: Card[];
  /** For the line that says where a card like this new one is. */
  modules?: Module[];
  ticks: ReadonlySet<string>;
  /** Who is speaking on what is recorded. */
  who: string;
  /** Written on every draw: what moving on would save. */
  live: React.MutableRefObject<Filled | null>;
  onChanged: (changed: boolean) => void;
  /** A recording is being made or stored, and the card waits for it. */
  onBusy: (busy: boolean) => void;
}) {
  const shape = shapeOf(card);
  const word = useWordDraft({ card, lang, allCards, draft: null, shape });
  const talk = useSceneDraft({ card: shape === "scene" ? card : null, allCards });
  const [tagging, setTagging] = useState(false);
  const [recording, setRecording] = useState("");

  const d = { lang, shape, forms: word.forms as Record<string, any>[], cells: word.cells, category: word.category, lines: talk.lines };
  const isNew = !card.id;
  const all = entriesOf(d);
  const ofTicks = all.map((entry) => ({ entry, parts: partsAsked(entry, ticks) })).filter((x) => x.parts.length > 0);
  /* A new verb is written in its table, so with none of its tenses ticked
     the first of them is asked: a card has to say something. */
  const first = all.find((e) => e.box);
  const asked = isNew && first && !ofTicks.some((x) => x.parts.includes("ar"))
    ? all.filter((e) => e.box === first.box).map((entry) => ({ entry, parts: partsAsked(entry, new Set([...ticks, first.box])) }))
    : ofTicks;
  /* A kind chosen here opens the boxes that go with it, in the same breath. */
  const about = aboutOf(d, card);
  const lead = (word.forms[0] || {}) as Record<string, any>;
  const alone = asked.length === 1 && !asked[0].entry.box && shape !== "scene";

  const w = writtenCard({ word, talk, shape, chosen: card.decks || [] });
  /* A plain card stays one until something only the fuller kind holds is
     said about it, as it does on its own page. */
  const plain = shape === "word" && !opensAdvanced(card) && !w.category && !w.fills.length && !w.ref && w.forms.length < 2 &&
    !(lang.lexical && asksLexical(lang, { category: "", value: lead[lang.lexical.key] }) && String(lead[lang.lexical.key] || "").trim());
  const kept = plain ? basicCard(w, word.main) : w;
  const body = cardBody(card, lang.id, { ...kept, clue: String(card.clue || ""), capitals: card.capitals });
  const [opened] = useState(body);
  const touched = Object.keys(body).filter((k) => !same((body as any)[k], (opened as any)[k]));
  const edited = touched.length > 0 || w.spread.length > 0 || w.stripped.length > 0;
  const wrote = isNew && all.some(({ form: f }) =>
    [f.ar, f.en, f.lat, f[DESC]].some((v) => String(v || "").trim()) || ["images", "clips", "slowClips"].some((k) => (f[k] || []).length > 0));
  const changed = isNew ? wrote : edited;
  const named = lang.scriptLabel;
  /* A verb is listed by a name of its own, since no one form of it is the
     word, so one made or turned into a verb here is asked for it. */
  const asksName = word.standsIn && !String(card.name || "").trim();
  const problem =
    shape === "scene" ? (talk.canSave ? "" : "A line needs its words.")
      : word.standsIn ? (word.needsForm ? "The verb needs at least one form, with its English." : word.needsName && asksName ? "The verb needs its card name." : "")
        : !String(word.main.ar || "").trim() ? `The card needs its ${named}.`
          : word.trouble && slotTrouble(word.main) ? "The same blanks have to be in every box of the sentence."
            : word.strayHoles.length ? "Only a sentence can have a blank in it." : "";
  live.current = { changed, edited, problem, card: { ...card, ...body }, touched, spread: w.spread, stripped: w.stripped };
  const tell = useRef(onChanged);
  tell.current = onChanged;
  useEffect(() => tell.current(changed), [changed]);
  const wait = useRef(onBusy);
  wait.current = onBusy;
  useEffect(() => wait.current(!!recording), [recording]);

  const write = (e: Entry, patch: Record<string, any>) => {
    const at = e.at;
    if (at.kind === "form") word.setForm(at.i, { ...(word.forms[at.i] as any), ...patch });
    else if (at.kind === "box") word.fillBox(at.box, { ...word.emptyBox(at.box), ...patch });
    else if (at.kind === "line") talk.setLine(at.i, { ...talk.lines[at.i], ...patch });
    else word.setCells((cells) => writeCell({ cells, of: at.of, mint: word.mintCell }, at.row, at.col, patch));
  };
  const blanks: BlankWiring = useMemo(() => ({ names: word.holes }), [word.holes]);
  const face = faceOf(card);
  /* What the card is, over the boxes: less whatever is being written, and
     not where its own word heads a block of its own below. */
  const headed = !alone && shape !== "scene" && asked.some((x) => x.entry.form === word.forms[0]);
  const top = alone ? asked[0].parts : [];
  const show = { ar: top.includes("ar") ? "" : face.ar, lat: top.includes("lat") ? "" : face.lat, en: top.includes("en") ? "" : face.en };
  const offered = word.fillsOffer;
  /* The two notes a new card has everywhere else it is made: the word typed
     with its article, and a card that looks like one already there. */
  const [whole, setWhole] = useState(false);
  const [waved, setWaved] = useState<string[]>([]);
  const leadWord = String(lead.ar || "");
  const leadMeans = String(lead.en || "");
  const like = useMemo(
    () => (isNew && leadWord.trim() && leadMeans.trim()
      ? cardsLike(allCards, { id: "", lang: lang.id }, { id: "", ar: leadWord, en: leadMeans, lat: "" } as any, (x) => plainWordOf(x, lang))
      : []),
    [isNew, leadWord, leadMeans, allCards, lang],
  ).filter((c) => !waved.includes(c.id));
  return (
    <>
      {!headed && (show.ar || show.lat || show.en) ? (
        <div className={`at-runword at-fillword${show.ar.length > 28 ? " long" : ""}`} data-el="fill-word">
          <Said lang={lang} {...show} />
        </div>
      ) : null}
      {/* First, since a kind chosen here opens boxes of its own below. */}
      {ticks.has("kind") && "kind" in about ? <WordKind word={word} /> : null}
      {asksName ? <NameBlock word={word} talk={talk} scene={false} /> : null}
      {ticks.has("property") && "property" in about ? <WordGrammarRow lang={lang} word={word} startOpen /> : null}
      {asked.map(({ entry, parts }) => (
        <FormHere
          key={entry.key}
          lang={lang}
          entry={entry}
          parts={parts}
          alone={alone}
          sentence={shape === "sentence"}
          blanks={blanks}
          onRemoveBlank={(name) => entry.at.kind === "form" && word.dropBlank(entry.at.i, name)}
          who={who}
          busy={recording}
          onBusy={setRecording}
          onChange={(patch) => write(entry, patch)}
        />
      ))}
      {isNew && !whole && hasArticle(leadWord, lang) ? (
        <PlainOffer word={leadWord} lang={lang} onKeep={() => setWhole(true)}
          onPlain={(plain) => word.setForm(0, { ...lead, ar: plain } as any)} />
      ) : null}
      {like.length ? <LooksLike cards={like} lang={lang} modules={modules} onDismiss={() => setWaved((was) => was.concat(like.map((c) => c.id)))} /> : null}
      {ticks.has("lexical") && "lexical" in about ? <ReferenceField word={word} lang={lang} /> : null}
      {ticks.has("description") && "description" in about ? (
        <DescriptionBlock word={word} lang={lang} alone={word.ownForms.length + word.tableCells.length === 1} startOpen />
      ) : null}
      {ticks.has("groups") && "groups" in about ? (
        <>
          <GroupTags word={word} offered={offered} full={word.fills.length >= MAX_FILLS} open={tagging} onOpen={setTagging} />
          {!tagging && <RenameAsk word={word} />}
          {!tagging && <StripAsk word={word} />}
        </>
      ) : null}
    </>
  );
}

/** How many recordings and pictures a card holds, for what a run added. */
export const heldOn = (card: Partial<Card>): { sounds: number; pictures: number } => {
  const all = [...((card.forms || []) as Record<string, any>[]), ...((card.lines || []) as Record<string, any>[])];
  return {
    sounds: new Set(all.flatMap((f) => [...(f.clips || []), ...(f.slowClips || [])])).size,
    pictures: new Set(all.flatMap((f) => f.images || [])).size,
  };
};

export const addedLine = (sounds: number, pictures: number): string =>
  [sounds > 0 && plural(sounds, "recording"), pictures > 0 && plural(pictures, "image")].filter(Boolean).join(" and ");
