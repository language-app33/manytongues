/*
 * What browsers are told about every answer the site gives (0.968; audit 14,
 * the owner's 41a, 42a and 43a): never show it inside another website, run
 * only the code the site itself serves, and always come back by https.
 */

import { createHash } from "node:crypto";

/* A year, this address only: other names of the domain are served elsewhere. */
const ALWAYS = {
  "strict-transport-security": "max-age=31536000",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "content-security-policy": "default-src 'none'; frame-ancestors 'none'",
};

/** On everything; a page then has its own policy from `pageRules`. @param {import("node:http").ServerResponse} res */
export function setRules(res) {
  for (const [name, value] of Object.entries(ALWAYS)) res.setHeader(name, value);
}

/** @type {Map<string, string>} */
const known = new Map();

/**
 * The policy of one page. The few lines of script written into the public
 * pages are allowed by their fingerprint, taken from the page as it was
 * built, so that changing them needs nothing here. Given the file, never text
 * that a visitor's request had a part in.
 *
 * Styles may be written in: React sets them so, and they can't run code.
 * Pictures and recordings are shown from data: and blob: addresses.
 * @param {string} html
 * @returns {{ "content-security-policy": string }}
 */
export function pageRules(html) {
  let policy = known.get(html);
  if (!policy) {
    const scripts = [...html.matchAll(/<script(?![^>]*\b(?:src|type="application\/))[^>]*>([\s\S]*?)<\/script>/g)];
    const prints = scripts.map((m) => `'sha256-${createHash("sha256").update(m[1]).digest("base64")}'`);
    policy = [
      "default-src 'self'",
      ["script-src 'self'", ...prints].join(" "),
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "media-src 'self' data: blob:",
      "font-src 'self' data:",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; ");
    if (known.size > 50) known.clear();
    known.set(html, policy);
  }
  return { "content-security-policy": policy };
}

/**
 * On every script file (0.969). A service worker is ruled by the answer its
 * own file came with, not by the page that started it: under the rule for
 * everything else it could load nothing, so it kept no copy of the app and
 * the app didn't open without a connection.
 */
export const workerRules = { "content-security-policy": "default-src 'self'; object-src 'none'; frame-ancestors 'none'" };
