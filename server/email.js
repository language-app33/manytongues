/*
 * Email: what sends it, and the six-digit codes that sign somebody in (0.933;
 * the public launch, the owner's 4a, 5a and 6a).
 *
 * Off until the server is told how to send: with no BREVO_API_KEY and
 * MAIL_FROM the app shows nothing about email and works as it always did.
 *
 * **A code belongs to the device that asked for it.** Asking hands that
 * device a ticket, and the code is only good together with it. Without the
 * ticket, anybody could use up a stranger's five tries by typing wrong
 * codes against their address, and would have a second way to guess.
 *
 * What is kept is under a digest of the address, with digests of the code
 * and the ticket, and is deleted once it is over. An account's own address
 * is on the account, and is sent to nobody but its owner and the App admin.
 */
import { createHash, randomBytes, randomInt } from "node:crypto";

/** @param {string} s */
const sha = (s) => createHash("sha256").update(s).digest("hex");

/** How long a code lasts. */
export const CODE_MS = 15 * 60 * 1000;
/** Wrong tries before a code is dead. */
export const CODE_TRIES = 5;
/**
 * Codes one place may ask for in an hour for one address, and codes an
 * address may be sent from everywhere together (0.958; the owner's 31a), so that
 * whoever asks uses up their own share.
 */
export const CODES_AN_HOUR = 5;
export const CODES_FROM_ALL = 20;
/**
 * Emails in a day to addresses no account has, and the total the owner is
 * told at (0.958; 32a). Brevo's free plan sends 300 a day.
 */
export const STRANGERS_A_DAY = 100;
export const MANY_A_DAY = 200;

export const mailReady = (env = process.env) => sender !== null || !!(env.BREVO_API_KEY && env.MAIL_FROM);
/** Whether a teacher may open a space on their own: on a site that can send email, unless it is switched off (0.943). */
export const signupOpen = (env = process.env) => env.OPEN_SIGNUP !== "off" && mailReady(env);

/** An address as it is compared and stored, or "" for what is not one. @param {unknown} raw */
export function addressOf(raw) {
  const at = String(raw || "").trim().toLowerCase();
  return at.length <= 120 && /^[^\s@<>"',;:()\\]+@[a-z0-9.-]+\.[a-z]{2,}$/.test(at) ? at : "";
}

/** @typedef {{ to: string, subject: string, text: string }} Mail */
/** @type {((mail: Mail) => Promise<void>) | null} */
let sender = null;
/** For tests: what sends instead. @param {((mail: Mail) => Promise<void>) | null} fn */
export const setSender = (fn) => {
  sender = fn;
};

/**
 * What Brevo is asked to send (the owner's 17). It wants HTML whatever else
 * it is given, so the same words go as both.
 * @param {Mail} mail @param {string} from  "Name <address>", or an address alone.
 */
export function brevoBody(mail, from) {
  const named = from.match(/^\s*(.*?)\s*<([^>]+)>\s*$/);
  const plain = mail.text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return {
    sender: named ? { ...(named[1] ? { name: named[1] } : {}), email: named[2].trim() } : { email: from.trim() },
    to: [{ email: mail.to }],
    subject: mail.subject,
    textContent: mail.text,
    htmlContent: `<html><body><p>${plain.trim().replace(/\n\n+/g, "</p><p>").replace(/\n/g, "<br>")}</p></body></html>`,
  };
}

/** @param {Mail} mail */
export async function sendMail(mail) {
  if (sender) return sender(mail);
  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: { "api-key": String(process.env.BREVO_API_KEY), "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify(brevoBody(mail, String(process.env.MAIL_FROM))),
    signal: AbortSignal.timeout(10000),
  });
  /* Its answer can repeat the address, so only the number is logged. */
  if (!res.ok) throw new Error(`mail refused: ${res.status}`);
}

/** Where an address's codes are kept. @param {string} email */
export const codesKey = (email) => `mailcode:${sha(email)}`;
/** Whose account an address is, once confirmed. @param {string} email */
export const mailKey = (email) => `mail:${sha(email)}`;

/**
 * A new code for this address, to add to what is kept, or null when it has
 * been sent enough for now.
 * @param {any} kept
 * @param {string} purpose  What it is good for: "signin", "own:<handle>" for a new address, or "old:<handle>" for the one being left.
 * @param {number} [now]
 */
export function withCode(kept, purpose, now = Date.now()) {
  const sent = ((kept && kept.sent) || []).filter((/** @type {number} */ t) => now - t < 60 * 60 * 1000);
  if (sent.length >= CODES_FROM_ALL) return null;
  const code = String(randomInt(0, 1000000)).padStart(6, "0");
  const ticket = randomBytes(16).toString("hex");
  const open = ((kept && kept.open) || []).filter((/** @type {any} */ o) => o.until > now);
  open.push({ ticket: sha(ticket), code: sha(`${ticket}:${code}`), purpose, until: now + CODE_MS, tries: 0 });
  return { code, ticket, kept: { sent: sent.concat([now]), open } };
}

/**
 * A code tried. `kept` is what to write back: a wrong try counted, or the
 * code taken off because it was right.
 * @param {any} kept
 * @param {{ ticket: string, code: string, purpose: string }} given
 * @param {number} [now]
 * @returns {{ ok: boolean, kept: any }}
 */
export function tryCode(kept, given, now = Date.now()) {
  const open = (kept && kept.open) || [];
  const at = open.findIndex((/** @type {any} */ o) => o.ticket === sha(given.ticket) && o.purpose === given.purpose);
  const o = open[at];
  if (!o || o.until <= now || o.tries >= CODE_TRIES) return { ok: false, kept: null };
  if (o.code !== sha(`${given.ticket}:${given.code}`)) {
    return { ok: false, kept: { ...kept, open: open.map((/** @type {any} */ x, /** @type {number} */ i) => (i === at ? { ...x, tries: x.tries + 1 } : x)) } };
  }
  return { ok: true, kept: { ...kept, open: open.filter((/** @type {any} */ _x, /** @type {number} */ i) => i !== at) } };
}

/* Nothing a stranger typed goes in an email, their name included: these go
   to addresses nobody has confirmed, and would carry whatever was put in. */
/** @param {string} to @param {string} code @returns {Mail} */
export const codeMail = (to, code) => ({
  to,
  subject: `${code} is your ManyTongues code`,
  text: `Your ManyTongues code is ${code}\n\nType it in the app within 15 minutes. Never give it to anyone.\n\nIf you didn't ask for it, you can ignore this email.\n`,
});
/** To the address an account has, before it may have another (0.958; 30a). @param {string} to @param {string} code @returns {Mail} */
export const changeMail = (to, code) => ({
  to,
  subject: `${code} is your code to change your email`,
  text: `Someone signed in to your ManyTongues account wants to change or remove its email.\n\nIf it is you, type ${code} in the app within 15 minutes. Never give it to anyone.\n\nIf it isn't you, your email stays as it is. Somebody may have your phone or your key: write to ManyTongues@proton.me and we will end every sign-in.\n`,
});
/** @param {string} to @returns {Mail} */
export const noAccountMail = (to) => ({
  to,
  subject: "No ManyTongues account with this email",
  text: "Someone, probably you, tried to sign in to ManyTongues with this email, but no account uses it.\n\nIf you have a sign-in key or a link from your teacher, sign in with that. If you have just opened a space, confirm your email there first. You can add this email under You, in Settings.\n\nIf it wasn't you, you can ignore this email.\n",
});
