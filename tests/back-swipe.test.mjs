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
