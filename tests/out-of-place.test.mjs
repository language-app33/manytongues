// @ts-check
/*
 * What audit 11 asked for beside the door it closed: Super admin lists the
 * people on a course of a space they have no place in, and takes them off;
 * an upload is kept only under its own name; a teacher code is longer.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { nameOfFile } from "./helpers.mjs";

test("people out of place are listed and taken off; uploads are named right; teacher codes are longer", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "out-of-place-"));
  process.env.DATA_DIR = dir;
  process.env.ADMIN_KEY = "out-of-place-admin";
  const { createApp } = await import("../server/index.js");
  const server = createApp();
  await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
  after(async () => { await new Promise((r) => server.close(() => r(undefined))); await rm(dir, { recursive: true, force: true }); });
  const { port } = /** @type {import("node:net").AddressInfo} */ (server.address());
  const api = async (/** @type {string} */ action, /** @type {string} */ key, /** @type {any} */ body = {}, org = "") => {
    const r = await fetch(`http://127.0.0.1:${port}/api/courses?action=${action}`, { method: "POST", headers: { "content-type": "application/json", ...(key ? { "x-key": key } : {}), ...(org ? { "x-org": org } : {}) }, body: JSON.stringify(body) });
    return { status: r.status, json: await r.json() };
  };
  const owner = (await api("signup", "", { displayName: "Owner" })).json.key;
  await api("claim-admin", owner, { adminKey: "out-of-place-admin" });
  const here = (await api("create-course", owner, { title: "Here", language: "ar-PS" })).json.course;
  const other = (await api("admin-create-org", owner, { name: "Other", slug: "other-school", adminName: "Olga" })).json;
  const strays = async () => (await api("admin-strays", owner)).json.strays;

  assert.match(here.teacherCode, /^([a-z]+-){5}[0-9a-f]{4}$/, "five words");
  assert.match(here.code, /^([a-z]+-){3}[0-9a-f]{4}$/, "the class code as it was");
  const again = (await api("admin-new-code", owner, { courseId: here.id, which: "teacher" })).json.code;
  assert.match(again, /^([a-z]+-){5}[0-9a-f]{4}$/, "a new one too");

  /* Somebody in their own right, in the space the course is in: no stray. */
  const layla = (await api("signup", "", { displayName: "Layla", code: again })).json;
  assert.ok(layla.key, JSON.stringify(layla));
  assert.deepEqual(await strays(), []);

  /* An account another space made, teaching here. */
  const made = (await api("admin-create-user", other.key, { displayName: "Made" })).json;
  assert.equal((await api("join-course", made.key, { code: again })).status, 200);
  /* And one on the course without being in its space at all. */
  const lone = (await api("admin-create-user", other.key, { displayName: "Lone" })).json;
  const { getStore } = await import("../server/store.js");
  const store = getStore("arabic-courses");
  const course = JSON.parse(String(await store.get(`course:${here.id}`, { type: "text" })));
  course.students.push(lone.user.handle);
  await store.set(`course:${here.id}`, JSON.stringify(course));

  const rows = await strays();
  const why = Object.fromEntries(rows.map((/** @type {any} */ r) => [r.name, [r.why, r.teaches, r.home, r.course]]));
  assert.deepEqual(why, { Made: ["made-outside", true, "Other", "Here"], Lone: ["not-in", false, "Other", "Here"] });

  assert.equal((await api("admin-strays", other.key)).status, 403, "an App admin's alone");
  assert.equal((await api("admin-stray-off", other.key, { courseId: here.id, handle: layla.user.handle })).status, 403);
  for (const r of rows) assert.equal((await api("admin-stray-off", owner, { courseId: r.courseId, handle: r.handle })).status, 200);
  assert.deepEqual(await strays(), []);
  const left = JSON.parse(String(await store.get(`course:${here.id}`, { type: "text" })));
  assert.ok(left.teachers.includes(layla.user.handle), "and nobody else is taken off");

  const sound = "data:audio/webm;codecs=opus;base64,AAAABBBB";
  const picture = "data:image/png;base64,iVBORw0KGgo=";
  for (const [action, data] of [["put-clip", sound], ["put-image", picture]]) {
    const wrong = await api(action, owner, { hash: "a".repeat(64), data });
    assert.deepEqual([wrong.status, wrong.json.error], [400, "bad-hash"], `${action} under another file's name`);
    assert.equal((await api(action, owner, { hash: nameOfFile(data), data })).status, 200, `${action} under its own`);
  }
});
