/*
 * The nightly copy (0.774; docs/AUDIT-stability-0.759.md #42, the owner's
 * answers 2a and 15a).
 *
 * Until this, nothing was copied anywhere unless an App admin pressed Back
 * up and kept the file: lose the volume and the last such file was all
 * there was. So once a night the server packs every file under the data
 * folder, locks it with a passphrase the owner holds, and sends it to
 * object storage somewhere else (Hetzner, by the owner's choice; anything
 * that speaks S3 works the same). Thirty nights are kept.
 *
 * A copy of the folder rather than a backup file of the app's own kind, on
 * purpose: it holds everything, including what no backup file knows about,
 * and is put back by unpacking it into an empty volume
 * (scripts/nightly-restore.mjs). The app's own Back up stays for moving a
 * site or a space and for keeping a copy by hand.
 *
 * Only Node's own modules, like the rest of the server. Nothing here can
 * stop the site: a copy that fails is logged and recorded for Super admin
 * to see, and tried again the next night.
 *
 * The file: "MTNIGHT1", a 16-byte salt, a 12-byte IV, then AES-256-GCM
 * over gzip over lines of JSON, and the 16-byte tag at the end. The key is
 * scrypt of the passphrase and the salt. The first line says what the file
 * is, one line per stored file follows ({ p: path, d: base64 }), and the
 * last line counts them, so a copy cut short cannot be mistaken for a
 * whole one.
 */

