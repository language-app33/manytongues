/*
 * The endings word set on the server (0.851): the same rules as the
 * pronouns' — one teacher's set per course, the school's — and the words a
 * teacher practises the endings on, which come with the set to students.
 *
 * The harness below is word-sets.test.mjs's. What follows it there:
 *
 * One word set per course (0.696).
 *
 * Two teachers who each wrote the pronouns, or the numbers, and each put
 * them in a module of the same course used to send that course's students
 * two of everything. Now a word set is shared with a space as one teacher's
 * set, listed in Material beside the others, editable by any teacher there,
 * and a course uses one teacher's set of each kind. Since 0.713 that is the
 * school's: one per kind and language in a space, the first written; a
 * course's stored choice is no longer read.
 *
 * Replaces numbers-choice.test.mjs: whose numbers a module used was chosen
 * on the module from 0.541, and is the course's choice now.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-endings-server-"));
process.env.DATA_DIR = dir;
process.env.ADMIN_KEY = "endings-admin";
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
  const res = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
}
/** The same, where anything but 200 is the test failing. */
async function ok(/** @type {string} */ action, /** @type {any} */ o) {
  const r = await api(action, o);
  assert.equal(r.status, 200, `${action}: ${JSON.stringify(r.json)}`);
  return r.json;
}

const admin = (await api("signup", { body: { displayName: "Owner" } })).json;
await ok("claim-admin", { key: admin.key, body: { adminKey: "endings-admin" } });

/** A course with two teachers and a student, in the space the admin acts in. */
async function classroom(/** @type {string} */ tag, /** @type {string | undefined} */ org = undefined) {
  const course = (await ok("create-course", { key: admin.key, org, body: { title: `Arabic ${tag}`, language: "ar-PS" } })).course;
  const mk = async (/** @type {string} */ name, /** @type {string[]} */ roles) => {
    const r = await ok("admin-create-user", { key: admin.key, org, body: { displayName: name, courseId: course.id, roles } });
    return { key: r.key, handle: r.user.handle };
  };
  return { course, a: await mk(`A ${tag}`, ["teacher"]), b: await mk(`B ${tag}`, ["teacher"]), s: await mk(`S ${tag}`, ["student"]) };
}

/** A space of its own (0.713): the school's set is one per space, so a
    test that asks whose it is starts from a space with none. */
async function aSpace(/** @type {string} */ tag) {
  const made = await ok("admin-create-org", { key: admin.key, body: { name: `Space ${tag}`, slug: `space-${tag}`, adminName: `Admin ${tag}` } });
  return made.org.id;
}


const ENDINGS = ["me", "you-m", "you-f", "him", "her", "us", "you-pl", "them"];
const ending = (/** @type {string} */ person, /** @type {string} */ word) => ({
  id: "", lang: "ar-PS", category: "ending", person, forms: [{ ar: word, lat: word, en: person }],
});
/* A word with its endings written, ticked or not. */
const word = (/** @type {string} */ ar, /** @type {boolean} */ chosen) => ({
  id: "", lang: "ar-PS", category: "noun", ...(chosen ? { withEndings: true } : {}),
  forms: [
    { ar, en: ar },
    ...ENDINGS.map((col) => ({ ar: `${ar}-${col}`, row: "attached", col })),
  ],
});

/** A teacher's endings, and a word ticked for them in a deck of its own,
    written in My space and moved into the space, the endings on a module of
    the course. */
async function endingsModule(/** @type {any} */ t, /** @type {string} */ tag, /** @type {string} */ courseId) {
  const deck = (await ok("create-deck", { key: t.key, body: { title: `Endings ${tag}`, lang: "ar-PS", personal: true } })).deck;
  for (const p of ENDINGS) await ok("save-card", { key: t.key, body: { personal: true, decks: [deck.id], card: ending(p, `${tag}-${p}`) } });
  await ok("copy-to-space", { key: t.key, body: { deckId: deck.id, move: true, courses: [courseId] } });
  const words = (await ok("create-deck", { key: t.key, body: { title: `Words ${tag}`, lang: "ar-PS", personal: true } })).deck;
  const chosen = (await ok("save-card", { key: t.key, body: { personal: true, decks: [words.id], card: word(`${tag}word`, true) } })).card;
  await ok("save-card", { key: t.key, body: { personal: true, decks: [words.id], card: word(`${tag}other`, false) } });
  await ok("copy-to-space", { key: t.key, body: { deckId: words.id, move: true, courses: [] } });
  return { deck, chosen };
}

