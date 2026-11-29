// @ts-check
/*
 * The phone's back swipe, inside the app (0.766).
 *
 * The stack is played through on a jsdom page's own history: a back swipe
 * is history.back(), which is all a back swipe is to the page. What a
 * swipe does in the app — closes a screen, asks to leave a session, goes
 * back to Home — is each layer's own Back, so only the choosing and the
 * guard are checked here. The run on an emulated phone is in the release
 * notes.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { JSDOM } from "jsdom";
import { makeBackStack, LEVEL_TAB, LEVEL_SESSION, LEVEL_OVER } from "../src/back-swipe.ts";

const wait = (ms = 60) => new Promise((r) => setTimeout(r, ms));
const page = () => {
  const dom = new JSDOM("<!doctype html><p>app</p>", { url: "https://app.test/acme" });
  const win = /** @type {any} */ (dom.window);
  return { win, stack: makeBackStack(win, 5) };
};
const swipe = async (/** @type {any} */ win) => {
  win.history.back();
  await wait();
};

test("with nothing up there is no guard, so a back swipe leaves the app", async () => {
  const { win, stack } = page();
  await wait();
  assert.equal(win.history.length, 1);
  assert.equal(stack.state().guarded, false);
});

test("a back swipe backs out of the top layer only, then the next", async () => {
  const { win, stack } = page();
  /** @type {string[]} */
  const done = [];
  /** @type {(() => void)[]} */
  const off = [];
  const layer = (/** @type {string} */ name, /** @type {number} */ level) => {
    const at = stack.nextSeq();
    const remove = stack.add(level, at, () => {
      done.push(name);
      remove();
    });
    off.push(remove);
  };
  layer("tab", LEVEL_TAB);
  layer("screen", LEVEL_OVER);
  layer("card", LEVEL_OVER);
  await wait();
  assert.equal(win.history.length, 2, "one guard, however many layers");

  await swipe(win);
  assert.deepEqual(done, ["card"]);
  assert.equal(stack.state().guarded, true, "put back while anything is up");
  await swipe(win);
  await swipe(win);
  assert.deepEqual(done, ["card", "screen", "tab"]);
  await wait();
  assert.equal(stack.state().guarded, false, "nothing up: the next swipe is the phone's");
});

test("a session sits over the tabs and under anything laid over it", async () => {
  const { win, stack } = page();
  /** @type {string[]} */
  const done = [];
  /* Added out of order, as effects run child first. */
  const over = stack.nextSeq();
  stack.add(LEVEL_SESSION, stack.nextSeq(), () => done.push("session"));
  stack.add(LEVEL_TAB, stack.nextSeq(), () => done.push("tab"));
  const removeOver = stack.add(LEVEL_OVER, over, () => {
    done.push("leave?");
    removeOver();
  });
  await wait();
  await swipe(win);
  await swipe(win);
  assert.deepEqual(done, ["leave?", "session"]);
});

test("a layer drawn first is under one drawn after it, whatever order they are added in", async () => {
  const { win, stack } = page();
  /** @type {string[]} */
  const done = [];
  const parent = stack.nextSeq();
  const child = stack.nextSeq();
  stack.add(LEVEL_OVER, child, () => done.push("child"));
  stack.add(LEVEL_OVER, parent, () => done.push("parent"));
  await wait();
  await swipe(win);
  assert.deepEqual(done, ["child"]);
});

test("closing the last layer by its own button takes the guard down, keeping the address", async () => {
  const { win, stack } = page();
  const remove = stack.add(LEVEL_OVER, stack.nextSeq(), () => {});
  await wait();
  assert.equal(win.history.length, 2);
  win.history.replaceState(null, "", "/acme-renamed");
  remove();
  await wait(120);
  assert.equal(stack.state().guarded, false);
  assert.equal(stack.state().dropping, false);
  assert.equal(win.location.pathname, "/acme-renamed", "the entry under the guard takes the app's last address");
});

test("one layer closing as another opens does not touch the history", async () => {
  const { win, stack } = page();
  const remove = stack.add(LEVEL_OVER, stack.nextSeq(), () => {});
  await wait();
  remove();
  stack.add(LEVEL_OVER, stack.nextSeq(), () => {});
  await wait();
  assert.equal(win.history.length, 2);
  assert.equal(stack.state().guarded, true);
});

/* Where the browser has CloseWatcher (0.769): the swipe closes the watcher
   instead of going back in the history, so Chrome slides no old picture of
   the page in, and a question comes before anything moves. */
const watched = () => {
  const dom = new JSDOM("<!doctype html><p>app</p>", { url: "https://app.test/acme" });
  const win = /** @type {any} */ (dom.window);
  /** @type {any[]} */
  const live = [];
  win.CloseWatcher = class {
    constructor() {
      /** @type {null | (() => void)} */
      this.onclose = null;
      live.push(this);
    }
    destroy() {
      live.splice(live.indexOf(this), 1);
    }
    /* What a back swipe does to the newest watcher. */
    swipe() {
      this.destroy();
      if (this.onclose) this.onclose();
    }
  };
  return { win, live, stack: makeBackStack(win, 5) };
};

test("with a watcher, a swipe backs out of the top layer and never touches the history", async () => {
  const { win, live, stack } = watched();
  /** @type {string[]} */
  const done = [];
  const layer = (/** @type {string} */ name, /** @type {number} */ level) => {
    const remove = stack.add(level, stack.nextSeq(), () => {
      done.push(name);
      remove();
    });
  };
  layer("tab", LEVEL_TAB);
  layer("card", LEVEL_OVER);
  await wait();
  assert.equal(live.length, 1, "one watcher, however many layers");
  live[0].swipe();
  await wait();
  assert.deepEqual(done, ["card"]);
  assert.equal(live.length, 1, "put back while anything is up");
  live[0].swipe();
  await wait();
  assert.deepEqual(done, ["card", "tab"]);
  assert.equal(live.length, 0, "nothing up: the next swipe is the phone's");
  assert.equal(win.history.length, 1, "no entry was ever added");
});

test("with a watcher, a session asks first, and the question is what a second swipe answers", async () => {
  const { live, stack } = watched();
  /** @type {string[]} */
  const done = [];
  /** @type {null | (() => void)} */
  let removeAsk = null;
  stack.add(LEVEL_SESSION, stack.nextSeq(), () => {
    done.push("leave?");
    removeAsk = stack.add(LEVEL_OVER, stack.nextSeq(), () => {
      done.push("stay");
      if (removeAsk) removeAsk();
    });
  });
  await wait();
  live[0].swipe();
  assert.deepEqual(done, ["leave?"], "asked at once, with nothing gone back");
  await wait();
  live[0].swipe();
  assert.deepEqual(done, ["leave?", "stay"]);
});

test("Escape, which every layer answers itself, does not also close one through the watcher", async () => {
  const { win, live, stack } = watched();
  /** @type {string[]} */
  const done = [];
  stack.add(LEVEL_OVER, stack.nextSeq(), () => done.push("closed"));
  await wait();
  win.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape" }));
  live[0].swipe();
  assert.deepEqual(done, []);
  await wait();
  assert.equal(live.length, 1, "the watcher is back for the next swipe");
});
