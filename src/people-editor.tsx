/*
 * The people of a language whose *I* and *you* are chosen for the two of
 * them (0.925, the owner's 2a): a row for each pair, and for *he*, *she*,
 * *we* and *they*, grouped by when students meet them.
 *
 * It works as the Numbers screen does (0.928, the owner's ask): the first
 * screen only lists the groups, and each opens on a page of its own, where
 * its words are written straight into their boxes, saved, and the group put
 * in a module without the others.
 *
 * The rows are there and their boxes are empty, as every word set's are
 * (0.929, the owner's ask; they used to arrive filled in). A row is a card
 * once its words are written and the group is saved, or put in a module,
 * which saves it. It can be recorded or switched off, and a pair of the
 * teacher's own added.
 * Switching a row off keeps its card, so its recordings and what students
 * know of it are there if it comes back.
 *
 * What each card is, and what it fills, is people.ts.
 */
import { useMemo, useRef, useState } from "react";
import { RecordingScreen } from "./recording-screen.tsx";
import type { Card, Lang } from "./types.ts";
import { formsOf } from "./cards.ts";
import { isOwnPair, isPeopleCard, isPersonOff, kindOfRow, lastStep, ownPairId, pairOf, peopleEnglish, peopleLabel, peopleRowOf, peopleStepName, peopleStepOf, wordsOfPair } from "./people.ts";
import type { PeopleRow, Speaker } from "./people.ts";
import { Button, ConfirmModal, Field, Help, Icon, ModuleSwitch, Notice, PickSheet, Screen, Segmented, Tile, plural, useReach } from "./shared.tsx";
import { PartBlock } from "./number-system-editor.tsx";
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

const sameRow = (a: Row, b: Row) =>
  a.i.trim() === b.i.trim() && a.you.trim() === b.you.trim() && a.on === b.on &&
  a.clips.join() === b.clips.join() && a.slowClips.join() === b.slowClips.join() &&
  [...a.clips, ...a.slowClips].every((h) => (a.voices[h] || "") === (b.voices[h] || ""));