import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scryptSync } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { mkdtemp, mkdir, open, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import http from "node:http";
import https from "node:https";
import { tmpdir } from "node:os";
import path from "node:path";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { createGunzip, createGzip } from "node:zlib";

const MAGIC = Buffer.from("MTNIGHT1");
const SALT = 16;
const IV = 12;
const TAG = 16;

/* ---------------- configuration ---------------- */

/** The settings, all from the environment. `missing` names what is not set. */
export function nightlyConfig(env = process.env) {
  const endpoint = String(env.BACKUP_S3_ENDPOINT || "").replace(/\/+$/, "");
  const host = (() => {
    try {
      return new URL(endpoint).hostname;
    } catch (e) {
      return "";
    }
  })();
  /* Hetzner's endpoints carry their region first: fsn1.your-objectstorage.com. */
  const guessed = /^([a-z]+\d+)\./.exec(host);
  const need = ["BACKUP_S3_ENDPOINT", "BACKUP_S3_BUCKET", "BACKUP_S3_ACCESS_KEY", "BACKUP_S3_SECRET_KEY", "BACKUP_PASSPHRASE"];
  return {
    missing: need.filter((k) => !env[k]),
    endpoint,
    bucket: String(env.BACKUP_S3_BUCKET || ""),
    region: String(env.BACKUP_S3_REGION || (guessed ? guessed[1] : "us-east-1")),
    accessKey: String(env.BACKUP_S3_ACCESS_KEY || ""),
    secretKey: String(env.BACKUP_S3_SECRET_KEY || ""),
    passphrase: String(env.BACKUP_PASSPHRASE || ""),
    keep: Math.max(1, Number(env.BACKUP_KEEP_NIGHTS) || 30),
  };
}

/* ---------------- signing (AWS Signature Version 4) ---------------- */

const sha256 = (/** @type {string | Buffer} */ x) => createHash("sha256").update(x).digest("hex");
const hmac = (/** @type {Buffer | string} */ key, /** @type {string} */ x) => createHmac("sha256", key).update(x).digest();
/* RFC 3986, as S3 wants a path segment encoded. */
const enc = (/** @type {string} */ s) =>
  encodeURIComponent(s).replace(/[!'()*]/g, (c) => "%" + c.charCodeAt(0).toString(16).toUpperCase());

/**
 * The headers that sign a request, Authorization included.
 * @param {{ method: string, url: string, headers?: Record<string, string>, payloadHash: string,
 *   accessKey: string, secretKey: string, region: string, service?: string, now?: Date }} o
 */
export function signV4({ method, url, headers = {}, payloadHash, accessKey, secretKey, region, service = "s3", now = new Date() }) {
  const u = new URL(url);
  const amzDate = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  const day = amzDate.slice(0, 8);
  /** @type {Record<string, string>} */
  const all = { ...headers, host: u.host, "x-amz-content-sha256": payloadHash, "x-amz-date": amzDate };
  const names = Object.keys(all).map((k) => k.toLowerCase()).sort();
  const lower = Object.fromEntries(Object.entries(all).map(([k, v]) => [k.toLowerCase(), String(v).trim().replace(/\s+/g, " ")]));
  const canonicalHeaders = names.map((k) => `${k}:${lower[k]}\n`).join("");
  const signedHeaders = names.join(";");
  const canonicalPath = u.pathname.split("/").map((s) => enc(decodeURIComponent(s))).join("/") || "/";
  const query = [...u.searchParams.entries()]
    .map(([k, v]) => [enc(k), enc(v)])
    .sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : a[1] < b[1] ? -1 : 1))
    .map(([k, v]) => `${k}=${v}`)
    .join("&");
  const canonical = [method, canonicalPath, query, canonicalHeaders, signedHeaders, payloadHash].join("\n");
  const scope = `${day}/${region}/${service}/aws4_request`;
  const toSign = ["AWS4-HMAC-SHA256", amzDate, scope, sha256(canonical)].join("\n");
  const key = hmac(hmac(hmac(hmac(`AWS4${secretKey}`, day), region), service), "aws4_request");
  const signature = createHmac("sha256", key).update(toSign).digest("hex");
  return {
    ...all,
    authorization: `AWS4-HMAC-SHA256 Credential=${accessKey}/${scope},SignedHeaders=${signedHeaders},Signature=${signature}`,
  };
}

/**
 * One request to the bucket, path-style.
 * @param {ReturnType<typeof nightlyConfig>} cfg
 * @param {string} method
 * @param {string} key
 * @param {{ file?: string, size?: number, hash?: string, out?: string }} [o]
 * @returns {Promise<{ status: number, headers: import("node:http").IncomingHttpHeaders, text: string }>}
 */
export function s3(cfg, method, key, o = {}) {
  const url = `${cfg.endpoint}/${enc(cfg.bucket)}/${key.split("/").map(enc).join("/")}`;
  const payloadHash = o.hash || sha256("");
  /** @type {Record<string, string>} */
  const extra = o.file ? { "content-length": String(o.size), "content-type": "application/octet-stream" } : {};
  const headers = signV4({ method, url, headers: extra, payloadHash, accessKey: cfg.accessKey, secretKey: cfg.secretKey, region: cfg.region });
  const lib = url.startsWith("https:") ? https : http;
  return new Promise((resolve, reject) => {
    const req = lib.request(url, { method, headers, timeout: 10 * 60 * 1000 }, (res) => {
      if (o.out && res.statusCode === 200) {
        pipeline(res, createWriteStream(o.out)).then(() => resolve({ status: 200, headers: res.headers, text: "" }), reject);
        return;
      }
      /** @type {Buffer[]} */
      const parts = [];
      res.on("data", (c) => parts.push(c));
      res.on("end", () => resolve({ status: res.statusCode || 0, headers: res.headers, text: Buffer.concat(parts).toString("utf8").slice(0, 500) }));
      res.on("error", reject);
    });
    req.on("timeout", () => req.destroy(new Error("timed out")));
    req.on("error", reject);
    if (o.file) createReadStream(o.file).pipe(req);
    else req.end();
  });
}

/* ---------------- packing ---------------- */

/** Every stored file under `root`, as paths relative to it: not the copies
    kept behind documents, nor a write left half-done. */
async function listFiles(/** @type {string} */ root) {
  /** @type {string[]} */
  const out = [];
  const walk = async (/** @type {string} */ dir) => {
    for (const ent of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) await walk(full);
      else if (ent.isFile() && !ent.name.endsWith(".prev") && !ent.name.endsWith(".tmp")) out.push(path.relative(root, full));
    }
  };
  await walk(root);
  return out.sort();
}

