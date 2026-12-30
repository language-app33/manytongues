/*
 * A language's pronouns, written once.
 *
 * In a language whose verbs change with who does them, a pronoun is not
 * one more word: it is what picks the verb's column. أنا is *I*, and a
 * sentence "{{pronoun}} {{verb}} عربي" filled with it wants بحكي and not
 * بيحكي. Nothing about a pronoun's number or gender can say which column
 * it is — "I" and "he" are both singular — so it has to be told, and the
 * set is fixed: it is the columns the verb table already has.
 *
 * So there is one screen per language, a row per column, the way numbers
 * are written: the teacher types each pronoun, how it is said, what it
 * means, and records it. Each row becomes an ordinary card of the Pronoun
 * kind carrying `person` — the column it is — which is what lets it be
 * practised like any other card, go in a deck, be recorded, sync and be
 * backed up with nothing new underneath, while a sentence's verb takes
 * its column by name (see personFor in verbs.ts).
 *
 * A row left empty makes no card. A row cleared that had one leaves the
 * card alone: taking a card away is the card list's job, where what else
 * it is in can be seen.
 *
 * The pronouns are a word set (0.569): a deck takes them as a whole, from
 * here or from the deck's Add existing cards. So a pronoun written after the
 * set is in a deck goes into that deck too, and students get each one as
 * soon as it is written rather than only those that were there first.
 *
 * Each row also says what the pronoun reads as in English with *to be* —
 * "I am" — and as a question — "am I", which is what the `{{pronoun-is}}`
 * and `{{is-pronoun}}` blanks put in a sentence's English. They arrive
 * filled in from the English (see beReadings), follow it while nobody has
 * changed them, and are stored only where the teacher wrote something
 * else: an empty reading is the automatic one, so a pronoun saved before
 * this reads correctly without being opened.
 */
import { RecordingScreen } from "./recording-screen.tsx";
import { useMemo, useRef, useState } from "react";
import type { Card, Lang } from "./types.ts";
import { verbOf } from "./languages.ts";
import { personsOf, picksOf, pronounLabel, pronounPersonsOf } from "./verbs.ts";
import { formsOf } from "./cards.ts";
import { beReadings } from "./variables.ts";
import { Button, Icon, ModuleSwitch, Field, Help, Notice, PickSheet, Screen, plural, useReach } from "./shared.tsx";
import { ScriptInput } from "./card-editor.tsx";
import * as API from "./courses-api.ts";

/** What one row holds while it is being written. */
type Row = {
  ar: string;
  lat: string;
  en: string;
  /* What it reads as with "to be", and as a question — as shown, which is
     the automatic reading until the teacher writes another. */
  enIs: string;
  enAsk: string;
  clips: string[];
  slowClips: string[];
  /* Who is speaking on each, by recording (0.887). */
  voices: Record<string, string>;
};

const EMPTY: Row = { ar: "", lat: "", en: "", enIs: "", enAsk: "", clips: [], slowClips: [], voices: {} };

/* The English a row's readings are worked out from: what was typed, or the
   column's own name where nothing was — which is what a save writes. */
const englishOf = (row: Row, label: string) => row.en.trim() || label;

/* The row as the card on file has it, or empty — with its readings filled
   in from its English wherever the card carries none of its own.

   `old` is English this row used to be given by default and no longer is:
   "I (m)" from before there was one *I* (0.851). Shown as the plain name,
   so the row counts as changed and the next save puts it right. */
const rowOf = (card: Card | undefined, label: string, old: string[] = []): Row => {
  const made = beReadings(label);
  if (!card) return { ...EMPTY, enIs: made.is, enAsk: made.ask };
  const lead = (formsOf(card)[0] || {}) as Record<string, any>;
  const stored = String(lead.en || "");
  const en = old.includes(stored.trim()) ? label : stored;
  const auto = beReadings(en.trim() || label);
  return {
    ar: String(lead.ar || ""),
    lat: String(lead.lat || ""),
    en,
    enIs: String(card.enIs || "") || auto.is,
    enAsk: String(card.enAsk || "") || auto.ask,
    clips: Array.isArray(lead.clips) ? lead.clips : [],
    slowClips: Array.isArray(lead.slowClips) ? lead.slowClips : [],
    voices: lead.voices || {},
  };
};

