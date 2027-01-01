/* How teachers use the app, for Super admin (0.949). */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { mainInviteCode } from "./helpers.mjs";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-usage-"));
process.env.DATA_DIR = dir;
process.env.ADMIN_KEY = "letmein";
const { createApp } = await import("../server/index.js");
const { keepUsageMonth } = await import("../server/api/courses.js");
const { getStore } = await import("../server/store.js");
const server = createApp();
await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
const origin = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`;
after(async () => {
  server.closeAllConnections();
  await new Promise((r) => server.close(() => r(undefined)));
  await rm(dir, { recursive: true, force: true });
});
/** @param {string} action @param {string} [key] @param {unknown} [body] */
async function call(action, key, body) {
  const res = await fetch(`${origin}/api/courses?action=${action}`, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", ...(key ? { "x-key": key } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json() };
}
const code = await mainInviteCode(origin, "letmein");
const boss = (await call("signup", "", { displayName: "Boss", code })).json;
await call("claim-admin", boss.key, { adminKey: "letmein" });
const course = (await call("create-course", boss.key, { title: "Arabic", language: "ar-PS" })).json.course;
const layla = (await call("admin-create-user", boss.key, { displayName: "Layla", courseId: course.id, roles: ["teacher", "student"] })).json;
const sam = (await call("admin-create-user", boss.key, { displayName: "Sam", courseId: course.id, roles: ["student"] })).json;
const deck = (await call("create-deck", layla.key, { title: "Food", description: "", lang: "ar-PS" })).json.deck;
await call("save-card", layla.key, { card: { lang: "ar-PS", forms: [{ id: "f1", ar: "خبز", en: "bread", lat: "khubz" }] }, decks: [deck.id] });
const read = async () => (await call("admin-usage", boss.key)).json;
const kept = async (/** @type {string} */ h) => JSON.parse(String(await getStore("arabic-courses").get(`user:${h}`)));

test("each teacher's figures, and students only as figures", async () => {
  const before = (await read()).usage.students;
  const visits = async () => /** @type {any} */ (Object.values((await call("admin-counts", boss.key)).json.counts)[0]).here || 0;
  const seen = await visits();
  for (let i = 0; i < 3; i++) for (const p of [layla, sam]) assert.equal((await call("whoami", p.key)).status, 200);
  const { usage } = await read();
  const row = usage.teachers.find((/** @type {any} */ t) => t.name === "Layla");
  assert.deepEqual({ ...row, handle: "" }, { handle: "", name: "Layla", languages: ["ar-PS"], courses: 1, modules: 1, cards: 1, students: 1, days: 1, bytes: 0 });
  /* On her own course as a student too, and still not one. */
  assert.deepEqual(usage.students.languages, { "ar-PS": 1 });
  assert.equal(usage.students.n, before.n, "a teacher on her own course was taken for a student");
  assert.equal(await visits() - seen, 1, "a student's three looks in a day are one visit");
  assert.equal(usage.span, 1);
  assert.ok(!JSON.stringify(usage).includes("Sam"), "a student was named");
});

test("a teacher's days are the last thirty, and a student's are not kept", async () => {
  const day = (/** @type {number} */ n) => new Date(Date.now() - n * 86400000).toISOString().slice(0, 10);
  const u = await kept(layla.user.handle);
  await getStore("arabic-courses").set(`user:${u.handle}`, JSON.stringify({ ...u, days: [day(40), day(30), day(29), day(1)] }));
  await call("whoami", layla.key);
  assert.deepEqual((await kept(u.handle)).days, [day(29), day(1), day(0)]);
  const s = await kept(sam.user.handle);
  assert.equal(s.days, undefined);
});

test("only the App admin reads it, and nobody else is told who came when", async () => {
  assert.equal((await call("admin-usage", layla.key)).status, 403);
  const said = [await call("whoami", layla.key), await call("admin-overview", boss.key), await call("admin-everyone", boss.key)];
  for (const r of said) assert.ok(!/"days":/.test(JSON.stringify(r.json)));
});

test("a month is written over each day and ends as its last day was", async () => {
  const t = Date.UTC(2027, 0, 30, 12);
  assert.equal(await keepUsageMonth(t), true);
  assert.equal(await keepUsageMonth(t + 3600000), false);
  await call("save-card", layla.key, { card: { lang: "ar-PS", forms: [{ id: "f1", ar: "مي", en: "water", lat: "mayy" }] }, decks: [deck.id] });
  assert.equal(await keepUsageMonth(t + 86400000), true);
  assert.equal(await keepUsageMonth(t + 2 * 86400000), true);
  const { months } = await read();
  assert.deepEqual(Object.keys(months), ["2027-01", "2027-02"]);
  assert.equal(months["2027-01"].day, "2027-01-31");
  assert.equal(months["2027-01"].cards, 2);
  assert.ok(!JSON.stringify(months).includes("Layla"), "a month names somebody");
});
