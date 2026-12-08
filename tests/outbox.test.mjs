// @ts-check
/*
 * Work that could not be sent yet.
 *
 * The app promises that anything done while disconnected is kept and sent
 * when a connection returns. For everything a learner *learns* that was
 * always true — it travels in the document. For the two things they can do
 * that are messages to somebody else, it was not: a problem reported about
 * a card was tried once and dropped, and a card a teacher had just written
 * went with the connection that failed to carry it.
 *
 * So these are the rules that promise now rests on, and every one of them
 * is a way it could quietly stop being true again.
 */

import { test } from "node:test";
import assert from "node:assert/strict";

/* A stand-in for the browser's store, installed before the module is
   imported so its lazy reads find it. Node has no localStorage of its own,
   which is the whole reason outbox.ts reaches for it through globalThis. */
function fakeStorage() {
  /** @type {Map<string, string>} */
  const held = new Map();
  return {
    getItem: (/** @type {string} */ k) => (held.has(k) ? held.get(k) : null),
    setItem: (/** @type {string} */ k, /** @type {string} */ v) => held.set(k, String(v)),
    removeItem: (/** @type {string} */ k) => held.delete(k),
    key: (/** @type {number} */ i) => [...held.keys()][i] ?? null,
    clear: () => held.clear(),
    get length() {
      return held.size;
    },
  };
}

const store = fakeStorage();
Object.defineProperty(globalThis, "localStorage", { value: store, configurable: true });

const {
  OUTBOX_CAP,
  drainOutbox,
  drop,
  fresh,
  keep,
  loadOutbox,
  pendingOf,
  saveOutbox,
  waiting,
  withKept,
  without,
} = await import("../src/outbox.ts");

const DAY = 86400000;

/* ------------------------------------------------------------------
   The pure core
   ------------------------------------------------------------------ */

test("one kind of waiting work never sends another's", () => {
  let list = withKept([], "flag", { note: "a" }, 1, "f1");
  list = withKept(list, "card", { id: "c" }, 2, "c1");
  list = withKept(list, "flag", { note: "b" }, 3, "f2");

  assert.deepEqual(pendingOf(list, "flag").map((p) => p.id), ["f1", "f2"]);
  assert.deepEqual(pendingOf(list, "card").map((p) => p.id), ["c1"]);
});

test("what is waiting comes back oldest first, which is the order to send it", () => {
  /* Kept out of order on purpose: a device whose clock jumped, or two
     writes in the same millisecond, must not decide the order. */
  let list = withKept([], "flag", {}, 300, "third");
  list = withKept(list, "flag", {}, 100, "first");
  list = withKept(list, "flag", {}, 200, "second");
  assert.deepEqual(pendingOf(list, "flag").map((p) => p.id), ["first", "second", "third"]);
});

test("past the cap the oldest goes, not the newest", () => {
  /* The newest is the thing somebody still remembers writing, and losing
     it is the loss they would notice. */
  /** @type {import("../src/outbox.ts").Pending[]} */
  let list = [];
  for (let i = 0; i < OUTBOX_CAP + 5; i++) {
    list = withKept(list, "flag", { n: i }, i + 1, `f${i}`);
  }
  const mine = pendingOf(list, "flag");
  assert.equal(mine.length, OUTBOX_CAP, "the cap holds");
  assert.equal(mine[mine.length - 1].id, `f${OUTBOX_CAP + 4}`, "the newest is still there");
  assert.equal(mine[0].id, "f5", "and the five oldest are the ones that went");
});

test("one kind filling up does not push another kind out", () => {
  let list = withKept([], "card", { id: "mine" }, 1, "c1");
  for (let i = 0; i < OUTBOX_CAP + 10; i++) {
    list = withKept(list, "flag", { n: i }, i + 2, `f${i}`);
  }
  assert.deepEqual(
    pendingOf(list, "card").map((p) => p.id),
    ["c1"],
    "a teacher's unsent card survives a run of reported problems",
  );
});

test("anything too old to be worth sending is dropped", () => {
  const now = 100 * DAY;
  const list = [
    { id: "old", kind: "flag", at: now - 20 * DAY, body: {} },
    { id: "new", kind: "flag", at: now - 1 * DAY, body: {} },
  ];
  assert.deepEqual(fresh(list, now).map((p) => p.id), ["new"]);
});

