// @ts-check
/*
 * A backup tells the truth about itself (0.767; docs/AUDIT-stability-0.759.md,
 * findings 43 to 45 and 47, and 0.601 finding 13).
 *
 * Against the real server on a scratch store, with the file made by the
 * app's own code: Verify must find what has been taken out of a file or
 * changed in it, of every kind; a record the server cannot read must be
 * named in the file rather than skipped or allowed to stop the backup; and
 * an emptied record must never read as one that was never written.
 *
 * Its own file and store: it damages records on disk.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile, mkdir, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-backup-truth-"));
process.env.DATA_DIR = dir;
const ADMIN_KEY = "truth-admin";
process.env.ADMIN_KEY = ADMIN_KEY;
const { createApp } = await import("../server/index.js");
const { getStore } = await import("../server/store.js");
const { buildOnce, nameOfFile } = await import("./helpers.mjs");

const server = createApp();
await new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(undefined)));
const at = /** @type {import("node:net").AddressInfo} */ (server.address());
const origin = `http://127.0.0.1:${at.port}`;
after(async () => {
  await new Promise((resolve) => server.close(() => resolve(undefined)));
  await rm(dir, { recursive: true, force: true });
});

const sha = (/** @type {string} */ s) => createHash("sha256").update(s).digest("hex");

/**
 * @param {string} action
 * @param {{ key?: string, body?: unknown }} [o]
 */
