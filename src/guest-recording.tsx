/*
 * What somebody sent a link to record sees (0.914, the owner's 8a): who is
 * asking, a box for their name, and then the words one after another. No
 * account, nothing of anybody else's, and none of the rest of the app.
 */
import { useCallback, useEffect, useState } from "react";
import * as API from "./courses-api.ts";
import type { GuestWords } from "./courses-api.ts";
import { LANGUAGES } from "./languages.ts";
import { Button, Field, Help, Lede, Notice, SnackbarProvider, plural, useSnackbarState } from "./shared.tsx";
import { RecordingRun } from "./recording-run.tsx";
import "./teaching.css";

/* So that a phone locked halfway asks for the name once. */
const NAME_KEY = "mt-guest-name";
const nameHeld = (): string => {
  try { return localStorage.getItem(NAME_KEY) || ""; } catch (e) { return ""; }
};

export default function GuestRecording({ token }: { token: string }) {
  const snack = useSnackbarState();
  const [asked, setAsked] = useState<GuestWords | null>(null);
  const [error, setError] = useState("");
  const [name, setName] = useState(nameHeld);
  const [running, setRunning] = useState(false);
  const [sent, setSent] = useState(0);
  const load = useCallback(() => {
    setError("");
    API.guestWords(token).then(setAsked, (e) => setError(API.explain(e)));
  }, [token]);
  useEffect(load, [load]);
  const lang = asked ? (LANGUAGES as Record<string, any>)[asked.lang] : null;
  const who = name.trim();
  const start = () => {
    if (!who) return;
    try { localStorage.setItem(NAME_KEY, who); } catch (e) { /* Asked again next time. */ }
    setRunning(true);
  };
  const count = asked ? asked.words.length : 0;
  return (
    <div className="at auto">
      <SnackbarProvider show={snack.show}>
        {/* Not under the words: the welcome covers everything it is on. */}
        {running ? null : <div className="ob">
          <div className="ob-box" data-el="guest-recording">
            {error ? (
              <>
                <h2>Recording</h2>
                <Notice kind="warn">{error}</Notice>
                <Button wide className="at-mt4" onClick={load}>Try again</Button>
              </>
            ) : !asked || !lang ? (
              <Notice kind="busy">Loading…</Notice>
            ) : count ? (
              <>
                <h2>{sent ? "Thank you" : `Record ${lang.name} for ${asked.space}`}</h2>
                <Lede>{sent
                  ? `${plural(sent, "recording")} sent. ${plural(count, "word")} left, if you want to go on.`
                  : `${asked.by || "A teacher"} asks for your voice: ${plural(count, "word")} to say, one after another. Skip any, and stop whenever you like.`}</Lede>
                <Field label="Your name">
                  <input
                    className="at-input"
                    value={name}
                    maxLength={40}
                    autoComplete="given-name"
                    aria-label="Your name"
                    onChange={(e) => setName(e.target.value)}
                    onKeyDown={(e) => { if (e.key === "Enter") start(); }}
                  />
                </Field>
                <Help>A teacher listens first. Then students hear your recordings, and your name is kept with them.</Help>
                <Button variant="primary" wide className="at-mt4" disabled={!who} onClick={start}>{sent ? "Go on" : "Start"}</Button>
              </>
            ) : (
              <>
                <h2>{sent ? "Thank you" : "Nothing left to record"}</h2>
                <Lede>{sent ? "Every word is recorded. You can close this page." : "Every word here has been recorded. You can close this page."}</Lede>
              </>
            )}
          </div>
        </div>}
        {running && asked && lang ? (
          <RecordingRun
            title={asked.title}
            lang={lang}
            words={asked.words}
            named={who}
            onMade={async (word, made) => {
              await API.guestTake(token, word.key, { hash: made.hash, data: made.data, who: made.who });
              if (!made.over) setSent((n) => n + 1);
            }}
            onClose={() => { setRunning(false); load(); }}
          />
        ) : null}
      </SnackbarProvider>
      {snack.node}
    </div>
  );
}
