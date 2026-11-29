#!/usr/bin/env node
/*
 * Putting a nightly copy back (0.773; server/nightly.js).
 *
 *   BACKUP_PASSPHRASE=… node scripts/nightly-restore.mjs <copy.mtbak> <empty folder>
 *   BACKUP_PASSPHRASE=… BACKUP_S3_…=… node scripts/nightly-restore.mjs --night 2026-11-29 <empty folder>
 *   BACKUP_S3_…=… node scripts/nightly-restore.mjs --list
 *
 * The folder it fills is a data folder: point DATA_DIR at it (or copy it
 * onto a fresh volume) and start the server. It refuses a folder that is
 * not empty, a wrong passphrase, and a copy cut short, before writing
 * anything. docs/NIGHTLY-COPY.md has the whole of it, in plain steps.
 */
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { keyFor, nightlyConfig, s3, unpackInto } from "../server/nightly.js";

const args = process.argv.slice(2);
const cfg = nightlyConfig();
const say = (/** @type {string} */ m) => console.log(m);

if (args[0] === "--list") {
  const out = [];
  for (let d = 0; d < 40; d++) {
    const key = keyFor(Date.now() - d * 86400000);
    const head = await s3(cfg, "HEAD", key).catch(() => null);
    if (head && head.status === 200) out.push(`${key}  ${head.headers["content-length"]} bytes`);
  }
  say(out.length ? out.join("\n") : "No nightly copies found in the last 40 days.");
  process.exit(0);
}

const passphrase = process.env.BACKUP_PASSPHRASE || "";
if (!passphrase) {
  console.error("Set BACKUP_PASSPHRASE to the passphrase the copies were made with.");
  process.exit(2);
}

let file = "";
let dir = "";
let work = "";
if (args[0] === "--night") {
  const night = String(args[1] || "");
  dir = String(args[2] || "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(night) || !dir) {
    console.error("Usage: --night YYYY-MM-DD <empty folder>");
    process.exit(2);
  }
  work = await mkdtemp(path.join(tmpdir(), "manytongues-restore-"));
  file = path.join(work, "copy.mtbak");
  const got = await s3(cfg, "GET", `nightly/${night}.mtbak`, { out: file });
  if (got.status !== 200) {
    console.error(`Could not download the copy of ${night}: ${got.status} ${got.text}`);
    process.exit(1);
  }
} else {
  file = String(args[0] || "");
  dir = String(args[1] || "");
  if (!file || !dir) {
    console.error("Usage: node scripts/nightly-restore.mjs <copy.mtbak> <empty folder>");
    process.exit(2);
  }
}

try {
  const done = await unpackInto(file, dir, passphrase);
  say(`Put back ${done.files} files (${done.bytes} bytes), as they were at ${new Date(done.takenAt).toISOString()}, into ${dir}.`);
} catch (e) {
  console.error(`Nothing was put back: ${String((e && /** @type {Error} */ (e).message) || e)}`);
  process.exitCode = 1;
} finally {
  if (work) await rm(work, { recursive: true, force: true });
}
