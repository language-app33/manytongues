/*
 * The people of a language whose *I* and *you* are chosen for the two of
 * them (0.925, the owner's 2a): a row for each pair, and for *he*, *she*,
 * *we* and *they*, grouped by when students meet them.
 *
 * It arrives filled in with the usual words, all of them on, and nothing is
 * a card until it is saved: one Save writes every row that is on. From then
 * on a row can be changed, recorded or switched off, and a pair of the
 * teacher's own added. Switching a row off keeps its card, so its
 * recordings and what students know of it are there if it comes back.
 *
 * What each card is, and what it fills, is people.ts.
 */
import { useMemo, useRef, useState } from "react";
import { RecordingScreen } from "./recording-screen.tsx";
import type { Card, Lang } from "./types.ts";
import { formsOf } from "./cards.ts";
import { PEOPLE_STEPS, isOwnPair, isPeopleCard, isPersonOff, kindOfRow, lastStep, ownPairId, pairOf, peopleEnglish, peopleLabel, peopleRowOf, wordsOfPair } from "./people.ts";
import type { PeopleRow, Speaker } from "./people.ts";
import { Button, Field, Help, Icon, ModuleSwitch, Notice, PickSheet, Screen, Segmented, plural, useReach } from "./shared.tsx";
import { ScriptInput } from "./card-editor.tsx";
import * as API from "./courses-api.ts";

/** What one row holds while it is being written. */
type Row = {
  /** The word for "I", or the one word of a row that is no pair. */
  i: string;
  you: string;
  on: boolean;
  clips: string[];
  slowClips: string[];
  voices: Record<string, string>;
};

/** Whether a language has people to write. */
export const hasPeople = (lang: Lang | null | undefined): boolean => !!(lang && lang.people && lang.people.length);

const isPair = (row: PeopleRow) => kindOfRow(row.id) === "pair";
const wordsIn = (row: PeopleRow, r: Row) => (isPair(row) ? pairOf(r.i, r.you) : r.i.trim());
const whole = (row: PeopleRow, r: Row) => !!r.i.trim() && (!isPair(row) || !!r.you.trim());

