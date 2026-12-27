// @ts-check
/*
 * The practice reminder (0.879): who may set one, when it goes, what is
 * sent, and that it stops by itself.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createPublicKey, verify } from "node:crypto";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import vm from "node:vm";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-reminders-"));
process.env.DATA_DIR = dir;
process.env.ADMIN_KEY = "k";
const { createApp } = await import("../server/index.js");
const { dueFor, knownService, publicKey, reminderFrom, reminderOf, sendDue } = await import("../server/reminders.js");
const { mainInviteCode } = await import("./helpers.mjs");
const { planLine, reminderHere, reminderWords } = await import("../src/reminder.ts");

const server = createApp();
await new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(undefined)));
const at = server.address();
if (!at || typeof at === "string") throw new Error("expected a port");
const origin = `http://127.0.0.1:${at.port}`;
after(async () => {
  await new Promise((resolve) => server.close(() => resolve(undefined)));
  await rm(dir, { recursive: true, force: true });
});

/** @param {string} action @param {string} key @param {any} [body] */
async function api(action, key, body) {
  const res = await fetch(`${origin}/api/courses?action=${action}`, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", ...(key ? { "x-key": key } : {}) },
    body: body && JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
}
const code = await mainInviteCode(origin, "k");
const join = async (/** @type {string} */ displayName) => (await api("signup", "", { displayName, code })).json;
const sara = await join("Sara");
const omar = await join("Omar");

const PHONE = "https://web.push.apple.com/abc";
const PLAN = { days: [0, 2, 4], time: "08:00", after: "morning coffee", tz: "Europe/Paris", endpoint: PHONE };
/* A Tuesday, 08:05 in Paris, a year from now or so: after any save here. */
const NEXT = Date.parse("2030-01-08T07:05:00Z");
const quiet = () => {};
/** @param {number} status */
function service(status) {
  /** @type {{ url: string, init: any }[]} */
  const calls = [];
  const send = /** @type {any} */ (async (/** @type {string} */ url, /** @type {any} */ init) => (calls.push({ url, init }), { status }));
  return { calls, send };
}

test("nobody has one until they ask, and it is theirs alone to see", async () => {
  assert.equal((await api("reminder", "")).status, 401);
  assert.equal((await api("reminder", sara.key)).json.reminder, null);
  assert.equal((await api("reminder-save", sara.key, PLAN)).status, 200);
  assert.deepEqual((await api("reminder", sara.key)).json.reminder, { days: [0, 2, 4], time: "08:00", after: "morning coffee", endpoint: PHONE });
  assert.equal((await api("reminder", omar.key)).json.reminder, null);
});

test("only a push service's address is ever called", async () => {
  for (const good of [PHONE, "https://fcm.googleapis.com/fcm/send/x", "https://updates.push.services.mozilla.com/wpush/v2/x", "https://wns2-by3p.notify.windows.com/w/?token=x"])
    assert.ok(knownService(good), good);
  for (const bad of ["http://web.push.apple.com/a", "https://127.0.0.1/a", "https://web.push.apple.com.evil.test/a", "https://evilpush.apple.com/a", "https://web.push.apple.com:8443/a", "", null])
    assert.ok(!knownService(bad), String(bad));
  for (const wrong of [{ endpoint: "https://10.0.0.1/" }, { days: [] }, { days: [7] }, { time: "8" }, { tz: "Nowhere/Town" }])
    assert.equal((await api("reminder-save", omar.key, { ...PLAN, ...wrong })).status, 400, JSON.stringify(wrong));
});

test("it is due on its days, at its time, where the learner is", () => {
  const r = /** @type {any} */ (reminderFrom(PLAN, "https://x.test", 0));
  const due = (/** @type {string} */ when, more = {}, learned = "") => dueFor({ ...r, ...more }, Date.parse(when), learned ? Date.parse(learned) : 0);
  assert.equal(due("2030-01-08T07:00:00Z"), "2030-01-08");
  assert.equal(due("2030-01-08T06:59:00Z"), "", "not before");
  assert.equal(due("2030-01-08T07:29:00Z"), "2030-01-08", "a restart later");
  assert.equal(due("2030-01-08T07:30:00Z"), "", "but not half an hour later");
  assert.equal(due("2030-01-09T07:00:00Z"), "", "nor on a Wednesday");
  assert.equal(due("2030-07-09T06:00:00Z"), "2030-07-09", "eight o'clock in summer too");
  assert.equal(due("2030-01-08T13:00:00Z", { tz: "America/New_York" }), "2030-01-08");
  assert.equal(due("2030-01-08T07:05:00Z", { sentOn: "2030-01-08" }), "", "once");
  assert.equal(due("2030-01-08T07:05:00Z", {}, "2030-01-08T05:00:00Z"), "", "practised already today");
  assert.equal(due("2030-01-08T07:05:00Z", {}, "2030-01-07T20:00:00Z"), "2030-01-08", "last night is not today");
  assert.equal(due("2030-01-08T07:05:00Z", { at: Date.parse("2030-01-08T07:03:00Z") }), "", "set a moment ago, for next time");
});

test("what is sent carries nothing, is signed with the site's key, and goes once", async () => {
  const { calls, send } = service(201);
  assert.equal(await sendDue({ now: NEXT, send, log: quiet }), 1);
  assert.equal(await sendDue({ now: NEXT + 60000, send, log: quiet }), 0);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, PHONE);
  assert.equal(calls[0].init.body, undefined);
  assert.equal(calls[0].init.headers.ttl, "7200");
  const m = /^vapid t=([^.]+)\.([^.]+)\.([^,]+), k=(.+)$/.exec(calls[0].init.headers.authorization);
  assert.ok(m);
  assert.equal(m[4], await publicKey());
  const claims = JSON.parse(Buffer.from(m[2], "base64url").toString());
  assert.equal(claims.aud, "https://web.push.apple.com");
  assert.ok(claims.exp > NEXT / 1000 && claims.exp <= NEXT / 1000 + 86400);
  assert.match(claims.sub, /^https:\/\//);
  assert.ok(!JSON.stringify(calls).includes("coffee"));
  const point = Buffer.from(m[4], "base64url");
  assert.equal(point.length, 65);
  const key = createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: point.subarray(1, 33).toString("base64url"), y: point.subarray(33).toString("base64url") } });
  assert.ok(verify("sha256", Buffer.from(`${m[1]}.${m[2]}`), { key, dsaEncoding: "ieee-p1363" }, Buffer.from(m[3], "base64url")));
});

