/*
 * An email to the owner when the app is failing (0.933; the public launch,
 * 11a). One an hour at most, and nothing about anybody in it: which part
 * failed and how often, never what was sent to it.
 *
 * It cannot say that the whole site is down, since then nothing here runs
 * (beta says it for the live app, in live-watch.js);
 * it says so afterwards, when the site starts again without having been
 * stopped (see noteStart).
 *
 * Since 0.947 also when it is running low on something (server/resources.js
 * takes the readings) and when people sign up.
 */
import { readFileSync, rmSync } from "node:fs";
import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { isBeta } from "../scripts/version.mjs";
import { addressOf, mailReady, sendMail } from "./email.js";

const HOUR = 60 * 60 * 1000;
/** Failures in ten minutes before it is worth an email: one is a hiccup. */
export const ENOUGH = 5;
const RECENT = 10 * 60 * 1000;

/** @type {{ at: number, where: string }[]} */
let failures = [];
let lastSent = 0;
/** For tests. */
export const forgetFailures = () => {
  failures = [];
  lastSent = 0;
};

/** Whether there is somebody to tell, and a way to. */
const canTell = () => !!addressOf(process.env.ALERT_TO) && mailReady();

/**
 * To the owner, saying when it is beta that writes. Never throws.
 * @param {string} subject @param {string} text
 * @param {{ live?: boolean }} [about]  Beta writing about the live app.
 */
export async function toOwner(subject, text, about = {}) {
  if (!canTell()) return false;
  try {
    await sendMail({ to: addressOf(process.env.ALERT_TO), subject: `${isBeta() && !about.live ? "[Beta] " : ""}${subject}`, text });
    return true;
  } catch (err) {
    console.error("alert not sent:", /** @type {Error} */ (err).message);
    return false;
  }
}

/** @param {string} subject @param {string} text @param {number} now */
async function tell(subject, text, now) {
  if (!canTell() || now - lastSent < HOUR) return false;
  lastSent = now;
  return toOwner(subject, text);
}

/**
 * A request that failed through a fault of ours.
 * @param {string} where  The part asked: the endpoint and its action.
 * @param {number} [now]
 */
export async function noteFailure(where, now = Date.now()) {
  /* Anybody can ask for any address, so only a plain name is kept. */
  const name = /^[a-z0-9/ -]{1,60}$/.test(where) ? where : "something";
  failures = failures.filter((f) => now - f.at < RECENT).slice(-999);
  failures.push({ at: now, where: name });
  if (failures.length < ENOUGH) return false;
  /** @type {Record<string, number>} */
  const count = {};
  for (const f of failures) count[f.where] = (count[f.where] || 0) + 1;
  const lines = Object.entries(count).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([w, n]) => `${n} × ${w}`);
  return tell(
    "ManyTongues is having problems",
    `${failures.length} requests failed in the last ten minutes:\n\n${lines.join("\n")}\n\nRailway's log has the details. You won't get another email about it for an hour.\n`,
    now,
  );
}

/** @param {string} root */
const markIn = (root) => path.join(root, ".running");
/** Which deployment this is: the host gives a new one to every version put
    out and every setting changed, and keeps it when it restarts a crash. */
const deployment = () => process.env.RAILWAY_DEPLOYMENT_ID || "";

/**
 * The site starting. A mark is left while it runs and taken away when it is
 * asked to stop, so finding one means it stopped some other way.
 *
 * Only a mark of this same deployment counts (0.944). A new version may start
 * before the old one has stopped, and the host may kill the old one in the
 * same moment it asks it to stop, so another deployment's mark says nothing.
 * @param {string} root
 */
