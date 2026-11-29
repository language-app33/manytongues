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
 * The page follows the finger (0.764). Once a finger is going sideways,
 * what is under the strip moves with it and fades, and the line under the
 * current tab's name slides towards the tab it would land on, so the
 * change is seen coming and can be taken back by dragging the other way.
 * Letting go far enough along, or with a flick, finishes it. Letting go
 * short of that puts everything back. Where there is no tab that way, the
 * page gives a little and springs back.
 *
 * The tab being swiped towards is drawn beside the current one, with its
 * own content, and comes in with the finger (0.765). A screen's panels
 * are found by `[role="tabpanel"][data-tab]` in the strip's page: those
 * kept on the page and hidden (a card's) are shown; those drawn only when
 * current (`TabPanels` in shared.tsx) are asked for, and drawn, while the
 * finger is down. A page with neither still swipes, without the preview:
 * its content leaves, and the next tab's comes in behind it.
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
 * the one before where the strip reads right to left. `far` is how far
 * counts without a flick.
 */
export function swipeStep(dx: number, dy: number, ms: number, rtl = false, far = SWIPE_DISTANCE): -1 | 0 | 1 {
  const ax = Math.abs(dx);
  if (ax <= Math.abs(dy) * 1.5) return 0;
  const quick = ms > 0 && ax / ms >= SWIPE_FLICK_SPEED;
  if (ax < far && !(quick && ax >= SWIPE_FLICK_DISTANCE)) return 0;
  const step = dx < 0 ? 1 : -1;
  return (rtl ? -step : step) as -1 | 1;
}

/**
 * How far a page dragged by the finger has to be let go for the tab to
 * change: a quarter of its width, but never so little that a nudge does
 * it nor so much that a wide screen needs a long reach.
 */
export function swipeFar(width: number): number {
  return Math.max(SWIPE_DISTANCE, Math.min(140, width * 0.25));
}

/**
 * Where the page sits for a finger that has dragged it `d`: with it, where
 * there is a tab that way; a quarter as far, where there is none.
 */
export function swipeShift(d: number, open: boolean): number {
  return open ? d : d * 0.25;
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
 * What moves under a tab strip: the first box round it that holds
 * something besides it (a wrapper that only makes the strip sticky is
 * passed through). What follows the strip in that box is the tab's content.
 */
export function swipePage(strip: Element): Element | null {
  const body = strip.ownerDocument.body;
  let el: Element = strip;
  while (el.parentElement && el.parentElement !== body) {
    el = el.parentElement;
    if (el.children.length > 1) return el;
  }
  return el === strip ? null : el;
}

/**
 * Where a swipe may start for a tab strip: its page, and on out through
 * the boxes that hold only that — the screen's scrolling body round its
 * content, say — so the empty part of a short page under the content
 * swipes too.
 */
export function swipeRegion(strip: Element): Element | null {
  const body = strip.ownerDocument.body;
  let el = swipePage(strip);
  while (el && el.parentElement && el.parentElement !== body && el.parentElement.children.length === 1) el = el.parentElement;
  return el;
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
/** The document the listeners are on: one per page, but the tests make several. */
let listening: Document | null = null;

/** Room between the current tab's content and the next one's, beside it while a finger drags. */
export const PEEK_GAP = 24;

/*
 * The boxes that draw a tab's panel only while it is current, and can be
 * asked to draw others beside it for a moment. See TabPanels.
 */
const peekers = new Set<{ el: HTMLElement; show: (keys: string[]) => void }>();

/**
 * Lets the panels in `el` be peeked at: while a finger drags towards a
 * tab, `show` is asked to draw that tab's panel too, hidden, as
 * `[role="tabpanel"][data-tab]`, and drawn there by the time it returns.
 * `show([])` when the finger is done. Returns what stops it.
 */
export function tabPeeker(el: HTMLElement, show: (keys: string[]) => void): () => void {
  const entry = { el, show };
  peekers.add(entry);
  return () => {
    peekers.delete(entry);
  };
}

/** A tab's panel in a page: its own, not one inside another panel of the page. */
export function panelOf(page: Element, key: string): HTMLElement | null {
  for (const el of Array.from(page.querySelectorAll<HTMLElement>('[role="tabpanel"][data-tab]'))) {
    if (el.getAttribute("data-tab") !== key) continue;
    const up = el.parentElement && el.parentElement.closest('[role="tabpanel"]');
    if (!up || !page.contains(up)) return el;
  }
  return null;
}

/** A list with things ticked in it has a bar pinned to the window; a tab is not left mid-selection. */
const HOLDS = ".at-bulkfloat";

type Going = {
  entry: Entry;
  region: Element;
  page: HTMLElement;
  head: Element;
  x: number;
  y: number;
  t: number;
  axis: "x" | "y" | null;
  /** Where the finger was when it was seen to be going sideways: the page moves from there, without a jump. */
  from: number;
  width: number;
  rtl: boolean;
  /** The line under the current tab's name, and where it would be under each neighbour's. */
  line: { before: { x: number; s: number } | null; after: { x: number; s: number } | null };
  /** How far the content travels to put a neighbour where it is: its width and the gap. */
  span: number;
  /** The neighbours drawn beside it so far, by tab, or null where one could not be. */
  peeks: Map<string, HTMLElement | null>;
};
let going: Going | null = null;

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

const still = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The line under a tab's name: where it starts and how wide it is. */
function lineOf(tab: Element) {
  const box = tab.getBoundingClientRect();
  const css = getComputedStyle(tab);
  const left = parseFloat(css.getPropertyValue("padding-left")) || 0;
  const right = parseFloat(css.getPropertyValue("padding-right")) || 0;
  return { x: box.left + left, w: Math.max(1, box.width - left - right) };
}

/** Where the current tab's line would have to go to sit under each neighbour. */
function linesFor(entry: Entry): Going["line"] {
  const tabs = Array.from(entry.strip.querySelectorAll('[role="tab"]'));
  const at = entry.keys().indexOf(entry.value() ?? "");
  const now = tabs[at];
  if (!now) return { before: null, after: null };
  const mine = lineOf(now);
  const to = (tab: Element | undefined) => {
    if (!tab) return null;
    const theirs = lineOf(tab);
    return { x: theirs.x - mine.x, s: theirs.w / mine.w };
  };
  return { before: to(tabs[at - 1]), after: to(tabs[at + 1]) };
}

/*
 * Everything the gesture draws is three custom properties on the page
 * (how far over, how faint) and two on the strip (where the line is), and
 * an attribute saying whether they are following a finger ("drag") or
 * moving on their own ("move"). See [data-swiping] in index.css.
 */
const timers = new WeakMap<Element, ReturnType<typeof setTimeout>[]>();
/** What a swipe has marked round a page, to be taken off again, and the tab change it still owes. */
const live = new WeakMap<Element, { head: Element; strip: HTMLElement; clips: Element[]; peeks: HTMLElement[]; asked: boolean; owed?: () => void }>();
function later(page: Element, ms: number, what: () => void) {
  const list = timers.get(page) || [];
  list.push(setTimeout(what, ms));
  timers.set(page, list);
}
/**
 * Takes a swipe's marks off a page. A swipe let go a moment ago may not
 * have changed its tab yet — the old content is still on its way out —
 * and that is done now rather than lost, so two quick swipes move two tabs.
 */
function clear(page: HTMLElement) {
  for (const t of timers.get(page) || []) clearTimeout(t);
  timers.delete(page);
  const was = live.get(page);
  live.delete(page);
  page.removeAttribute("data-swiping");
  page.style.removeProperty("--swipe-x");
  page.style.removeProperty("--swipe-o");
  if (!was) return;
  for (const el of was.peeks) {
    for (const a of ["data-peek", "aria-hidden", "inert"]) el.removeAttribute(a);
    for (const p of ["position", "left", "top", "width", "pointer-events"]) el.style.removeProperty(p);
  }
  if (was.asked) for (const p of peekers) if (page.contains(p.el)) p.show([]);
  was.head.removeAttribute("data-tabhead");
  for (const el of was.clips) el.removeAttribute("data-swipeclip");
  was.strip.removeAttribute("data-swiping");
  was.strip.style.removeProperty("--swipe-line-x");
  was.strip.style.removeProperty("--swipe-line-s");
  if (was.owed) was.owed();
}
/** Marks a page as the finger's: what follows the strip moves, and nothing round it scrolls sideways to show where it went. */
function take(g: Going) {
  clear(g.page);
  const clips: Element[] = [];
  for (let el: Element | null = g.page === g.region ? g.page : g.page.parentElement; el; el = el.parentElement) {
    el.setAttribute("data-swipeclip", "");
    clips.push(el);
    if (el === g.region) break;
  }
  live.set(g.page, { head: g.head, strip: g.entry.strip, clips, peeks: [], asked: false });
  g.head.setAttribute("data-tabhead", "");
  g.page.setAttribute("data-swiping", "drag");
  g.entry.strip.setAttribute("data-swiping", "drag");
}
function draw(g: Pick<Going, "page" | "entry" | "width" | "line" | "span">, shift: number, towards: { x: number; s: number } | null, shown = false) {
  const part = Math.min(1, Math.abs(shift) / Math.max(1, shown ? g.span : g.width * 0.6));
  g.page.style.setProperty("--swipe-x", `${shift.toFixed(1)}px`);
  /* With the next tab beside it there is nothing to fade: the one slides
     out as the other slides in. Without, the content fades as it goes. */
  g.page.style.setProperty("--swipe-o", shown ? "1" : (1 - part * 0.65).toFixed(3));
  const strip = g.entry.strip;
  strip.style.setProperty("--swipe-line-x", `${(towards ? towards.x * part : 0).toFixed(1)}px`);
  strip.style.setProperty("--swipe-line-s", (towards ? 1 + (towards.s - 1) * part : 1).toFixed(3));
}

/**
 * Draws a neighbour's panel beside the current one — to its right for a
 * finger going left — where the page has it, or can be asked for it.
 * Returns it, or null where there is none to draw.
 */
function peek(g: Going, key: string, side: "left" | "right"): HTMLElement | null {
  if (g.peeks.has(key)) return g.peeks.get(key) || null;
  const mine = live.get(g.page);
  const cur = panelOf(g.page, g.entry.value() ?? "");
  let el = cur && panelOf(g.page, key);
  if (cur && !el && mine) {
    const ask = [...g.peeks.keys(), key];
    for (const p of peekers) {
      if (!g.page.contains(p.el)) continue;
      mine.asked = true;
      p.show(ask);
    }
    el = panelOf(g.page, key);
  }
  if (!cur || !el || el === cur || !mine) {
    g.peeks.set(key, null);
    return null;
  }
  el.setAttribute("aria-hidden", "true");
  el.setAttribute("inert", "");
  el.setAttribute("data-peek", side);
  /* Where it will sit once it is the current tab — not always where the
     current one sits — is measured by laying it out there for a moment,
     before anything is drawn: in flow, with the current panel taken out,
     and whatever stands between the strip and it, which belongs to the
     tab being left (a card's foot line under its Card tab, say). Scrolling
     is put back in case the page grew shorter meanwhile. */
  const out: HTMLElement[] = [cur];
  for (let sib = el.previousElementSibling; sib && sib !== g.head; sib = sib.previousElementSibling) {
    const box = sib as HTMLElement;
    if (box.style && !box.hidden && !box.contains(g.head)) out.push(box);
  }
  const scrollers = [document.scrollingElement, ...(mine.clips as Element[])].filter(Boolean) as Element[];
  const tops = scrollers.map((sc) => sc.scrollTop);
  const was = out.map((o) => o.style.display);
  out.forEach((o) => { o.style.display = "none"; });
  const there = el.getBoundingClientRect();
  /* And where its content starts inside it. In flow, a top margin on its
     first box falls through the panel's edge; laid over the page it stays
     inside, and pushed the content of a card's Card tab 12px lower than it
     lands, so it jumped up as the swipe finished (0.772). */
  const first = el.firstElementChild;
  const inside = first ? first.getBoundingClientRect().top - there.top : 0;
  out.forEach((o, i) => { o.style.display = was[i]; });
  scrollers.forEach((sc, i) => { if (sc.scrollTop !== tops[i]) sc.scrollTop = tops[i]; });
  Object.assign(el.style, { position: "absolute", left: "0px", top: "0px", width: `${there.width}px`, pointerEvents: "none" });
  /* Then put there beside it. Both are measured where they are: the
     page's own movement, which carries both, falls out of the difference. */
  const a = el.getBoundingClientRect();
  const over = cur.getBoundingClientRect().width + PEEK_GAP;
  el.style.left = `${(there.left - a.left + (side === "right" ? over : -over)).toFixed(1)}px`;
  const drift = first ? first.getBoundingClientRect().top - a.top - inside : 0;
  el.style.top = `${(there.top - a.top - drift).toFixed(1)}px`;
  g.span = over;
  mine.peeks.push(el);
  g.peeks.set(key, el);
  return el;
}

/** The neighbour a finger dragged `d` is heading for, if there is one. */
function towardsOf(g: Going, d: number) {
  const step = (d < 0 ? 1 : -1) * (g.rtl ? -1 : 1);
  return { step, line: step > 0 ? g.line.after : g.line.before, key: tabAfter(g.entry.keys(), g.entry.value(), step) };
}

function onStart(e: TouchEvent) {
  if (going && going.axis === "x") settle(going, 0);
  going = null;
  if (e.touches.length !== 1) return;
  const target = e.target as Element | null;
  if (!target || !target.closest) return;
  const touch = e.touches[0];
  if (touch.clientX < SWIPE_EDGE || touch.clientX > window.innerWidth - SWIPE_EDGE) return;
  const found = stripFor(target);
  if (!found || found.entry.keys().length < 2) return;
  if (wantsFinger(target, found.region)) return;
  const page = swipePage(found.entry.strip) as HTMLElement | null;
  if (!page || page.querySelector(HOLDS)) return;
  /* A swipe still finishing on this page finishes now. */
  clear(page);
  let head: Element = found.entry.strip;
  while (head.parentElement && head.parentElement !== page) head = head.parentElement;
  going = {
    ...found, page, head, x: touch.clientX, y: touch.clientY, t: e.timeStamp, axis: null, from: touch.clientX,
    width: 0, rtl: false, line: { before: null, after: null }, span: 0, peeks: new Map(),
  };
}

function onMove(e: TouchEvent) {
  const g = going;
  if (!g) return;
  if (e.touches.length !== 1) {
    going = null;
    if (g.axis === "x") settle(g, 0);
    return;
  }
  const touch = e.touches[0];
  if (!g.axis) {
    g.axis = swipeAxis(touch.clientX - g.x, touch.clientY - g.y);
    /* Up or down is the page scrolling: it stays that. */
    if (g.axis === "y") going = null;
    if (g.axis !== "x") return;
    /* Sideways: the page is the finger's from here. Which page is looked
       up again: finishing an earlier swipe at the touch (see onStart) may
       have had the screen draw its strip afresh. */
    const target = e.target as Element | null;
    const found = target ? stripFor(target) : null;
    const page = found ? (swipePage(found.entry.strip) as HTMLElement | null) : null;
    if (!found || !page) {
      going = null;
      return;
    }
    g.entry = found.entry;
    g.region = found.region;
    g.page = page;
    g.head = found.entry.strip;
    while (g.head.parentElement && g.head.parentElement !== page) g.head = g.head.parentElement;
    g.from = touch.clientX;
    g.width = g.region.getBoundingClientRect().width || window.innerWidth;
    g.span = g.width;
    g.peeks = new Map();
    g.rtl = getComputedStyle(g.entry.strip).direction === "rtl";
    g.line = linesFor(g.entry);
    take(g);
  }
  /* The finger has the page, so the page does not scroll under it too. */
  if (e.cancelable) e.preventDefault();
  const d = touch.clientX - g.from;
  const to = towardsOf(g, d);
  const beside = to.key && d !== 0 && !still() ? peek(g, to.key, d < 0 ? "right" : "left") : null;
  draw(g, swipeShift(d, !!to.key), to.key ? to.line : null, !!beside);
}

function onEnd(e: TouchEvent) {
  const g = going;
  going = null;
  if (!g || g.axis !== "x") return;
  const touch = e.changedTouches[0];
  settle(g, touch ? touch.clientX - g.x : 0, e.timeStamp - g.t);
}

/*
 * The finger has gone. Far enough, or fast enough, and the tab changes:
 * the old content carries on out, the tab is changed, and the new comes
 * in from the other side. Otherwise everything goes back where it was.
 */
function settle(g: Going, dx: number, ms = 0) {
  const { page } = g;
  const strip = g.entry.strip;
  const step = swipeStep(dx, 0, ms, g.rtl, swipeFar(g.width));
  const next = tabAfter(g.entry.keys(), g.entry.value(), step);
  if (!next) {
    page.setAttribute("data-swiping", "move");
    strip.setAttribute("data-swiping", "move");
    draw(g, 0, null);
    later(page, 240, () => clear(page));
    return;
  }
  const mine = live.get(page);
  if (still() || !mine) {
    clear(page);
    g.entry.go(next);
    return;
  }
  const way = dx < 0 ? -1 : 1;
  const line = step > 0 ? g.line.after : g.line.before;
  mine.owed = () => g.entry.go(next);
  const beside = g.peeks.get(next);
  if (beside) {
    /* The next tab is beside the current one: carry on until it is where
       the current one was, then make it current. The tab is changed and
       the marks taken off in one go, with nothing drawn between, so the
       content that has come in is the content that stays. */
    page.setAttribute("data-swiping", "move");
    strip.setAttribute("data-swiping", "move");
    draw(g, way * g.span, line, true);
    later(page, 230, () => {
      delete mine.owed;
      page.setAttribute("data-swiping", "drag");
      g.entry.go(next);
      clear(page);
    });
    return;
  }
  page.setAttribute("data-swiping", "move");
  strip.setAttribute("data-swiping", "move");
  draw(g, way * g.width * 0.6, line);
  later(page, 130, () => {
    /* Out of sight: change the tab, and stand the new content just off
       the other side, ready to come in. */
    page.setAttribute("data-swiping", "drag");
    draw(g, -way * g.width * 0.3, null);
    page.style.setProperty("--swipe-o", "0");
    strip.removeAttribute("data-swiping");
    strip.style.removeProperty("--swipe-line-x");
    strip.style.removeProperty("--swipe-line-s");
    delete mine.owed;
    g.entry.go(next);
    later(page, 30, () => {
      page.setAttribute("data-swiping", "move");
      page.style.setProperty("--swipe-x", "0px");
      page.style.setProperty("--swipe-o", "1");
      later(page, 260, () => clear(page));
    });
  });
}

/**
 * Lets a tab strip be changed by swiping across its page. Returns what
 * stops it. The getters are read at the moment of the swipe, so the
 * caller can hand over its latest tabs without registering again.
 */
export function swipeTabs(strip: HTMLElement, keys: () => string[], value: () => string | undefined, go: (key: string) => void): () => void {
  const entry: Entry = { strip, keys, value, go };
  strips.add(entry);
  if (typeof document !== "undefined" && listening !== document) {
    listening = document;
    document.addEventListener("touchstart", onStart, { passive: true });
    /* Not passive: a finger that has the page must be able to keep it from scrolling. */
    document.addEventListener("touchmove", onMove, { passive: false });
    document.addEventListener("touchend", onEnd, { passive: true });
    document.addEventListener("touchcancel", () => {
      const g = going;
      going = null;
      if (g && g.axis === "x") settle(g, 0);
    }, { passive: true });
  }
  return () => {
    strips.delete(entry);
    /* A strip taken off the page mid-drag lets go of it. A finger that
       has only touched down is left to find the strip drawn in its place
       (see onMove): a screen may draw its tabs afresh when the tab changes. */
    if (going && going.entry === entry && going.axis === "x") {
      const mine = live.get(going.page);
      if (mine) delete mine.owed;
      clear(going.page);
      going = null;
    }
  };
}
