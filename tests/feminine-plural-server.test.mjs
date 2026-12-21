// @ts-check
/*
 * Where the feminine plural is switched (0.851): on the space, by any
 * teacher of it, for Arabic's two columns only — and every learner in the
 * space is told, with their material.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-fem-plural-"));
process.env.DATA_DIR = dir;
process.env.ADMIN_KEY = "fem-plural-admin";
const { createApp } = await import("../server/index.js");

const server = createApp();
await new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(undefined)));
const at = /** @type {import("node:net").AddressInfo} */ (server.address());
const origin = `http://127.0.0.1:${at.port}`;
after(async () => {
  await new Promise((resolve) => server.close(() => resolve(undefined)));
  await rm(dir, { recursive: true, force: true });
});

/** @param {string} action @param {{ key?: string, body?: unknown, params?: Record<string, string>, org?: string }} [o] */
async function api(action, { key, body, params, org } = {}) {
  const url = new URL(`${origin}/api/courses`);
  url.searchParams.set("action", action);
  for (const [k, v] of Object.entries(params || {})) url.searchParams.set(k, v);
  const headers = /** @type {Record<string, string>} */ ({ "content-type": "application/json" });
  if (key) headers["x-key"] = key;
  if (org) headers["x-org"] = org;
  const res = await fetch(url, { method: body === undefined ? "GET" : "POST", headers, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: res.status, json: await res.json() };
}
async function ok(/** @type {string} */ action, /** @type {any} */ o) {
  const r = await api(action, o);
  assert.equal(r.status, 200, `${action}: ${JSON.stringify(r.json)}`);
  return r.json;
}

const admin = (await api("signup", { body: { displayName: "Owner" } })).json;
await ok("claim-admin", { key: admin.key, body: { adminKey: "fem-plural-admin" } });

test("a teacher switches the feminine plural for the space; a student cannot; students are told", async () => {
  const course = (await ok("create-course", { key: admin.key, body: { title: "Arabic", language: "ar-PS" } })).course;
  const mk = async (/** @type {string} */ name, /** @type {string[]} */ roles) => {
    const r = await ok("admin-create-user", { key: admin.key, body: { displayName: name, courseId: course.id, roles } });
    return { key: r.key, handle: r.user.handle };
  };
  const t = await mk("Teacher", ["teacher"]);
  const s = await mk("Student", ["student"]);
  const before = await ok("my-material", { key: s.key });
  assert.deepEqual(before.columns, {});

  assert.equal((await api("set-space-columns", { key: s.key, body: { lang: "ar-PS", columns: ["they-f"] } })).status, 403);
  assert.equal((await api("set-space-columns", { key: t.key, body: { lang: "ar-PS", columns: ["he-f"] } })).status, 400);
  assert.equal((await api("set-space-columns", { key: t.key, body: { lang: "he-IL", columns: ["they-f"] } })).status, 400);

  const set = await ok("set-space-columns", { key: t.key, body: { lang: "ar-PS", columns: ["they-f"] } });
  assert.deepEqual(set.columns, ["they-f"]);
  const who = await ok("whoami", { key: t.key });
  assert.deepEqual(who.user.org.columns, { "ar-PS": ["they-f"] });

  /* A student holding the old version is sent everything again. */
  const after = await ok("my-material", { key: s.key, params: { version: before.version } });
  assert.notEqual(after.unchanged, true);
  assert.deepEqual(after.columns, { "ar-PS": ["they-f"] });

  /* Off again: nothing left on. */
  await ok("set-space-columns", { key: t.key, body: { lang: "ar-PS", columns: [] } });
  assert.deepEqual((await ok("my-material", { key: s.key })).columns, {});
});
