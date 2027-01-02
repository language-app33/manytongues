/*
 * Audit 14: what the site tells browsers, what its failures tell strangers,
 * and who is told when the App admin key is used.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";

const data = await mkdtemp(path.join(tmpdir(), "page-rules-"));
const dist = await mkdtemp(path.join(tmpdir(), "page-rules-dist-"));
process.env.DATA_DIR = data;
process.env.DIST_DIR = dist;
process.env.ADMIN_KEY = "the-admin-key";
process.env.ALERT_TO = "owner@example.com";
await mkdir(path.join(dist, "site"));
const INLINE = "\nvar here = 1;\n";
await writeFile(path.join(dist, "index.html"), '<!doctype html><script type="module" src="/assets/a.js"></script>');
await writeFile(path.join(dist, "site", "home.html"), `<!doctype html><script>${INLINE}</script><script type="application/ld+json">{"a":1}</script>%ORIGIN%`);
await writeFile(path.join(dist, "app.js"), "1");

const { setSender } = await import("../server/email.js");
/** @type {any[]} */
const post = [];
/* The sign-up is told too, which is another test's. */
setSender(async (m) => void (/App admin/.test(m.subject) && post.push(m)));
const { createApp } = await import("../server/index.js");
const server = createApp();
await new Promise((r) => server.listen(0, "127.0.0.1", () => r(null)));
const base = `http://127.0.0.1:${/** @type {any} */ (server.address()).port}`;
after(async () => {
  server.close();
  await rm(data, { recursive: true, force: true });
  await rm(dist, { recursive: true, force: true });
});

const rule = (/** @type {Response} */ r, /** @type {string} */ name) =>
  (r.headers.get("content-security-policy") || "").split("; ").find((x) => x.startsWith(name)) || "";

test("nothing the site answers can be shown inside another website, and https is remembered", async () => {
  for (const at of ["/", "/main", "/app.js", "/missing.png", "/%", "/api/version", "/api/none", "/api/courses?action=doors"]) {
    const r = await fetch(base + at);
    assert.equal(rule(r, "frame-ancestors"), "frame-ancestors 'none'", at);
    assert.equal(r.headers.get("x-frame-options"), "DENY", at);
    assert.equal(r.headers.get("x-content-type-options"), "nosniff", at);
    assert.equal(r.headers.get("strict-transport-security"), "max-age=31536000", at);
  }
});

test("a page runs the site's own files, and only the script it was built with", async () => {
  assert.equal(rule(await fetch(`${base}/main`), "script-src"), "script-src 'self'");
  const print = createHash("sha256").update(INLINE).digest("base64");
  assert.equal(rule(await fetch(`${base}/`), "script-src"), `script-src 'self' 'sha256-${print}'`, "data for searches needs no leave");
});

test("the worker that keeps the app for offline may load the site's own files (0.969)", async () => {
  const r = await fetch(`${base}/app.js`);
  assert.equal(rule(r, "default-src"), "default-src 'self'", "a worker follows the policy of its own file, not the page's");
  assert.equal(rule(r, "script-src"), "", "and nothing narrower over it");
  assert.equal(rule(r, "connect-src"), "");
});

test("using the App admin key tells the owner, once for each person", async () => {
  const ask = (/** @type {string} */ action, /** @type {any} */ body, key = "") =>
    fetch(`${base}/api/courses?action=${action}`, { method: "POST", headers: { "content-type": "application/json", "x-key": key }, body: JSON.stringify(body) }).then((r) => r.json());
  const sam = await ask("signup", { displayName: "Sam" });
  await ask("claim-admin", { adminKey: "wrong" }, sam.key);
  assert.equal(post.length, 0);
  assert.equal((await ask("claim-admin", { adminKey: "the-admin-key" }, sam.key)).ok, true);
  assert.equal(post.length, 1);
  assert.equal(post[0].to, "owner@example.com");
  assert.match(post[0].text, new RegExp(`^Sam \\(${sam.user.handle}\\) entered the App admin key on .* UTC\\.`));
  await ask("claim-admin", { adminKey: "the-admin-key" }, sam.key);
  assert.equal(post.length, 1, "they already were one");
});
