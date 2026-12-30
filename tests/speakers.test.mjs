/*
 * Who speaks on a space's recordings, and with which accent (0.912): the
 * people, their accents, a rename that reaches everything, and what a
 * learner's device is told.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { accentOf, changed, hearInto, peopleIn, readVoices, saidName, setNamesUsed, setVoicesHere, withSaidNames } from "../src/speakers.ts";
import { takeTurns } from "../src/takes.ts";
import { trimmed } from "../src/even-loudness.ts";
import { NO_WAYS, accentChosen, answerTo, isAccentOf, questionsFor, questionsLeft, withAnswers, withWay } from "../src/learn-ways.ts";
import { recordedIn } from "../src/recorded.ts";

const A = "a".repeat(64), B = "b".repeat(64), C = "c".repeat(64);
const L = "ar-PS";
let n = 0;
/** @param {any} all @param {any[]} changes */
const after_ = (all, ...changes) => changes.reduce((v, c) => {
  const next = changed(v, L, c, `x${++n}`);
  assert.ok(!("error" in next), JSON.stringify(next));
  return next;
}, all);

test("an accent comes from the person, and one recording can have its own", () => {
  n = 0;
  const v = after_({}, { do: "add-accent", name: " Nablus " }, { do: "add-accent", name: "Hebron" },
    { do: "speaks", name: "Amal", accent: "x1" }, { do: "clip-accent", hash: B, accent: "x2" }, { do: "clip-accent", hash: C, accent: "" })[L];
  assert.equal(accentOf(v, A, "amal")?.name, "Nablus");
  assert.equal(accentOf(v, B, "Amal")?.name, "Hebron");
  assert.equal(accentOf(v, C, "Amal"), undefined, "none, said on purpose");
  assert.equal(accentOf(v, A, "Sami"), undefined);
  assert.deepEqual(changed({ [L]: v }, L, { do: "add-accent", name: "hebron" }, "y"), { error: "accent-exists" });
});

test("a removed accent leaves nothing pointing at it", () => {
  n = 0;
  const v = after_({}, { do: "add-accent", name: "Nablus" }, { do: "speaks", name: "Amal", accent: "x1" },
    { do: "clip-accent", hash: B, accent: "x1" }, { do: "remove-accent", id: "x1" })[L];
  assert.deepEqual(v, { accents: [], people: [{ name: "Amal" }], clips: {} });
});

test("a person renamed is renamed on every recording, and renamed to somebody else becomes them", () => {
  n = 0;
  let all = after_({}, { do: "add-accent", name: "Nablus" }, { do: "speaks", name: "Aml", accent: "x1" }, { do: "rename-person", name: "Aml", to: "Amal" });
  assert.equal(saidName(all[L], "Aml"), "Amal");
  assert.equal(accentOf(all[L], A, "Aml")?.name, "Nablus");
  assert.deepEqual(withSaidNames({ voices: { [A]: "Aml", [B]: "Sami" } }, all[L]).voices, { [A]: "Amal", [B]: "Sami" });
  all = after_(all, { do: "speaks", name: "Amal K", accent: "" }, { do: "rename-person", name: "Amal", to: "Amal K" });
  assert.equal(all[L].people.length, 1);
  assert.deepEqual([saidName(all[L], "Aml"), saidName(all[L], "Amal")], ["Amal K", "Amal K"]);
  assert.equal(accentOf(all[L], A, "Aml")?.name, "Nablus", "with the accent known of either");
  all = after_(all, { do: "rename-person", name: "Amal K", to: "Amal" });
  assert.equal(saidName(all[L], "Amal K"), "Amal", "and back again");
  setVoicesHere(readVoices(all));
  setNamesUsed({ [L]: ["Aml", "Sami"] });
  assert.deepEqual(peopleIn(L), ["Amal", "Sami"], "offered once, as they are called now");
  setVoicesHere({});
  setNamesUsed({});
});

test("what a space holds is narrowed, whatever is in it", () => {
  assert.deepEqual(readVoices(null), {});
  assert.deepEqual(readVoices({ [L]: { accents: [{ id: "a", name: "" }], people: "x", clips: { [A]: "gone" } } }), { [L]: { accents: [], people: [], clips: {} } });
});

test("a space's recordings are listed once each, by whoever is speaking", () => {
  const cards = /** @type {any} */ ([{ id: "1", lang: L, forms: [{ ar: "خبز", en: "bread", clips: [A], slowClips: [B], voices: { [A]: "Amal" } }] }, { id: "2", lang: "vi-VN", forms: [{ clips: [C] }] }]);
  const rows = recordedIn(cards, L, readVoices({})[L] || { accents: [], people: [], clips: {} });
  assert.deepEqual(rows.map((r) => r.hash), [A, B]);
});

test("the learner's accent is heard where the word has it, and any other where it has not", () => {
  const recs = [{ id: A }, { id: B }, { id: C }];
  const heard = (/** @type {(id: string) => boolean} */ want) => [0, 1, 2].map((t) => takeTurns(recs, {}, t, want)[0].id);
  assert.deepEqual(heard((id) => id === B), [B, B, B]);
  assert.deepEqual(heard((id) => id !== B), [A, C, A]);
  assert.deepEqual(heard(() => false), [A, B, C]);
  assert.deepEqual(takeTurns([{ id: A }, { id: B, speed: "slow" }], {}, 0, (id) => id === B).map((r) => r.id), [A, B], "a slow one in it costs no ordinary one");
});

