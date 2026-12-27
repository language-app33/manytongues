/*
 * The practice reminder (0.879; the teaching review, the owner's 9a).
 *
 * A learner picks the days they practise, a time, and what it follows
 * ("morning coffee"). On those days, at that time where they are, their
 * phone shows one quiet notification, unless they have practised already
 * that day. Nobody has one until they ask for it.
 *
 * Web push with Node's own modules, like the rest of the server. **The
 * push carries nothing.** It only wakes the app's own service worker, and
 * the words shown were left on the device when the reminder was saved
 * (public/reminder-sw.js). So nothing about anybody goes through Apple's
 * or Google's servers, and nothing has to be encrypted for them.
 *
 * The site signs its pushes with a key pair it makes for itself the first
 * time one is needed and keeps in the data folder: there is nothing to set
 * up. A new pair would silence every reminder already set, so it is never
 * replaced.
 *
 * One device per person, the one the reminder was last saved on: two
 * phones buzzing for one habit is not one reminder.
 *
 * Kept apart from the courses' records, in a folder of its own. The
 * nightly copy takes it like everything else; the app's own Back up leaves
 * it out, since it is about one device rather than about the site.
 */

import { createPrivateKey, generateKeyPairSync, sign } from "node:crypto";

import { getStore } from "./store.js";

/**
 * @typedef {{ days: number[], time: string, after: string, tz: string, endpoint: string,
 *   from: string, at: number, sentOn?: string }} Reminder
 *   `days` as Date counts them, Sunday 0. `from` is this site's address,
 *   which a push service wants to be told. `sentOn` is the day, where the
 *   learner is, that the last one went.
 */

const STORE = "reminders";
const store = () => getStore(STORE);

/* ---------------- what is kept ---------------- */

/* Changes one after the other: one process serves the site, and a save
   must not be lost to the minute's round. */
/** @type {Promise<unknown>} */
let queue = Promise.resolve();

/** @returns {Promise<Record<string, Reminder>>} */
async function readAll() {
  const text = await store().get("all");
  return text ? JSON.parse(text) : {};
}

/** @param {(all: Record<string, Reminder>) => boolean} change  Whether anything changed. */
function changeAll(change) {
  const run = queue.then(async () => {
    const all = await readAll();
    if (change(all)) await store().set("all", JSON.stringify(all));
  });
  queue = run.catch(() => {});
  return run;
}

/** @param {string} handle @returns {Promise<Reminder | null>} */
export async function reminderOf(handle) {
  const all = await readAll();
  return Object.hasOwn(all, handle) ? all[handle] : null;
}

/** @param {string} handle */
export const dropReminder = (handle) =>
  changeAll((all) => Object.hasOwn(all, handle) && delete all[handle]);

/* The services browsers hand out addresses at. The server is asked to call
   whatever address it is given, so it calls these and no other. */
const SERVICES = [/^fcm\.googleapis\.com$/, /(^|\.)push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/];

/** @param {unknown} endpoint */
export function knownService(endpoint) {
  if (typeof endpoint !== "string" || endpoint.length > 2000) return false;
  try {
    const u = new URL(endpoint);
    return u.protocol === "https:" && !u.port && !u.username && SERVICES.some((s) => s.test(u.hostname));
  } catch (e) {
    return false;
  }
}

/** @param {unknown} tz */
function knownZone(tz) {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: String(tz) });
    return typeof tz === "string" && !!tz;
  } catch (e) {
    return false;
  }
}

/**
 * A reminder as it was sent, checked, or null where it won't do.
 * @param {any} raw @param {string} from @param {number} [at]
 * @returns {Reminder | null}
 */
export function reminderFrom(raw, from, at = Date.now()) {
  const days = [...new Set(Array.isArray(raw.days) ? raw.days : [])].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6).sort();
  if (!days.length || !/^([01]\d|2[0-3]):[0-5]\d$/.test(String(raw.time)) || !knownZone(raw.tz) || !knownService(raw.endpoint)) return null;
  return { days, time: raw.time, after: String(raw.after || "").trim().slice(0, 60), tz: raw.tz, endpoint: raw.endpoint, from, at };
}

/** @param {string} handle @param {Reminder} reminder */
export const saveReminder = (handle, reminder) =>
  changeAll((all) => {
    /* One device rings for one person: whoever had this one before. */
    for (const h of Object.keys(all)) if (all[h].endpoint === reminder.endpoint) delete all[h];
    all[handle] = reminder;
    return true;
  });

/**
 * The same device under a new address, or in another time zone.
 * @param {string} handle @param {{ was?: unknown, endpoint?: unknown, tz?: unknown }} to
 */
export const moveReminder = (handle, { was, endpoint, tz }) =>
  changeAll((all) => {
    const held = Object.hasOwn(all, handle) ? all[handle] : null;
    if (!held || held.endpoint !== was || !knownService(endpoint) || !knownZone(tz)) return false;
    all[handle] = { ...held, endpoint: String(endpoint), tz: String(tz) };
    return true;
  });

/* ---------------- when ---------------- */

/* How long after its time a reminder may still go: a restart, or a push
   service that was down. Later than that it is not a reminder. */