/**
 * The data folder, packed and locked into `file`.
 * @param {string} root
 * @param {string} file
 * @param {string} passphrase
 * @returns {Promise<{ files: number, bytes: number, unread: string[] }>}
 */
export async function packFolder(root, file, passphrase, now = Date.now()) {
  const names = await listFiles(root);
  const salt = randomBytes(SALT);
  const iv = randomBytes(IV);
  const cipher = createCipheriv("aes-256-gcm", scryptSync(passphrase, salt, 32), iv);
  let files = 0;
  let bytes = 0;
  /** @type {string[]} */
  const unread = [];
  async function* lines() {
    yield JSON.stringify({ format: "manytongues-nightly", version: 1, takenAt: now }) + "\n";
    for (const p of names) {
      /** @type {Buffer} */
      let data;
      try {
        data = await readFile(path.join(root, p));
      } catch (e) {
        unread.push(p);
        continue;
      }
      files += 1;
      bytes += data.length;
      yield JSON.stringify({ p, d: data.toString("base64") }) + "\n";
    }
    yield JSON.stringify({ end: true, files, bytes, unread }) + "\n";
  }
  const out = createWriteStream(file);
  out.write(Buffer.concat([MAGIC, salt, iv]));
  await pipeline(Readable.from(lines()), createGzip(), cipher, out, { end: false });
  await new Promise((resolve, reject) => {
    out.on("error", reject);
    out.end(cipher.getAuthTag(), () => resolve(undefined));
  });
  return { files, bytes, unread };
}

/**
 * The file's lines, unlocked and unpacked as they are read: never the whole
 * of it at once, so a copy can be of any size (0.931). It used to be made
 * into one string, which stops at 512 MB, and a copy larger than that was
 * made every night and could not be put back.
 *
 * What it gives is not to be trusted until it has run to the end: only
 * there is it known that the passphrase was right and the file whole.
 * @param {string} file
 * @param {string} passphrase
 */
async function* linesOf(file, passphrase) {
  const { size } = await stat(file);
  const headed = MAGIC.length + SALT + IV;
  const handle = await open(file, "r");
  const head = Buffer.alloc(headed);
  const tag = Buffer.alloc(TAG);
  try {
    await handle.read(head, 0, headed, 0);
    if (size < headed + TAG || !head.subarray(0, MAGIC.length).equals(MAGIC)) throw new Error("not a nightly copy");
    await handle.read(tag, 0, TAG, size - TAG);
  } finally {
    await handle.close();
  }
  const decipher = createDecipheriv(
    "aes-256-gcm", scryptSync(passphrase, head.subarray(MAGIC.length, MAGIC.length + SALT), 32), head.subarray(MAGIC.length + SALT),
  );
  decipher.setAuthTag(tag);
  const gunzip = createGunzip();
  /** @type {unknown} */
  let failed = null;
  const flowing = pipeline(createReadStream(file, { start: headed, end: size - TAG - 1 }), decipher, gunzip).catch((e) => {
    failed = e;
  });
  /** @type {Buffer[]} */
  let part = [];
  try {
    for await (const chunk of gunzip) {
      let from = 0;
      for (let at = chunk.indexOf(10); at >= 0; at = chunk.indexOf(10, from)) {
        part.push(chunk.subarray(from, at));
        yield Buffer.concat(part).toString("utf8");
        part = [];
        from = at + 1;
      }
      if (from < chunk.length) part.push(chunk.subarray(from));
    }
  } catch (e) {
    failed = failed || e;
  }
  await flowing;
  if (failed) throw new Error("wrong passphrase, or the file is damaged");
  if (part.length) yield Buffer.concat(part).toString("utf8");
}

