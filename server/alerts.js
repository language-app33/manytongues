/*
 * An email to the owner when the app is failing (0.933; the public launch,
 * 11a). One an hour at most, and nothing about anybody in it: which part
 * failed and how often, never what was sent to it.
 *
 * It cannot say that the whole site is down, since then nothing here runs;
 * it says so afterwards, when the site starts again without having been
 * stopped (see noteStart).
 */
import { readFileSync, rmSync } from "node:fs";
import { readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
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

/** @param {string} subject @param {string} text @param {number} now */
async function tell(subject, text, now) {
  const to = addressOf(process.env.ALERT_TO);
  if (!to || !mailReady() || now - lastSent < HOUR) return false;
  lastSent = now;
  try {
    await sendMail({ to, subject, text });
    return true;
  } catch (err) {
    console.error("alert not sent:", /** @type {Error} */ (err).message);
    return false;
  }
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
  const to = addressOf(process.env.ALERT_TO);
  if (!to || !mailReady() || now - lastContent < HOUR) return;
  lastContent = now;
  await sendMail({
    to,
    subject: "Something in ManyTongues was reported",
    text: "Somebody reported something in the app that they say shouldn't be there. It is in Super admin, under Reports, in Feedback.\n",
  }).catch((err) => console.error("alert not sent:", err.message));
}
