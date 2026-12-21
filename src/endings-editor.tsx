/*
 * A language's endings, written once — the endings word set (0.851).
 *
 * Arabic writes "my book" as one word, كتابي, and the same endings carry a
 * preposition: عندي is *I have*. So the endings are a thing to learn of
 * their own, and this is where a teacher writes them: a row per column of
 * the language's attached table — ـي, ـك, ـها — each saved as a card of
 * the Ending kind carrying `person`, the column it is, the way the
 * Pronouns screen saves a pronoun. A bare ending has no recording
 * (decision 24): listening happens on whole words.
 *
 * Below the endings, the words they are practised on: any of the teacher's
 * own words, ticked here (`withEndings` on the card). The set asks for
 * five, one of them ending in ة so learners see how it changes; five is a
 * nudge, not a rule. The app never writes a word's endings (decision 9): a
 * word without them says so, with a link to write them in the card editor.
 *
 * A row left empty makes no card, and a row cleared leaves its card alone,
 * as on Pronouns.
 */
import { useMemo, useRef, useState } from "react";
import type { Card, Lang } from "./types.ts";
import { attachedOf } from "./languages.ts";
import { formsOf, leadOf } from "./cards.ts";
import { endingMeaning, endingSlotsOf, endingsWritten, endsInChange, hasPluralList } from "./endings.ts";
import { Button, Icon, ModuleSwitch, Field, Help, Notice, Screen, useReach } from "./shared.tsx";
import { ScriptInput } from "./card-editor.tsx";
import { FeminineTick } from "./pronouns-editor.tsx";
import * as API from "./courses-api.ts";

/** What one row holds while it is being written. */
type Row = { ar: string; lat: string; en: string };

const EMPTY: Row = { ar: "", lat: "", en: "" };

/** How many words the set asks for: a nudge, not a rule (decision 13). */
export const ENDING_WORDS = 5;

const rowOf = (card: Card | undefined): Row => {
  if (!card) return EMPTY;
  const lead = (formsOf(card)[0] || {}) as Record<string, any>;
  return { ar: String(lead.ar || ""), lat: String(lead.lat || ""), en: String(lead.en || "") };
};

const same = (a: Row, b: Row) => a.ar === b.ar && a.lat === b.lat && a.en === b.en;

/** The ending card for one column of this language, where there is one. */
export const endingCardFor = (cards: Card[], langId: string, person: string): Card | undefined =>
  cards.find((c) => c && c.lang === langId && c.category === "ending" && c.person === person);

/** "3 of 5" while fewer than five are chosen, and past that just the count. */
export const wordCount = (n: number): string => (n < ENDING_WORDS ? `${n} of ${ENDING_WORDS}` : `${n}`);

