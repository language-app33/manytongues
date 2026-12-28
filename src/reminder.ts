/*
 * The practice reminder, on this device (0.882): whether it can be shown
 * here, asking the browser for it, and the words it will say.
 *
 * The server knows the days, the time and the address to wake
 * (server/reminders.js). The words are left in the browser's own cache for
 * the service worker to show (public/reminder-sw.js).
 */
import * as API from "./courses-api.ts";

export interface ReminderPlan {
  /** Sunday is 0, as Date counts. */
  days: number[];
  /** "08:00", on the learner's own clock. */
  time: string;
  /** What practice follows: "morning coffee". May be empty. */
  after: string;
}

export const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

/* "After" is written before the box; typed into it as well, it is said once. */
const afterWords = (after: string) => after.trim().replace(/^after\s+/i, "");

/** What the notification says. */
export function reminderWords(after: string): string {
  const what = afterWords(after);
  return what ? `After ${what}: time for a little practice.` : "Time for a little practice.";
}

/** The plan in a line, for Settings: "Sun, Tue and Thu at 08:00, after morning coffee". */
export function planLine({ days, time, after }: ReminderPlan): string {
  const names = days.map((d) => WEEK[d].slice(0, 3));
  const said =
    days.length === 7 ? "Every day" : names.length > 1 ? `${names.slice(0, -1).join(", ")} and ${names[names.length - 1]}` : names[0];
  const what = afterWords(after);
  return `${said} at ${time}${what ? `, after ${what}` : ""}`;
}

/**
 * Whether this browser can show one. "install" is an iPhone or iPad with
 * the app open in the browser: Apple shows a site's notifications only
 * once it is on the home screen.
 */
export function reminderHere(env: { ua: string; touch: number; installed: boolean; push: boolean; permission: string }):
  "yes" | "install" | "blocked" | "no" {
  const apple = /iPhone|iPad|iPod/.test(env.ua) || (/Macintosh/.test(env.ua) && env.touch > 1);
  if (apple && !env.installed) return "install";
  if (!env.push) return "no";
  return env.permission === "denied" ? "blocked" : "yes";
}

/** This browser, as reminderHere asks about it. */
export const thisBrowser = (installed: boolean) => ({
  ua: navigator.userAgent || "",
  touch: navigator.maxTouchPoints || 0,
  installed,
  push: "serviceWorker" in navigator && "PushManager" in window && "Notification" in window,
  permission: "Notification" in window ? Notification.permission : "denied",
});

/* What this device last told the server, to see when it has changed. */
const TOLD = "arabic-trainer:reminder";
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

function told(): { endpoint: string; tz: string } | null {
  try {
    return JSON.parse(localStorage.getItem(TOLD) || "null");
  } catch (e) {
    return null;
  }
}
function tell(endpoint: string, tz: string) {
  try {
    localStorage.setItem(TOLD, JSON.stringify({ endpoint, tz }));
  } catch (e) {
    /* Private browsing: the reminder works until the address changes. */
  }
}

/* The worker, or a failure that can be named: `ready` alone waits for ever
   where there is none. */
const worker = () =>
  Promise.race([
    navigator.serviceWorker.ready,
    new Promise<never>((_, no) => setTimeout(() => no(new Error("reminder-unready")), 8000)),
  ]);

async function subscribed(reg: ServiceWorkerRegistration, key: string): Promise<PushSubscription> {
  const held = await reg.pushManager.getSubscription();
  if (held) return held;
  const raw = atob(key.replace(/-/g, "+").replace(/_/g, "/"));
  return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: Uint8Array.from(raw, (c) => c.charCodeAt(0)) });
}

/** Whether the reminder kept at `endpoint` is this device's. */
export const reminderIsHere = (endpoint: string) => (told() || { endpoint: "" }).endpoint === endpoint;

/** Ask for it. Called from the tap itself: a browser asks for permission only then. */
export async function saveReminder(plan: ReminderPlan, key: string): Promise<void> {
  if ((await Notification.requestPermission()) !== "granted") throw new Error("reminder-refused");
  const reg = await worker();
  let sub: PushSubscription;
  try {
    sub = await subscribed(reg, key);
  } catch (e) {
    throw new Error("reminder-unready");
  }
  const here = window.location.pathname.split("/")[1] || "";
  const cache = await caches.open("reminder");
  await cache.put("/reminder-words", new Response(JSON.stringify({ words: reminderWords(plan.after), url: `/${here}` })));
  const tz = zone();
  await API.reminderSave({ ...plan, after: afterWords(plan.after), endpoint: sub.endpoint, tz });
  tell(sub.endpoint, tz);
}

/** Nothing is shown on this device any more: signed out, or turned off. */
export async function forgetReminderHere(): Promise<void> {
  if (!told()) return;
  try {
    localStorage.removeItem(TOLD);
    await caches.delete("reminder");
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = reg && (await reg.pushManager.getSubscription());
    if (sub) await sub.unsubscribe();
  } catch (e) {
    /* The words are gone or the browser is: either way it stops. */
  }
}

/**
 * On opening the app: a learner who has travelled is reminded on the clock
 * where they are, and an address the browser has changed is passed on.
 */
export async function keepReminder(): Promise<void> {
  const was = told();
  if (!was || !("Notification" in window) || Notification.permission !== "granted") return;
  try {
    const reg = await worker();
    const held = await reg.pushManager.getSubscription();
    const sub = held || (await subscribed(reg, (await API.reminder()).publicKey));
    const tz = zone();
    if (sub.endpoint === was.endpoint && tz === was.tz) return;
    await API.reminderMove({ was: was.endpoint, endpoint: sub.endpoint, tz });
    tell(sub.endpoint, tz);
  } catch (e) {
    /* Offline, most likely. The next opening tries again. */
  }
}
