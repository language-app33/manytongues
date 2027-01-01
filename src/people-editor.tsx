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
 * which saves it. It can be recorded, and a pair of the teacher's own added.
 *
 * A row is taught if its words are written: there is no switch beside them
 * (0.961, the owner's ask). One whose words are cleared and saved is
 * switched off on its card, and so was one unticked before; both show empty.
 * The card is kept, so its recordings and what students know of it are there
 * if the same words are written again.
 *
 * A pair is recorded one word at a time, and a word once for every pair that
 * has it (0.962, the owner's 1b), in whichever group: `filed` and `made` hold
 * the recordings by word, and Save writes every card whose words they change.
 *
 * What each card is, and what it fills, is people.ts.
 */
import { useMemo, useRef, useState } from "react";
import { RecordingScreen } from "./recording-screen.tsx";
import type { Card, Lang } from "./types.ts";
import { formsOf } from "./cards.ts";
import { isOwnPair, isPeopleCard, isPersonOff, kindOfRow, lastStep, ownPairId, PAIR_SIDES, pairOf, pairSeq, peopleEnglish, peopleLabel, peopleRowOf, peopleStepName, peopleStepOf, wordClipsOf, wordKey, wordsOfPair } from "./people.ts";
import type { PairSide, PeopleRow, Speaker, WordSound } from "./people.ts";
import { Button, ConfirmModal, Field, Help, Icon, ModuleSwitch, Notice, PickSheet, Screen, Segmented, Tile, plural, useReach } from "./shared.tsx";
import { PartBlock } from "./number-system-editor.tsx";
import { ScriptInput } from "./card-editor.tsx";
import * as API from "./courses-api.ts";

/** What one row holds while it is being written. */
type Row = {
  /** The word for "I", or the one word of a row that is no pair. */
  i: string;
  you: string;
  clips: string[];
  slowClips: string[];
  voices: Record<string, string>;
};

/** Whether a language has people to write. */
export const hasPeople = (lang: Lang | null | undefined): boolean => !!(lang && lang.people && lang.people.length);

const isPair = (row: PeopleRow) => kindOfRow(row.id) === "pair";
const wordsIn = (row: PeopleRow, r: Row) => (isPair(row) ? pairOf(r.i, r.you) : r.i.trim());
const whole = (row: PeopleRow, r: Row) => !!r.i.trim() && (!isPair(row) || !!r.you.trim());

/** A word's recordings, with who is speaking on each. */
type Heard = WordSound & { voices: Record<string, string> };
const SILENT: Heard = { clips: [], slowClips: [], voices: {} };
const takesOf = (s: WordSound): string[] => [...s.clips, ...s.slowClips];
const namesOn = (s: WordSound, voices: Record<string, string>) =>
  Object.fromEntries(takesOf(s).filter((h) => voices[h]).map((h) => [h, voices[h]]));
const sameSound = (a: Heard, b: Heard) =>
  a.clips.join() === b.clips.join() && a.slowClips.join() === b.slowClips.join() &&
  takesOf(a).every((h) => (a.voices[h] || "") === (b.voices[h] || ""));

const blank = (r: Row) => !r.i.trim() && !r.you.trim();
const NO_CLIPS = { clips: [], slowClips: [], voices: {} };

const sameRow = (a: Row, b: Row) =>
  a.i.trim() === b.i.trim() && a.you.trim() === b.you.trim() &&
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
      if (isPersonOff(c)) continue;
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

  /* What a row's card holds, switched off or not. */
  const onCard = (row: PeopleRow): Row => {
    const card = held[row.id];
    const lead = (card ? formsOf(card)[0] || {} : {}) as Record<string, any>;
    const ar = String(lead.ar || "");
    const two = isPair(row) ? wordsOfPair(ar) : { i: ar, you: "" };
    return {
      ...two,
      clips: Array.isArray(lead.clips) ? lead.clips : [],
      slowClips: Array.isArray(lead.slowClips) ? lead.slowClips : [],
      voices: lead.voices || {},
    };
  };
  const isOff = (row: PeopleRow) => !!held[row.id] && isPersonOff(held[row.id]);
  /* A row as it is taught: one switched off is as empty as one never written. */
  const onFile = (row: PeopleRow): Row => (isOff(row) ? { i: "", you: "", ...NO_CLIPS } : onCard(row));
  const [drafts, setDrafts] = useState<Record<string, Row>>({});
  const rowAt = (row: PeopleRow): Row => drafts[row.id] || onFile(row);
  const set = (row: PeopleRow, patch: Partial<Row>) =>
    setDrafts((d) => {
      const was = d[row.id] || onFile(row);
      const now = { ...was, ...patch };
      /* One switched off has its recordings back with its own words, and
         not with others. */
      if (isOff(row)) {
        const { clips, slowClips, voices, ...words } = onCard(row);
        const its = (r: Row) => wordsIn(row, r) === wordsIn(row, { ...r, ...words });
        if (its(now) !== its(was)) Object.assign(now, its(now) ? { clips, slowClips, voices } : NO_CLIPS);
      }
      return { ...d, [row.id]: now };
    });

  /* Each word's recordings as the cards have them: the cards of one word
     agree, and one that has none yet does not silence the others. */
  const filed = useMemo(() => {
    const out: Record<string, Heard> = {};
    /* Those taught first: one switched off keeps what it had that day. */
    for (const card of Object.values(held).sort((a, b) => Number(isPersonOff(a)) - Number(isPersonOff(b)))) {
      const lead = (formsOf(card)[0] || {}) as Record<string, any>;
      const words = wordsOfPair(String(lead.ar || ""));
      const sounds = wordClipsOf(lead);
      for (const side of PAIR_SIDES) {
        const key = wordKey(words[side]);
        if (key && !out[key] && takesOf(sounds[side]).length) out[key] = { ...sounds[side], voices: namesOn(sounds[side], lead.voices || {}) };
      }
    }
    return out;
  }, [held]);
  const [made, setMade] = useState<Record<string, Heard>>({});
  const soundOf = (word: string): Heard => made[wordKey(word)] || filed[wordKey(word)] || SILENT;
  /* Whether a pair's card has other recordings of its words than these. */
  const unheard = (row: PeopleRow, now: Row): boolean => {
    const lead = (held[row.id] ? formsOf(held[row.id])[0] || {} : {}) as Record<string, any>;
    return isPair(row) && PAIR_SIDES.some((side) => {
      const own = wordClipsOf(lead)[side];
      return !sameSound(soundOf(now[side]), { ...own, voices: namesOn(own, lead.voices || {}) });
    });
  };

  const [recording, setRecording] = useState<{ row: PeopleRow; side: PairSide } | null>(null);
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

  /* What Save would write: every whole row that differs from its card, and
     every one on file whose words were cleared. */
  const changed = here.filter((row) => {
    const now = rowAt(row);
    if (blank(now)) return !blank(onFile(row));
    return whole(row, now) && (!sameRow(now, onFile(row)) || unheard(row, now));
  });
  /* And the pairs of other groups that say a word recorded here. */
  const elsewhere = rows.filter((row) => row.step !== step && held[row.id] && PAIR_SIDES.some((side) => made[wordKey(onFile(row)[side])]) && unheard(row, onFile(row)));
  const toSave = changed.concat(elsewhere);

  /** Whether all of it went through. `also` is a module a group not saved
      yet is being put in, which saves it. */
  async function save(also: string[] = []): Promise<boolean> {
    setError("");
    const into = [...new Set([...chosen, ...also])];
    try {
      for (const [n, row] of toSave.entries()) {
        setSaving(toSave.length > 1 ? `${n + 1} of ${toSave.length}` : "Saving\u2026");
        const card = held[row.id];
        const taught = !blank(rowAt(row));
        /* Cleared, its card keeps the words it had: a card has to have some. */
        const now = taught ? rowAt(row) : onCard(row);
        const said = isPair(row) ? { i: soundOf(now.i), you: soundOf(now.you) } : null;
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
              ...(said ? { wordClips: { i: { clips: said.i.clips, slowClips: said.i.slowClips }, you: { clips: said.you.clips, slowClips: said.you.slowClips } } } : {}),
              voices: said ? { ...namesOn(now, now.voices), ...said.i.voices, ...said.you.voices } : now.voices,
              ask: taught,
              lend: taught,
            }],
          } as Partial<Card>,
          !taught ? [] : row.step === step ? into : (card && card.decks) || [],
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
    const { row, side } = recording;
    const now = rowAt(row);
    const word = isPair(row) ? now[side] : "";
    const form = word ? soundOf(word) : now;
    return (
      <RecordingScreen
        lang={lang.id}
        name={word || wordsIn(row, now)}
        form={form}
        voices={form.voices}
        names={rows.flatMap((r) => Object.values(rowAt(r).voices))}
        onChange={(next) => (word ? setMade((m) => ({ ...m, [wordKey(word)]: next })) : set(row, next))}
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
            const written = own.filter((row) => whole(row, rowAt(row)));
            const inModules = (groups.get(n) || new Set()).size;
            return (
              <Tile
                key={n}
                title={written.length && written.length === own.length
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
                        : `${written.length === own.length ? `All ${own.length} written` : `${written.length} of ${own.length} written`} \u00b7 ${inModules ? `in ${plural(inModules, "module")}` : "in no module yet"}`}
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
    setMade({});
    setError("");
    if (startAt) onClose();
    else setStep(0);
  };
  return (
    <Screen
      title={peopleStepName(step)}
      onBack={() => (toSave.length ? setLeaving(true) : leave())}
      className="cardform named"
      action={
        <Button variant="primary" size="sm" disabled={!toSave.length || !!saving || busy} onClick={() => void save()}>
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
      <PartBlock title="Words" role={`Write the words you teach, and leave the others empty.${here.some(isPair) ? " A word is recorded once, for every pair that has it." : ""}`}>
        {here.map((row) => {
          const now = rowAt(row);
          const label = peopleLabel(row);
          const pair = isPair(row);
          const record = (side: PairSide, of: string, ready: boolean, done: boolean) => (
            <Button size="sm" className={pair ? "at-peoplerec" : undefined} disabled={!ready} aria-label={`Recordings for ${of}`} onClick={() => setRecording({ row, side })}>
              {done ? "Recording \u2713" : "Record"}
            </Button>
          );
          const wordRecord = (side: PairSide) =>
            record(side, `${now[side].trim() || (side === "i" ? "I" : "you")}: ${label}`, !!now[side].trim(), takesOf(soundOf(now[side])).length > 0);
          /* A recording of both words from before they had their own. */
          const both = pair && whole(row, now) && takesOf(now).length > 0 && !pairSeq({ wordClips: { i: soundOf(now.i), you: soundOf(now.you) } });
          return (
            <div className="at-peoplerow" key={row.id} data-person={row.id}>
              <b>{label}</b>
              <div className="at-peopleedit" data-pair={pair ? "" : undefined}>
                <div className="at-numcell">
                  {pair ? <span className="at-label">{"\u201cI\u201d"}</span> : null}
                  <ScriptInput lang={lang} compact value={now.i} label={pair ? `The word for I: ${label}` : `${lang.scriptLabel} for ${label}`} onChange={(v) => set(row, { i: v })} />
                  {pair ? wordRecord("i") : null}
                </div>
                {pair ? (
                  <div className="at-numcell">
                    <span className="at-label">{"\u201cYou\u201d"}</span>
                    <ScriptInput lang={lang} compact value={now.you} label={`The word for you: ${label}`} onChange={(v) => set(row, { you: v })} />
                    {wordRecord("you")}
                  </div>
                ) : null}
                {pair ? null : record("i", label, whole(row, now), takesOf(now).length > 0)}
                {both ? <Help className="at-peopleboth">Students hear your recording of both words until each has its own.</Help> : null}
              </div>
              {/* Clearing one word alone saves nothing, so it says so. */}
              {!whole(row, now) && !blank(now) && !blank(onFile(row)) ? <Help>Clear both words to stop teaching this pair.</Help> : null}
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
              setDrafts((d) => ({ ...d, [id]: { i: adding.i, you: adding.you, ...NO_CLIPS } }));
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
