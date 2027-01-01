// @ts-check
/*
 * A new account made by a space's admin goes onto a course of that space,
 * and of no other.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

test("a new account is put on a course of the space it is made in, and no other", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "new-account-"));
  process.env.DATA_DIR = dir;
  process.env.ADMIN_KEY = "new-account-admin";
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
  await api("claim-admin", owner, { adminKey: "new-account-admin" });
  const mine = (await api("create-course", owner, { title: "Here", language: "ar-PS" })).json.course;
  const other = (await api("admin-create-org", owner, { name: "Other", slug: "other-school", adminName: "Olga" })).json;
  assert.ok(other.key, JSON.stringify(other));
  const theirs = (await api("create-course", other.key, { title: "There", language: "ar-PS" })).json.course;
  assert.ok(theirs && theirs.id && theirs.org !== mine.org, "a course in the other space");

  const users = async () => (await api("admin-everyone", owner)).json.people.length;
  const before = await users();
  const refused = await api("admin-create-user", other.key, { displayName: "Stray", courseId: mine.id, roles: ["teacher", "student"] });
  assert.equal(refused.status, 404, JSON.stringify(refused.json));
  assert.equal(await users(), before, "and no account is left behind");
  const r = await fetch(`http://127.0.0.1:${port}/api/courses?action=course-decks&course=${mine.id}`, { headers: { "x-key": owner } });
  const got = await r.json();
  const seen = got.course; assert.ok(seen, JSON.stringify(got));
  assert.deepEqual([seen.teachers, seen.students], [mine.teachers, mine.students], "the course's lists are as they were");

  const made = await api("admin-create-user", other.key, { displayName: "Theirs", courseId: theirs.id, roles: ["teacher"] });
  assert.equal(made.status, 200, JSON.stringify(made.json));
  const r2 = await fetch(`http://127.0.0.1:${port}/api/courses?action=course-decks&course=${theirs.id}`, { headers: { "x-key": other.key } });
  const list = (await r2.json()).course;
  assert.ok(list.teachers.includes(made.json.user.handle), "their own course takes the new account");
});
