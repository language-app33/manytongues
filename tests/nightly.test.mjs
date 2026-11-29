// @ts-check
/*
 * The nightly copy off the server (0.773; server/nightly.js).
 *
 * The requests are signed the way S3 checks them, held to two of AWS's own
 * published examples, since a signature that is wrong in one character is
 * refused and nothing here could show it. A night is then run whole against
 * a stand-in for the bucket: the copy is made from a real data folder,
 * locked, sent, checked and the oldest let go; and put back into an empty
 * folder it gives back every stored file and nothing else. A wrong
 * passphrase and a copy cut short are refused before anything is written.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { nightlyConfig, runNightly, signV4, unpackInto, untilNext, keyFor, readNightlyStatus } from "../server/nightly.js";

const scratch = await mkdtemp(path.join(tmpdir(), "manytongues-nightly-test-"));
after(() => rm(scratch, { recursive: true, force: true }));

/* A stand-in bucket: keeps what is PUT, answers HEAD and DELETE, and
   refuses anything unsigned. */
/** @type {Map<string, Buffer>} */
const objects = new Map();
/** @type {string[]} */
const deleted = [];
const bucket = createServer((req, res) => {
  if (!/^AWS4-HMAC-SHA256 Credential=key-id\//.test(String(req.headers.authorization || ""))) {
    res.writeHead(403).end("unsigned");
    return;
  }
  const key = decodeURIComponent(String(req.url).replace(/^\/my-bucket\//, ""));
  /** @type {Buffer[]} */
  const parts = [];
  req.on("data", (c) => parts.push(c));
  req.on("end", () => {
    if (req.method === "PUT") {
      objects.set(key, Buffer.concat(parts));
      res.writeHead(200).end();
    } else if (req.method === "HEAD") {
      const o = objects.get(key);
      if (o) res.writeHead(200, { "content-length": o.length }).end();
      else res.writeHead(404).end();
    } else if (req.method === "DELETE") {
      deleted.push(key);
      objects.delete(key);
      res.writeHead(204).end();
    } else res.writeHead(405).end();
  });
});
await new Promise((r) => bucket.listen(0, "127.0.0.1", () => r(undefined)));
after(() => new Promise((r) => bucket.close(() => r(undefined))));
const port = /** @type {import("node:net").AddressInfo} */ (bucket.address()).port;
const env = {
  BACKUP_S3_ENDPOINT: `http://127.0.0.1:${port}`,
  BACKUP_S3_BUCKET: "my-bucket",
  BACKUP_S3_ACCESS_KEY: "key-id",
  BACKUP_S3_SECRET_KEY: "secret",
  BACKUP_PASSPHRASE: "correct horse battery staple",
};

const EXAMPLE = { accessKey: "AKIAIOSFODNN7EXAMPLE", secretKey: "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY", region: "us-east-1", now: new Date("2013-05-24T00:00:00Z") };

test("a GET is signed as AWS's own example is", () => {
  const h = signV4({
    ...EXAMPLE,
    method: "GET",
    url: "https://examplebucket.s3.amazonaws.com/test.txt",
    headers: { range: "bytes=0-9" },
    payloadHash: "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  });
  assert.match(h.authorization, /Signature=f0e8bdb87c964420e857bd35b5d6ed310bd44f0170aba48dd91039c6036bdb41$/);
});

test("a PUT, with a $ in the name, is signed as AWS's own example is", () => {
  const h = signV4({
    ...EXAMPLE,
    method: "PUT",
    url: "https://examplebucket.s3.amazonaws.com/test$file.text",
    headers: { date: "Fri, 24 May 2013 00:00:00 GMT", "x-amz-storage-class": "REDUCED_REDUNDANCY" },
    payloadHash: "44ce7dd67c959e0d3524ffac1771dfbba87d2b6b4b4e99e42034a8b803f8b072",
  });
  assert.match(h.authorization, /Signature=98ad721746da40c64f1a55b78f14c238d841ea1380cd77a1b5971af0ece108bd$/);
});

test("the night falls at 03:10 UTC", () => {
  assert.equal(untilNext(Date.UTC(2026, 10, 29, 3, 0)), 10 * 60000);
  assert.equal(untilNext(Date.UTC(2026, 10, 29, 3, 10)), 24 * 3600000);
  assert.equal(untilNext(Date.UTC(2026, 10, 29, 23, 10)), 4 * 3600000);
});

test("with settings missing it says which, and does nothing", async () => {
  const cfg = nightlyConfig({});
  assert.deepEqual(cfg.missing, ["BACKUP_S3_ENDPOINT", "BACKUP_S3_BUCKET", "BACKUP_S3_ACCESS_KEY", "BACKUP_S3_SECRET_KEY", "BACKUP_PASSPHRASE"]);
  const r = await runNightly({ root: scratch, cfg });
  assert.equal(r.ok, false);
  assert.equal(r.error, "not-set-up");
  assert.equal(nightlyConfig({ BACKUP_S3_ENDPOINT: "https://fsn1.your-objectstorage.com" }).region, "fsn1");
});

/** Every file under a folder, as path → contents. */
async function filesOf(/** @type {string} */ root) {
  /** @type {Record<string, string>} */
  const out = {};
  const walk = async (/** @type {string} */ dir) => {
    for (const e of await readdir(dir, { withFileTypes: true })) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full);
      else out[path.relative(root, full)] = (await readFile(full)).toString("base64");
    }
  };
  await walk(root);
  return out;
}

test("a night's copy is made, sent, checked and put back whole", async () => {
  const data = path.join(scratch, "data");
  await mkdir(path.join(data, "arabic-courses"), { recursive: true });
  await mkdir(path.join(data, "arabic-trainer"), { recursive: true });
  await writeFile(path.join(data, "arabic-courses", "card%3Ak1"), JSON.stringify({ id: "k1", ar: "بيت" }));
  await writeFile(path.join(data, "arabic-courses", "clip%3Aabc"), "data:audio/webm;base64," + "A".repeat(50000));
  await writeFile(path.join(data, "arabic-trainer", "f00d"), JSON.stringify({ items: [{ id: "srv1" }] }));
  /* Not stored documents: the copy behind one, and a write left half-done. */
  await writeFile(path.join(data, "arabic-courses", "card%3Ak1.prev"), "old");
  await writeFile(path.join(data, "arabic-courses", "card%3Ak1.123.ab.tmp"), "half");
  const want = await filesOf(data);
  delete want[path.join("arabic-courses", "card%3Ak1.prev")];
  delete want[path.join("arabic-courses", "card%3Ak1.123.ab.tmp")];

  const now = Date.UTC(2026, 10, 29, 3, 10);
  objects.set(keyFor(now - 30 * 86400000), Buffer.from("a month old"));
  const r = await runNightly({ root: data, cfg: nightlyConfig(env), now });
  assert.equal(r.ok, true, r.error);
  assert.equal(r.key, "nightly/2026-11-29.mtbak");
  assert.equal(r.files, 3);
  assert.ok(objects.has("nightly/2026-11-29.mtbak"), "nothing arrived");
  assert.ok(!objects.has(keyFor(now - 30 * 86400000)), "the copy thirty nights back was kept");
  assert.ok(deleted.includes(keyFor(now - 30 * 86400000)));
  /* Locked: none of what it holds can be read in it. */
  const sent = /** @type {Buffer} */ (objects.get("nightly/2026-11-29.mtbak"));
  assert.ok(!sent.includes(Buffer.from("srv1")) && !sent.includes(Buffer.from("card")), "the copy is readable without the passphrase");

  const file = path.join(scratch, "got.mtbak");
  await writeFile(file, sent);
  const back = path.join(scratch, "back");
  const done = await unpackInto(file, back, env.BACKUP_PASSPHRASE);
  assert.equal(done.files, 3);
  assert.deepEqual(await filesOf(back), want);

  /* Refused before anything is written. */
  await assert.rejects(unpackInto(file, path.join(scratch, "wrong"), "not it"), /wrong passphrase/);
  assert.deepEqual(await readdir(path.join(scratch, "wrong")).catch(() => []), []);
  const cut = path.join(scratch, "cut.mtbak");
  await writeFile(cut, sent.subarray(0, sent.length - 40));
  await assert.rejects(unpackInto(cut, path.join(scratch, "cut"), env.BACKUP_PASSPHRASE), /wrong passphrase, or the file is damaged/);
  await assert.rejects(unpackInto(file, back, env.BACKUP_PASSPHRASE), /not empty/);
});

test("a bucket that refuses is reported, not taken as done", async () => {
  const data = path.join(scratch, "data2");
  await mkdir(data, { recursive: true });
  await writeFile(path.join(data, "x"), "y");
  const r = await runNightly({ root: data, cfg: nightlyConfig({ ...env, BACKUP_S3_ACCESS_KEY: "someone-else" }) });
  assert.equal(r.ok, false);
  assert.match(String(r.error), /upload refused \(403\)/);
  const s = await readNightlyStatus(data, nightlyConfig(env));
  assert.equal(s.setUp, true);
});
