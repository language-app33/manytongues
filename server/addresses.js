/*
 * The website at one address and the app at another (0.972), from the same
 * server. Switched on by APP_ADDRESS ("https://app.manytongues.co"), once
 * that address answers; without it everything is at one address, as beta is.
 * docs/APP-ADDRESS.md has the steps.
 */
import { websiteOf } from "../src/front-door.ts";

/** The app's own address, or "" when it shares the website's. @param {string | undefined} given */
export function appAddress(given) {
  if (!given || !given.trim()) return "";
  try {
    const url = new URL(given.trim());
    if (/^https?:$/.test(url.protocol) && url.hostname.startsWith("app.")) return url.origin;
  } catch (err) {
    /* Said below. */
  }
  console.error(`APP_ADDRESS is "${given}", which is not an address like https://app.manytongues.co: the app stays at the website's.`);
  return "";
}

/**
 * Where a request stands. "both": one address for everything. "app" and
 * "website": each at its own; any other name the server answers to (the
 * host's own) counts as the website's.
 * @param {string} app @param {string | undefined} host
 * @returns {"both" | "app" | "website"}
 */
export const standing = (app, host) => (!app ? "both" : String(host || "").toLowerCase() === new URL(app).host ? "app" : "website");

/** The website that goes with the app's address. @param {string} app */
export function websiteFor(app) {
  const url = new URL(app);
  return `${url.protocol}//${websiteOf(url.host)}`;
}

/** A public page that knows the app is elsewhere: its buttons lead there, and its scripts are told. @param {string} html @param {string} app */
export const pointedAt = (html, app) => html.replace("<html ", `<html data-app="${app}" `).replaceAll('href="/?start=', `href="${app}/?start=`);

/**
 * Given as /sw.js at the website's address, where the app used to be: it
 * takes the app's worker away from browsers that still have it, which would
 * go on answering with the app. What the app kept on the device is left.
 */
export const GOODBYE = `self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil((async () => {
  for (const name of await caches.keys()) await caches.delete(name);
  await self.registration.unregister();
})()));
`;
