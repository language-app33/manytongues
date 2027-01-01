/*
 * Material's Recordings (0.912): what is recorded and what is missing, by
 * module (0.913), and the space's voices and accents, in one place (the
 * owner's 3b, 10a and 12a).
 *
 * A voice is a name on recordings. Naming somebody again, or saying which
 * accent they have, is done once here and holds for everything they
 * recorded: see speakers.ts for how, without touching a card.
 */
import { useMemo, useState } from "react";
import type { Card, Lang, LangId, Module } from "./types.ts";
import * as API from "./courses-api.ts";
import {
  Button, ClipList, ConfirmModal, Empty, Field, Help, MoreMenu, Notice, PickSheet, RadioGroup, Screen, Section, Segmented, plural, useSnackbar,
} from "./shared.tsx";
import { changeVoices, useVoices } from "./recording-screen.tsx";
import { AskSheet, LinkScreen, useRecordLinks } from "./record-links.tsx";
import type { RecordLink } from "./courses-api.ts";
import { RecordingRun } from "./recording-run.tsx";
import type { Made } from "./recording-run.tsx";
import { clipsHeld, eachOnce, isMissing, recordedIn, slotsOfCard } from "./recorded.ts";
import type { Recorded, Slot, SystemLike } from "./recorded.ts";
import { accentOf, peopleIn, saidName, speakerOf } from "./speakers.ts";
import type { VoiceChange } from "./speakers.ts";

const PAGE = 40;

/* One accent named, new or renamed. */
function AccentSheet({ title, name, busy, error, onSave, onClose }: {
  title: string;
  name: string;
  busy: boolean;
  error: string;
  onSave: (name: string) => void;
  onClose: () => void;
}) {
  const [said, setSaid] = useState(name);
  const ok = !!said.trim() && !busy;
  return (
    <PickSheet title={title} onClose={onClose}>
      <Field label="Name" lede="The place or people it belongs to. Students see it if they choose which accent to hear.">
        <input
          className="at-input"
          value={said}
          maxLength={40}
          aria-label="Name of the accent"
          onChange={(e) => setSaid(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && ok) { e.preventDefault(); onSave(said.trim()); } }}
        />
      </Field>
      <Notice kind="error">{error}</Notice>
      <div className="at-row at-mt4">
        <Button variant="primary" disabled={!ok} onClick={() => onSave(said.trim())}>Save</Button>
      </div>
    </PickSheet>
  );
}

/** A module, or the cards in none, with everything in it that can be heard. */
export interface RecordGroup { id: string; title: string; slots: Slot[] }

export function groupOf(d: Module, cards: Card[]): RecordGroup {
  const order = new Map((d.cardIds || []).map((id, i) => [id, i]));
  const place = (c: Card) => order.get(c.id) ?? order.size;
  return {
    id: d.id,
    title: d.title,
    slots: eachOnce(cards.filter((c) => c.lang === d.lang && (c.decks || []).includes(d.id)).sort((a, b) => place(a) - place(b)).flatMap(slotsOfCard)),
  };
}

/** Sends one recording of a run: the sound first, then where it goes. Every
    card it is on comes back: a word of a pair is on each pair that has it. */
export async function putTake(slot: Slot, made: Made): Promise<Card[]> {
  await API.putMedia("clip", made.hash, made.data);
  const r = await API.recordCard(slot.cardId, slot, { hash: made.hash, who: made.who, over: made.over });
  return [r.card, ...(r.also || [])];
}

/**
 * One module's words: the missing ones, with the way to record them one
 * after another, and those recorded. For one voice, missing is what they
 * have not said, whoever else has.
 */
