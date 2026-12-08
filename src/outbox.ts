/*
 * Work that could not be sent yet.
 *
 * The app tells a learner that anything they do while disconnected is kept
 * and sent when a connection returns. That was true of what they learn —
 * the document, its schedules, its settings — and false of everything
 * else. A problem reported about a card was tried once and dropped on the
 * floor; a card a teacher had just written was lost with the connection
 * that failed to carry it.
 *
 * This is the small durable queue that makes the promise true, and it is
 * deliberately one queue rather than two: a second copy of "keep it, try
 * again later" is a second set of bugs about when to stop trying.
 *
 * What it is not: a general replay of everything the app does. Only work
 * that never reached the server goes in here. A request the server
 * answered — even to refuse — has been decided, and asking again would
 * either change nothing or do it twice. `drainOutbox` is handed that
 * judgement by its caller rather than making it, because only the caller
 * knows what its own errors mean.
 *
 * The core is pure so it can be tested without a browser; the three
 * functions at the foot are the only ones that touch storage.
 */

import { noConnection } from "./net.ts";

export interface Pending {
  /** This device's own name for the item, never sent anywhere. */
  id: string;
  /** What kind of work it is, so one drain does not send another's. */
  kind: string;
  /** When it was first kept, for ageing it out. */
  at: number;
  /** Whatever the sender needs, as it will be sent. */
  body: unknown;
  /**
   * Who kept it: the handle signed in when it was kept (0.779; audit
   * 0.759 #29). Sent only while that person is signed in, so a teacher's
   * waiting cards are never sent under the next person's name on a shared
   * device. Kept before this had none, and go with whoever is signed in.
   */
  who?: string;
}

/*
 * How much is kept, and for how long.
 *
 * A cap because storage is small and shared with the document itself, and
 * an age because something that has not gone up in a fortnight is not
 * going to: the account was closed, the card was deleted, the deploy moved
 * on. Both are per kind, so a teacher's unsent cards cannot be pushed out
 * by a run of reported problems.
 */
export const OUTBOX_CAP = 50;
export const OUTBOX_DAYS = 14;

/** Everything waiting of one kind, oldest first, which is the order to send. */
export function pendingOf(list: Pending[], kind: string): Pending[] {
  return (list || []).filter((p) => p && p.kind === kind).sort((a, b) => a.at - b.at);
}

/*
 * Add one, and hold the cap.
 *
 * The oldest of that kind goes when the cap is reached, not the newest:
 * what someone just wrote is the thing they still remember writing, and
 * dropping it is the loss they would notice.
 */
export function withKept(
  list: Pending[],
  kind: string,
  body: unknown,
  at: number,
  id: string,
  who: string = "",
): Pending[] {
  const item: Pending = who ? { id, kind, at, body, who } : { id, kind, at, body };
  const mine = pendingOf(list, kind).concat([item]);
  const over = Math.max(0, mine.length - OUTBOX_CAP);
  const kept = new Set(mine.slice(over).map((p) => p.id));
  return (list || []).filter((p) => p.kind !== kind || kept.has(p.id)).concat(
    kept.has(id) ? [item] : [],
  );
}

/** Whether an item is this person's to send: theirs, or nobody's. */
export const isTheirs = (p: Pending, who: string) => !p.who || p.who === who;

export function without(list: Pending[], id: string): Pending[] {
  return (list || []).filter((p) => p.id !== id);
}

/** Drop anything too old to be worth sending. */
export function fresh(list: Pending[], now: number, days: number = OUTBOX_DAYS): Pending[] {
  const cutoff = now - days * 86400000;
  return (list || []).filter((p) => (p.at || 0) >= cutoff);
}

/*
 * What the sender made of one item.
 *
 * "sent" is done with. "keep" is the connection, so the drain stops there
 * and everything behind it waits its turn — sending the rest would be the
 * same failure repeated. "drop" is the server having decided: the card no
 * longer exists, the account is gone, the report was malformed. Asking
 * again would only be told the same thing.
 */
export type Verdict = "sent" | "keep" | "drop";

/*
 * Whether a failure is worth waiting through (0.580, audit finding 5).
 *
 * Only a refusal the server made on purpose — an answer in its own words —
 * is a reason to drop queued work. No connection (net.ts's one rule for
 * it, 0.669) or any fault on the server's side is the server not having
 * answered yet, and the work waits for it.
 */
export const isTransient = (msg: string) => noConnection(msg) || /^http-5\d\d$/.test(msg);

/* What a teacher's card that could not be sent is filed under while it
   waits: here rather than in the teaching screens, so the You menu can
   count them without loading those (0.659). */
