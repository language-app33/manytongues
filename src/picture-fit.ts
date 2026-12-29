/*
 * The four pictures of "Listen, then choose the picture", as large as the
 * screen has room for (0.899).
 *
 * They used to be held to a third of the screen, and never more than 240px
 * for all four, whatever was left empty under them. Now the room between
 * the Play button and the bar at the foot is measured and the pictures fill
 * it. What is above them is never the same height twice — a slower
 * recording, an instruction on two lines — and the bar is pinned over the
 * page, so a share of the screen's height could only ever be a guess that
 * is too small on one phone and under the buttons on the next.
 *
 * Two to a row, or all four in one row where that makes each larger, which
 * is a phone on its side. On a short screen the empty gaps above them close
 * first, by the same --fit-gap a typed question uses (typing-fit.ts).
 *
 * Once answered they shrink as they always have, by index.css alone, and
 * nothing here moves again until the next question.
 */
import { useCallback, useLayoutEffect } from "react";
import type { RefObject } from "react";
import { least, wear } from "./typing-fit.ts";

/** The air between two pictures. The same as .at-picchoices' gap. */
const GAP = 10;
/** The air kept above the bar, which a chosen picture's outline is drawn in. */
const CLEAR = 12;
/** No larger than this, on a tablet or a computer. */
const LARGEST = 275;
/** No smaller: past this the page scrolls instead. */
const SMALLEST = 72;
/** A picture this large needs nothing above it to close up. */
const PLENTY = 160;

export interface PictureGrid {
  cols: 2 | 4;
  /** One picture's side. */
  tile: number;
  /** The whole grid's width. */
  width: number;
}

/** Four square pictures, as large as they go in `width` by `height`. */
export function pictureGrid(width: number, height: number): PictureGrid {
  const square = Math.min((width - GAP) / 2, (height - GAP) / 2);
  const row = Math.min((width - 3 * GAP) / 4, height);
  const cols = row > square ? 4 : 2;
  const across = (width - (cols - 1) * GAP) / cols;
  const tile = Math.floor(Math.min(across, Math.max(SMALLEST, Math.min(LARGEST, Math.max(square, row)))));
  return { cols, tile, width: cols * tile + (cols - 1) * GAP };
}

/**
 * Keep the pictures in `grid` as large as fits, until `settled`. `question`
 * is whatever tells one question's pictures from the next's.
 */
export function usePictureFit(grid: RefObject<HTMLElement | null>, settled: boolean, question: string): void {
  const refit = useCallback(() => {
    const el = grid.current;
    const root = el && (el.closest(".at") as HTMLElement | null);
    const foot = root && (root.querySelector(".at-foot") as HTMLElement | null);
    const holder = el && el.parentElement;
    /* No height is a question not on show: a timed session paused. */
    if (!el || !root || !holder || !foot || !foot.offsetHeight || !holder.clientWidth) return;
    const card = el.closest(".at-exercise") || el;
    const best = (gap: number) => {
      wear(root, { gap, icon: false, size: 0 });
      const box = el.getBoundingClientRect();
      const under = card.getBoundingClientRect().bottom - box.bottom;
      const vv = window.visualViewport;
      const bar = foot.getBoundingClientRect().top - (vv ? vv.offsetTop : 0);
      return pictureGrid(holder.clientWidth, bar - CLEAR - under - (box.top + window.scrollY));
    };
    const want = Math.min(PLENTY, pictureGrid(holder.clientWidth, Infinity).tile);
    const enough = (gap: number) => best(gap).tile >= want;
    const got = best(enough(0) ? 0 : enough(1) ? least(enough) : 1);
    el.style.setProperty("--pic-cols", String(got.cols));
    el.style.setProperty("--pic-width", `${got.width}px`);
  }, [grid]);

  /* The gaps stay closed once answered, so nothing jumps under the verdict,
     and open again when the question goes. */
  useLayoutEffect(() => {
    const root = grid.current && (grid.current.closest(".at") as HTMLElement | null);
    return () => {
      if (root) wear(root, null);
    };
  }, [grid, question]);

  useLayoutEffect(() => {
    if (settled) return undefined;
    refit();
    const vv = window.visualViewport;
    window.addEventListener("resize", refit);
    if (vv) vv.addEventListener("resize", refit);
    /* What is above the pictures, or the bar, changing height by itself: a
       typeface arriving, a line above the buttons coming or going. In a
       frame of its own, as in typing-fit.ts. */
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(refit);
    };
    const el = grid.current;
    const watch = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(later);
    const card = el && el.closest(".at-exercise");
    const foot = el && el.closest(".at")?.querySelector(".at-foot");
    if (watch && card) watch.observe(card);
    if (watch && foot) watch.observe(foot);
    return () => {
      window.removeEventListener("resize", refit);
      if (vv) vv.removeEventListener("resize", refit);
      cancelAnimationFrame(frame);
      if (watch) watch.disconnect();
    };
  }, [grid, settled, question, refit]);
}
