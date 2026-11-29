// @ts-check
/*
 * Swiping between a page's tabs (0.761).
 *
 * The decisions are held still as numbers: when a finger is going
 * sideways, when a sideways finger has gone far or fast enough, and which
 * tab that lands on. Then the page: which box a strip's swipe covers, what
 * keeps the finger for itself, and a swipe played through on a page in
 * jsdom, which lays nothing out — so only the choosing is checked here.
 * The real phone-sized browser run is in the release notes.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { swipeAxis, swipeStep, tabAfter, swipeRegion, wantsFinger, swipeTabs, SWIPE_DISTANCE } from "../src/tab-swipe.ts";

test("a finger is going sideways only when it is clearly sideways", () => {
  assert.equal(swipeAxis(4, 3), null, "too soon to tell");
  assert.equal(swipeAxis(30, 5), "x");
  assert.equal(swipeAxis(-30, 5), "x");
  assert.equal(swipeAxis(20, 18), "y", "a diagonal is a scroll");
  assert.equal(swipeAxis(2, 40), "y");
});

test("a swipe changes tab when it goes far enough, or is a quick flick", () => {
  assert.equal(swipeStep(-SWIPE_DISTANCE, 0, 1000), 1, "left brings in the next");
  assert.equal(swipeStep(SWIPE_DISTANCE, 0, 1000), -1, "right brings back the one before");
  assert.equal(swipeStep(-40, 0, 1000), 0, "a slow short drag is nothing");
  assert.equal(swipeStep(-40, 0, 60), 1, "a short quick flick counts");
  assert.equal(swipeStep(-20, 0, 10), 0, "a twitch does not");
  assert.equal(swipeStep(-100, 90, 200), 0, "a slanting one is a scroll");
});

test("where the strip reads right to left, left goes back", () => {
  assert.equal(swipeStep(-80, 0, 200, true), -1);
  assert.equal(swipeStep(80, 0, 200, true), 1);
});

test("the step lands on a neighbour, and stops at the ends", () => {
  const keys = ["a", "b", "c"];
  assert.equal(tabAfter(keys, "a", 1), "b");
  assert.equal(tabAfter(keys, "b", -1), "a");
  assert.equal(tabAfter(keys, "c", 1), null);
  assert.equal(tabAfter(keys, "a", -1), null);
  assert.equal(tabAfter(keys, "a", 0), null);
  assert.equal(tabAfter(keys, "gone", 1), null);
});

/** @param {string} body */
const page = (body) => new JSDOM(`<!doctype html><body>${body}</body>`).window;

test("a strip's page is the first box round it that holds something else, and what holds only that", () => {
  const win = page(`
    <header>Bar</header>
    <div id="screen"><div id="scroller"><main id="page">
      <h1>Module</h1>
      <div class="sticky"><div id="strip" role="tablist"></div></div>
      <div role="tabpanel">…</div>
    </main></div></div>`);
  const strip = /** @type {Element} */ (win.document.getElementById("strip"));
  assert.equal(swipeRegion(strip)?.id, "screen", "out to the screen round the page, the bar left out");
});

test("typing and opted-out boxes keep the finger", () => {
  const win = page(`
    <section id="region">
      <input id="box">
      <div contenteditable="true"><span id="typed">x</span></div>
      <div data-noswipe><span id="mine">x</span></div>
      <p id="plain">Just text</p>
    </section>`);
  const region = /** @type {Element} */ (win.document.getElementById("region"));
  const at = (/** @type {string} */ id) => /** @type {Element} */ (win.document.getElementById(id));
  assert.equal(wantsFinger(at("box"), region), true);
  assert.equal(wantsFinger(at("typed"), region), true);
  /* jsdom reads no touch-action and lays nothing out to scroll: the
     dragged box and a wide table are checked in the browser run. */
  assert.equal(wantsFinger(at("mine"), region), true);
  assert.equal(wantsFinger(at("plain"), region), false);
});

test("a swipe across the page moves the tab; one in a sheet over it does not", () => {
  const win = page(`
    <main>
      <div id="strip" role="tablist"></div>
      <div role="tabpanel"><p id="text">Some cards</p><input id="search"></div>
    </main>
    <div role="dialog" aria-modal="true"><p id="sheet">A sheet</p><p>more</p></div>`);
  const g = /** @type {any} */ (globalThis);
  const saved = { document: g.document, window: g.window, getComputedStyle: g.getComputedStyle };
  g.document = win.document;
  g.window = win;
  g.getComputedStyle = win.getComputedStyle.bind(win);
  Object.defineProperty(win, "innerWidth", { value: 390 });
  try {
    let value = "cards";
    /** @type {string[]} */
    const went = [];
    const strip = /** @type {HTMLElement} */ (win.document.getElementById("strip"));
    const stop = swipeTabs(strip, () => ["modules", "cards", "sets"], () => value, (k) => { went.push(k); value = k; });
    /** @param {string} id @param {number} x0 @param {number} x1 */
    const swipe = (id, x0, x1, y = 300) => {
      const target = /** @type {Element} */ (win.document.getElementById(id));
      /** @param {string} type @param {any[]} touches @param {any[]} changed */
      const fire = (type, touches, changed) => {
        const e = new win.Event(type, { bubbles: true });
        Object.defineProperty(e, "touches", { value: touches });
        Object.defineProperty(e, "changedTouches", { value: changed });
        target.dispatchEvent(e);
      };
      const t0 = { clientX: x0, clientY: y };
      const t1 = { clientX: (x0 + x1) / 2, clientY: y };
      const t2 = { clientX: x1, clientY: y };
      fire("touchstart", [t0], [t0]);
      fire("touchmove", [t1], [t1]);
      fire("touchend", [], [t2]);
    };
    swipe("text", 300, 100);
    assert.deepEqual(went, ["sets"], "left: the next tab");
    swipe("text", 300, 100);
    assert.deepEqual(went, ["sets"], "the last tab stays the last");
    swipe("text", 100, 300);
    swipe("text", 100, 300);
    assert.deepEqual(went, ["sets", "cards", "modules"], "right: back, one at a time");
    swipe("search", 100, 300);
    swipe("sheet", 300, 100);
    swipe("text", 5, 300);
    assert.deepEqual(went, ["sets", "cards", "modules"], "not from a box, a sheet, or the screen's edge");
    stop();
    swipe("text", 300, 100);
    assert.equal(went.length, 3, "a strip gone from the page is not swiped");
  } finally {
    Object.assign(g, saved);
  }
});