const LATE_MIN = 30;
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** The day, weekday and minute it is at `at`, in a time zone. @param {number} at @param {string} tz */
function placeTime(at, tz) {
  /** @type {Record<string, string>} */
  const p = {};
  const format = new Intl.DateTimeFormat("en-US", {
    timeZone: tz, hourCycle: "h23", weekday: "short", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
  });
  for (const { type, value } of format.formatToParts(at)) p[type] = value;
  return { day: `${p.year}-${p.month}-${p.day}`, weekday: DAYS.indexOf(p.weekday), minute: Number(p.hour) * 60 + Number(p.minute) };
}

/**
 * The day a reminder is due for at `now`, or "" where none is.
 * @param {Reminder} r @param {number} now @param {number} [learnedAt]  When they last practised.
 */
export function dueFor(r, now, learnedAt = 0) {
  const here = placeTime(now, r.tz);
  const [h, m] = r.time.split(":").map(Number);
  const late = here.minute - (h * 60 + m);
  if (!r.days.includes(here.weekday) || late < 0 || late >= LATE_MIN || r.sentOn === here.day) return "";
  /* Saved at ten past eight for eight o'clock: that is for next time. */
  if (r.at > now - late * 60000) return "";
  if (learnedAt && placeTime(learnedAt, r.tz).day === here.day) return "";
  return here.day;
}

/* ---------------- sending ---------------- */

/** @returns {Promise<{ publicKey: string, privateJwk: any }>} */
async function keys() {
  const held = await store().get("keys");
  if (held) return JSON.parse(held);
  const { privateKey } = generateKeyPairSync("ec", { namedCurve: "P-256" });
  const jwk = /** @type {{ x: string, y: string }} */ (privateKey.export({ format: "jwk" }));
  const point = Buffer.concat([Buffer.from([4]), Buffer.from(jwk.x, "base64url"), Buffer.from(jwk.y, "base64url")]);
  /* Two asking at once: the first one's stands, and both read it. */
  await store().set("keys", JSON.stringify({ publicKey: point.toString("base64url"), privateJwk: jwk }), { onlyIfNew: true });
  return JSON.parse((await store().get("keys")) || "null");
}

/** What a browser is given when it asks to be reminded. */
export const publicKey = async () => (await keys()).publicKey;

/* A pass for one push service, good for half a day. Apple asks that they
   are not made afresh more than once an hour. */
/** @type {Map<string, { until: number, pass: string }>} */
const passes = new Map();

/** @param {string} endpoint @param {string} from @param {number} now */
export async function passFor(endpoint, from, now) {
  const aud = new URL(endpoint).origin;
  const held = passes.get(`${aud} ${from}`);
  if (held && held.until > now) return held.pass;
  const { publicKey: k, privateJwk } = await keys();
  const part = (/** @type {unknown} */ x) => Buffer.from(JSON.stringify(x)).toString("base64url");
  const body = `${part({ typ: "JWT", alg: "ES256" })}.${part({ aud, exp: Math.floor(now / 1000) + 12 * 3600, sub: from })}`;
  const signature = sign("sha256", Buffer.from(body), { key: createPrivateKey({ key: privateJwk, format: "jwk" }), dsaEncoding: "ieee-p1363" });
  const pass = `vapid t=${body}.${signature.toString("base64url")}, k=${k}`;
  passes.set(`${aud} ${from}`, { until: now + 6 * 3600000, pass });
  return pass;
}

/** @param {Reminder} r @param {number} now @param {typeof fetch} send @returns {Promise<number>} */
async function push(r, now, send) {
  const res = await send(r.endpoint, {
    method: "POST",
    /* Two hours: a phone switched on later than that is left alone. */
    headers: { authorization: await passFor(r.endpoint, r.from, now), ttl: "7200", urgency: "normal" },
    redirect: "manual",
    signal: AbortSignal.timeout(10000),
  });
  return res.status;
}

/**
 * Send what is due. One that fails is tried again the next minute, for as
 * long as it is still due; a device that is gone is forgotten.
 * @param {{ now?: number, send?: typeof fetch, log?: (msg: string) => void }} [o]
 * @returns {Promise<number>} how many went
 */
export async function sendDue({ now = Date.now(), send = fetch, log = console.log } = {}) {
  const all = await readAll();
  let sent = 0;
  await Promise.all(Object.entries(all).map(async ([handle, r]) => {
    try {
      if (!dueFor(r, now)) return;
      const text = await getStore("arabic-courses").get(`user:${handle}`);
      const user = text ? JSON.parse(text) : null;
      if (!user) return void (await dropReminder(handle));
      const day = user.suspendedApp ? "" : dueFor(r, now, user.lastLearned);
      if (!day) return;
      const status = await push(r, now, send);
      if (status === 404 || status === 410) {
        await changeAll((cur) => !!cur[handle] && cur[handle].endpoint === r.endpoint && delete cur[handle]);
      } else if (status >= 200 && status < 300) {
        sent += 1;
        await changeAll((cur) => {
          if (!cur[handle]) return false;
          cur[handle].sentOn = day;
          return true;
        });
      } else log(`reminder: ${new URL(r.endpoint).hostname} answered ${status}`);
    } catch (e) {
      log(`reminder failed: ${String(e)}`);
    }
  }));
  return sent;
}

/** Every minute. Never throws, and holds nothing open. */
export function startReminders() {
  let running = false;
  const timer = setInterval(async () => {
    if (running) return;
    running = true;
    try {
      await sendDue();
    } catch (e) {
      console.error("reminders could not be read:", e);
    } finally {
      running = false;
    }
  }, 60000);
  timer.unref();
  return () => clearInterval(timer);
}
