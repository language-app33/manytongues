/*
 * The questions about how a learner likes to learn (0.899): one to a
 * screen, after signing up, the first time the app is opened after they
 * arrived, or on joining a first course they matter to; and the same
 * questions, in the same words, in Settings. See learn-ways.ts.
 */
import { Fragment, useState } from "react";
import { Button, Help, Icon, Lede, RadioGroup, StickyFoot } from "./shared.tsx";
import { WAY_WORDS, isAbout, langsNamed, withSkipped, withWay } from "./learn-ways.ts";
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
    return (
      <>
        {lang.scriptLabel} written in Latin letters, like <b>{one.lat}</b> or <b>{two.lat}</b>. It's only a helper: you'll
        still mostly learn in {lang.scriptLabel} script.
      </>
    );
  if (q === "notes") return <>Short notes on how to say a word, like <b>rising tone</b>.</>;
  return (
    <>
      Going between {lang.scriptLabel} and English, like {word(one.ar)} → <b>{one.en}</b> or <b>{two.en}</b> → {word(two.ar)}.
    </>
  );
}

/* Which of the learner's languages an answer changes, above the question
   (0.904). Theirs only: one they do not study would only puzzle them. */
function WayFor({ q, langs }: { q: WayQuestion; langs: Lang[] }) {
  const names = langsNamed(q, langs);
  return names ? <p className="at-eyebrow">For {names}</p> : null;
}

/* The picture beside an answer: what the learner will be shown (0.903).
   The question mark is the hint button's own; the last answer to a
   question has a letter of the language, which is what is left. */
function WayPicture({ q, value, lang }: { q: WayQuestion; value: string; lang?: Lang }) {
  const icon =
    value === "stuck" ? "help"
      : q === "notes" ? (value === "lot" ? "notes" : "notesOff")
        : q === "english" && value === "lot" ? "english"
          : "";
  return (
    <span className="at-waypic" aria-hidden="true">
      {icon ? <Icon name={icon} size={22} />
        : value === "lot" ? "Aa"
          : lang ? <bdi className="own" lang={lang.id} style={{ fontFamily: lang.fontStack }}>{lang.ownLetter}</bdi> : null}
    </span>
  );
}

export function WaysScreen({ questions, ways, langs, onDone }: {
  /** The ones to ask, in order. */
  questions: WayQuestion[];
  ways: Ways;
  /** The languages studied, the one on screen first. */
  langs: Lang[];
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
    <div className="ob at-ways" data-el="learn-ways">
      <div className="at-screenhead">
        <h2>How you like to learn</h2>
        {questions.length > 1 ? <span className="at-screenaction at-count">{at + 1} of {questions.length}</span> : null}
      </div>
      <div className="at-waysbody" key={q}>
        <WayFor q={q} langs={langs} />
        <h3>{words.title}</h3>
        <Lede><WayExample q={q} langs={langs} /></Lede>
        <div className="at-replies" role="group" aria-label={words.title}>
          {words.options.map((o) => (
            <button
              type="button"
              key={o.value}
              className={`at-reply en${picked === o.value ? " on" : ""}`}
              aria-pressed={picked === o.value}
              onClick={() => setPicked(o.value)}
            >
              <WayPicture q={q} value={o.value} lang={langs.find((l) => isAbout(q, l))} />
              <span>{o.label}</span>
            </button>
          ))}
        </div>
        <Help className="at-mt3">You can change this any time in Settings.</Help>
      </div>
      <StickyFoot
        above={
          <button type="button" className="at-quietbtn" onClick={() => onDone(withSkipped(held, questions.slice(at)))}>
            Skip for now
          </button>
        }
      >
        <Button variant="primary" disabled={!picked} onClick={next}>Continue</Button>
      </StickyFoot>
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
        <Fragment key={q}>
          <WayFor q={q} langs={langs} />
          <RadioGroup
            label={WAY_WORDS[q].title}
            lede={<WayExample q={q} langs={langs} />}
            name={`set-way-${q}`}
            options={WAY_WORDS[q].options}
            value={ways[q] || "lot"}
            onChange={(v) => onChange(withWay(ways, q, v))}
          />
        </Fragment>
      ))}
    </>
  );
}
