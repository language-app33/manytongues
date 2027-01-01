/*
 * What a space may store, and ending one's own space (0.932; the public
 * launch, 7a and 1a).
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createHash, randomBytes } from "node:crypto";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { mainInviteCode } from "./helpers.mjs";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-storage-"));
process.env.DATA_DIR = dir;
process.env.ADMIN_KEY = "letmein";
const { createApp } = await import("../server/index.js");
const { getStore } = await import("../server/store.js");
const server = createApp();
await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
const origin = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`;
after(async () => {
  server.closeAllConnections();
  await new Promise((r) => server.close(() => r(undefined)));
  await rm(dir, { recursive: true, force: true });
});

/** @param {string} action @param {string} [key] @param {unknown} [body] @param {string} [org] */
async function call(action, key, body, org) {
  const res = await fetch(`${origin}/api/courses?action=${action}`, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", ...(key ? { "x-key": key } : {}), ...(org ? { "x-org": org } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json() };
}
const code = await mainInviteCode(origin, "letmein");
const boss = (await call("signup", "", { displayName: "Boss", code })).json;
await call("claim-admin", boss.key, { adminKey: "letmein" });

let n = 0;
/** A space with its admin, who teaches a course in it. @param {string} slug */
async function space(slug) {
  const made = (await call("admin-create-org", boss.key, { name: slug, slug, adminName: slug })).json;
  const course = (await call("create-course", made.key, { title: slug, language: "ar-PS" })).json.course;
  await call("assign-teacher", made.key, { courseId: course.id, handle: made.admin.handle });
  return { id: made.org.id, name: slug, key: made.key, handle: made.admin.handle, course };
}
/** A recording of this many bytes. @param {number} bytes */
function clip(bytes) {
  n += 1;
  const data = `data:audio/webm;base64,${randomBytes(bytes).toString("base64")}`;
  return { data, hash: createHash("sha256").update(`${n}`).digest("hex") };
}
const card = (/** @type {string[]} */ clips, /** @type {string} */ id = "") =>
  ({ id, lang: "ar-PS", forms: [{ id: "f1", ar: `كلمة${n}`, en: `word ${n}`, lat: "kilme", clips }] });
const MB = 1024 * 1024;

test("a space with a limit takes recordings up to it, and gives the room back", async () => {
  const s = await space("small-school");
  /* 50 MB until told otherwise, also in a space the App admin made, and
     the App admin is shown the same from outside it. */
  assert.equal((await call("space-storage", s.key)).json.storage.limit, 50 * MB);
  assert.equal((await call("space-storage", boss.key, undefined, s.id)).json.storage.limit, 50 * MB);
  const listed = async () => (await call("admin-orgs", boss.key)).json.orgs.find((/** @type {any} */ o) => o.id === s.id).limit;
  assert.equal(await listed(), 50 * MB);
  /* None, once chosen, stays none. */
  assert.equal((await call("admin-update-org", boss.key, { id: s.id, limitMb: 0 })).status, 200);
  assert.equal((await call("space-storage", s.key)).json.storage.limit, 0);
  assert.equal(await listed(), 0);
  assert.equal((await call("admin-update-org", s.key, { id: s.id, limitMb: 900 })).status, 403);
  assert.equal((await call("admin-update-org", boss.key, { id: s.id, limitMb: 1 })).status, 200);

  const [a, b, c] = [clip(500000), clip(400000), clip(300000)];
  assert.equal((await call("put-clip", s.key, a)).status, 200);
  assert.equal((await call("put-clip", s.key, b)).status, 200);
  /* Sent and on no card yet: counted all the same. */
  let now = (await call("space-storage", s.key)).json.storage;
  assert.ok(Math.abs(now.used - 900000) < 200, String(now.used));
  assert.equal(now.limit, MB);
  const full = await call("put-clip", s.key, c);
  assert.deepEqual([full.status, full.json.error], [413, "space-full"]);
  /* One already here is not a second one. */
  assert.equal((await call("put-clip", s.key, a)).status, 200);

  const saved = (await call("save-card", s.key, { card: card([a.hash]), decks: [] })).json.card;
  now = (await call("space-storage", s.key)).json.storage;
  assert.ok(Math.abs(now.by.recordings - 500000) < 100 && Math.abs(now.by.waiting - 400000) < 100, JSON.stringify(now));
  /* A day on, what never reached a card is let go of. */
  const store = getStore("arabic-courses");
  const recent = JSON.parse(String(await store.get(`recentmedia:${s.id}`)));
  await store.set(`recentmedia:${s.id}`, JSON.stringify(Object.fromEntries(Object.entries(recent).map(([h, r]) => [h, { ...r, at: 1 }]))));
  assert.equal((await call("put-clip", s.key, c)).status, 200);
  assert.equal((await call("delete-card", s.key, { cardId: saved.id })).status, 200);
  now = (await call("space-storage", s.key)).json.storage;
  assert.equal(now.by.recordings, 0);
});

test("only somebody who can make a card sends recordings and pictures", async () => {
  const s = await space("other-school");
  const pupil = (await call("signup", "", { displayName: "Pupil", code: s.course.code })).json;
  const refused = await call("put-clip", pupil.key, clip(1000));
  assert.deepEqual([refused.status, refused.json.error], [403, "not-teaching"]);
  assert.equal((await call("space-storage", pupil.key)).status, 403);
  assert.equal((await call("put-clip", s.key, clip(1000))).status, 200);
});

test("whoever runs a space alone can end it, and everything of it goes", async () => {
  const s = await space("ending-school");
  const kept = await space("staying-school");
  const pupil = (await call("signup", "", { displayName: "Pupil", code: s.course.code })).json;
  /* Somebody in both keeps their account. */
  const both = (await call("signup", "", { displayName: "Both", code: kept.course.code })).json;
  assert.equal((await call("join-course", both.key, { code: s.course.code })).status, 200);
  const ask = (/** @type {string} */ key, /** @type {string} */ id, /** @type {string} */ confirm) => call("admin-delete-org", key, { id, confirm });

  assert.equal((await ask(pupil.key, s.id, s.name)).status, 403);
  assert.equal((await ask(s.key, kept.id, kept.name)).status, 403, "somebody else's");
  assert.equal((await ask(s.key, s.id, "something else")).json.error, "confirm-name");
  await call("admin-org-admins", boss.key, { id: s.id, add: pupil.user.handle });
  assert.equal((await ask(s.key, s.id, s.name)).json.error, "other-admins");
  await call("admin-org-admins", boss.key, { id: s.id, remove: pupil.user.handle });

  assert.equal((await ask(s.key, s.id, s.name)).status, 200);
  assert.equal((await call("whoami", s.key)).status, 401);
  assert.equal((await call("whoami", pupil.key)).status, 401);
  assert.equal((await call("whoami", both.key)).status, 200);
  assert.equal((await call("org-info&slug=ending-school")).status, 404);
  assert.equal((await call("my-courses", kept.key)).json.courses.length, 1);
});

test("the App admin's account never goes with somebody's space", async () => {
  const s = await space("visited-school");
  await call("admin-add-member", boss.key, { handle: boss.user.handle, org: s.id });
  assert.equal((await call("admin-delete-org", s.key, { id: s.id, confirm: s.name })).json.error, "admin-inside");
  assert.equal((await call("whoami", boss.key)).status, 200);
});
