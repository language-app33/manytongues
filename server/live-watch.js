/*
 * Beta watching the live app (0.951; the public launch, 11a). A site that is
 * down can't say so itself, and GitHub's check (scripts/site-up.mjs) runs
 * when GitHub finds the time. Beta is a second app with an email account of
 * its own, so it asks every half minute and writes at once.
 *
 * It shares Railway and Brevo with the live app, so it says nothing when
 * either of those is what failed. GitHub's check is there for that.
 */
import { isBeta } from "../scripts/version.mjs";
import { toOwner } from "./alerts.js";

const LIVE = "https://www.manytongues.co";
const EVERY = 30 * 1000;
/** How long it has to be away: a new version going out takes less. */
export const AWAY = 60 * 1000;

/** "" when it answers as the app does, and otherwise what was wrong. @param {string} site */
export async function wrongWith(site) {
  try {
    const res = await fetch(`${site}/api/version`, { signal: AbortSignal.timeout(10000), headers: { "cache-control": "no-cache" } });
    if (!res.ok) return `it answers with an error (${res.status})`;
    const said = await res.json().catch(() => null);
    return said && typeof said === "object" ? "" : "something answers, but not the app";
  } catch (err) {
    return err instanceof Error && err.name === "TimeoutError" ? "it takes longer than 10 seconds to answer" : "it can't be reached";
  }
}

/**
 * One email when it has been away for a minute, and one when it is back. An
 * email that could not be sent is tried again at the next look.
 * @param {string} site
 * @returns {(now?: number) => Promise<void>}
 */
export function watcher(site) {
  let since = 0;
  let told = false;
  return async (now = Date.now()) => {
    const why = await wrongWith(site);
    if (why) {
      since ||= now;
      if (told || now - since < AWAY) return;
      told = await toOwner(
        "The live ManyTongues app is down",
        `${site} is not working: ${why}.\n\nRailway shows whether the app is running, and its log says why not. You will get another email when it works again.\n`,
        { live: true },
      );
      return;
    }
    if (told) {
      const minutes = Math.max(1, Math.round((now - since) / 60000));
      const sent = await toOwner(
        "The live ManyTongues app is back",
        `${site} works again. It was down for about ${minutes === 1 ? "a minute" : `${minutes} minutes`}.\n`,
        { live: true },
      );
      if (!sent) return;
    }
    since = 0;
    told = false;
  };
}

/** Only on beta, so that there is one watcher and it is not the one watched. */
export function watchLive() {
  if (!isBeta()) return;
  const look = watcher(LIVE);
  let busy = false;
  setInterval(() => {
    if (busy) return;
    busy = true;
    void look().finally(() => {
      busy = false;
    });
  }, EVERY).unref();
}
