/*
 * What one visitor may try, and how much may be in hand at once (0.931;
 * the public launch, the owner's 1a).
 *
 * A course code, an invitation, a sign-in key, a recording link and the
 * admin key are all secrets a stranger could try one after the other, and
 * nothing slowed them down: eight hundred codes a second, in a test. So
 * wrong ones are counted, by where they come from, and past the limit that
 * place is asked to wait.
 *
 * **Only wrong ones, and each only once.** A whole class sits behind one
 * address, and a phone holding a replaced key sends that same key every
 * minute for days. Counting requests would lock the class out; counting
 * different wrong answers does not notice them.
 *
 * Kept in memory: one process serves the site, and a restart forgiving
 * everybody costs nothing.
 */

export const WINDOW_MS = 10 * 60 * 1000;
/** Different wrong codes or keys from one place in ten minutes. */
export const MAX_WRONG = 40;
/** And wrong admin keys, from everywhere together: nobody types it by habit. */
export const MAX_WRONG_ADMIN = 20;
/** Places remembered at once, so remembering cannot itself fill the memory. */
const MAX_PLACES = 20000;

/** @type {Map<string, { since: number, wrong: Set<string> }>} */
const places = new Map();

/**
 * Where a request came from. The host's edge writes the visitor's address
 * first in x-forwarded-for; without a host in front it is the socket's own.
 * An IPv6 visitor holds a whole /64, so that is what is counted.
 * @param {string | null | undefined} forwarded
 * @param {string} [socket]
 */
export function placeOf(forwarded, socket = "") {
  const at = (String(forwarded || "").split(",")[0] || "").trim() || socket || "unknown";
  if (!at.includes(":") || at.startsWith("::ffff:")) return at.replace(/^::ffff:/, "").slice(0, 60);
  const [head, tail] = at.split("::");
  const left = head ? head.split(":") : [];
  const right = tail ? tail.split(":") : [];
  const whole = at.includes("::") ? [...left, ...Array(Math.max(0, 8 - left.length - right.length)).fill("0"), ...right] : left;
  return whole.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, "")).join(":").slice(0, 60);
}

/** @param {string} place @param {number} now */
const held = (place, now) => {
  const h = places.get(place);
  if (h && now - h.since < WINDOW_MS) return h;
  if (h) places.delete(place);
  return null;
};

/** Whether this place has been wrong too often. @param {string} place @param {number} [max] @param {number} [now] */
export function mustWait(place, max = MAX_WRONG, now = Date.now()) {
  const h = held(place, now);
  return !!h && h.wrong.size >= max;
}

/** One wrong code or key. @param {string} place @param {string} what @param {number} [now] */
export function wasWrong(place, what, now = Date.now()) {
  let h = held(place, now);
  if (!h) {
    /* The oldest goes first: a Map keeps the order they came in. */
    if (places.size >= MAX_PLACES) places.delete(/** @type {string} */ (places.keys().next().value));
    h = { since: now, wrong: new Set() };
    places.set(place, h);
  }
  if (h.wrong.size < 1000) h.wrong.add(String(what).slice(0, 80));
}

/*
 * Keys that have worked at a place (0.958; the owner's 27a). While a place
 * waits, no key it has not seen work is looked up at all, or the answer would
 * say which one is right; but a class behind one address goes on, whoever
 * among them is guessing. Kept as digests, which is also what the progress
 * door is given.
 */
const SEEN_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_SEEN = 2000;
/** @type {Map<string, Map<string, number>>} */
const seen = new Map();
/** @param {string} place @param {string} digest @param {number} [now] */
export function didWork(place, digest, now = Date.now()) {
  if (!place || !digest) return;
  const here = seen.get(place) || new Map();
  /* Put last again, so that the first is always the one longest unseen. */
  seen.delete(place);
  if (seen.size >= MAX_PLACES) seen.delete(/** @type {string} */ (seen.keys().next().value));
  seen.set(place, here);
  here.delete(digest);
  if (here.size >= MAX_SEEN) here.delete(/** @type {string} */ (here.keys().next().value));
  here.set(digest, now);
}
/** @param {string} place @param {string} digest @param {number} [now] */
export function hasWorked(place, digest, now = Date.now()) {
  const at = (seen.get(place) || new Map()).get(digest);
  return at !== undefined && now - at < SEEN_MS;
}

/** For tests: everybody forgiven, and no key seen. */
export const forgiveAll = () => {
  places.clear();
  seen.clear();
  done.clear();
};

/*
 * How much of what people are sending may be held at once. A body is kept
 * in memory until it has all arrived, so a few dozen uploads begun and
 * never finished used to take a gigabyte. Past this the next is asked to
 * try again, which the app does by itself.
 */
export const MAX_IN_HAND = 256 * 1024 * 1024;
let inHand = 0;
export const hand = {
  /** @param {number} n */
  take(n) {
    if (inHand + n > MAX_IN_HAND) return false;
    inHand += n;
    return true;
  },
  /** @param {number} n */
  give(n) {
    inHand = Math.max(0, inHand - n);
  },
  get now() {
    return inHand;
  },
};

/*
 * Things a place may do only so often, right or wrong (0.933): being sent
 * an email, opening a space.
 */
/** @type {Map<string, number[]>} */
const done = new Map();
/**
 * Whether this may be done once more, counting it if so.
 * @param {string} what @param {number} max @param {number} windowMs @param {number} [now]
 */
export function mayAgain(what, max, windowMs, now = Date.now()) {
  const times = (done.get(what) || []).filter((t) => now - t < windowMs);
  if (times.length >= max) return false;
  done.delete(what);
  if (done.size >= MAX_PLACES) done.delete(/** @type {string} */ (done.keys().next().value));
  done.set(what, times.concat([now]));
  return true;
}
