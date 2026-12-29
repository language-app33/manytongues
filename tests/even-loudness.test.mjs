/*
 * Every recording at one level. Decoding one needs a browser; the measuring,
 * the turning up and down and the ceiling do not.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import { CEILING, TARGET, evenBlob, evened, loudnessOf, wavOf } from "../src/even-loudness.ts";

const RATE = 48000;
/* Something with a voice's shape: syllables of a buzz, and gaps between. */
/** @param {number} loud */
const speech = (loud, { secs = 2, noise = 0, before = 0 } = {}) => {
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  return Float32Array.from({ length: Math.round(RATE * (secs + before)) }, (_, i) => {
    const t = i / RATE - before;
    const env = t < 0 ? 0 : Math.max(0, Math.sin(2 * Math.PI * 2 * t));
    return loud * env * (Math.sin(2 * Math.PI * 180 * t) + 0.5 * Math.sin(2 * Math.PI * 900 * t)) / 1.5 + noise * rand();
  });
};
/** @param {Float32Array} x */
const peak = (x) => x.reduce((/** @type {number} */ m, v) => Math.max(m, Math.abs(v)), 0);
/** @param {Float32Array} x */
const near = (x, by = 1) => {
  const { level } = loudnessOf(x);
  assert.ok(Math.abs(level - TARGET) < by, `level ${level}`);
};

test("loud, ordinary and very faint recordings come out at one level", () => {
  for (const loud of [1, 0.2, 0.02, 0.005]) near(evened(speech(loud)));
});

test("silence around a word does not make it a quiet one", () => {
  const a = loudnessOf(speech(0.2)).level, b = loudnessOf(speech(0.2, { before: 25 })).level;
  assert.ok(Math.abs(a - b) < 0.5, `${a} ${b}`);
});

test("a knock in a faint recording is held under the ceiling, and does not leave the voice faint", () => {
  const x = speech(0.02);
  for (let i = 0; i < 480; i++) x[48000 + i] = i % 2 ? 1 : -1;
  const y = evened(x);
  assert.ok(peak(y) <= CEILING + 1e-6, String(peak(y)));
  near(y, 2.5);
});

test("nothing is ever over the ceiling, whatever is recorded", () => {
  for (const x of [speech(1), speech(0.001), new Float32Array(48000).fill(1), Float32Array.from({ length: 5000 }, (_, i) => (i === 2500 ? 1 : 0.0001 * (i % 2)))])
    assert.ok(peak(evened(x)) <= CEILING + 1e-6);
});

test("with no voice in it, a recording is not turned up, but is still turned down", () => {
  const hiss = speech(0, { noise: 0.005 });
  assert.ok(peak(evened(hiss)) <= peak(hiss) + 1e-6);
  assert.ok(peak(evened(speech(0, { noise: 0.9 }))) < 0.5);
  assert.equal(peak(evened(new Float32Array(4800))), 0);
  assert.equal(evened(new Float32Array(0)).length, 0);
});

test("the file made is a WAV of the same length", async () => {
  const b = wavOf(new Float32Array(480));
  const v = new DataView(await b.arrayBuffer());
  assert.equal(b.size, 44 + 960);
  assert.equal(v.getUint32(24, true), RATE);
  assert.equal(v.getUint32(40, true), 960);
});

test("a recording that cannot be decoded is played as it was", async () => {
  const b = new Blob(["not a sound"], { type: "audio/webm" });
  assert.equal(await evenBlob("x", b), b);
});