/**
 * A packed file unlocked and unpacked into `dir`, which must be empty or
 * absent. Throws on a wrong passphrase, a damaged file or one cut short,
 * and writes nothing in those cases: it is read twice, once to check the
 * whole of it and once to write.
 * @param {string} file
 * @param {string} dir
 * @param {string} passphrase
 * @returns {Promise<{ files: number, bytes: number, takenAt: number }>}
 */
export async function unpackInto(file, dir, passphrase) {
  const targetOf = (/** @type {string} */ p) => {
    const target = path.resolve(dir, p);
    if (!target.startsWith(path.resolve(dir) + path.sep)) throw new Error(`a path outside the folder: ${p}`);
    return target;
  };
  let takenAt = 0;
  let files = 0;
  let seen = 0;
  /** @type {any} */
  let end = null;
  /** @type {Error | null} */
  let wrong = null;
  for await (const line of linesOf(file, passphrase)) {
    /* What is wrong inside waits until the end, where a wrong passphrase
       is told apart from it. */
    if (!line || wrong) continue;
    try {
      const row = JSON.parse(line);
      seen += 1;
      if (seen === 1) {
        if (row.format !== "manytongues-nightly") throw new Error("not a nightly copy");
        takenAt = row.takenAt;
      } else if (row.end) end = row;
      else {
        if (end) throw new Error("the copy is incomplete");
        targetOf(row.p);
        files += 1;
      }
    } catch (e) {
      wrong = /** @type {Error} */ (e);
    }
  }
  if (wrong) throw wrong;
  if (!seen) throw new Error("not a nightly copy");
  if (!end || end.files !== files) throw new Error("the copy is incomplete");
  const present = await readdir(dir).catch(() => []);
  if (present.length) throw new Error(`${dir} is not empty`);
  let bytes = 0;
  for await (const line of linesOf(file, passphrase)) {
    if (!line) continue;
    const row = JSON.parse(line);
    if (typeof row.p !== "string") continue;
    const target = targetOf(row.p);
    await mkdir(path.dirname(target), { recursive: true });
    const data = Buffer.from(row.d, "base64");
    bytes += data.length;
    await writeFile(target, data);
  }
  return { files, bytes, takenAt };
}

/* ---------------- one night's copy ---------------- */

const dayOf = (/** @type {number} */ t) => new Date(t).toISOString().slice(0, 10);
export const keyFor = (/** @type {number} */ t) => `nightly/${dayOf(t)}.mtbak`;

/**
 * Pack, send, check it arrived, and let the oldest go.
 * @param {{ root: string, cfg?: ReturnType<typeof nightlyConfig>, now?: number }} o
 * @returns {Promise<{ ok: boolean, at: number, key?: string, files?: number, bytes?: number, size?: number,
 *   unread?: string[], removed?: number, error?: string, missing?: string[] }>}
 */
export async function runNightly({ root, cfg = nightlyConfig(), now = Date.now() }) {
  if (cfg.missing.length) return { ok: false, at: now, error: "not-set-up", missing: cfg.missing };
  const work = await mkdtemp(path.join(tmpdir(), "manytongues-nightly-"));
  try {
    const file = path.join(work, "copy.mtbak");
    const packed = await packFolder(root, file, cfg.passphrase, now);
    const size = (await stat(file)).size;
    const hash = await new Promise((resolve, reject) => {
      const h = createHash("sha256");
      createReadStream(file).on("data", (c) => h.update(c)).on("end", () => resolve(h.digest("hex"))).on("error", reject);
    });
    const key = keyFor(now);
    const put = await s3(cfg, "PUT", key, { file, size, hash: String(hash) });
    if (put.status !== 200) return { ok: false, at: now, error: `upload refused (${put.status}) ${put.text}`.trim() };
    /* That it is there, and whole. */
    const head = await s3(cfg, "HEAD", key);
    if (head.status !== 200 || Number(head.headers["content-length"]) !== size) {
      return { ok: false, at: now, error: `upload not confirmed (${head.status})` };
    }
    /* The oldest go: the night `keep` days back, and a week before it, in
       case a night or two was missed. Deleting what is not there is not
       an error to S3. */
    let removed = 0;
    for (let d = cfg.keep; d < cfg.keep + 7; d++) {
      const gone = await s3(cfg, "DELETE", keyFor(now - d * 86400000)).catch(() => null);
      if (gone && gone.status >= 200 && gone.status < 300) removed += 1;
    }
    return { ok: true, at: now, key, files: packed.files, bytes: packed.bytes, size, unread: packed.unread, removed };
  } catch (e) {
    return { ok: false, at: now, error: String((e && /** @type {Error} */ (e).message) || e) };
  } finally {
    await rm(work, { recursive: true, force: true });
  }
}

