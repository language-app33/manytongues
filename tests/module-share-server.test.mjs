/*
 * Sharing a module with a student (0.848): `module-share` answers the
 * students who have a module, each with their own sign-in code, to the
 * people who may send them a link to it — teachers of a course that
 * carries it, space admins and the App admin — and to nobody else.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-modshare-"));
process.env.DATA_DIR = dir;
process.env.ADMIN_KEY = "modshare-admin";
const { createApp } = await import("../server/index.js");

const server = createApp();
await new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(undefined)));
const at = /** @type {import("node:net").AddressInfo} */ (server.address());
const origin = `http://127.0.0.1:${at.port}`;
after(async () => {
  await new Promise((resolve) => server.close(() => resolve(undefined)));
  await rm(dir, { recursive: true, force: true });
});

/**
 * @param {string} action
 * @param {{ key?: string, body?: unknown, params?: Record<string, string>, org?: string }} [o]
 */
async function api(action, { key, body, params, org } = {}) {
  const url = new URL(`${origin}/api/courses`);
  url.searchParams.set("action", action);
  for (const [k, v] of Object.entries(params || {})) url.searchParams.set(k, v);
  const headers = /** @type {Record<string, string>} */ ({ "content-type": "application/json" });
  if (key) headers["x-key"] = key;
  if (org) headers["x-org"] = org;
  const res = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
}

/** @param {string} name */
async function signup(name) {
  const r = await api("signup", { body: { displayName: name } });
  assert.equal(r.status, 200);
  return { key: r.json.key, handle: r.json.user.handle };
}

const whoami = (/** @type {string} */ key, viaLink = false) =>
  api("whoami", { key, params: viaLink ? { via: "link" } : {} });

