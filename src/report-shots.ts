/*
 * Screenshots on a report or on feedback (0.838; the owner's answers 1a to
 * 8a): shrinking one as it is picked, keeping them while a report waits for
 * a connection, and joining the copied reports' screenshots into the one
 * numbered picture that goes onto the clipboard with their text.
 *
 * Waiting pictures are kept in a small database of their own, never in the
 * queue of waiting reports: that queue lives in the same small space as a
 * learner's progress, and three pictures a report would fill it. The queue
 * holds only the name they are kept under here.
 */

import { PictureError, shrinkImage } from "./images.ts";

/** At most this many on one report; the server keeps the same cap. */
export const MAX_SHOTS = 3;
/* A screenshot is read for its words, so it keeps more of its size than a
   card's picture does: 1600 on the long side reads a phone's small print,
   and as a JPEG it is still a few hundred kilobytes. */
export const SHOT_SIDE = 1600;

/** A picked picture, shrunk, as the data URL a report sends. */
export async function shotFromFile(file: Blob): Promise<string> {
  if (!/^image\//.test((file as File).type || "")) throw new PictureError("This file isn't a picture. Use a JPEG, PNG, WebP or GIF.");
  return blobToDataUrl(await shrinkImage(file, SHOT_SIDE, 0.8));
}

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result || ""));
    r.onerror = () => rej(new Error("bad-image"));
    r.readAsDataURL(blob);
  });
}

/* ---- kept while a report waits ---- */

const DB_NAME = "manytongues-report-shots";
const STORE = "shots";
let opening: Promise<IDBDatabase | null> | null = null;

function open(): Promise<IDBDatabase | null> {
  if (opening) return opening;
  opening = new Promise((resolve) => {
    try {
      if (typeof indexedDB === "undefined") return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      setTimeout(() => {
        opening = null;
        resolve(null);
      }, 8000);
    } catch (e) {
      resolve(null);
    }
  });
  return opening;
}

async function run<T>(mode: IDBTransactionMode, fn: (st: IDBObjectStore) => IDBRequest): Promise<T | undefined> {
  const db = await open();
  if (!db) return undefined;
  return new Promise((resolve) => {
    try {
      const req = fn(db.transaction(STORE, mode).objectStore(STORE));
      req.onsuccess = () => resolve(req.result as T);
      req.onerror = () => resolve(undefined);
    } catch (e) {
      resolve(undefined);
    }
  });
}

/** Keep a waiting report's screenshots. The name they are kept under, or "" where nothing could be kept. */
export async function holdShots(shots: string[]): Promise<string> {
  if (!shots.length) return "";
  const name = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const ok = await run("readwrite", (st) => st.put({ shots, at: Date.now() }, name));
  return ok === undefined ? "" : name;
}

/** The screenshots kept under a name, or none. */
export async function heldShots(name: string): Promise<string[]> {
  if (!name) return [];
  const got = await run<{ shots?: unknown }>("readonly", (st) => st.get(name));
  return got && Array.isArray(got.shots) ? got.shots.filter((x): x is string => typeof x === "string") : [];
}

/** Let them go, once the report has been sent or dropped. */
export async function releaseShots(name: string) {
  if (name) await run("readwrite", (st) => st.delete(name));
}

/* ---- the copied picture ---- */

/* Each screenshot drawn this wide in the joined picture, three to a row:
   twelve phone screenshots come to about 1500 by 4300 pixels, inside what
   every phone will draw on one canvas. */
const CELL = 480;
const LABEL_H = 44;
const GAP = 16;

function load(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error("bad-image"));
    img.src = src;
  });
}

/**
 * The screenshots as one PNG, each under its number, in rows of three.
 * Null where there is nothing to draw or no canvas to draw it on.
 */
export async function joinShots(shots: { number: number; data: string }[]): Promise<Blob | null> {
  const pics: { number: number; img: HTMLImageElement }[] = [];
  for (const s of shots) {
    try {
      pics.push({ number: s.number, img: await load(s.data) });
    } catch (e) {
      /* one unreadable picture leaves a gap in the numbers, not an empty copy */
    }
  }
  if (!pics.length || typeof document === "undefined") return null;
  const cols = Math.min(3, pics.length);
  const sized = pics.map((p) => {
    const w = p.img.naturalWidth || p.img.width || 1;
    const h = p.img.naturalHeight || p.img.height || 1;
    return { ...p, h: Math.round((CELL * h) / w) };
  });
  const rows: (typeof sized)[] = [];
  for (let i = 0; i < sized.length; i += cols) rows.push(sized.slice(i, i + cols));
  const rowH = rows.map((r) => LABEL_H + Math.max(...r.map((p) => p.h)));
  const canvas = document.createElement("canvas");
  canvas.width = GAP + cols * (CELL + GAP);
  canvas.height = GAP + rowH.reduce((a, b) => a + b + GAP, 0);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  let y = GAP;
  rows.forEach((r, ri) => {
    r.forEach((p, ci) => {
      const x = GAP + ci * (CELL + GAP);
      ctx.fillStyle = "#16203a";
      ctx.font = "bold 26px system-ui, -apple-system, sans-serif";
      ctx.textBaseline = "middle";
      ctx.fillText(`Screenshot ${p.number}`, x, y + LABEL_H / 2 - 2);
      ctx.drawImage(p.img, x, y + LABEL_H, CELL, p.h);
      ctx.strokeStyle = "#d2d9e6";
      ctx.lineWidth = 2;
      ctx.strokeRect(x, y + LABEL_H, CELL, p.h);
    });
    y += rowH[ri] + GAP;
  });
  return new Promise((res) => canvas.toBlob((b) => res(b), "image/png"));
}

/**
 * Put text and a picture onto the clipboard as one copy.
 *
 * Called straight from the tap, before anything is awaited: a phone allows
 * the clipboard only in the moment of a tap, so both are handed over as
 * promises and filled in as they arrive. Answers what was copied: both,
 * the text alone where this browser will not take a picture, or nothing.
 */
export async function copyTextAndPicture(
  text: Promise<string>,
  picture: Promise<Blob | null>,
  /* The text to copy where the picture could not go with it: one that
     does not say the screenshots are in a copied picture. */
  alone: () => Promise<string> = () => text,
): Promise<"both" | "text" | "none"> {
  const clip = typeof navigator !== "undefined" ? navigator.clipboard : undefined;
  const Item = (globalThis as { ClipboardItem?: typeof ClipboardItem }).ClipboardItem;
  if (clip && clip.write && Item) {
    try {
      const png = picture.then((b) => {
        if (!b) throw new Error("no-picture");
        return b;
      });
      await clip.write([
        new Item({
          "text/plain": text.then((t) => new Blob([t], { type: "text/plain" })),
          "image/png": png,
        }),
      ]);
      return "both";
    } catch (e) {
      /* falls through to the text alone */
    }
  }
  try {
    if (!clip) throw new Error("no-clipboard");
    await clip.writeText(await alone());
    return "text";
  } catch (e) {
    return "none";
  }
}