/** What a student is sent: the endings, and the words with their decks. */
async function sentTo(/** @type {string} */ key) {
  const m = await ok("my-material", { key });
  const all = m.cards.flatMap((/** @type {any} */ b) => b.cards);
  return {
    /** @type {string[]} */
    endings: all.filter((/** @type {any} */ c) => c.category === "ending").map((/** @type {any} */ c) => `${c.person}=${c.forms[0].ar}`),
    /** @type {string[]} */
    words: all.filter((/** @type {any} */ c) => c.category === "noun").map((/** @type {any} */ c) => c.forms[0].ar),
    material: m,
  };
}

test("a module holding the endings reaches students with the chosen words in it, the school's set once", async () => {
  const { course, a, b, s } = await classroom("end", await aSpace("end"));
  await endingsModule(a, "A", course.id);
  await endingsModule(b, "B", course.id);
  const sent = await sentTo(s.key);
  assert.equal(new Set(sent.endings).size, ENDINGS.length, "one teacher's set, not two");
  assert.ok(sent.endings.every((x) => x.includes("=A-")), sent.endings.join(", "));
  /* The words ticked by the course's teachers come with it — the set is
     the school's — and a word nobody ticked does not. */
  assert.ok(sent.words.includes("Aword"), sent.words.join(", "));
  assert.ok(sent.words.includes("Bword"), sent.words.join(", "));
  assert.ok(!sent.words.includes("Aother") && !sent.words.includes("Bother"), sent.words.join(", "));
  const chosen = sent.material.cards.flatMap((/** @type {any} */ b) => b.cards).find((/** @type {any} */ c) => c.forms[0].ar === "Aword");
  assert.equal(chosen.withEndings, true);

  const sets = (await ok("course-word-sets", { key: b.key, params: { course: course.id } })).sets;
  assert.equal(sets.endings.using, a.handle);
  const listed = await ok("space-word-sets", { key: b.key });
  assert.equal(listed.school.endings["ar-PS"], a.handle);
  assert.deepEqual(listed.endings.map((/** @type {any} */ p) => p.owner).sort(), [a.handle, b.handle].sort());
});

test("a word's tick for the endings is saved, and cleared, and its student told", async () => {
  const { course, a, s } = await classroom("tick", await aSpace("tick"));
  const { chosen } = await endingsModule(a, "A", course.id);
  assert.equal(chosen.withEndings, true);
  const before = await ok("my-material", { key: s.key });
  const { withEndings: _w, ...rest } = chosen;
  const cleared = (await ok("save-card", { key: a.key, body: { card: { ...rest, withEndings: undefined }, decks: chosen.decks || [] } })).card;
  assert.equal(cleared.withEndings, undefined);
  const after = await ok("my-material", { key: s.key, params: { version: before.version } });
  assert.ok(!after.unchanged, "the student's device is told to fetch");
  assert.ok(!(await sentTo(s.key)).words.includes("Aword"));
  /* And an ending's column survives a save. */
  const shared = (await ok("space-word-sets", { key: a.key })).endings.find((/** @type {any} */ p) => p.owner === a.handle);
  const her = shared.cards.find((/** @type {any} */ c) => c.person === "her");
  const again = (await ok("save-card", { key: a.key, body: { card: { ...her, forms: [{ ...her.forms[0], ar: "ـها" }] }, decks: her.decks } })).card;
  assert.equal(again.person, "her");
  assert.equal(again.category, "ending");
});

test("sharing a teacher's endings copies the set once, with the words they chose", async () => {
  const { a } = await classroom("share", await aSpace("share"));
  for (const p of ENDINGS.slice(0, 3)) await ok("save-card", { key: a.key, body: { personal: true, card: ending(p, `S-${p}`) } });
  await ok("save-card", { key: a.key, body: { personal: true, card: word("Sword", true) } });
  await ok("save-card", { key: a.key, body: { personal: true, card: word("Sother", false) } });
  const first = await ok("share-word-set", { key: a.key, body: { kind: "endings", lang: "ar-PS" } });
  assert.equal(first.made, 3);
  assert.equal(first.words, 1);
  const again = await ok("share-word-set", { key: a.key, body: { kind: "endings", lang: "ar-PS" } });
  assert.equal(again.made, 0);
  assert.equal(again.updated, 3);
  assert.equal(again.words, 0, "a word already copied is not copied again");
  const listed = await ok("space-word-sets", { key: a.key });
  const mine = listed.endings.find((/** @type {any} */ p) => p.owner === a.handle);
  assert.equal(mine.cards.length, 3);
});
