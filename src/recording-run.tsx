/*
 * A module's missing words, recorded one after another (0.913, the owner's
 * 2a): the word fills the screen, a tap starts, a tap stops, what was said is
 * played back, and the next word comes by itself. Two taps a word.
 *
 * Each recording is sent as it is made, on its own, so stopping halfway
 * keeps everything up to there and nothing is ever published with it but
 * the recording. What could not be sent waits on this screen for Retry.
 */
import { useEffect, useRef, useState } from "react";
import type { Lang } from "./types.ts";
import type { Slot } from "./recorded.ts";
import * as API from "./courses-api.ts";
import { Button, ConfirmModal, Help, Icon, Notice, Screen, plural } from "./shared.tsx";
import { SpeakerLine, blobToDataUrl, hashOf, usePlayBack, useRecorder, useSpeaker } from "./recording-screen.tsx";

/** What a run asks for: a word of a card, or of a list for somebody else. */
export type RunWord = Pick<Slot, "key" | "ar" | "en" | "lat">;
export interface Made { hash: string; data: string; over: string; who: string }
type Failed = { word: RunWord; made: Made };

/* How long the last word stays up once it has been played back. */
const PAUSE_MS = 700;

export function RecordingRun<W extends RunWord>({ title, lang, words, named, onMade, onClose }: {
  title: string;
  lang: Lang;
  /** What is missing when it opens; it does not change while it runs. */
  words: W[];
  /** The one speaking, where it is already said: a voice's own list, or
      somebody recording through a link. Nobody is asked then. */
  named?: string;
  /** Sends one. Throwing, it is kept here for Retry. */
  onMade: (word: W, made: Made) => Promise<void>;
  onClose: () => void;
}) {
  const [list] = useState(words);
  const [at, setAt] = useState(0);
  const [chosen, setWho] = useSpeaker(lang.id);
  const who = named === undefined ? chosen : named;
  /* The recording each word has now, by its key. */
  const [made, setMade] = useState<Record<string, string>>({});
  const [failed, setFailed] = useState<Failed[]>([]);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(0);
  const [leaving, setLeaving] = useState(false);
  /* The word whose recording is being played, before the next one comes. */
  const [heard, setHeard] = useState("");
  const back = usePlayBack();
  const word = list[at];
  const done = Object.keys(made).length;
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => { live.current = false; };
  }, []);

  const send = async (w: RunWord, m: Made) => {
    setSending((n) => n + 1);
    try {
      await onMade(w as W, m);
      if (live.current) setFailed((was) => was.filter((f) => f.made.hash !== m.hash));
    } catch (e) {
      if (!live.current) return;
      setError(API.explain(e));
      setFailed((was) => was.filter((f) => f.word.key !== w.key).concat([{ word: w, made: m }]));
    } finally {
      if (live.current) setSending((n) => n - 1);
    }
  };

  const mic = useRecorder(async (blob) => {
    const w = word;
    const hash = await hashOf(blob);
    /* The one it takes the place of, where it reached the card; one still
       waiting here is simply dropped. */
    const waiting = failed.find((f) => f.word.key === w.key);
    const over = waiting ? waiting.made.over : made[w.key] || "";
    setMade((was) => ({ ...was, [w.key]: hash }));
    setHeard(w.key);
    void blobToDataUrl(blob).then((data) => send(w, { hash, data, over, who }));
    await back.play(hash, blob);
    setPlayed(w.key);
  });
  /* Played through, or could not be: the next word, unless a tap came first. */
  const [played, setPlayed] = useState("");
  useEffect(() => {
    if (!played || back.playing || heard !== played) return undefined;
    const t = setTimeout(() => {
      setHeard("");
      setPlayed("");
      setAt((n) => n + 1);
    }, PAUSE_MS);
    return () => clearTimeout(t);
  }, [played, heard, back.playing]);

  const go = (to: number) => {
    back.stop();
    setHeard("");
    setPlayed("");
    setAt(Math.max(0, to));
  };
  const begin = () => {
    back.stop();
    setHeard("");
    setPlayed("");
    void mic.begin();
  };
  const end = () => {
    back.ready();
    mic.end();
  };
  const leave = () => {
    if (failed.length || sending) setLeaving(true);
    else onClose();
  };
  const retry = () => {
    setError("");
    for (const f of failed) void send(f.word, f.made);
  };
  const has = word ? made[word.key] : "";

  return (
    <Screen
      title={title}
      onBack={leave}
      backLabel="Stop recording"
      backIcon="close"
      rise
      scrollKey="recording-run"
      className="at-runscreen"
      footer={word ? (
        <div className="at-row">
          <Button variant="ghost" disabled={!at || mic.on} onClick={() => go(at - 1)}>Back</Button>
          <Button variant={has && !mic.on ? "primary" : "ghost"} disabled={mic.on} onClick={() => go(at + 1)}>{has ? "Next" : "Skip"}</Button>
        </div>
      ) : (
        <div className="at-row">
          <Button variant="ghost" onClick={() => go(list.length - 1)}>Back</Button>
          <Button variant="primary" onClick={leave}>Done</Button>
        </div>
      )}
    >
      <Notice kind="error">{mic.error || error}</Notice>
      {failed.length ? (
        <div className="at-row at-mb3">
          <Button size="sm" icon="refresh" disabled={!!sending} onClick={retry}>{`Send ${plural(failed.length, "recording")} again`}</Button>
        </div>
      ) : null}
      {word ? (
        <>
          <div className="at-headline">
            <span className="at-count">{at + 1} / {list.length}</span>
            <div className="at-progress"><i style={{ width: `${(at / list.length) * 100}%` }} /></div>
          </div>
          {named === undefined ? <SpeakerLine lang={lang.id} who={who} onWho={setWho} /> : null}
          <div className={`at-runword${word.ar.length > 28 ? " long" : ""}`} key={word.key} data-el="run-word">
            <bdi lang={lang.id} dir={lang.direction} style={{ fontFamily: lang.fontStack }}>{word.ar}</bdi>
            {word.lat ? <i>{word.lat}</i> : null}
            {word.en ? <span>{word.en}</span> : null}
          </div>
          <div className="at-runmic">
            <button
              type="button"
              className={`at-runbutton${mic.on ? " on" : ""}`}
              aria-label={mic.on ? "Stop" : has ? "Record again" : "Record"}
              onClick={mic.on ? end : begin}
            >
              <Icon name={mic.on ? "pause" : has ? "refresh" : "mic"} size={34} />
            </button>
            <p role="status">
              {mic.on ? `Tap to stop · ${mic.seconds}s`
                : heard === word.key ? (back.playing ? "Playing it back. Tap to record it again" : "Kept. Tap to record it again")
                  : has ? "Recorded. Tap to record it again" : "Tap to record"}
            </p>
          </div>
        </>
      ) : (
        <div className="at-runword" data-el="run-done">
          <span>{done ? `${plural(done, "recording")} made` : "Nothing recorded"}</span>
          {list.length - done > 0 ? <Help>{`${plural(list.length - done, "word")} skipped, still on the list of what is missing.`}</Help> : null}
        </div>
      )}
      {leaving ? (
        <ConfirmModal
          title={failed.length ? "Leave without them?" : "Still sending"}
          confirmLabel="Leave"
          body={failed.length
            ? `${plural(failed.length, "recording")} could not be sent and will be lost.`
            : "The last recording is still on its way. Wait a moment, or it may be lost."}
          onCancel={() => setLeaving(false)}
          onConfirm={onClose}
        />
      ) : null}
    </Screen>
  );
}
