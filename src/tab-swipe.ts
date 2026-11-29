/*
 * Swiping between a page's tabs (0.761).
 *
 * Every set of tabs drawn inside a page — a card's, a module's, a course's,
 * a review's, Super admin's — can be changed by swiping sideways across the
 * page, as well as by tapping a name. The tab strip registers itself here
 * (see `Tabs` in shared.tsx), so a screen that uses the strip has the
 * gesture without doing anything; nothing else needs to know about it.
 *
 * What a swipe covers is the tab strip's own page: the nearest box that
 * holds the strip and something besides it, which is where its panels are,
 * and the boxes round that which hold nothing else.
 * Tabs inside tabs: the innermost wins. The bar at the foot of the window
 * is not swiped: it moves between parts of the app, not parts of a page.
 *
 * A swipe is left alone where the finger is already doing something
 * sideways: in a box being typed in, on a slider or a dial, in anything
 * that scrolls sideways (the strip itself, a wide table, a row of
 * pictures), on anything dragged (touch-action: none), and within a
 * finger's width of the screen's edges, which the phone keeps for itself.
 * Anything else that wants the finger can say so with data-noswipe.
 *
 * The decisions are plain functions over numbers, so the tests can hold
 * them still; the listening is one listener on the document for all the
 * strips, since only one swipe happens at a time.
 */

/** How far, in CSS pixels, a finger moves before it counts as going one way. */
export const SWIPE_LOCK = 12;
/** How far sideways a swipe has to travel to change tab. */
export const SWIPE_DISTANCE = 60;
/** …or this far, if it is quick (a flick). */
export const SWIPE_FLICK_DISTANCE = 30;
/** How fast a flick is, in pixels a millisecond. */
export const SWIPE_FLICK_SPEED = 0.4;
/** The strip at each edge of the screen where a swipe does not start. */
export const SWIPE_EDGE = 20;

/**
 * Which way a finger that has moved (dx, dy) is going, once it is far
 * enough to tell: "x" sideways, "y" up or down, or null while it is too
 * soon to say. Sideways means clearly sideways, so a scroll that drifts
 * stays a scroll.
 */
export function swipeAxis(dx: number, dy: number): "x" | "y" | null {
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (Math.max(ax, ay) < SWIPE_LOCK) return null;
  return ax > ay * 1.5 ? "x" : "y";
}

/**
 * Which tab a finished sideways swipe moves to, as a step through the
 * strip's order: 1 for the next, -1 for the one before, 0 for none.
 * A finger moving left brings in what is to the right — the next tab, or
 * the one before where the strip reads right to left.
 */
export function swipeStep(dx: number, dy: number, ms: number, rtl = false): -1 | 0 | 1 {
  const ax = Math.abs(dx);
  if (ax <= Math.abs(dy) * 1.5) return 0;
  const quick = ms > 0 && ax / ms >= SWIPE_FLICK_SPEED;
  if (ax < SWIPE_DISTANCE && !(quick && ax >= SWIPE_FLICK_DISTANCE)) return 0;
  const step = dx < 0 ? 1 : -1;
  return (rtl ? -step : step) as -1 | 1;
}

/**
 * The tab a step lands on, or null at either end: the last tab does not
 * wrap round to the first.
 */
export function tabAfter(keys: string[], value: string | undefined, step: number): string | null {
  if (!step) return null;
  const at = value === undefined ? -1 : keys.indexOf(value);
  if (at < 0) return null;
  const next = at + step;
  return next >= 0 && next < keys.length ? keys[next] : null;
}

/**
 * The page a tab strip changes: from the strip, up through the boxes that
 * hold nothing else (a wrapper that only makes the strip sticky, say), to
 * the first that holds something besides it.
 */
export function swipeRegion(strip: Element): Element | null {
  const body = strip.ownerDocument.body;
  let el: Element = strip;
  while (el.parentElement && el.parentElement !== body) {
    el = el.parentElement;
    if (el.children.length > 1) {
      /* And on out through the boxes that hold only this one — the
         screen's scrolling body round its content, say — so the empty
         part of a short page under the content swipes too. */
      while (el.parentElement && el.parentElement !== body && el.parentElement.children.length === 1) el = el.parentElement;
      return el;
    }
  }
  return el === strip ? null : el;
}

/** The layer something is drawn on: the open sheet or screen, or the page. */
const layerOf = (el: Element) => el.closest('[aria-modal="true"]');

/**
 * Whether a swipe that starts on `target` belongs to whatever is under the
 * finger rather than to the tabs, looking up as far as `region`.
 */
