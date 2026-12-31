/*
 * The questions about how a learner likes to learn (0.899): one to a
 * screen, after signing up, the first time the app is opened after they
 * arrived, or on joining a first course they matter to; and the same
 * questions, in the same words, in Settings. See learn-ways.ts.
 */
import { Fragment, useState } from "react";
import { LEVEL_OVER } from "./back-swipe.ts";
import { Button, Icon, Lede, RadioGroup, StickyFoot, useBack } from "./shared.tsx";
import { ANY_ACCENT, accentLang, answerTo, isAbout, langsNamed, wayTitle, wayWords, withAnswers, withSkipped, withWay } from "./learn-ways.ts";
import type { WayQuestion, Ways } from "./learn-ways.ts";
import type { HeardAccents } from "./speakers.ts";
import type { Lang } from "./types.ts";

/* The line under a question: what it is about, with two examples in a
   language the learner studies. `brief` is the one on the question's own
   screen, where the question has already named the languages (0.906). */
function WayExample({ q, langs, brief }: { q: WayQuestion; langs: Lang[]; brief?: boolean }) {
  const about = langs.filter((l) => isAbout(q, l));
  const lang = about[0];
  if (!lang) return null;
  if (accentLang(q)) return <>You hear it wherever a word was recorded in it, and another accent where it wasn't.</>;
  if (q === "self") return <>In {lang.name} they differ for men and women.</>;
  const [one, two] = lang.waySamples;
  if (q === "latin") {
    /* One example from each, where the question is about two languages. */
    const other = brief ? about.find((l) => l.scriptLabel !== lang.scriptLabel) : undefined;
    const second = other ? other.waySamples[0].lat : two.lat;
    if (brief)
      return (
        <>
          Like <b>{one.lat}</b> or <b>{second}</b>, only as a help: you'll mostly learn in {langsNamed(q, langs)} script.
        </>
      );
    return (
      <>
        {lang.scriptLabel} written in Latin letters, like <b>{one.lat}</b> or <b>{second}</b>. It's only a helper: you'll
        still mostly learn in {lang.scriptLabel} script.
      </>
    );
  }
  if (q === "notes") {
    const note = lang.noteSample;
    return (
      <>
        Short hints on how to say a word
        {note ? <>, like “{note.lat}” for <b lang={lang.id}>{note.ar}</b> ({note.en})</> : null}.
      </>
    );
  }
  /* A script of its own stands out from the English around it. A word in the
     same letters needs the bold to. */
  const Word = lang.translitDrilled === false ? "b" : "bdi";
  return (
    <>
      {brief ? "Like" : "Exercises like"} “What does{" "}
      <Word lang={lang.id} style={{ fontFamily: lang.fontStack }}>{one.ar}</Word> mean?” or “How do you say{" "}
      <b>{two.en}</b>?”
    </>
  );
}

/* Which of the learner's languages an answer changes, above the question in
   Settings (0.904); on its own screen the question itself says. Theirs only: one they do not study would only puzzle them. */
function WayFor({ q, langs }: { q: WayQuestion; langs: Lang[] }) {
  const names = langsNamed(q, langs);
  return names ? <p className="at-eyebrow">For {names}</p> : null;
}

/* The picture beside an answer: what the learner will be shown (0.903).
   The question mark is the hint button's own; the last answer to a
   question has a letter of the language, which is what is left. */
function WayPicture({ q, value, lang }: { q: WayQuestion; value: string; lang?: Lang }) {
  const icon =
    q === "self" ? "person"
      : accentLang(q) ? (value === ANY_ACCENT ? "group" : "person")
      : value === "stuck" ? "help"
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

export function WaysScreen({ accents, questions, ways, langs, onDone }: {
  /** The accents their recordings are in. */
  accents: HeardAccents;
  /** The ones to ask, in order. */
  questions: WayQuestion[];
  ways: Ways;
  /** The languages studied, the one on screen first. */
  langs: Lang[];
  onDone: (ways: Ways) => void;
}) {
  const [at, setAt] = useState(0);
  const [given, setGiven] = useState<Partial<Record<WayQuestion, string>>>({});
  const q = questions[at];
  const picked = given[q];
  const title = wayTitle(q, langs);
  /* Back to change an earlier answer, which is still chosen there; the
     phone's own back does the same (0.906). */
  const back = () => setAt((n) => Math.max(0, n - 1));
  useBack(back, LEVEL_OVER, at > 0);
  const next = () => {
    if (!picked) return;
    if (at + 1 < questions.length) setAt(at + 1);
    else onDone(withAnswers(ways, questions, given, accents));
  };
  /* This question and those after it, whatever was tapped on them. */
  const skip = () =>
    onDone(withSkipped(withAnswers(ways, questions.slice(0, at), given, accents), questions.slice(at)));
  return (
    <div className="ob at-ways" data-el="learn-ways">
      {questions.length > 1 ? (
        <div className="at-headline">
          <span className="at-count">{at + 1} / {questions.length}</span>
          <div className="at-progress"><i style={{ width: `${((at + 1) / questions.length) * 100}%` }} /></div>
        </div>
      ) : null}
      <div className="at-waysbody" key={q}>
        <h2>{title}</h2>
        <Lede><WayExample q={q} langs={langs} brief /></Lede>
        <div className="at-replies" role="group" aria-label={title}>
          {wayWords(q, accents).options.map((o) => (
            <button
              type="button"
              key={o.value}
              className={`at-reply en${picked === o.value ? " on" : ""}`}
              aria-pressed={picked === o.value}
              onClick={() => setGiven({ ...given, [q]: o.value })}
            >
              <WayPicture q={q} value={o.value} lang={langs.find((l) => isAbout(q, l))} />
              <span>{o.label}</span>
            </button>
          ))}
        </div>
      </div>
      <StickyFoot
        above={
          <span className="at-waysskip">
            <button type="button" className="at-quietbtn" onClick={skip}>Skip for now</button>, or change it later in Settings
          </span>
        }
      >
        {at > 0 ? <Button variant="ghost" className="at-waysback" onClick={back}>Back</Button> : null}
        <Button variant="primary" disabled={!picked} onClick={next}>Continue</Button>
      </StickyFoot>
    </div>
  );
}

/** The same questions in Settings, answered or not. */
export function WaysSettings({ accents, questions, ways, langs, onChange }: {
  accents: HeardAccents;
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
            label={wayWords(q, accents).title}
            lede={<WayExample q={q} langs={langs} />}
            name={`set-way-${q}`}
            options={wayWords(q, accents).options}
            value={answerTo(ways, q, accents) || (accentLang(q) ? ANY_ACCENT : q === "self" ? "" : "lot")}
            onChange={(v) => onChange(withWay(ways, q, v, accents))}
          />
        </Fragment>
      ))}
    </>
  );
}
