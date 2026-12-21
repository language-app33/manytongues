/*
 * One "I" (0.851).
 *
 * Arabic's أنا and Hebrew's אני are said by a man and by a woman alike, and
 * Hebrew's אנחנו by men and by women: the Pronouns list has one row for
 * each now. Before, it had an *I (m)* and an *I (f)* (and Hebrew a *we (m)*
 * and *we (f)*), so a teacher may have written the same word twice and
 * recorded it twice. Those second cards are the twins here.
 *
 * Folded, not deleted: what a student is sent has the twin's recordings
 * added to the base card's, and the twin left out. The teacher's own copy
 * is put right when they next save Pronouns. A twin with no base card
 * beside it is sent as the base, so a set written as "I (f)" alone still
 * has an *I*.
 *
 * A module of its own, importing nothing, so that the server can read it
 * and a test can reach it.
 */

/** The same-word twin columns, and the column each is a twin of. */
export const TWIN_BASE: Record<string, string> = { "i-f": "i", "we-f": "we" };

const MOST_CLIPS = 12;

type Rec = Record<string, any>;

const str = (x: unknown): string => (typeof x === "string" ? x : x == null ? "" : String(x));

const joinList = (a: unknown, b: unknown): string[] =>
  [...new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])].map(str).filter(Boolean))].slice(0, MOST_CLIPS);

const isPronoun = (c: Rec | null | undefined): boolean =>
  !!c && str(c.category) === "pronoun" && !!str(c.person);

/* The cards that are one set: one teacher's, in one language, in one space,
   personal or not. */
const setKey = (c: Rec): string =>
  [str(c.owner), str(c.lang), str(c.org), c.personal ? "1" : ""].join("\u0000");

/**
 * The pronoun cards with every twin folded into its base. Never changes a
 * card passed in: a base that takes recordings is a copy.
 *
 * `dropped` holds the ids of twins left out; `renamed` maps a twin that
 * was kept, as its base, to the base column it now stands for.
 */
export function foldTwinPronouns<T extends Rec>(
  cards: T[],
): { cards: T[]; dropped: Set<string>; renamed: Map<string, string> } {
  const list = Array.isArray(cards) ? cards : [];
  const dropped = new Set<string>();
  const renamed = new Map<string, string>();
  const twins = list.filter((c) => isPronoun(c) && TWIN_BASE[str(c.person)]);
  if (!twins.length) return { cards: list, dropped, renamed };
  const merged = new Map<T, T>();
  const replaced = new Map<T, T>();
  for (const twin of twins) {
    const baseId = TWIN_BASE[str(twin.person)];
    const base = list.find((c) => isPronoun(c) && str(c.person) === baseId && setKey(c) === setKey(twin));
    if (!base) {
      const lead = (Array.isArray(twin.forms) && twin.forms[0]) || {};
      const en = str(lead.en).replace(/\s*\(f\)\s*$/i, "");
      replaced.set(twin, {
        ...twin,
        person: baseId,
        forms: [{ ...lead, en }, ...(Array.isArray(twin.forms) ? twin.forms.slice(1) : [])],
      } as T);
      renamed.set(str(twin.id), baseId);
      continue;
    }
    const had = merged.get(base) || base;
    const lead = (Array.isArray(had.forms) && had.forms[0]) || {};
    const theirs = (Array.isArray(twin.forms) && twin.forms[0]) || {};
    const voices = lead.voices || theirs.voices
      ? { ...(theirs.voices || {}), ...(lead.voices || {}) }
      : undefined;
    merged.set(base, {
      ...had,
      forms: [
        {
          ...lead,
          clips: joinList(lead.clips, theirs.clips),
          slowClips: joinList(lead.slowClips, theirs.slowClips),
          ...(voices ? { voices } : {}),
        },
        ...(Array.isArray(had.forms) ? had.forms.slice(1) : []),
      ],
    } as T);
    dropped.add(str(twin.id));
  }
  const out: T[] = [];
  for (const c of list) {
    if (dropped.has(str(c.id)) && TWIN_BASE[str(c.person)]) continue;
    out.push(merged.get(c) || replaced.get(c) || c);
  }
  return { cards: out, dropped, renamed };
}
