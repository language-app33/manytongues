/*
 * The card a visitor made on the homepage, brought to the app's own address
 * (0.972). A browser keeps what a page stores for that one address, so the
 * homepage puts the card after the `#` of the link it opens: that part is
 * never sent to any server. public/site/site.js writes it, and
 * src/first-card.ts reads what is kept here.
 *
 *   #card=<the card, without its recording>&voice=<data URL>
 *   #card=         no card was made: forget an earlier one
 */

/** Where the card waits on the device. */
export const KEPT = "manytongues:first-card";

/** The card in an address's `#…`, as it is to be kept; "" for none made, null when the address brings nothing. */
export function cardIn(hash: string): string | null {
  const m = /^#card=([^&]*)(?:&voice=(.*))?$/.exec(hash);
  if (!m) return null;
  if (!m[1]) return "";
  try {
    const card = JSON.parse(decodeURIComponent(m[1]));
    return card && typeof card === "object" ? JSON.stringify({ ...card, voice: m[2] || "" }) : null;
  } catch {
    return null;
  }
}

/** Keep the card the address brings. True when the address is to be cleared of it. */
export function takeCard(hash: string): boolean {
  if (!hash.startsWith("#card=")) return false;
  const card = cardIn(hash);
  try {
    if (card) localStorage.setItem(KEPT, card);
    else if (card === "") localStorage.removeItem(KEPT);
  } catch {
    /* Private browsing, or no room: they make it again in the app. */
  }
  return true;
}