const same = (a: Row, b: Row) =>
  a.ar === b.ar && a.lat === b.lat && a.en === b.en &&
  a.enIs.trim() === b.enIs.trim() && a.enAsk.trim() === b.enAsk.trim() &&
  a.clips.join() === b.clips.join() && a.slowClips.join() === b.slowClips.join() &&
  [...a.clips, ...a.slowClips].every((h) => (a.voices[h] || "") === (b.voices[h] || ""));

/* A reading as it is stored: nothing where it is what the English would
   give anyway, so it goes on following the English. */
const kept = (said: string, auto: string) => (said.trim() && said.trim() !== auto ? said.trim() : "");

/* Recordings of two cards as one list, without repeats, at most twelve. */
const MOST_CLIPS = 12;
const joinClips = (a: unknown, b: unknown): string[] =>
  [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])].map(String).filter(Boolean))].slice(0, MOST_CLIPS);

/* A row with the recordings of a same-word twin's card added (0.851): the
   "I (f)" card that came before there was one *I*. */
const withTwin = (row: Row, twin: Card | undefined): Row => {
  if (!twin) return row;
  const lead = (formsOf(twin)[0] || {}) as Record<string, any>;
  return { ...row, clips: joinClips(row.clips, lead.clips), slowClips: joinClips(row.slowClips, lead.slowClips), voices: { ...lead.voices, ...row.voices } };
};

/** The pronoun card for one column of this language, where there is one. */
export const pronounCardFor = (cards: Card[], langId: string, person: string): Card | undefined =>
  cards.find((c) => c && c.lang === langId && c.person === person);

/**
 * Whether a language has pronouns to write: a verb table whose columns are
 * people. A language whose verbs do not change with the person — Vietnamese —
 * declares one column, and there is nothing for a pronoun to pick.
 */
export const hasPronouns = (lang: Lang | null | undefined): boolean =>
  pronounPersonsOf(verbOf(lang)).length > 1;

/**
 * The tick under a row that adds its feminine column for the whole space
 * (0.851): on Pronouns, and since 0.856 on Attached pronouns too. One
 * switch, wherever it is ticked, so both screens always say the same.
 */
export function FeminineTick({ id, label, on, onSwitch }: {
  /** The switch: "you-pl-f". */
  id: string;
  /** The column it adds, for a screen reader. */
  label: string;
  on: boolean;
  onSwitch: (id: string, on: boolean) => void | Promise<unknown>;
}) {
  return (
    <label className="at-tickrow at-mt3" data-switch={id}>
      <input
        type="checkbox"
        checked={on}
        aria-label={`Add a feminine form: ${label}`}
        onChange={(e) => void onSwitch(id, e.target.checked)}
      />
      <span className="at-tickbody">
        <b>Add a feminine form</b>
      </span>
    </label>
  );
}

