/*
 * Links for somebody without an account to record through (0.914, the
 * owner's 8a), on the teacher's side: making one, hearing what came back,
 * keeping the good ones and closing the link.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import * as API from "./courses-api.ts";
import type { RecordLink } from "./courses-api.ts";
import type { Card } from "./types.ts";
import { Button, ConfirmModal, Help, IconButton, Notice, PickSheet, RadioGroup, Screen, Section, base64ToBlob, plural, useCopy, useSnackbar } from "./shared.tsx";
import { evenBlob } from "./even-loudness.ts";
import { recordLink } from "./sign-in-link.ts";

const linkOf = (token: string) => recordLink(typeof window === "undefined" ? "" : window.location.origin, token);

/** Sends a link by the phone's own sharing, or copies it. */
function useSendLink() {
  const copy = useCopy();
  return useCallback(async (l: { token: string; title: string }) => {
    const text = `Could you record some words for me? Open this link, say your name and start. No account needed.\n${linkOf(l.token)}`;
    const nav = typeof navigator === "undefined" ? null : (navigator as Navigator & { share?: (d: ShareData) => Promise<void> });
    if (nav && typeof nav.share === "function") {
      try {
        await nav.share({ text });
        return;
      } catch (e) {
        if (e && (e as Error).name === "AbortError") return;
      }
    }
    await copy(text, "Link copied");
  }, [copy]);
}

/** Every link of the space, asked for when a screen needs them. */
export function useRecordLinks(on: boolean) {
  const [links, setLinks] = useState<RecordLink[]>([]);
  useEffect(() => {
    if (!on) return undefined;
    let live = true;
    /* Quietly: what is recorded and missing is there without them. */
    API.recordLinks().then((r) => { if (live) setLinks(r.links); }, () => {});
    return () => { live = false; };
  }, [on]);
  return [links, setLinks] as const;
}

/** Asking somebody to record a module: which of its words, and the link. */
export function AskSheet({ module, missing, total, onLinks, onClose }: {
  module: { id: string; title: string };
  missing: number;
  total: number;
  onLinks?: (links: RecordLink[]) => void;
  onClose: () => void;
}) {
  const send = useSendLink();
  const [what, setWhat] = useState<"missing" | "all">(missing ? "missing" : "all");
  const [token, setToken] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const make = async () => {
    setBusy(true);
    setError("");
    try {
      const r = await API.newRecordLink(module.id, what === "all");
      setToken(r.token);
      if (onLinks) onLinks(r.links);
    } catch (e) {
      setError(API.explain(e));
    }
    setBusy(false);
  };
  return (
    <PickSheet title="Ask somebody to record" onClose={onClose}>
      {token ? (
        <>
          <Help>The link is ready. You find what comes back under Recordings, and students hear nothing until you keep it.</Help>
          <div className="at-row at-mt4">
            <Button variant="primary" icon="upload" onClick={() => void send({ token, title: module.title })}>Send the link</Button>
          </div>
        </>
      ) : (
        <>
          <Help className="at-mb3">They need no account: they open the link, say their name and record. It works for 30 days or until you close it, for anybody who has it.</Help>
          <RadioGroup
            label="Which words"
            name="ask-words"
            options={[
              ...(missing ? [{ value: "missing" as const, label: "The missing ones", note: plural(missing, "word") }] : []),
              { value: "all" as const, label: "All of them", note: `${plural(total, "word")}, for another voice` },
            ]}
            value={what}
            onChange={setWhat}
          />
          <Notice kind="error">{error}</Notice>
          <div className="at-row at-mt4">
            <Button variant="primary" disabled={busy} onClick={() => void make()}>Make the link</Button>
          </div>
        </>
      )}
    </PickSheet>
  );
}