export function ModuleRecordings({ group, lang, voice = "", ask = false, onLinks, onRecorded, onOpenCard, onClose }: {
  group: RecordGroup;
  lang: Lang;
  voice?: string;
  /** Whether somebody without an account can be asked: a space's module. */
  ask?: boolean;
  onLinks?: (links: RecordLink[]) => void;
  onRecorded: (card: Card) => void;
  onOpenCard: (id: string) => void;
  onClose: () => void;
}) {
  const v = useVoices(lang.id);
  const [running, setRunning] = useState(false);
  const [asking, setAsking] = useState(false);
  const [shown, setShown] = useState(PAGE);
  const missing = group.slots.filter((s) => isMissing(s, v, voice));
  const recorded = group.slots.filter((s) => !isMissing(s, v, voice));
  const word = (s: Slot) => (
    <button type="button" className="at-voiceword" onClick={() => onOpenCard(s.cardId)}>
      <b lang={lang.id} dir="auto" style={{ fontFamily: lang.fontStack }}>{s.ar}</b>
      <small>{s.en}</small>
    </button>
  );
  const askButton = ask && !voice ? (
    <div className="at-row at-mb3">
      <Button icon="person" onClick={() => setAsking(true)}>Ask somebody to record</Button>
    </div>
  ) : null;
  return (
    <Screen title={group.title} onBack={onClose} backLabel="Back to Recordings">
      <p className="at-lede">{voice
        ? `${voice} recorded ${recorded.length} of ${group.slots.length}`
        : `${recorded.length} of ${group.slots.length} recorded`}</p>
      {missing.length ? (
        <>
          <div className="at-row at-mb3">
            <Button variant="primary" icon="mic" onClick={() => setRunning(true)}>{`Record ${plural(missing.length, "word")}`}</Button>
          </div>
          <Help className="at-mb3">One after another. Skip any, and stop whenever you like: what you recorded is kept, and students hear it straight away.</Help>
          {askButton}
          <Section title={voice ? `Not recorded by ${voice}` : "Missing"} count={missing.length}>
            {missing.slice(0, shown).map((s) => <div className="at-voicerow" key={s.key}>{word(s)}</div>)}
            {missing.length > shown ? <Button variant="ghost" onClick={() => setShown(shown + PAGE)}>Show more</Button> : null}
          </Section>
        </>
      ) : askButton}
      {asking ? (
        <AskSheet module={group} missing={group.slots.filter((s) => isMissing(s, v)).length} total={group.slots.length} onLinks={onLinks} onClose={() => setAsking(false)} />
      ) : null}
      {recorded.length ? (
        <Section title="Recorded" count={recorded.length}>
          {recorded.slice(0, shown).map((s) => (
            <div className="at-voicerow" key={s.key}>
              {word(s)}
              <ClipList clips={s.clips.filter((h) => !voice || saidName(v, s.voices[h] || "") === voice).map((h, i) => {
                const name = saidName(v, s.voices[h] || "");
                const a = accentOf(v, h, name);
                return { id: h, label: [name || `Take ${i + 1}`, a && a.name].filter(Boolean).join(" · ") };
              })} />
            </div>
          ))}
          {recorded.length > shown ? <Button variant="ghost" onClick={() => setShown(shown + PAGE)}>Show more</Button> : null}
        </Section>
      ) : null}
      {running ? (
        <RecordingRun
          title={group.title}
          lang={lang}
          words={missing}
          named={voice || undefined}
          onMade={async (slot, made) => (await putTake(slot, made)).forEach(onRecorded)}
          onClose={() => setRunning(false)}
        />
      ) : null}
    </Screen>
  );
}

