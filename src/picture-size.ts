/*
 * What a file says it is, read off its first bytes: which kind of picture,
 * and how many dots it is wide and high (0.962; audit 13, the owner's 39a).
 * The server refuses what this can't read and what is past MAX_SIDE: a
 * picture of 16,000 by 16,000 dots can weigh next to nothing and still fill
 * a phone's memory. The app uses the same answer to say why one won't open.
 */

/** The most dots a stored picture may have on a side. The app sends 1,600 at most. */
export const MAX_SIDE = 4096;

export interface PictureSize { kind: "png" | "jpeg" | "gif" | "webp"; w: number; h: number }

const text = (b: Uint8Array, at: number, n: number) => String.fromCharCode(...b.subarray(at, at + n));

/** Null for anything that isn't one of the four kinds, or is cut short. */
export function pictureSize(b: Uint8Array): PictureSize | null {
  if (b.length < 16) return null;
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength);
  const made = (kind: PictureSize["kind"], w: number, h: number) => (w > 0 && h > 0 ? { kind, w, h } : null);
  if (v.getUint32(0) === 0x89504e47) {
    return b.length >= 24 && text(b, 12, 4) === "IHDR" ? made("png", v.getUint32(16), v.getUint32(20)) : null;
  }
  if (/^GIF8[79]a$/.test(text(b, 0, 6))) return made("gif", v.getUint16(6, true), v.getUint16(8, true));
  if (text(b, 0, 4) === "RIFF" && text(b, 8, 4) === "WEBP") {
    if (b.length < 30) return null;
    const part = text(b, 12, 4);
    if (part === "VP8 ") return made("webp", v.getUint16(26, true) & 0x3fff, v.getUint16(28, true) & 0x3fff);
    if (part === "VP8L") {
      const n = v.getUint32(21, true);
      return made("webp", (n & 0x3fff) + 1, ((n >>> 14) & 0x3fff) + 1);
    }
    if (part === "VP8X") {
      const three = (at: number) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16);
      return made("webp", three(24) + 1, three(27) + 1);
    }
    return null;
  }
  if (b[0] === 0xff && b[1] === 0xd8) {
    let at = 2;
    while (at + 9 < b.length) {
      if (b[at] !== 0xff) return null;
      const mark = b[at + 1];
      /* Padding, and marks with nothing after them. */
      if (mark === 0xff) { at += 1; continue; }
      if (mark === 0x01 || (mark >= 0xd0 && mark <= 0xd7)) { at += 2; continue; }
      /* The frame: every C0 to CF but the three that are tables. */
      if (mark >= 0xc0 && mark <= 0xcf && mark !== 0xc4 && mark !== 0xc8 && mark !== 0xcc) {
        return made("jpeg", v.getUint16(at + 7), v.getUint16(at + 5));
      }
      if (mark === 0xd9 || mark === 0xda) return null;
      at += 2 + v.getUint16(at + 2);
    }
  }
  return null;
}

/** An iPhone's own kind of photo, which most other devices can't open. */
export const isHeic = (b: Uint8Array) => b.length > 12 && text(b, 4, 4) === "ftyp" && /^(hei|hev|mif1|msf1)/.test(text(b, 8, 4));

/** Why a picture this device couldn't open was refused, in words for whoever picked it. */
export function whyUnreadable(b: Uint8Array): string {
  if (isHeic(b)) return "This is a HEIC photo, which can't be opened here. Save it as a JPEG or PNG, then try again.";
  const size = pictureSize(b);
  if (size && Math.max(size.w, size.h) > MAX_SIDE) {
    return `This picture is too large to open here: ${size.w.toLocaleString("en-US")} by ${size.h.toLocaleString("en-US")} dots. Make it smaller, or take a screenshot of it, then try again.`;
  }
  return size
    ? "This picture can't be opened. The file may be damaged. Try another, or a screenshot of it."
    : "This file isn't a picture the app can open. Use a JPEG, PNG, WebP or GIF.";
}
