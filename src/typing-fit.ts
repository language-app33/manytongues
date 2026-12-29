/*
 * A question with a box to type in, fitted to the room above the phone's
 * keyboard (0.897).
 *
 * Android shrinks the window when its keyboard opens and an iPhone lays the
 * keyboard over it; either way the bar of buttons is pinned above the
 * keyboard, and the box could end up behind it. A fixed "compact" layout
 * was the earlier answer. It only ever applied on an iPhone, made
 * everything small even with room to spare, and was still too tall for a
 * very small phone.
 *
 * So the room is measured instead, and the question gives up only what it
 * has to, in this order (the owner's 1a and 2a):
 *
 *   1. the empty space between things closes;
 *   2. the line above the buttons ("Can't listen right now") becomes an
 *      icon beside them;
 *   3. type, buttons and the box itself get smaller.
 *
 * What is given up is written on the app's root as two numbers from 0 to 1,
 * --fit-gap and --fit-size, and a data-fit attribute; index.css says what
 * each one does. Attributes and not state, because it is found by trying:
 * lay it out, measure, try again, all before anything is painted.
 *
 * Where even the smallest is too tall — a long sentence on a very small
 * phone — the box is scrolled to just above the buttons.
 */
import { useCallback, useLayoutEffect } from "react";
import type { RefObject } from "react";

/** What a question gives up: 0 nothing, 1 all it can. */
export interface Fit {
  gap: number;
  icon: boolean;
  size: number;
}

/** The air kept between the box and the bar of buttons. */
const CLEAR = 8;

/* The least of one thing that will do, given that all of it does. Seven
   halvings is finer than a pixel on anything here. */
export function least(ok: (x: number) => boolean): number {
  let no = 0;
  let yes = 1;
  for (let i = 0; i < 7; i++) {
    const mid = (no + yes) / 2;
    if (ok(mid)) yes = mid;
    else no = mid;
  }
  return yes;
}

/**
 * The least a question can give up and still fit. `fits` lays one out and
 * says whether the box is clear; `hasLine` is whether there is a line above
 * the buttons to make an icon of. Nothing fitting gives the smallest.
 */
export function leastFit(fits: (f: Fit) => boolean, hasLine: boolean): Fit {
  if (fits({ gap: 0, icon: false, size: 0 })) return { gap: 0, icon: false, size: 0 };
  for (const icon of hasLine ? [false, true] : [false]) {
    if (fits({ gap: 1, icon, size: 0 })) {
      return { gap: least((gap) => fits({ gap, icon, size: 0 })), icon, size: 0 };
    }
  }
  const all = { gap: 1, icon: hasLine, size: 1 };
  if (!fits(all)) return all;
  return { ...all, size: least((size) => fits({ ...all, size })) };
}

export function wear(root: HTMLElement, f: Fit | null): void {
  if (!f || (!f.gap && !f.icon && !f.size)) {
    root.removeAttribute("data-fit");
    root.style.removeProperty("--fit-gap");
    root.style.removeProperty("--fit-size");
    return;
  }
  root.setAttribute("data-fit", f.icon ? "icon" : "line");
  root.style.setProperty("--fit-gap", String(f.gap));
  root.style.setProperty("--fit-size", String(f.size));
}

/**
 * Keep the box in `box` clear of the buttons for as long as `on`. Not tied
 * to the box having the focus: pressing Check takes the focus away before
 * the press lands, and a layout that sprang back then would move the button
 * from under the finger. The keyboard going gives the room back, and that
 * is what undoes it.
 *
 * `again` is anything else that changes the room: the question, and how far
 * the bar has been lifted.
 */
export function useTypingFit(box: RefObject<HTMLElement | null>, on: boolean, again: string): void {
  const refit = useCallback(() => {
    const el = box.current;
    const root = el && (el.closest(".at") as HTMLElement | null);
    const foot = root && (root.querySelector(".at-foot") as HTMLElement | null);
    /* No height is a question not on show: a timed session paused. */
    if (!el || !root || !foot || !foot.offsetHeight) return;
    const vv = window.visualViewport;
    /* How far the box runs past the buttons with the page at its top. On an
       iPhone the part of the page on show can itself have moved down. */
    const over = () =>
      el.getBoundingClientRect().bottom + window.scrollY + CLEAR -
      (foot.getBoundingClientRect().top - (vv ? vv.offsetTop : 0));
    const fits = (f: Fit) => {
      wear(root, f);
      return over() <= 0;
    };
    wear(root, leastFit(fits, !!foot.querySelector(".at-footextra")));
    const past = over();
    if (past > 0 && document.activeElement === el) window.scrollTo(0, past);
  }, [box]);

  useLayoutEffect(() => {
    if (!on) return undefined;
    const el = box.current;
    const root = el && (el.closest(".at") as HTMLElement | null);
    refit();
    const vv = window.visualViewport;
    window.addEventListener("resize", refit);
    if (vv) vv.addEventListener("resize", refit);
    /* The question changing height by itself: a hint opened, a picture or a
       typeface arriving. In a frame of its own, since fitting changes the
       very thing being watched; the second look finds the same answer and
       it stops there. */
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(refit);
    };
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(later);
    const card = el && el.closest(".at-exercise");
    if (watch && card) watch.observe(card);
    return () => {
      window.removeEventListener("resize", refit);
      if (vv) vv.removeEventListener("resize", refit);
      cancelAnimationFrame(frame);
      if (watch) watch.disconnect();
      if (root) wear(root, null);
    };
  }, [box, on, again, refit]);
}
