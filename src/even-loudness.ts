/*
 * Every recording at the same level (0.902, the owner's ask).
 *
 * Recordings are made by many people on many phones, and some come out far
 * louder than others. So one is evened as it is played: decoded, the voice in
 * it measured, and the whole of it turned up or down to one common level,
 * with a ceiling its peaks cannot pass. What is stored, on the device and on
 * the server, is never touched: a change here reaches every recording ever
 * made, and taking this out puts them back as they were.
 *
 * It is played as an ordinary sound file, made here, and not by the two
 * shorter ways. An iPhone ignores an audio element's `volume`, and nothing
 * can turn a quiet one up by it anyway; and what goes through Web Audio is
 * silenced by an iPhone's ring switch, where a recording is not.
 *
 * Songs do not come through here (the owner's 4a).
 */

/** The common level, in LUFS: about where a voice close to a phone lands. */
export const TARGET = -20;
/** The highest a peak may reach, of a full scale of 1. */
export const CEILING = 0.89;
/** Quieter than this and there is no voice to turn up. */
const SILENT = -60;
/** Decoded at this rate always: the weighting below is written for it. */
const RATE = 48000;

/* How loud a sound is to an ear rather than to a meter: the two filters of
   ITU-R BS.1770, which lift what speech is made of and drop the rumble of a
   hand on a phone. */
function weighted(x: Float32Array): Float32Array {
  const stages = [
    [1.53512485958697, -2.69169618940638, 1.19839281085285, -1.69065929318241, 0.73248077421585],
    [1, -2, 1, -1.99004745483398, 0.99007225036621],
  ];
  let from = x;
  for (const [b0, b1, b2, a1, a2] of stages) {
    const to = new Float32Array(from.length);
    let x1 = 0, x2 = 0, y1 = 0, y2 = 0;
    for (let i = 0; i < from.length; i++) {
      const v = from[i];
      const y = b0 * v + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2;
      x2 = x1; x1 = v; y2 = y1; y1 = y;
      to[i] = y;
    }
    from = to;
  }
  return from;
}

/**
 * How loud the voice in it is, in LUFS, and whether there is a voice at all.
 *
 * Measured over the parts somebody is speaking in, so a word with a long
 * silence around it is not taken for a quiet one. A knock or a click counts
 * for no more than a loud syllable.
 */
export function loudnessOf(x: Float32Array): { level: number; voice: boolean } {
  const w = weighted(x);
  const size = Math.round(RATE * 0.05);
  const power: number[] = [];
  for (let i = 0; i < w.length; i += size) {
    const end = Math.min(w.length, i + size);
    /* A sliver at the end says nothing, unless it is all there is. */
    if (end - i < size / 2 && power.length) break;
    let sum = 0;
    for (let j = i; j < end; j++) sum += w[j] * w[j];
    power.push(sum / (end - i));
  }
  const sorted = [...power].sort((a, b) => b - a);
  /* The loud end of the speech, found again among what it lets through, so
     that a long silence cannot drag it down. It starts from the third
     loudest moment: a knock is one or two. */
  let top = sorted[Math.min(2, sorted.length - 1)] || 0;
  for (let i = 0; i < 3; i++) {
    const loud = sorted.filter((p) => p > top / 100);
    top = loud[Math.floor(loud.length * 0.1)] || 0;
  }
  const low = sorted[Math.floor(sorted.length * 0.9)] || 0;
  if (!(top > 0)) return { level: -Infinity, voice: false };
  const spoken = power.filter((p) => p > top / 100).map((p) => Math.min(p, top * 2));
  const level = -0.691 + 10 * Math.log10(spoken.reduce((a, b) => a + b, 0) / spoken.length);
  /* A voice comes and goes; a hum or a hiss is as loud throughout. */
  return { level, voice: level > SILENT && top > low * 4 };
}

/**
 * The same sound at the common level, no peak of it over the ceiling.
 *
 * With no voice in it, it is never turned up: that would be a roomful of
 * hiss. It is still turned down, since nothing may be too loud.
 */
export function evened(x: Float32Array): Float32Array {
  const { level, voice } = loudnessOf(x);
  const change = Number.isFinite(level) ? TARGET - level : 0;
  const gain = 10 ** ((voice ? change : Math.min(0, change)) / 20);

  /* The limiter, a millisecond at a time. A peak pulls the level down for as
     long as it lasts, eased in just before it and out after, so that it is
     held without a click. `hold[b]` is the level at the start of block b, and
     never more than the blocks on either side of it can take. */
  const size = RATE / 1000;
  const blocks = Math.ceil(x.length / size);
  const room = new Float32Array(blocks + 2).fill(1);
  for (let b = 0; b < blocks; b++) {
    let peak = 0;
    for (let i = b * size, end = Math.min(x.length, i + size); i < end; i++) peak = Math.max(peak, Math.abs(x[i]));
    room[b] = Math.min(1, CEILING / (peak * gain || 1));
  }
  const hold = new Float32Array(blocks + 1);
  const back = Math.exp(-1 / 60);
  let last = 1;
  for (let b = 0; b <= blocks; b++) {
    last = Math.min(room[b], b ? room[b - 1] : 1, 1 - (1 - last) * back);
    hold[b] = last;
  }
  for (let b = blocks - 1; b >= 0; b--) hold[b] = Math.min(hold[b], hold[b + 1] * 1.26);

  const y = new Float32Array(x.length);
  for (let i = 0; i < x.length; i++) {
    const b = Math.floor(i / size);
    const v = x[i] * gain * (hold[b] + (hold[b + 1] - hold[b]) * ((i - b * size) / size));
    y[i] = Math.max(-CEILING, Math.min(CEILING, v));
  }
  return y;
}

