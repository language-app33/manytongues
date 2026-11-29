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
import { swipeAxis, swipeStep, swipeFar, swipeShift, tabAfter, swipePage, swipeRegion, wantsFinger, swipeTabs, tabPeeker, panelOf, SWIPE_DISTANCE } from "../src/tab-swipe.ts";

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

test("a dragged page has to be let go a quarter of the way across, within reason", () => {
  assert.equal(swipeFar(390), 97.5);
  assert.equal(swipeFar(200), SWIPE_DISTANCE, "never a nudge");
  assert.equal(swipeFar(1200), 140, "never a long reach");
  assert.equal(swipeStep(-80, 0, 1000, false, swipeFar(390)), 0, "short of it: back where it was");
  assert.equal(swipeStep(-100, 0, 1000, false, swipeFar(390)), 1);
  assert.equal(swipeStep(-50, 0, 80, false, swipeFar(390)), 1, "a flick still counts");
});

test("the page goes with the finger, and only gives a little where there is no tab that way", () => {
  assert.equal(swipeShift(-120, true), -120);
  assert.equal(swipeShift(-120, false), -30);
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
  assert.equal(swipePage(strip)?.id, "page", "what moves is what holds the strip and its content");
  assert.equal(swipeRegion(strip)?.id, "screen", "a swipe starts anywhere out to the screen round it, the bar left out");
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

test("a swipe across the page moves the tab; one in a sheet over it does not", async () => {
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
    const swipe = async (id, x0, x1, y = 300) => {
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
      fire("touchmove", [t2], [t2]);
      fire("touchend", [], [t2]);
      /* The old content leaves before the tab changes, and the new comes in after. */
      await new Promise((r) => setTimeout(r, 500));
    };
    const main = /** @type {HTMLElement} */ (win.document.querySelector("main"));
    const hold = /** @type {Element} */ (win.document.getElementById("text"));
    /** @param {string} type @param {number} x */
    const touch = (type, x) => {
      const e = new win.Event(type, { bubbles: true, cancelable: true });
      const t = { clientX: x, clientY: 300 };
      Object.defineProperty(e, "touches", { value: type === "touchend" ? [] : [t] });
      Object.defineProperty(e, "changedTouches", { value: [t] });
      hold.dispatchEvent(e);
      return e;
    };
    touch("touchstart", 300);
    touch("touchmove", 280);
    const moved = touch("touchmove", 276);
    assert.equal(main.getAttribute("data-swiping"), "drag", "the page is the finger's");
    assert.equal(main.style.getPropertyValue("--swipe-x"), "-4.0px", "and has gone as far as the finger since it turned sideways");
    assert.equal(moved.defaultPrevented, true, "and does not scroll under it");
    touch("touchend", 276);
    assert.equal(main.getAttribute("data-swiping"), "move", "let go short: on its way back");
    assert.equal(main.style.getPropertyValue("--swipe-x"), "0.0px");
    await new Promise((r) => setTimeout(r, 300));
    assert.equal(main.hasAttribute("data-swiping"), false, "and nothing is left on the page");
    assert.deepEqual(went, [], "the tab did not change");
    await swipe("text", 300, 100);
    assert.deepEqual(went, ["sets"], "left: the next tab");
    await swipe("text", 300, 100);
    assert.deepEqual(went, ["sets"], "the last tab stays the last");
    await swipe("text", 100, 300);
    await swipe("text", 100, 300);
    assert.deepEqual(went, ["sets", "cards", "modules"], "right: back, one at a time");
    await swipe("search", 100, 300);
    await swipe("sheet", 300, 100);
    await swipe("text", 5, 300);
    assert.deepEqual(went, ["sets", "cards", "modules"], "not from a box, a sheet, or the screen's edge");
    stop();
    await swipe("text", 300, 100);
    assert.equal(went.length, 3, "a strip gone from the page is not swiped");
  } finally {
    Object.assign(g, saved);
  }
});

test("a tab's panel is its own, not one of the same name inside another panel", () => {
  const win = page(`
    <main id="page">
      <div role="tablist"></div>
      <div role="tabpanel" data-tab="cards" id="outer"><div role="tabpanel" data-tab="all" id="inner"></div></div>
      <div role="tabpanel" data-tab="all" id="mine" hidden></div>
    </main>`);
  const main = /** @type {Element} */ (win.document.getElementById("page"));
  assert.equal(panelOf(main, "cards")?.id, "outer");
  assert.equal(panelOf(main, "all")?.id, "mine");
  assert.equal(panelOf(main, "none"), null);
});

test("the tab swiped towards is drawn beside the current one, and is the one that stays (0.765)", async () => {
  const win = page(`
    <main>
      <div id="strip" role="tablist"></div>
      <div id="panels"><div role="tabpanel" data-tab="cards"><p>Some cards</p></div></div>
      <p id="text">Under the panels, where the finger stays put while panels come and go.</p>
    </main>`);
  const g = /** @type {any} */ (globalThis);
  const saved = { document: g.document, window: g.window, getComputedStyle: g.getComputedStyle, matchMedia: g.matchMedia };
  g.document = win.document;
  g.window = win;
  g.getComputedStyle = win.getComputedStyle.bind(win);
  g.matchMedia = () => ({ matches: false });
  Object.defineProperty(win, "innerWidth", { value: 390 });
  try {
    let value = "cards";
    /** @type {string[]} */
    const went = [];
    /** @type {string[][]} */
    const asked = [];
    const box = /** @type {HTMLElement} */ (win.document.getElementById("panels"));
    /* What TabPanels does when asked: draws the tabs asked for, hidden, beside the current one. */
    const stopPeek = tabPeeker(box, (keys) => {
      asked.push(keys);
      /* Keyed, as React keeps them: a tab still asked for keeps its panel. */
      for (const el of Array.from(box.querySelectorAll("[data-tab]"))) {
        const k = el.getAttribute("data-tab") || "";
        if (k !== value && !keys.includes(k)) el.remove();
      }
      for (const k of keys) {
        if (box.querySelector(`[data-tab="${k}"]`)) continue;
        const el = win.document.createElement("div");
        el.setAttribute("role", "tabpanel");
        el.setAttribute("data-tab", k);
        el.hidden = true;
        el.textContent = `the ${k} tab`;
        box.appendChild(el);
      }
    });
    const strip = /** @type {HTMLElement} */ (win.document.getElementById("strip"));
    const stop = swipeTabs(strip, () => ["modules", "cards", "sets"], () => value, (k) => {
      went.push(k);
      value = k;
      /* The panel that came in becomes the current one. */
      for (const el of Array.from(box.querySelectorAll("[data-tab]"))) /** @type {HTMLElement} */ (el).hidden = el.getAttribute("data-tab") !== k;
    });
    const hold = /** @type {Element} */ (win.document.getElementById("text"));
    /** @param {string} type @param {number} x */
    const touch = (type, x) => {
      const e = new win.Event(type, { bubbles: true, cancelable: true });
      const t = { clientX: x, clientY: 300 };
      Object.defineProperty(e, "touches", { value: type === "touchend" ? [] : [t] });
      Object.defineProperty(e, "changedTouches", { value: [t] });
      hold.dispatchEvent(e);
    };
    const peeked = () => Array.from(win.document.querySelectorAll("[data-peek]")).map((el) => `${el.getAttribute("data-tab")}:${el.getAttribute("data-peek")}`);

    touch("touchstart", 300);
    touch("touchmove", 280);
    touch("touchmove", 250);
    assert.deepEqual(asked, [["sets"]], "going left asks for the next tab");
    assert.deepEqual(peeked(), ["sets:right"], "and draws it to the right");
    const sets = /** @type {HTMLElement} */ (box.querySelector('[data-tab="sets"]'));
    assert.equal(sets.hasAttribute("inert"), true, "out of reach while it is only a preview");
    assert.equal(sets.style.position, "absolute", "beside the current one, not under it");
    touch("touchmove", 320);
    assert.deepEqual(peeked(), ["sets:right", "modules:left"], "turning back draws the one before, on the left");
    assert.deepEqual(asked.at(-1), ["sets", "modules"]);
    touch("touchmove", 120);
    touch("touchend", 120);
    await new Promise((r) => setTimeout(r, 500));
    assert.deepEqual(went, ["sets"], "let go far enough: the tab changes");
    assert.equal(box.querySelector('[data-tab="sets"]'), sets, "to the very panel that slid in");
    assert.equal(sets.hidden, false);
    assert.deepEqual(peeked(), [], "nothing is left marked");
    assert.equal(sets.hasAttribute("inert"), false, "and it is an ordinary panel again");
    assert.equal(sets.getAttribute("style") || "", "");
    assert.deepEqual(asked.at(-1), [], "the previews are let go");

    /* Short enough not to count even as a flick: jsdom's clock makes every swipe here quick. */
    touch("touchstart", 100);
    touch("touchmove", 115);
    touch("touchmove", 125);
    assert.deepEqual(peeked(), ["cards:left"]);
    touch("touchend", 125);
    await new Promise((r) => setTimeout(r, 400));
    assert.deepEqual(went, ["sets"], "let go short: the tab stays");
    assert.deepEqual(peeked(), [], "and the preview goes");
    stop();
    stopPeek();
  } finally {
    Object.assign(g, saved);
  }
});