export function wantsFinger(target: Element, region: Element): boolean {
  const view = target.ownerDocument.defaultView;
  for (let el: Element | null = target; el && el !== region; el = el.parentElement) {
    if (el.hasAttribute("data-noswipe")) return true;
    const tag = el.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
    if ((el as HTMLElement).isContentEditable) return true;
    const editable = el.getAttribute("contenteditable");
    if (editable !== null && editable !== "false") return true;
    if (!view) continue;
    const css = view.getComputedStyle(el);
    const touch = css.getPropertyValue("touch-action");
    if (touch === "none" || touch === "pan-y") return true;
    const ox = css.getPropertyValue("overflow-x");
    if ((ox === "auto" || ox === "scroll") && el.scrollWidth > el.clientWidth + 1) return true;
  }
  return false;
}

type Entry = {
  strip: HTMLElement;
  keys: () => string[];
  value: () => string | undefined;
  go: (key: string) => void;
};

const strips = new Set<Entry>();
let listening = false;
let going: { entry: Entry; region: Element; x: number; y: number; t: number; axis: "x" | "y" | null } | null = null;

/** The strip a touch on `target` would change: the innermost one whose page it is on. */
function stripFor(target: Element): { entry: Entry; region: Element } | null {
  let best: { entry: Entry; region: Element } | null = null;
  for (const entry of strips) {
    if (!entry.strip.isConnected) continue;
    const region = swipeRegion(entry.strip);
    if (!region || !region.contains(target)) continue;
    if (layerOf(entry.strip) !== layerOf(target)) continue;
    if (!best || best.region.contains(region)) best = { entry, region };
  }
  return best;
}

function onStart(e: TouchEvent) {
  going = null;
  if (e.touches.length !== 1) return;
  const target = e.target as Element | null;
  if (!target || !target.closest) return;
  const touch = e.touches[0];
  const width = window.innerWidth;
  if (touch.clientX < SWIPE_EDGE || touch.clientX > width - SWIPE_EDGE) return;
  const found = stripFor(target);
  if (!found || found.entry.keys().length < 2) return;
  if (wantsFinger(target, found.region)) return;
  going = { ...found, x: touch.clientX, y: touch.clientY, t: e.timeStamp, axis: null };
}

function onMove(e: TouchEvent) {
  if (!going) return;
  if (e.touches.length !== 1) {
    going = null;
    return;
  }
  if (going.axis) return;
  const touch = e.touches[0];
  going.axis = swipeAxis(touch.clientX - going.x, touch.clientY - going.y);
  /* Up or down is the page scrolling: it stays that. */
  if (going.axis === "y") going = null;
}

function onEnd(e: TouchEvent) {
  const was = going;
  going = null;
  if (!was || was.axis !== "x") return;
  const touch = e.changedTouches[0];
  if (!touch) return;
  const dx = touch.clientX - was.x;
  const rtl = getComputedStyle(was.entry.strip).direction === "rtl";
  const step = swipeStep(dx, touch.clientY - was.y, e.timeStamp - was.t, rtl);
  const next = tabAfter(was.entry.keys(), was.entry.value(), step);
  if (!next) return;
  slideIn(was.region, was.entry.strip, dx < 0 ? "left" : "right");
  was.entry.go(next);
}

/*
 * The new tab's content comes in from the side the finger pushed it from,
 * briefly, so the change reads as the swipe's doing. Everything in the
 * page after the strip moves; the strip and what is above it stay. See
 * [data-swiped] in index.css, which also leaves it out for anyone who
 * asks for less motion.
 */
const timers = new WeakMap<Element, ReturnType<typeof setTimeout>>();
function slideIn(region: Element, strip: Element, way: "left" | "right") {
  let head: Element = strip;
  while (head.parentElement && head.parentElement !== region) head = head.parentElement;
  region.removeAttribute("data-swiped");
  /* Read a size so the browser starts the animation over on a quick second swipe. */
  void (region as HTMLElement).offsetWidth;
  head.setAttribute("data-tabhead", "");
  region.setAttribute("data-swiped", way);
  const was = timers.get(region);
  if (was) clearTimeout(was);
  timers.set(region, setTimeout(() => {
    region.removeAttribute("data-swiped");
    head.removeAttribute("data-tabhead");
  }, 320));
}

/**
 * Lets a tab strip be changed by swiping across its page. Returns what
 * stops it. The getters are read at the moment of the swipe, so the
 * caller can hand over its latest tabs without registering again.
 */
export function swipeTabs(strip: HTMLElement, keys: () => string[], value: () => string | undefined, go: (key: string) => void): () => void {
  const entry: Entry = { strip, keys, value, go };
  strips.add(entry);
  if (!listening && typeof document !== "undefined") {
    listening = true;
    document.addEventListener("touchstart", onStart, { passive: true });
    document.addEventListener("touchmove", onMove, { passive: true });
    document.addEventListener("touchend", onEnd, { passive: true });
    document.addEventListener("touchcancel", () => { going = null; }, { passive: true });
  }
  return () => {
    strips.delete(entry);
    if (going && going.entry === entry) going = null;
  };
}