export function EndingsEditor({ lang, cards, words, busy, onSave, onClose, modules, onModule, sharedNote, onAddWord, onRemoveWord, onOpenWord, picker, switches = [], onSwitch }: {
  lang: Lang;
  /** The set's ending cards. */
  cards: Card[];
  /** The words the endings are practised on: the teacher's cards ticked for it. */
  words: Card[];
  busy?: boolean;
  /** The decks in this language, which the set can be put in from here. */
  modules?: { id: string; title: string; locked?: boolean; cardCount?: number }[];
  /** Put the whole set into a deck, or take it out; saved straight away. */
  onModule?: (moduleId: string, on: boolean) => void;
  /** Save one ending card; resolves when the server has it. */
  onSave: (card: Partial<Card>, modules: string[]) => Promise<unknown>;
  onClose: () => void;
  sharedNote?: string;
  /** Open the picker of the teacher's words. */
  onAddWord?: () => void;
  /** Take a word off the list: its tick, and nothing else about it. */
  onRemoveWord?: (card: Card) => void;
  /** Open a word in the card editor, to write its endings. */
  onOpenWord?: (card: Card) => void;
  /** The picker, while it is open: drawn over this screen. */
  picker?: React.ReactNode;
  /** The feminine columns the space has on, and the way to switch one: the
      Pronouns screen's own ticks (0.856). No ticks without onSwitch. */
  switches?: string[];
  onSwitch?: (id: string, on: boolean) => void | Promise<unknown>;
}) {
  const spec = attachedOf(lang);
  /* A row per column — and again for plural nouns, where the language
     has endings of their own for them (Hebrew, 0.852). */
  const switchKey = switches.join();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const slots = useMemo(() => endingSlotsOf(spec), [spec, switchKey]);
  /* The optional column a row's tick adds: "them-f" under "them". Its
     switch may go by the pronoun's name, "they-f". */
  const feminineOf = (id: string) =>
    ((spec && spec.persons) || []).find((p) => p.id === `${id}-f` && Array.isArray(p.optional) && p.optional.length === 1) || null;
  const held = useMemo(
    () => Object.fromEntries(slots.map((s) => [s.key, endingCardFor(cards, lang.id, s.key)])) as Record<string, Card | undefined>,
    [slots, cards, lang.id],
  );
  const [rows, setRows] = useState<Record<string, Row>>(() =>
    Object.fromEntries(slots.map((s) => [s.key, rowOf(held[s.key])])),
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const reach = useReach();
  const saveRef = useRef<() => Promise<void>>(async () => {});
  /* The decks the set is in: any that holds an ending of it. */
  const setModules = useMemo(
    () => [...new Set(Object.values(held).flatMap((c) => (c && Array.isArray((c as any).decks) ? (c as any).decks as string[] : [])))],
    [held],
  );
  /* A row that came with a tick starts from its card, where one was
     written before the column was switched off. */
  const rowAt = (r: Record<string, Row>, id: string) => r[id] || rowOf(held[id]);
  const set = (id: string, patch: Partial<Row>) => setRows((r) => ({ ...r, [id]: { ...rowAt(r, id), ...patch } }));
  const changed = slots.filter((s) => {
    const row = rowAt(rows, s.key);
    return row.ar.trim() && !same(row, rowOf(held[s.key]));
  });

  async function save() {
    setSaving(true);
    setError("");
    try {
      for (const s of changed) {
        const p = s.person;
        const row = rowAt(rows, s.key);
        const card = held[s.key];
        await onSave(
          {
            ...(card || {}),
            id: card ? card.id : "",
            lang: lang.id,
            category: "ending",
            person: s.key,
            forms: [{
              ...((card && formsOf(card)[0]) || {}),
              ar: row.ar.trim(),
              lat: row.lat.trim(),
              en: row.en.trim() || endingMeaning(p),
            }],
          } as Partial<Card>,
          card && Array.isArray((card as any).decks) ? (card as any).decks : setModules,
        );
      }
      reach.ok();
    } catch (e) {
      if (!reach.caught(e, () => saveRef.current())) setError(API.explain(e));
    } finally {
      setSaving(false);
    }
  }
  saveRef.current = save;

  const lead = (c: Card) => String((leadOf(c) as Record<string, any>).ar || "");
  const meaning = (c: Card) => String((leadOf(c) as Record<string, any>).en || "");
  const needsChange = !!(spec && spec.changes) && words.length > 0 && !words.some((c) => endsInChange(lead(c), spec));

  return (
    <Screen
      title={`Attached pronouns · ${lang.name}`}
      onBack={onClose}
      /* The title wraps onto a second line rather than losing the
         language under Save (the module's and course's way, 0.756). */
      className="cardform named"
      /* Save at the top right, as on the other word sets (0.854). */
      action={
        <Button variant="primary" size="sm" disabled={!changed.length || saving || busy} onClick={save}>
          <Icon name="save" />
          {saving ? "Saving…" : "Save"}
        </Button>
      }
    >
      {picker}
      {sharedNote ? <Help>{sharedNote}</Help> : null}
      <Help>Write each attached pronoun once, then choose words to practise them on.</Help>
      <Notice kind="error">{error}</Notice>
      {modules && onModule ? (
        <Field label="Modules" lede="The modules this set is in. Its words come with it.">
          {Object.values(held).some(Boolean) ? (
            <ModuleSwitch
              modules={modules}
              chosen={setModules}
              of="word set"
              onToggle={(id, wasOn) => onModule(id, !wasOn)}
            />
          ) : (
            <Help>Write and save an attached pronoun first, then the set can go in a module.</Help>
          )}
        </Field>
      ) : null}
      {(hasPluralList(spec) ? [false, true] : [false]).map((onPlural) => (
        <div className="at-formblock at-pronouns" key={onPlural ? "plural" : "one"}>
          {hasPluralList(spec) ? (
            <p className="at-groupline" data-el="ending-list">{onPlural ? "On a plural noun" : "On a singular noun"}</p>
          ) : null}
          {slots.filter((s) => s.plural === onPlural).map((s) => {
            const p = s.person;
            const row = rowAt(rows, s.key);
            const feminine = onSwitch ? feminineOf(p.id) : null;
            const switchId = feminine ? String((feminine.optional || [])[0]) : "";
            const means = endingMeaning(p);
            const named = onPlural ? `${means} (plural noun)` : means;
            return (
              <div className="at-part" key={s.key} data-person={s.key}>
                <p className="at-groupline">{means}</p>
                <Field label={lang.scriptLabel}>
                  <ScriptInput
                    lang={lang}
                    value={row.ar}
                    label={`${lang.scriptLabel} for ${named}`}
                    onChange={(v) => set(s.key, { ar: v })}
                  />
                </Field>
                {lang.translitLabel ? (
                  <Field label={lang.translitLabel}>
                    <input
                      className="at-input"
                      value={row.lat}
                      aria-label={`${lang.translitLabel} for ${named}`}
                      onChange={(e) => set(s.key, { lat: e.target.value })}
                    />
                  </Field>
                ) : null}
                <Field label="Meaning">
                  <input
                    className="at-input"
                    value={row.en}
                    placeholder={means}
                    aria-label={`Meaning of ${named}`}
                    onChange={(e) => set(s.key, { en: e.target.value })}
                  />
                </Field>
                {feminine && onSwitch ? (
                  <FeminineTick id={switchId} label={endingMeaning(feminine)} on={switches.includes(switchId)} onSwitch={onSwitch} />
                ) : null}
              </div>
            );
          })}
        </div>
      ))}
      <Field label="Practised on these words" lede={`Nouns or prepositions${hasPluralList(spec) ? ", with their plural where they have one" : ""}. ${wordCount(words.length)}`}>
        <div className="at-endwords" data-el="ending-words">
          {words.map((c) => {
            const done = endingsWritten(c, spec);
            return (
              <div className="at-endword" key={c.id} data-word={c.id}>
                <span className="at-endwordtext">
                  <b dir="auto">{lead(c)}</b>
                  <span>{meaning(c)}</span>
                </span>
                {done ? (
                  <span className="at-hint">attached pronouns written</span>
                ) : (
                  <button type="button" className="at-linkbtn" onClick={() => onOpenWord && onOpenWord(c)}>
                    Write its attached pronouns
                  </button>
                )}
                {onRemoveWord ? (
                  <Button variant="ghost" size="sm" aria-label={`Take ${lead(c)} off the list`} onClick={() => onRemoveWord(c)}>
                    Remove
                  </Button>
                ) : null}
              </div>
            );
          })}
          {needsChange && spec ? <Help>{`Add a word ending in ${spec.changes}, so learners see how it changes.`}</Help> : null}
          {onAddWord ? (
            <div className="at-mt2">
              <Button size="sm" icon="add" disabled={busy} onClick={onAddWord}>Add a word</Button>
            </div>
          ) : null}
        </div>
      </Field>
    </Screen>
  );
}
