/*
 * Try it as a student (0.787): which of a teacher's cards a student of a
 * deck or a course gets, so a trial asks those and nothing else. Pure, so
 * it can be tested without a screen.
 *
 * A card reaches students when it is published: no status (a card from
 * before statuses) or "published". A draft, or one waiting for review,
 * does not — the rule `notReaching` counts the other way. A path unit's
 * cards reach a course's students only once the unit is open in it.
 */
import { isLiveIn, isPathUnit } from "./path.ts";

type CardLike = { id: string; status?: string };
type DeckLike = { id: string; unit?: true; cardIds?: string[]; courses?: { courseId: string }[] };
type CourseLike = { id: string; pathLive?: Record<string, number> };

/** Whether a card is one students are given. */
export const reachesStudents = (card: CardLike): boolean => !card.status || card.status === "published";

/** Whether a deck's cards reach the students of one of these courses: any deck, a unit only where open. */
export function deckReaches(deck: DeckLike, courses: CourseLike[]): boolean {
  if (!isPathUnit(deck)) return true;
  return courses.some((c) => isLiveIn(c, deck.id));
}

/*
 * The cards a trial asks: those of the decks given that reach students,
 * each once, in the order the decks hold them. `courses` are the courses
 * the decks are seen through — the one course, for a course; for a deck,
 * the courses it is in.
 */
export function trialCards<C extends CardLike>(decks: DeckLike[], cards: C[], courses: CourseLike[]): C[] {
  const byId = new Map(cards.map((c) => [c.id, c]));
  const seen = new Set<string>();
  const out: C[] = [];
  for (const d of decks) {
    if (!deckReaches(d, courses)) continue;
    for (const id of d.cardIds || []) {
      const c = byId.get(id);
      if (!c || seen.has(id) || !reachesStudents(c)) continue;
      seen.add(id);
      out.push(c);
    }
  }
  return out;
}