/** One link: what came back, to hear and keep, and the link itself. */
export function LinkScreen({ link, onLinks, onKept, onClose }: {
  link: RecordLink;
  onLinks: (links: RecordLink[]) => void;
  onKept: (card: Card) => void;
  onClose: () => void;
}) {
  const send = useSendLink();
  const show = useSnackbar();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [closing, setClosing] = useState(false);
  const [playing, setPlaying] = useState("");
  const audio = useRef<HTMLAudioElement | null>(null);
  const url = useRef("");
  const stop = useCallback(() => {
    if (audio.current) audio.current.pause();
    if (url.current) URL.revokeObjectURL(url.current);
    url.current = "";
    setPlaying("");
  }, []);
  useEffect(() => stop, [stop]);
  const play = async (id: string, hash: string) => {
    if (playing === id) {
      stop();
      return;
    }
    stop();
    setError("");
    setPlaying(id);
    try {
      const { data } = await API.linkTake(link.token, id);
      const sound = base64ToBlob(data);
      if (!sound) throw new Error("no-clip");
      const blob = await evenBlob(hash, sound);
      if (!audio.current) audio.current = new Audio();
      url.current = URL.createObjectURL(blob);
      audio.current.src = url.current;
      audio.current.onended = () => setPlaying("");
      await audio.current.play();
    } catch (e) {
      setPlaying("");
      /* A phone that wants a tap of its own before a sound plays it on the
         next one, now that it is here. */
      if (!(e && (e as Error).name === "NotAllowedError")) setError(API.explain(e));
    }
  };
  const decide = async (ids: string[], keep: boolean) => {
    stop();
    setBusy(true);
    setError("");
    try {
      const r = await API.decideTakes(link.token, ids, keep);
      r.cards.forEach(onKept);
      onLinks(r.links);
      if (r.failed) setError(API.explain(new Error(r.failed)));
      else show(keep ? `${plural(ids.length, "recording")} kept` : "Not kept", "good");
    } catch (e) {
      setError(API.explain(e));
    }
    setBusy(false);
  };
  const close = async () => {
    setBusy(true);
    try {
      onLinks((await API.closeRecordLink(link.token)).links);
      setClosing(false);
      show("Link closed", "good");
    } catch (e) {
      setError(API.explain(e));
    }
    setBusy(false);
  };
  const people = [...new Set(link.waiting.map((w) => w.who))];
  return (
    <Screen title={link.title} onBack={onClose} backLabel="Back to Recordings">
      <Notice kind="error">{error}</Notice>
      {link.waiting.length ? (
        <>
          <Help className="at-mb3">Listen, then keep the good ones. Students hear only what you keep.</Help>
          <div className="at-row at-mb3">
            <Button variant="primary" icon="check" disabled={busy} onClick={() => void decide(link.waiting.map((w) => w.id), true)}>{`Keep all ${link.waiting.length}`}</Button>
          </div>
          {people.map((who) => (
            <Section title={who} key={who} count={link.waiting.filter((w) => w.who === who).length}>
              {link.waiting.filter((w) => w.who === who).map((w) => (
                <div className="at-takerow" key={w.id}>
                  <IconButton icon={playing === w.id ? "pause" : "play"} label={playing === w.id ? "Stop" : `Play ${w.en || w.ar}`} onClick={() => void play(w.id, w.hash)} />
                  <span className="at-takeword"><b dir="auto">{w.ar}</b><small>{w.en}</small></span>
                  <IconButton icon="close" label={`Don't keep ${w.en || w.ar}`} disabled={busy} onClick={() => void decide([w.id], false)} />
                  <IconButton icon="check" label={`Keep ${w.en || w.ar}`} disabled={busy} onClick={() => void decide([w.id], true)} />
                </div>
              ))}
            </Section>
          ))}
        </>
      ) : <Help className="at-mb3">{link.open ? "Nothing to hear now. What they record shows here." : "This link is closed, and there is nothing left to hear."}</Help>}
      {link.open ? (
        <Section title="The link">
          <Help className="at-mb3">{`Asks for ${link.all ? "every word" : "the missing words"}. It works until ${new Date(link.until).toLocaleDateString(undefined, { day: "numeric", month: "long" })}, for anybody who has it.`}</Help>
          <div className="at-row">
            <Button icon="upload" onClick={() => void send(link)}>Send it</Button>
            <Button variant="ghost" onClick={() => setClosing(true)}>Close the link</Button>
          </div>
        </Section>
      ) : null}
      {closing ? (
        <ConfirmModal
          title="Close this link?"
          confirmLabel="Close it"
          busy={busy}
          body="Nobody can record through it any more. What was sent stays here until you have listened."
          onCancel={() => setClosing(false)}
          onConfirm={() => void close()}
        />
      ) : null}
    </Screen>
  );
}