/** Someone made by the App admin, on a course with these roles. */
async function person(/** @type {string} */ name, /** @type {string} */ courseId, /** @type {string[]} */ roles, org = "") {
  const r = await api("admin-create-user", { key: admin.key, org, body: { displayName: name, courseId, roles } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return { key: r.json.key, handle: r.json.user.handle, name };
}

const share = (/** @type {string} */ key, /** @type {string} */ moduleId, org = "") =>
  api("module-share", { key, org, body: { moduleId } });

const card = (/** @type {string} */ word) => ({ id: "", lang: "ar-PS", forms: [{ ar: word, en: word, lat: word }] });

/* ---------------------------------------------------------------- setup */

const admin = await signup("Owner");
assert.equal((await api("claim-admin", { key: admin.key, body: { adminKey: "modshare-admin" } })).status, 200);

const made = await api("admin-create-org", { key: admin.key, body: { name: "Lingua", slug: "lingua", adminName: "Rana" } });
assert.equal(made.status, 200, JSON.stringify(made.json));
const B = made.json.org.id;
const bAdmin = { key: made.json.key, handle: made.json.admin.handle };

const courseA = (await api("create-course", { key: admin.key, body: { title: "Course A", language: "ar-PS" } })).json.course;
const courseB = (await api("create-course", { key: admin.key, body: { title: "Course B", language: "ar-PS" } })).json.course;
const courseC = (await api("create-course", { key: admin.key, body: { title: "Course C", language: "ar-PS" } })).json.course;

/* A teacher of A who is on A as a student too; a teacher of B; one of C. */
const teacherA = await person("Tariq", courseA.id, ["teacher", "student"]);
const teacherB = await person("Badr", courseB.id, ["teacher"]);
const teacherC = await person("Cala", courseC.id, ["teacher"]);
/* Students of A; one on B as well; one on B alone. */
const lina = await person("Lina", courseA.id, ["student"]);
const both = await person("Basma", courseA.id, ["student"]);
assert.equal((await api("assign-student", { key: admin.key, body: { courseId: courseB.id, handle: both.handle } })).status, 200);
const onlyB = await person("Omar", courseB.id, ["student"]);
/* One who is in space B too; one who runs space B; one suspended here. */
const mona = await person("Mona", courseA.id, ["student"]);
assert.equal((await api("join-space", { key: mona.key, body: { code: made.json.org.inviteCode } })).status, 200);
const rami = await person("Rami", courseA.id, ["student"]);
assert.equal((await api("join-space", { key: rami.key, body: { code: made.json.org.inviteCode } })).status, 200);
assert.equal((await api("admin-org-admins", { key: admin.key, body: { id: B, add: rami.handle } })).status, 200);
const sus = await person("Suha", courseA.id, ["student"]);
assert.equal((await api("admin-suspend-user", { key: admin.key, body: { handle: sus.handle } })).status, 200);
/* A space admin of this space (main). */
const sara = await person("Sara", "", []);
assert.equal((await api("admin-org-admins", { key: admin.key, body: { id: "main", add: sara.handle } })).status, 200);

/* The deck, on courses A and B. */
const deck = (await api("create-deck", { key: teacherA.key, body: { title: "Greetings", lang: "ar-PS" } })).json.deck;
assert.ok(deck && deck.id);
assert.equal((await api("attach-deck", { key: teacherA.key, body: { deckId: deck.id, courseId: courseA.id } })).status, 200);
assert.equal((await api("attach-deck", { key: admin.key, body: { deckId: deck.id, courseId: courseB.id } })).status, 200);

const handlesOf = (/** @type {any} */ r) => r.json.students.map((/** @type {any} */ s) => s.handle).sort();
const rowOf = (/** @type {any} */ r, /** @type {string} */ h) => r.json.students.find((/** @type {any} */ s) => s.handle === h);

/* --------------------------------------------------------------- tests */

test("a teacher of a course carrying the deck gets each student, with a code that signs them in", async () => {
  const r = await share(teacherA.key, deck.id);
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.ok, true);
  assert.equal(r.json.slug, "main");
  assert.equal(r.json.draft, false);
  assert.deepEqual(handlesOf(r), [both.handle, lina.handle, mona.handle, rami.handle].sort());
  const names = r.json.students.map((/** @type {any} */ s) => s.name);
  assert.deepEqual(names, names.slice().sort((/** @type {string} */ a, /** @type {string} */ b) => a.localeCompare(b)), "sorted by name");
  for (const s of r.json.students) assert.ok(!!s.linkKey !== !!s.why, `exactly one of a code and a reason: ${JSON.stringify(s)}`);
  const row = rowOf(r, lina.handle);
  assert.equal(row.name, "Lina");
  assert.match(row.linkKey, /-/);
  const signed = await whoami(row.linkKey, true);
  assert.equal(signed.status, 200, JSON.stringify(signed.json));
  assert.equal(signed.json.user.handle, lina.handle);
});

test("the teacher is not listed among their own students; a suspended student is not listed", async () => {
  const r = await share(teacherA.key, deck.id);
  assert.ok(!handlesOf(r).includes(teacherA.handle));
  assert.ok(!handlesOf(r).includes(sus.handle));
});

test("someone running a space, or in two, is listed with the reason and no code", async () => {
  const r = await share(teacherA.key, deck.id);
  assert.deepEqual({ ...rowOf(r, rami.handle) }, { handle: rami.handle, name: "Rami", linkKey: "", why: "runs-space" });
  assert.deepEqual({ ...rowOf(r, mona.handle) }, { handle: mona.handle, name: "Mona", linkKey: "", why: "many-spaces" });
  const asAdmin = await share(admin.key, deck.id);
  assert.equal(asAdmin.status, 200);
  assert.equal(rowOf(asAdmin, mona.handle).why, "many-spaces", "also when the App admin asks");
  assert.equal(rowOf(asAdmin, mona.handle).linkKey, "");
});

test("a student, and a teacher of a course without the module, are refused", async () => {
  for (const who of [lina, teacherC]) {
    const r = await share(who.key, deck.id);
    assert.equal(r.status, 403);
    assert.equal(r.json.error, "not-teaching");
  }
});

test("a space admin and the App admin get everyone on every course carrying it", async () => {
  for (const who of [sara, admin]) {
    const r = await share(who.key, deck.id);
    assert.equal(r.status, 200, JSON.stringify(r.json));
    assert.deepEqual(handlesOf(r), [both.handle, lina.handle, mona.handle, onlyB.handle, rami.handle, teacherA.handle].sort());
  }
});

test("a teacher of course A never sees a student only on course B, though B carries the module", async () => {
  const a = await share(teacherA.key, deck.id);
  assert.ok(!handlesOf(a).includes(onlyB.handle));
  const b = await share(teacherB.key, deck.id);
  assert.equal(b.status, 200);
  assert.deepEqual(handlesOf(b), [both.handle, onlyB.handle].sort());
});

test("a unit not yet published answers draft and nobody; once published, its students", async () => {
  const unit = (await api("create-unit", { key: teacherA.key, body: { courseId: courseA.id, title: "Unit one" } })).json.deck;
  assert.ok(unit && unit.unit);
  const saved = await api("save-card", { key: teacherA.key, body: { card: card("salam"), decks: [unit.id] } });
  assert.equal(saved.status, 200, JSON.stringify(saved.json));
  const before = await share(teacherA.key, unit.id);
  assert.equal(before.status, 200);
  assert.equal(before.json.draft, true);
  assert.deepEqual(before.json.students, []);
  assert.equal((await api("publish-unit", { key: teacherA.key, body: { courseId: courseA.id, deckId: unit.id } })).status, 200);
  const after = await share(teacherA.key, unit.id);
  assert.equal(after.json.draft, false);
  assert.ok(handlesOf(after).includes(lina.handle));
});

test("a module in My space is refused; an unknown one and another space's read as missing", async () => {
  const mine = (await api("create-deck", { key: teacherA.key, body: { title: "Prep", lang: "ar-PS", personal: true } })).json.deck;
  const personal = await share(teacherA.key, mine.id);
  assert.equal(personal.status, 400);
  assert.equal(personal.json.error, "personal");
  const unknown = await share(teacherA.key, "dnothere");
  assert.equal(unknown.status, 404);
  assert.equal(unknown.json.error, "no-deck");
  const elsewhere = (await api("create-deck", { key: bAdmin.key, org: B, body: { title: "Elsewhere", lang: "ar-PS" } })).json.deck;
  assert.ok(elsewhere && elsewhere.id);
  const other = await share(teacherA.key, elsewhere.id);
  assert.equal(other.status, 404);
  assert.equal(other.json.error, "no-deck");
});
