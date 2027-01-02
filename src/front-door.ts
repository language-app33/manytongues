/*
 * What the plain address opens (0.939): the homepage for somebody who has
 * not signed in here, the app for everybody else. Read by the server, by
 * the app before it draws anything, and written small in the homepage
 * itself (site/pages.mjs): the server cannot see who is signed in, and a
 * browser that has opened the app before is answered by the app's own
 * worker and never asks the server.
 *
 * Pure, with nothing imported, so the rules can be tested on their own.
 */

/* What the app reads from an address: with any of these, it is meant for
   the app. Anything else after `?` is somebody else's (a link shared on
   Facebook carries its own), and does not count. */
const FOR_THE_APP = ["app", "start", "join", "module", "record", "open"];

/** Whether an address's `?…` part asks for the app itself. */
export function asksForApp(search: string): boolean {
  const q = new URLSearchParams(search || "");
  return FOR_THE_APP.some((name) => q.has(name));
}

/** Where a button on the public pages leads (`?start=`), or "" for the app's usual first screen. */
export function startIn(search: string): "" | "teach" | "signin" {
  const s = new URLSearchParams(search || "").get("start");
  return s === "teach" || s === "signin" ? s : "";
}

/** Whether this is the app's own address (0.972), where the website never is: see server/addresses.js. */
export const isAppAddress = (host: string): boolean => host.toLowerCase().startsWith("app.");

/** The website's host, from the app's. The live one is at www; see OFFICIAL in site/pages.mjs. */
export function websiteOf(host: string): string {
  const rest = host.replace(/^app\./i, "");
  return rest === "manytongues.co" ? "www.manytongues.co" : rest;
}

/** Where the homepage is, for a link in the app. */
export function homepageHref(at: { protocol: string; host: string }): string {
  return isAppAddress(at.host) ? `${at.protocol}//${websiteOf(at.host)}/` : "/";
}

export interface Arrival {
  host: string;
  path: string;
  search: string;
  hash: string;
  signedIn: boolean;
  /** Opened from its icon: it is the app that was asked for. */
  installed: boolean;
  online: boolean;
}

/** Whether the app, just opened, should hand over to the homepage. */
export function wantsHomepage(a: Arrival): boolean {
  return !isAppAddress(a.host) && a.path === "/" && !a.hash.startsWith("#key=") && !asksForApp(a.search) && !a.signedIn && !a.installed && a.online;
}