/* ---------------- what Super admin is told ---------------- */

const statusFile = (/** @type {string} */ root) => path.join(root, "nightly-status.json");

/** The last attempt and the last copy that worked, as Super admin sees them. */
export async function readNightlyStatus(/** @type {string} */ root, cfg = nightlyConfig()) {
  const held = await readFile(statusFile(root), "utf8").then((t) => JSON.parse(t), () => ({}));
  return { setUp: !cfg.missing.length, missing: cfg.missing, keep: cfg.keep, last: held.last || null, lastOk: held.lastOk || null };
}

async function recordStatus(/** @type {string} */ root, /** @type {any} */ result) {
  const held = await readFile(statusFile(root), "utf8").then((t) => JSON.parse(t), () => ({}));
  const next = { last: result, lastOk: result.ok ? result : held.lastOk || null };
  await writeFile(statusFile(root), JSON.stringify(next));
}

/* ---------------- the schedule ---------------- */

const DAY = 86400000;
/* 03:10 UTC: the middle of the night in Europe, and off the hour. */
const AT_MINUTE = 3 * 60 + 10;

/** Milliseconds from `now` to the next 03:10 UTC. */
export function untilNext(now = Date.now()) {
  const d = new Date(now);
  const today = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) + AT_MINUTE * 60000;
  return (today > now ? today : today + DAY) - now;
}

/**
 * Every night, and once soon after starting when the last copy is more
 * than a day old (a deploy can land on the hour). Never throws, and holds
 * nothing open: the timers are unref'd.
 * @param {{ root: string, log?: (msg: string) => void }} o
 */
export function startNightly({ root, log = console.log }) {
  const cfg = nightlyConfig();
  if (cfg.missing.length) {
    log(`nightly copy: not set up (missing ${cfg.missing.join(", ")})`);
    return () => {};
  }
  let running = false;
  /** @type {NodeJS.Timeout | null} */
  let timer = null;
  const once = async () => {
    if (running) return;
    running = true;
    try {
      const result = await runNightly({ root, cfg });
      await recordStatus(root, result).catch(() => {});
      log(result.ok ? `nightly copy: ${result.key}, ${result.files} files, ${result.size} bytes` : `nightly copy FAILED: ${result.error}`);
    } catch (e) {
      log(`nightly copy FAILED: ${String(e)}`);
    } finally {
      running = false;
    }
  };
  const schedule = () => {
    timer = setTimeout(async () => {
      await once();
      schedule();
    }, untilNext());
    if (timer.unref) timer.unref();
  };
  schedule();
  readNightlyStatus(root, cfg).then((s) => {
    if (!s.lastOk || Date.now() - s.lastOk.at > DAY + 3600000) {
      const soon = setTimeout(once, 10 * 60 * 1000);
      if (soon.unref) soon.unref();
    }
  }, () => {});
  log(`nightly copy: to ${cfg.endpoint}/${cfg.bucket}, at 03:10 UTC, ${cfg.keep} nights kept`);
  return () => {
    if (timer) clearTimeout(timer);
  };
}
