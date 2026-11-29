/*
 * The phone's back swipe, inside the app (0.766).
 *
 * The app never adds to the browser's history: every screen, sheet and menu
 * is drawn over the page, and the address only ever changes in place. So on
 * an Android phone, where a back swipe is the browser's Back, there was
 * nothing to go back to and the swipe closed the app from anywhere.
 *
 * Now anything that can be backed out of says so while it is up — a layer —
 * and while there is at least one, the app keeps a single extra entry in
 * the history: the guard. A back swipe spends the guard; the app hears it
 * (popstate) and backs out of the top layer exactly as that layer's own
 * Back or ✕ would, then puts a guard back if anything is still up. With
 * nothing up — Home, nothing open — there is no guard, and the swipe closes
 * the app as every Android app does on its first screen. Decided by the
 * owner: from another tab of the bar at the foot, back goes to its first
 * tab (1a); on Home it closes the app (2a); in a practice session it asks
 * "Leave this session?", as the ✕ does (3a); and a screen with changes not
 * yet saved does whatever its own ✕ does (4a), asking where that asks.
 *
 * Layers are ordered by level, then by when they were first drawn:
 *   0  a tab of the bar at the foot other than its first
 *   1  a practice session (the question, or the summary after it)
 *   2  anything laid over the page: a screen, a confirmation, a sheet, a menu
 * Only the top one answers. The order of drawing is taken while rendering,
 * which React does parent first, rather than from effects, which it runs
 * child first, so a screen drawn together with one inside it is still under
 * it.
 *
 * The guard's address is kept in step with the page's: if the app changed
 * the address in place while the guard was current, the entry under it is
 * given the same address once the guard is spent, so a reload later lands
 * where the app last said it was.
 */

export const LEVEL_TAB = 0;
export const LEVEL_SESSION = 1;
export const LEVEL_OVER = 2;

type Layer = { level: number; seq: number; back: () => void };

type Win = {
  history: History;
  location: Location;
  addEventListener: (type: "popstate", fn: () => void) => void;
  setTimeout: (fn: () => void, ms: number) => unknown;
};

const GUARD = { manytonguesBack: true };

export function makeBackStack(win: Win, settle = 30) {
  const layers: Layer[] = [];
  let seq = 0;
  let guarded = false;
  /* A history.back() of our own, taking the guard down, is on its way. */
  let dropping = false;
  let pending = false;
  let listening = false;
  let href = "";

  const top = () =>
    layers.reduce<Layer | null>((a, l) => (!a || l.level > a.level || (l.level === a.level && l.seq > a.seq) ? l : a), null);

  const sync = () => {
    pending = false;
    if (dropping) return;
    if (layers.length && !guarded) {
      win.history.pushState(GUARD, "", win.location.href);
      guarded = true;
    } else if (!layers.length && guarded) {
      href = win.location.href;
      dropping = true;
      win.history.back();
    }
    if (guarded) href = win.location.href;
  };
  /* Settled a moment later rather than at once: one layer closing and
     another opening in the same tap should not take the guard down and put
     it back. */
  const later = () => {
    if (pending) return;
    pending = true;
    win.setTimeout(sync, settle);
  };

  const onPop = () => {
    const was = href;
    if (dropping) {
      dropping = false;
      guarded = false;
      if (was && was !== win.location.href) win.history.replaceState(win.history.state, "", was);
      later();
      return;
    }
    /* Not ours: the guard was not up, so the swipe is the browser's. */
    if (!guarded) return;
    guarded = false;
    if (was && was !== win.location.href) win.history.replaceState(win.history.state, "", was);
    const t = top();
    if (t) t.back();
    later();
  };

  const listen = () => {
    if (listening) return;
    listening = true;
    win.addEventListener("popstate", onPop);
  };

  return {
    /** A place in the order, taken once while the layer is first drawn. */
    nextSeq: () => ++seq,
    /** Up while the returned function has not been called. */
    add(level: number, at: number, back: () => void) {
      listen();
      const l: Layer = { level, seq: at, back };
      layers.push(l);
      later();
      return () => {
        const i = layers.indexOf(l);
        if (i >= 0) layers.splice(i, 1);
        later();
      };
    },
    /** For tests: what is up, and whether the guard is. */
    state: () => ({ layers: layers.length, guarded, dropping }),
  };
}

const NO_WINDOW = typeof window === "undefined";
export const BACK = NO_WINDOW
  ? null
  : makeBackStack(window as unknown as Win);