test("a failure is tried again; a device that is gone is forgotten", async () => {
  await api("reminder-save", sara.key, PLAN);
  assert.equal(await sendDue({ now: NEXT, send: service(503).send, log: quiet }), 0);
  assert.equal(await sendDue({ now: NEXT + 60000, send: service(201).send, log: quiet }), 1);
  await api("reminder-save", sara.key, PLAN);
  await sendDue({ now: NEXT, send: service(410).send, log: quiet });
  assert.equal(await reminderOf(sara.user.handle), null);
});

test("a changed address is passed on; one phone rings for one person", async () => {
  await api("reminder-save", sara.key, PLAN);
  await api("reminder-move", sara.key, { was: "https://web.push.apple.com/other", endpoint: `${PHONE}2`, tz: "Asia/Tokyo" });
  assert.equal((await reminderOf(sara.user.handle))?.tz, "Europe/Paris", "another device's is left alone");
  await api("reminder-move", sara.key, { was: PHONE, endpoint: `${PHONE}2`, tz: "Asia/Tokyo" });
  const moved = await reminderOf(sara.user.handle);
  assert.equal(moved?.endpoint, `${PHONE}2`);
  assert.equal(moved?.tz, "Asia/Tokyo");
  await api("reminder-save", omar.key, { ...PLAN, endpoint: `${PHONE}2` });
  assert.equal(await reminderOf(sara.user.handle), null);
});

test("it is stopped by its owner, and goes with the account", async () => {
  await api("reminder-save", sara.key, PLAN);
  await api("reminder-drop", sara.key, {});
  assert.equal(await reminderOf(sara.user.handle), null);
  await api("delete-account", omar.key, {});
  assert.equal(await reminderOf(omar.user.handle), null);
});

test("the words, and where it can be shown", () => {
  assert.equal(reminderWords("morning coffee"), "After morning coffee: time for a little practice.");
  assert.equal(reminderWords(" After lunch "), "After lunch: time for a little practice.");
  assert.equal(reminderWords(""), "Time for a little practice.");
  assert.equal(planLine({ days: [0, 2, 4], time: "08:00", after: "" }), "Sun, Tue and Thu at 08:00");
  assert.equal(planLine({ days: [0, 1, 2, 3, 4, 5, 6], time: "20:30", after: "dinner" }), "Every day at 20:30, after dinner");
  const env = { ua: "iPhone", touch: 5, installed: false, push: false, permission: "denied" };
  assert.equal(reminderHere(env), "install");
  assert.equal(reminderHere({ ...env, installed: true, push: true, permission: "default" }), "yes");
  assert.equal(reminderHere({ ...env, installed: true }), "no");
  assert.equal(reminderHere({ ...env, ua: "Android", push: true }), "blocked");
});

test("the worker always shows something, and in the words left for it", async () => {
  const source = await readFile(new URL("../public/reminder-sw.js", import.meta.url), "utf8");
  for (const [held, body] of [[{ words: "After lunch: time for a little practice." }, "After lunch: time for a little practice."], [null, "Time for a little practice."]]) {
    /** @type {Record<string, (e: any) => void>} */
    const on = {};
    /** @type {any[]} */
    const shown = [];
    vm.runInNewContext(source, {
      self: { addEventListener: (/** @type {string} */ k, /** @type {any} */ f) => (on[k] = f), registration: { showNotification: async (/** @type {any[]} */ ...a) => shown.push(a) } },
      caches: { open: async () => ({ match: async () => held && { json: async () => held } }) },
    });
    /** @type {Promise<any> | undefined} */
    let wait;
    on.push({ waitUntil: (/** @type {any} */ p) => (wait = p) });
    await wait;
    assert.equal(shown.length, 1);
    assert.equal(shown[0][1].body, body);
    assert.equal(shown[0][1].silent, true);
  }
});
