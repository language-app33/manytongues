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

export interface Arrival {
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
  return a.path === "/" && !a.hash.startsWith("#key=") && !asksForApp(a.search) && !a.signedIn && !a.installed && a.online;
}
