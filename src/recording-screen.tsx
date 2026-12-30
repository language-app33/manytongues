/*
 * Making recordings: the one screen every recording is made on, and the
 * pieces of it (moved out of the card editor in 0.911).
 *
 * `useRecorder` is the only microphone in the app and `usePlayBack` plays
 * back what it has just heard (the owner's 5a): stopping a recording plays
 * it, so a mistake is heard while the word is still in the mouth, and it is
 * kept unless it is made again.
 */
import { useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import type React from "react";
import * as API from "./courses-api.ts";
import { evenBlob, wavOf } from "./even-loudness.ts";
import {
  Button, CLIP_KINDS, ClipList, Field, Help, Icon, Locked, Notice, PickSheet, RadioGroup, Screen, plural, useReach,
} from "./shared.tsx";
import {
  accentOf, lastSpeaker, onVoices, peopleIn, rememberSpeaker, saidName, setVoicesHere, speakerOf, voicesHere, voicesIn,
} from "./speakers.ts";
import type { LangVoices, VoiceChange } from "./speakers.ts";

export async function hashOf(blob: Blob) {
  const buf = await blob.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", buf);
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function blobToDataUrl(blob: Blob) {
  return new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(new Error("read-failed"));
    r.readAsDataURL(blob);
  });
}

/** The space's accents and speakers for a language, drawn again as they change. */
export function useVoices(lang: string): LangVoices {
  useSyncExternalStore(onVoices, voicesHere);
  return voicesIn(lang);
}

/** One change to them, on the server and then here. */
export async function changeVoices(lang: string, change: VoiceChange): Promise<void> {
  setVoicesHere((await API.setVoices(lang, change)).voices);
}

/* ---- the microphone ---- */

/* A slow reading is a longer one, so the cap allows for it: the old
   fifteen seconds was set when there was one speed to record. */
const LONGEST_MS = 25000;

/** Records one thing at a time. `onDone` is handed what was heard. */
export function useRecorder(onDone: (blob: Blob) => void) {
  const [on, setOn] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState("");
  const rec = useRef<MediaRecorder | null>(null);
  const tick = useRef<ReturnType<typeof setInterval> | null>(null);
  const cap = useRef<ReturnType<typeof setTimeout> | null>(null);
  const live = useRef(true);
  const done = useRef(onDone);
  done.current = onDone;

  const end = useCallback(() => {
    if (tick.current) clearInterval(tick.current);
    if (cap.current) clearTimeout(cap.current);
    setOn(false);
    if (rec.current && rec.current.state !== "inactive") rec.current.stop();
  }, []);

  /* Left while it runs: the microphone is let go, and what it heard with it. */
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
      end();
    };
  }, [end]);

  async function begin() {
    setError("");
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices) {
      setError("This browser won't let the app use the microphone");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!live.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      const mr = new MediaRecorder(stream, { audioBitsPerSecond: 24000 });
      const chunks: Blob[] = [];
      mr.ondataavailable = (e) => e.data && e.data.size && chunks.push(e.data);
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        if (live.current) done.current(new Blob(chunks, { type: mr.mimeType || "audio/webm" }));
      };
      rec.current = mr;
      setElapsed(0);
      setOn(true);
      const from = Date.now();
      tick.current = setInterval(() => setElapsed(Date.now() - from), 100);
      mr.start();
      cap.current = setTimeout(end, LONGEST_MS);
    } catch (e) {
      setError(
        String(e && (e as any).name) === "NotAllowedError"
          ? "Microphone permission was refused"
          : "Couldn't reach the microphone"
      );
    }
  }
  return { on, seconds: (elapsed / 1000).toFixed(1), error, begin, end };
}

/**
 * Plays back what was just recorded, as a learner will hear it.
 *
 * `ready` is called inside the tap that stops the recording: a phone lets a
 * sound start by itself only from a player a tap has already started, so
 * that tap starts this one on a moment of silence.
 */
