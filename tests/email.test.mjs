/*
 * Signing in by email, and teachers opening their own space (0.933; the
 * public launch, 3a, 4a, 5a, 6a and 7a).
 */
import { test, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { mainInviteCode, must } from "./helpers.mjs";
import { pages, render } from "../site/pages.mjs";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-email-"));
process.env.DATA_DIR = dir;
process.env.ADMIN_KEY = "letmein";
/* The homepage as built, for what it promises (0.950). */
process.env.DIST_DIR = path.join(dir, "dist");
await mkdir(path.join(dir, "dist", "site"), { recursive: true });
await writeFile(path.join(dir, "dist", "site", "home.html"), render(pages()[0]));
const { createApp } = await import("../server/index.js");
const { getStore } = await import("../server/store.js");
const { brevoBody, setSender } = await import("../server/email.js");
const { forgiveAll } = await import("../server/limits.js");
const server = createApp();
await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
const origin = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`;
after(async () => {
  server.closeAllConnections();
  await new Promise((r) => server.close(() => r(undefined)));
  await rm(dir, { recursive: true, force: true });
});

/** @param {string} action @param {string} [key] @param {unknown} [body] @param {string} [org] */
async function call(action, key, body, org) {
  const res = await fetch(`${origin}/api/courses?action=${action}`, {
    method: body ? "POST" : "GET",
    headers: { "content-type": "application/json", ...(key ? { "x-key": key } : {}), ...(org ? { "x-org": org } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  return { status: res.status, json: await res.json() };
}
const code = await mainInviteCode(origin, "letmein");
const boss = (await call("signup", "", { displayName: "Boss", code })).json;
await call("claim-admin", boss.key, { adminKey: "letmein" });

/** @type {import("../server/email.js").Mail[]} */
let post = [];
/** The code in the last email. */
const last = () => String((post[post.length - 1] || {}).text).match(/\d{6}/)?.[0] || "";
beforeEach(() => {
  post = [];
  forgiveAll();
  setSender(async (m) => void post.push(m));
  delete process.env.OPEN_SIGNUP;
});
const open = (/** @type {string} */ name, /** @type {string} */ email) =>
  call("signup-space", "", { displayName: name, email, agreed: true, language: "ar-PS", spaceName: `${name}'s Arabic` });

test("with no way to send email, none of this is offered", async () => {
  setSender(null);
  assert.deepEqual((await call("doors")).json, { ok: true, email: false, signup: false });
  assert.equal((await open("Early", "early@example.com")).status, 403);
  assert.equal((await call("email-code", "", { email: "early@example.com" })).status, 503);
  /* One that can send email takes new teachers, unless told not to (0.943). */
  setSender(async () => {});
  assert.deepEqual((await call("doors")).json, { ok: true, email: true, signup: true });
  process.env.OPEN_SIGNUP = "off";
  assert.deepEqual((await call("doors")).json, { ok: true, email: true, signup: false });
  assert.equal((await open("Early", "early@example.com")).json.error, "signup-closed");
});

test("a teacher opens a space, and students can join once the email is confirmed", async () => {
  const made = await open("Sara Haddad", "Sara@Example.com");
  assert.equal(made.status, 200, JSON.stringify(made.json));
  const key = made.json.key;
  const me = (await call("whoami", key)).json.user;
  assert.deepEqual([me.orgAdmin, me.email, me.emailOk, me.byEmail, me.byCode], [true, "sara@example.com", false, true, false]);
  assert.equal(me.org.slug, "sara-haddad");
  assert.equal((await call("space-storage", key)).json.storage.limit, 50 * 1024 * 1024);

  const seen = (await call("admin-overview", key)).json;
  assert.equal(seen.courses.length, 1);
  const student = () => call("signup", "", { displayName: "Omar", code: seen.courses[0].code });
  assert.equal((await student()).json.error, "space-unconfirmed");
  assert.equal((await call("admin-create-user", key, { displayName: "Omar" })).json.error, "confirm-first");

  const wrong = last() === "111111" ? "222222" : "111111";
  assert.equal((await call("email-confirm", key, { email: me.email, ticket: made.json.ticket, code: wrong })).json.error, "bad-mail-code");
  assert.equal((await call("email-confirm", key, { email: me.email, ticket: made.json.ticket, code: last() })).status, 200);
  assert.equal((await student()).status, 200);
  assert.equal((await call("admin-create-user", key, { displayName: "Lina" })).status, 200);

  /* The address is taken now, for a space and for anyone else's account. */
  assert.equal((await open("Other", "sara@example.com")).json.error, "email-used");
  assert.equal((await call("email-remove", key, {})).json.error, "email-needed");
});

test("a code signs in on a new device, once, and only on the device that asked", async () => {
  const first = await call("email-code", "", { email: "sara@example.com" });
  const c = last();
  assert.equal(post[0].to, "sara@example.com");
  assert.ok(!JSON.stringify(first.json).includes(c), "the answer gave the code away");
  const other = await call("email-code", "", { email: "sara@example.com" });
  /* The first code with the second device's ticket is nobody's. */
  if (last() !== c) assert.equal((await call("email-signin", "", { email: "sara@example.com", ticket: other.json.ticket, code: c })).status, 403);
  const got = await call("email-signin", "", { email: "sara@example.com", ticket: first.json.ticket, code: c });
  assert.equal(got.status, 200);
  const me = (await call("whoami", got.json.key)).json.user;
  assert.deepEqual([me.displayName, me.byCode], ["Sara Haddad", true]);
  assert.ok(me.syncToken, "practice is found from the new device");
  assert.equal((await call("email-signin", "", { email: "sara@example.com", ticket: first.json.ticket, code: c })).status, 403);
});

test("five wrong tries end a code, and an address gets five an hour", async () => {
  const email = "sara@example.com";
  const asked = await call("email-code", "", { email });
  const right = last();
  for (let i = 0; i < 5; i++) await call("email-signin", "", { email, ticket: asked.json.ticket, code: right === "000000" ? "000001" : "000000" });
  assert.equal((await call("email-signin", "", { email, ticket: asked.json.ticket, code: right })).status, 403);
  let r = asked;
  for (let i = 0; i < 6 && r.status === 200; i++) r = await call("email-code", "", { email });
  assert.deepEqual([r.status, r.json.error], [429, "mail-wait"]);
});

test("nobody is told whether an address has an account, except by that address", async () => {
  const r = await call("email-code", "", { email: "nobody@example.com" });
  assert.deepEqual(Object.keys(r.json).sort(), ["ok", "ticket"]);
  assert.equal(r.status, 200);
  assert.equal(last(), "", "a code was sent for no account");
  assert.match(post[0].text, /no account/);
});

test("an address written on an account is not its own until confirmed", async () => {
  /* Somebody opens a space under an address that is not theirs. */
  const squat = (await open("Squatter", "real@example.com")).json;
  assert.ok(squat.key);
  await call("email-code", "", { email: "real@example.com" });
  assert.match(post[post.length - 1].text, /no account/);
  const real = (await open("Real", "real@example.com")).json;
  assert.equal((await call("email-confirm", real.key, { email: "real@example.com", ticket: real.ticket, code: last() })).status, 200);
  const again = await call("email-set", squat.key, { email: "real@example.com" });
  assert.equal((await call("email-confirm", squat.key, { email: "real@example.com", ticket: again.json.ticket, code: last() })).json.error, "email-used");
});

test("nobody opens a space without agreeing to the terms", async () => {
  assert.equal((await call("signup-space", "", { displayName: "Zed", email: "zed@example.com" })).json.error, "terms-first");
  assert.equal(post.length, 0);
});

test("the terms agreed to are the ones on the page, and each page is where it is linked", async () => {
  const read = (/** @type {string} */ f) => readFile(new URL(f, import.meta.url), "utf8");
  const [, y, m, d] = must((await read("../server/api/courses.js")).match(/const TERMS = "(\d+)-(\d+)-(\d+)"/), "the date of the terms");
  const said = new Date(Date.UTC(+y, +m - 1, +d)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  for (const page of ["terms", "privacy"]) assert.ok((await read(`../public/${page}.html`)).includes(said), `${page} does not say ${said}`);
});

test("Brevo is sent the same words twice, with nothing in them read as code", () => {
  const b = brevoBody({ to: "a@example.com", subject: "Hi", text: "One <b>\n\nTwo & three\nfour\n" }, "ManyTongues <hello@example.com>");
  assert.deepEqual([b.sender, b.to], [{ name: "ManyTongues", email: "hello@example.com" }, [{ email: "a@example.com" }]]);
  assert.equal(b.htmlContent, "<html><body><p>One &lt;b&gt;</p><p>Two &amp; three<br>four</p></body></html>");
  assert.deepEqual(brevoBody({ to: "a@example.com", subject: "", text: "" }, "hello@example.com").sender, { email: "hello@example.com" });
});

test("a student adds an email, nobody else sees it, and it goes with the account", async () => {
  const lena = (await call("signup", "", { displayName: "Lena", code })).json;
  const set = await call("email-set", lena.key, { email: "lena@example.com" });
  assert.equal((await call("email-confirm", lena.key, { email: "lena@example.com", ticket: set.json.ticket, code: last() })).status, 200);
  const plain = (await call("signup", "", { displayName: "Maya", code })).json;
  for (const action of ["my-courses", "my-material", "whoami"]) {
    assert.ok(!JSON.stringify((await call(action, plain.key)).json).includes("lena@"), action);
  }
  assert.ok(!JSON.stringify((await call("admin-overview", boss.key)).json).includes("lena@"), "in a space's people");
  assert.ok(!JSON.stringify((await call("whoami", lena.key)).json).includes("mailKeys"));

  /* A new key ends the devices signed in by email as well. */
  const asked = await call("email-code", "", { email: "lena@example.com" });
  const by = (await call("email-signin", "", { email: "lena@example.com", ticket: asked.json.ticket, code: last() })).json.key;
  assert.equal((await call("whoami", by)).status, 200);
  const renewed = (await call("admin-reissue-key", boss.key, { handle: lena.user.handle })).json;
  assert.equal((await call("whoami", by)).status, 401);

  await call("delete-account", renewed.key, {});
  await call("email-code", "", { email: "lena@example.com" });
  assert.match(post[post.length - 1].text, /no account/);
});

test("a content report reaches the App admin, with somewhere to answer", async () => {
  const s = (await open("Nour", "nour@example.com")).json;
  /* After the space is opened, which is told of as well (0.947). */
  process.env.ALERT_TO = "owner@example.com";
  const say = () => call("send-feedback", s.key, { kind: "content", note: "This picture is mine." });
  await say();
  assert.deepEqual(post.slice(1).map((m) => m.to), ["owner@example.com"]);
  assert.ok(!post[1].text.includes("mine"));
  const read = async () => (await call("admin-all-reports", boss.key)).json.feedback.find((/** @type {any} */ f) => f.kind === "content");
  assert.equal((await read()).email, undefined, "an address nobody confirmed was given out");
  assert.equal((await call("email-confirm", s.key, { email: "nour@example.com", ticket: s.ticket, code: String(post[0].text).match(/\d{6}/)?.[0] })).status, 200);
  assert.equal((await read()).email, "nour@example.com");
});

test("the under-16 promise is asked once, and only of a space its teacher opened", async () => {
  const s = (await open("Hala", "hala@example.com")).json;
  const org = async (/** @type {string} */ key) => (await call("whoami", key)).json.user.org;
  assert.equal((await org(s.key)).askAges, true);
  assert.equal((await call("ages-agreed", s.key, {})).status, 200);
  assert.equal((await org(s.key)).askAges, undefined);
  assert.equal((await org(boss.key)).askAges, undefined);
});

test("people are counted by the day, and only the App admin reads it", async () => {
  const today = async () => Object.values((await call("admin-counts", boss.key)).json.counts)[0];
  const before = await today();
  const s = (await open("Rami", "rami@example.com")).json;
  await call("practiced", s.key, {});
  await call("practiced", s.key, {});
  const now = await today();
  assert.deepEqual([now.accounts - before.accounts, now.spaces - before.spaces, (now.practised || 0) - (before.practised || 0)], [1, 1, 1]);
  assert.equal((await call("admin-counts", s.key)).status, 403);
});

test("the owner is told when a teacher opens a space and when somebody joins (0.947)", async () => {
  await rm(path.join(dir, ".signups-told"), { force: true });
  process.env.ALERT_TO = "owner@example.com";
  try {
    await open("Newcomer", "newcomer@example.com");
    for (let i = 0; i < 50 && !post.some((m) => m.to === "owner@example.com"); i++) await new Promise((r) => setTimeout(r, 20));
    const told = post.filter((m) => m.to === "owner@example.com");
    assert.equal(told.length, 1);
    assert.match(told[0].text, /^Newcomer opened a space: Newcomer's Arabic\./);
    await call("signup", "", { displayName: "Joiner", code });
    /* Within the hour, so it waits. */
    let kept = "";
    for (let i = 0; i < 50 && !/"code":1/.test(kept); i++) {
      await new Promise((r) => setTimeout(r, 20));
      kept = await readFile(path.join(dir, ".signups-told"), "utf8");
    }
    assert.match(kept, /"code":1/);
  } finally {
    delete process.env.ALERT_TO;
  }
});

test("the first 100 teachers are marked, and the homepage stops promising after them (0.950)", async () => {
  const store = getStore("arabic-courses");
  const page = async () => (await fetch(`${origin}/`)).text();
  const rows = async () => (await call("admin-orgs", boss.key)).json;
  const row = async (/** @type {string} */ name) => (await rows()).orgs.find((/** @type {any} */ o) => o.name === `${name}'s Arabic`);
  const confirm = async (/** @type {any} */ s, /** @type {string} */ email, /** @type {string} */ digits) =>
    assert.equal((await call("email-confirm", s.json.key, { email: `${email}@example.com`, ticket: s.json.ticket, code: digits })).status, 200);

  const early = await open("Early", "early@example.com");
  const earlyCode = last();
  assert.equal((await row("Early")).first, false, "counted before the email was confirmed");
  assert.match(await page(), /Free forever for the first 100 teachers/);

  /* All but one of the places taken, by spaces as they were kept before 0.950. */
  const taken = (await rows()).orgs.filter((/** @type {any} */ o) => o.first).length;
  const made = Array.from({ length: 99 - taken }, (_, i) => `ofill${i}`);
  for (const id of made) await store.set(`org:${id}`, JSON.stringify({ id, name: id, slug: id, formerSlugs: [], admins: [], selfMade: true }));
  const before = JSON.parse(String(await store.get("index:orgs")));
  await store.set("index:orgs", JSON.stringify(before.concat(made)));
  const last100 = await open("Hundredth", "hundredth@example.com");
  await confirm(last100, "hundredth", last());
  assert.equal((await row("Hundredth")).first, true);
  assert.equal((await rows()).firstOver, true);

  const html = await page();
  assert.doesNotMatch(html, /first 100/);
  assert.match(html, /If that ever has to change, you'll hear months ahead/);

  /* Who signed up under the promise keeps it; who came after has none. */
  await confirm(early, "early", earlyCode);
  assert.equal((await row("Early")).first, true);
  const after_ = await open("After", "after@example.com");
  await confirm(after_, "after", last());
  assert.equal((await row("After")).first, false);

  /* Somebody leaving doesn't bring it back. */
  await store.set("index:orgs", JSON.stringify(JSON.parse(String(await store.get("index:orgs"))).filter((/** @type {string} */ id) => !made.includes(id))));
  await confirm(await open("Later", "later@example.com"), "later", last());
  assert.equal((await rows()).firstOver, true);
  assert.equal((await row("Later")).first, false);
});

test("twenty new spaces a day, and an address already taken gets another", async () => {
  await getStore("arabic-courses").set("newspaces", JSON.stringify({ day: new Date().toISOString().slice(0, 10), n: 19 }));
  const s = await open("Sara Haddad", "sara2@example.com");
  assert.match((await call("whoami", s.json.key)).json.user.org.slug, /^sara-haddad-[0-9a-f]{4}$/);
  assert.equal((await open("Late", "late@example.com")).json.error, "full-today");
});

test("no address is written in the name of a stored file", async () => {
  const names = await readdir(path.join(dir, "arabic-courses"));
  assert.deepEqual(names.filter((n) => n.includes("example")), []);
});

/* Audit 12 (0.958). */
/** @param {string} action @param {string} from @param {unknown} body @param {string} [key] */
async function from(action, from, body, key) {
  const res = await fetch(`${origin}/api/courses?action=${action}`, {
    method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": from, ...(key ? { "x-key": key } : {}) }, body: JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
}

test("a confirmed email is left only with a code sent to it", async () => {
  const email = "maya.old@example.com";
  const s = (await call("signup", "", { displayName: "Maya", code })).json;
  const first = (await call("email-set", s.key, { email })).json;
  assert.equal((await call("email-confirm", s.key, { email, ticket: first.ticket, code: last() })).status, 200);
  const move = { email: "maya.new@example.com" };
  post = [];
  assert.equal((await call("email-set", s.key, move)).json.error, "old-email-first");
  assert.equal((await call("email-confirm", s.key, { ...move, ticket: "x", code: "123456" })).json.error, "old-email-first");
  assert.equal(post.length, 0);

  const old = (await call("email-old", s.key, {})).json;
  assert.equal(post[0].to, email);
  assert.match(post[0].text, /change or remove/);
  const right = last();
  assert.equal((await call("email-old", s.key, { ticket: old.ticket, code: right === "000000" ? "000001" : "000000" })).status, 403);
  /* It is no code for signing in. */
  assert.equal((await call("email-signin", "", { email, ticket: old.ticket, code: right })).status, 403);
  assert.equal((await call("email-old", s.key, { ticket: old.ticket, code: right })).status, 200);
  assert.equal((await call("whoami", s.key)).json.user.emailFree, true);
  assert.ok(!JSON.stringify((await call("whoami", s.key)).json).includes("emailPass"));
  /* From this device only. */
  const asked = (await call("email-code", "", { email })).json;
  const second = (await call("email-signin", "", { email, ticket: asked.ticket, code: last() })).json.key;
  assert.equal((await call("email-set", second, move)).json.error, "old-email-first");

  const set = (await call("email-set", s.key, move)).json;
  assert.equal((await call("email-confirm", s.key, { ...move, ticket: set.ticket, code: last() })).status, 200);
  const me = (await call("whoami", s.key)).json.user;
  assert.deepEqual([me.email, me.emailFree], [move.email, false], "one pass, one change");
});

test("an email can't be taken off without its code, and the App admin's new key is a way past it", async () => {
  const email = "zein@example.com";
  const zein = (await call("signup", "", { displayName: "Zein", code })).json;
  const set = (await call("email-set", zein.key, { email })).json;
  assert.equal((await call("email-confirm", zein.key, { email, ticket: set.ticket, code: last() })).status, 200);
  assert.equal((await call("email-remove", zein.key, {})).json.error, "old-email-first");
  const fresh = (await call("admin-reissue-key", boss.key, { handle: zein.user.handle })).json.key;
  assert.equal((await call("email-remove", fresh, {})).status, 200);
  assert.equal((await call("whoami", fresh)).json.user.email, "");
});

test("a stranger asking for codes does not keep the owner of the address out", async () => {
  const email = "maya.new@example.com";
  for (let i = 0; i < 5; i++) assert.equal((await from("email-code", "1.1.1.1", { email })).status, 200);
  assert.equal((await from("email-code", "1.1.1.1", { email })).json.error, "mail-wait");
  assert.equal((await from("email-code", "2.2.2.2", { email })).status, 200);
  /* Twenty an hour from everywhere together. */
  let sent = 6;
  for (let i = 0; i < 30; i++) if ((await from("email-code", `3.3.3.${i}`, { email })).status === 200) sent++;
  assert.ok(sent <= 20 && sent >= 15, String(sent));
});

test("emails to addresses nobody has stop at a hundred a day, and the owner hears of two hundred", async () => {
  const store = getStore("arabic-courses");
  const day = new Date().toISOString().slice(0, 10);
  await store.set("newmails", JSON.stringify({ day, sent: 198, strangers: 99 }));
  process.env.ALERT_TO = "owner@example.com";
  try {
    assert.equal((await from("email-code", "4.4.4.4", { email: "no1@example.com" })).status, 200);
    assert.equal(post.length, 1);
    const silent = await from("email-code", "4.4.4.4", { email: "no2@example.com" });
    assert.deepEqual([silent.status, Object.keys(silent.json).sort()], [200, ["ok", "ticket"]], "the answer gave it away");
    assert.equal(post.length, 1);
    /* Somebody with an account still gets theirs. */
    await from("email-code", "4.4.4.4", { email: "sara@example.com" });
    assert.deepEqual(post.map((m) => m.to).sort(), ["no1@example.com", "owner@example.com", "sara@example.com"]);
  } finally {
    delete process.env.ALERT_TO;
    await store.delete("newmails");
  }
});
