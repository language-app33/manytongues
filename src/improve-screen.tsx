/*
 * Improve (0.857): the screen behind a hold on a module's Quality tab.
 *
 * Two steps on one screen, the owner's 1a, 3a and 4a: a text to give an
 * LLM, copied or downloaded, with room for a note; and a box its answer is
 * pasted into. Then the check: every card it proposes, and the score the
 * accepted ones would give. Since 0.860 a card opens in its place in the
 * list, to be accepted, edited or rejected (9c to 14a); one nobody decided
 * on is not added, and what was decided is kept on this device until it is.
 *
 * What the text says and what an answer means is improve.ts; this is only
 * what the teacher sees and presses.
 */
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import type { Card } from "./types.ts";
import { linesOf } from "./dialogs.ts";
import { leadOf } from "./cards.ts";
import { scriptVars, splitForms } from "./languages.ts";
import type { Quality } from "./module-quality.ts";
import {
  byItself, CARD_LIMITS, extrasOf, FIRST_ASK, improveText, isNew, makeOn, MAX_NOTE, MAX_TOPIC, planFrom, qualityAfter, readAnswer, refOf, restAccepted, resultOf, ticksOf, usersOf, wordsFound, wordsOf, WORD_LIMITS,
} from "./improve.ts";
import type { Ask, Edits, Entry, ImproveContext, Plan, Result, Said } from "./improve.ts";
import { Button, CardReadout, CheckList, ConfirmModal, Field, Help, Icon, Notice, PickSheet, Screen, Section, Segmented, plural, useCopy } from "./shared.tsx";

/** Saves what is accepted, for review or published; answers "" or why it
    stopped. */
export type ImproveSave = (
  result: Result, was: Map<string, Card>, done: Map<string, string>, publish: boolean, progress: (n: number, of: number) => void,
) => Promise<string>;

/* The note is kept on this device, for this person and module. */
const NOTE_PREFIX = "arabic-trainer:improve:";
/* And what is asked for (0.865): the limits until the check is finished,
   so each use starts from none and ten again (15a, 16a); the topic for
   good, once it says more than the module's title. */
const ASK_PREFIX = "arabic-trainer:improve-ask:";
/* And so is a check not finished (14a): the answer, and what was decided. */
const CHECK_PREFIX = "arabic-trainer:improve-check:";
const readKept = (key: string): string => {
  try {
    return localStorage.getItem(key) || "";
  } catch {
    /* Private browsing: nothing kept. */
    return "";
  }
};
const keep = (key: string, text: string) => {
  try {
    if (text.trim()) localStorage.setItem(key, text);
    else localStorage.removeItem(key);
  } catch {
    /* It lasts as long as the screen. */
  }
};

const readAsk = (key: string): Ask => {
  try {
    const kept = JSON.parse(readKept(ASK_PREFIX + key) || "null") || {};
    const one = <T,>(of: T[], v: unknown, first: T): T => (of.includes(v as T) ? (v as T) : first);
    return {
      topic: typeof kept.topic === "string" ? kept.topic : "",
      words: one<number | null>(WORD_LIMITS, kept.words, FIRST_ASK.words),
      cards: one(CARD_LIMITS, kept.cards, FIRST_ASK.cards),
    };
  } catch {
    return FIRST_ASK;
  }
};
/* A check begun before there were limits had none. */
const NO_LIMITS: Ask = { topic: "", words: null, cards: null };

/** A check under way. */
interface Check {
  answer: string;
  /** What was asked for when it was opened. */
  ask: Ask;
  said: Said;
  makes: Record<string, boolean>;
  edits: Edits;
  /** What a save cut short had already sent. */
  done: [string, string][];
}
const newCheck = (answer: string, ask: Ask): Check => ({ answer, ask, said: {}, makes: {}, edits: {}, done: [] });
const readCheck = (key: string): Check | null => {
  try {
    const kept = JSON.parse(readKept(CHECK_PREFIX + key) || "null");
    return kept && typeof kept.answer === "string" ? { ...newCheck("", NO_LIMITS), ...kept } : null;
  } catch {
    return null;
  }
};