test("removing one leaves the rest alone", () => {
  let list = withKept([], "flag", {}, 1, "a");
  list = withKept(list, "flag", {}, 2, "b");
  assert.deepEqual(without(list, "a").map((p) => p.id), ["b"]);
  assert.deepEqual(without(list, "nobody").map((p) => p.id), ["a", "b"], "a miss changes nothing");
});

/* ------------------------------------------------------------------
   The store
   ------------------------------------------------------------------ */

test("what is kept survives being read back", () => {
  store.clear();
  keep("flag", { note: "the audio is wrong" });
  const [held] = pendingOf(loadOutbox(), "flag");
  assert.deepEqual(held.body, { note: "the audio is wrong" });
  assert.equal(waiting("flag"), 1);
});

test("a store that refuses to answer reads as nothing waiting, not as a crash", () => {
  /* A private window with storage switched off. The app has to go on
     working; what it must not do is throw on the way past. */
  Object.defineProperty(globalThis, "localStorage", {
    value: {
      getItem() {
        throw new Error("blocked");
      },
      setItem() {
        throw new Error("blocked");
      },
    },
    configurable: true,
  });
  assert.deepEqual(loadOutbox(), []);
  assert.equal(waiting("flag"), 0);
  assert.doesNotThrow(() => saveOutbox([{ id: "x", kind: "flag", at: 1, body: {} }]));
  Object.defineProperty(globalThis, "localStorage", { value: store, configurable: true });
});

test("nonsense in the store reads as nothing waiting", () => {
  store.clear();
  store.setItem("arabic-trainer:outbox", "{not json");
  assert.deepEqual(loadOutbox(), []);
  store.setItem("arabic-trainer:outbox", JSON.stringify([{ nothing: true }, null]));
  assert.deepEqual(loadOutbox(), [], "and an entry with no name is not an entry");
});

/* ------------------------------------------------------------------
   Sending it
   ------------------------------------------------------------------ */

test("what goes up is taken out of the queue", async () => {
  store.clear();
  keep("flag", { n: 1 });
  keep("flag", { n: 2 });

  /** @type {unknown[]} */
  const sent = [];
  const out = await drainOutbox("flag", async (body) => {
    sent.push(body);
    return "sent";
  });

  assert.deepEqual(sent, [{ n: 1 }, { n: 2 }], "oldest first");
  assert.equal(out.sent, 2);
  assert.equal(out.left, 0);
  assert.equal(waiting("flag"), 0, "and nothing is sent twice on the next drain");
});

test("drains started together send each report once (0.837)", async () => {
  /* Coming back online sets off several drains at the same moment; each
     used to read the queue before any had sent. */
  store.clear();
  keep("flag", { n: 1 });
  /** @type {unknown[]} */
  const sent = [];
  const slow = async (/** @type {unknown} */ body) => {
    await new Promise((r) => setTimeout(r, 20));
    sent.push(body);
    return /** @type {const} */ ("sent");
  };
  const outs = await Promise.all([drainOutbox("flag", slow), drainOutbox("flag", slow), drainOutbox("flag", slow)]);
  assert.deepEqual(sent, [{ n: 1 }], "sent once");
  assert.equal(outs.reduce((n, o) => n + o.sent, 0), 1, "and counted once");
  assert.equal(waiting("flag"), 0);
});

test("a refusal is dropped rather than asked again for ever", async () => {
  /* The card it was about has gone, or the account has. Asking again would
     be told the same thing, and the queue would never empty. */
  store.clear();
  keep("flag", { n: 1 });
  const out = await drainOutbox("flag", async () => "drop");
  assert.equal(out.sent, 0);
  assert.equal(waiting("flag"), 0);
});

test("a connection that is still down keeps everything, and stops trying", async () => {
  store.clear();
  keep("flag", { n: 1 });
  keep("flag", { n: 2 });
  let tries = 0;
  const out = await drainOutbox("flag", async () => {
    tries += 1;
    return "keep";
  });
  assert.equal(tries, 1, "one request tests the connection; the rest wait behind it");
  assert.equal(out.sent, 0);
  assert.equal(waiting("flag"), 2, "and nothing was lost by trying");
});

test("a sender that throws is treated as the connection, not as a refusal", async () => {
  /* The difference matters: a thrown sender must never be the reason a
     teacher's card is discarded. */
  store.clear();
  keep("card", { id: "c1" });
  await drainOutbox("card", async () => {
    throw new Error("boom");
  });
  assert.equal(waiting("card"), 1);
});

