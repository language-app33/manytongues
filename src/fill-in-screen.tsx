/*
 * Fill in cards (0.959): several cards picked in a list, the boxes to fill
 * ticked once, then one card after another; the sentences they make to read
 * at the end; and last, Publish (the owner's 1a to 9b).
 *
 * Each card is saved as it is left, so stopping halfway loses nothing, and
 * nothing reaches a student before Publish.
 *
 * New cards are made the same way (`adding`, the owner's 10b): the boxes
 * ticked first, then one blank card after another for as long as the
 * teacher goes on, and the same end. One can also be added between the cards
 * being filled in (`inserting`, 0.960), after the one on screen.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type React from "react";
import * as API from "./courses-api.ts";
import type { Card, Lang, Module } from "./types.ts";
import type { PartSentences } from "./review.ts";
import { Button, CheckList, ConfirmModal, Help, Notice, Screen, Section, plural } from "./shared.tsx";
import { SpeakerLine, useSpeaker } from "./recording-screen.tsx";
import { FillCard, addedLine, heldOn } from "./fill-card.tsx";
import type { Filled } from "./fill-card.tsx";
import { SENTENCES, boxesFor, boxesForNew, canBeAsked, faceOf, needsKind, readyCard, reviewsFor, sentencesIn } from "./fill-in.ts";
import type { ReviewJob } from "./fill-in.ts";
import { SentenceText, partTitle } from "./review-sheet.tsx";
import { asMeaning } from "./variables.ts";

type Mark = "ok" | "no";
type Stage = "pick" | "cards" | "sentences" | "review" | "done";
const GROUPS = [["word", "The word"], ["about", "About the word"], ["forms", "Other forms"]] as const;

/** New cards, made one after another. */
export interface Adding {
  lang: Lang;
  /** Card number `n` as it opens: blank, or one begun before. */
  blank: (n: number) => Card;
  /** Whether that one was begun before, so that it has words on it. */
  begun: number;
  /** Takes away the ones begun before. */
  onForget: () => void;
  /** Left without a meaning in a course without translation. */
  noEnglish: boolean;
  modules: Module[];
  /** Over the boxes to tick: what else can be added, and the new module's name. */
  head: React.ReactNode;
  /** Saves a new one as a draft in the module. `stop` is why no more can go there. */
  onAdd: (card: Partial<Card>) => Promise<{ card: Card; kept: boolean; stop?: string }>;
  /** The end: how many were published, and how many stayed drafts. */
  onDone: (live: number, drafts: number) => void;
}

/** A new card made in the middle of filling in others. */
export interface Inserting {
  blank: (lang: Lang) => Card;
  modules: Module[];
  /** Saves it as a draft, in the module the run is in or that of the card it follows. */
  onAdd: (card: Partial<Card>, after: Card) => ReturnType<Adding["onAdd"]>;
}