export function PeopleEditor({ lang, cards, busy, onSave, onClose, modules, onModule, startAt = 0, sharedNote }: {
  lang: Lang;
  /** The set's cards, the ones switched off included. */
  cards: Card[];
  busy?: boolean;
  modules?: { id: string; title: string; locked?: boolean; cardCount?: number }[];
  /** Put one group into a module, or take it out; saved straight away. */
  onModule?: (moduleId: string, on: boolean, step: number) => Promise<unknown>;
  /** The group to open on, for one tapped in a module or among the cards:
      Back from it leaves. 0 for the list of them. */
  startAt?: number;
  onSave: (card: Partial<Card>, modules: string[]) => Promise<unknown>;
  onClose: () => void;
  sharedNote?: string;
}) {
  const held = useMemo(
    () => Object.fromEntries(cards.filter((c) => c && c.lang === lang.id && isPeopleCard(c)).map((c) => [String(c.person), c])) as Record<string, Card>,
    [cards, lang.id],
  );
  /* The group whose page is open, or 0 for the list. */
  const [step, setStep] = useState(startAt);
  /* The groups with anything saved, and the modules each is in. */
  const groups = useMemo(() => {
    const out = new Map<number, Set<string>>();
    for (const c of Object.values(held)) {
      const at = peopleStepOf(c, lang.people);
      const inThese = out.get(at) || new Set<string>();
      for (const id of c.decks || []) inThese.add(id);
      out.set(at, inThese);
    }
    return out;
  }, [held, lang.people]);
  const [added, setAdded] = useState<PeopleRow[]>([]);
  const rows = useMemo(() => {
    const own = Object.values(held).filter((c) => isOwnPair(String(c.person)));
    const known = (lang.people || []).concat(own.map((c) => peopleRowOf(c, lang.people)).filter((r): r is PeopleRow => !!r));
    return known.concat(added.filter((a) => !known.some((k) => k.id === a.id)));
  }, [held, lang.people, added]);

  /* A row as its card has it, or empty: to be taught, and still to write. */
  const onFile = (row: PeopleRow): Row => {
    const card = held[row.id];
    const lead = (card ? formsOf(card)[0] || {} : {}) as Record<string, any>;
    const ar = String(lead.ar || "");
    const two = isPair(row) ? wordsOfPair(ar) : { i: ar, you: "" };
    return {
      ...two,
      on: card ? !isPersonOff(card) : true,
      clips: Array.isArray(lead.clips) ? lead.clips : [],
      slowClips: Array.isArray(lead.slowClips) ? lead.slowClips : [],
      voices: lead.voices || {},
    };
  };
  const [drafts, setDrafts] = useState<Record<string, Row>>({});
  const rowAt = (row: PeopleRow): Row => drafts[row.id] || onFile(row);
  const set = (row: PeopleRow, patch: Partial<Row>) =>
    setDrafts((d) => ({ ...d, [row.id]: { ...(d[row.id] || onFile(row)), ...patch } }));

  const [recording, setRecording] = useState<PeopleRow | null>(null);
  const [how, setHow] = useState(false);
  const [adding, setAdding] = useState<{ to: string; by: Speaker | ""; i: string; you: string } | null>(null);
  const [saving, setSaving] = useState("");
  const [error, setError] = useState("");
  const reach = useReach();
  const saveRef = useRef<(also?: string[]) => Promise<boolean>>(async () => false);
  const [leaving, setLeaving] = useState(false);
  /* The modules a tick is on its way to, as the Numbers screen shows them. */
  const [moving, setMoving] = useState<Record<string, "add" | "drop">>({});
  const here = rows.filter((row) => row.step === step);
  const chosen = [...(groups.get(step) || [])];

  /* What Save would write: every whole row that differs from its card. */
  const changed = here.filter((row) => {
    const now = rowAt(row);
    if (!held[row.id]) return now.on && whole(row, now);
    return whole(row, now) && !sameRow(now, onFile(row));
  });

  /** Whether all of it went through. `also` is a module a group not saved
      yet is being put in, which saves it. */
  async function save(also: string[] = []): Promise<boolean> {
    setError("");
    const into = [...new Set([...chosen, ...also])];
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
          now.on ? into : [],
        );
      }
      /* A pair with one word written is not saved, and stays in its box. */
      setDrafts((d) => Object.fromEntries(Object.entries(d).filter(([id]) => !changed.some((row) => row.id === id))));
      reach.ok();
      return true;
    } catch (e) {
      if (!reach.caught(e, async () => void (await saveRef.current(also)))) setError(API.explain(e));
      return false;
    } finally {
      setSaving("");
    }
  }
  saveRef.current = save;

  const toModule = (id: string, wasOn: boolean) => {
    if (!onModule || saving || Object.keys(moving).length) return;
    setMoving({ [id]: wasOn ? "drop" : "add" });
    void (groups.has(step) ? onModule(id, !wasOn, step) : save([id])).finally(() => setMoving({}));
  };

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

  if (!step) {
    return (
      /* Nothing here is edited, so it has no Save: each group is written,
         saved and put in a module on its own page. */
      <Screen title={`People \u00b7 ${lang.name}`} onBack={onClose} className="cardform">
        <Help>Who says what to whom. Open a group to write its words, then put it in a module.</Help>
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
        <div className="at-numparts">
          {Array.from({ length: lastStep(rows) }, (_, n) => n + 1).map((n) => {
            const own = rows.filter((row) => row.step === n);
            const on = own.filter((row) => rowAt(row).on);
            const written = on.filter((row) => whole(row, rowAt(row)));
            const inModules = (groups.get(n) || new Set()).size;
            return (
              <Tile
                key={n}
                title={written.length && written.length === on.length
                  ? <><span className="at-numtick" aria-hidden="true"><Icon name="check" size={16} /></span>{peopleStepName(n)}</>
                  : peopleStepName(n)}
                meta={
                  <span className="at-numstates">
                    {written.length ? (
                      <span className="at-numstate at-numsample1" lang={lang.id} style={{ fontFamily: lang.fontStack }}>{written.map((row) => wordsIn(row, rowAt(row))).join(", ")}</span>
                    ) : null}
                    <span className="at-numstate">
                      {!groups.has(n)
                        ? "Not started"
                        : `${!on.length ? "None in use" : written.length === on.length ? `All ${on.length} written` : `${written.length} of ${on.length} written`} \u00b7 ${inModules ? `in ${plural(inModules, "module")}` : "in no module yet"}`}
                    </span>
                  </span>
                }
                onOpen={() => setStep(n)}
              />
            );
          })}
        </div>
        {sharedNote ? <Help className="at-mt5">{sharedNote}</Help> : null}
      </Screen>
    );
  }

  const leave = () => {
    setLeaving(false);
    setDrafts({});
    setAdded([]);
    setError("");
    if (startAt) onClose();
    else setStep(0);
  };
  return (
    <Screen
      title={peopleStepName(step)}
      onBack={() => (changed.length ? setLeaving(true) : leave())}
      className="cardform named"
      action={
        <Button variant="primary" size="sm" disabled={!changed.length || !!saving || busy} onClick={() => void save()}>
          <Icon name="save" />
          {saving || "Save"}
        </Button>
      }
    >
      <Notice kind="error">{error}</Notice>
      {modules && onModule ? (
        <PartBlock
          title="Modules"
          role={`The modules this group is in, saved straight away.${groups.has(step) || !changed.length ? "" : " Adding it to one saves its words too."}`}
        >
          {groups.has(step) || changed.length ? (
            <ModuleSwitch of="group" modules={modules} chosen={chosen} saving={moving} onToggle={toModule} />
          ) : (
            <Help>Write some of its words first, then this group can go in a module.</Help>
          )}
        </PartBlock>
      ) : null}
      <PartBlock title="Words" role={"Write the words you teach, and untick what you don\u2019t."}>
        {here.map((row) => {
          const now = rowAt(row);
          const label = peopleLabel(row);
          const takes = now.clips.length + now.slowClips.length;
          return (
            <div className="at-peoplerow" key={row.id} data-person={row.id}>
              <label className="at-tickrow">
                <input
                  type="checkbox"
                  checked={now.on}
                  aria-label={whole(row, now) ? `Teach ${wordsIn(row, now)}: ${label}` : `Teach: ${label}`}
                  onChange={(e) => set(row, { on: e.target.checked })}
                />
                <span className="at-tickbody">
                  <b>{label}</b>
                  {now.on || !whole(row, now) ? null : <span className="at-hint" lang={lang.id} style={{ fontFamily: lang.fontStack }}>{wordsIn(row, now)}</span>}
                </span>
              </label>
              {now.on ? (
                <div className="at-peopleedit" data-pair={isPair(row) ? "" : undefined}>
                  <div className="at-numcell">
                    {isPair(row) ? <span className="at-label">{"\u201cI\u201d"}</span> : null}
                    <ScriptInput lang={lang} compact value={now.i} label={isPair(row) ? `The word for I: ${label}` : `${lang.scriptLabel} for ${label}`} onChange={(v) => set(row, { i: v })} />
                  </div>
                  {isPair(row) ? (
                    <div className="at-numcell">
                      <span className="at-label">{"\u201cYou\u201d"}</span>
                      <ScriptInput lang={lang} compact value={now.you} label={`The word for you: ${label}`} onChange={(v) => set(row, { you: v })} />
                    </div>
                  ) : null}
                  <Button size="sm" disabled={!whole(row, now)} aria-label={`Recordings for ${label}`} onClick={() => setRecording(row)}>
                    {takes ? "Recording \u2713" : "Record"}
                  </Button>
                </div>
              ) : null}
            </div>
          );
        })}
      </PartBlock>
      {leaving ? (
        <ConfirmModal
          title="Save your changes?"
          body={<p>Students get them as soon as they are saved.</p>}
          confirmLabel="Save"
          altLabel="Don't save"
          danger={false}
          busy={busy}
          onAlt={leave}
          onCancel={() => setLeaving(false)}
          onConfirm={() => {
            setLeaving(false);
            void save().then((ok) => {
              if (ok) leave();
            });
          }}
        />
      ) : null}
      {/* Only among pairs: "he" and "we" are not said to anybody. */}
      {here.some(isPair) ? (
        <Button variant="ghost" icon="add" onClick={() => setAdding({ to: "", by: "", i: "", you: "" })}>Add a pair</Button>
      ) : null}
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
              const id = ownPairId(adding.by, Math.random().toString(36).slice(2, 10), step);
              const row: PeopleRow = { id, step, ar: pairOf(adding.i, adding.you), to: adding.to.trim(), ...(adding.by ? { by: adding.by } : {}) };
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