export function usePlayBack() {
  const el = useRef<HTMLAudioElement | null>(null);
  const url = useRef("");
  const [playing, setPlaying] = useState(false);
  const drop = () => {
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = "";
  };
  const stop = useCallback(() => {
    if (el.current) {
      el.current.onended = null;
      el.current.pause();
    }
    setPlaying(false);
  }, []);
  useEffect(() => () => {
    if (el.current) {
      el.current.onended = null;
      el.current.pause();
    }
    drop();
  }, []);
  const load = (blob: Blob): HTMLAudioElement => {
    if (!el.current) el.current = new Audio();
    drop();
    url.current = URL.createObjectURL(blob);
    el.current.src = url.current;
    return el.current;
  };
  const ready = () => {
    try {
      const p = load(wavOf(new Float32Array(480))).play();
      if (p && p.catch) p.catch(() => {});
    } catch (e) { /* No sound here: Play is still beside the recording. */ }
  };
  const play = async (hash: string, blob: Blob) => {
    try {
      const a = load(await evenBlob(hash, blob));
      a.onended = () => setPlaying(false);
      setPlaying(true);
      await a.play();
    } catch (e) {
      setPlaying(false);
    }
  };
  return { playing, ready, play, stop };
}

/* ---- who is speaking ---- */

const OWN = "own";
const NONE = "none";

/**
 * Who is speaking, chosen from the people of this language or added; and
 * their accent, where the space has written its accents.
 *
 * With `clip`, it is about that one recording: the accent chosen is its own,
 * and the speaker's stays what it was. Without, the accent is the speaker's,
 * for all of theirs.
 */
export function SpeakerSheet({ lang, name, clip, also, onName, onClose }: {
  lang: string;
  name: string;
  clip?: string;
  also?: string[];
  onName: (name: string) => void;
  onClose: () => void;
}) {
  const v = useVoices(lang);
  const now = saidName(v, name);
  const [who, setWho] = useState(now);
  const [typed, setTyped] = useState("");
  const [accent, setAccent] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const people = peopleIn(lang, [...(also || []), now]);
  const said = typed.trim() || who;
  const usual = (said && (speakerOf(v, said) || {}).accent) || "";
  const usualName = (v.accents.find((a) => a.id === usual) || {}).name;
  const own = clip ? v.clips[clip] : undefined;
  const held = clip ? (own === undefined ? OWN : own || NONE) : usual || NONE;
  const picked = accent === null ? held : accent;
  const done = async () => {
    setError("");
    onName(said);
    if (picked !== held && (clip || said)) {
      setBusy(true);
      try {
        const id = picked === NONE ? "" : picked;
        await changeVoices(lang, clip
          ? { do: "clip-accent", hash: clip, accent: picked === OWN ? null : id }
          : { do: "speaks", name: said, accent: id });
      } catch (e) {
        setBusy(false);
        setError(API.explain(e));
        return;
      }
    }
    onClose();
  };
  return (
    <PickSheet title="Who is speaking?" onClose={onClose}>
      <RadioGroup
        quiet
        label="Who is speaking?"
        name="speaker"
        options={[...people.map((n) => {
          const a = v.accents.find((x) => x.id === (speakerOf(v, n) || {}).accent);
          return { value: n, label: n, note: a ? a.name : undefined };
        }), { value: "", label: "No name" }]}
        value={typed.trim() ? null : who}
        onChange={(n) => { setWho(n); setTyped(""); setAccent(null); }}
      />
      <Field label="Somebody new">
        <input
          className="at-input"
          value={typed}
          maxLength={40}
          aria-label="Name of somebody new"
          onChange={(e) => { setTyped(e.target.value); setAccent(null); }}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); void done(); } }}
        />
      </Field>
      {v.accents.length > 0 && (clip || said) ? (
        <RadioGroup
          label={clip ? "Accent of this recording" : `${said}'s accent`}
          lede={clip ? undefined : `For everything ${said} records. One recording can be changed on its own.`}
          name="speaker-accent"
          options={[
            ...(clip && said ? [{ value: OWN, label: `${said}'s own`, note: usualName || "None chosen yet" }] : []),
            ...v.accents.map((a) => ({ value: a.id, label: a.name })),
            { value: NONE, label: "None" },
          ]}
          value={picked === OWN && !said ? NONE : picked}
          onChange={setAccent}
        />
      ) : null}
      <Notice kind="error">{error}</Notice>
      <div className="at-row at-mt4">
        <Button variant="primary" disabled={busy} onClick={() => void done()}>Done</Button>
      </div>
    </PickSheet>
  );
}

