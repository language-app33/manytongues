/* The owner's email when the app is failing (0.933; the public launch, 11a). */
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { ENOUGH, forgetFailures, noteFailure, noteStart, noteStop } from "../server/alerts.js";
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
  await noteStop(dir);
  assert.equal(await noteStart(dir), false);
  assert.equal(await noteStart(dir), true);
  assert.equal(post.length, 1);
  await rm(dir, { recursive: true, force: true });
});
