/* The owner's email when the app is failing (0.933; the public launch, 11a). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, statfs } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { ENOUGH, forgetFailures, forgetReadings, noteFailure, noteLevels, noteSignup, noteStart, noteStop } from "../server/alerts.js";
import { diskLevel, memoryLevel } from "../server/resources.js";
import { setSender } from "../server/email.js";

/** @type {import("../server/email.js").Mail[]} */
const post = [];
setSender(async (m) => void post.push(m));
process.env.ALERT_TO = "owner@example.com";

test("several failures send one email, and no second within the hour", async () => {
  forgetFailures();
  const t = Date.now();
  for (let i = 0; i < ENOUGH - 1; i++) await noteFailure("/api/courses save-card", t + i);
  assert.equal(post.length, 0, "a hiccup is not worth an email");
  await noteFailure("/api/courses <b>sara@example.com</b>", t + 10);
  for (let i = 0; i < 50; i++) await noteFailure("/api/sync", t + 20 + i);
  assert.equal(post.length, 1);
  assert.equal(post[0].to, "owner@example.com");
  assert.match(post[0].text, /4 × \/api\/courses save-card/);
  assert.ok(!post[0].text.includes("sara"), "what was asked for got into the email");
  for (let i = 0; i < ENOUGH; i++) await noteFailure("/api/sync", t + 61 * 60 * 1000 + i);
  assert.equal(post.length, 2);
});

test("starting again after a crash is told, and after a normal stop is not", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "manytongues-alerts-"));
  forgetFailures();
  post.length = 0;
  assert.equal(await noteStart(dir), false);
  noteStop(dir);
  assert.equal(await noteStart(dir), false);
  assert.equal(await noteStart(dir), true);
  assert.equal(post.length, 1);
  /* A new process each time: what it remembers of the last email is gone. */
  forgetFailures();
  assert.equal(await noteStart(dir), true);
  assert.equal(post.length, 1, "a site that keeps crashing sent a second email within the hour");
  await rm(dir, { recursive: true, force: true });
});

test("a new version is not a crash, however the old one ended (0.944)", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "manytongues-alerts-"));
  forgetFailures();
  post.length = 0;
  try {
    process.env.RAILWAY_DEPLOYMENT_ID = "old";
    await noteStart(dir);
    /* The old one is killed before it can take its mark away. */
    process.env.RAILWAY_DEPLOYMENT_ID = "new";
    assert.equal(await noteStart(dir), false);
    /* The old one stops late, and leaves the new one's mark alone. */
    process.env.RAILWAY_DEPLOYMENT_ID = "old";
    noteStop(dir);
    process.env.RAILWAY_DEPLOYMENT_ID = "new";
    assert.equal(post.length, 0);
    assert.equal(await noteStart(dir), true, "a real crash of the new one went unnoticed");
    assert.equal(post.length, 1);
  } finally {
    delete process.env.RAILWAY_DEPLOYMENT_ID;
    await rm(dir, { recursive: true, force: true });
  }
});

const MIN = 60 * 1000;
const DAY = 24 * 60 * MIN;
const folder = () => mkdtemp(path.join(tmpdir(), "manytongues-alerts-"));

test("the first sign-up is told at once, and the next ones together an hour later (0.947)", async () => {
  const dir = await folder();
  post.length = 0;
  const t = Date.now();
  await noteSignup(dir, { name: "Layla", space: "Layla's Arabic" }, t);
  assert.equal(post.length, 1);
  assert.match(post[0].text, /^Layla opened a space: Layla's Arabic\./);
  await Promise.all([noteSignup(dir, "code", t + MIN), noteSignup(dir, "code", t + MIN), noteSignup(dir, { name: "Layla", space: "Layla's Arabic" }, t + MIN)]);
  await noteSignup(dir, null, t + 59 * MIN);
  assert.equal(post.length, 1, "more than one email in the hour");
  await noteSignup(dir, null, t + 61 * MIN);
  assert.equal(post.length, 2);
  assert.match(post[1].subject, /^3 people signed up/);
  assert.match(post[1].text, /^Layla opened a space: Layla's Arabic\.\n2 people joined/);
  await noteSignup(dir, null, t + 200 * MIN);
  assert.equal(post.length, 2, "an email about nobody");
  await rm(dir, { recursive: true, force: true });
});

test("a sign-up whose email fails is told later (0.947)", async () => {
  const dir = await folder();
  post.length = 0;
  setSender(async () => {
    throw new Error("down");
  });
  await noteSignup(dir, "code");
  setSender(async (m) => void post.push(m));
  await noteSignup(dir, null);
  assert.equal(post.length, 1);
  await rm(dir, { recursive: true, force: true });
});

test("running low is told once, again when worse, and weekly while it lasts (0.947)", async () => {
  const dir = await folder();
  forgetReadings();
  post.length = 0;
  const t = Date.now();
  await noteLevels(dir, { disk: 0.79, memory: 0.5, processor: 0.1 }, t);
  assert.equal(post.length, 0);
  await noteLevels(dir, { disk: 0.81 }, t);
  assert.match(post[0].subject, /running low on storage/);
  assert.match(post[0].text, /^81% /);
  /* Up and down around the line is one shortage, a restart between or not. */
  await noteLevels(dir, { disk: 0.79 }, t + 10 * MIN);
  forgetReadings();
  await noteLevels(dir, { disk: 0.82 }, t + 20 * MIN);
  assert.equal(post.length, 1);
  await noteLevels(dir, { disk: 0.96 }, t + 30 * MIN);
  assert.match(post[1].subject, /almost out of storage/);
  await noteLevels(dir, { disk: 0.96 }, t + 6 * DAY);
  assert.equal(post.length, 2);
  await noteLevels(dir, { disk: 0.96 }, t + 8 * DAY);
  assert.equal(post.length, 3);
  await noteLevels(dir, { disk: 0.5 }, t + 10 * DAY);
  await noteLevels(dir, { disk: 0.85 }, t + 11 * DAY);
  assert.equal(post.length, 4, "a new shortage went untold");
  await rm(dir, { recursive: true, force: true });
});

test("a busy moment is not a shortage (0.947)", async () => {
  const dir = await folder();
  forgetReadings();
  post.length = 0;
  await noteLevels(dir, { memory: 0.9, processor: 0.99 });
  await noteLevels(dir, { memory: 0.5, processor: 0.99 });
  assert.equal(post.length, 0);
  await noteLevels(dir, { memory: 0.9, processor: 0.99 });
  assert.match(post[0].subject, /almost out of processor/);
  await noteLevels(dir, { memory: 0.9 });
  assert.match(post[1].subject, /running low on memory/);
  await rm(dir, { recursive: true, force: true });
});

test("the readings are shares of what there is (0.947)", async () => {
  assert.equal(diskLevel({ blocks: 100, bfree: 30, bavail: 20, files: 0, ffree: 0 }), 70 / 90);
  assert.equal(diskLevel({ blocks: 100, bfree: 90, bavail: 90, files: 100, ffree: 5 }), 0.95);
  for (const x of [diskLevel(await statfs(tmpdir())), memoryLevel()]) assert.ok(x > 0 && x <= 1, String(x));
});

test("beta's emails say so (0.947)", async () => {
  const dir = await folder();
  post.length = 0;
  process.env.RAILWAY_ENVIRONMENT_NAME = "beta";
  await noteSignup(dir, "code");
  delete process.env.RAILWAY_ENVIRONMENT_NAME;
  assert.equal(post[0].subject, "[Beta] Somebody signed up to ManyTongues");
  await rm(dir, { recursive: true, force: true });
});