/* What is left round a voice when the silence is cut: a word starting on a
   breath or ending on a soft sound is quieter there than the measuring hears. */
const BEFORE = 0.12;
const AFTER = 0.22;

/**
 * The same sound without the silence before and after the voice (0.912, the
 * owner's 6a): the gap between a tap and the first word, which a learner sat
 * through every time.
 *
 * Only what is plainly silent goes. A knock or the tap itself is too short to
 * be taken for the voice, and one with no voice in it, or a room so loud that
 * the two can't be told apart, is left whole.
 */
export function trimmed(x: Float32Array): Float32Array {
  if (!loudnessOf(x).voice) return x;
  const w = weighted(x);
  const size = RATE / 100;
  const power: number[] = [];
  for (let i = 0; i + size <= w.length; i += size) {
    let sum = 0;
    for (let j = i; j < i + size; j++) sum += w[j] * w[j];
    power.push(sum / size);
  }
  const sorted = [...power].sort((a, b) => a - b);
  const top = sorted[Math.floor(sorted.length * 0.95)] || 0;
  const room = sorted[Math.floor(sorted.length * 0.05)] || 0;
  /* 35 dB under the voice, and over the noise of the room. */
  const over = Math.max(top / 3000, room * 4);
  if (over > top / 10) return x;
  const loud = (i: number) => power[i] > over;
  /* Five hundredths of a second together: a syllable, never a click. */
  const RUN = 5;
  const runs = (i: number) => { for (let k = 0; k < RUN; k++) if (!loud(i + k)) return false; return true; };
  let first = 0;
  while (first + RUN <= power.length && !runs(first)) first++;
  let last = power.length - RUN;
  while (last > first && !runs(last)) last--;
  if (first + RUN > power.length) return x;
  const from = Math.max(0, first * size - Math.round(RATE * BEFORE));
  const to = Math.min(x.length, (last + RUN) * size + Math.round(RATE * AFTER));
  return x.length - (to - from) < RATE / 10 ? x : x.slice(from, to);
}

/** A sound as a file any phone plays: 16-bit WAV, one channel. */
export function wavOf(x: Float32Array): Blob {
  const head = new DataView(new ArrayBuffer(44));
  const word = (at: number, s: string) => [...s].forEach((c, i) => head.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF");
  head.setUint32(4, 36 + x.length * 2, true);
  word(8, "WAVEfmt ");
  head.setUint32(16, 16, true);
  head.setUint16(20, 1, true);
  head.setUint16(22, 1, true);
  head.setUint32(24, RATE, true);
  head.setUint32(28, RATE * 2, true);
  head.setUint16(32, 2, true);
  head.setUint16(34, 16, true);
  word(36, "data");
  head.setUint32(40, x.length * 2, true);
  const body = new Int16Array(x.length);
  for (let i = 0; i < x.length; i++) body[i] = Math.round(x[i] * 32767);
  return new Blob([head, body], { type: "audio/wav" });
}

async function decode(blob: Blob): Promise<Float32Array> {
  /* The offline kind: it needs no tap to run and never touches the speaker. */
  const Ctx = window.OfflineAudioContext || (window as any).webkitOfflineAudioContext;
  const bytes = await blob.arrayBuffer();
  const sound = await new Promise<AudioBuffer>((res, rej) => {
    /* Both ways of answering: older Safari only calls back. */
    const p = new Ctx(1, 1, RATE).decodeAudioData(bytes, res, rej);
    if (p && p.then) p.then(res, rej);
  });
  const x = new Float32Array(sound.length);
  for (let c = 0; c < sound.numberOfChannels; c++) {
    const from = sound.getChannelData(c);
    for (let i = 0; i < x.length; i++) x[i] += from[i] / sound.numberOfChannels;
  }
  return x;
}

/* The last few played, so that hearing one again starts at once. */
const KEEP = 12;
const KEEP_BYTES = 3e6;
const kept: Map<string, Blob> = new Map();

/**
 * The recording to play in place of this one. `id` is its name, the hash of
 * its contents, so what is kept under it can't go stale.
 *
 * One this device cannot decode comes back as it was: heard at its own level
 * is better than not heard.
 */
export async function evenBlob(id: string, blob: Blob): Promise<Blob> {
  const had = kept.get(id);
  if (had) {
    kept.delete(id);
    kept.set(id, had);
    return had;
  }
  try {
    const out = wavOf(evened(trimmed(await decode(blob))));
    if (out.size <= KEEP_BYTES) {
      kept.set(id, out);
      if (kept.size > KEEP) kept.delete(kept.keys().next().value as string);
    }
    return out;
  } catch (e) {
    return blob;
  }
}
