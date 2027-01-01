/* Beta watching the live app: one email when it is down, one when it is back. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { setSender } from "../server/email.js";
import { AWAY, watcher } from "../server/live-watch.js";

/** @type {import("../server/email.js").Mail[]} */
const post = [];
let mailWorks = true;
setSender(async (m) => {
  if (!mailWorks) throw new Error("no");
  post.push(m);
});
process.env.ALERT_TO = "owner@example.com";
process.env.RAILWAY_ENVIRONMENT_NAME = "beta";

test("down for a minute is told once, a short gap never, and back is told once", async () => {
  let site = "up";
  const server = createServer((_req, res) => {
    res.writeHead(site === "error" ? 502 : 200);
    res.end(site === "up" ? '{"release":"1"}' : "<html>Nothing here</html>");
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
  const look = watcher(`http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`);
  const t = Date.now();
  await look(t);
  site = "error";
  await look(t + 1000);
  await look(t + 1000 + AWAY / 2);
  site = "up";
  await look(t + AWAY);
  assert.equal(post.length, 0, "a new version going out was taken for a fault");

  site = "page";
  await look(t + 100000);
  mailWorks = false;
  await look(t + 100000 + AWAY);
  mailWorks = true;
  await look(t + 130000 + AWAY);
  await look(t + 160000 + AWAY);
  assert.equal(post.length, 1, "not sent again after failing, or sent twice");
  assert.equal(post[0].to, "owner@example.com");
  assert.equal(post[0].subject, "The live ManyTongues app is down", "beta says it is about beta");

  server.closeAllConnections();
  await new Promise((r) => server.close(() => r(undefined)));
  await look(t + 190000 + AWAY);
  assert.equal(post.length, 1);
});

test("back is told, with how long it was", async () => {
  post.length = 0;
  let up = false;
  const server = createServer((_req, res) => {
    res.writeHead(up ? 200 : 503);
    res.end("{}");
  });
  await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
  const look = watcher(`http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`);
  await look(1000);
  await look(1000 + AWAY);
  up = true;
  await look(1000 + 5 * 60000);
  await look(1000 + 6 * 60000);
  assert.equal(post.length, 2);
  assert.match(post[1].subject, /is back/);
  assert.match(post[1].text, /about 5 minutes/);
  server.closeAllConnections();
  await new Promise((r) => server.close(() => r(undefined)));
});