/** The one line that says who is speaking now, and changes it (15a). */
export function SpeakerLine({ lang, who, onWho, also }: {
  lang: string;
  who: string;
  onWho: (name: string) => void;
  also?: string[];
}) {
  const v = useVoices(lang);
  const [open, setOpen] = useState(false);
  const name = saidName(v, who);
  const accent = name ? v.accents.find((a) => a.id === (speakerOf(v, name) || {}).accent) : undefined;
  return (
    <div className="at-speaker">
      <Icon name="person" />
      <span className="at-speakerwho">
        <small>Who is speaking?</small>
        <b>{name || "No name"}</b>{accent ? ` · ${accent.name}` : ""}
      </span>
      <Button size="sm" variant="ghost" onClick={() => setOpen(true)} aria-label="Change who is speaking">Change</Button>
      {open && <SpeakerSheet lang={lang} name={name} also={also} onName={onWho} onClose={() => setOpen(false)} />}
    </div>
  );
}

/** Who is speaking, held for a screen and remembered for the next one. */
export function useSpeaker(lang: string, or = ""): [string, (name: string) => void] {
  const [who, setWho] = useState(() => lastSpeaker(lang) || or);
  return [who, (name) => { rememberSpeaker(lang, name); setWho(name); }];
}

/* ---- the screen ---- */

type Speed = "clips" | "slowClips";
const NO_NAMES: string[] = [];

/*
 * A screen of its own, one section per speed.
 *
 * One recorder rather than two, pointed at whichever section asked for it —
 * two would mean two live microphones the moment somebody pressed the
 * second button while the first was still running.
 *
 * Every place that makes a recording opens this: a card's answers, lines and
 * table cells, the numbers, the pronouns and Add cards. What it is handed is
 * a thing with `clips` on it. Its bar reads "Recording for" and the word,
 * named by the caller, which is the one that knows what the word is.
 */
