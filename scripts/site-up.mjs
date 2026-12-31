#!/usr/bin/env node
/*
 * Whether the live site answers, asked from outside it (0.937; the public
 * launch, 11a). Run by .github/workflows/site-up.yml.
 *
 * When it does not, an issue is opened on this repository, and GitHub emails
 * whoever watches it. When it answers again the issue is closed, which is
 * the second email. One issue for one time down, however long: an open one
 * means it has been said.
 *
 *   SITE=https://… node scripts/site-up.mjs            says, and opens or closes the issue
 *   SITE=https://… node scripts/site-up.mjs --say-only  only says
 */
const SITE = process.env.SITE || "";
const API = process.env.GITHUB_API_URL || "https://api.github.com";
const REPO = process.env.GITHUB_REPOSITORY || "";
const LABEL = "site-down";
/* Three misses, half a minute apart, before it counts: a deploy restarts
   the site and one lost request is nobody's emergency. */
const TRIES = 3;
const WAIT_MS = Number(process.env.WAIT_MS || 30000);
const sayOnly = process.argv.includes("--say-only");

/** "" when it answers as the app does, and otherwise what was wrong. */
async function wrong() {
  try {
    /* The app's own answer, so a host's "nothing here" page is not taken for it. */
    const res = await fetch(`${SITE}/api/version`, { signal: AbortSignal.timeout(15000), headers: { "cache-control": "no-cache" } });
    /* Who answered is for the log: "railway-edge" is Railway with no app
       behind the address, and anything else is not Railway at all. */
    if (!res.ok) {
      console.log(`${res.status} from ${res.headers.get("server") || "a server that doesn't say what it is"}, at ${res.url}`);
      return `it answered with an error (${res.status})`;
    }
    const said = await res.json().catch(() => null);
    return said && typeof said === "object" ? "" : "something answered, but not the app";
  } catch (err) {
    return err instanceof Error && err.name === "TimeoutError" ? "it took longer than 15 seconds" : "it could not be reached";
  }
}

/** @param {string} path @param {string} [method] @param {unknown} [body] */
async function github(path, method = "GET", body) {
  const res = await fetch(`${API}/repos/${REPO}${path}`, {
    method,
    headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: "application/vnd.github+json", "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  });
  if (!res.ok) throw new Error(`GitHub: ${method} ${path} answered ${res.status}`);
  return res.json();
}

if (!SITE) throw new Error("SITE is not set");
let why = await wrong();
for (let i = 1; why && i < TRIES; i++) {
  await new Promise((r) => setTimeout(r, WAIT_MS));
  why = await wrong();
}
console.log(why ? `${SITE} is down: ${why}` : `${SITE} answers`);

if (!sayOnly) {
  /* Only its own: anybody may open an issue here, but only the workflow and
     the owner can put a label on one. */
  const [open] = await github(`/issues?state=open&labels=${LABEL}&per_page=1`);
  if (why && !open) {
    await github("/issues", "POST", {
      title: "The ManyTongues site is down",
      labels: [LABEL],
      body: `${SITE} was asked ${TRIES} times and is not working: ${why}.\n\nRailway shows whether the app is running, and its log says why not. This closes by itself when the site answers again.`,
    });
  } else if (!why && open) {
    await github(`/issues/${open.number}/comments`, "POST", { body: "The site answers again." });
    await github(`/issues/${open.number}`, "PATCH", { state: "closed" });
  }
}