export async function noteStart(root) {
  const left = await readFile(markIn(root), "utf8").catch(() => null);
  const crashed = left === deployment();
  await writeFile(markIn(root), deployment()).catch(() => {});
  if (crashed) {
    /* On disk, as the count in memory is lost with each crash, and a site
       that keeps crashing would send one email every time. */
    const told = path.join(root, ".crash-told");
    const last = await stat(told).catch(() => null);
    if (last && Date.now() - last.mtimeMs < HOUR) return true;
    const sent = await tell(
      "ManyTongues stopped and started again",
      "The app stopped without being asked to, and is running again now. It may have been down for a short while. Railway's log says why. You won't get another email about it for an hour.\n",
      Date.now(),
    );
    if (sent) await writeFile(told, "").catch(() => {});
  }
  return crashed;
}
/**
 * Stopping because it was asked to. Done before it returns: the process exits
 * straight after, and a removal still under way was lost (0.944). A mark the
 * next deployment has already left is not ours to take.
 * @param {string} root
 */
export function noteStop(root) {
  try {
    if (readFileSync(markIn(root), "utf8") === deployment()) rmSync(markIn(root), { force: true });
  } catch {
    /* No mark, so nothing to take away. */
  }
}

let lastContent = 0;
/** Somebody reported something that should not be here (0.934; 8a): said at once, as it may need to come down. */
export async function noteContentReport(now = Date.now()) {
  if (!canTell() || now - lastContent < HOUR) return;
  lastContent = now;
  await toOwner(
    "Something in ManyTongues was reported",
    "Somebody reported something in the app that they say shouldn't be there. It is in Super admin, under Reports, in Feedback.\n",
  );
}

/**
 * Somebody used the App admin key (0.968; audit 14, the owner's 45a): said at
 * once and every time, as the key opens every space.
 * @param {string} name @param {string} handle @param {number} [now]
 */
export async function noteAdmin(name, handle, now = Date.now()) {
  const at = new Date(now).toLocaleString("en-GB", { timeZone: "UTC", dateStyle: "long", timeStyle: "short" });
  return toOwner(
    "Somebody became App admin in ManyTongues",
    `${name} (${handle}) entered the App admin key on ${at} UTC. An App admin can open and change every space.\n\nIf this wasn't you, delete this person in Super admin, under People, and change ADMIN_KEY in Railway. Changing it gives every student a new private link.\n`,
  );
}

/** Sign-in emails running high for one day (0.958; the owner's 32a). @param {number} sent @param {number} strangers */
export async function noteManyMails(sent, strangers) {
  if (!canTell()) return;
  await toOwner(
    "ManyTongues has sent a lot of emails today",
    `${sent} sign-in emails have gone out today, ${strangers} of them to addresses with no account.\n\nBrevo's free plan sends 300 a day. If that is your plan, nobody can sign in by email once they are used up, until tomorrow. Brevo shows what was sent, under Transactional.\n`,
  );
}

/* ---------------- new people (0.947) ---------------- */

/*
 * Kept in the data folder, as the app restarts with every new version and
 * people waiting to be told of would be lost. Changes one after the other.
 */
/** @type {Promise<unknown>} */
let queue = Promise.resolve();
/** @template T @param {() => Promise<T>} fn @returns {Promise<T>} */
function inTurn(fn) {
  const run = queue.then(fn);
  queue = run.catch((err) => console.error("alert not kept:", err.message));
  return run;
}
/** @param {string} file @returns {Promise<any>} */
const readKept = (file) => readFile(file, "utf8").then((t) => JSON.parse(t)).catch(() => ({}));

/** @param {number} n @param {string} one @param {string} many */
const count = (n, one, many) => (n === 1 ? one : `${n} ${many}`);

/**
 * People who signed up. The first is told at once, and whoever comes within
 * the hour after it goes in one email: the same few hundred emails a day
 * carry everybody's sign-in codes. A teacher is named, with their space, and
 * the privacy page says so; of students there is only a number (0.949; the
 * owner's 5a).
 * @param {string} root
 * @param {{ name: string, space: string } | "code" | null} how  A teacher opening a space, somebody joining with a code, or nobody new: only send what waits.
 * @param {number} [now]
 */
