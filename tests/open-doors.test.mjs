/*
 * What a site open to anybody has to stand (0.931): strangers storing
 * things, strangers guessing, many people at once, many spaces, and a
 * nightly copy of any size.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdtemp, rm, writeFile, mkdir, readFile } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { mainInviteCode, must } from "./helpers.mjs";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-doors-"));
process.env.DATA_DIR = dir;
process.env.ADMIN_KEY = "letmein";
const { createApp } = await import("../server/index.js");
const { getStore } = await import("../server/store.js");
const { retireMySpace } = await import("../server/api/courses.js");
const limits = await import("../server/limits.js");
const { packFolder, unpackInto } = await import("../server/nightly.js");

const server = createApp();
await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
const port = /** @type {import("node:net").AddressInfo} */ (server.address()).port;
const origin = `http://127.0.0.1:${port}`;
after(async () => {
  server.closeAllConnections();
  await new Promise((r) => server.close(() => r(undefined)));
  await rm(dir, { recursive: true, force: true });
});

const sha = (/** @type {string} */ s) => createHash("sha256").update(s).digest("hex");
/** @param {string} action @param {{ key?: string, body?: unknown, from?: string, org?: string }} [o] */
async function call(action, { key, body, from, org } = {}) {
  /** @type {Record<string, string>} */
  const headers = { "content-type": "application/json" };
  if (key) headers["x-key"] = key;
  if (from) headers["x-forwarded-for"] = from;
  if (org) headers["x-org"] = org;
  const res = await fetch(`${origin}/api/courses?action=${action}`, {
    method: body ? "POST" : "GET", headers, body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json() };
}
const code = await mainInviteCode(origin, "letmein");
const store = getStore("arabic-courses");

test("the sync door stores nothing for somebody with no account", async () => {
  const send = (/** @type {string} */ token, /** @type {string} */ q = "") => fetch(`${origin}/api/sync${q}`, {
    method: "POST", headers: { "x-sync-token": token }, body: JSON.stringify({ data: q ? "x" : { items: [{ id: "a" }] } }),
  });
  const nobody = sha("nobody");
  assert.equal((await send(nobody)).status, 401);
  assert.equal((await send(nobody, "?audio=c1")).status, 401);
  const me = await call("signup", { body: { displayName: "Sara", code } });
  assert.equal((await send(sha(me.json.key))).status, 200);
  assert.equal(me.json.user.syncToken, sha(me.json.key));
});

test("wrong codes are slowed down by where they come from, and nobody else is", async () => {
  limits.forgiveAll();
  const guess = (/** @type {number} */ n, /** @type {string} */ from) =>
    call("signup", { from, body: { displayName: "x", code: `amber-cedar-${n}` } });
  for (let i = 0; i < limits.MAX_WRONG; i++) assert.equal((await guess(i, "9.9.9.9")).status, 403);
  assert.equal((await guess(999, "9.9.9.9")).status, 429);
  /* The right one too, or its answer would say which it was. */
  assert.equal((await call("signup", { from: "9.9.9.9", body: { displayName: "x", code } })).status, 429);
  assert.equal((await call("signup", { from: "8.8.8.8", body: { displayName: "x", code } })).status, 200);
});

test("a phone sending one replaced key for days locks nobody out", async () => {
  limits.forgiveAll();
  for (let i = 0; i < limits.MAX_WRONG * 2; i++) {
    assert.equal((await call("whoami", { key: "the-same-old-key", from: "7.7.7.7" })).status, 401);
  }
  /* Different ones are guesses, at whichever action they are tried. */
  for (let i = 0; i < limits.MAX_WRONG; i++) await call("my-courses", { key: `guess-${i}`, from: "7.7.7.7" });
  assert.equal((await call("my-courses", { key: "guess-more", from: "7.7.7.7" })).status, 429);
  limits.forgiveAll();
});

test("a place that guesses waits everywhere, except for keys that already work there (audit 12)", async () => {
  limits.forgiveAll();
  const inClass = (await call("signup", { body: { displayName: "In class", code } })).json;
  const other = (await call("signup", { body: { displayName: "Elsewhere", code } })).json;
  const at = "4.3.2.1";
  const sync = (/** @type {string} */ token, method = "GET") => fetch(`${origin}/api/sync`, {
    method, headers: { "x-sync-token": token, "x-forwarded-for": at }, ...(method === "POST" ? { body: JSON.stringify({ data: { items: [{ id: "a" }] } }) } : {}),
  }).then((r) => r.status);
  assert.equal((await call("my-courses", { key: inClass.key, from: at })).status, 200);
  for (let i = 0; i < limits.MAX_WRONG; i++) assert.equal(await sync(sha(`no-${i}`)), 200);
  assert.equal(await sync(sha("no-more")), 429);
  for (const method of ["GET", "POST", "DELETE"]) assert.equal(await sync(sha(other.key), method), 429, method);
  /* The right key of somebody else is answered as a wrong one is. */
  for (const action of ["my-courses", "whoami", "my-decks"]) {
    assert.deepEqual(await call(action, { key: other.key, from: at }), await call(action, { key: "wrong", from: at }));
    assert.equal((await call(action, { key: other.key, from: at })).status, 429, action);
    assert.equal((await call(action, { key: inClass.key, from: at })).status, 200, action);
  }
  assert.equal(await sync(sha(inClass.key)), 200);
  /* A code is a guess whoever types it. */
  assert.equal((await call("join-course", { key: inClass.key, from: at, body: { code: "amber" } })).status, 429);
  /* Anywhere else it works. */
  assert.equal((await call("whoami", { key: other.key, from: "4.3.2.2" })).status, 200);
  limits.forgiveAll();
});

test("the admin key can't be guessed at, from however many places", async () => {
  limits.forgiveAll();
  const me = await call("signup", { body: { displayName: "Omar", code } });
  for (let i = 0; i < limits.MAX_WRONG_ADMIN; i++) {
    assert.equal((await call("claim-admin", { key: me.json.key, from: `5.5.5.${i}`, body: { adminKey: `no-${i}` } })).status, 401);
  }
  assert.equal((await call("claim-admin", { key: me.json.key, from: "6.6.6.6", body: { adminKey: "letmein" } })).status, 429);
  limits.forgiveAll();
});

test("where a request came from: the first address given, a whole IPv6 network as one", () => {
  assert.equal(limits.placeOf("1.2.3.4, 10.0.0.1", "10.0.0.9"), "1.2.3.4");
  assert.equal(limits.placeOf(null, "::ffff:10.0.0.9"), "10.0.0.9");
  assert.equal(limits.placeOf("2001:db8:1:2:aaaa::1"), limits.placeOf("2001:0db8:1:2:bbbb:c:d:e"));
  assert.notEqual(limits.placeOf("2001:db8:1:2::1"), limits.placeOf("2001:db8:1:3::1"));
  /* Ten minutes on, forgiven. */
  for (let i = 0; i < limits.MAX_WRONG; i++) limits.wasWrong("p", String(i), 1000);
  assert.equal(limits.mustWait("p", limits.MAX_WRONG, 2000), true);
  assert.equal(limits.mustWait("p", limits.MAX_WRONG, 1000 + limits.WINDOW_MS), false);
});

test("an upload dropped half way gives back what it held", async () => {
  const s = net.connect(port, "127.0.0.1");
  s.on("error", () => {});
  s.write(`POST /api/sync HTTP/1.1\r\nhost: x\r\ncontent-length: 5000000\r\n\r\n${"x".repeat(400000)}`);
  const until = async (/** @type {() => boolean} */ ok) => {
    for (let i = 0; i < 100 && !ok(); i++) await new Promise((r) => setTimeout(r, 20));
    return ok();
  };
  assert.ok(await until(() => limits.hand.now > 100000), "it was never counted");
  s.destroy();
  assert.ok(await until(() => limits.hand.now === 0), "it was never given back");
});

test("a list is made from its own space's records, whatever else the site holds", async () => {
  const boss = await call("signup", { body: { displayName: "Boss", code } });
  await call("claim-admin", { key: boss.json.key, body: { adminKey: "letmein" } });
  /** @type {any[]} */
  const spaces = [];
  for (const slug of ["alpha-school", "beta-school"]) {
    const made = await call("admin-create-org", { key: boss.json.key, body: { name: slug, slug, adminName: slug } });
    const key = made.json.key;
    const course = await call("create-course", { key, body: { title: slug, language: "ar-PS" } });
    await call("assign-teacher", { key, body: { courseId: course.json.course.id, handle: made.json.admin.handle } });
    const deck = await call("create-deck", { key, body: { title: `${slug} deck`, lang: "ar-PS" } });
    assert.equal(deck.status, 200, JSON.stringify(deck.json));
    spaces.push({ key, course: course.json.course, deck: deck.json.deck });
  }
  const [a, b] = spaces;
  /* A record of the other space nobody could read: what its own space says
     is wrong is not this one's to meet. */
  await writeFile(path.join(store.directory, encodeURIComponent(`deck:${b.deck.id}`)), "{ torn");
  for (const action of ["my-decks", "my-cards", "admin-overview"]) {
    assert.equal((await call(action, { key: a.key })).status, 200, action);
  }
  assert.deepEqual((await call("my-decks", { key: a.key })).json.decks.map((/** @type {any} */ d) => d.id), [a.deck.id]);
  assert.equal((await call("my-decks", { key: b.key })).status, 500);
  const seen = (await call("admin-overview", { key: a.key })).json;
  assert.deepEqual(seen.users.map((/** @type {any} */ u) => u.displayName), ["alpha-school"]);
  /* Someone who joins is there at once. */
  const joined = await call("signup", { body: { displayName: "New pupil", code: a.course.code } });
  assert.equal(joined.status, 200);
  assert.ok((await call("admin-overview", { key: a.key })).json.users.some((/** @type {any} */ u) => u.displayName === "New pupil"));
  await store.delete(`deck:${b.deck.id}`);
});

test("My space is cleared without going through everybody a second time", async () => {
  await retireMySpace();
  const stamp = JSON.parse(must(await store.get("stamp:personal-owners"), "the stamp"));
  assert.deepEqual(stamp, { all: true, owners: [] });
  const me = await call("signup", { body: { displayName: "Late phone", code } });
  await store.set("deck:late", JSON.stringify({ id: "late", owner: me.json.user.handle, org: "main", personal: true, cardIds: [] }));
  /* Not written down, as nothing the server writes can be: it is not looked for. */
  assert.equal(await retireMySpace(), 0);
  await store.delete("deck:late");
});

test("no more than a few files are open at once, and everybody is answered", async () => {
  const s = getStore("many");
  for (let i = 0; i < 300; i++) await s.set(`k${i}`, String(i));
  const got = await Promise.all(Array.from({ length: 6000 }, (_, i) => s.get(`k${i % 300}`)));
  assert.ok(got.every((v, i) => v === String(i % 300)));
  /* A read that fails gives its place back. */
  await mkdir(path.join(s.directory, "dir"), { recursive: true });
  await Promise.all(Array.from({ length: 200 }, () => s.get("dir").catch(() => null)));
  assert.equal(await s.get("k7"), "7");
});

test("a nightly copy is put back line by line, long lines and split letters whole", async () => {
  const src = path.join(dir, "..", `${path.basename(dir)}-src`);
  const out = `${src}-out`;
  const file = `${src}.mtbak`;
  try {
    await mkdir(src, { recursive: true });
    const big = "بيت ".repeat(400000);
    await writeFile(path.join(src, "big"), big);
    await writeFile(path.join(src, "empty"), "");
    await packFolder(src, file, "p");
    const done = await unpackInto(file, out, "p");
    assert.equal(done.files, 2);
    assert.equal(await readFile(path.join(out, "big"), "utf8"), big);
    assert.equal(await readFile(path.join(out, "empty"), "utf8"), "");
  } finally {
    for (const x of [src, out, file]) await rm(x, { recursive: true, force: true });
  }
});