export function FillInScreen({ ids, cards, pool, parts, langOf, adding, inserting, onSave, onPublish, onReview, reviewOver, onClose }: {
  /** The cards picked, in the order of the list. */
  ids: string[];
  cards: Card[];
  /** Everything a sentence borrows from: the cards and the numbers. */
  pool: Card[];
  /** The sentences each card with a blank makes, as the cards stand. */
  parts: ReadonlyMap<string, PartSentences[]>;
  langOf: (card: Card) => Lang;
  adding?: Adding;
  /** Left out where a new card has nowhere to go. */
  inserting?: Inserting;
  /** Saves one card; answers it as stored, or as kept on the device where
      there is no connection. */
  onSave: (filled: Filled) => Promise<{ card: Card; kept: boolean }>;
  /** Publishes these, and answers how many could not be. */
  onPublish: (ids: string[]) => Promise<number>;
  onReview: (id: string, change: { ok: string[]; no: string[]; clear: string[] }) => Promise<void>;
  /** The screen a card with too many sentences is narrowed on. */
  reviewOver: (card: Card, show: (card: Card | null) => void) => React.ReactNode;
  onClose: () => void;
}) {
  /* The cards as this run left them, over the list's own: one kept on the
     device for later is not in the list yet. */
  const [left, setLeft] = useState<Map<string, Card>>(() => new Map());
  const cardOf = (id: string) => left.get(id) || cards.find((c) => c.id === id);
  const [picked] = useState(() => ids.flatMap((id) => cards.find((c) => c.id === id) || []));
  const [boxes] = useState(() => (adding ? boxesForNew(adding.blank(-1), adding.lang) : boxesFor(picked, langOf)));
  const language = new Set<string | undefined>(adding ? [adding.lang.id] : picked.map((c) => c.lang));
  /* The new ones, in the order they were made; `later` counts those kept on
     this device, which have no id until they are sent. */
  const [made, setMade] = useState<string[]>([]);
  const [later, setLater] = useState(0);
  const pickedIds = useMemo(() => new Set(picked.map((c) => String(c.id)).concat(made)), [picked, made]);
  const [waitingNow] = useState(() => reviewsFor(cards, parts, pickedIds));
  /* Worth offering where the language has sentence cards: what is filled in
     may make sentences that are not there yet. */
  const makes = [...parts.keys()].some((id) => { const c = cards.find((x) => String(x.id) === id); return !!c && language.has(c.lang); });
  const [ticks, setTicks] = useState<string[]>(() => [
    ...(makes ? [SENTENCES] : []), ...(adding && !adding.noEnglish && boxes.some((b) => b.id === "en") ? ["en"] : []),
  ]);
  const ticked = useMemo(() => new Set(adding ? ["ar", ...ticks] : ticks), [ticks, adding]);
  const list = useMemo(() => picked.filter((c) => canBeAsked(c, langOf(c), ticked)), [picked, ticked, langOf]);
  /* The cards of the run by id, in order: those picked that can be asked,
     and the new ones where they were put. */
  const [order, setOrder] = useState<string[]>([]);
  /* The new card on screen between them: a number of its own, and the card
     it comes after. */
  const [gap, setGap] = useState<{ n: number; after: Card } | null>(null);
  const [stage, setStage] = useState<Stage>("pick");
  const [at, setAt] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [changed, setChanged] = useState(false);
  const [recording, setRecording] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const live = useRef<Filled | null>(null);
  /* What the run has done: the cards it changed, those waiting on this
     device, and what was added. */
  const [did, setDid] = useState<{ cards: string[]; waits: string[]; sounds: number; pictures: number }>({ cards: [], waits: [], sounds: 0, pictures: 0 });
  /* Which of the new cards is on screen: the ones made, then a blank. */
  const slot = Math.min(at, made.length);
  /* A new card's blank is made once, and is the same one until it is saved. */
  const fresh = useMemo(() => (adding && stage === "cards" && slot === made.length ? adding.blank(made.length + later) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stage, slot, made.length, later]);
  const between = useMemo(() => (gap && inserting ? inserting.blank(langOf(gap.after)) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [gap]);
  const card = stage !== "cards" ? undefined : adding ? fresh || cardOf(made[slot]) : between || cardOf(order[at]);
  /* A new card has its word and its English, whatever was ticked for the
     others, and its kind where a box only some kinds have is among them. */
  const asks = useMemo(() => (between ? new Set(["ar", "en", ...ticks, ...(ticks.some(needsKind) ? ["kind"] : [])]) : ticked), [between, ticks, ticked]);
  const [who, setWho] = useSpeaker(adding ? adding.lang.id : (card || picked[0] || { lang: "" }).lang || "");
  /* A new card opens ready to be written. The screen is drawn in place and
     again at the app's root, so the box is looked for after that. */
  const turn = fresh ? `${made.length}:${later}` : between && gap ? `between:${gap.n}` : "";
  const body = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!turn) return undefined;
    const t = setTimeout(() => {
      const box = body.current && (body.current.querySelector('[data-el="fill-form"] input, [data-el="fill-form"] textarea') as HTMLElement | null);
      if (box) box.focus({ preventScroll: true });
    }, 80);
    return () => clearTimeout(t);
  }, [turn]);

  /* ---- the sentences ---- */
  const [jobs, setJobs] = useState<ReviewJob[]>([]);
  const [job, setJob] = useState(0);
  const [marks, setMarks] = useState<Record<string, Record<string, Mark>>>({});
  const [sent, setSent] = useState<Record<string, Record<string, Mark>>>({});
  const [narrowing, setNarrowing] = useState<Card | null>(null);
  /* The cards as the last save left them are in the list by the next draw,
     so the sentences are worked out when they are asked for, not before. */
  const ready = useMemo(
    () => (stage === "sentences" ? reviewsFor(cards, parts, pickedIds) : []),
    [stage, cards, parts, pickedIds],
  );
  const now = jobs[job];
  const reading = now ? now.parts.flatMap((p) => p.list) : [];
  const mine = (now && marks[now.card.id]) || {};
  const unread = reading.filter((s) => !mine[s.key]);
  const reviewed = Object.values(sent).reduce((n, m) => n + Object.keys(m).length, 0);

  const afterCards = () => {
    setError("");
    setStage(ticked.has(SENTENCES) ? "sentences" : "done");
  };
  const show = (to: number, of = order.length) => {
    setError("");
    setChanged(false);
    setGap(null);
    if (!adding && to >= of) afterCards();
    else setAt(Math.max(0, to));
  };
  /* Whether the last new card took a place in the run: one kept on this
     device has no id to be found by. */
  const placed = useRef(false);
  /* Saves the card on screen, where something on it changed. */
  const keep = async (): Promise<boolean> => {
    const f = live.current;
    if (!card || !f || !f.changed) return true;
    if (f.problem) {
      setError(f.problem);
      return false;
    }
    setBusy(true);
    setError("");
    try {
      const isNew = !card.id;
      const add = adding ? adding.onAdd : (c: Partial<Card>) => inserting!.onAdd(c, gap!.after);
      const before = isNew ? { sounds: 0, pictures: 0 } : heldOn(card);
      const r: { card: Card; kept: boolean; stop?: string } = isNew ? await add(f.card) : await onSave(f);
      const after = heldOn(r.card);
      if (isNew) {
        placed.current = !!r.card.id;
        if (r.card.id) {
          setMade((was) => was.concat([String(r.card.id)]));
          if (gap) setOrder((was) => [...was.slice(0, at), String(r.card.id), ...was.slice(at)]);
        }
        else {
          setLater((n) => n + 1);
          setDid((was) => ({ ...was, sounds: was.sounds + after.sounds, pictures: was.pictures + after.pictures }));
          return true;
        }
      }
      setLeft((was) => new Map(was).set(r.card.id, r.card));
      setDid((was) => ({
        cards: [...new Set([...was.cards, r.card.id])],
        waits: was.waits.filter((id) => id !== r.card.id).concat(r.kept ? [r.card.id] : []),
        sounds: was.sounds + after.sounds - before.sounds,
        pictures: was.pictures + after.pictures - before.pictures,
      }));
      if (r.stop) {
        setStage("done");
        setError(r.stop);
        return false;
      }
      return true;
    } catch (e) {
      setError(API.explain(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const go = async (to: number) => { if (await keep()) show(to); };
  /* Past a new card: to the one that followed where it was put. */
  const past = async () => {
    if (await keep()) show(placed.current ? at + 1 : at, order.length + (placed.current ? 1 : 0));
  };
  /* A new card after the one on screen, which is saved first. */
  const insert = async () => {
    if (!card || !(await keep())) return;
    const next = gap && !placed.current ? at : at + 1;
    show(next, next + 1);
    setGap({ n: (gap ? gap.n : made.length + later) + 1, after: gap ? gap.after : cardOf(String(card.id)) || card });
  };
  /* No more new cards: the one on screen is saved where it was written on,
     and one begun before that nobody has touched is left for next time. */
  const enough = async () => {
    const f = live.current;
    const wrote = !!f && f.edited && f.changed;
    if (wrote && !(await keep())) return;
    if (made.length + later || wrote) afterCards();
    else onClose();
  };

  /* To the new card before: what is written here is saved first, and a
     card with nothing on it is simply left. */
  const back = async () => {
    const f = live.current;
    if (f && (card && card.id ? f.changed : f.edited && f.changed) && !(await keep())) return;
    show(slot - 1);
  };

  /* Sends the marks on the card being read, where any changed. */
  const sendMarks = async (): Promise<boolean> => {
    if (!now || now.over) return true;
    const had = sent[now.card.id] || {};
    const keys = reading.map((s) => s.key);
    const moved = keys.filter((k) => mine[k] !== had[k]);
    if (!moved.length) return true;
    setBusy(true);
    setError("");
    try {
      await onReview(now.card.id, {
        ok: moved.filter((k) => mine[k] === "ok"), no: moved.filter((k) => mine[k] === "no"), clear: moved.filter((k) => !mine[k]),
      });
      setSent((was) => ({ ...was, [now.card.id]: mine }));
      return true;
    } catch (e) {
      setError(API.explain(e));
      return false;
    } finally {
      setBusy(false);
    }
  };
  const read = async (to: number) => {
    if (!(await sendMarks())) return;
    if (to >= jobs.length) setStage("done");
    else setJob(Math.max(0, to));
  };
  const mark = (keys: string[], m: Mark | null) => setMarks((was) => {
    const next = { ...(was[now.card.id] || {}) };
    for (const k of keys) { if (m) next[k] = m; else delete next[k]; }
    return { ...was, [now.card.id]: next };
  });

  const start = () => {
    setError("");
    setAt(0);
    setGap(null);
    setOrder(list.map((c) => String(c.id)).concat(made));
    if (list.length || adding) setStage("cards");
    else setStage("sentences");
  };
  /* The cross: what is on screen is saved, then the last screen, so what
     was filled in so far can be published or kept. */
  const stop = async () => {
    if (busy || recording) return;
    if (stage === "cards") {
      const wrote = !!live.current && (adding ? live.current.edited && live.current.changed : live.current.changed);
      if (wrote && live.current && (live.current.problem || !(await keep()))) { setLeaving(true); return; }
      if (did.cards.length || later || wrote) setStage("done");
      else onClose();
    } else if (stage === "review") {
      if (await sendMarks()) setStage("done");
      else setLeaving(true);
    } else if (stage === "sentences") setStage("done");
    else onClose();
  };
  /* Of the cards changed, those students have never had: publishing sends
     them out for the first time, which is worth saying. */
  const isDraft = (id: string) => { const c = cardOf(id); return !!c && !!c.status && c.status !== "published"; };
  const wanting = made.filter((id) => { const c = cardOf(id); return !!c && !(adding && adding.noEnglish) && !readyCard(c, adding ? adding.lang : langOf(c)); });
  const toPublish = did.cards.filter((id) => { const c = cardOf(id); return !!c && !wanting.includes(id) && (isDraft(id) || !!c.changes || did.waits.includes(id)); });
  const drafts = adding ? 0 : toPublish.filter((id) => isDraft(id) && !made.includes(id)).length;
  const leave = () => (adding && did.cards.length + later ? adding.onDone(0, did.cards.length + later) : onClose());
  const publish = async () => {
    setBusy(true);
    setError("");
    try {
      const refused = await onPublish(toPublish);
      if (refused) setError(`${plural(refused, "card")} could not be published. ${refused === 1 ? "It is" : "They are"} saved.`);
      else if (adding) adding.onDone(toPublish.length, wanting.length + later);
      else onClose();
    } catch (e) {
      setError(API.explain(e));
    } finally {
      setBusy(false);
    }
  };

  if (narrowing) {
    return (
      <>
        {reviewOver(narrowing, (c) => {
          setNarrowing(c);
          /* Narrowed, and perhaps read there as well: what is left of it. */
          if (!c) {
            const left = reviewsFor(cards, parts, pickedIds).find((j) => j.card.id === narrowing.id);
            setJobs((was) => was.map((j, i) => (i === job ? left || { ...j, over: false, legacy: false, parts: [] } : j)));
          }
        })}
      </>
    );
  }

  const frame = (body: React.ReactNode, footer: React.ReactNode, key: string) => (
    <Screen title={adding ? "Add cards" : "Fill in cards"} onBack={() => void stop()} backIcon="close" backLabel={adding ? "Stop adding" : "Stop filling in"} rise scrollKey={key}
      className="at-runscreen at-fillscreen" footer={footer}>
      <Notice kind="error">{error}</Notice>
      {body}
      {leaving ? (
        <ConfirmModal
          title="Leave without saving this one?"
          confirmLabel="Leave"
          body={error || (live.current && live.current.problem) || "What you wrote here could not be saved."}
          onCancel={() => setLeaving(false)}
          onConfirm={() => {
            setLeaving(false);
            setError("");
            if (did.cards.length || later || reviewed) setStage("done");
            else onClose();
          }}
        />
      ) : null}
    </Screen>
  );
  const count = (n: number, of: number, beside?: React.ReactNode) => (
    <div className="at-headline">
      <span className="at-count">{n + 1} / {of}</span>
      <div className="at-progress"><i style={{ width: `${(n / of) * 100}%` }} /></div>
      {beside}
    </div>
  );

  if (stage === "pick") {
    const toggle = (id: string, on: boolean) => setTicks((was) => {
      if (!adding) return on ? was.filter((x) => x !== id) : was.concat([id]);
      /* A new card is of no kind yet, and a box only some kinds have needs
         the kind asked with it. */
      if (on) return was.filter((x) => x !== id && !(id === "kind" && needsKind(x)));
      return [...new Set([...was, id, ...(needsKind(id) ? ["kind"] : [])])];
    });
    const n = sentencesIn(waitingNow);
    const over = waitingNow.filter((j) => j.over).length;
    const any = ticks.some((t) => t !== SENTENCES);
    return frame(
      <>
        {adding ? adding.head : null}
        {adding && adding.begun ? (
          <Notice kind="info">
            {`${plural(adding.begun, "card")} you began here before ${adding.begun === 1 ? "comes" : "come"} first. `}
            <button type="button" className="at-addquiet" onClick={adding.onForget}>{adding.begun === 1 ? "Remove it" : "Remove them"}</button>
          </Notice>
        ) : null}
        <div className="at-mb3"><Help>{adding ? `Every card has its ${adding.lang.scriptLabel}. Tick what else to fill in on each.` : `${plural(picked.length, "card")} selected. Tick what to fill in.`}</Help></div>
        {GROUPS.map(([group, title]) => {
          const here = boxes.filter((b) => b.group === group);
          return here.length ? (
            <Section key={group} title={title}>
              <CheckList options={here.map((b) => ({ id: b.id, title: b.label, note: b.note }))} chosen={ticks} onToggle={toggle} />
            </Section>
          ) : null;
        })}
        {makes ? (
          <Section title="At the end">
            <CheckList
              options={[{
                id: SENTENCES,
                title: "Sentences to review",
                note: adding ? "Those your new cards make" : [n ? `${n} waiting now` : "None waiting now", over ? `${plural(over, "sentence card")} to narrow first` : "", any ? "and any the cards you fill in make" : ""].filter(Boolean).join(", "),
              }]}
              chosen={ticks}
              onToggle={toggle}
            />
          </Section>
        ) : null}
        {any && list.length && list.length < picked.length ? (
          <Help>{`${plural(picked.length - list.length, "card")} can't hold any of these, so ${picked.length - list.length === 1 ? "it is" : "they are"} left out.`}</Help>
        ) : null}
      </>,
      <Button variant="primary" disabled={!adding && !list.length && !ticked.has(SENTENCES)} onClick={start}>
        {list.length ? `Start · ${plural(list.length, "card")}` : "Start"}
      </Button>,
      "fill-pick",
    );
  }

  if (stage === "cards" && card) {
    const lang = adding ? adding.lang : langOf(card);
    return frame(
      <div ref={body}>
        {adding ? (
          <div className="at-fillnew">
            <span className="at-fillcount" data-el="fill-count">{`Card ${slot + later + 1}${did.cards.length + later ? ` · ${did.cards.length + later} saved` : ""}`}</span>
            {slot ? <Button size="sm" variant="ghost" disabled={busy || recording} onClick={() => void back()}>Previous card</Button> : null}
          </div>
        ) : count(at, order.length + (gap ? 1 : 0), inserting ? (
          <Button size="sm" variant="ghost" icon="add" disabled={busy || recording || (!!gap && !changed)} onClick={() => void insert()}>Add a card</Button>
        ) : null)}
        {gap ? <p className="at-fillnewhead" data-el="fill-new">New card</p> : null}
        {ticked.has("rec") ? <SpeakerLine lang={lang.id} who={who} onWho={setWho} /> : null}
        <FillCard
          key={turn ? `new:${turn}` : `${card.id}:${adding ? slot : at}`}
          card={card}
          lang={lang}
          allCards={pool}
          modules={adding ? adding.modules : inserting && inserting.modules}
          ticks={asks}
          who={who}
          live={live}
          onChanged={setChanged}
          onBusy={setRecording}
        />
      </div>,
      adding ? (
        <div className="at-row">
          <Button variant="ghost" disabled={busy || recording} onClick={() => void enough()}>Done</Button>
          <Button variant="primary" disabled={busy || recording || (!!fresh && !changed)} onClick={() => void go(slot + 1)}>{busy ? "Saving…" : "Next card"}</Button>
        </div>
      ) : gap ? (
        <div className="at-row">
          <Button variant="ghost" disabled={busy || recording} onClick={() => show(at - 1)}>Don&apos;t add</Button>
          <Button variant="primary" disabled={busy || recording || !changed} onClick={() => void past()}>{busy ? "Saving…" : "Next"}</Button>
        </div>
      ) : <div className="at-row">
        <Button variant="ghost" disabled={busy || recording} onClick={() => (at ? void go(at - 1) : void keep().then((ok) => { if (ok) { setChanged(false); setStage("pick"); } }))}>Back</Button>
        <Button variant={changed ? "primary" : "ghost"} disabled={busy || recording} onClick={() => void go(at + 1)}>
          {busy ? "Saving…" : changed ? "Next" : "Skip"}
        </Button>
      </div>,
      `fill-${at}-${later}-${gap ? gap.n : ""}`,
    );
  }

  /* With none to read, and something to publish, this is the end already. */
  const none = stage === "sentences" && !ready.length && did.cards.length + later > 0;
  if (stage === "sentences" && !none) {
    const n = sentencesIn(ready);
    return frame(
      <div className="at-runword" data-el="fill-sentences">
        {adding ? <b>{`${plural(did.cards.length + later, "card")} added`}</b> : list.length ? <b>Cards filled in</b> : null}
        {ready.length ? (
          <>
            <span>{list.length || adding ? "Now the sentences" : "The sentences"}</span>
            <Help>{`${n ? `${plural(n, "sentence")} to read, ` : ""}from ${plural(ready.length, "sentence card")}${adding ? ", with the words you just added" : list.length ? ", with the words you just filled in" : ""}.`}</Help>
          </>
        ) : <span>No sentences are waiting for review.</span>}
      </div>,
      ready.length ? (
        <div className="at-row">
          <Button variant="ghost" onClick={() => setStage("done")}>Not now</Button>
          <Button variant="primary" onClick={() => { setJobs(ready); setJob(0); setStage("review"); }}>Review</Button>
        </div>
      ) : <Button variant="primary" onClick={onClose}>Done</Button>,
      "fill-sentences",
    );
  }

  if (stage === "review" && now) {
    const lang = langOf(now.card);
    const face = faceOf(now.card);
    const moved = reading.some((s) => mine[s.key]);
    return frame(
      <>
        {count(job, jobs.length)}
        <div className="at-fillsaid at-fillframe" data-el="fill-frame">
          <b>{(asMeaning(face.en) || face.ar).replace(/\{\{[^}]*\}\}/g, "…")}</b>
          <span>{now.over ? "Too many sentences to read" : !reading.length ? "Nothing left to read here" : `${plural(reading.length, "sentence")} waiting for review`}</span>
        </div>
        {now.legacy && !now.over ? (
          <Notice kind="warn">
            Students see every sentence of this card today. Once you approve or strike any, they see only the ones you approve.
          </Notice>
        ) : null}
        {now.over ? (
          <>
            <Help>It makes more sentences than anyone can read. Narrow its blank to fewer words, then they can be approved.</Help>
            <Button onClick={() => setNarrowing(cards.find((c) => c.id === now.card.id) || now.card)}>Narrow the blank</Button>
          </>
        ) : (
          <>
            {unread.length ? (
              <div className="at-row at-mb3">
                <Button size="sm" onClick={() => mark(unread.map((s) => s.key), "ok")}>
                  {unread.length === reading.length ? (unread.length === 1 ? "Approve it" : `Approve all ${unread.length}`) : `Approve the other ${unread.length}`}
                </Button>
              </div>
            ) : null}
            {now.parts.map((part, i) => part.list.length ? (
              <Section key={part.id || i} title={now.parts.length > 1 ? partTitle(now.card, part, i) : undefined}>
                <ol className="at-asked at-reviewlist">
                  {part.list.map((s) => {
                    const m = mine[s.key];
                    return (
                      <li className={`at-askedline ${m || "wait"}`} key={s.key}>
                        <SentenceText line={s} lang={lang} />
                        <span className="at-reviewmarks">
                          {(["ok", "no"] as const).map((k) => (
                            <button key={k} type="button" className={`at-reviewmark ${k}${m === k ? " on" : ""}`} aria-pressed={m === k}
                              onClick={() => mark([s.key], m === k ? null : k)}>
                              {k === "ok" ? (m === k ? "Approved" : "Approve") : m === k ? "Struck" : "Strike"}
                            </button>
                          ))}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </Section>
            ) : null)}
          </>
        )}
      </>,
      <div className="at-row">
        <Button variant="ghost" disabled={busy || !job} onClick={() => void read(job - 1)}>Back</Button>
        <Button variant={moved ? "primary" : "ghost"} disabled={busy} onClick={() => void read(job + 1)}>{busy ? "Saving…" : moved ? "Next" : "Skip"}</Button>
      </div>,
      `fill-review-${job}`,
    );
  }

  const added = addedLine(did.sounds, did.pictures);
  return frame(
    <div className="at-runword" data-el="fill-done">
      <b>{adding ? `${plural(did.cards.length + later, "card")} added` : did.cards.length + later ? `${plural(did.cards.length + later, "card")} done` : reviewed ? "Sentences done" : "Nothing changed"}</b>
      {!adding && made.length + later ? <span>{`${made.length + later} of them new`}</span> : null}
      {added ? <span>{`${added} added`}</span> : null}
      {reviewed ? <span>{`${plural(reviewed, "sentence")} reviewed`}</span> : null}
      {none ? <span>No sentences are waiting for review.</span> : null}
      {later ? <Help>{`${later === 1 ? "1 is" : `${later} are`} saved on this device, and sent as ${later === 1 ? "a draft" : "drafts"} when you are back online.`}</Help> : null}
      {wanting.length ? <Help>{`${plural(wanting.length, "card")} ${wanting.length === 1 ? "has only its" : "have only their"} word, so there is nothing to ask yet. ${wanting.length === 1 ? "It stays a draft." : "They stay drafts."}`}</Help> : null}
      {did.waits.length ? <Help>Saved on this device. They are sent when you are back online.</Help>
        : toPublish.length ? <Help>Everything is saved. Students don&apos;t see it yet.</Help>
          : did.cards.length ? <Help>Everything is saved.</Help> : null}
      {drafts ? <Help>{`${drafts === toPublish.length ? (drafts === 1 ? "It is a draft" : "They are drafts") : `${drafts} of them ${drafts === 1 ? "is a draft" : "are drafts"}`} students have never had. Publish sends ${drafts === 1 ? "it" : "them"} out too.`}</Help> : null}
    </div>,
    toPublish.length ? (
      <div className="at-row">
        <Button variant="ghost" disabled={busy} onClick={leave}>{toPublish.length === 1 ? "Keep as draft" : "Keep as drafts"}</Button>
        <Button variant="primary" disabled={busy} onClick={() => void publish()}>{busy ? "Publishing…" : "Publish"}</Button>
      </div>
    ) : <Button variant="primary" onClick={leave}>Done</Button>,
    "fill-done",
  );
}
