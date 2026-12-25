/*
 * Improve (0.857): the screen behind a hold on a module's Quality tab.
 *
 * Two steps on one screen, the owner's 1a, 3a and 4a: a text to give an
 * LLM, copied or downloaded, with room for a note; and a box its answer is
 * pasted into. Then the check: every card it proposes with a tick, the
 * score they would give, and nothing saved until the button at the foot.
 *
 * What the text says and what an answer means is improve.ts; this is only
 * what the teacher sees and presses.
 */
import { useDeferredValue, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { Card } from "./types.ts";
import { linesOf } from "./dialogs.ts";
import { leadOf } from "./cards.ts";
import { scriptVars, splitForms } from "./languages.ts";
import type { Quality } from "./module-quality.ts";
import { improveText, isNew, MAX_NOTE, planFrom, qualityAfter, readAnswer, resultOf, tickedAtFirst } from "./improve.ts";
import type { Entry, ImproveContext, Plan, Result } from "./improve.ts";
import { Button, CheckList, Field, Help, Notice, Screen, Section, plural, useCopy } from "./shared.tsx";

/** Saves what is ticked; answers "" or why it stopped. */
export type ImproveSave = (
  result: Result, was: Map<string, Card>, done: Map<string, string>, progress: (n: number, of: number) => void,
) => Promise<string>;

/* The note is kept on this device, for this person and module. */
const NOTE_PREFIX = "arabic-trainer:improve:";
const readNote = (key: string): string => {
  try {
    return localStorage.getItem(NOTE_PREFIX + key) || "";
  } catch {
    /* Private browsing: no note kept. */
    return "";
  }
};
const keepNote = (key: string, note: string) => {
  try {
    if (note.trim()) localStorage.setItem(NOTE_PREFIX + key, note);
    else localStorage.removeItem(NOTE_PREFIX + key);
  } catch {
    /* It lasts as long as the screen. */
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
  const [note, setNote] = useState(() => readNote(noteKey));
  const [answer, setAnswer] = useState("");
  const [err, setErr] = useState("");
  const [byHand, setByHand] = useState("");
  /* The cards as they were when the answer was read: what is ticked is
     about them, and a save must not move under the teacher's finger. */
  const [checking, setChecking] = useState<{ plan: Plan; ctx: ImproveContext; broken: number } | null>(null);
  const copy = useCopy();
  const textNow = () => improveText(ctx, quality, note);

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
    const { items, broken } = readAnswer(answer);
    if (!items.length) {
      setErr("No cards could be read in that. Copy the LLM's whole answer, from its first line to its last, and paste it again.");
      return;
    }
    setChecking({ plan: planFrom(items, ctx), ctx, broken });
  };

  if (checking) {
    return (
      <ImproveCheck {...checking} earlier={earlier} before={scored ? quality.score : null}
        onSave={onSave} onDone={onDone} onBack={() => setChecking(null)} />
    );
  }
  return (
    <Screen title="Improve" onBack={onClose} rise>
      <Section title="1. Give this to an LLM">
        <Help>
          {`It holds this module's ${plural(ctx.held.length, "card")}, ${plural(quality.fixes.length, "way")} to raise its score, your ${plural(ctx.own.length, "other card")} in ${ctx.lang.name}, and what to do with them. Nothing about your students is in it.`}
        </Help>
        <Field className="at-mt3" label="Anything the LLM should know?" optional htmlFor="improve-note">
          <textarea id="improve-note" className="at-input" rows={3} maxLength={MAX_NOTE} dir="auto" value={note}
            placeholder="e.g. Beginners, second month. Keep it about shopping."
            onChange={(e) => { setNote(e.target.value); keepNote(noteKey, e.target.value); }} />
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

function ImproveCheck({ plan, ctx, broken, earlier, before, onSave, onDone, onBack }: {
  plan: Plan;
  ctx: ImproveContext;
  /** Lines of the answer that could not be read at all. */
  broken: number;
  earlier: Card[];
  /** The score now, where it is shown. */
  before: number | null;
  onSave: ImproveSave;
  onDone: (said: string) => void;
  onBack: () => void;
}) {
  const { lang } = ctx;
  const [ticked, setTicked] = useState(() => tickedAtFirst(plan));
  const [saving, setSaving] = useState<{ n: number; of: number } | null>(null);
  const [err, setErr] = useState("");
  /* What a save cut short had already sent; its ticks then hold still. */
  const done = useRef(new Map<string, string>());
  const [begun, setBegun] = useState(false);
  const old = useMemo(() => new Map(ctx.held.concat(ctx.own).map((c) => [String(c.id), c as Card])), [ctx]);
  const news = useMemo(() => new Map(plan.entries.filter((e) => e.card).map((e) => [e.id, e.card as Card])), [plan]);
  /* The score follows the ticks a moment behind them, so a tick on a big
     module is never slow to show. */
  const settledTicks = useDeferredValue(ticked);
  const quality = useMemo(() => qualityAfter(resultOf(plan, settledTicks, ctx), ctx, earlier), [plan, settledTicks, ctx, earlier]);

  const toggle = (id: string, wasOn: boolean) => {
    if (saving || begun) return;
    setTicked((had) => {
      const next = new Set(had);
      if (wasOn) next.delete(id);
      else next.add(id);
      return next;
    });
  };
  const script = { fontFamily: lang.fontStack, ...scriptVars(lang) };
  const say = (text: string) => <span lang={lang.id} dir={lang.direction} style={script}>{text}</span>;
  const cardOf = (id: string) => news.get(id) || old.get(id);
  /* A blank is shown by its name, as the lists of cards show one. */
  const shown = (text: unknown) => splitForms(String(text || "").replace(/\{\{|\}\}/g, "")).join(" / ");
  const wordOf = (id: string) => {
    const c = cardOf(id);
    return c ? say(shown(leadOf(c).ar)) : null;
  };
  /* The words of a card's sentences the module doesn't teach, as things
     are ticked. */
  const untaughtOf = (id: string) => [...new Set(quality.untaught.filter((u) => u.id === id).flatMap((u) => u.words))];
  const lineOf = (...parts: ReactNode[]) => {
    const said = parts.filter(Boolean);
    return said.map((x, i) => <span key={i}>{i ? " · " : ""}{x}</span>);
  };
  const practises = (ids: string[]) => {
    const there = ids.filter((id) => cardOf(id) && (!isNew(id) || plan.entries.some((e) => e.id === id && ticked.has(e.key))));
    return there.length ? <>practises {there.map((id, i) => <span key={id}>{i ? ", " : ""}{wordOf(id)}</span>)}</> : null;
  };
  const warnings = (e: Entry): ReactNode[] => {
    const untaught = ticked.has(e.key) ? untaughtOf(e.id) : [];
    return [
      e.unsure ? <strong>The LLM isn&rsquo;t sure of this one</strong> : null,
      untaught.length ? <strong>Not taught here: {untaught.map((w, i) => <span key={w}>{i ? ", " : ""}{say(w)}</span>)}</strong> : null,
    ];
  };
  const optionOf = (e: Entry) => {
    if (e.kind === "change" && e.was && e.now) {
      const same = e.was.ar === e.now.ar;
      return {
        id: e.key,
        title: say(e.now.ar),
        note: <>
          {lineOf(e.now.lat, e.now.en)}
          <span className="at-improvewas">{same
            ? lineOf(<>Now: {e.was.lat || "no pronunciation"}</>, e.was.en !== e.now.en ? e.was.en : null)
            : lineOf(<>Now: {say(e.was.ar)}</>, e.was.en)}</span>
          {lineOf(e.why, e.losesRecording ? <strong>Its recording will be taken off, since the words change</strong> : null, ...warnings(e))}
        </>,
      };
    }
    const card = cardOf(e.id) as Card;
    const lead = leadOf(card);
    const lines = linesOf(card as never) as Record<string, any>[];
    if (lines.length && e.line === undefined) {
      return {
        id: e.key,
        title: lead.en || card.name || "A conversation",
        note: <>
          {lines.map((l, i) => (
            <span className="at-improveline" key={i}>
              {lineOf(<>{(card.speakers || [])[l.who] ? `${(card.speakers || [])[l.who]}: ` : ""}{say(shown(l.ar))}</>, shown(l.en))}
            </span>
          ))}
          {lineOf(...warnings(e))}
        </>,
      };
    }
    const part = e.line === undefined ? lead : lines[e.line];
    return {
      id: e.key,
      title: say(shown(part.ar)),
      note: lineOf(shown(part.lat), shown(part.en), e.kind === "word" ? "new word" : practises(e.words), ...warnings(e)),
    };
  };
  const listed = (entries: Entry[], lede: string) => (
    <div className="at-ticklist">
      <Help>{lede}</Help>
      {entries.map((e) => (
        <div key={e.key}>
          <CheckList options={[{ ...optionOf(e), disabled: !!saving || begun }]} chosen={[...ticked]} onToggle={toggle} />
          {e.makes && ticked.has(e.key) ? (
            <div className="at-improvemakes">
              <Help>{`This one card makes ${plural(e.makes.length, "sentence")}. Tick those that read right; students never see the others.`}</Help>
              <CheckList
                options={e.makes.map((m) => ({ id: `${e.key}|${m.key}`, title: say(m.ar), note: lineOf(m.lat, m.en), disabled: !!saving || begun }))}
                chosen={[...ticked]} onToggle={toggle} />
            </div>
          ) : null}
        </div>
      ))}
    </div>
  );
  const of = (...kinds: Entry["kind"][]) => plan.entries.filter((e) => kinds.includes(e.kind));
  const added = of("add");
  const fresh = of("word", "sentence", "scene");
  const links = of("link");
  const changes = of("change");
  const cardsOn = added.concat(fresh).filter((e) => ticked.has(e.key)).length;
  const othersOn = links.concat(changes).filter((e) => ticked.has(e.key)).length;
  const left = plan.problems.concat(broken ? [`${plural(broken, "line")} of the answer couldn't be read. If it looks cut short, ask the LLM to carry on, and paste the rest after this.`] : []);

  const save = async () => {
    setErr("");
    setBegun(true);
    const stopped = await onSave(resultOf(plan, ticked, ctx), old, done.current, (n, all) => setSaving({ n, of: all }));
    setSaving(null);
    if (stopped) {
      setErr(stopped);
      /* Nothing went: the ticks are free again. */
      if (!done.current.size) setBegun(false);
      return;
    }
    const madeOn = fresh.some((e) => ticked.has(e.key)) || changes.some((e) => ticked.has(e.key));
    onDone(`${cardsOn ? `Added ${plural(cardsOn, "card")}.` : "Saved."}${madeOn ? " What is new waits for your review: students don't see it until you publish it." : ""}`);
  };

  return (
    <Screen
      title="Check the cards"
      className="at-movescreen"
      onBack={() => { if (!saving) onBack(); }}
      footer={
        <div className="at-row">
          <Button variant="primary" wide disabled={!!saving || !(cardsOn + othersOn)} onClick={save}>
            {saving ? `Saving ${saving.n} of ${saving.of}…` : cardsOn ? `Add ${plural(cardsOn, "card")}` : "Save"}
          </Button>
        </div>
      }
    >
      {plan.otherModule ? (
        <Notice kind="warn">This answer was written for another module. Go back and check that you pasted the right one.</Notice>
      ) : null}
      <p className="at-qualityscore good at-mt2" data-el="improve-score" aria-live="polite">
        <span>Score</span> <b>{before === null ? quality.score ?? 0 : `${before} → ${quality.score ?? 0}`}</b>
      </p>
      <Notice kind="error">{err}</Notice>
      {!plan.entries.length ? <Help>There is nothing in this answer to add.</Help> : null}
      {added.length ? (
        <Section title={`Already in your material · ${added.length}`} className="at-mt4">
          {listed(added, "Put in this module as they are. Any that is already published reaches this module's students straight away.")}
        </Section>
      ) : null}
      {fresh.length ? (
        <Section title={`New · ${fresh.length}`} className="at-mt4">
          {listed(fresh, "Students don't see these until you publish them.")}
        </Section>
      ) : null}
      {links.length ? (
        <Section title={`Words to link · ${links.length}`} className="at-mt4">
          {listed(links, "Your sentences, and the words they practise.")}
        </Section>
      ) : null}
      {changes.length ? (
        <Section title={`Changes to your cards · ${changes.length}`} className="at-mt4">
          {listed(changes, "None is made unless you tick it. Students keep the old version until you publish the change.")}
        </Section>
      ) : null}
      {left.length ? (
        <Section title={`Left out · ${left.length}`} className="at-mt4">
          {left.map((p) => <Help key={p}>{p}</Help>)}
        </Section>
      ) : null}
    </Screen>
  );
}