async function api(action, { key, body } = {}) {
  /** @type {Record<string, string>} */
  const headers = { "content-type": "application/json" };
  if (key) headers["x-key"] = key;
  const res = await fetch(`${origin}/api/courses?action=${action}`, {
    method: body === undefined ? "GET" : "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  /** @type {any} */
  let json = null;
  try {
    json = JSON.parse(text);
  } catch (e) {
    json = null;
  }
  return { status: res.status, json, text };
}

/** @param {string} token @param {unknown} data */
const push = (token, data) =>
  fetch(`${origin}/api/sync`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-sync-token": token },
    body: JSON.stringify({ data }),
  }).then((r) => r.json());

/* A site with an owner, a course, a deck with two cards (one with a
   recording and a picture), a student with practice, and a space logo. */
const owner = (await api("signup", { body: { displayName: "Site owner" } })).json;
await api("claim-admin", { key: owner.key, body: { adminKey: ADMIN_KEY } });
const code = (await api("admin-orgs", { key: owner.key })).json.orgs.find((/** @type {any} */ o) => o.id === "main").inviteCode;
const course = (await api("create-course", { key: owner.key, body: { title: "Arabic 1", language: "ar-PS" } })).json.course;
await api("assign-teacher", { key: owner.key, body: { courseId: course.id, handle: owner.user.handle } });
const deck = (await api("create-deck", { key: owner.key, body: { title: "Family", lang: "ar-PS" } })).json.deck;
await api("attach-deck", { key: owner.key, body: { courseId: course.id, deckId: deck.id } });
const clip = "data:audio/webm;base64,AAAA";
const clipHash = nameOfFile(clip);
await api("put-clip", { key: owner.key, body: { hash: clipHash, data: clip } });
const picture = "data:image/png;base64,iVBORw0KGgo=";
const pictureHash = nameOfFile(picture);
assert.equal((await api("put-image", { key: owner.key, body: { hash: pictureHash, data: picture } })).status, 200);
const logo = "data:image/png;base64,TE9HTw==";
const logoHash = nameOfFile(logo);
await api("put-image", { key: owner.key, body: { hash: logoHash, data: logo } });
assert.equal((await api("admin-update-org", { key: owner.key, body: { id: "main", logo: logoHash } })).status, 200);

/** @param {string} ar @param {string} en @param {Record<string, any>} over */
const card = (ar, en, over = {}) => ({
  id: "", lang: "ar-PS", ar, lat: "", en, type: "noun", forms: [], tags: [], status: "published", ...over,
});
/** @type {any[]} */
const saved = [];
for (const c of [
  card("بيت", "house", { forms: [{ ar: "بيت", en: "house", lat: "", clips: [clipHash] }], images: [pictureHash] }),
  card("ولد", "boy"),
]) {
  const r = await api("save-card", { key: owner.key, body: { card: c, decks: [deck.id] } });
  assert.equal(r.status, 200, r.text);
  saved.push(r.json.card);
}
const student = (await api("signup", { body: { displayName: "Sam", code: course.code || code } })).json;
assert.ok(student && student.key, "the student could not sign up");
await push(sha(student.key), { items: [{ id: "srv1", updated: 1, forms: [] }] });

const built = await buildOnce(["spaces.tsx", "courses-api.ts"], { splitting: true });
const app = { ...(await import(path.join(built, "spaces.js"))), setKey: (await import(path.join(built, "courses-api.js"))).setKey };

/** The app's own backup of everything, as the file an admin would keep. */
async function backup() {
  const browser = /** @type {any} */ (globalThis);
  const had = browser.window;
  browser.window = { location: { origin } };
  try {
    app.setKey(owner.key);
    const built = await app.buildBackup(() => {});
    return { file: JSON.parse(await built.blob.text()), problems: built.problems };
  } finally {
    browser.window = had;
  }
}

const coursesStore = getStore("arabic-courses");
const fileOf = (/** @type {string} */ key) => path.join(coursesStore.directory, encodeURIComponent(key));

test("a complete backup passes both checks", async () => {
  const { file, problems } = await backup();
  assert.deepEqual(problems, []);
  assert.deepEqual(await app.checkBackupFile(file), []);
  /* The space's logo is in it, which no card names (finding 47). */
  assert.equal(file.records[`image:${logoHash}`], logo);
});

test("Verify finds sign-in keys, pictures and spaces taken out of a file", async () => {
  const { file } = await backup();
  for (const k of Object.keys(file.records)) {
    if (/^(key|image|org):/.test(k)) delete file.records[k];
  }
  const problems = await app.checkBackupFile(file);
  const said = problems.join(" ");
  assert.match(said, /Missing from the file/);
  assert.match(said, /sign-in key/);
  assert.match(said, /picture/);
  assert.match(said, /space/);
});

test("Verify finds a recording's sound replaced and a practice document emptied", async () => {
  const { file } = await backup();
  file.records[`clip:${clipHash}`] = "data:audio/webm;base64,BBBB";
  const progress = Object.keys(file.records).find((k) => k.startsWith("progress:"));
  assert.ok(progress, "the student's practice is not in the file");
  file.records[progress] = JSON.stringify({ items: [] });
  const said = (await app.checkBackupFile(file)).join(" ");
  assert.match(said, /Changed since it was made/);
  assert.match(said, /recording/);
  assert.match(said, /practice/);
});

test("a practice document that cannot be read is named, not left out in silence", async () => {
  const syncStore = getStore("arabic-trainer");
  const docFile = path.join(syncStore.directory, encodeURIComponent(sha(`arabic-trainer:${sha(student.key)}`)));
  const { readFile } = await import("node:fs/promises");
  const held = await readFile(docFile, "utf8");
  await unlink(docFile);
  await mkdir(docFile);
  try {
    const { file, problems } = await backup();
    const said = problems.join(" ");
    assert.match(said, /Could not be read/);
    assert.match(said, new RegExp(`practice \\(${student.user.handle}\\)`));
    /* And the file itself says so, for whoever verifies it later. */
    assert.match((await app.checkBackupFile(file)).join(" "), /Could not be read/);
  } finally {
    await rm(docFile, { recursive: true, force: true });
    await writeFile(docFile, held, "utf8");
  }
});

test("one damaged card does not stop the backup of everything else", async () => {
  const key = `card:${saved[1].id}`;
  const { readFile } = await import("node:fs/promises");
  const held = await readFile(fileOf(key), "utf8");
  await writeFile(fileOf(key), held.slice(0, 10), "utf8");
  try {
    const { file, problems } = await backup();
    assert.match(problems.join(" "), /Could not be read on the server, so not in this file: 1 card/);
    assert.ok(file.records[`card:${saved[0].id}`], "the healthy card is not in the file");
    assert.ok(file.records[`deck:${deck.id}`], "the deck is not in the file");
  } finally {
    await writeFile(fileOf(key), held, "utf8");
  }
});

test("an emptied record is damaged, never absent", async () => {
  const key = `deck:${deck.id}`;
  const { readFile } = await import("node:fs/promises");
  const held = await readFile(fileOf(key), "utf8");
  await writeFile(fileOf(key), "", "utf8");
  try {
    /* Read as absent, a student's material came back complete with the
       deck missing, which their device takes as withdrawn. */
    const material = await api("my-material", { key: student.key });
    assert.notEqual(material.status, 200, "an emptied deck was answered as though it had never existed");
    const { problems } = await backup();
    assert.match(problems.join(" "), /Could not be read on the server, so not in this file: 1 module/);
  } finally {
    await writeFile(fileOf(key), held, "utf8");
  }
});
