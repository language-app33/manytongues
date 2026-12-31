/*
 * "Who says what?" (0.925, the owner's 6a): a pair of people, with the word
 * for "I" and the word for "you" each tapped into its place. The next word
 * tapped goes in the first empty place, and tapping a place empties it.
 */
import type { Lang } from "./types.ts";
import { PAIR_SEP, wordsOfPair } from "./people.ts";

const PLACES = [["i", "I"], ["you", "you"]] as const;

export function WhoSays({ tiles, right, lang, value, onChange, disabled }: {
  tiles: string[];
  /** The pair asked for, to mark each place once answered. */
  right: string;
  lang: Lang;
  /** What is in the two places, "em · anh"; empty until something is. */
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}) {
  const at = wordsOfPair(value);
  const want = wordsOfPair(right);
  const put = (next: { i: string; you: string }) =>
    onChange(next.i || next.you ? `${next.i}${PAIR_SEP}${next.you}` : "");
  const script = { lang: lang.id, dir: lang.direction, style: { fontFamily: lang.fontStack } };
  return (
    <div className="at-whosays" data-el="answer-people">
      <div className="at-whoplaces">
        {PLACES.map(([key, label]) => {
          const mark = !disabled ? "" : at[key] && at[key] === want[key] ? " right" : " wrong";
          return (
            <div key={key} className="at-whoplace">
              <span>{`\u201c${label}\u201d`}</span>
              <button
                type="button"
                className={`at-whoslot${at[key] ? " on" : ""}${mark}`}
                data-el={`answer-people-${key}`}
                disabled={disabled || !at[key]}
                aria-label={at[key] ? `The word for ${label}: ${at[key]}. Tap to take it out.` : `The word for ${label}: empty`}
                onClick={() => put({ ...at, [key]: "" })}
                {...script}
              >
                {at[key] || "\u00a0"}
              </button>
            </div>
          );
        })}
      </div>
      <div className="at-holetiles">
        {tiles.map((word) => (
          <button
            type="button"
            key={word}
            className="at-holetile"
            data-el="answer-people-tile"
            disabled={disabled || at.i === word || at.you === word || (!!at.i && !!at.you)}
            onClick={() => put(at.i ? { ...at, you: word } : { ...at, i: word })}
            {...script}
          >
            {word}
          </button>
        ))}
      </div>
    </div>
  );
}
