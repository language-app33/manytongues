/*
 * A saved session's Progress screen (0.886): how far its cards have come,
 * by days, weeks or months. What it draws is worked out in
 * saved-history.ts.
 *
 * Two charts over one set of dates, never one with two scales: the columns
 * count cards, the line is the percentage on the session's ring.
 */
import { useState } from "react";
import type { ReactNode } from "react";
import { Screen, Segmented } from "./shared.tsx";
import { SLOTS, cardsIn, chartByFor, chartColumns, chartFlags, comeSoFar } from "./saved-history.ts";
import type { ChartBy, SavedCounts } from "./saved-history.ts";
import type { SavedHistory } from "./types.ts";

/* The three groups the Progress tab has, in its words and its colours. */
const GROUPS: { key: "learning" | "almost" | "learnt"; label: string; tone: string }[] = [
  { key: "learning", label: "Learning", tone: "at-sharebar-a" },
  { key: "almost", label: "Almost there", tone: "at-sharebar-b" },
  { key: "learnt", label: "Learnt", tone: "at-sharebar-c" },
];

const BY_OPTIONS: { value: ChartBy; label: string }[] = [
  { value: "days", label: "Days" },
  { value: "weeks", label: "Weeks" },
  { value: "months", label: "Months" },
];

const NOW_WORDS: Record<ChartBy, string> = { days: "Today", weeks: "This week", months: "This month" };

function dayWords(day: string, by: ChartBy): string {
  const [y, m, d] = day.split("-").map(Number);
  const at = new Date(y, m - 1, d, 12);
  if (by === "months") return at.toLocaleDateString(undefined, { month: "long" });
  const said = at.toLocaleDateString(undefined, { day: "numeric", month: "short" });
  return by === "weeks" ? `Week to ${said}` : said;
}

export function SavedProgress({ name, line, history, live, today, chosen, onChoose, hardest, onClose }: {
  name: string;
  /** What the session is, as its panel says it. */
  line: string;
  history: SavedHistory | null;
  live: SavedCounts;
  today: string;
  /** The view last chosen, or nothing yet. */
  chosen: unknown;
  onChoose: (by: ChartBy) => void;
  hardest: { word: ReactNode; meaning: string; missed: number } | null;
  onClose: () => void;
}) {
  const by = chartByFor(chosen, history, today);
  const cols = chartColumns(history, live, by, today);
  const flags = chartFlags(history, live, by, today);
  /* The column whose numbers are read out: the last until one is tapped. */
  const [picked, setPicked] = useState("");
  const pickedAt = cols.findIndex((c) => c.day === picked);
  const at = pickedAt < 0 ? cols.length - 1 : pickedAt;
  const on = cols[at];
  const nameOf = (i: number) => (i === cols.length - 1 ? NOW_WORDS[by] : dayWords(cols[i].day, by));

  const slots = SLOTS[by];
  const most = Math.max(...cols.map(cardsIn));
  const [was, now] = comeSoFar(history, live, today);
  const rows = flags.length ? Math.max(...flags.map((f) => f.row)) + 1 : 0;
  const middle = (i: number) => ((i + 0.5) / slots) * 100;
  /* The latest place cards came in, said where the line may dip for it:
     under it and to the right, or over it and to the left near the end,
     which are the sides a climbing line leaves free. */
  let gained = 0;
  cols.forEach((c, i) => { if (c.added) gained = i; });

  return (
    <Screen title={name} onBack={onClose} className="savedprogress">
      <p className="at-hint">{line}</p>
      <p className="at-comeline">{was} {now ? <b>{now}</b> : null}</p>
      <Segmented<ChartBy>
        size={null}
        label="Show by"
        options={BY_OPTIONS}
        value={by}
        onChange={(v) => {
          setPicked("");
          onChoose(v);
        }}
      />

      <div className="at-chart" data-el="cards-over-time" style={{ paddingTop: rows * 24 }}>
        {flags.map((f) => (
          <span key={f.label} className={`at-chartflag${f.left ? " left" : ""}`}
            style={{ left: `${middle(f.col)}%`, top: f.row * 24 }}>
            <b>{f.label}</b>
          </span>
        ))}
        <div className="at-chartcols" key={by} style={{ gridTemplateColumns: `repeat(${slots}, minmax(0, 1fr))` }}>
          {cols.map((c, i) => (
            <button
              type="button"
              key={c.day}
              className={`at-chartcol${i === at && picked ? " on" : ""}`}
              style={{ animationDelay: `${i * 30}ms` }}
              aria-pressed={i === at}
              aria-label={`${nameOf(i)}: ${GROUPS.map((g) => `${c[g.key]} ${g.label.toLowerCase()}`).join(", ")}. ${c.pct}% overall.`}
              onClick={() => setPicked(c.day)}
            >
              {GROUPS.map((g) => c[g.key]
                ? <span key={g.key} className={g.tone} style={{ height: `${(100 * c[g.key]) / most}%` }} />
                : null)}
            </button>
          ))}
        </div>
      </div>
      <div className="at-chartaxis" aria-hidden="true">
        <span>{cols.length > 1 ? nameOf(0) : "Starts today"}</span>
        {picked && at > 0 && at < cols.length - 1 ? <b>{nameOf(at)}</b> : null}
        <span>{cols.length === slots ? NOW_WORDS[by] : ""}</span>
      </div>
      <div className="at-chartkey">
        {GROUPS.map((g) => (
          <span key={g.key}><i className={g.tone} aria-hidden="true" />{g.label} <b>{on[g.key]}</b></span>
        ))}
      </div>
      {cols.length === 1 && <p className="at-hint at-mt3">This fills in as you practise.</p>}

      <div className="at-chartpart">
        <div className="at-chartparthead">
          <h3 className="at-sectionhead">Overall</h3>
          <b data-el="overall">{on.pct}%</b>
        </div>
        <div className="at-chartline" data-el="percent-over-time" role="img"
          aria-label={`Overall, from ${cols[0].pct}% to ${live.pct}%`}>
          <span className="at-chartgrid" style={{ top: 0 }}>100%</span>
          <span className="at-chartgrid" style={{ top: "50%" }}>50%</span>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" focusable="false">
            <polyline points={cols.map((c, i) => `${middle(i)},${100 - c.pct}`).join(" ")} />
          </svg>
          <i className="at-chartdot" style={{ left: `${middle(at)}%`, top: `${100 - on.pct}%` }} />
          {gained > 0 && (
            <span className={`at-chartnote${middle(gained) > 65 ? " before" : cols[gained].pct < 20 ? " above" : ""}`}
              style={{ left: `${middle(gained)}%`, top: `${100 - cols[gained].pct}%` }}>
              {cols[gained].added === 1 ? "1 card added" : `${cols[gained].added} cards added`}
            </span>
          )}
        </div>
      </div>

      {hardest && (
        <div className="at-chartpart" data-el="hardest-won">
          <h3 className="at-sectionhead">Hardest won</h3>
          <div className="at-hardest">
            {hardest.word}
            <span>
              <b>{hardest.meaning}</b>
              Missed {hardest.missed} times. Now you know it.
            </span>
          </div>
        </div>
      )}
    </Screen>
  );
}