export function ImproveScreen({ ctx, earlier, quality, scored, noteKey, onSave, onDone, onClose }: {
  ctx: ImproveContext;
  /** The units before this one on its path, as the score reads them. */
  earlier: Card[];
  quality: Quality;
  /** Whether the module's score is shown yet. */
  scored: boolean;
  noteKey: string;
  onSave: ImproveSave;
  onDone: (said: string) => void;
  onClose: () => void;
}) {
  const [note, setNote] = useState(() => readKept(NOTE_PREFIX + noteKey));
  const [ask, setAsk] = useState(() => readAsk(noteKey));
  const askFor = (more: Partial<Ask>) => {
    const next = { ...ask, ...more };
    setAsk(next);
    keep(ASK_PREFIX + noteKey, JSON.stringify(next));
  };
  const [answer, setAnswer] = useState("");
  const [err, setErr] = useState("");
  const [byHand, setByHand] = useState("");
  /* The cards as they were when the check was opened: what is decided is
     about them, and a save must not move under the teacher's finger. */
  const [checking, setChecking] = useState<{ check: Check; ctx: ImproveContext } | null>(null);
  const [kept, setKept] = useState(() => readCheck(noteKey));
  /* The check as it stands, for a browser that keeps nothing. */
  const latest = useRef<Check | null>(null);
  const [startingOver, setStartingOver] = useState(false);
  /* The title stands in the topic's box until something is written. */
  const [topicBase, setTopicBase] = useState(ctx.module.title);
  const copy = useCopy();
  const textNow = () => improveText(ctx, quality, note, ask);

  const download = () => {
    const url = URL.createObjectURL(new Blob([textNow()], { type: "text/plain;charset=utf-8" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `improve-${ctx.module.title.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 40) || "module"}.txt`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  const check = () => {
    setErr("");
    if (!readAnswer(answer).items.length) {
      setErr("No cards could be read in that. Copy the LLM's whole answer, from its first line to its last, and paste it again.");
      return;
    }
    setChecking({ check: newCheck(answer, ask), ctx });
  };

  if (checking) {
    return (
      <ImproveCheck {...checking} earlier={earlier} before={scored ? quality.score : null}
        onKeep={(c) => {
          latest.current = c;
          keep(CHECK_PREFIX + noteKey, c ? JSON.stringify(c) : "");
          if (!c) keep(ASK_PREFIX + noteKey, ask.topic.trim() ? JSON.stringify({ topic: ask.topic }) : "");
        }}
        onSave={onSave} onDone={onDone}
        onBack={() => { setKept(latest.current); setAnswer(""); setChecking(null); }} />
    );
  }
  const keptEntries = kept ? planFrom(readAnswer(kept.answer).items, ctx, kept.edits).entries : [];
  const keptDone = kept ? keptEntries.filter((e) => kept.said[e.key]).length : 0;
  return (
    <Screen title="Improve" onBack={onClose} rise>
      {kept && keptEntries.length ? (
        <Section title={`You were checking ${plural(keptEntries.length, "card")}`}>
          <Help>{`${keptDone} checked, ${keptEntries.length - keptDone} to go.`}</Help>
          <div className="at-row at-mt3">
            <Button variant="primary" onClick={() => setChecking({ check: kept, ctx })}>Carry on</Button>
            <Button variant="ghost" onClick={() => setStartingOver(true)}>Start over</Button>
          </div>
        </Section>
      ) : null}
      {kept && startingOver ? (
        <ConfirmModal
          title="Start over?"
          body={<p>What you accepted, edited and rejected is forgotten. The answer goes back in the box, to check from the first card.</p>}
          confirmLabel="Start over"
          onCancel={() => setStartingOver(false)}
          onConfirm={() => {
            setAnswer(kept.answer);
            keep(CHECK_PREFIX + noteKey, "");
            setKept(null);
            setStartingOver(false);
          }}
        />
      ) : null}
      <Section title="1. Give this to an LLM">
        <Help>
          {`It holds this module's ${plural(ctx.held.length, "card")}, ${plural(quality.fixes.length, "way")} to raise its score, your ${plural(ctx.own.length, "other card")} in ${ctx.lang.name}, and what to do with them. Nothing about your students is in it.`}
        </Help>
        <Field className="at-mt3" label="What is this module about?" htmlFor="improve-topic">
          <input id="improve-topic" className="at-input" dir="auto" maxLength={MAX_TOPIC} value={ask.topic || topicBase}
            onChange={(e) => { setTopicBase(""); askFor({ topic: e.target.value }); }}
            onBlur={() => { if (!ask.topic.trim()) { setTopicBase(ctx.module.title); askFor({ topic: "" }); } }} />
        </Field>
        <Field className="at-mt3" label="New words" lede={ask.words
          ? "Words this module doesn't have yet, new or from your other material. Each one needs sentences of its own."
          : "Sentences use only this module's words and ones already taught."}>
          <Segmented label="New words" value={ask.words} onChange={(words) => askFor({ words })}
            options={WORD_LIMITS.map((n) => ({ value: n, label: n ? `Up to ${n}` : "None" }))} />
        </Field>
        <Field className="at-mt3" label="Cards to add, at most" lede="The ones that raise the score most come first. Use Improve again for more.">
          <Segmented label="Cards to add, at most" value={ask.cards} onChange={(cards) => askFor({ cards })}
            options={CARD_LIMITS.map((n) => ({ value: n, label: n === null ? "No limit" : String(n) }))} />
        </Field>
        <Field className="at-mt3" label="Anything the LLM should know?" optional htmlFor="improve-note">
          <textarea id="improve-note" className="at-input" rows={3} maxLength={MAX_NOTE} dir="auto" value={note}
            placeholder="e.g. Beginners, second month."
            onChange={(e) => { setNote(e.target.value); keep(NOTE_PREFIX + noteKey, e.target.value); }} />
        </Field>
        <div className="at-row at-mt3">
          <Button variant="primary" icon="copy" onClick={async () => {
            const text = textNow();
            setByHand((await copy(text, "Copied. Paste it to an LLM.", { quietFailure: true })) ? "" : text);
          }}>Copy</Button>
          <Button variant="ghost" icon="download" onClick={download}>Download as a file</Button>
        </div>
        {byHand ? (
          <Field label="This browser wouldn't copy it. Select it all and copy it by hand." htmlFor="improve-text">
            <textarea id="improve-text" className="at-input" readOnly rows={6} value={byHand} onFocus={(e) => e.target.select()} />
          </Field>
        ) : null}
        <Help>If the LLM won't take a text this long, give it the file.</Help>
      </Section>
      <Section title="2. Bring its answer back" className="at-mt4">
        <Field label="Paste the LLM's answer" htmlFor="improve-answer">
          <textarea id="improve-answer" className="at-input" rows={5} dir="auto" value={answer}
            autoCapitalize="off" autoCorrect="off" spellCheck={false}
            onChange={(e) => { setAnswer(e.target.value); setErr(""); }} />
        </Field>
        <Notice kind="error">{err}</Notice>
        <div className="at-row at-mt3">
          <Button variant={answer.trim() ? "primary" : "ghost"} disabled={!answer.trim()} onClick={check}>Check the cards</Button>
        </div>
        <Help>Nothing is saved until you have looked at every card.</Help>
      </Section>
    </Screen>
  );
}

/** A word's short name: its first spelling, in the language's own script. */
const shown = (text: unknown) => splitForms(String(text || "").replace(/\{\{|\}\}/g, "")).join(" / ");
const scriptOf = (lang: ImproveContext["lang"]) => ({ fontFamily: lang.fontStack, ...scriptVars(lang) });

function ImproveCheck({ check, ctx, earlier, before, onKeep, onSave, onDone, onBack }: {
  /** Where the check starts from: a fresh answer, or one left halfway. */
  check: Check;
  ctx: ImproveContext;
  earlier: Card[];
  /** The score now, where it is shown. */
  before: number | null;
  /** Keeps the check on this device; null once it is finished. */
  onKeep: (check: Check | null) => void;
  onSave: ImproveSave;
  onDone: (said: string) => void;
  onBack: () => void;
}) {
  const { lang } = ctx;
  const { items, broken } = useMemo(() => readAnswer(check.answer), [check.answer]);
  const [edits, setEdits] = useState(check.edits);
  const [said, setSaid] = useState(check.said);
  const [makes, setMakes] = useState(check.makes);
  const plan = useMemo(() => planFrom(items, ctx, edits), [items, ctx, edits]);
  /* The one card open in the list, the one being edited, the one whose
     rejection is being asked about, and the word looked at. */
  const [open, setOpen] = useState("");
  const [editing, setEditing] = useState("");
  const [asking, setAsking] = useState("");
  const [looking, setLooking] = useState("");
  /* The question opens under the card's own words, often below the fold. */
  const askBox = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (asking && askBox.current && askBox.current.scrollIntoView) askBox.current.scrollIntoView({ block: "center" });
  }, [asking]);
  const [leaving, setLeaving] = useState<"" | "review" | "publish">("");
  const [saving, setSaving] = useState<{ n: number; of: number } | null>(null);
  const [err, setErr] = useState("");
  /* What a save cut short had already sent; what was decided then holds
     still, and so does whether it was published. */
  const done = useRef(new Map<string, string>(check.done));
  const [begun, setBegun] = useState(done.current.size > 0);
  const mode = done.current.get("mode") || "";
  const keepNow = () => onKeep({ answer: check.answer, ask: check.ask, said, makes, edits, done: [...done.current] });
  useEffect(keepNow, [said, makes, edits]); // eslint-disable-line react-hooks/exhaustive-deps

  const old = useMemo(() => new Map(ctx.held.concat(ctx.own).map((c) => [String(c.id), c as Card])), [ctx]);
  const news = useMemo(() => new Map(plan.entries.filter((e) => e.card).map((e) => [e.id, e.card as Card])), [plan]);
  const ticked = useMemo(() => ticksOf(plan, said, makes), [plan, said, makes]);
  /* More than was asked for (18a): set apart, and only ever accepted by
     itself. */
  const extra = useMemo(() => extrasOf(plan, check.ask), [plan, check.ask]);
  /* The score follows what is decided a moment behind it, so a press on a
     big module is never slow to show. */
  const settledTicks = useDeferredValue(ticked);
  const quality = useMemo(() => qualityAfter(resultOf(plan, settledTicks, ctx), ctx, earlier), [plan, settledTicks, ctx, earlier]);
  /* And were every card still to check accepted as well, the changes among
     them but not the extra ones: what there is left to gain (0.862). */
  const settledSaid = useDeferredValue(said);
  const couldBe = useMemo(() => {
    const all: Said = { ...settledSaid };
    for (const e of plan.entries) if (!all[e.key] && !extra.has(e.key)) all[e.key] = "ok";
    return qualityAfter(resultOf(plan, ticksOf(plan, all, makes), ctx), ctx, earlier).score ?? 0;
  }, [plan, extra, settledSaid, makes, ctx, earlier]);
  /* What the open card would say were it accepted, with the new words not
     yet decided on taken as accepted: they are only waiting. */
  const ifOpen = useMemo(() => {
    if (!open || said[open] === "ok") return quality;
    const more: Said = { ...said, [open]: "ok" };
    for (const e of plan.entries) if (e.kind === "word" && !more[e.key]) more[e.key] = "ok";
    return qualityAfter(resultOf(plan, ticksOf(plan, more, makes), ctx), ctx, earlier);
  }, [open, said, makes, plan, ctx, earlier, quality]);

  const held = (e: Entry) => !!saving || (begun && !!said[e.key]);
  const decide = (keys: string[], what: "ok" | "no" | "") => {
    setSaid((had) => {
      const next = { ...had };
      for (const k of keys) {
        if (what) next[k] = what;
        else delete next[k];
      }
      return next;
    });
    setAsking("");
  };
  const accept = (e: Entry) => { decide([e.key], "ok"); setOpen(""); };
  const reject = (e: Entry) => {
    if (isWordEntry(e) && usersOf(plan, e, said).length) setAsking(e.key);
    else { decide([e.key], "no"); setOpen(""); }
  };

  const say = (text: string) => <span lang={lang.id} dir={lang.direction} style={scriptOf(lang)}>{text}</span>;
  const cardOf = (id: string) => news.get(id) || old.get(id);
  const isWordEntry = (e: Entry) => e.kind === "word" || (e.kind === "add" && plan.entries.some((o) => wordsOf(o).includes(e.id)));
  const entryOf = (id: string) => plan.entries.find((e) => e.id === id && (e.kind === "word" || e.kind === "add"));
  /* Its text, pronunciation and meaning, whichever kind it is. */
  const faceOf = (e: Entry): { ar: string; lat: string; en: string; title?: string } => {
    if (e.now) return e.now;
    const card = cardOf(e.id) as Card;
    const lead = leadOf(card) as Record<string, any>;
    const lines = linesOf(card as never) as Record<string, any>[];
    if (lines.length && e.line === undefined) return { ar: "", lat: "", en: "", title: shown(lead.en || card.name) || "A conversation" };
    const part = e.line === undefined ? lead : lines[e.line];
    return { ar: shown(part.ar), lat: shown(part.lat), en: shown(part.en) };
  };
  const nameOf = (e: Entry) => {
    const f = faceOf(e);
    return f.title || f.en || f.ar;
  };
  const markOf = (e: Entry): [string, string] =>
    said[e.key] === "ok" ? ["ok", edits[e.item] ? "Edited" : "Accepted"] : said[e.key] === "no" ? ["no", "Rejected"] : ["", "To check"];

  const linesShown = (e: Entry) => (linesOf(cardOf(e.id) as never) as Record<string, any>[]).map((l, i) => {
    const who = ((cardOf(e.id) as Card).speakers || [])[l.who];
    return (
      <p className="at-improveline" key={i}>
        {who ? <b>{who}: </b> : null}{say(shown(l.ar))}<i>{[shown(l.lat), shown(l.en)].filter(Boolean).join(" · ")}</i>
      </p>
    );
  });

  const bodyOf = (e: Entry) => {
    const f = faceOf(e);
    const words = wordsOf(e).filter((id) => cardOf(id));
    const untaught = [...new Set(ifOpen.untaught.filter((u) => u.id === e.id).flatMap((u) => u.words))];
    const users = asking === e.key ? usersOf(plan, e, said) : [];
    /* A card to take out that others here still practise. */
    const usedBy = e.kind !== "remove" ? 0 : ctx.held.filter((c) => c.id !== e.id && !plan.entries.some((o) => o.kind === "remove" && o.id === c.id && said[o.key] === "ok") &&
      (c.uses || []).concat((linesOf(c as never) as Record<string, any>[]).flatMap((l) => l.uses || [])).includes(e.id)).length;
    const noneOn = !!e.makes && !e.makes.some((m) => makeOn(e, m, makes));
    return (
      <div className="at-improvebody">
        {e.was ? (
          <div className="at-improveface was"><small>Now</small>{say(e.was.ar)}<i>{e.was.lat}</i><b>{e.was.en}</b></div>
        ) : null}
        {f.title ? <div className="at-improvelines">{linesShown(e)}</div> : (
          <div className="at-improveface">{e.was ? <small>It would say</small> : null}{say(f.ar)}<i>{f.lat}</i><b>{f.en}</b></div>
        )}
        {e.now && e.now.gender ? <Help>Its gender would be {e.now.gender}.</Help> : null}
        {e.why ? <Help>{e.why}</Help> : null}
        {e.unsure ? <Notice kind="warn">The LLM isn&rsquo;t sure of this one.</Notice> : null}
        {e.losesRecording ? <Notice kind="warn">Its recording will be taken off, since the words change.</Notice> : null}
        {untaught.length ? <Notice kind="warn">Not taught here: {untaught.map((w, i) => <span key={w}>{i ? ", " : ""}{say(w)}</span>)}</Notice> : null}
        {usedBy ? <Notice kind="warn">{`${plural(usedBy, "other card")} in this module ${usedBy === 1 ? "uses" : "use"} this word.`}</Notice> : null}
        {e.makes ? (
          <div className="at-improvemakes">
            <Help>{`This one card makes ${plural(e.makes.length, "sentence")}. Tick those that read right; students never see the others.`}</Help>
            <CheckList
              options={e.makes.map((m) => ({ id: m.key, title: say(m.ar), note: [m.lat, m.en].filter(Boolean).join(" · "), disabled: held(e) }))}
              chosen={e.makes.filter((m) => makeOn(e, m, makes)).map((m) => m.key)}
              onToggle={(id, wasOn) => setMakes((had) => ({ ...had, [`${e.key}|${id}`]: !wasOn }))} />
          </div>
        ) : null}
        {words.length ? (
          <>
            <p className="at-label">Words it practises</p>
            <div className="at-improvewords">
              {words.map((id) => (
                <button type="button" key={id} className="at-improveword" onClick={() => setLooking(id)}>
                  {say(shown(leadOf(cardOf(id) as Card).ar))}
                </button>
              ))}
            </div>
          </>
        ) : null}
        {asking === e.key ? (
          <div className="at-improveask" ref={askBox} role="group" aria-label="Cards that use this word">
            <b>{users.length === 1 ? "1 card uses this word" : `${users.length} cards use this word`}</b>
            <ul>{users.map((u) => <li key={u.key}>{nameOf(u)}</li>)}</ul>
            <Button variant="danger" wide onClick={() => { decide([e.key, ...users.map((u) => u.key)], "no"); setOpen(""); }}>
              {users.length === 1 ? "Reject it too" : "Reject them too"}
            </Button>
            <Button variant="ghost" wide onClick={() => { decide([e.key], "no"); setOpen(""); }}>{users.length === 1 ? "Keep it" : "Keep them"}</Button>
            <Button variant="ghost" wide onClick={() => setAsking("")}>Cancel, don&rsquo;t reject</Button>
          </div>
        ) : (
          <div className="at-improveacts">
            <button type="button" className={`at-reviewmark no${said[e.key] === "no" ? " on" : ""}`} aria-pressed={said[e.key] === "no"} disabled={held(e)}
              onClick={() => (said[e.key] === "no" ? decide([e.key], "") : reject(e))}>{said[e.key] === "no" ? "Rejected" : "Reject"}</button>
            {canEdit(e) ? (
              <button type="button" className="at-reviewmark" disabled={held(e)} onClick={() => setEditing(e.key)}>Edit</button>
            ) : null}
            <button type="button" className={`at-reviewmark ok${said[e.key] === "no" ? "" : " on"}`} aria-pressed={said[e.key] === "ok"} disabled={held(e) || noneOn}
              onClick={() => (said[e.key] === "ok" ? decide([e.key], "") : accept(e))}>{said[e.key] === "ok" ? "Accepted" : "Accept"}</button>
          </div>
        )}
      </div>
    );
  };
  /* A word the teacher already has goes in as it is; everything else holds
     something the LLM wrote. */
  const canEdit = (e: Entry) => e.kind !== "remove" && !(e.kind === "add" && !e.words.length);

  const listed = (entries: Entry[], lede: string) => (
    <div className="at-ticklist">
      <Help>{lede}</Help>
      {entries.map((e) => {
        const f = faceOf(e);
        const [kind, mark] = markOf(e);
        const on = open === e.key;
        return (
          <div className={`at-improvecard ${kind}${on ? " open" : ""}`} key={e.key} data-el="improve-card">
            <button type="button" className="at-improverow" aria-expanded={on} onClick={() => { setAsking(""); setOpen(on ? "" : e.key); }}>
              <span className="at-tickbody at-improvename"><b>{f.title || say(f.ar)}</b><i>{f.title ? plural(linesOf(cardOf(e.id) as never).length, "line") : f.en}</i></span>
              <span className="at-improvemark">{kind ? <Icon name={kind === "ok" ? "check" : "close"} size={14} /> : null}{mark}</span>
              <Icon name={on ? "chevronUp" : "chevronDown"} size={20} />
            </button>
            {on ? bodyOf(e) : null}
          </div>
        );
      })}
    </div>
  );

  const of = (...kinds: Entry["kind"][]) => plan.entries.filter((e) => kinds.includes(e.kind) && !extra.has(e.key));
  const added = of("add");
  const fresh = of("word", "sentence", "scene");
  const links = of("link");
  const changes = of("change");
  const leaves = of("remove");
  const over = plan.entries.filter((e) => extra.has(e.key));
  const asked = plan.entries.filter((e) => !extra.has(e.key));
  const on = (e: Entry) => said[e.key] === "ok";
  const cardsOn = added.concat(fresh, over).filter(on).length;
  const outOn = leaves.filter(on).length;
  const allOn = plan.entries.filter(on).length;
  const checked = asked.filter((e) => said[e.key]).length;
  const toCheck = asked.length - checked;
  const rest = asked.filter((e) => !byItself(e, extra) && !said[e.key]).length;
  /* What there is to publish: new cards, changed words, and a card of
     theirs that is still a draft or waiting for review. */
  const unpublished = (e: Entry) => ((cardOf(e.id) as Card).status || "published") !== "published";
  const isNews = fresh.concat(changes, over.filter((e) => e.kind !== "add")).some(on);
  const reviewed = isNews || added.concat(over.filter((e) => e.kind === "add")).some((e) => on(e) && unpublished(e));
  const left = plan.problems.concat(broken ? [`${plural(broken, "line")} of the answer couldn't be read. If it looks cut short, ask the LLM to carry on, and paste the rest after this.`] : []);

  const save = async (how: "review" | "publish") => {
    setLeaving("");
    setErr("");
    setBegun(true);
    const stopped = await onSave(resultOf(plan, ticked, ctx), old, done.current, how === "publish", (n, all) => setSaving({ n, of: all }));
    setSaving(null);
    if (stopped) {
      setErr(stopped);
      /* Nothing went: what was decided is free again. */
      if (!done.current.size) setBegun(false);
      else {
        done.current.set("mode", how);
        keepNow();
      }
      return;
    }
    onKeep(null);
    onDone(`${cardsOn ? `Added ${plural(cardsOn, "card")}.` : outOn ? "" : "Saved."}${how === "publish" ? (!reviewed ? "" : cardsOn > 1 ? " They are published." : cardsOn ? " It is published." : " What changed is published.") : !isNews ? "" : " What is new waits for your review: students don't see it until you publish it."}${outOn ? ` ${plural(outOn, "card")} taken out of this module.` : ""}`.trim());
  };
  const press = (how: "review" | "publish") => (toCheck ? setLeaving(how) : void save(how));

  const edited = plan.entries.find((e) => e.key === editing);
  if (edited) {
    return (
      <ImproveEdit key={edited.key} entry={edited} plan={plan} said={said} ctx={ctx} item={edits[edited.item] || items[edited.item]} cardOf={cardOf}
        onSave={(item) => {
          const next = { ...edits, [edited.item]: item };
          const p = planFrom(items, ctx, next);
          const now = p.entries.find((e) => e.item === edited.item);
          if (!now) {
            return p.problems.find((x) => !plan.problems.includes(x)) ||
              (edited.kind === "change" ? "That is what your card says already. Reject the change instead." : "You already have this card in the module.");
          }
          setEdits(next);
          /* A blank's sentences are new ones once its text changes: none is
             ticked until the teacher has read them. */
          const readable = !now.makes || now.makes.some((m) => makeOn(now, m, makes));
          decide([now.key], readable ? "ok" : "");
          setOpen(readable ? "" : now.key);
          setEditing("");
          return "";
        }}
        onClose={() => setEditing("")} />
    );
  }

  const word = looking ? cardOf(looking) : undefined;
  const wordEntry = word ? entryOf(looking) : undefined;
  const howMany = (how: string) => (saving ? `Saving ${saving.n} of ${saving.of}…` : how);
  return (
    <Screen
      title="Check the cards"
      className="at-movescreen"
      onBack={() => { if (!saving) onBack(); }}
      footer={reviewed || (!allOn && fresh.length) ? (
        <>
          {mode !== "publish" ? (
            <Button variant={mode ? "primary" : "ghost"} disabled={!!saving || !allOn} onClick={() => press("review")}>{howMany("Add for review")}</Button>
          ) : null}
          {mode !== "review" && !(saving && !mode) ? (
            <Button variant="primary" disabled={!!saving || !allOn} onClick={() => press("publish")}>{howMany("Add and publish")}</Button>
          ) : null}
        </>
      ) : (
        <Button variant="primary" wide disabled={!!saving || !allOn} onClick={() => press("review")}>
          {howMany(cardsOn ? `Add ${plural(cardsOn, "card")}` : "Save")}
        </Button>
      )}
    >
      {plan.otherModule ? (
        <Notice kind="warn">This answer was written for another module. Go back and check that you pasted the right one.</Notice>
      ) : null}
      <p className="at-qualityscore good at-mt2" data-el="improve-score" aria-live="polite">
        <span>Score</span> <b>{before === null ? quality.score ?? 0 : `${before} → ${quality.score ?? 0}`}</b>
      </p>
      {toCheck ? (
        <p className="at-improvecould" data-el="improve-could">
          <b>{before === null ? couldBe : `${before} → ${couldBe}`}</b> {toCheck === 1 ? "if you accept the one still to check" : `if you accept all ${toCheck} still to check`}
        </p>
      ) : null}
      <Notice kind="error">{err}</Notice>
      {plan.entries.length ? (
        <Help>{`${checked} of ${asked.length} checked. Tap a card to open it.`}</Help>
      ) : <Help>There is nothing in this answer to add.</Help>}
      {added.length ? (
        <Section title={`Already in your material · ${added.length}`} className="at-mt4">
          {listed(added, "Put in this module as they are. Those already published reach this module's students straight away; \u201cAdd and publish\u201d publishes the rest too.")}
        </Section>
      ) : null}
      {fresh.length ? (
        <Section title={`New · ${fresh.length}`} className="at-mt4">
          {listed(fresh, "Students see these once they are published.")}
        </Section>
      ) : null}
      {links.length ? (
        <Section title={`Words to link · ${links.length}`} className="at-mt4">
          {listed(links, "Your sentences, and the words they practise.")}
        </Section>
      ) : null}
      {changes.length ? (
        <Section title={`Changes to your cards · ${changes.length}`} className="at-mt4">
          {listed(changes, "Each is made only if you accept it yourself. Students keep the old version until the change is published.")}
        </Section>
      ) : null}
      {leaves.length ? (
        <Section title={`Take out of this module · ${leaves.length}`} className="at-mt4">
          {listed(leaves, "Not about its topic, the LLM thinks. Each is taken out only if you accept it yourself. Nothing is deleted: the card stays in your material and in its other modules.")}
        </Section>
      ) : null}
      {left.length ? (
        <Section title={`Left out · ${left.length}`} className="at-mt4">
          {left.map((p) => <Help key={p}>{p}</Help>)}
        </Section>
      ) : null}
      {rest ? (
        <div className="at-row at-mt4">
          <Button variant="ghost" wide disabled={!!saving} onClick={() => { setSaid(restAccepted(plan, said, extra)); setOpen(""); setAsking(""); }}>
            {checked ? `Accept the other ${rest}` : `Accept all ${rest}`}
          </Button>
        </div>
      ) : null}
      {over.length ? (
        <Section title={`More than you asked for · ${over.length}`} className="at-mt4">
          {listed(over, `You asked for ${[check.ask.cards === null ? "" : `at most ${check.ask.cards} cards`, check.ask.words === null ? "" : check.ask.words ? `at most ${check.ask.words} new words` : "no new words"].filter(Boolean).join(", and ")}. These are added only if you accept each one yourself.`)}
        </Section>
      ) : null}
      {word ? (
        <PickSheet title={shown(leadOf(word).ar)} onClose={() => setLooking("")}
          lede={isNew(looking)
            ? `A new word from this answer. ${wordEntry ? markOf(wordEntry)[1] : ""}`.trim()
            : ctx.held.some((c) => c.id === looking) ? "Your card, in this module." : "Your card, from another module."}>
          <CardReadout card={word} lang={lang} modules={[]} cards={ctx.pool} reader="student" />
        </PickSheet>
      ) : null}
      {leaving ? (
        <ConfirmModal
          title={`${plural(toCheck, "card")} still to check`}
          body={<p>{toCheck === 1 ? "It won't be added." : "They won't be added."} Only what you accepted is.</p>}
          confirmLabel={leaving === "publish" ? "Add and publish" : "Add anyway"}
          danger={false}
          onCancel={() => setLeaving("")}
          onConfirm={() => void save(leaving)}
        />
      ) : null}
    </Screen>
  );
}

/** One part of a card in the edit form: a line, or the whole of a sentence. */
interface Part { ar: string; lat: string; en: string; words: string[]; from?: string; who?: number }

/*
 * The short form an LLM's proposal is edited in (11a): what it wrote, on
 * one screen, and saving accepts it. It writes over the answer rather than
 * a card, so what comes back is checked by the same rules as before; the
 * rest of a card is added later, from the card itself.
 */
function ImproveEdit({ entry, plan, said, ctx, item, cardOf, onSave, onClose }: {
  entry: Entry;
  plan: Plan;
  said: Said;
  ctx: ImproveContext;
  item: Record<string, any>;
  cardOf: (id: string) => Card | undefined;
  /** Answers "" once it is saved, or why it can't be. */
  onSave: (item: Record<string, any>) => string;
  onClose: () => void;
}) {
  const { lang } = ctx;
  const card = cardOf(entry.id) as Card;
  const lead = leadOf(card) as Record<string, any>;
  const scene = entry.kind === "scene";
  /* A card the teacher has, only linked: its words are not the LLM's. */
  const linksOnly = entry.kind === "add" || entry.kind === "link";
  const [name, setName] = useState(() => String(scene ? lead.en || "" : card.name || ""));
  const [parts, setParts] = useState<Part[]>(() => {
    if (scene) return (linesOf(card as never) as Record<string, any>[]).map((l) => ({ ar: l.ar, lat: l.lat, en: l.en, words: (l.uses || []).slice(), from: l.from, who: l.who }));
    const from = entry.now || (entry.line === undefined ? lead : (linesOf(card as never) as Record<string, any>[])[entry.line]);
    return [{ ar: String(from.ar || ""), lat: String(from.lat || ""), en: String(from.en || ""), words: entry.words.slice() }];
  });
  const [err, setErr] = useState("");
  const set = (i: number, change: Partial<Part>) => { setErr(""); setParts((had) => had.map((p, n) => (n === i ? { ...p, ...change } : p))); };
  const linkable = entry.kind !== "word";
  const settledParts = useDeferredValue(parts);
  /* The words of the text that have a card: this answer's, and theirs. */
  const cards = useMemo(() => {
    const news = plan.entries.filter((e) => e.kind === "word" && e.card && said[e.key] !== "no").map((e) => e.card as Record<string, any>);
    return news.concat(ctx.held, ctx.known, ctx.own).filter((c, i, all) => all.findIndex((o) => o.id === c.id) === i);
  }, [plan, said, ctx]);
  const found = useMemo(() => settledParts.map((p) => (linkable && !p.from ? wordsFound(p.ar, cards, lang).map((c) => String(c.id)) : [])),
    [settledParts, cards, lang, linkable]);

  const save = () => {
    if (parts.some((p) => !p.from && !p.ar.trim())) return setErr("Write the text first.");
    if (entry.kind === "link" && !parts[0].words.length) return setErr("Choose a word to link, or reject this instead.");
    const wordsOfPart = (p: Part, i: number) => p.words.filter((id) => !found[i].length || found[i].includes(id)).map(refOf);
    const { sure: _sure, ...kept } = item;
    const one = { text: parts[0].ar, say: parts[0].lat, meaning: parts[0].en };
    setErr(onSave(scene
      ? { ...kept, title: name, lines: parts.map((p, i) => ({ who: (p.who || 0) + 1, ...(p.from ? { sentence: refOf(p.from) } : { text: p.ar, say: p.lat, meaning: p.en, words: wordsOfPart(p, i) }) })) }
      : linksOnly ? { ...kept, words: wordsOfPart(parts[0], 0) }
      : { ...kept, ...one, ...(entry.kind === "sentence" ? { name } : {}), ...(linkable ? { words: wordsOfPart(parts[0], 0) } : {}) }));
  };
  const say = (text: string) => <span lang={lang.id} dir={lang.direction} style={scriptOf(lang)}>{text}</span>;
  const box = (i: number, key: "ar" | "lat" | "en", label: string) => (
    <Field label={label} htmlFor={`improve-${key}-${i}`}>
      <input id={`improve-${key}-${i}`} className="at-input" value={parts[i][key]} autoCapitalize="off" autoCorrect="off" spellCheck={false}
        {...(key === "ar" ? { lang: lang.id, dir: lang.direction, style: scriptOf(lang) } : { dir: "auto" })}
        onChange={(e) => set(i, { [key]: e.target.value })} />
    </Field>
  );
  const wordsBox = (i: number) => {
    /* Linked first, then the rest found in the text. */
    const p = parts[i];
    const there = [...new Set(p.words.concat(found[i] || []))].filter((id) => cardOf(id) || ctx.known.some((c) => c.id === id));
    if (!there.length) return null;
    return (
      <Field label="Words it practises" lede="Those in the text that have a card. Tap one to link it or leave it out.">
        <div className="at-improvewords">
          {there.map((id) => {
            const c = (cardOf(id) || ctx.known.find((k) => k.id === id)) as Card;
            const on = p.words.includes(id);
            return (
              <button type="button" key={id} className={`at-improveword${on ? " on" : ""}`} aria-pressed={on}
                onClick={() => set(i, { words: on ? p.words.filter((w) => w !== id) : p.words.concat([id]) })}>
                {say(shown(leadOf(c).ar))} <i>{shown(leadOf(c).en)}</i>
              </button>
            );
          })}
        </div>
      </Field>
    );
  };
  return (
    <Screen title="Edit card" backIcon="close" backLabel="Close without saving" className="at-movescreen" onBack={onClose}
      footer={<Button variant="primary" wide onClick={save}>Save and accept</Button>}>
      <Notice kind="error">{err}</Notice>
      {linksOnly ? (
        <p className="at-improveface at-mt3">{say(shown(parts[0].ar))}<i>{shown(parts[0].lat)}</i><b>{shown(parts[0].en)}</b></p>
      ) : null}
      {scene || entry.kind === "sentence" ? (
        <Field label={scene ? "Title" : "Card name"} htmlFor="improve-name">
          <input id="improve-name" className="at-input" dir="auto" maxLength={120} value={name} onChange={(e) => { setErr(""); setName(e.target.value); }} />
        </Field>
      ) : null}
      {parts.map((p, i) => {
        if (linksOnly) return <div key={i}>{wordsBox(i)}</div>;
        const who = scene ? (card.speakers || [])[p.who || 0] : "";
        const fields = p.from ? (
          <>
            <p className="at-improveline">{say(shown(p.ar))}<i>{shown(p.en)}</i></p>
            <Help>This line is a sentence card. Edit that card to change it here.</Help>
          </>
        ) : (
          <>
            {box(i, "ar", "Text")}
            {box(i, "lat", "Pronunciation")}
            {box(i, "en", "Meaning")}
            {linkable ? wordsBox(i) : null}
          </>
        );
        return scene ? <Section key={i} title={`Line ${i + 1}${who ? ` · ${who}` : ""}`}>{fields}</Section> : <div key={i}>{fields}</div>;
      })}
      {entry.blanks ? <Help>Keep each blank as it is, between its double brackets, in all three. If you change the text, its sentences come back unticked for you to read.</Help> : null}
    </Screen>
  );
}