export function PronounsEditor({ lang, cards, busy, onSave, onRemove, onClose, modules, onModule, sharedNote, switches = [], onSwitch }: {
  lang: Lang;
  /** The teacher's cards, which is where the pronouns already written are. */
  cards: Card[];
  busy?: boolean;
  /** The decks in this language, which the set can be put in from here. */
  modules?: { id: string; title: string; locked?: boolean; cardCount?: number }[];
  /** Put the whole set into a deck, or take it out; saved straight away. */
  onModule?: (moduleId: string, on: boolean) => void;
  /** Save one card; resolves when the server has it (or it is kept for later). */
  onSave: (card: Partial<Card>, modules: string[]) => Promise<unknown>;
  /** Delete one card: the "I (f)" pronoun once its recordings are on "I". */
  onRemove?: (card: Card) => Promise<unknown>;
  onClose: () => void;
  /** A line at the top of the set's screen: that the space's teachers share
      it (0.725). */
  sharedNote?: string;
  /** The optional columns the space has on (0.851), and the way to switch
      one: a tick under *you (pl)* and *they*. No ticks without onSwitch. */
  switches?: string[];
  onSwitch?: (id: string, on: boolean) => void | Promise<unknown>;
}) {
  const switchKey = switches.join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const persons = useMemo(() => pronounPersonsOf(verbOf(lang)), [lang, switchKey]);
  /* The optional column a row's tick switches on: the one whose only
     switch is this row's id with "-f" — "you-pl-f" under "you-pl". Read off
     the language's columns, so no language is named here. */
  const womenOnly = (id: string) =>
    ((verbOf(lang) || { persons: [] }).persons || []).find(
      (p) => Array.isArray(p.optional) && p.optional.length === 1 && p.optional[0] === `${id}-f`,
    ) || null;
  /* Each row's same-word twin and the card on file for it (0.851): an "I
     (f)" written before there was one *I*. */
  const twins = useMemo(() => {
    const out: Record<string, Card> = {};
    for (const t of personsOf(verbOf(lang))) {
      if (!t.samePronoun || !t.joins) continue;
      const card = pronounCardFor(cards, lang.id, t.id);
      if (card) out[t.joins] = card;
    }
    return out;
  }, [lang, cards]);
  /* A row with no card of its own but a twin's takes the twin's card: the
     save turns it into this row's, so nothing need be deleted. */
  const held = useMemo(
    () => Object.fromEntries(persons.map((p) => [p.id, pronounCardFor(cards, lang.id, p.id) || twins[p.id]])),
    [persons, cards, lang.id, twins],
  );
  /* The twin whose recordings are added to a row and whose card goes once
     the row is saved — only where the row has a card of its own. */
  const folding = useMemo(
    () => Object.fromEntries(persons.flatMap((p) => (twins[p.id] && held[p.id] !== twins[p.id] ? [[p.id, twins[p.id]]] : []))) as Record<string, Card>,
    [persons, twins, held],
  );
  /* What a row was called by default before, and is not now: "I (m)". */
  const oldNames = (p: (typeof persons)[number]) => {
    const name = pronounLabel(p);
    const twin = personsOf(verbOf(lang)).find((t) => t.samePronoun && t.joins === p.id);
    return twin ? [p.label, twin.label].filter((x) => x !== name) : [];
  };
  const startRow = (p: (typeof persons)[number]) =>
    withTwin(rowOf(held[p.id], pronounLabel(p), oldNames(p)), folding[p.id]);
  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(persons.map((p) => [p.id, startRow(p)])),
  );
  const [recording, setRecording] = useState<string | null>(null);
  /* The panel saying how sentences use the pronouns, and the pronouns
     whose English is open to change (0.732, the owner's 3b). */
  const [how, setHow] = useState(false);
  const [openEn, setOpenEn] = useState<Set<string>>(new Set());
  const toggleEn = (id: string) =>
    setOpenEn((was) => {
      const next = new Set(was);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const reach = useReach();
  const saveRef = useRef<() => Promise<void>>(async () => {});
  /* The decks the set is in: any that holds a pronoun of it. */
  const setModules = useMemo(
    () => [...new Set(Object.values(held).flatMap((c) => (c && Array.isArray((c as any).decks) ? (c as any).decks as string[] : [])))],
    [held],
  );

  /* A row that came with a tick starts from its card, where one was written
     before the column was switched off (0.856): empty, a save would have
     taken its recordings off it. */
  const rowAt = (r: Record<string, Row>, id: string): Row => {
    if (r[id]) return r[id];
    const p = persons.find((x) => x.id === id);
    return p ? startRow(p) : EMPTY;
  };
  const set = (id: string, patch: Partial<Row>) =>
    setRows((r) => ({ ...r, [id]: { ...rowAt(r, id), ...patch } }));
  /* The English changed: a reading nobody has touched — still what the old
     English gave — follows it, and one the teacher wrote stays theirs. */
  const setEnglish = (id: string, label: string, en: string) =>
    setRows((r) => {
      const was = rowAt(r, id);
      const before = beReadings(englishOf(was, label));
      const after = beReadings(en.trim() || label);
      return {
        ...r,
        [id]: {
          ...was,
          en,
          enIs: was.enIs === before.is ? after.is : was.enIs,
          enAsk: was.enAsk === before.ask ? after.ask : was.enAsk,
        },
      };
    });
  /* What would be saved: rows with a word in them that differ from their
     card, and every row a twin is still to be folded into. */
  const changed = persons.filter((p) => {
    const row = rowAt(rows, p.id);
    const card = held[p.id];
    const onFile = rowOf(card, pronounLabel(p));
    return row.ar.trim() && (!same(row, onFile) || !!folding[p.id] || (!!card && card.person !== p.id));
  });

  async function save() {
    setSaving(true);
    setError("");
    try {
      for (const p of changed) {
        const row = rowAt(rows, p.id);
        const card = held[p.id];
        /* The column's own grammar where it has one — "he" is singular and
           masculine — so the pronoun agrees like any word where a sentence
           asks it to. "I" has none, and needs none: the column is named. */
        const picks = picksOf(p).length === 1 ? picksOf(p)[0] : {};
        const label = pronounLabel(p);
        const auto = beReadings(englishOf(row, label));
        await onSave(
          {
            ...(card || {}),
            id: card ? card.id : "",
            lang: lang.id,
            category: "pronoun",
            person: p.id,
            /* Only where it differs from what the English gives — see kept.
               Written as "" rather than left out, so a reading taken back
               to the automatic one is taken off the card. */
            enIs: kept(row.enIs, auto.is),
            enAsk: kept(row.enAsk, auto.ask),
            forms: [{
              ...((card && formsOf(card)[0]) || {}),
              ar: row.ar.trim(),
              lat: row.lat.trim(),
              en: row.en.trim() || label,
              clips: row.clips,
              slowClips: row.slowClips,
              voices: row.voices,
              ...picks,
            }],
          } as Partial<Card>,
          card && Array.isArray((card as any).decks) ? (card as any).decks : setModules,
        );
        /* Its recordings are on this row's card now: the twin goes. */
        if (folding[p.id] && onRemove) await onRemove(folding[p.id]);
      }
      reach.ok();
    } catch (e) {
      if (!reach.caught(e, () => saveRef.current())) setError(API.explain(e));
    } finally {
      setSaving(false);
    }
  }
  saveRef.current = save;

  if (recording) {
    const p = persons.find((x) => x.id === recording);
    const row = rowAt(rows, recording);
    return (
      <RecordingScreen
        lang={lang.id}
        name={row.ar || (p ? pronounLabel(p) : "")}
        form={row}
        voices={row.voices}
        names={Object.values(rows).flatMap((r) => Object.values(r.voices))}
        onChange={(next) => set(recording, next)}
        onClose={() => setRecording(null)}
      />
    );
  }

  return (
    <Screen
      title={`Pronouns · ${lang.name}`}
      onBack={onClose}
      /* The title wraps onto a second line rather than losing the
         language under Save (the module's and course's way, 0.756). */
      className="cardform named"
      /* Save at the top right, greyed until something changes, as on the
         other word sets (0.854, the owner's 2a). */
      action={
        <Button variant="primary" size="sm" disabled={!changed.length || saving || busy} onClick={save}>
          <Icon name="save" />
          {saving ? "Saving…" : "Save"}
        </Button>
      }
    >
      {sharedNote ? <Help>{sharedNote}</Help> : null}
      {/* One sentence, and the rest behind a button (0.732, the owner's 3b). */}
      <Help>Write each pronoun once. Each becomes a card, and sentences can use them.</Help>
      <div className="at-row at-mb3">
        <Button variant="ghost" size="sm" onClick={() => setHow(true)}>How sentences use them</Button>
      </div>
      {how ? (
        <PickSheet
          title="In a sentence card"
          lede="Leave a blank and the app fills in a pronoun, with the verb to match."
          onClose={() => setHow(false)}
        >
          <ul className="at-checklist">
            <li><b>{"{{pronoun}}"}</b>{" \u2014 I, you, he and the rest: \u201c___ went home\u201d"}</li>
            <li><b>{"{{pronoun-is}}"}</b>{" \u2014 with \u201cto be\u201d: \u201cI am tired\u201d"}</li>
            <li><b>{"{{is-pronoun}}"}</b>{" \u2014 as a question: \u201cam I tired?\u201d"}</li>
          </ul>
        </PickSheet>
      ) : null}
      <Notice kind="error">{error}</Notice>
      {persons.filter((p) => folding[p.id]).map((p) => {
        const twin = personsOf(verbOf(lang)).find((t) => t.samePronoun && t.joins === p.id);
        return (
          <Help key={`fold-${p.id}`}>{`The recording of \u201c${twin ? twin.label : ""}\u201d has been added to \u201c${pronounLabel(p)}\u201d. Save to keep it.`}</Help>
        );
      })}
      {modules && onModule ? (
        <Field label="Modules" lede="The modules this set is in. A pronoun written later goes into them too.">
          {Object.values(held).some(Boolean) ? (
            <ModuleSwitch
              modules={modules}
              chosen={setModules}
              of="word set"
              onToggle={(id, wasOn) => onModule(id, !wasOn)}
            />
          ) : (
            <Help>Write and save a pronoun first, then the set can go in a module.</Help>
          )}
        </Field>
      ) : null}
      <div className="at-formblock at-pronouns">
        {persons.map((p0) => {
          /* Named as the row is, "I" rather than "I (m)". */
          const p = { ...p0, label: pronounLabel(p0) };
          const row = rowAt(rows, p.id);
          const takes = row.clips.length + row.slowClips.length;
          return (
            <div className="at-part" key={p.id} data-person={p.id}>
              <p className="at-groupline">{p.label}</p>
              <Field label={lang.scriptLabel}>
                <ScriptInput
                  lang={lang}
                  value={row.ar}
                  label={`${lang.scriptLabel} for ${p.label}`}
                  onChange={(v) => set(p.id, { ar: v })}
                />
              </Field>
              {lang.translitLabel ? (
                <Field label={lang.translitLabel}>
                  <input
                    className="at-input"
                    value={row.lat}
                    aria-label={`${lang.translitLabel} for ${p.label}`}
                    onChange={(e) => set(p.id, { lat: e.target.value })}
                  />
                </Field>
              ) : null}
              {/* The English on one line, its three boxes behind Change:
                  they are filled in for the teacher and rarely touched. */}
              <p className="at-hint at-mb3">
                {`English: \u201c${row.en.trim() || p.label}\u201d, \u201c${row.enIs || beReadings(englishOf(row, p.label)).is}\u201d, \u201c${row.enAsk || beReadings(englishOf(row, p.label)).ask}\u201d `}
                <Button variant="ghost" size="sm" aria-label={openEn.has(p.id) ? `Done with the English for ${p.label}` : `Change the English for ${p.label}`}
                  onClick={() => toggleEn(p.id)}>
                  {openEn.has(p.id) ? "Done" : "Change"}
                </Button>
              </p>
              {openEn.has(p.id) ? (
                <>
                  <Field label="English">
                    <input
                      className="at-input"
                      value={row.en}
                      placeholder={p.label}
                      aria-label={`English for ${p.label}`}
                      onChange={(e) => setEnglish(p.id, p.label, e.target.value)}
                    />
                  </Field>
                  <Field label={'With \u201cto be\u201d'}>
                    <input
                      className="at-input"
                      value={row.enIs}
                      placeholder={beReadings(englishOf(row, p.label)).is}
                      aria-label={`With to be, for ${p.label}`}
                      onChange={(e) => set(p.id, { enIs: e.target.value })}
                    />
                  </Field>
                  <Field label="As a question">
                    <input
                      className="at-input"
                      value={row.enAsk}
                      placeholder={beReadings(englishOf(row, p.label)).ask}
                      aria-label={`As a question, for ${p.label}`}
                      onChange={(e) => set(p.id, { enAsk: e.target.value })}
                    />
                  </Field>
                </>
              ) : null}
              <div className="at-chips">
                <Button
                  variant="ghost"
                  size="sm"
                  icon="mic"
                  disabled={!row.ar.trim()}
                  aria-label={`Recordings for ${p.label}`}
                  onClick={() => setRecording(p.id)}
                >
                  {takes ? plural(takes, "recording") : "Record"}
                </Button>
              </div>
              {/* A women-only form, for the whole space (0.851): every verb,
                  word and adjective gets an empty box for it. Said in four
                  words since 0.854, set a step below Record. */}
              {onSwitch && womenOnly(p.id) ? (() => {
                const col = womenOnly(p.id) as NonNullable<ReturnType<typeof womenOnly>>;
                const id = (col.optional || [])[0];
                return <FeminineTick id={id} label={col.label} on={switches.includes(id)} onSwitch={onSwitch} />;
              })() : null}
            </div>
          );
        })}
      </div>
    </Screen>
  );
}