export function RecordingScreen({ name, lang, form, onChange, onClose, voices, names = NO_NAMES }: {
  /** The word these recordings are of, as written on the card. */
  name: string;
  /** The language it is in, which says whose voices and accents to offer. */
  lang: string;
  form: { clips?: string[], slowClips?: string[] };
  onChange: (next: { clips: string[], slowClips: string[], voices: Record<string, string> }) => void;
  onClose: () => void;
  /**
   * Who is speaking on each recording, by hash (0.632). Required (0.908): it
   * was optional, and the numbers screen left it out, so nobody could be
   * named there. Every caller has to keep the names somewhere, and the type
   * check is what says so.
   */
  voices: Record<string, string>;
  /** Names used beside this word — on the card's other forms, the set's
      other words — offered to tap with everybody else's. */
  names?: string[];
}) {
  const v = useVoices(lang);
  const named = voices;
  const heardNow = [...(form.clips || []), ...(form.slowClips || [])];
  const [who, setWho] = useSpeaker(lang, heardNow.map((h) => named[h]).filter(Boolean).pop() || "");
  /* The recording whose speaker is being changed after it was made. */
  const [naming, setNaming] = useState("");
  /* Opened from a card being read: the takes, to listen to, and nothing
     that makes or removes one. */
  const locked = useContext(Locked);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const reach = useReach();
  /* What the microphone is on for: a speed, and the take it replaces. */
  const [aim, setAim] = useState<{ key: Speed; over: string }>({ key: "clips", over: "" });
  /* The one just made, offered again while it is still the last thing done. */
  const [made, setMade] = useState<{ key: Speed; id: string } | null>(null);
  const back = usePlayBack();
  /* The latest store, for Retry: see ImageScreen's addRef. */
  const storeRef = useRef<(blobs: Blob[], key: Speed, over?: string) => Promise<string[]>>(async () => []);

  const listOf = (key: Speed): string[] => form[key] || [];
  /* The names follow the recordings: one removed takes its name with it,
     one made is saved with whoever is speaking now, and one made again keeps
     the name of the one it replaces. */
  const put = (key: Speed, next: string[], added: string[] = [], over = "") => {
    const clips = key === "clips" ? next : form.clips || [];
    const slowClips = key === "slowClips" ? next : form.slowClips || [];
    const speaks = over ? named[over] || "" : who.trim().slice(0, 40);
    const kept: Record<string, string> = {};
    for (const h of [...clips, ...slowClips]) {
      const name = added.includes(h) ? speaks : named[h];
      if (name) kept[h] = name;
    }
    onChange({ clips, slowClips, voices: kept });
  };

  /* Several at once, from a drop or a multiple pick, are saved one after
     another and added in a single change: adding each as it landed would
     read the list from before the last one was added, and keep only the
     final file. Whatever is not audio is left out and said so, rather than
     uploaded as a recording nobody can play. */
  async function store(blobs: Blob[], key: Speed, over = ""): Promise<string[]> {
    const audio = blobs.filter((b) => !b.type || b.type.startsWith("audio/"));
    const skipped = blobs.length - audio.length;
    setError(skipped ? `${plural(skipped, "file")} left out — only audio can be a recording` : "");
    if (!audio.length) return [];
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
      if (!reach.caught(e, () => storeRef.current(rest, key, over))) setError(API.explain(e));
    } finally {
      if (added.length) {
        const was = listOf(key);
        const at = over ? was.indexOf(over) : -1;
        put(key, at < 0 ? was.concat(added) : [...was.slice(0, at), ...added, ...was.slice(at + 1)], added, at < 0 ? "" : over);
        /* An accent set on the one replaced is the new one's too. Quietly:
           failing, it is only the speaker's usual accent again. */
        const own = at < 0 ? undefined : v.clips[over];
        if (own !== undefined) changeVoices(lang, { do: "clip-accent", hash: added[0], accent: own }).catch(() => {});
      }
      setBusy("");
    }
    return added;
  }
  storeRef.current = store;

  const mic = useRecorder(async (blob) => {
    void hashOf(blob).then((id) => back.play(id, blob));
    const [id] = await storeRef.current([blob], aim.key, aim.over);
    setMade(id ? { key: aim.key, id } : null);
  });
  const begin = (key: Speed, over = "") => {
    back.stop();
    setMade(null);
    setAim({ key, over });
    void mic.begin();
  };
  const end = () => {
    back.ready();
    mic.end();
  };
  const labelOf = (id: string, i: number) => {
    const accent = accentOf(v, id, named[id] || "");
    return [`Take ${i + 1}`, named[id] && `Recorded by ${saidName(v, named[id])}`, accent && accent.name].filter(Boolean).join(" · ");
  };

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
        <Help>Make one at regular speed, a slow one, or both. It plays back when you stop, and is kept unless you record it again.</Help>
      )}
      <Notice kind="error">{error || mic.error}</Notice>

      {!locked && <SpeakerLine lang={lang} who={who} onWho={setWho} also={[...heardNow.map((h) => named[h]).filter(Boolean), ...names]} />}

      {CLIP_KINDS.map((kind) => {
        const list = listOf(kind.key);
        const mine = mic.on && aim.key === kind.key;
        const last = made && made.key === kind.key && list.includes(made.id) ? made.id : "";
        return (
          <section className="at-panel" key={kind.key}>
            <p className="at-eyebrow">{kind.title}</p>
            <Help>{kind.what}</Help>

            {/* Numbered takes rather than named speeds: which speed these
                are is the heading directly above them. */}
            <ClipList
              clips={list.map((id, i) => ({ id, named: !!named[id], label: labelOf(id, i) }))}
              onName={!locked ? setNaming : undefined}
              onAgain={!locked && !mic.on && !busy ? (id) => begin(kind.key, id) : undefined}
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
                  Stop — {mic.seconds}s
                </Button>
              ) : (
                <Button
                  size="sm"
                  onClick={() => begin(kind.key)}
                  disabled={!!busy || mic.on}
                  icon="mic"
                >
                  {busy || `Record ${kind.short.toLowerCase()}`}
                </Button>
              )}
              {last && !mic.on ? (
                <Button size="sm" variant="ghost" icon="refresh" disabled={!!busy} onClick={() => begin(kind.key, last)}>Record again</Button>
              ) : null}
            </div>
            {last && back.playing ? <p className="at-hint" role="status">Playing it back…</p> : null}

            {/* A box to drop files on beside every Record, because a
                teacher who has the files already should never have to play
                them into a microphone to get them onto the card. One per
                speed, so where a file is dropped is which speed it is.
                Pressed, it opens the file picker, which is how a phone —
                with nothing to drag — gets the same thing. */}
            <ClipDrop
              label={kind.short}
              disabled={!!busy || mic.on}
              onFiles={(files) => { setMade(null); void store(files, kind.key); }}
            />
            </>
            )}
          </section>
        );
      })}

      {naming && (
        <SpeakerSheet
          lang={lang}
          name={named[naming] || ""}
          clip={naming}
          also={[...Object.values(named), ...names]}
          onName={(said) => {
            const kept: Record<string, string> = {};
            for (const h of heardNow) {
              const n = h === naming ? said : named[h];
              if (n) kept[h] = n;
            }
            onChange({ clips: form.clips || [], slowClips: form.slowClips || [], voices: kept });
          }}
          onClose={() => setNaming("")}
        />
      )}
    </Screen>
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