const lang = /** @type {any} */ ({ id: L, name: "Arabic", script: "arabic" });
const heard = { [L]: [{ id: "x1", name: "Nablus", clips: ["a"] }, { id: "x2", name: "Hebron", clips: ["b"] }] };

test("the accent is asked once, and only where there are two", () => {
  const q = /** @type {const} */ (`accent:${L}`);
  assert.ok(questionsFor([lang], heard).includes(q));
  assert.ok(!questionsFor([lang], { [L]: heard[L].slice(0, 1) }).includes(q));
  const chosen = withWay(NO_WAYS, q, "x2", heard);
  assert.ok(accentChosen(chosen, L) && isAccentOf(chosen, L, { id: "other", name: "hebron" }), "the same accent of another space");
  assert.equal(answerTo(chosen, q, heard), "x2");
  const any = withAnswers(NO_WAYS, [q], { [q]: "any" }, heard);
  assert.ok(!accentChosen(any, L) && !questionsLeft(any, [lang], heard).includes(q), "no preference is an answer");
});

/* Half a second of nothing, a second of voice, half a second of nothing. */
test("the silence at both ends of a recording goes, and the voice does not", () => {
  const RATE = 48000;
  const make = (/** @type {number} */ quiet, noise = 0) => Float32Array.from({ length: RATE * (1 + quiet * 2) }, (_, i) => {
    const t = i / RATE - quiet;
    return (t > 0 && t < 1 ? 0.3 * Math.sin(2 * Math.PI * 220 * t) : 0) + noise * Math.sin(i * 1.7);
  });
  const secs = (/** @type {Float32Array} */ x) => x.length / RATE;
  for (const noise of [0, 0.001]) {
    const cut = secs(trimmed(make(0.8, noise)));
    assert.ok(cut > 1.2 && cut < 1.5, String(cut));
  }
  assert.equal(secs(trimmed(make(0))), 1, "nothing to cut");
  const silent = new Float32Array(RATE);
  assert.equal(trimmed(silent), silent);
  const click = make(0.8);
  click.fill(0.9, 100, 500);
  assert.ok(secs(trimmed(click)) < 1.5, "the tap itself is no voice");
});

test("on the server: teachers write them, students hear them, and nobody else touches them", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "manytongues-speakers-"));
  process.env.DATA_DIR = dir;
  process.env.ADMIN_KEY = "speakers-admin";
  const { createApp } = await import("../server/index.js");
  const server = createApp();
  await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
  after(async () => { await new Promise((r) => server.close(() => r(undefined))); await rm(dir, { recursive: true, force: true }); });
  const { port } = /** @type {import("node:net").AddressInfo} */ (server.address());
  const api = async (/** @type {string} */ action, /** @type {string} */ key, /** @type {any} */ body = {}) => {
    const r = await fetch(`http://127.0.0.1:${port}/api/courses?action=${action}`, { method: "POST", headers: { "content-type": "application/json", ...(key ? { "x-key": key } : {}) }, body: JSON.stringify(body) });
    return { status: r.status, json: await r.json() };
  };
  const owner = (await api("signup", "", { displayName: "Owner" })).json.key;
  await api("claim-admin", owner, { adminKey: "speakers-admin" });
  const course = (await api("create-course", owner, { title: "One", language: L })).json.course;
  const deck = (await api("create-deck", owner, { title: "Food", description: "", lang: L })).json.deck;
  await api("attach-deck", owner, { deckId: deck.id, courseId: course.id });
  const student = (await api("admin-create-user", owner, { displayName: "S", courseId: course.id, roles: ["student"] })).json.key;
  const saved = await api("save-card", owner, { card: { name: "bread", lang: L, category: "noun", forms: [{ ar: "خبز", en: "bread", lat: "khobez", clips: [A], voices: { [A]: "Aml" } }] }, decks: [deck.id], publish: true });
  assert.equal(saved.status, 200, JSON.stringify(saved.json));
  const set = (/** @type {any} */ change, key = owner, on = L) => api("set-voices", key, { lang: on, change });
  assert.equal((await set({ do: "add-accent", name: "Nablus" }, student)).status, 403);
  assert.equal((await set({ do: "add-accent", name: "Nablus" }, owner, "__proto__")).status, 400);
  const before = (await api("my-material", student)).json.version;
  const made = await set({ do: "add-accent", name: "Nablus" });
  const id = made.json.voices[L].accents[0].id;
  assert.equal((await set({ do: "add-accent", name: "nablus" })).json.error, "accent-exists");
  await set({ do: "speaks", name: "Aml", accent: id });
  await set({ do: "rename-person", name: "Aml", to: "Amal" });
  const m = (await api("my-material", student)).json;
  assert.notEqual(m.version, before, "a learner's device fetches it");
  assert.match(JSON.stringify(m.cards), /"Amal"/);
  assert.doesNotMatch(JSON.stringify(m.cards), /"Aml"/);
  assert.deepEqual(m.accents, { [L]: [{ id, name: "Nablus", clips: [A.slice(0, 16)] }] });
  assert.equal((await api("my-cards", owner)).json.voices[L].people[0].name, "Amal");
});

test("a learner of two spaces hears one accent where both call it the same", () => {
  /** @type {any} */
  const out = {};
  hearInto(out, L, { accents: [{ id: "p", name: "Nablus" }], people: [{ name: "Amal", accent: "p" }], clips: {} }, [A], { [A]: "Amal" });
  hearInto(out, L, { accents: [{ id: "q", name: "nablus" }], people: [{ name: "Sami", accent: "q" }], clips: {} }, [B], { [B]: "Sami" });
  assert.equal(out[L].length, 1);
  assert.equal(out[L][0].clips.length, 2);
});
