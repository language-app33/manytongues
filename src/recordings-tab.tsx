/*
 * Material's Recordings (0.912): the space's voices and accents, one place
 * for every module (the owner's 3b, 10a and 12a).
 *
 * A voice is a name on recordings. Naming somebody again, or saying which
 * accent they have, is done once here and holds for everything they
 * recorded: see speakers.ts for how, without touching a card.
 */
import { useMemo, useState } from "react";
import type { Card, Lang, LangId } from "./types.ts";
import * as API from "./courses-api.ts";
import {
  Button, ClipList, ConfirmModal, Empty, Field, Help, MoreMenu, Notice, PickSheet, RadioGroup, Screen, Section, Segmented, plural, useSnackbar,
} from "./shared.tsx";
import { changeVoices, useVoices } from "./recording-screen.tsx";
import { clipsHeld, recordedIn } from "./recorded.ts";
import type { Recorded, SystemLike } from "./recorded.ts";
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

/* One voice: their name, their accent and everything they recorded. */
function VoiceScreen({ lang, name, recordings, extra, onRenamed, onOpenCard, onClose }: {
  lang: LangId;
  /** Empty for the recordings nobody is named on. */
  name: string;
  recordings: Recorded[];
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

export function RecordingsTab({ langs, languages, cards, systems, onOpenCard }: {
  /** The languages switched on, in the order they are taught. */
  langs: LangId[];
  languages: Record<string, Lang>;
  cards: Card[];
  /** The space's numbers and times, which hold recordings of their own. */
  systems: SystemLike[];
  onOpenCard: (id: string) => void;
}) {
  const [picked, setPicked] = useState<LangId>(langs[0]);
  const lang = langs.includes(picked) ? picked : langs[0];
  const v = useVoices(lang);
  const show = useSnackbar();
  const [part, setPart] = useState<"voices" | "accents">("voices");
  const [open, setOpen] = useState<string | null>(null);
  const [naming, setNaming] = useState<{ id: string; name: string } | null>(null);
  const [removing, setRemoving] = useState<{ id: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const all = useMemo(() => recordedIn(cards, lang, v), [cards, lang, v]);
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
            onChange={(id) => { setPicked(id); setOpen(null); }}
          />
        </div>
      ) : null}
      <Segmented
        label="Voices or accents"
        options={[{ value: "voices", label: "Voices" }, { value: "accents", label: "Accents" }]}
        value={part}
        onChange={(p) => { setPart(p); setError(""); }}
      />
      {part === "voices" ? (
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
          extra={numbersBy(open)}
          onRenamed={setOpen}
          onOpenCard={onOpenCard}
          onClose={() => setOpen(null)}
        />
      ) : null}
    </>
  );
}
