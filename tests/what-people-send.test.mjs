/*
 * What people send, kept from doing harm (0.962; audit 13, the owner's 35a,
 * 36a, 37a, 38a, 39a and 40a).
 */
import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import net from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { mainInviteCode, nameOfFile } from "./helpers.mjs";
import { MAX_SIDE, pictureSize, whyUnreadable } from "../src/picture-size.ts";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-sent-"));
process.env.DATA_DIR = dir;
process.env.ADMIN_KEY = "letmein";
process.env.ALERT_TO = "owner@example.com";
const { createApp } = await import("../server/index.js");
const { setSender } = await import("../server/email.js");
const { forgiveAll } = await import("../server/limits.js");
const { seenName } = await import("../server/api/courses.js");
const server = createApp();
await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
const port = /** @type {import("node:net").AddressInfo} */ (server.address()).port;
const origin = `http://127.0.0.1:${port}`;
after(async () => {
  setSender(null);
  server.closeAllConnections();
  await new Promise((r) => server.close(() => r(undefined)));
  await rm(dir, { recursive: true, force: true });
});
beforeEach(() => forgiveAll());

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
/** A space of its own with a course. @param {string} slug */
async function space(slug) {
  const made = (await call("admin-create-org", boss.key, { name: slug, slug, adminName: slug })).json;
  const course = (await call("create-course", made.key, { title: slug, language: "ar-PS" })).json.course;
  await call("assign-teacher", made.key, { courseId: course.id, handle: made.admin.handle });
  const deck = (await call("create-deck", made.key, { title: slug, lang: "ar-PS" })).json.deck;
  return { id: made.org.id, key: made.key, course, deck };
}
/** The head of a PNG this wide and high. @param {number} w @param {number} h */
function png(w, h) {
  const b = Buffer.alloc(40);
  b.write("89504e470d0a1a0a0000000d49484452", "hex");
  b.writeUInt32BE(w, 16);
  b.writeUInt32BE(h, 20);
  return b;
}
const asUrl = (/** @type {Buffer} */ b, kind = "image/png") => `data:${kind};base64,${b.toString("base64")}`;
const put = (/** @type {string} */ key, /** @type {string} */ data) => call("put-image", key, { data, hash: nameOfFile(data) });

test("a picture's size is read off each kind of file", () => {
  assert.deepEqual(pictureSize(png(1024, 768)), { kind: "png", w: 1024, h: 768 });
  const gif = Buffer.alloc(20);
  gif.write("GIF89a");
  gif.writeUInt16LE(300, 6);
  gif.writeUInt16LE(200, 8);
  assert.deepEqual(pictureSize(gif), { kind: "gif", w: 300, h: 200 });
  const jpeg = Buffer.from("ffd8ffe000104a46494600010100000100010000ffc00011080300040003012200021101031101", "hex");
  assert.deepEqual(pictureSize(jpeg), { kind: "jpeg", w: 1024, h: 768 });
  const webp = Buffer.alloc(32);
  webp.write("RIFF");
  webp.write("WEBPVP8X", 8);
  webp.writeUIntLE(1999, 24, 3);
  webp.writeUIntLE(999, 27, 3);
  assert.deepEqual(pictureSize(webp), { kind: "webp", w: 2000, h: 1000 });
  for (const b of [Buffer.from("<script>alert(1)</script>"), Buffer.alloc(0), Buffer.alloc(40), jpeg.subarray(0, 18), png(0, 5)]) assert.equal(pictureSize(b), null);
});

