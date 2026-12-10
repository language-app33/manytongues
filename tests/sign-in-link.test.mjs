/* A student's private sign-in link: the space's address, the key after # (0.638). */
import { test } from "node:test";
import assert from "node:assert/strict";
const { signInLink, keyFromHash, keyFromLink } = await import("../src/sign-in-link.ts");

const origin = "https://manytongues.co";
const key = "cedar-harbour-quartz-ember-4f2a";

test("a link carries the key after #, and gives it back", () => {
  const link = signInLink(origin, "lingua", key);
  assert.equal(link, `${origin}/lingua#key=${key}`);
  const url = new URL(link);
  assert.equal(url.pathname, "/lingua");
  assert.equal(url.search, "");
  assert.equal(keyFromHash(url.hash), key);
});

test("an address without a well-shaped key gives nothing", () => {
  for (const hash of ["", "#", "#key=", "#key=one", "#join=abc", "#key=a-b-c&x=1", "#key=cedar harbour-quartz", "#key=cedar-<b>-quartz", "#key=%E0%A4%A"]) {
    assert.equal(keyFromHash(hash), "", hash);
  }
});

test("a pasted link gives its key; anything else gives nothing", () => {
  assert.equal(keyFromLink(signInLink(origin, "lingua", key)), key);
  assert.equal(keyFromLink(`  ${signInLink(origin, "main", key)}  `), key);
  assert.equal(keyFromLink(key), "", "a bare key is typed, not pasted as a link");
  assert.equal(keyFromLink(`${origin}/lingua?join=abc-def-1234`), "", "an invitation is not a sign-in link");
  assert.equal(keyFromLink("just some words"), "");
});

test("a course's invite link is the space's address with its student code (0.788)", async () => {
  const { courseInviteLink } = await import("../src/sign-in-link.ts");
  assert.equal(courseInviteLink("https://manytongues.co", "lingua", "cobalt-opal-77d9"), "https://manytongues.co/lingua?join=cobalt-opal-77d9");
  assert.equal(courseInviteLink("http://localhost:3111", "", "a b&c"), "http://localhost:3111/main?join=a%20b%26c", "a code that needs encoding, and no slug");
});

test("a module shared with a student is their sign-in link with ?module= (0.845)", async () => {
  const { moduleShareLink, moduleFromSearch } = await import("../src/sign-in-link.ts");
  const link = moduleShareLink(origin, "lingua", "k1a2b3", key);
  assert.equal(link, `${origin}/lingua?module=k1a2b3#key=${key}`);
  assert.equal(moduleShareLink(origin, "", "k1", key), `${origin}/main?module=k1#key=${key}`, "a space with no slug");
  assert.equal(moduleShareLink(origin, "lingua", "a b/c", key), `${origin}/lingua?module=a%20b%2Fc#key=${key}`, "an id that needs encoding");
  const url = new URL(link);
  assert.equal(keyFromHash(url.hash), key, "the key is read from a module link's hash as from any sign-in link");
  assert.equal(moduleFromSearch(url.search), "k1a2b3");
  assert.equal(moduleFromSearch("?module=k1a2b3"), "k1a2b3");
  assert.equal(moduleFromSearch("?join=abc&module=deck_9-x&open=learn"), "deck_9-x", "beside other parameters");
  for (const search of ["", "?", "?module=", "?join=abc", `?module=${"a".repeat(81)}`, "?module=a%20b", "?module=<b>", "?module=a.b", "?module=%E0%A4%A"]) {
    assert.equal(moduleFromSearch(search), "", search);
  }
  assert.equal(moduleFromSearch(`?module=${"a".repeat(80)}`), "a".repeat(80));
  assert.equal(moduleFromSearch(/** @type {any} */ (undefined)), "");
});