export const noteSignup = (root, how, now = Date.now()) =>
  canTell()
    ? inTurn(async () => {
        const file = path.join(root, ".signups-told");
        const kept = await readKept(file);
        /** @type {{ name: string, space: string }[]} */
        const opened = (kept.opened || []).concat(how && how !== "code" ? [{ name: how.name, space: how.space }] : []);
        const space = opened.length;
        const code = (kept.code || 0) + (how === "code" ? 1 : 0);
        if (!space && !code) return false;
        let next = { at: kept.at || 0, opened, code };
        let sent = false;
        if (now - next.at >= HOUR) {
          const lines = [
            ...opened.map((o) => `${o.name} opened a space: ${o.space}.`),
            code ? `${count(code, "Somebody", "people")} joined with a code from a space or a course.` : "",
          ].filter(Boolean);
          sent = await toOwner(
            space + code === 1 && space ? "A teacher opened a space in ManyTongues" : count(space + code, "Somebody signed up to ManyTongues", "people signed up to ManyTongues"),
            `${lines.join("\n")}\n\nEverybody is in Super admin, under People.\n`,
          );
          if (sent) next = { at: now, opened: [], code: 0 };
        }
        if (how || sent) await writeFile(file, JSON.stringify(next));
        return sent;
      }).catch(() => false)
    : Promise.resolve(false);

/* ---------------- running low (0.947) ---------------- */

/** How full is worth an email, and how full is worth another. */
export const LOW = 0.8;
export const VERY_LOW = 0.95;
const DAY = 24 * HOUR;

/** What each thing is called, what happens when it runs out, and how many readings in a row count: a busy minute is not a shortage. */
const KINDS = {
  disk: { name: "storage", readings: 1, then: "When it is full, nothing new can be saved: no cards, recordings or practice. Give the volume more room in Railway." },
  memory: { name: "memory", readings: 2, then: "When it runs out, the app stops and starts again. Railway shows its memory under Metrics." },
  processor: { name: "processor", readings: 3, then: "The app is slow for everybody while this lasts. Railway shows it under Metrics." },
};
/** @typedef {keyof typeof KINDS} Kind */
/** @type {Partial<Record<Kind, number[]>>} */
let recent = {};
/** For tests. */
export const forgetReadings = () => {
  recent = {};
};

/**
 * How full each thing is, from 0 to 1. Told once when it passes 80%, once
 * more past 95%, and once a week while it stays there. Back under 80% for a
 * day, it starts over.
 * @param {string} root
 * @param {Partial<Record<Kind, number>>} levels
 * @param {number} [now]
 */
export const noteLevels = (root, levels, now = Date.now()) =>
  canTell()
    ? inTurn(async () => {
        const file = path.join(root, ".low-told");
        const kept = await readKept(file);
        let changed = false;
        let sent = false;
        for (const kind of /** @type {Kind[]} */ (Object.keys(KINDS))) {
          const level = levels[kind];
          if (level === undefined) continue;
          const { name, readings, then } = KINDS[kind];
          const last = [...(recent[kind] || []), level].slice(-readings);
          recent[kind] = last;
          /* The lowest of them, so that all of them have to be high. */
          const held = last.length < readings ? 0 : Math.min(...last);
          const step = held >= VERY_LOW ? 2 : held >= LOW ? 1 : 0;
          const told = kept[kind];
          if (!step) {
            if (told && now - told.at >= DAY) {
              delete kept[kind];
              changed = true;
            }
            continue;
          }
          if (told && step <= told.step && now - told.at < 7 * DAY) continue;
          const ok = await toOwner(
            `ManyTongues is ${step === 2 ? "almost out of" : "running low on"} ${name}`,
            `${Math.floor(held * 100)}% of the app's ${name} is in use.\n\n${then}\n`,
          );
          if (!ok) continue;
          kept[kind] = { step, at: now };
          changed = sent = true;
        }
        if (changed) await writeFile(file, JSON.stringify(kept));
        return sent;
      }).catch(() => false)
    : Promise.resolve(false);