export function PeopleEditor({ lang, cards, busy, onSave, onClose, modules, onModule, sharedNote }: {
  lang: Lang;
  /** The set's cards, the ones switched off included. */
  cards: Card[];
  busy?: boolean;
  modules?: { id: string; title: string; locked?: boolean; cardCount?: number }[];
  /** Put the whole set into a module, or take it out; saved straight away. */
  onModule?: (moduleId: string, on: boolean) => void;
  onSave: (card: Partial<Card>, modules: string[]) => Promise<unknown>;
  onClose: () => void;
  sharedNote?: string;
}) {
  const held = useMemo(
    () => Object.fromEntries(cards.filter((c) => c && c.lang === lang.id && isPeopleCard(c)).map((c) => [String(c.person), c])) as Record<string, Card>,
    [cards, lang.id],
  );
  const started = Object.keys(held).length > 0;
  const [added, setAdded] = useState<PeopleRow[]>([]);
  const rows = useMemo(() => {
    const own = Object.values(held).filter((c) => isOwnPair(String(c.person)));
    const known = (lang.people || []).concat(own.map((c) => peopleRowOf(c, lang.people)).filter((r): r is PeopleRow => !!r));
    return known.concat(added.filter((a) => !known.some((k) => k.id === a.id)));
  }, [held, lang.people, added]);

  /* A row as its card has it, or as it arrives. Once anything is saved, a
     row with no card is one the teacher left off. */
  const onFile = (row: PeopleRow): Row => {
    const card = held[row.id];
    const lead = (card ? formsOf(card)[0] || {} : {}) as Record<string, any>;
    const ar = String(lead.ar || "") || row.ar;
    const two = isPair(row) ? wordsOfPair(ar) : { i: ar, you: "" };
    return {
      ...two,
      on: card ? !isPersonOff(card) : !started,
      clips: Array.isArray(lead.clips) ? lead.clips : [],
      slowClips: Array.isArray(lead.slowClips) ? lead.slowClips : [],
      voices: lead.voices || {},
    };
  };
  const [drafts, setDrafts] = useState<Record<string, Row>>({});
  const rowAt = (row: PeopleRow): Row => drafts[row.id] || onFile(row);
  const set = (row: PeopleRow, patch: Partial<Row>) =>
    setDrafts((d) => ({ ...d, [row.id]: { ...(d[row.id] || onFile(row)), ...patch } }));

  const [open, setOpen] = useState("");
  const [recording, setRecording] = useState<PeopleRow | null>(null);
  const [how, setHow] = useState(false);
  const [adding, setAdding] = useState<{ to: string; by: Speaker | ""; i: string; you: string } | null>(null);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const reach = useReach();
  const saveRef = useRef<() => Promise<void>>(async () => {});
  const setModules = useMemo(
    () => [...new Set(Object.values(held).flatMap((c) => (Array.isArray((c as any).decks) ? ((c as any).decks as string[]) : [])))],
    [held],
  );

  const changed = rows.filter((row) => {
    const now = rowAt(row);
    if (!held[row.id]) return now.on && whole(row, now);
    const was = onFile(row);
    return whole(row, now) && (now.on !== was.on || wordsIn(row, now) !== wordsIn(row, was) ||
      now.clips.join() !== was.clips.join() || now.slowClips.join() !== was.slowClips.join() ||
      [...now.clips, ...now.slowClips].some((h) => (now.voices[h] || "") !== (was.voices[h] || "")));
  });

  async function save() {
    setError("");
    try {
      for (const [n, row] of changed.entries()) {
        setSaving(changed.length > 1 ? `${n + 1} of ${changed.length}` : "Saving\u2026");
        const now = rowAt(row);
        const card = held[row.id];
        await onSave(
          {
            ...(card || {}),
            id: card ? card.id : "",
            lang: lang.id,
            category: "pronoun",
            person: row.id,
            ...(isOwnPair(row.id) ? { name: row.to } : {}),
            forms: [{
              ...((card && formsOf(card)[0]) || {}),
              ar: wordsIn(row, now),
              lat: "",
              en: peopleEnglish(row),
              clips: now.clips,
              slowClips: now.slowClips,
              voices: now.voices,
              ask: now.on,
              lend: now.on,
            }],
          } as Partial<Card>,
          now.on ? setModules : [],
        );
      }
      setDrafts({});
      reach.ok();
    } catch (e) {
      if (!reach.caught(e, () => saveRef.current())) setError(API.explain(e));
    } finally {
      setSaving("");
    }
  }
  saveRef.current = save;

  if (recording) {
    const now = rowAt(recording);
    return (
      <RecordingScreen
        lang={lang.id}
        name={wordsIn(recording, now)}
        form={now}
        voices={now.voices}
        names={rows.flatMap((r) => Object.values(rowAt(r).voices))}
        onChange={(next) => set(recording, next)}
        onClose={() => setRecording(null)}
      />
    );
  }

  const steps = Array.from({ length: lastStep(rows) }, (_, n) => n + 1);
  return (
    <Screen
      title={`People \u00b7 ${lang.name}`}
      onBack={onClose}
      className="cardform named"
      action={
        <Button variant="primary" size="sm" disabled={!changed.length || !!saving || busy} onClick={save}>
          <Icon name="save" />
          {saving || "Save"}
        </Button>
      }
    >
      {sharedNote ? <Help>{sharedNote}</Help> : null}
      <Help>
        {started
          ? "Who says what to whom. Untick what you don\u2019t teach."
          : "Who says what to whom, already filled in. Untick what you don\u2019t teach, change any word, then save."}
      </Help>
      <div className="at-row at-mb3">
        <Button variant="ghost" size="sm" onClick={() => setHow(true)}>How sentences use them</Button>
      </div>
      {how ? (
        <PickSheet
          title="In a sentence card"
          lede={`Leave the people open in the ${lang.scriptLabel}, and write the English as usual. The app makes the sentence for every pair.`}
          onClose={() => setHow(false)}
        >
          <ul className="at-checklist">
            <li><b>{lang.scriptLabel}</b>{": tap Blank and choose \u201cI\u201d, \u201cyou\u201d, \u201che\u201d and so on"}</li>
            <li><b>English</b>{": \u201cI thank you\u201d, with no blanks for the people"}</li>
            <li><b>Students see</b>{" a line under the question, such as \u201cSaid to a man a little older\u201d"}</li>
          </ul>
        </PickSheet>
      ) : null}
      <Notice kind="error">{error}</Notice>
      {modules && onModule ? (
        <Field label="Modules" lede="In a module, students practise the pairs one group at a time, from the first to the last.">
          {started ? (
            <ModuleSwitch modules={modules} chosen={setModules} of="word set" onToggle={(id, wasOn) => onModule(id, !wasOn)} />
          ) : (
            <Help>Save first, then the set can go in a module.</Help>
          )}
        </Field>
      ) : null}
      {steps.map((step) => (
        <div className="at-formblock at-people" key={step}>
          <p className="at-groupline">{`${step}. ${PEOPLE_STEPS[step - 1] || "Others"}`}</p>
          {rows.filter((r) => r.step === step).map((row) => {
            const now = rowAt(row);
            const label = peopleLabel(row);
            const takes = now.clips.length + now.slowClips.length;
            const shown = open === row.id;
            return (
              <div className="at-peoplerow" key={row.id} data-person={row.id}>
                <div className="at-peoplehead">
                  <label className="at-tickrow">
                    <input
                      type="checkbox"
                      checked={now.on}
                      aria-label={`Teach ${wordsIn(row, now)}: ${label}`}
                      onChange={(e) => set(row, { on: e.target.checked })}
                    />
                    <span className="at-tickbody">
                      <b lang={lang.id} style={{ fontFamily: lang.fontStack }}>{wordsIn(row, now)}</b>
                      <span className="at-hint">{label}{takes ? ` \u00b7 ${plural(takes, "recording")}` : ""}</span>
                    </span>
                  </label>
                  <Button variant="ghost" size="sm" aria-expanded={shown} aria-label={`${shown ? "Done with" : "Change"} ${wordsIn(row, now)}`} onClick={() => setOpen(shown ? "" : row.id)}>
                    {shown ? "Done" : "Change"}
                  </Button>
                </div>
                {shown ? (
                  <div className="at-peopleedit">
                    <Field label={isPair(row) ? "\u201cI\u201d" : lang.scriptLabel}>
                      <ScriptInput lang={lang} value={now.i} label={isPair(row) ? `The word for I: ${label}` : `${lang.scriptLabel} for ${label}`} onChange={(v) => set(row, { i: v })} />
                    </Field>
                    {isPair(row) ? (
                      <Field label={"\u201cYou\u201d"}>
                        <ScriptInput lang={lang} value={now.you} label={`The word for you: ${label}`} onChange={(v) => set(row, { you: v })} />
                      </Field>
                    ) : null}
                    <Button variant="ghost" size="sm" icon="mic" disabled={!whole(row, now)} aria-label={`Recordings for ${label}`} onClick={() => setRecording(row)}>
                      {takes ? plural(takes, "recording") : isPair(row) ? "Record both words" : "Record"}
                    </Button>
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      ))}
      <Button variant="ghost" icon="add" onClick={() => setAdding({ to: "", by: "", i: "", you: "" })}>Add a pair</Button>
      {adding ? (
        <PickSheet title="Add a pair" onClose={() => setAdding(null)}>
          <Field label="Said to" hint="As students will read it: “Said to a teacher”.">
            <input className="at-input" value={adding.to} maxLength={60} placeholder="a teacher" aria-label="Who it is said to" onChange={(e) => setAdding({ ...adding, to: e.target.value })} />
          </Field>
          <Field label="Said by">
            <Segmented
              label="Said by"
              options={[{ value: "", label: "Anyone" }, { value: "m", label: "A man" }, { value: "f", label: "A woman" }]}
              value={adding.by}
              onChange={(v) => setAdding({ ...adding, by: v as Speaker | "" })}
            />
          </Field>
          <Field label={"\u201cI\u201d"}>
            <ScriptInput lang={lang} value={adding.i} label="The word for I" onChange={(v) => setAdding({ ...adding, i: v })} />
          </Field>
          <Field label={"\u201cYou\u201d"}>
            <ScriptInput lang={lang} value={adding.you} label="The word for you" onChange={(v) => setAdding({ ...adding, you: v })} />
          </Field>
          <Button
            variant="primary"
            disabled={!adding.to.trim() || !adding.i.trim() || !adding.you.trim()}
            onClick={() => {
              const id = ownPairId(adding.by, Math.random().toString(36).slice(2, 10));
              const row: PeopleRow = { id, step: lastStep(lang.people || []), ar: pairOf(adding.i, adding.you), to: adding.to.trim(), ...(adding.by ? { by: adding.by } : {}) };
              setAdded((a) => a.concat([row]));
              setDrafts((d) => ({ ...d, [id]: { i: adding.i, you: adding.you, on: true, clips: [], slowClips: [], voices: {} } }));
              setAdding(null);
            }}
          >
            Add
          </Button>
        </PickSheet>
      ) : null}
    </Screen>
  );
}