/* One voice: their name, their accent and everything they recorded. */
function VoiceScreen({ lang, name, recordings, groups, extra, onGroup, onRenamed, onOpenCard, onClose }: {
  lang: LangId;
  /** Empty for the recordings nobody is named on. */
  name: string;
  recordings: Recorded[];
  /** Every module of the language, for what they have not recorded. */
  groups: RecordGroup[];
  onGroup: (id: string) => void;
  /** How many more are in the numbers, which are not cards. */
  extra: number;
  onRenamed: (name: string) => void;
  onOpenCard: (id: string) => void;
  onClose: () => void;
}) {
  const v = useVoices(lang);
  const show = useSnackbar();
  const [said, setSaid] = useState(name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [shown, setShown] = useState(PAGE);
  const accent = (speakerOf(v, name) || {}).accent || "";
  const change = async (c: VoiceChange, done: string, after?: () => void) => {
    setBusy(true);
    setError("");
    try {
      await changeVoices(lang, c);
      show(done);
      if (after) after();
    } catch (e) {
      setError(API.explain(e));
    }
    setBusy(false);
  };
  const left = groups.map((g) => ({ g, n: g.slots.filter((s) => isMissing(s, v, name)).length })).filter((x) => x.n);
  const to = said.trim();
  const other = to && to !== name ? peopleIn(lang).find((n) => n !== name && n.toLocaleLowerCase() === to.toLocaleLowerCase()) : "";
  return (
    <Screen title={name || "No name"} onBack={onClose} backLabel="Back to Recordings">
      <Notice kind="error">{error}</Notice>
      {name ? (
        <>
          <Field label="Name" lede="Changed here, it changes on everything they recorded.">
            <input className="at-input" value={said} maxLength={40} aria-label="Name of this voice" onChange={(e) => setSaid(e.target.value)} />
          </Field>
          {other ? <Help>{`${other} is already here. Their recordings will be put together, and can't be told apart afterwards.`}</Help> : null}
          {to && to !== name ? (
            <div className="at-row at-mt2 at-mb3">
              <Button variant="primary" disabled={busy} onClick={() =>
                void change({ do: "rename-person", name, to }, "Name changed", () => onRenamed(other || to))}>
                {other ? "Put together" : "Change the name"}
              </Button>
            </div>
          ) : null}
          {v.accents.length ? (
            <RadioGroup
              label="Accent"
              lede="For everything they record. One recording can be changed on its own, on its card."
              name="voice-accent"
              options={[...v.accents.map((a) => ({ value: a.id, label: a.name })), { value: "", label: "None" }]}
              value={accent}
              onChange={(id) => void change({ do: "speaks", name, accent: id }, "Accent saved")}
            />
          ) : <Help>Write the accents of this language under Accents to choose one here.</Help>}
        </>
      ) : <Help>Open a card to say who is speaking on its recordings.</Help>}
      {name && left.length ? (
        <Section title="Not recorded yet">
          <div className="at-decklist2">
            {left.map(({ g, n }) => (
              <button type="button" className="at-deckcard at-openrow" key={g.id} onClick={() => onGroup(g.id)}>
                <span className="at-decktitle">{g.title}</span>
                <span className="at-deckmeta">{`${n} of ${g.slots.length} not recorded by ${name}`}</span>
              </button>
            ))}
          </div>
        </Section>
      ) : null}
      <Section title="Recordings" count={recordings.length || undefined}>
        {recordings.slice(0, shown).map((r) => {
          const a = accentOf(v, r.hash, r.who);
          return (
            <div className="at-voicerow" key={r.hash}>
              <button type="button" className="at-voiceword" onClick={() => onOpenCard(r.cardId)}>
                <b dir="auto">{r.ar || "A word"}</b>
                <small>{r.en}</small>
              </button>
              <ClipList clips={[{ id: r.hash, label: [r.slow ? "Slow" : "Regular", a && a.name].filter(Boolean).join(" · ") }]} />
            </div>
          );
        })}
        {recordings.length > shown ? <Button variant="ghost" onClick={() => setShown(shown + PAGE)}>Show more</Button> : null}
        {extra ? <Help>{`And ${plural(extra, "recording")} of numbers and times.`}</Help> : null}
      </Section>
    </Screen>
  );
}

export function RecordingsTab({ langs, languages, cards, modules, systems, onRecorded, onOpenCard }: {
  /** The languages switched on, in the order they are taught. */
  langs: LangId[];
  languages: Record<string, Lang>;
  cards: Card[];
  modules: Module[];
  /** A card with a new recording on it, as the server answered. */
  onRecorded: (card: Card) => void;
  /** The space's numbers and times, which hold recordings of their own. */
  systems: SystemLike[];
  onOpenCard: (id: string) => void;
}) {
  const [picked, setPicked] = useState<LangId>(langs[0]);
  const lang = langs.includes(picked) ? picked : langs[0];
  const v = useVoices(lang);
  const show = useSnackbar();
  const [part, setPart] = useState<"missing" | "modules" | "voices" | "accents">("missing");
  const [open, setOpen] = useState<string | null>(null);
  const [naming, setNaming] = useState<{ id: string; name: string } | null>(null);
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const all = useMemo(() => recordedIn(cards, lang, v), [cards, lang, v]);
  const groups = useMemo((): RecordGroup[] => {
    const held = modules.filter((d) => d.lang === lang);
    const ids = new Set(held.map((d) => d.id));
    return [
      ...held.map((d) => groupOf(d, cards)),
      { id: "", title: "In no module", slots: eachOnce(cards.filter((c) => c.lang === lang && !(c.decks || []).some((x) => ids.has(x))).flatMap(slotsOfCard)) },
    ].filter((g) => g.slots.length);
  }, [cards, modules, lang]);
  const [group, setGroup] = useState<string | null>(null);
  const shownGroup = groups.find((g) => g.id === group);
  const [links, setLinks] = useRecordLinks(true);
  const [openLink, setOpenLink] = useState("");
  const shownLink = links.find((l) => l.token === openLink);
  const ours = links.filter((l) => l.lang === lang).sort((a, b) => b.waiting.length - a.waiting.length || b.created - a.created);
  const listed = groups.map((g) => ({ g, left: g.slots.filter((s) => isMissing(s, v)).length }))
    .filter((x) => part === "modules" || x.left);
  const inNumbers = useMemo(() => clipsHeld(systems, lang), [systems, lang]);
  const numbersBy = (name: string) => inNumbers.filter((x) => saidName(v, x.who) === name).length;
  const theirs = (name: string) => all.filter((r) => r.who === name);
  const people = peopleIn(lang);
  const nameless = theirs("").length + numbersBy("");
  const heardIn = (id: string) =>
    [...all, ...inNumbers].filter((r) => (accentOf(v, r.hash, r.who) || { id: "" }).id === id).length;

  const change = async (c: VoiceChange, done: string) => {
    setBusy(true);
    setError("");
    try {
      await changeVoices(lang, c);
      show(done);
      setNaming(null);
      setRemoving(null);
    } catch (e) {
      setError(API.explain(e));
    }
    setBusy(false);
  };

  return (
    <>
      {langs.length > 1 ? (
        <div className="at-mb3">
          <Segmented
            label="Language"
            options={langs.map((id) => ({ value: id, label: (languages[id] || { scriptLabel: id }).scriptLabel }))}
            value={lang}
            onChange={(id) => { setPicked(id); setOpen(null); setGroup(null); }}
          />
        </div>
      ) : null}
      <Segmented
        label="What to show of the recordings"
        options={[{ value: "missing", label: "Missing" }, { value: "modules", label: "Modules" }, { value: "voices", label: "Voices" }, { value: "accents", label: "Accents" }]}
        value={part}
        onChange={(p) => { setPart(p); setError(""); }}
      />
      {part === "missing" || part === "modules" ? (
        <div className="at-decklist2 at-mt4">
          {part === "missing" ? ours.map((l) => (
            <button type="button" className={`at-deckcard at-openrow${l.waiting.length ? " at-tohear" : ""}`} key={l.token} onClick={() => setOpenLink(l.token)}>
              <span className="at-decktitle">{l.waiting.length ? `${plural(l.waiting.length, "recording")} to hear` : "Link sent, nothing yet"}</span>
              <span className="at-deckmeta">{[[...new Set(l.waiting.map((w) => w.who))].join(", "), l.title].filter(Boolean).join(" · ")}</span>
            </button>
          )) : null}
          {listed.map(({ g, left }) => (
            <button type="button" className="at-deckcard at-openrow" key={g.id} onClick={() => setGroup(g.id)}>
              <span className="at-decktitle">{g.title}</span>
              <span className="at-deckmeta">{part === "missing"
                ? `${left} of ${g.slots.length} missing`
                : left ? `${g.slots.length - left} of ${g.slots.length} recorded` : `All ${g.slots.length} recorded`}</span>
            </button>
          ))}
          {!listed.length ? (groups.length
            ? <Empty title="Nothing is missing">Every word and sentence has a recording.</Empty>
            : <Empty title="No words yet">Add cards to a module, and what they need recorded shows here.</Empty>) : null}
        </div>
      ) : part === "voices" ? (
        <div className="at-decklist2 at-mt4">
          {people.map((n) => {
            const a = v.accents.find((x) => x.id === (speakerOf(v, n) || {}).accent);
            return (
              <button type="button" className="at-deckcard at-openrow" key={n} onClick={() => setOpen(n)}>
                <span className="at-decktitle">{n}</span>
                <span className="at-deckmeta">{[plural(theirs(n).length + numbersBy(n), "recording"), a && a.name].filter(Boolean).join(" · ")}</span>
              </button>
            );
          })}
          {nameless ? (
            <button type="button" className="at-deckcard at-openrow" onClick={() => setOpen("")}>
              <span className="at-decktitle">No name</span>
              <span className="at-deckmeta">{plural(nameless, "recording")}</span>
            </button>
          ) : null}
          {!people.length && !nameless ? <Empty title="No recordings yet">Record a word on its card, and the voice shows here.</Empty> : null}
        </div>
      ) : (
        <div className="at-mt4">
          <Help className="at-mb3">
            Give a voice its accent under Voices. Once their recordings are in two accents or more, students can choose the one they want to hear.
          </Help>
          <Notice kind="error">{naming || removing ? "" : error}</Notice>
          <div className="at-decklist2">
            {v.accents.map((a) => (
              <div className="at-deckcard at-accentrow" key={a.id}>
                <span>
                  <span className="at-decktitle">{a.name}</span>
                  <span className="at-deckmeta">{plural(heardIn(a.id), "recording")}</span>
                </span>
                <MoreMenu
                  title={a.name}
                  label={`More for ${a.name}`}
                  items={[
                    { label: "Rename", icon: "edit", onClick: () => { setError(""); setNaming(a); } },
                    { label: "Remove", icon: "delete", danger: true, onClick: () => { setError(""); setRemoving(a); } },
                  ]}
                />
              </div>
            ))}
          </div>
          <div className="at-mt4">
            <Button icon="add" onClick={() => { setError(""); setNaming({ id: "", name: "" }); }}>Add an accent</Button>
          </div>
        </div>
      )}
      {naming ? (
        <AccentSheet
          title={naming.id ? "Rename this accent" : "Add an accent"}
          name={naming.name}
          busy={busy}
          error={error}
          onSave={(name) => void change(naming.id ? { do: "rename-accent", id: naming.id, name } : { do: "add-accent", name }, naming.id ? "Accent renamed" : "Accent added")}
          onClose={() => setNaming(null)}
        />
      ) : null}
      {removing ? (
        <ConfirmModal
          title={`Remove ${removing.name}?`}
          confirmLabel="Remove"
          busy={busy}
          body={<><p>{heardIn(removing.id) ? `${plural(heardIn(removing.id), "recording")} will have no accent. The recordings stay.` : "No recording has it."}</p><Notice kind="error">{error}</Notice></>}
          onCancel={() => setRemoving(null)}
          onConfirm={() => void change({ do: "remove-accent", id: removing.id }, "Accent removed")}
        />
      ) : null}
      {open !== null ? (
        <VoiceScreen
          key={open}
          lang={lang}
          name={open}
          recordings={theirs(open)}
          groups={groups}
          onGroup={setGroup}
          extra={numbersBy(open)}
          onRenamed={setOpen}
          onOpenCard={onOpenCard}
          onClose={() => { setOpen(null); setGroup(null); }}
        />
      ) : null}
      {shownLink ? (
        <LinkScreen link={shownLink} onLinks={setLinks} onKept={onRecorded} onClose={() => setOpenLink("")} />
      ) : null}
      {shownGroup && languages[lang] ? (
        <ModuleRecordings
          key={`${shownGroup.id}/${open || ""}`}
          group={shownGroup}
          lang={languages[lang]}
          voice={open || ""}
          ask={!!shownGroup.id}
          onLinks={setLinks}
          onRecorded={onRecorded}
          onOpenCard={onOpenCard}
          onClose={() => setGroup(null)}
        />
      ) : null}
    </>
  );
}
