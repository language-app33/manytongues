/*
 * The questions about how a learner likes to learn (0.899): one to a
 * screen, after signing up, the first time the app is opened after they
 * arrived, or on joining a first course they matter to; and the same
 * questions, in the same words, in Settings. See learn-ways.ts.
 */
import { useState } from "react";
import { Button, Help, Lede, RadioGroup } from "./shared.tsx";
import { WAY_WORDS, isAbout, withSkipped, withWay } from "./learn-ways.ts";
import type { WayQuestion, Ways } from "./learn-ways.ts";
import type { Lang } from "./types.ts";

/* The line under a question: what it is about, with two examples in a
   language the learner studies. */
function WayExample({ q, langs }: { q: WayQuestion; langs: Lang[] }) {
  const lang = langs.find((l) => isAbout(q, l));
  if (!lang) return null;
  const [one, two] = lang.waySamples;
  const word = (ar: string) => (
    <bdi lang={lang.id} style={{ fontFamily: lang.fontStack }}>{ar}</bdi>
  );
  if (q === "latin")
    return <>{lang.scriptLabel} written in Latin letters, like <b>{one.lat}</b> or <b>{two.lat}</b>.</>;
  if (q === "notes") return <>Short notes on how to say a word, like <b>rising tone</b>.</>;
  return (
    <>
      Going between {lang.scriptLabel} and English, like {word(one.ar)} → <b>{one.en}</b> or <b>{two.en}</b> → {word(two.ar)}.
    </>
  );
}

export function WaysScreen({ questions, ways, langs, eyebrow, onDone }: {
  /** The ones to ask, in order. */
  questions: WayQuestion[];
  ways: Ways;
  /** The languages studied, the one on screen first. */
  langs: Lang[];
  /** Why this is being asked now, where setting up is not the reason. */
  eyebrow?: string;
  onDone: (ways: Ways) => void;
}) {
  const [at, setAt] = useState(0);
  const [held, setHeld] = useState(ways);
  const [picked, setPicked] = useState<string | null>(null);
  const q = questions[at];
  const words = WAY_WORDS[q];
  const next = () => {
    if (!picked) return;
    const now = withWay(held, q, picked);
    if (at + 1 >= questions.length) {
      onDone(now);
      return;
    }
    setHeld(now);
    setPicked(null);
    setAt(at + 1);
  };
  return (
    <div className="ob" data-el="learn-ways">
      <div className="ob-box">
        {eyebrow ? <p className="at-eyebrow">{eyebrow}</p> : null}
        <h2>{words.title}</h2>
        <Lede><WayExample q={q} langs={langs} /></Lede>
        <RadioGroup key={q} quiet label={words.title} name={`way-${q}`} options={words.options} value={picked} onChange={setPicked} />
        <Help className="at-mt3">You can change this any time in Settings.</Help>
        <Button variant="primary" wide className="at-mt4" disabled={!picked} onClick={next}>Continue</Button>
        <Button variant="ghost" wide className="at-mt3" onClick={() => onDone(withSkipped(held, questions.slice(at)))}>
          Skip for now
        </Button>
      </div>
    </div>
  );
}

/** The same questions in Settings, answered or not. */
export function WaysSettings({ questions, ways, langs, onChange }: {
  questions: WayQuestion[];
  ways: Ways;
  langs: Lang[];
  onChange: (ways: Ways) => void;
}) {
  return (
    <>
      {questions.map((q) => (
        <RadioGroup
          key={q}
          label={WAY_WORDS[q].title}
          lede={<WayExample q={q} langs={langs} />}
          name={`set-way-${q}`}
          options={WAY_WORDS[q].options}
          value={ways[q] || "lot"}
          onChange={(v) => onChange(withWay(ways, q, v))}
        />
      ))}
    </>
  );
}