test("a picture refused says why, on the device and from the server", async () => {
  const s = await space("pictures");
  assert.equal((await put(s.key, asUrl(png(MAX_SIDE, 10)))).status, 200);
  assert.equal((await put(s.key, asUrl(png(MAX_SIDE + 1, 10)))).json.error, "image-large");
  assert.equal((await put(s.key, asUrl(Buffer.from("no picture at all, only words")))).json.error, "bad-image");
  assert.equal((await put(s.key, asUrl(Buffer.concat([png(10, 10), Buffer.alloc(1300000)])))).json.error, "image-heavy");
  const report = (/** @type {string} */ shot) => call("send-feedback", s.key, { kind: "idea", note: "x", shots: [shot] });
  assert.equal((await report(asUrl(png(16000, 16000)))).json.error, "image-large");
  assert.equal((await report(asUrl(png(1600, 900)))).status, 200);

  assert.match(whyUnreadable(png(16000, 12000)), /too large .* 16,000 by 12,000/);
  assert.match(whyUnreadable(Buffer.from("00000018667479706865696300000000", "hex")), /HEIC/);
  assert.match(whyUnreadable(png(10, 10)), /damaged/);
  assert.match(whyUnreadable(Buffer.from("only words, and no picture")), /isn't a picture/);
});

test("nobody sends more than fifty reports a day, and nobody else is stopped", async () => {
  const s = await space("reports");
  const say = (/** @type {string} */ key) => call("send-feedback", key, { kind: "idea", note: "x" });
  for (let i = 0; i < 50; i++) assert.equal((await say(s.key)).status, 200);
  assert.deepEqual([(await say(s.key)).json.error, (await say(s.key)).status], ["reports-day", 429]);
  assert.equal((await call("report-flag", s.key, { kind: "other", note: "x", cardId: "k1" })).json.error, "reports-day");
  assert.equal((await say(boss.key)).status, 200);
});

test("the words on cards and recordings from a link take room, and a full space says so", async () => {
  const s = await space("full");
  const save = (/** @type {string} */ en, id = "") =>
    call("save-card", s.key, { card: { id, lang: "ar-PS", category: "noun", forms: [{ id: "f1", ar: "بيت", en, lat: "bet" }] }, decks: [s.deck.id], publish: true });
  const first = await save("house");
  assert.equal(first.status, 200);
  const used = async () => (await call("space-storage", s.key)).json.storage;
  const one = (await used()).by.cards;
  assert.ok(one > 200 && one < 3000, String(one));

  await call("admin-update-org", boss.key, { id: s.id, limitMb: 1 });
  const link = (await call("record-link-new", s.key, { deckId: s.deck.id, all: true })).json.token;
  const word = (await call("guest-words", "", { token: link })).json.words[0].key;
  const take = (/** @type {number} */ n) => {
    const data = asUrl(Buffer.alloc(n, 7), "audio/webm");
    return call("guest-take", "", { token: link, word, who: "Lina", data, hash: nameOfFile(data) });
  };
  assert.equal((await take(700000)).status, 200);
  const now = await used();
  assert.ok(Math.abs(now.by.offered - 700000) < 100, JSON.stringify(now));
  const refused = await take(700000);
  assert.deepEqual([refused.status, refused.json.error], [413, "link-no-room"]);
  /* Fill what is left, and a new card is refused; a word can still be put right. */
  const rest = asUrl(Buffer.alloc(now.limit - now.used - 200, 9), "audio/webm");
  assert.equal((await call("put-clip", s.key, { data: rest, hash: nameOfFile(rest) })).status, 200);
  const next = await save("another house");
  assert.deepEqual([next.status, next.json.error], [413, "space-full"]);
  assert.equal((await call("my-cards", s.key)).json.cards.length, 1);
  assert.equal((await save("home", first.json.card.id)).status, 200);
  /* What was offered is counted already, so it can be kept. */
  const waiting = (await call("record-links", s.key)).json.links[0].waiting.map((/** @type {any} */ w) => w.id);
  const kept = (await call("record-link-decide", s.key, { token: link, ids: waiting, keep: true })).json;
  assert.deepEqual([kept.failed, kept.cards.length], ["", 1], JSON.stringify(kept));
  assert.equal((await used()).by.offered, 0);
});

test("a name has something to see in it, in any script", async () => {
  for (const no of ["", "  ", "\u200b\u200b", "\u3164", "\u200d", "\u202e", "\u0000", "\u2800 \u115f", null]) assert.equal(seenName(no, 40), "", JSON.stringify(no));
  for (const yes of ["Maya Khoury", "عمر", "می‌خواهم", "Nguyễn Văn", "👩‍🏫", "🏴󠁧󠁢󠁳󠁣󠁴󠁿 Ann", "李雷", "O’Neil-Smith"]) assert.equal(seenName(yes, 40), yes);
  assert.equal(seenName("A\u202eB\u0000", 40), "AB");
  assert.equal(seenName("👩👩", 3), "👩");
  assert.equal((await call("signup", "", { displayName: "\u200b\u3164", code })).json.error, "name-required");
  assert.equal((await call("rename", boss.key, { displayName: "\u2800" })).json.error, "name-required");
});

test("a broken address is not found, and raises no alarm", async () => {
  /** @type {string[]} */
  const mails = [];
  setSender(async (m) => void mails.push(m.subject));
  const ask = (/** @type {string} */ line, body = "") => new Promise((done) => {
    const c = net.connect(port, "127.0.0.1");
    let said = "";
    c.on("data", (d) => (said += d));
    c.on("close", () => done(Number(said.split(" ")[1])));
    c.write(`${line} HTTP/1.1\r\nhost: x\r\nconnection: close\r\ncontent-length: ${body.length}\r\n\r\n${body}`);
  });
  for (let i = 0; i < 4; i++) {
    for (const at of ["/%E0%A4%A", "//", "/%E0%A4%A.js", "/%"]) assert.equal(await ask(`GET ${at}`), 404, at);
    assert.equal(await ask("POST /api/courses?action=email-code", "null"), 400);
    assert.equal(await ask("POST /api/courses?action=signup", "null"), 400);
  }
  const long = await call("join-course", boss.key, { code: "x".repeat(3000) });
  assert.deepEqual([long.status, long.json.error], [400, "bad-request"]);
  await new Promise((r) => setTimeout(r, 50));
  assert.deepEqual(mails, []);
});