export const CARD_OUTBOX = "card";

/* ---------------- storage ---------------- */

/* The handle signed in on this device, read where the account is kept
   (courses-api's "arabic-account") rather than imported, so this file
   stays free of the app. */
function signedIn(): string {
  try {
    const a = JSON.parse(globalThis.localStorage.getItem("arabic-account") || "null");
    return (a && a.handle) || "";
  } catch (e) {
    return "";
  }
}

const OUTBOX_KEY = "arabic-trainer:outbox";

/*
 * Read through `globalThis` rather than as a bare name so that a test can
 * put a stub there, and so a runtime without storage at all — a private
 * window with it switched off — answers "nothing waiting" instead of
 * throwing on the way past.
 */
function store(): Storage | null {
  try {
    const s = (globalThis as { localStorage?: Storage }).localStorage;
    return s || null;
  } catch (e) {
    return null;
  }
}

export function loadOutbox(): Pending[] {
  try {
    const raw = store()?.getItem(OUTBOX_KEY);
    const list = raw ? JSON.parse(raw) : [];
    return Array.isArray(list) ? list.filter((p) => p && p.id && p.kind) : [];
  } catch (e) {
    return [];
  }
}

/** Write the queue; false when storage refused it (full, or blocked). */
export function saveOutbox(list: Pending[]): boolean {
  try {
    const s = store();
    if (!s) return false;
    s.setItem(OUTBOX_KEY, JSON.stringify(list || []));
    for (const fn of [...outboxWatchers]) {
      try {
        fn();
      } catch (e) {
        /* one listener failing must not keep the rest from hearing */
      }
    }
    return true;
  } catch (e) {
    return false;
  }
}

/* Told whenever the queue is written, so the You menu's dot and count
   follow what is waiting without asking for it on a timer (0.669). */
const outboxWatchers: Set<() => void> = new Set();
export function watchOutbox(fn: () => void): () => void {
  outboxWatchers.add(fn);
  return () => {
    outboxWatchers.delete(fn);
  };
}

/**
 * Keep one piece of work, and say what it was filed as — or null when the
 * device could not keep it (0.580, audit finding 6). A caller given null
 * must tell the person: the work is not saved anywhere.
 */
export function keep(kind: string, body: unknown, at: number = Date.now()): Pending | null {
  const id = `${at.toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  const who = signedIn();
  if (!saveOutbox(withKept(fresh(loadOutbox(), at), kind, body, at, id, who))) return null;
  return who ? { id, kind, at, body, who } : { id, kind, at, body };
}

export function drop(id: string): void {
  saveOutbox(without(loadOutbox(), id));
}

/** How much of one kind is waiting, for anything that wants to say so. */
export function waiting(kind: string): number {
  const who = signedIn();
  return pendingOf(loadOutbox(), kind).filter((p) => isTheirs(p, who)).length;
}

/**
 * Send what is waiting, oldest first, and keep the store level with what
 * went. One at a time on purpose: these are rare, and a queue that has
 * been waiting for a connection should test it with one request rather
 * than fifty.
 */
/*
 * One drain of a kind at a time (0.838). Coming back online sets off more
 * than one of them at once — the browser's own "online", the first answer
 * from the server, the app returning to the front — and each read the same
 * queue before any had sent, so a report kept offline reached its reader
 * two or three times over. A drain asked for while one is running gets
 * that one's answer.
 */
const draining = new Map<string, Promise<{ sent: number; left: number }>>();

export function drainOutbox(
  kind: string,
  send: (body: unknown) => Promise<Verdict>,
): Promise<{ sent: number; left: number }> {
  const running = draining.get(kind);
  if (running) return running.then((r) => ({ sent: 0, left: r.left }));
  const run = drainOnce(kind, send).finally(() => draining.delete(kind));
  draining.set(kind, run);
  return run;
}

async function drainOnce(
  kind: string,
  send: (body: unknown) => Promise<Verdict>,
): Promise<{ sent: number; left: number }> {
  let sent = 0;
  const who = signedIn();
  /* Only the signed-in person's: anyone else's waits for them. */
  for (const item of pendingOf(fresh(loadOutbox(), Date.now()), kind).filter((p) => isTheirs(p, who))) {
    let verdict: Verdict;
    try {
      verdict = await send(item.body);
    } catch (e) {
      /* A sender that threw rather than answering is the connection as far
         as this is concerned: stop, and try the lot again next time. */
      break;
    }
    if (verdict === "keep") break;
    drop(item.id);
    if (verdict === "sent") sent += 1;
  }
  return { sent, left: waiting(kind) };
}
