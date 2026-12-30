/*
 * Sign-in links (0.638): a student's private link is their space's address
 * with their sign-in key after `#`, which browsers never send to a server.
 * Pure functions only: nothing here reads the window or the app.
 */

/* A sign-in key as the server makes it: words and a tail, joined by dashes. */
const KEY_SHAPE = /^[a-z0-9]+(-[a-z0-9]+){2,7}$/;

/** The private link that signs a student in: the space's address, the key after #. */
export function signInLink(origin: string, slug: string, key: string): string {
  return `${origin}/${slug}#key=${key}`;
}

/** The key in an address's `#…` part, or "" when it holds none. */
export function keyFromHash(hash: string): string {
  const m = /^#key=([^&]+)$/.exec(hash || "");
  let key = "";
  try {
    key = m ? decodeURIComponent(m[1]).trim() : "";
  } catch (e) {
    return "";
  }
  return KEY_SHAPE.test(key) ? key : "";
}

/** The key in a pasted sign-in link, or "" when the text is not one. */
export function keyFromLink(text: string): string {
  try {
    return keyFromHash(new URL(text.trim()).hash);
  } catch (e) {
    return "";
  }
}

/*
 * A course's invite link (0.788): the space's address with the course's
 * student code in `?join=`. Opening it joins the course — a visitor makes
 * an account on the way, someone signed in joins at once.
 */
export function courseInviteLink(origin: string, slug: string, code: string): string {
  return `${origin}/${slug || "main"}?join=${encodeURIComponent(code)}`;
}

/*
 * A module shared with one student (0.848): their sign-in link with the
 * module's id in `?module=`. Opening it signs them in, as the link alone
 * does, and then opens that module's page.
 */
export function moduleShareLink(origin: string, slug: string, moduleId: string, code: string): string {
  return `${origin}/${slug || "main"}?module=${encodeURIComponent(moduleId)}#key=${code}`;
}

/** The module named in an address's `?…` part, or "" when there is none or it is not an id. */
export function moduleFromSearch(search: string): string {
  try {
    const id = new URLSearchParams(search || "").get("module") || "";
    return /^[A-Za-z0-9_-]{1,80}$/.test(id) ? id : "";
  } catch (e) {
    return "";
  }
}

/*
 * A link to record a module's words through, with no account (0.914): the
 * site's address and a code of its own in `?record=`.
 */
export const recordLink = (origin: string, token: string): string => `${origin}/?record=${token}`;

/** The code in an address's `?…` part, or "" when there is none. */
export function recordTokenIn(search: string): string {
  const t = new URLSearchParams(search || "").get("record") || "";
  return /^[a-f0-9]{24}$/.test(t) ? t : "";
}