test("one kind's drain leaves the other kind's work alone", async () => {
  store.clear();
  keep("flag", { n: 1 });
  keep("card", { id: "c1" });
  await drainOutbox("flag", async () => "sent");
  assert.equal(waiting("flag"), 0);
  assert.equal(waiting("card"), 1);
});

test("dropping one by name leaves the rest", () => {
  store.clear();
  const first = keep("flag", { n: 1 });
  keep("flag", { n: 2 });
  assert.ok(first);
  drop(first.id);
  assert.deepEqual(pendingOf(loadOutbox(), "flag").map((p) => p.body), [{ n: 2 }]);
});

/* ---- a full device, and a server that has not answered (0.580) ---- */

test("a device whose storage is full keeps nothing, and says so", async () => {
  const { keep: keepIt } = await import("../src/outbox.ts");
  store.clear();
  assert.ok(keepIt("card", { n: 1 }), "the first is kept");
  const real = store.setItem;
  store.setItem = () => {
    throw new Error("QuotaExceededError");
  };
  try {
    assert.equal(keepIt("card", { n: 2 }), null, "the second could not be, and the caller is told");
  } finally {
    store.setItem = real;
  }
  assert.equal(waiting("card"), 1, "nothing pretends it was kept");
  assert.deepEqual(pendingOf(loadOutbox(), "card").map((p) => p.body), [{ n: 1 }]);
});

test("only the server's own refusal drops queued work", async () => {
  const { isTransient } = await import("../src/outbox.ts");
  /** @type {[string, boolean][]} */
  const table = [
    ["offline", true],
    ["bad-response", true],
    ["http-500", true],
    ["http-502", true],
    ["http-504", true],
    ["http-404", false],
    ["http-5000", false],
    ["no-card", false],
    ["not-yours", false],
    ["deck-locked", false],
  ];
  for (const [msg, waits] of table) assert.equal(isTransient(msg), waits, msg);
});

/* ------------------------------------------------------------------
   Whose it is (0.779; docs/AUDIT-stability-0.759.md #29)

   A teacher signed out with cards waiting, a student signed in on the
   same device, and the cards went up under the student's name, owned by
   them. What is kept now says who kept it, and only they send it.
   ------------------------------------------------------------------ */

const signIn = (/** @type {string} */ handle) =>
  handle ? store.setItem("arabic-account", JSON.stringify({ handle, key: `key-${handle}` })) : store.removeItem("arabic-account");

test("work kept while signed in says who kept it", () => {
  store.clear();
  signIn("teacher-t");
  const kept = keep("card", { word: "pen" });
  assert.equal(kept && kept.who, "teacher-t");
  assert.equal(loadOutbox()[0].who, "teacher-t");
});

test("someone else signed in sends none of it, and is not told it is waiting", async () => {
  store.clear();
  signIn("teacher-t");
  keep("card", { word: "pen" });
  keep("card", { word: "book" });
  signIn("student-s");
  assert.equal(waiting("card"), 0, "the student is shown the teacher's cards as theirs to send");
  /** @type {unknown[]} */
  const sent = [];
  const out = await drainOutbox("card", async (body) => {
    sent.push(body);
    return "sent";
  });
  assert.equal(sent.length, 0, "the teacher's cards went up under the student's name");
  assert.equal(out.sent, 0);
  assert.equal(loadOutbox().length, 2, "and they are still kept for the teacher");

  signIn("teacher-t");
  assert.equal(waiting("card"), 2);
  const back = await drainOutbox("card", async (body) => {
    sent.push(body);
    return "sent";
  });
  assert.equal(back.sent, 2, "the teacher, back, sends them");
  assert.deepEqual(sent, [{ word: "pen" }, { word: "book" }]);
});

test("one person's waiting work does not hold up another's", async () => {
  store.clear();
  signIn("teacher-t");
  keep("card", { word: "pen" });
  signIn("teacher-u");
  keep("card", { word: "cup" });
  /** @type {unknown[]} */
  const sent = [];
  await drainOutbox("card", async (body) => {
    sent.push(body);
    return "sent";
  });
  assert.deepEqual(sent, [{ word: "cup" }]);
  assert.equal(loadOutbox().length, 1);
});

test("work kept before it said whose it was still goes, with whoever is signed in", async () => {
  store.clear();
  signIn("");
  keep("flag", { n: 1 });
  assert.equal(loadOutbox()[0].who, undefined);
  signIn("student-s");
  assert.equal(waiting("flag"), 1);
});
