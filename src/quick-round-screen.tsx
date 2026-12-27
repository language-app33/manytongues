/*
 * The quick round's screen — see quick-round.ts for what it is.
 *
 * Started with a tap, which is also what lets a phone play sound. A right
 * answer goes straight on; a wrong one shows the right meaning for a
 * moment, which is the cost of guessing. The clock stops while the app is
 * out of sight.
 */

import { useCallback, useEffect, useRef, useState } from "react";
import { AudioPrompt, Button, Screen, Stat } from "./shared.tsx";
import { QUICK_MS, quickAsk } from "./quick-round.ts";
import type { QuickAsk, QuickWord } from "./quick-round.ts";

export interface HeardWord extends QuickWord {
  /** The recording to play this time. */
  recs: () => any[];
}

const RIGHT_MS = 180;
const WRONG_MS = 1100;

export function QuickRound({ pool, best, onBest, sound, load, onClose }: {
  pool: HeardWord[];
  best: number;
  onBest: (n: number) => void;
  sound: (kind: string) => void;
  /** This device's copy of a recording. */
  load: (id: string) => Promise<string | null>;
  onClose: () => void;
}) {
  const [stage, setStage] = useState<"before" | "on" | "over">("before");
  const [left, setLeft] = useState(QUICK_MS);
  const [score, setScore] = useState(0);
  const [ask, setAsk] = useState<(QuickAsk<HeardWord> & { recs: any[]; n: number }) | null>(null);
  const [picked, setPicked] = useState("");
  /* The best before this round, so the end can say it was beaten. */
  const [bestWas, setBestWas] = useState(best);
  const asked = useRef<string[]>([]);
  const wait = useRef(0);
  const scored = useRef(0);

  const next = useCallback(() => {
    const q = quickAsk(pool, asked.current);
    if (!q) return;
    asked.current = asked.current.concat([q.word.id]);
    setPicked("");
    setAsk({ ...q, recs: q.word.recs().slice(0, 1), n: asked.current.length });
  }, [pool]);

  const start = () => {
    asked.current = [];
    scored.current = 0;
    setBestWas(best);
    setScore(0);
    setLeft(QUICK_MS);
    setStage("on");
    next();
  };

  useEffect(() => {
    if (stage !== "on") return undefined;
    let last = Date.now();
    const t = window.setInterval(() => {
      const at = Date.now();
      const gone = at - last;
      last = at;
      if (document.visibilityState === "hidden") return;
      /* A tick long after the last one is the phone waking, not time spent. */
      setLeft((was) => Math.max(0, was - Math.min(gone, 1000)));
    }, 200);
    return () => window.clearInterval(t);
  }, [stage]);

  useEffect(() => {
    if (stage !== "on" || left > 0) return;
    window.clearTimeout(wait.current);
    setStage("over");
    setAsk(null);
    sound("complete");
    if (scored.current > best) onBest(scored.current);
  }, [left, stage, best, onBest, sound]);

  useEffect(() => () => window.clearTimeout(wait.current), []);

  const pick = (id: string) => {
    if (!ask || picked) return;
    setPicked(id);
    const right = id === ask.word.id;
    if (right) {
      scored.current += 1;
      setScore(scored.current);
    } else sound("wrong");
    wait.current = window.setTimeout(next, right ? RIGHT_MS : WRONG_MS);
  };

  const secs = Math.ceil(left / 1000);
  return (
    <Screen title="Quick round" onBack={onClose} className="training">
      <div className="at-quick" data-el="quick-round">
        {stage === "before" && (
          <>
            <p className="at-quicksay" data-el="quick-intro">
              Hear a word you've learnt and tap what it means. As many as you can in a minute.
            </p>
            {best > 0 && <p className="at-quickbest" data-el="quick-best">Your best: {best}</p>}
            <Button variant="primary" icon="play" data-el="quick-start" onClick={start}>Start</Button>
          </>
        )}
        {stage === "on" && ask && (
          <>
            <p className="at-quicktime" data-el="quick-time" role="timer">{`${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}`}</p>
            <AudioPrompt key={ask.n} recs={ask.recs} load={load} autoPlay />
            <div className="at-replies" data-el="quick-choices">
              {ask.options.map((o) => {
                const mark = !picked ? "" : o.id === ask.word.id ? "right" : o.id === picked ? "wrong" : "";
                return (
                  <button type="button" key={o.id} className={`at-reply en${mark ? ` ${mark}` : ""}`} disabled={!!picked} onClick={() => pick(o.id)}>
                    {mark && <span className="at-replymark" aria-label={mark === "right" ? "Right answer" : "Your answer"}>{mark === "right" ? "✓" : "✗"}</span>}
                    {o.en}
                  </button>
                );
              })}
            </div>
            <p className="at-quickbest" data-el="quick-score">
              {score} so far{best > 0 ? ` · your best ${best}` : ""}
            </p>
          </>
        )}
        {stage === "over" && (
          <>
            <Stat value={String(score)} big />
            <p className="at-quicksay" data-el="quick-result">
              {score > bestWas ? (bestWas > 0 ? `Your best yet. It was ${bestWas}.` : "That's your score to beat.") : `Your best is ${bestWas}.`}
            </p>
            <Button variant="primary" icon="play" data-el="quick-start" onClick={start}>Again</Button>
            <Button variant="ghost" onClick={onClose}>Done</Button>
          </>
        )}
      </div>
    </Screen>
  );
}
