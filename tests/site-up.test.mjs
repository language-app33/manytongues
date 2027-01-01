/* The outside check: one issue for one time down, closed when it is back. */
import { test } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";

/** @type {"up" | "error" | "page"} */
let site = "up";
let asked = 0;
/** @type {{ number: number, state: string, title: string, body: string }[]} */
const issues = [];
/** @type {string[]} */
const comments = [];
const server = createServer(async (req, res) => {
  let text = "";
  for await (const c of req) text += c;
  const body = text ? JSON.parse(text) : {};
  const url = req.url || "";
  /** @param {number} code @param {unknown} out */
  const say = (code, out) => {
    res.writeHead(code, { "content-type": "application/json" });
    res.end(typeof out === "string" ? out : JSON.stringify(out));
  };
  if (url === "/api/version") {
    asked += 1;
    return site === "up" ? say(200, { release: "1" }) : site === "error" ? say(502, "") : say(200, "<html>Nothing here</html>");
  }
  if (req.method === "GET") return say(200, issues.filter((i) => i.state === "open"));
  if (url.endsWith("/comments")) return say(201, { id: comments.push(body.body) });
  if (req.method === "PATCH") return say(200, Object.assign(issues[Number(url.split("/").pop()) - 1], body));
  const made = { number: issues.length + 1, state: "open", title: body.title, body: body.body };
  issues.push(made);
  return say(201, made);
});

/** @param {string[]} args */
const run = (...args) => new Promise((resolve, reject) => {
  const at = `http://127.0.0.1:${/** @type {import("node:net").AddressInfo} */ (server.address()).port}`;
  const p = spawn(process.execPath, [fileURLToPath(new URL("../scripts/site-up.mjs", import.meta.url)), ...args], {
    env: { ...process.env, SITE: at, GITHUB_API_URL: at, GITHUB_REPOSITORY: "o/r", GITHUB_TOKEN: "t", WAIT_MS: "5" },
    stdio: "ignore",
  });
  p.on("error", reject);
  p.on("exit", resolve);
});

test("down is said once, back up is said once, and neither while nothing changes", async () => {
  await new Promise((r) => server.listen(0, "127.0.0.1", () => r(undefined)));
  try {
    assert.equal(await run(), 0);
    assert.deepEqual([issues.length, asked], [0, 1]);
    site = "error";
    assert.equal(await run("--say-only"), 0);
    assert.equal(issues.length, 0, "a trial opened an issue");
    asked = 0;
    await run();
    assert.deepEqual([issues.length, asked], [1, 3]);
    assert.match(issues[0].body, /502/);
    assert.match(issues[0].body, /@o\b/, "the owner is not named, so GitHub may not email them");
    site = "page";
    await run();
    assert.equal(issues.length, 1, "said twice for one time down");
    site = "up";
    await run();
    assert.deepEqual([issues[0].state, comments.length], ["closed", 1]);
    assert.match(comments[0], /@o\b/);
    await run();
    assert.equal(comments.length, 1);
    site = "page";
    await run();
    assert.equal(issues.length, 2, "a page that is not the app was taken for it");
    await run("--try");
    assert.deepEqual([issues[2].state, issues[1].state], ["closed", "open"], "a test warning touched a real one");
    assert.match(issues[2].title, /^Test/);
  } finally {
    server.closeAllConnections();
    await new Promise((r) => server.close(() => r(undefined)));
  }
});
