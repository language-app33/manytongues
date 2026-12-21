/* Renders the real app in jsdom against a stubbed server, and checks that
   the paths changed in this round actually run: sync keyed to the sign-in
   key, my-material with a version, legacy document cleanup, sparse
   storage. Run with: node tests/smoke.mjs */
import { JSDOM } from "jsdom";
import path from "node:path";
import { buildOnce, must } from "./helpers.mjs";
import { asMeaning, fillNames } from "../src/variables.ts";

/*
 * One generator, seeded, for the whole walk.
 *
 * The app rolls a die in every place a session is built — which of the
 * cards that are equally due comes first, which two exercises a form gets,
 * which words fill a matching grid — and it all comes through Math.random.
 * So this harness answered a slightly different app on every run, and the
 * comments below record what that cost: a check that "failed about one run
 * in seven" and was loosened until it passed, and a handful of others
 * written to accept whichever tile came first.
 *
 * Seeded rather than frozen. A fixed sequence still varies *within* a run
 * — two sessions built a minute apart are still different sessions, which
 * is a thing this file checks — while being the same sequence on the next
 * run, so a failure here can be reproduced and a flake cannot be mistaken
 * for a fix. SMOKE_SEED takes another one, for when a walk should be tried
 * against several.
 *
 * The clock is left alone. Ids, `created` stamps and the save debounce all
 * read it, and a frozen one is a different kind of unreal.
 */
const SEED = Number(process.env.SMOKE_SEED || 20260916) >>> 0;
let rolling = SEED || 1;
Math.random = () => {
  /* Numerical Recipes' constants: a plain linear congruential generator,
     which is all this needs — nobody is drawing lottery numbers. */
  rolling = (Math.imul(rolling, 1664525) + 1013904223) >>> 0;
  return rolling / 4294967296;
};

/* Built inside the project so the bundle's bare "react" imports resolve to
   the project's node_modules. */
/* Through the build every test shares (0.580): one per state of the
   source and set of options — see buildOnce. */
const out = await buildOnce(
  [
    "ArabicTrainer.tsx",
    "storage.ts",
    "gallery.tsx",
    "shared.tsx",
    /*
     * The teaching space is loaded lazily, so its screens arrive through
     * the app's own import rather than from this list — the card editor
     * and the card lists below are walked that way, and nearly all of the
     * editor runs. The number system's screen is reached from a toolbar
     * button this walk does not press, so it is named here and driven on
     * its own at the foot of the file.
     */
    "number-system-editor.tsx",
    /* And the review screens, reached from a card's page and a toolbar
       button this walk does not press — driven on their own at the foot. */
    "review-sheet.tsx",
    /* And the recording screen, driven on its own at the foot (0.632). */
    "card-editor.tsx",
    /* And Hebrew's Endings screen, driven on its own at the foot (0.852). */
    "endings-editor.tsx",
    /* And a person's folded tile on an admin's list, driven on its own in
       the sign-in links walk (0.640). */
    "spaces.tsx",
  ],
  {
    splitting: true,
    /* The same three vite freezes into a real build, so the version line is
       exercised here the way it actually ships rather than through its
       "no one defined this" fallback. */
    define: {
      "process.env.NODE_ENV": '"development"',
      __APP_RELEASE__: '"0.1"',
      __APP_VERSION__: '"abc1234"',
      __BUILT_AT__: '"2026-09-05T13:00:00.000Z"',
    },
  },
);

const dom = new JSDOM(`<!doctype html><html><body><div id="root"></div></body></html>`, {
  url: "https://manytongues.test/",
  pretendToBeVisual: true,
});
const w = dom.window;

/*
 * The browser APIs jsdom does not bring, stood in for.
 *
 * Every one of these is a deliberate part-implementation: the app touches
 * a corner of each, and what is here is that corner. They are cast rather
 * than completed because completing them would be writing a browser —
 * `matchMedia` would gain a `media`, a `dispatchEvent` and an `onchange`
 * that nothing reads, and the stub would say less about what the app uses,
 * not more.
 */
const anyGlobal = /** @type {Record<string, any>} */ (/** @type {unknown} */ (globalThis));
const anyWindow = /** @type {Record<string, any>} */ (/** @type {unknown} */ (w));

for (const k of ["window", "document", "navigator", "HTMLElement", "Node", "Event", "CustomEvent", "localStorage", "sessionStorage", "requestAnimationFrame", "cancelAnimationFrame", "getComputedStyle", "MutationObserver"]) {
  Object.defineProperty(globalThis, k, { value: anyWindow[k], configurable: true, writable: true });
}
anyWindow.matchMedia = () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} });
anyGlobal.matchMedia = anyWindow.matchMedia;
w.URL.createObjectURL = () => "blob:https://manytongues.test/x";
w.URL.revokeObjectURL = () => {};
globalThis.URL.createObjectURL = w.URL.createObjectURL;
globalThis.URL.revokeObjectURL = w.URL.revokeObjectURL;
anyGlobal.Audio = class { play() { return Promise.resolve(); } pause() {} };
anyWindow.Audio = anyGlobal.Audio;
Object.defineProperty(w, "crypto", { value: globalThis.crypto, configurable: true });
delete anyWindow.indexedDB; // exercise the no-IndexedDB fallback path

/* ---- the fake server ---- */
/** @type {string[]} */
const calls = [];
/* The bodies of any flags reported, so what was sent can be read rather
   than merely counted. */
/** @type {any[]} */
const reported = [];
/* The decks made through the UI, so a walk can check what was actually
   asked for rather than only what the screen then showed. */
/** @type {any[]} */
const madeModules = [];
/* `data` is the wire document: JSON as the sync endpoint stores it, which
   the checks below navigate field by field. */
/** @type {Map<string, { etag: string, data: any }>} */
const remoteDocs = new Map(); // token -> {etag, data}
const account = { handle: "sara-4f2a", displayName: "Sara", key: "amber-cedar-harbour-lantern-1a2b", admin: false };
/* The walks of Home's To do are walks of a teacher who has hidden First
   steps (0.792: while they show, To do is not drawn). Their own walk
   clears this, and puts it back after. */
const FIRST_STEPS_KEY = "arabic-trainer:first-steps:main";
const hideFirstSteps = () => localStorage.setItem(FIRST_STEPS_KEY, JSON.stringify({ handle: account.handle, seen: true, hidden: true }));
/* Two meanings, in the convention every card uses for them: both are right
   when the question is what the word means, and one of them is the question
   when the word is what is being asked for. */
const card = {
  id: "k111111111111", owner: "t-1", ar: "كتاب", en: "book\u001F\nnotebook", lat: "kitaab", note: "", lang: "ar-PS",
  number: "singular", gender: "masculine", classifier: "", clips: ["a".repeat(64)],
  subs: [{ ar: "كتب", en: "books", lat: "kutub", number: "plural", gender: "", classifier: "", clips: [] }],
  rev: 2, updated: 1,
};
/* A phrase, and one that contains the word above — which is the shape the
   whole "meet a word in context" idea rests on. It is here mainly to prove
   that a course card is no longer labelled a word whatever it holds. */
const phrase = {
  id: "k222222222222", owner: "t-1", ar: "الكتاب كبير", en: "the book is big", lat: "il-kitaab kbiir",
  note: "", lang: "ar-PS", number: "singular", gender: "masculine", classifier: "",
  /* And it says so, the way a teacher confirms it in their own editor.
     That one field is what turns two cards into a word met in use. */
  uses: ["k111111111111"],
  clips: [], subs: [], rev: 1, updated: 1,
};
/* A conversation, exactly as the server stores one: turns, speakers, and
   no label saying "this is a conversation" — because the server has never
   had a field for one. Nothing names a part, either, which is the ordinary
   case now.

   Written out here rather than saved through the editor because that is
   how the teacher's own screens actually receive it, and the bug this
   fixture exists for was a screen reading a stored card wrongly. */
const talk = {
  id: "k333333333333", owner: "t-1", ar: "", en: "At the door", lat: "",
  note: "Two neighbours meet", lang: "ar-PS",
  speakers: ["Layla", "Karim"],
  you: null,
  lines: [
    { who: 0, ar: "سلام", en: "peace", lat: "", clips: [], slowClips: [], uses: [] },
    { who: 1, ar: "وعليكم السلام", en: "and upon you peace", lat: "", clips: [], slowClips: [], uses: [] },
    /* This turn uses a word the teacher teaches and does not say so, which
       is what the In context tab is for — and a conversation used to be
       invisible to it. */
    { who: 0, ar: "وين الكتاب", en: "where is the book", lat: "", clips: [], slowClips: [], uses: [] },
  ],
  clips: [], subs: [], rev: 1, updated: 1,
};
/* A phrase with a hole in it, and the cards that fill it. The frame is in
   the deck; the values are in none at all, which is the whole point of them
   — they reach a student because the deck's phrases ask for them, not
   because anybody filed them under Lesson 1. */
const frameCard = {
  id: "k444444444444", owner: "t-1", ar: "اسمي {{friend}}", en: "My name is {{friend}}",
  lat: "ismi {{friend}}", note: "", lang: "ar-PS", number: "singular", gender: "masculine",
  classifier: "", clips: [], subs: [], uses: [], rev: 1, updated: 1, created: 1,
};
/** @param {string} id @param {string} ar @param {string} en @param {string} lat */
const nameCard = (id, ar, en, lat) => ({
  id, owner: "t-1", ar, en, lat, note: "", lang: "ar-PS", number: "singular",
  gender: "masculine", classifier: "", clips: [], subs: [], uses: [],
  /* What makes it a value: which variable it fills, and that it is never a
     question of its own. A person, which is what keeps its capital in the
     middle of a sentence. */
  category: "person", fills: "friend", drill: false, rev: 1, updated: 1,
  /* When each was made, which is the order the values are offered in — the
     rotation walks that list, and a card with no date would take today's
     and sort against the others by luck. Every card the server has ever
     stored carries one. */
  created: ar === "رافائيل" ? 2 : 3,
});
/* A card whose two forms mean the same thing in English, which is the one
   shape a prompt cannot settle by itself: "teacher" is either of them, so
   asked to write it a learner has no way to know which was wanted and
   writing the other is marked wrong for knowing the word. In no deck, so
   nothing a learner counts moves. */
const twoGenders = {
  id: "k777777777777", owner: "t-1", ar: "مدرس", en: "teacher", lat: "mudarris",
  note: "", lang: "ar-PS", number: "singular", gender: "masculine", classifier: "",
  clips: [], uses: [], rev: 1, updated: 1, created: 4,
  /* And what the teacher says it is, which since 0.139 is also what it
     fills: a blank named after a kind of word takes the words of that
     kind, so a sentence saying {{noun}} is met with this one — and with
     its feminine, because every form of a card lends itself. */
  category: "noun",
  subs: [{
    ar: "مدرسة", en: "teacher", lat: "mudarrisa",
    number: "singular", gender: "feminine", classifier: "", clips: [],
  }],
};
/* A phrase and its feminine, both "Not good", with no grammar written on
   either — the shape a learner reported three times in one morning. There
   is no tag to put up, so the question cannot say which it wants, and
   either is right. In no deck. */
const notGood = {
  id: "k6a6a6a6a6a6a", owner: "t-1", ar: "مِش منيح", en: "Not good", lat: "miš mnīḥ",
  note: "", lang: "ar-PS", number: "", gender: "", classifier: "",
  clips: [], uses: [], rev: 1, updated: 1, created: 7,
  subs: [{ ar: "مِش منيحة", en: "Not good", lat: "miš mnīḥa", number: "", gender: "", classifier: "", clips: [] }],
};
/* A word with pronouns on its end, as a teacher saved it: one cell, in the
   attached table's row. It is here to be *reopened* — the editor used to
   read any cell as a verb's, seed the dictionary form, and open the card on
   the verb table with its pronouns put aside, which a save then dropped. */
const penWithPronouns = {
  id: "k888888888888", owner: "t-1", ar: "قلم", en: "pen", lat: "qalam",
  note: "", lang: "ar-PS", number: "singular", gender: "masculine", classifier: "",
  clips: [], uses: [], rev: 1, updated: 1, created: 5,
  subs: [{
    ar: "قلمي", en: "my pen", lat: "qalami",
    number: "singular", gender: "", classifier: "", clips: [],
    row: "attached", col: "me",
  }],
};
/* An adjective as a teacher saved it: the word, and one cell of the table
   it agrees out of. Here to be reopened — a card carrying a table should
   open on that table, whichever it is, and this is the first table that is
   neither a verb's nor the pronouns. */
const bigWithForms = {
  id: "k999999999999", owner: "t-1", ar: "كبير", en: "big", lat: "kbiir",
  note: "", lang: "ar-PS", number: "singular", gender: "masculine", classifier: "",
  category: "adjective",
  /* And an ID, so a blank can ask for this adjective alone — and still be
     asked whether it says who. */
  ref: "big",
  clips: [], uses: [], rev: 1, updated: 1, created: 6,
  subs: [{
    ar: "كبيرة", en: "big (f)", lat: "kbiire",
    number: "singular", gender: "feminine", classifier: "", clips: [],
    row: "agreement", col: "feminine",
  }],
};
/* A verb as a teacher saved it: the word a dictionary lists, and cells in
   two of the three rows Arabic declares. It is here so that a sentence
   leaving a {{verb}} blank has verbs behind it — which is what the tense
   question further down is asked about, and what it narrows. */
/* A card saved as a Name before Person and Place were offered: it has to
   go on saying what it is, and say that it can be moved across. */
const oldName = {
  id: "kbbbbbbbbbbbb", owner: "t-1", ar: "نابلس", en: "Nablus", lat: "naablus",
  note: "", lang: "ar-PS", category: "name", number: "singular", gender: "feminine",
  clips: [], uses: [], rev: 1, updated: 1, created: 8,
};
const toEat = {
  id: "kaaaaaaaaaaaa", owner: "t-1", ar: "أكل", en: "to eat", lat: "akal",
  note: "", lang: "ar-PS", name: "to eat", category: "verb",
  clips: [], uses: [], rev: 1, updated: 1, created: 7,
  subs: [
    { ar: "أكل", en: "he ate", lat: "akal", row: "past", col: "he", clips: [] },
    { ar: "أكلت", en: "she ate", lat: "akalat", row: "past", col: "she", clips: [] },
    { ar: "بياكل", en: "he eats", lat: "byaakul", row: "present", col: "he", clips: [] },
  ],
};
/* A card in a second language, which the teacher holds only while the walk
   over Teaching's language switch runs — see teachesTwo. Served then and
   not before, so every other walk counts the cards it always counted. */
const viTeach = {
  id: "k8a8a8a8a8a8a", owner: "t-1", ar: "nhà", en: "house", lat: "nha", note: "", lang: "vi",
  forms: [], updated: 1,
};
let teachesTwo = false;
/* A course with a path (0.616): two units, the first published, served
   to the teacher's screens only while a walk below sets it. */
let withPath = false;
/** The path's order as the stub server holds it, and the moves asked of it (0.688). */
let pathOrder = ["u1", "u2", "u3"];
/** @type {any[]} */
const movedUnits = [];
/** The whole orders sent by Move units' Apply (0.750). @type {any[]} */
const orderedUnits = [];
/** The units published in the course, and those asked to publish (0.740). */
let pathLive = /** @type {Record<string, number>} */ ({ u1: 1 });
/** @type {any[]} */
const publishedUnits = [];
/** What the course's Exercises tab asked the server to save (0.735). @type {any[]} */
const practiceSaves = [];
/** Lesson 1's name as the stub server holds it, and the renames it was sent (0.732). */
let lessonOneTitle = "Lesson 1";
const renamedDecks = /** @type {any[]} */ ([]);
/* And a learner's course with a path: two published units. */
let studentPath = false;
/* And a learner's course with a personal set (0.630): a deck of three
   pictures and two word lists. */
let studentSets = false;
const PIC = (/** @type {string} */ c) => c.repeat(64);
const setPicture = (/** @type {string} */ id, /** @type {string} */ ar, /** @type {string} */ c) => ({
  id, owner: "t-1", lang: "ar-PS", rev: 1, updated: 1, forms: [{ ar, en: "", lat: "", images: [PIC(c)] }],
});
const setWord = (/** @type {string} */ id, /** @type {string} */ ar, /** @type {string} */ en) => ({
  id, owner: "t-1", lang: "ar-PS", rev: 1, updated: 1, forms: [{ ar, en, lat: "" }],
});
const SET_PICTURES = [setPicture("ks0000000001", "لان", "1"), setPicture("ks0000000002", "مين", "2"), setPicture("ks0000000003", "هوا", "3")];
const SET_NORTH = [setWord("ks0000000011", "عمة", "father's younger sister"), setWord("ks0000000012", "جدة", "grandmother"), setWord("ks0000000013", "أم", "mother")];
const SET_SOUTH = [setWord("ks0000000021", "خالة", "father's younger sister"), setWord("ks0000000022", "ستي", "grandmother")];
const rafa = nameCard("k555555555555", "رافائيل", "Raphael", "rafaa'iil");
const viktor = nameCard("k666666666666", "فيكتور", "Victor", "fiktoor");
let materialHits = 0;
let versionHits = 0;
/* The build the bundle was compiled with — see the define above — so the
   app and the server agree until a test makes them disagree. */
let deployedVersion = { release: "0.1", commit: "abc1234", builtAt: "2026-09-05T13:00:00.000Z" };
/* The teachers' number documents, which the material request carries
   beside the decks. Empty for every walk but the one at the foot of this
   file that meets a number as a question. The real endpoint always sends
   the field, so this one does too. */
/** @type {any[]} */
let materialSystems = [];
/* And the decks the quiet material sends beside them. A part of a
   teacher's numbers reaches a learner only through a deck that holds it,
   so a walk that meets numbers has to be sent one. */
/** @type {any[]} */
let materialModules = [];
/* What the deck screen's Numbers and pronouns asked the server to keep. */
/** @type {any[]} */
const savedParts = [];
/* What save-set was sent, and a third deck in the course for a set's
   second list, while the walk at the foot asks for it (0.632). */
/** @type {any[]} */
const savedSets = [];
/** @type {any[]} */
const madeUnits = [];
let teacherSets = false;
/* 0.733's walks: one card a draft, for its badge on a tile and a row; and
   a teacher with nothing waiting, for To do's slim caught-up band. */
let draftOne = false;
/* Every teacher card a draft (0.787): nothing reaches students. */
let allDraft = false;
/* Who has joined the stub's course, by handle (0.788). */
/** @type {string[]} */
let joinedStudents = [];
/* A teacher with one course and nothing in it (0.789). */
let emptyTeacher = false;
/* A module of its own for the Quality tab's buttons (0.813): its cards,
   kept as saves change them, and the saves themselves. */
let qualityTeacher = false;
/** @type {any[]} */
let qualityCards = [];
/** @type {any[]} */
const qualitySaves = [];
let teacherQuiet = false;
/* A module of the teacher's own in My space (0.712), where a walk asks. */
let teacherPersonal = false;
/* What the deck screen's Lock asked the server to do. */
/** @type {any[]} */
const lockedModules = [];
/* The accounts the first screen asked to have made, so a walk of it can
   check what was sent rather than only what the screen then showed. */
/** @type {any[]} */
const signedUp = [];
/* Whether the course still hands out its decks. The last walk in this file
   meets a number, and a number has to win a place in the session against
   whatever else is in hand — so for that one the course is emptied and the
   only thing left is the skills. */
let materialQuiet = false;
/* Memberships: an account in two spaces, each with a course of its own.
   Off except in the walk that sets it. */
let materialTwoSpaces = false;
/** @type {any[]} */
const joinedSpaces = [];
/* Who whoami answers as, where a walk signs somebody else in. */
/** @type {any} */
let whoamiAs = null;
/* Who whoami answers as for a given key, where a walk needs two people at
   once — the device's account and a sign-in link's (0.638). */
/** @type {Map<string, any>} */
const whoamiKeys = new Map();
/* Saves the stub takes, where a walk turns them on — see save-card below. */
/* What Admin's overview answers, for the Admin course screen (0.785). */
let adminOverviewReply = /** @type {any} */ (null);
let takeSaves = false;
/* A walk's own answer to a save, where it needs the server to fail, be
   unreachable or refuse (0.580): a function of the request, or null. */
/** @type {null | ((opts: any) => any)} */
let saveReply = null;
/* The space each save named, by its x-org header. */
/** @type {string[]} */
const saveOrgs = [];
/* Reviews sent, and what the card says once one is. */
/** @type {any[]} */
const reviewsSent = [];
/** @type {any[]} */
const savedCards = [];
/** Whether each save asked to be published too, in the order they came. */
/** @type {boolean[]} */
const savedPublish = [];

/* The modules asked for by Share with a student (0.848). */
const moduleShares = /** @type {string[]} */ ([]);
/**
 * The whole server, as far as the app is concerned.
 *
 * Duck-typed on purpose: it answers with the two readers the clients
 * actually use — json() and text() — rather than a whole Response, and it
 * takes the three request fields they actually send. What the app touches
 * is what is written here, so a change to what it touches fails here
 * instead of being quietly satisfied by a fuller stand-in.
 * @param {string | URL | Request} input
 * @param {{ method?: string, body?: string, headers?: Record<string, string> }} [opts]
 */
const fakeFetch = async (input, opts = {}) => {
  const url = new URL(String(input), "https://manytongues.test");
  const method = opts.method || "GET";
  const action = url.searchParams.get("action");
  calls.push(`${method} ${url.pathname}${action ? "?action=" + action : ""}${url.searchParams.get("audio") ? "?audio" : ""}`);
  /* Both readers, because the courses client reads the body as text and
     the sync client calls json(). A stub that offered only one would let a
     change to either slip through here. */
  /**
   * @param {unknown} body
   * @param {number} [status]
   */
  const json = (body, status = 200) => ({
    ok: status < 300,
    status,
    json: async () => body,
    text: async () => JSON.stringify(body),
  });

  /* Whatever the "server" is serving. Set per test, so the corner menu can
     be shown both a matching build and a newer one. Counted, because the
     Check button's whole job is to ask again. */
  if (url.pathname === "/api/version") {
    versionHits += 1;
    return json(deployedVersion);
  }

  if (url.pathname === "/api/courses") {
    /* With every space the account may use (memberships): the account's
       own `orgs` where a test gives it several, else its one space. */
    if (action === "whoami") {
      const sentKey = (opts.headers && opts.headers["x-key"]) || "";
      const own = /** @type {any} */ (whoamiKeys.get(sentKey) || whoamiAs || account);
      /* No sign-in link for whoever runs a space (0.638, 0.783). */
      if (url.searchParams.get("via") === "link" && own && own.keyOnly === true) return json({ error: "key-only" }, 403);
      const orgs = own && Array.isArray(own.orgs) ? own.orgs : own && own.org ? [own.org] : [];
      return json({ ok: true, user: { ...own, key: undefined, orgs } });
    }
    if (action === "my-material") {
      materialHits += 1;
      if (materialTwoSpaces) {
        const lingua = { ...card, id: "k999999999999", ar: "قلم", en: "pen", lat: "qalam", subs: [], clips: [] };
        return json({
          ok: true, version: "v-two", teaches: false,
          courses: [
            { id: "c1", org: "main", title: "Arabic 101", language: "ar-PS", decks: ["d1"], role: "student", studying: true, teaching: false },
            { id: "c9", org: "lingua", title: "Lingua Arabic", language: "ar-PS", decks: ["d9"], role: "student", studying: true, teaching: false },
          ],
          decks: [
            { id: "d1", title: "Lesson 1", owner: "t-1", cardIds: [card.id, phrase.id], cardCount: 2, courseId: "c1", courseTitle: "Arabic 101", courseLanguage: "ar-PS", courses: [{ courseId: "c1", addedAt: 1 }], version: 3 },
            { id: "d9", title: "Lesson 1", owner: "t-9", cardIds: [lingua.id], cardCount: 1, courseId: "c9", courseTitle: "Lingua Arabic", courseLanguage: "ar-PS", courses: [{ courseId: "c9", addedAt: 1 }], version: 1 },
          ],
          cards: [{ deckId: "d1", cards: [card, phrase] }, { deckId: "d9", cards: [lingua] }],
          systems: [],
        });
      }
      if (studentSets) {
        const module = (/** @type {string} */ id, /** @type {string} */ title, /** @type {any[]} */ cards, /** @type {number} */ at, extra = {}) => ({
          id, title, owner: "t-1", cardIds: cards.map((c) => c.id), cardCount: cards.length, courseId: "c1", courseTitle: "Vietnamese 1",
          courseLanguage: "ar-PS", courses: [{ courseId: "c1", addedAt: at }], version: 1, ...extra,
        });
        return json({
          ok: true, version: "v-sets", teaches: false,
          courses: [{ id: "c1", org: "main", title: "Vietnamese 1", language: "ar-PS", decks: ["dFam", "dNorth", "dSouth"], role: "student", studying: true, teaching: false }],
          decks: [
            module("dFam", "Our family", SET_PICTURES, 1, { set: {
              wording: { question: "Who is she to you?", none: "Not someone I know", askName: "Who is this?", askWord: "What do you call her?", askBoth: "Name and word" },
              lists: ["dNorth", "dSouth"], named: [], asks: { name: true, word: true, both: true }, order: "before",
            } }),
            module("dNorth", "Hanoi", SET_NORTH, 2),
            module("dSouth", "Saigon", SET_SOUTH, 3),
          ],
          cards: [{ deckId: "dFam", cards: SET_PICTURES }, { deckId: "dNorth", cards: SET_NORTH }, { deckId: "dSouth", cards: SET_SOUTH }],
          systems: [],
        });
      }
      if (studentPath) {
        return json({
          ok: true, version: "v-path", teaches: false,
          courses: [{ id: "c1", org: "main", title: "Arabic 101", language: "ar-PS", decks: ["u1", "u2"], path: ["u1", "u2"], pathLive: { u1: 1, u2: 1 },
            role: "student", studying: true, teaching: false }],
          decks: [
            { id: "u1", unit: true, title: "Greetings unit", owner: "t-1", cardIds: [card.id], cardCount: 1, courseId: "c1", courseTitle: "Arabic 101", courseLanguage: "ar-PS", courses: [{ courseId: "c1", addedAt: 1 }], version: 1 },
            { id: "u2", unit: true, title: "Family unit", owner: "t-1", cardIds: [phrase.id], cardCount: 1, courseId: "c1", courseTitle: "Arabic 101", courseLanguage: "ar-PS", courses: [{ courseId: "c1", addedAt: 2 }], version: 1 },
          ],
          cards: [{ deckId: "u1", cards: [card] }, { deckId: "u2", cards: [phrase] }],
          systems: [],
        });
      }
      if (materialQuiet) {
        return json({
          ok: true, version: "v-quiet", teaches: true,
          courses: [], decks: materialModules, cards: [], systems: materialSystems,
        });
      }
      const version = "v-abc";
      if (url.searchParams.get("version") === version) return json({ ok: true, unchanged: true, version, teaches: true });
      return json({
        ok: true, version, teaches: true,
        courses: [{ id: "c1", title: "Arabic 101", language: "ar-PS", decks: ["d1"], role: "student", studying: true, teaching: false }],
        decks: [
          { id: "d1", title: "Lesson 1", owner: "t-1", cardIds: [card.id, phrase.id], cardCount: 2, courseId: "c1", courseTitle: "Arabic 101", courseLanguage: "ar-PS", courses: [{ courseId: "c1", addedAt: 1 }], version: 3 },
          /* A second deck, holding the phrase with a hole in it. Its own,
             so that what a session over Lesson 1 asks is what it always
             asked — and so the values below are seen arriving with the deck
             that needs them rather than with any deck at all. */
          { id: "d2", title: "Introductions", owner: "t-1", cardIds: [frameCard.id], cardCount: 1, courseId: "c1", courseTitle: "Arabic 101", courseLanguage: "ar-PS", courses: [{ courseId: "c1", addedAt: 2 }], version: 1 },
          /* A third deck, holding a card that is already in the first. A
             card in two decks is in both, and nothing here had one — so
             the screens that count a deck's cards were counting each card
             under whichever deck happened to carry it first, and nothing
             said so. */
          { id: "d3", title: "Review", owner: "t-1", cardIds: [card.id], cardCount: 1, courseId: "c1", courseTitle: "Arabic 101", courseLanguage: "ar-PS", courses: [{ courseId: "c1", addedAt: 3 }], version: 1 },
        ],
        /* Each deck's own cards, and — as the server bundles them — the
           values its phrases leave holes for. The book is sent twice,
           because it is in two decks; the two names are sent with the deck
           whose phrase needs them and are in no deck at all. */
        cards: [
          { deckId: "d1", cards: [card, phrase] },
          { deckId: "d2", cards: [frameCard, rafa, viktor] },
          { deckId: "d3", cards: [card] },
        ],
        systems: materialSystems,
      });
    }
    /* What a teacher's own space is built from. The same two cards the
       course hands out, which is what makes them worth trying an exercise
       on: one has a recording and one does not, and one is a phrase that
       teaches the other. */
    if (action === "admin-overview" && adminOverviewReply) return json(adminOverviewReply);
    /* Share with a student (0.848): the module's students, one with a
       link and one who runs a space. */
    if (action === "module-share") {
      const sent = JSON.parse(String(opts.body || "{}"));
      moduleShares.push(String(sent.moduleId || ""));
      return json({
        ok: true, slug: "main", draft: false,
        students: [
          { handle: "lina-5d6e", name: "Lina", linkKey: "meadow-raven-saffron-cedar-3c5d", why: "" },
          { handle: "rami-1", name: "Rami", linkKey: "", why: "runs-space" },
        ],
      });
    }
    if (action === "deck-cards" && adminOverviewReply) return json({ ok: true, version: 1, cards: [] });
    /* A course's exercises chosen (0.708): saved as asked, and handed back. */
    if (action === "set-course-practice") {
      const body = JSON.parse(opts.body || "{}");
      practiceSaves.push(body);
      return json({ ok: true, course: { id: body.courseId, practice: body.practice } });
    }
    if (action === "my-courses" && withPath) {
      return json({
        ok: true,
        courses: [
          { id: "c1", title: "Arabic 101", language: "ar-PS", decks: ["d1", "u1", "u2", "u3"], path: pathOrder.slice(), pathLive: { ...pathLive },
            students: ["s-1", "s-2", "s-3"], teachers: [account.handle], role: "teacher" },
        ],
      });
    }
    if (action === "move-unit" && withPath) {
      const body = JSON.parse(opts.body || "{}");
      movedUnits.push(body);
      const rest = pathOrder.filter((x) => x !== body.deckId);
      rest.splice(body.to, 0, body.deckId);
      pathOrder = rest;
      return json({ ok: true, course: { id: "c1", path: pathOrder.slice(), pathLive: { ...pathLive }, opened: [] } });
    }
    if (action === "order-units" && withPath) {
      const body = JSON.parse(opts.body || "{}");
      orderedUnits.push(body);
      pathOrder = body.order.slice();
      return json({ ok: true, course: { id: "c1", path: pathOrder.slice(), pathLive: { ...pathLive }, opened: [] } });
    }
    /* Publishing a unit (0.740): no checklist, so the stub publishes. */
    if (action === "publish-unit" && withPath) {
      const body = JSON.parse(opts.body || "{}");
      publishedUnits.push(body);
      pathLive = { ...pathLive, [body.deckId]: 2 };
      return json({ ok: true, course: { id: "c1", path: pathOrder.slice(), pathLive: { ...pathLive }, opened: [] } });
    }
    if (action === "my-decks" && withPath) {
      return json({
        ok: true,
        decks: [
          { id: "d1", title: "Lesson 1", owner: account.handle, lang: "ar-PS", cardIds: [card.id, phrase.id], cardCount: 2, courses: [{ courseId: "c1", addedAt: 1 }] },
          { id: "u1", unit: true, title: "Greetings unit", owner: account.handle, lang: "ar-PS", cardIds: [card.id], cardCount: 1, courses: [{ courseId: "c1", addedAt: 2 }] },
          { id: "u2", unit: true, title: "Family unit", owner: account.handle, lang: "ar-PS", cardIds: [], cardCount: 0, courses: [{ courseId: "c1", addedAt: 3 }] },
          { id: "u3", unit: true, title: "Travel unit", owner: account.handle, lang: "ar-PS", cardIds: [phrase.id], cardCount: 1, courses: [{ courseId: "c1", addedAt: 4 }] },
          { id: "u4", unit: true, title: "Spare unit", owner: account.handle, lang: "ar-PS", cardIds: [], cardCount: 0, courses: [] },
        ],
      });
    }
    if (action === "my-courses") {
      return json({
        ok: true,
        courses: [
          { id: "c1", title: "Arabic 101", language: "ar-PS", decks: ["d1"], students: joinedStudents.slice(), teachers: [account.handle], role: "teacher",
            code: "cobalt-opal-77d9", people: Object.fromEntries(joinedStudents.map((h) => [h, h === "rana-1" ? "Rana Khoury" : h])) },
        ],
      });
    }
    if (action === "my-decks" && qualityTeacher) {
      return json({ ok: true, decks: [
        { id: "d1", title: "Quality lesson", owner: account.handle, lang: "ar-PS", cardIds: qualityCards.filter((c) => (c.decks || []).includes("d1")).map((c) => c.id),
          cardCount: qualityCards.filter((c) => (c.decks || []).includes("d1")).length, courses: [{ courseId: "c1", addedAt: 1 }] },
        { id: "dx", title: "Spare", owner: account.handle, lang: "ar-PS", cardIds: [], cardCount: 0, courses: [] },
      ] });
    }
    if (action === "my-cards" && qualityTeacher) return json({ ok: true, cards: qualityCards });
    if (action === "save-card" && qualityTeacher) {
      const body = JSON.parse(opts.body || "{}");
      qualitySaves.push(body);
      const was = qualityCards.find((c) => c.id === (body.card || {}).id);
      const saved = { ...(was || {}), ...(body.card || {}), id: (body.card && body.card.id) || `kq-${qualitySaves.length}`, decks: body.decks || [] };
      qualityCards = qualityCards.filter((c) => c.id !== saved.id).concat([saved]);
      return json({ ok: true, card: saved, decks: [] });
    }
    if (action === "my-decks" && emptyTeacher) return json({ ok: true, decks: [] });
    if (action === "my-cards" && emptyTeacher) return json({ ok: true, cards: [] });
    if (action === "my-decks") {
      return json({
        ok: true,
        decks: [
          { id: "d1", title: lessonOneTitle, owner: account.handle, lang: "ar-PS", cardIds: [card.id, phrase.id], cardCount: 2, courses: [{ courseId: "c1", addedAt: 1 }] },
          { id: "d2", title: "Introductions", owner: account.handle, lang: "ar-PS", cardIds: [frameCard.id], cardCount: 1, courses: [{ courseId: "c1", addedAt: 2 }] },
          ...(teacherSets ? [
            { id: "d4", title: "Family words", owner: account.handle, lang: "ar-PS", cardIds: [card.id], cardCount: 1, courses: [{ courseId: "c1", addedAt: 4 }] },
            { id: "d5", title: "Our family", owner: account.handle, lang: "ar-PS", cardIds: ["k777777777777"], cardCount: 1, courses: [{ courseId: "c1", addedAt: 5 }],
              set: { wording: { question: "Who is this person to you?", none: "I don't know this person", askName: "Who is this?", askWord: "What do you call this person?", askBoth: "Their name, with what you call them" },
                lists: [], named: [], asks: { name: true, word: true, both: true }, order: "before" } },
          ] : []),
          ...(teacherPersonal ? [
            { id: "dp1", title: "My draft", owner: account.handle, lang: "ar-PS", personal: true, cardIds: [], cardCount: 0, courses: [] },
          ] : []),
        ],
      });
    }
    if (action === "my-cards" && teacherQuiet) {
      return json({ ok: true, cards: [{ ...phrase, decks: ["d1"] }] });
    }
    if (action === "my-cards") {
      return json({
        ok: true,
        cards: /** @type {any[]} */ ([
          { ...card, decks: teacherSets ? ["d1", "d4"] : ["d1"] },
          /* A person in the personal set, a picture and a name (0.634). */
          ...(teacherSets ? [{ id: "k777777777777", owner: account.handle, lang: "ar-PS", rev: 1, updated: 1, decks: ["d5"],
            forms: [{ ar: "لان", en: "", lat: "lan", images: ["7".repeat(64)] }] }] : []),
          { ...phrase, decks: ["d1"], ...(draftOne ? { status: "draft" } : {}) },
          { ...talk, decks: [] },
          { ...frameCard, decks: ["d2"] },
          { ...rafa, decks: [] },
          { ...viktor, decks: [] },
          { ...twoGenders, decks: [] },
          { ...notGood, decks: [] },
          { ...penWithPronouns, decks: [] },
          { ...bigWithForms, decks: [] },
          { ...toEat, decks: [] },
          { ...oldName, decks: [] },
          ...(teachesTwo ? [{ ...viTeach, decks: [] }] : []),
        ]).map((c) => (allDraft ? { ...c, status: "draft" } : c)),
      });
    }
    /* Which parts of the numbers a deck holds, as the screen saved them. */
    if (action === "lock-deck") {
      const body = JSON.parse(opts.body || "{}");
      lockedModules.push(body);
      return json({ ok: true });
    }
    /* Word sets shared with the space, and whose a course uses (0.696):
       nobody here has shared any. */
    if (action === "space-word-sets") return json({ ok: true, pronouns: [], numbers: [] });
    /* The feminine plural, switched for the space (0.851). */
    if (action === "set-space-columns") {
      const body = JSON.parse(opts.body || "{}");
      return json({ ok: true, lang: body.lang, columns: body.columns || [] });
    }
    if (action === "course-word-sets") {
      const none = { options: [], using: "", chosen: false, reaching: [] };
      return json({ ok: true, sets: { numbers: none, pronouns: none } });
    }
    if (action === "create-unit" && teacherSets) {
      const body = JSON.parse(opts.body || "{}");
      madeUnits.push(body);
      return json({ ok: true, deck: { id: "made-unit", unit: true, title: body.title, owner: account.handle, lang: "ar-PS", cardIds: [], cardCount: 0, courses: [{ courseId: body.courseId }] },
        course: { id: "c1", title: "Arabic 101", language: "ar-PS", decks: ["d1", "made-unit"], path: ["made-unit"], students: [], teachers: [account.handle], role: "teacher" } });
    }
    if (action === "save-set") {
      const body = JSON.parse(opts.body || "{}");
      savedSets.push(body);
      return json({ ok: true, deck: { id: body.deckId, title: "Lesson 1", ...(body.set ? { set: body.set } : null) } });
    }
    if (action === "put-clip") return json({ ok: true });
    if (action === "set-deck-parts") {
      const body = JSON.parse(opts.body || "{}");
      savedParts.push(body);
      return json({ ok: true, parts: body.parts || [] });
    }
    if (action === "create-deck") {
      const body = JSON.parse(opts.body || "{}");
      madeModules.push(body);
      return json({
        ok: true,
        deck: {
          id: `made${madeModules.length}`,
          title: body.title,
          owner: account.handle,
          lang: body.lang || "ar-PS",
          cardIds: [],
          cardCount: 0,
          courses: [],
        },
      });
    }
    /* Making an account. The one request the first screen makes, and the
       only way into the app — so a walk of that screen needs it answered
       the way the real endpoint answers it: a handle the server chose and
       a key nobody can look up again. */
    if (action === "signup") {
      const body = JSON.parse(opts.body || "{}");
      signedUp.push(body);
      return json({
        ok: true,
        user: { handle: "newcomer-1a2b", displayName: body.displayName, admin: false },
        key: "cedar-harbour-quartz-ember-4f2a",
      });
    }
    if (action === "clip") return json({ error: "not-found" }, 404);
    /* A picture: a one-pixel PNG for any hash, so a picture question has
       something to draw. */
    /* A card saved, where a walk has asked for saves to be taken — the
       Pronouns screen's. Off otherwise, so nothing earlier comes to rely on
       a save the stub did not used to answer. */
    if (action === "save-card") saveOrgs.push(String((opts.headers || {})["x-org"] || ""));
    if (action === "save-card" && saveReply) return saveReply(opts);
    if (action === "review-card") {
      const body = JSON.parse(opts.body || "{}");
      reviewsSent.push(body);
      const was = [frameCard].find((c) => c.id === body.cardId) || frameCard;
      return json({ ok: true, card: { ...was, rev: (was.rev || 1) + 1, review: { ok: body.ok || [], no: body.no || [], at: 1, by: "t-1" }, decks: ["d2"] } });
    }
    if (action === "save-card" && takeSaves) {
      const body = JSON.parse(opts.body || "{}");
      const card = { ...(body.card || {}), id: (body.card && body.card.id) || `k-saved-${savedCards.length + 1}` };
      savedCards.push(card);
      savedPublish.push(body.publish === true);
      return json({ ok: true, card: { ...card, decks: body.decks || [] }, decks: [] });
    }
    if (action === "image") {
      return json({ ok: true, hash: url.searchParams.get("hash"), data: "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==" });
    }
    if (action === "put-image") return json({ ok: true, deduplicated: false });
    if (action === "report-flag") {
      reported.push(JSON.parse(opts.body || "{}"));
      return json({ ok: true, id: "flag-1" });
    }
    /* Memberships: a space's public face, and joining it signed in. */
    if (action === "org-info" && materialTwoSpaces) {
      const slug = url.searchParams.get("slug");
      if (slug === "lingua") return json({ ok: true, org: { id: "lingua", slug: "lingua", name: "Lingua", logo: "", colour: "", logoData: "", closed: false } });
      if (slug === "main") return json({ ok: true, org: { id: "main", slug: "main", name: "Main", logo: "", colour: "", logoData: "", closed: false } });
      return json({ error: "no-space" }, 404);
    }
    if (action === "join-space") {
      joinedSpaces.push(JSON.parse(opts.body || "{}"));
      return json({ ok: true, space: { id: "lingua", slug: "lingua", name: "Lingua", logo: "", colour: "" } });
    }
    if (action === "practiced" || action === "leave-space") return json({ ok: true });
    /* A deck renamed from its own screen (0.732): the pencil's Save. */
    if (action === "rename-deck") {
      const body = JSON.parse(opts.body || "{}");
      renamedDecks.push(body);
      if (body.deckId === "d1") lessonOneTitle = body.title;
      return json({ ok: true });
    }
    return json({ error: "unknown-action" }, 400);
  }
  if (url.pathname === "/api/sync") {
    const token = (opts.headers || {})["x-sync-token"] || "";
    if (url.searchParams.get("audio")) return json({ error: "not-found" }, 404);
    if (method === "GET") {
      const doc = remoteDocs.get(token);
      return json(doc ? { etag: doc.etag, data: doc.data } : { etag: null, data: null });
    }
    if (method === "POST") {
      const body = JSON.parse(opts.body || "{}");
      const etag = `e${remoteDocs.size + 1}-${Date.now()}`;
      remoteDocs.set(token, { etag, data: body.data });
      return json({ ok: true, etag });
    }
    if (method === "DELETE") {
      remoteDocs.delete(token);
      return json({ ok: true });
    }
  }
  return json({ error: "nope" }, 404);
};
anyWindow.fetch = anyGlobal.fetch = fakeFetch;

/* A card climbed: every exercise it could be asked, mastered, and none of
   them due again until tomorrow. What a card looks like on a device where
   it has been practised for a fortnight.
 *
 * Two walks below need cards in that state, because most of what the app
 * can ask only opens once the levels under it are mastered: the matching
 * grid wants three cards the learner has met, the gentle half of the
 * gap-fill sits above knowing what the word means, and writing the script
 * sits above both.
 *
 * Nothing due is what keeps them in that state. An ordinary session asks
 * what is due and reaches past it only on a card that has something due —
 * so a card with nothing due is not in one at all, and none of the walks
 * that give questions up can lapse one of these and close the level above
 * it. The walk that does ask them is Ultimate, which asks every exercise a
 * card has open — on these, marked high priority for it, since Ultimate
 * otherwise waits for a Cleared or Learnt card to be due. */
const CLIMBABLE = [
  "ar2pick", "ar2en", "rec2en", "match", "en2pick", "ctx2pick",
  "tr2ar", "rec2ar", "en2ar", "ctx2ar",
];
const climbed = () =>
  Object.fromEntries(
    CLIMBABLE.map((t) => [
      t,
      { phase: "review", reps: 3, interval: 5, due: Date.now() + 86400000, updated: 5 },
    ])
  );

/* And the same card two returns later: up every level and kept.
 *
 * Clearing is bought with effort and can all happen in one evening; being
 * learnt cannot, because the two passes are only counted on answers given
 * when the question came round of its own accord. So a card in this state
 * is not one a walk can produce — it is days of real time — and without
 * one in the fixture the Learnt tile is empty and everything the Progress
 * screen says about a learnt card goes unchecked.
 *
 * The passes are the whole of the difference: nothing here is due any
 * sooner or asked any differently, so a card handed this instead of
 * `climbed` sits where it sat and is filed one tile further along. */
const kept = () =>
  Object.fromEntries(
    Object.entries(climbed()).map(([t, s]) => [t, { ...s, passes: 2 }])
  );

/* And a card up its first level and on its second, which is what the
 * walks that want its choosing questions lean on. Since 0.833 a card is
 * asked the level it is working on and nothing under it — no picking it
 * out of four once it is past that, no matching grid, no choosing it out
 * of its phrase — so a card climbed past them would never be asked them
 * again. On its second level, every one of the second level's is. */
const KNOWN = ["ar2pick", "ar2en", "rec2en"];
const CHOOSING = ["match", "en2pick", "ctx2pick"];
const choosing = () =>
  Object.fromEntries(Object.entries(climbed()).filter(([t]) => KNOWN.includes(t) || CHOOSING.includes(t)).map(([t, st]) =>
    /* Its second level answered right once each — open and on its way,
       three right of the four it needs, and like the rest not due until
       tomorrow, so the card is not waiting. The levels over it are not
       reached. */
    [t, CHOOSING.includes(t) ? { ...st, hist: [1] } : st]));

/* And a card on its third level, the writing open: up its first two and the
 * writing answered right once, not yet twice. What the walk that wants a
 * question asking for the script leans on, now that the choosing cards
 * above stand a level lower (0.833). */
const writing = () =>
  Object.fromEntries(Object.entries(climbed()).map(([t, st]) =>
    [t, [...KNOWN, ...CHOOSING].includes(t) ? st : { ...st, hist: [1] }]));

/** The same schedule, each question due a day later. @param {Record<string, any>} s */
const dayLater = (s) =>
  Object.fromEntries(Object.entries(s).map(([t, st]) => [t, { ...st, due: (st.due || 0) + 86400000 }]));

/* ---- what the device held before this build: a signed-in account and a
   document from an older build carrying its own private sync key ---- */
localStorage.setItem("arabic-account", JSON.stringify(account));
hideFirstSteps();
/* And it has been opened before, in Learning: a device with no answer yet
   about whether its person teaches moves to Teaching when the first answer
   says so (0.706), and the walks below start in Learning. The walk of a
   teacher's very first sign-in clears this itself. */
localStorage.setItem("arabic-trainer-teaches:", "0");
localStorage.setItem("arabic-trainer-teaches:main", "0");
const legacyKey = "raven-saffron-thistle-velvet-9f9f";
localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
  version: 3, items: [], tombstones: {}, log: {}, settings: { language: "ar-PS" },
  account: { handle: "me-0000", displayName: "Me", key: legacyKey },
}));
/** @param {string} s */
const sha = async (s) => Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))).map((b) => b.toString(16).padStart(2, "0")).join("");
const legacyToken = await sha(legacyKey);
const realToken = await sha(account.key);
remoteDocs.set(legacyToken, { etag: "old", data: { version: 3, items: [], tombstones: {}, log: {}, settings: {} } });
/* And, under the real token, a document written by an older client: a card
   with one state, no rec2attr, no flags, no subs — the shape that used to
   crash the first render after a sync. */
remoteDocs.set(realToken, {
  etag: "e0",
  data: {
    /* A day of practice before today (0.667): this student has started,
       so Home shows the facts and the dumbbell to Focused training that
       the walks below rely on. */
    version: 3, tombstones: {}, log: { "2026-01-05": 4 }, settings: { language: "ar-PS" }, settingsUpdated: 1,
    items: [
      { id: "oldclient1", ar: "بيت", en: "house", lat: "beit", kind: "word", tags: ["Lesson 1"],
        created: 1, updated: 5, s: { ar2en: { phase: "review", reps: 3, interval: 2, due: 0, updated: 5 } } },
      /* A v2 card, whose three skills predate exercise types. Its "read"
         skill was typing the transliteration, which is retired — so it must
         be dropped rather than lifted into a state for an exercise nothing
         offers, which would then be stored and synced forever. */
      { id: "v2card", ar: "باب", en: "door", lat: "baab", kind: "word", tags: [],
        created: 1, updated: 5,
        s: { mean: { box: 2, due: 0, right: 3, wrong: 1 }, read: { box: 2, due: 0, right: 2, wrong: 0 } } },
      /* Two more cards in the same state as each other and due at the same
         moment, so that "six sessions are not one session six times" has
         something to be random about that no other walk can spend. It used
         to lean on the conversation being unmet, which made the test a
         hostage to whatever the walk before it had answered. */
      /* Two cards a fortnight in. Nothing else in the fixture has climbed,
         which is the ordinary state of a deck and what keeps every other
         walk on recognition. */
      { id: "tied1", ar: "شمس", en: "sun", lat: "shams", kind: "word", tags: ["Lesson 1"],
        created: 1, updated: 5, s: choosing() },
      { id: "tied2", ar: "قمر", en: "moon", lat: "qamar", kind: "word", tags: ["Lesson 1"],
        created: 1, updated: 5, s: choosing() },
      { id: "writer1", ar: "قلم", en: "pen", lat: "qalam", kind: "word", tags: ["Lesson 1"],
        created: 1, updated: 5, s: writing() },
      /* And two in the same state as each other and due at the same moment,
         so that "six sessions are not one session six times" has something
         to be random about that no other walk can spend. It used to lean on
         the conversation being unmet, which made the test a hostage to
         whatever the walk before it had answered. */
      /* Answered exactly as often, and as well, as the v2 card above: a
         session puts the easiest first, so three cards of one difficulty
         are three that can lead it and one is a session that always opens
         the same way. */
      { id: "spare1", ar: "نجم", en: "star", lat: "najm", kind: "word", tags: ["Lesson 1"],
        created: 1, updated: 5,
        s: { ar2en: { phase: "review", reps: 4, right: 3, wrong: 1, interval: 2, due: 0, updated: 5 } } },
      { id: "spare2", ar: "ورد", en: "roses", lat: "ward", kind: "word", tags: ["Lesson 1"],
        created: 1, updated: 5,
        s: { ar2en: { phase: "review", reps: 4, right: 3, wrong: 1, interval: 2, due: 0, updated: 5 } } },
      /* And the course card for كتاب, met on this device before today: the
         teacher owns its wording and the student owns its progress, so what
         is stored here is progress alone and the wording is overwritten by
         the material when it arrives. It has climbed the same two levels,
         which is what opens the gap-fill's gentle half on it — and what
         gives the matching grid a third word to deal, since a grid is only
         ever filled from cards the learner has already met. */
      /* And the course card for كتاب, climbed on this device before today:
         the teacher owns its wording and the student owns its progress, so
         what is stored here is progress alone and the wording is written
         over by the material when it arrives. It is the card the seeded
         phrase teaches, so climbing it is what opens the gap-fill's gentle
         half — and it is the matching grid's third word.

         Its plural is climbed with it. A family is in a session when any
         one of its forms has something due, so a plural left untouched
         would carry the whole card into sessions that are meant to leave
         it alone. */
      /* And it is the one card in the fixture that has been *kept* as
         well as climbed — see `kept` — so that the Learnt tile on Progress
         has something behind it. It changes nothing about what is due or
         what can be asked of it, which is what makes it safe to be the
         card two other walks lean on. */
      /* Up its first two levels rather than kept, since 0.453: the walk
         that chooses it out of its phrase is the one these cards are for,
         and a card past its lower levels is no longer asked that. The kept
         card is `kept1`, below. */
      /* The plural due a day after the word, since 0.455: a session takes
         one form of a card, the soonest due, and the walks here are about
         the word its phrase teaches. */
      { id: "srvk111111111111", ar: "كتاب", en: "book", lat: "kitaab", kind: "word", tags: ["Lesson 1"],
        created: 1, updated: 5, s: choosing(),
        subs: [{ id: "srvk111111111111-f0", ar: "كتب", en: "books", lat: "kutub", s: dayLater(choosing()) }] },
      /* The one card up every level and kept, so the Learnt tile on
         Progress has something behind it. In no deck of its own, so the
         decks the walks count are as they were; and not due, so no walk
         meets it. */
      { id: "kept1", ar: "ماء", en: "water", lat: "maa", kind: "word", tags: [],
        created: 1, updated: 5, s: kept() },
      /* One card in a second language, which is what makes this device a
         two-language one: the switch at the top of Learning is there for
         somebody learning more than one and nobody else, so without this
         there would be nothing to press.

         Climbed, and so not due — the walks below deal sessions out of
         what is waiting, and a card that is never waiting cannot turn an
         Arabic walk into a Vietnamese question. What it changes is the
         count of cards and the list of languages, which is the whole of
         what it is here for. */
      { id: "vicard1", ar: "nhà", en: "house", lat: "nha", kind: "word", tags: ["Vietnamese"],
        lang: "vi", created: 1, updated: 5, s: climbed() },
    ],
  },
});

/* ---- render ---- */
/** @type {string[]} */
const errors = [];
const origError = console.error;
console.error = (/** @type {unknown[]} */ ...a) => { errors.push(a.map(String).join(" ")); };
/* ".js" whatever the source was called: this is esbuild's output, and it
   writes JavaScript however the entry point was spelt. */
const { storage } = await import(path.join(out, "storage.js"));
anyWindow.storage = anyGlobal.window.storage = storage;
const React = (await import("react")).default;
const { createRoot } = await import("react-dom/client");
const App = (await import(path.join(out, "ArabicTrainer.js"))).default;
const mount = document.getElementById("root");
if (!mount) throw new Error("the jsdom page has no #root to render into");
const root = createRoot(mount);
root.render(React.createElement(App));

/** @param {number} ms */
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* An "I get it" tapped waits a beat before moving on (SELF_BEAT_MS, 450ms in the app). */
const SELF_WAIT = 700;
await sleep(1500);   // load, whoami, my-material, first sync
// a second refresh should hit the version and come back unchanged
w.dispatchEvent(new w.Event("focus"));
await sleep(600);

const text = document.body.textContent || "";
/** @type {string[]} */
const results = [];
/**
 * @param {string} label
 * @param {unknown} ok
 * @param {string} [detail]
 */
const check = (label, ok, detail = "") => results.push(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? " — " + detail : ""}`);

/*
 * A card's forms, off the JSON — the card's own word first, then its
 * alternates. Written out here rather than imported, because these checks
 * read the app's two documents as a device would find them on disk.
 */
/** @param {any} it */
const formsIn = (it) => ((it && it.forms) || []);
/** @param {any} it */
const lead = (it) => formsIn(it)[0] || {};
/* The same card with its own word written over — the fixtures below build
   variants of a stored card, and a card's word is the first of its forms.
 */
const reworded = (/** @type {any} */ it, /** @type {Record<string, any>} */ word) => ({ ...it, forms: [{ ...lead(it), ...word }, ...formsIn(it).slice(1)] });

/*
 * Say what happened, whatever happened.
 *
 * The checks are printed at the end and the app's own console is held in
 * `errors` until then, so a walk that died halfway used to print a stack
 * trace and nothing else: the run that most needed explaining was the one
 * that said least, and the app's complaint about why it had crashed was
 * sitting in an array nobody read. Both are printed on the way out now, by
 * whichever exit is taken.
 */
/** @param {string} [why] */
function report(why) {
  console.error = origError;
  if (why) console.log(`\n${why}`);
  console.log(results.join("\n"));
  if (errors.length) console.log("\nthe app said:\n  " + errors.join("\n  "));
}
/*
 * Leave once everything printed has reached whoever is reading it.
 *
 * The report is one write of about a hundred kilobytes at the very end, and
 * into a pipe that is written as fast as the reader takes it. CI's log is
 * a slow reader, so process.exit landed with the report still queued: the
 * log stopped at 64 KB, the size of a pipe's buffer, and every FAIL line
 * after that point went with it. A run that failed said it had failed and
 * not what. So the exit waits for the last write to be taken — and not for
 * ever, in case the reader has gone.
 */
/** @param {number} code */
function exitWhenWritten(code) {
  process.exitCode = code;
  setTimeout(() => process.exit(code), 30000);
  process.stdout.write("", () => process.stderr.write("", () => process.exit(code)));
}

/** @param {unknown} err */
const died = (err) => {
  report("DIED partway through. Everything up to that point:");
  origError("\n", err);
  exitWhenWritten(1);
};
process.on("uncaughtException", died);
process.on("unhandledRejection", died);

/* The home screen opens on the climb — the ring and the band beside it —
   rather than on a count of what is due. */
const homeCard = () => document.querySelector(".at-home[data-ready]");
check("app rendered the home screen", !!homeCard() && !!document.querySelector(".at-climb"), text.slice(0, 80).replace(/\s+/g, " "));
check("and it says how far along the collection is, drawn and in words",
  /\d+ of \d+ cards? learnt/.test(text.replace(/\s+/g, " ")) &&
    !!document.querySelector(".at-climbring .fill") &&
    !!document.querySelector(".at-climbband i"),
  (document.querySelector(".at-climb")?.textContent || "nothing drawn").replace(/\s+/g, " "));
/* And none of the lines that used to crowd it. */
check("and none of the text that used to sit around it",
  !/Cards ready to practice|Each form is asked|waiting to be introduced|sitting out/.test(text),
  text.replace(/\s+/g, " ").slice(0, 160));
check("no console errors", errors.length === 0, errors.slice(0, 3).join(" | "));
check("whoami asked once", calls.filter((c) => c.includes("whoami")).length === 1);
check("material fetched via one request, no my-courses/course-decks/deck-cards", !calls.some((c) => /my-courses|course-decks|deck-cards/.test(c)) && materialHits >= 1, calls.join(", "));
check("second refresh was answered 'unchanged' (version round-tripped)", materialHits >= 2);
check("synced under the sign-in key's token", remoteDocs.has(realToken));
check("legacy private document deleted", !remoteDocs.has(legacyToken), calls.filter((c) => c.startsWith("DELETE")).join(","));
const stored = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
check("stored document no longer carries an account", !("account" in stored));
/* Everything below reads the app's own two documents — the one in storage
   and the one on the wire — as the JSON they are. */
/** @type {Record<string, any>} */
const byId = Object.fromEntries(stored.items.map((/** @type {any} */ i) => [i.id, i]));
check("both course cards and every old card landed in storage", stored.items.length === 14 && byId["srv" + card.id] && byId["srv" + phrase.id] && byId.oldclient1 && byId.v2card, `items=${stored.items.map((/** @type {any} */ i) => i.id).join(",")}`);
/* And the values the deck's phrases need, which are in no deck at all: they
   arrive because a phrase leaves a hole of their name, carrying what makes
   them values rather than cards to learn. */
check("the cards that fill a variable arrive with the deck that needs them",
  !!byId["srv" + rafa.id] &&
    JSON.stringify(byId["srv" + rafa.id].fills) === JSON.stringify(["friend"]) &&
    byId["srv" + rafa.id].drill === false,
  JSON.stringify(byId["srv" + rafa.id] ? { fills: byId["srv" + rafa.id].fills, drill: byId["srv" + rafa.id].drill } : "not here"));
check("and the phrase with the hole in it arrives as written",
  !!byId["srv" + frameCard.id] && lead(byId["srv" + frameCard.id]).en === "My name is {{friend}}",
  byId["srv" + frameCard.id] ? lead(byId["srv" + frameCard.id]).en : "no frame card");

/* What a course card is, rather than what it used to be told it was. Every
   one of them arrived labelled "word" — which is why the practice filter did
   nothing on course material, and why the app could not see that this phrase
   contains that word. */
check("a one-word course card is a word", byId["srv" + card.id].kind === "word", byId["srv" + card.id].kind);
check("and a course card holding a phrase is a phrase, not a word",
  byId["srv" + phrase.id].kind === "phrase", byId["srv" + phrase.id].kind);
check("the old client's card kept its one answered state and gained nothing spurious", byId.oldclient1 && Object.keys(lead(byId.oldclient1).s).join() === "ar2en" && lead(byId.oldclient1).s.ar2en.reps === 3);
/* The v2 card's "mean" skill becomes ar2en; its "read" skill named the
   retired exercise and must not come back as a state for it. */
check("a v2 card's skills lift onto types that exist, and no further",
  byId.v2card && lead(byId.v2card).s.ar2en && lead(byId.v2card).s.ar2en.reps === 4,
  byId.v2card ? `states=${Object.keys(lead(byId.v2card).s).join(",")}` : "no v2 card");
check("a v2 card gains no state for the retired exercise",
  byId.v2card && !("ar2tr" in lead(byId.v2card).s),
  byId.v2card ? `states=${Object.keys(lead(byId.v2card).s).join(",")}` : "no v2 card");
/* On the phrase, which nobody has answered. The word card beside it in the
   same deck arrived carrying progress made on another device, which is the
   other half of the same rule: what is stored is what was answered. */
check("untouched states are not stored",
  byId["srv" + phrase.id] && Object.keys(lead(byId["srv" + phrase.id]).s || {}).length === 0,
  Object.keys(lead(byId["srv" + phrase.id]).s || {}).join(",") || "none");
/* Seven of the nine: the two values are held and never counted. A card
   that fills a hole in somebody else's sentence is not a card waiting to be
   practised, and counting it would promise a session that never comes. */
/* Six: every card with something to do on a level it has reached. The two
   values are not among them, which is the thing this is here for — and nor
   are the three climbed above, whose next review is tomorrow. A card with
   nothing due is not a card waiting to be practised. */
/* Counted off the attribute the home card carries rather than off a line of
   text: the number came off the screen when the climb went on it, and what
   is being tested here is the counting, not the wording. */
check("every card with something due counts, and a value is never one", homeCard()?.getAttribute("data-ready") === "6", homeCard()?.getAttribute("data-ready") ?? "no home card");
/* And said inside the Practice button (0.664), under its name: the reviews,
   the cards in progress and the new ones add up to the same count the
   attribute carries. It was a line of its own above Start session. */
{
  const practice = homeCard()?.querySelector('[data-el="practice"]');
  const line = ((practice?.querySelector("small") || {}).textContent || "").replace(/\s+/g, " ");
  const m = /^(?:(\d+) to review)?(?:(?: · )?(\d+) in progress)?(?:(?: · )?(\d+) new)?$/.exec(line);
  check("the Practice button says what it will deal, inside it",
    !!m && Number(m[1] || 0) + Number(m[2] || 0) + Number(m[3] || 0) === 6 &&
      /^Practice/.test((practice?.textContent || "").trim()) && !homeCard()?.querySelector(".at-homeline"),
    line || "no line");
  /* The card above it. Until the second day of practice (0.666) it is the
     logo's loops and a welcome, with nothing to source; from then on a
     shape and a fact whose source opens in the browser, not in the app.
     Which one is read off this walk's own practice log, so the check holds
     whichever day of the walk it lands on. */
  const card = homeCard()?.querySelector('[data-el="home-fact"]');
  const src = card?.querySelector("a.at-homecardsrc");
  const doc = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
  const days = Object.entries((doc && doc.log) || {}).filter(([, n]) => Number(n) > 0).map(([d]) => d);
  const today = new Date();
  const todayKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;
  const want = !days.length ? "new" : days.some((d) => d !== todayKey) ? "learning" : "first";
  const fact = (card?.querySelector(".at-homecardfact")?.textContent || "").trim();
  check(`Home's card above Practice is the ${want === "learning" ? "fact, with its source opening outside the app" : "welcome, with nothing to source"}, and no title`,
    !!card && card.getAttribute("data-stage") === want && !card.querySelector(".at-homecardtitle") && !!fact &&
      !!card.querySelector("svg.at-homeart path") &&
      (want === "learning"
        ? !!src && src.getAttribute("target") === "_blank" && /^https:\/\//.test(src.getAttribute("href") || "")
        : !src && (want === "new" ? /^Welcome!/.test(fact) : /^Great start!/.test(fact))) &&
      !!((card.compareDocumentPosition(/** @type {Node} */ (practice)) || 0) & 4) &&
      /* The dumbbell arrives with the facts, on the second day (0.667). */
      !!homeCard()?.querySelector('[data-el="focused-training"]') === (want === "learning"),
    card ? `${card.getAttribute("data-stage")} · ${fact.slice(0, 100)} (log days: ${days.join(",") || "none"})` : "no card");
}
const wire = remoteDocs.get(realToken)?.data;
/* Sparse means one thing: no state written out for an exercise type that was
   never answered. Keys from an older schema — v2's mean/read/write — ride
   along untouched, because sync unions whatever keys either side has so that
   a device on one build never strips what a device on another still needs.
   That is deliberate, and the reason a retired type's state is left alone
   rather than filtered out of the document. */
const V2_KEYS = ["mean", "read", "write"];
const statesIn = (/** @type {any} */ i) => lead(i).s || {};
const typeStates = (/** @type {any} */ i) => Object.keys(statesIn(i)).filter((k) => !V2_KEYS.includes(k));
/* Answered, that is: a state is on the wire because something was written
   to it, never because a type exists. */
check("wire document is sparse and has no account", wire && !("account" in wire) && wire.items.every((/** @type {any} */ i) => typeStates(i).every((k) => (statesIn(i)[k].reps || 0) > 0)), wire ? wire.items.map((/** @type {any} */ i) => `${i.id}:${Object.keys(statesIn(i)).join("/") || "-"}`).join(" ") : "no wire doc");
check("the retired exercise is never written into the document", wire && wire.items.every((/** @type {any} */ i) => !("ar2tr" in statesIn(i))), wire ? wire.items.map((/** @type {any} */ i) => `${i.id}:${Object.keys(statesIn(i)).join("/") || "-"}`).join(" ") : "no wire doc");
check("clip sync uploaded nothing (no blob: URLs)", !calls.some((c) => c.startsWith("POST /api/sync?audio")));
check("clip sync did not fetch course recordings as a side effect", !calls.some((c) => c.includes("action=clip")), calls.filter((c) => c.includes("clip")).join(","));

/* ---- the manual session builder, now rendered through Screen ---- */

/** What a card's screen shows, its boxes' words included — a locked
    editor keeps the card's words in its boxes. */
/** @param {Element | null | undefined} el */
const cardSays = (el) => !el ? "" : (el.textContent || "") + " " +
  [...el.querySelectorAll("input, textarea")].map((i) => /** @type {any} */ (i).value || "").join(" ");
/** The card on screen, where one is open. */
const cardOnScreen = () => [...document.querySelectorAll(".at-screen.cardform")].pop() || null;
/* "All caught up" (0.833): a session whose cards are all Cleared or Learnt
   and none due asks before it starts. The walks that start one on cards
   kept that way to look at a question answer "Practise anyway". */
const pastCaughtUp = async () => {
  const caught = () => [...document.querySelectorAll('[role="dialog"]')].find((d) => /All caught up/.test(d.textContent || ""));
  /* Back as soon as the session or the question is up, so a walk keeps the
     timing it had. */
  for (let t = 0; t < 50 && !caught() && !document.querySelector(".at-instruction"); t++) await sleep(20);
  const dlg = caught();
  if (!dlg) return false;
  const anyway = [...dlg.querySelectorAll("button")].find((b) => /^Practise anyway$/.test((b.textContent || "").trim()));
  click(anyway || null);
  await sleep(300);
  return true;
};
/** @param {RegExp} re */
const clickNamed = (re) => {
  const b = buttonNamed(re);
  if (b) b.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
  return !!b;
};
/** @param {Element | null | undefined} el */
const click = (el) => el && el.dispatchEvent(new w.MouseEvent("click", { bubbles: true, cancelable: true }));
/** A list's Select (0.728): the first row of its three dots, or an icon of
   its own where the dots would hold nothing else. Done selecting is the
   cross that takes New's place while it lasts.
   @param {Element} root */
const startSelecting = async (root) => {
  const lone = root.querySelector(".at-listbar .at-selectbtn");
  if (lone) {
    click(lone);
    await sleep(200);
    return true;
  }
  const dots = root.querySelector(".at-listbar .at-morebtn");
  if (!dots) return false;
  click(dots);
  await sleep(150);
  const row = [...document.querySelectorAll(".at-moresheet .at-sheetact")]
    .find((b) => /^Select$/.test(((b.querySelector("b") || {}).textContent || "").trim()));
  if (!row) {
    click(document.querySelector('.at-moresheet [aria-label="Close"]'));
    await sleep(150);
    return false;
  }
  click(row);
  await sleep(200);
  return true;
};
/** @param {Element} root */
const stopSelecting = async (root) => {
  click(root.querySelector('.at-listbar [aria-label="Done selecting"]'));
  await sleep(200);
};
/* What the Actions panel offers for what is ticked, row by row, and
   pressing one of them: the foot bar's one button opens it (0.728). */
const actionRows = () => [...document.querySelectorAll(".at-actionsheet .at-sheetact")]
  .map((b) => ((b.querySelector("b") || {}).textContent || "").trim());
const openActions = async () => {
  click(document.querySelector(".at-bulkfloat .at-bulkgo"));
  await sleep(150);
  return !!document.querySelector(".at-actionsheet");
};
/** @param {RegExp} re */
const bulkAction = async (re) => {
  if (!document.querySelector(".at-actionsheet")) await openActions();
  const row = [...document.querySelectorAll(".at-actionsheet .at-sheetact")]
    .find((b) => re.test(((b.querySelector("b") || {}).textContent || "").trim()));
  click(row);
  await sleep(150);
  return !!row;
};
/* Every card has a name, asked first in "This card" and needed before it
   saves. A test about something else gives the card on screen one, where
   it has none yet, so that Save is refused only for what the test is
   about. */
const nameIt = async (v = "Test card") => {
  const screen = [...document.querySelectorAll(".at-screen.cardform")].pop();
  const field = screen && [...screen.querySelectorAll(".at-field")].find((f) =>
    /^Card name$/.test(((f.querySelector(".at-label") || {}).textContent || "").trim()));
  const box = /** @type {HTMLInputElement | null} */ (field ? field.querySelector("input") : null);
  if (!box || box.value.trim()) return;
  must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set?.call(box, v);
  box.dispatchEvent(new w.Event("input", { bubbles: true }));
  await sleep(120);
};
/* Out of the screen on top, as its back button does. A card being edited
   has a cross there instead, Cancel, which goes back to reading it — so
   out of one takes Cancel (and Discard, if asked) and then Back. */
const backOut = () => {
  const backs = () => [...document.querySelectorAll("button.at-back")];
  const top = backs().pop();
  if (!top) return;
  const screen = top.closest(".at-screen");
  click(top);
  if (top.getAttribute("aria-label") !== "Cancel") return;
  click(buttonNamed(/^Discard changes$/));
  const again = screen && screen.isConnected ? screen.querySelector("button.at-back") : null;
  if (again && again.getAttribute("aria-label") === "Back") click(again);
};
/* A space frame's buttons, its sections first. The sections used to head
   the frame; they are in the bar at the foot of the window now, outside
   it, so they are gathered from there and put back where they were. */
/** @param {Element} frame */
const frameButtons = (frame) =>
  [...document.querySelectorAll(".at-dock [role=tab]"), ...frame.querySelectorAll("button")];
/* The practice ticks are one list on the card's Exercises tab since
   0.482, a line per form and per table. Every tab stays drawn while
   another is shown, so a check reads them without going there; this
   goes there anyway, the way a teacher would. */
const openPractice = async () => {
  const tab = [...document.querySelectorAll(".at-cardtabs [role=tab]")]
    .find((t) => /^Exercises/i.test((t.textContent || "").trim()));
  if (tab) click(tab);
  await sleep(150);
};
/** The practice list's own rows, on the card on screen. */
const practiceRows = () => [...((cardOnScreen() || document).querySelectorAll(".at-practicerow:not(.head)"))];
/**
 * One tick in it: the row whose title matches, and its "on its own" or
 * its "in sentences".
 * @param {RegExp} title
 * @param {"own" | "lend"} which
 */
const practiceTick = (title, which) => {
  const row = practiceRows().find((r) => title.test(((r.querySelector(".at-practicetitle") || {}).textContent || "").trim()));
  const ticks = row ? [...row.querySelectorAll("input.at-practicetick")] : [];
  return /** @type {any} */ ((which === "own" ? ticks[0] : ticks[1]) || null);
};
/* Each form in a card's Forms section is folded under its name since
   0.356, unless something is written in it. The checks below write into
   forms the way a teacher does, by opening them first — so a fold that
   appears is opened as it appears, once, and a check about the folding
   itself turns this off while it looks. */
let openFormsAsDrawn = true;
const formFolds = () => [...document.querySelectorAll(".at-formfold")];
const openedFolds = new WeakSet();
new w.MutationObserver(() => {
  if (!openFormsAsDrawn) return;
  for (const b of formFolds()) {
    if (openedFolds.has(b)) continue;
    openedFolds.add(b);
    if (b.getAttribute("aria-expanded") === "false") click(b);
  }
}).observe(document.body, { childList: true, subtree: true });
/* A whole-card property is a toggle since 0.322: the group by its axis,
   the button by its value's name. */
const toggleGroup = (/** @type {string} */ axis) => /** @type {any} */ (
  document.querySelector(`.at-segmented[aria-label="${axis}"]`) || null);
const toggleNames = (/** @type {string} */ axis) =>
  [...(toggleGroup(axis) ? toggleGroup(axis).querySelectorAll("button") : [])].map((b) => (b.textContent || "").trim());
const toggleOn = (/** @type {string} */ axis) =>
  [...(toggleGroup(axis) ? toggleGroup(axis).querySelectorAll('button[aria-pressed="true"]') : [])]
    .map((b) => (b.textContent || "").trim()).join("");
const pickToggle = async (/** @type {string} */ axis, /** @type {string} */ value) => {
  click([...(toggleGroup(axis) ? toggleGroup(axis).querySelectorAll("button") : [])]
    .find((b) => (b.textContent || "").trim() === value));
  await sleep(200);
};
/* What a button is called out loud: its words, or where it is only an
   icon — the card screen's top line since 0.484 — its label. */
const spokenName = (/** @type {Element} */ b) =>
  (b.textContent || "").trim() ? (b.textContent || "") : (b.getAttribute("aria-label") || "");
/* The open card's own Edit, on its title line — not the Edit on a tile in
   the list behind it, which is an icon named the same. */
const cardEdit = () => /** @type {any} */ (
  (cardOnScreen() || document).querySelector('.at-fab[aria-label="Edit"]'));
/* Whether a button is off: disabled, or — the floating Edit and Save,
   which still take a tap so the screen can say why (0.520) — marked so. */
const isOff = (/** @type {any} */ b) => !!b && (b.disabled || b.getAttribute("aria-disabled") === "true");
/** @param {RegExp} re */
const buttonNamed = (re) =>
  /* A fold, a play button or a link is pressed to read and keeps working
     on a locked card, so it is a button by its role rather than its tag —
     see Pressable. */
  /** @type {HTMLButtonElement | undefined} */ ([...document.querySelectorAll('button, [role="button"].at-pressable')]
    .find((b) => re.test(spokenName(b))));
/* Weak spots, Build a session and the sessions kept are on Focused
   training, behind the dumbbell beside Start session (0.650). Opened from
   Home, and left by its own Back. */
const toTraining = async (/** @type {ParentNode} */ root = document) => {
  const b = root.querySelector('[data-el="focused-training"]');
  click(b);
  await sleep(250);
  return !!b;
};
const leaveTraining = async () => {
  const back = document.querySelector(".at-screen.training .at-back");
  click(back);
  await sleep(250);
  return !!back;
};

/* And "What it is", heading the Content tab — see the note further down. */
const kindBlock = () => /** @type {any} */ ([...document.querySelectorAll('.at-formblock[data-el="card-kind"]')].pop()
  || null);
/* Since 0.776 (the owner's 4a) it is answered fields, each a box with a
   padlock or a pencil; what the card is is read off the answers that say it
   ("Noun · animal"), and the word's property is the one that opens in
   place: open on a new card, shut on a saved one. */
const kindLineText = () => [...(kindBlock() || document).querySelectorAll('[data-el="kind-line"]')]
  .map((e) => (e.textContent || "").trim()).filter(Boolean).join(" · ");
const kindToggle = () => /** @type {any} */ (kindBlock() && kindBlock().querySelector('[data-el="grammar-toggle"]') || null);
/* Opens the word's property where it is shut, so what it asks can be read. */
const openKind = async () => {
  const t = kindToggle();
  if (t && t.getAttribute("aria-expanded") !== "true") {
    click(t);
    await sleep(150);
  }
};

/*
 * Play the matching grid, if that is what is up.
 *
 * Every other question on this screen is answered by typing into one box or
 * pressing one of a few buttons, and each walk below knew how to do both. A
 * grid is neither, and it cannot be given up on either — it has no input to
 * leave empty and its Check stays dead until every word has a meaning — so a
 * walk that met one simply stopped, and every check after it failed for
 * want of a screen rather than for anything wrong.
 *
 * Paired in the order the tiles happen to stand, so some come out right and
 * some wrong. That is deliberate: what these walks are about is that the
 * grid takes an answer and marks it, not that a test can read Arabic.
 *
 * Returns what it saw, so a walk that cares can check it, and false when
 * there was no grid to play.
 */
async function playGrid() {
  if (!document.querySelector('[data-el="answer-match"]')) return false;
  const words = () => [...document.querySelectorAll('[data-el="match-word"]')];
  const meanings = () => [...document.querySelectorAll('[data-el="match-meaning"]')];
  const seen = {
    words: words().length,
    meanings: meanings().length,
    /* What it put up, so a caller can say what was in it and not only how
       many: which words stand together is the exercise. */
    text: [...words(), ...meanings()].map((el) => (el.textContent || "").trim()).join(" · "),
    /* Each meaning on its own, to be told apart from the others: two tiles
       reading alike make a pairing nobody can get right. */
    meaningText: meanings().map((el) => (el.textContent || "").trim()),
    /* And how it is laid out: two columns, the language being learnt first.
       The stylesheet puts them side by side; this is the order they are
       written in, which is what decides which side each lands on. */
    columns: document.querySelectorAll('[data-el="answer-match"] .at-matchcol').length,
    firstColumn: (() => {
      const first = document.querySelector('[data-el="answer-match"] .at-matchcol');
      if (!first) return "none";
      const el = first.querySelector("[data-el]");
      return el && el.getAttribute("data-el") === "match-word" ? "words" : "meanings";
    })(),
    checkedEarly: false,
    marked: false,
    /* How many pairs were made meaning first. A grid is started from
       whichever column the learner is reading, so half the pairs below are
       made the other way round, and this is what says they took. */
    fromRight: 0,
    learnMore: false,
  };
  const early = document.querySelector('[data-el="check-button"]');
  seen.checkedEarly = !!early && /** @type {HTMLButtonElement} */ (early).disabled;
  for (let k = 0; k < seen.words; k++) {
    /* Every other pair begun from the meanings side, which is the same
       pairing made by the other gesture: tap the meaning, then its word. */
    const rightFirst = k % 2 === 1;
    click(rightFirst ? meanings()[k] : words()[k]);
    await sleep(25);
    click(rightFirst ? words()[k] : meanings()[k]);
    await sleep(25);
    if (rightFirst && words()[k].classList.contains("paired")) seen.fromRight += 1;
  }
  click(document.querySelector('[data-el="check-button"]'));
  await sleep(250);
  seen.marked =
    !!document.querySelector('[data-el="verdict"]') &&
    document.querySelectorAll(".at-matchtile.right, .at-matchtile.wrong").length > 0;
  /* Whatever Learn more said under a grid was about its first word alone,
     so there is none. */
  seen.learnMore = !!document.querySelector('[data-el="also-heading"]');
  return seen;
}

/*
 * The on-screen keys button, checked wherever a question asking for the
 * script turns up.
 *
 * It used to be a labelled button in the flow under the answer box and is
 * now an icon in the field's corner. Which question it is met on is not
 * this walk's business — only two of the seeded cards have climbed far
 * enough to be asked for the script at all — so it is a function called
 * from whichever walk meets one first, and it runs once.
 *
 */
/** @param {Element} field  The script input on screen. */
async function checkKeys(field) {
  const wrap = field.parentElement;
  if (!wrap) return false;
  check("the answer field carries the keys button in its corner",
    wrap.classList.contains("at-inputwrap") && !!wrap.querySelector(".at-keybtn"),
    wrap.className);
  /* Which side it takes is settled by this class, not by the stylesheet
     guessing: the seeded course is Arabic, so it is the left. */
  check("and the wrapper says which end of the line that is",
    wrap.classList.contains("rtl"), wrap.className);
  check("and nothing is left of the labelled button under the box",
    !document.querySelector(".at-kbtoggle") && !/Show on-screen keys/.test(document.body.textContent || ""));

  /* It says what it is and whether it is on, which is all a button with
     no words on it has to go on. */
  const keys = must(wrap.querySelector(".at-keybtn"), "the keys button in the answer field");
  check("the icon-only button is named for a screen reader",
    keys.getAttribute("aria-label") === "On-screen keys" && keys.getAttribute("aria-pressed") !== null,
    `${keys.getAttribute("aria-label")} / pressed=${keys.getAttribute("aria-pressed")}`);

  const wasOpen = !!document.querySelector(".at-kb");
  click(keys);
  await sleep(120);
  check("and it opens and closes the keys",
    !!document.querySelector(".at-kb") !== wasOpen,
    `was ${wasOpen ? "open" : "shut"}, now ${document.querySelector(".at-kb") ? "open" : "shut"}`);
  check("the button shows which it is",
    must(wrap.querySelector(".at-keybtn"), "the keys button").getAttribute("aria-pressed") === String(!wasOpen));
  click(wrap.querySelector(".at-keybtn"));
  await sleep(120);
  return true;
}

/**
 * A button by its label, described whether or not it is there.
 *
 * The walk below asks three things of the same button — that it exists,
 * whether it is disabled, and what it says — and asked each separately,
 * which re-read the DOM between them and left every use to cope with a
 * miss again. Read once, said three ways.
 * @param {RegExp} re
 */
const buttonState = (re) => {
  const b = buttonNamed(re);
  return { there: !!b, disabled: !!b && b.disabled, label: (b && b.textContent) || "" };
};

/* The Build a session screen's pickers, which are the card editor's: the
   mode is chosen as a card's subtype is, from a sheet of radios, and the
   decks as a card's decks are, from a sheet of rows. */
const sessionMode = async (/** @type {RegExp} */ want) => {
  click([...document.querySelectorAll("button")].find((b) =>
    /^(Mode\. Not set\. Choose one\.|Change the mode)$/.test(b.getAttribute("aria-label") || "")));
  await sleep(80);
  const row = [...document.querySelectorAll('[role="radiogroup"][aria-label="Mode"] .at-tickrow')]
    .find((r) => want.test(r.textContent || ""));
  click(row ? row.querySelector("input") : null);
  await sleep(80);
  return !!row;
};
const sessionModule = async (/** @type {RegExp} */ want) => {
  clickNamed(/^(Choose modules|Another module)$/);
  await sleep(80);
  const sheet = document.querySelector('[role="dialog"][aria-label="Modules"]');
  const row = sheet ? [...sheet.querySelectorAll(".at-deckpick")].find((b) => want.test(b.textContent || "")) : null;
  click(row);
  await sleep(60);
  click(sheet ? sheet.querySelector('[aria-label="Close"]') : null);
  await sleep(60);
  return !!row;
};
/* What the screen shows as chosen: the mode's shut row, and the pills. */
const sessionModeSaid = () =>
  ((document.querySelector(".at-screen.cardform .at-shutrow .at-shutname") || {}).textContent || "").trim();
const sessionPills = () => [...document.querySelectorAll(".at-screen.cardform .at-deckpill")].map((p) => (p.textContent || "").trim());

await toTraining();
check("the manual session builder opens", clickNamed(/Build a session|Choose what to practice|Pick cards/) || true);
await sleep(300);
if (/Build a session/.test(document.body.textContent)) {
  check("session builder rendered in a Screen with its footer", !!document.querySelector(".at-screenfoot, .at-screenhead"));

  /* One screen, laid out as the card editor is: Mode, Cards, Length and
     keeping it, each a section with the editor's heading and the line
     under it. */
  const heads = [...document.querySelectorAll(".at-screen.cardform .at-formblock > .at-formhead > .at-formnum")]
    .map((h) => h.textContent);
  check("the builder is one screen, sectioned like the card editor",
    heads.join("|") === "Mode|Cards|Length|Save for later" &&
      document.querySelectorAll(".at-formblock > .at-formhead > .at-formrole").length === 4,
    heads.join("|"));
  check("and nothing on it is a step to go through", !buttonNamed(/^Next$/));

  /* Nothing is chosen for you. Every step of this used to open with an
     answer already lit — Ultimate on the first screen, twenty questions on
     the last — which reads as a decision made rather than one to make, and
     Ultimate is the longest session on offer to hand somebody by default. */
  check("the mode is asked as a card's subtype is, and not answered for you",
    [...document.querySelectorAll(".at-choosebtn")].some((b) => b.getAttribute("aria-label") === "Mode. Not set. Choose one.") &&
      !sessionModeSaid(), sessionModeSaid() || "(none)");
  check("no deck or card is chosen for you either", !sessionPills().length, sessionPills().join("|"));
  /* Length opens on 20 questions: unlike the mode, a length is taken as
     offered more often than not. */
  const lit = () => [...document.querySelectorAll(".at-lengthgroup .on, .at-lengthgroup [aria-checked=true], .at-lengthgroup [aria-selected=true]")]
    .map((e) => (e.textContent || "").trim());
  check("the length opens on 20 questions", lit().join(",") === "20", lit().join(","));
  /* The one button is in the top bar, on the right, and says Start. Tapped
     while something is missing, it starts nothing, and only the sections
     still unfilled say what they want — nothing is said before the tap. */
  const startBtn = () => buttonNamed(/^Start$/);
  const off = () => startBtn()?.getAttribute("aria-disabled") === "true";
  const wants = () => [...document.querySelectorAll(".at-screen.cardform .at-formneed.unmet")].map((p) => p.textContent).join("|");
  check("the way on is a Start button in the top bar", !!startBtn()?.closest(".at-screenhead"),
    startBtn() ? "elsewhere" : "no button");
  check("and you cannot start until you choose", off());
  check("but nothing is said to be missing before you try", !wants(), wants());
  click(startBtn());
  await sleep(80);
  check("tapping it says what is missing, and only that",
    wants() === "Choose a mode.|Choose at least one module or card.", wants());
  check("and starts nothing", !document.querySelector(".at-instruction"));

  check("a mode is chosen from the subtype's kind of sheet", await sessionMode(/Regular/));
  check("and reads as chosen", /Regular/.test(sessionModeSaid()), sessionModeSaid());
  check("and its line goes", wants() === "Choose at least one module or card.", wants());

  /* Introductions rather than Everything: the walks further down need the
     climbed cards untouched, and a hand-built session asks a card every
     exercise it has open whether it is due or not — so the one deck none
     of them is in is the one to practise here. */
  check("a deck is chosen from the sheet a card's decks are chosen in", await sessionModule(/Introductions/));
  check("and stands as a pill", sessionPills().some((p) => /Introductions/.test(p)), sessionPills().join("|"));
  check("so nothing is wanted any more", !off() && !wants(), wants());

  /* "All cards" heads the Cards section, above Decks. Ticked, both
     pickers stand idle and the session is every card; the deck already
     chosen stays shown, and comes back when the box is unticked. */
  {
    const cardsBlock = [...document.querySelectorAll(".at-screen.cardform .at-formblock")]
      .find((b) => b.querySelector(".at-formnum")?.textContent === "Cards");
    const allBox = () => [...(cardsBlock?.querySelectorAll(".at-tickrow") || [])]
      .find((r) => /All cards/.test(r.textContent || ""))?.querySelector("input");
    const firstInBlock = cardsBlock?.querySelector(".at-tickrow, .at-field, .at-chooser");
    check("an All cards box heads the Cards section, above Decks",
      !!allBox() && !!firstInBlock?.closest(".at-tickrow") && !allBox()?.checked);
    const pickerOff = () => /** @type {HTMLButtonElement[]} */ ([...(cardsBlock?.querySelectorAll(".at-deckadd") || [])]);
    const before = sessionPills().join("|");
    click(allBox());
    await sleep(80);
    check("ticked, Choose decks and Choose cards both go inactive",
      pickerOff().length === 2 && pickerOff().every((b) => b.disabled) &&
        cardsBlock?.querySelectorAll(".at-chooser.deckwrap.off").length === 2,
      pickerOff().map((b) => `${b.textContent}:${b.disabled}`).join("|"));
    check("and the deck chosen before stays shown, greyed", sessionPills().join("|") === before, sessionPills().join("|"));
    check("and the session is still ready to start", !off() && !wants(), wants());
    click(allBox());
    await sleep(80);
    check("unticked, the pickers come back as they were",
      pickerOff().every((b) => !b.disabled) && sessionPills().join("|") === before && !allBox()?.checked,
      sessionPills().join("|"));
  }

  click([...document.querySelectorAll(".at-lengthgroup button")].find((b) => (b.textContent || "").trim() === "10"));
  await sleep(80);
  check("a length can still be changed", lit().join(",") === "10", lit().join(","));

  /* Keeping it: a box to tick, and the name asked only once it is. There
     is no Save of its own — it is kept as it starts. */
  const keepBox = () => [...document.querySelectorAll(".at-formblock")]
    .find((d) => /^Save for later$/.test(((d.querySelector(".at-formnum") || {}).textContent || "").trim()));
  check("the screen offers to keep the session, without asking its name yet",
    !!keepBox() && !keepBox()?.querySelector("input.at-input"),
    (keepBox() || { textContent: "(no block)" }).textContent?.slice(0, 90));
  click(keepBox()?.querySelector('input[type="checkbox"]'));
  await sleep(80);
  const nameBox = keepBox()?.querySelector("input.at-input");
  check("ticking it asks what to call it", !!nameBox);
  if (nameBox) {
    /* Named, because a list of "Regular · 6 cards" tells nobody which was
       which. */
    const setInput = must(
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
      "the input's value descriptor"
    ).set;
    must(setInput, "the input's value setter").call(nameBox, "Thursday's verbs");
    nameBox.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(60);
  }

  /* The whole point of the walk: it still builds. Two new blocking
     conditions are two new ways to wedge the builder shut. */
  clickNamed(/^Start$/);
  await sleep(400);
  check("a hand-built session actually starts", !!document.querySelector(".at-instruction"),
    document.body.textContent.slice(0, 120));

  /* Everything below reads a question that is typed into: the names on
     its parts, the hint, the answer screen under it. Most of a session is
     not one — the first two levels of the ladder are answered by tapping —
     so walk forward until one comes up.

     Short, and deliberately: every step of it gives a card up, and the
     walks after this one need a deck that is still due. A card met for
     the first time is asked what it means, in writing, which is the
     second exercise on the bottom level — so this is a step or two, not
     a session. */
  let typedField = null;
  /* And each of those steps is a miss, which puts its question back on the
     end of the queue: the count at the top is not to move for it. */
  const countNow = () => ((document.querySelector('[data-el="session-count"]') || {}).textContent || "").trim();
  let countHeld = null;
  for (let i = 0; i < 12 && !typedField; i++) {
    typedField = document.querySelector('[data-el="answer-input"]');
    if (typedField) break;
    const before = countNow();
    /* A grid has no "I don't know": it is paired and checked instead. */
    const grid = !!document.querySelector('[data-el="answer-match"]');
    if (grid) await playGrid();
    else click(buttonNamed(/^I don't know$/));
    await sleep(150);
    click(buttonNamed(/Continue|Next/));
    await sleep(250);
    if (!grid && countHeld === null && /^\d+ \/ \d+$/.test(before) && document.querySelector(".at-instruction")) {
      countHeld = `${before} → ${countNow()}`;
      check("a wrong answer leaves the count at the top as it was", countNow() === before, countHeld);
    }
  }
  check("a question that is typed into was reached", !!typedField,
    (document.body.textContent || "").slice(0, 90));

  /* Enter does not check an answer: only the button does. A learner's
     finger on the keyboard's bottom row sent half-typed answers off. */
  if (typedField) {
    const win = /** @type {any} */ (document.defaultView);
    const setValue = (/** @type {string} */ v) => {
      const setter = must(Object.getOwnPropertyDescriptor(win.HTMLInputElement.prototype, "value"), "the value descriptor").set;
      must(setter, "the value setter").call(typedField, v);
      typedField.dispatchEvent(new win.Event("input", { bubbles: true }));
    };
    setValue("half");
    await sleep(50);
    typedField.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
    await sleep(150);
    check("pressing Enter in the answer box does not check the answer",
      !document.querySelector('[data-el="verdict"]'),
      ((document.querySelector('[data-el="verdict"]') || {}).textContent || "").trim());
    setValue("");
    await sleep(50);
    /* A word is answered in letters, so the phone's keyboard is the whole
       of it, not the number pad a figure gets. */
    check("an answer in words leaves the phone its letters",
      typedField.getAttribute("inputmode") !== "numeric",
      String(typedField.getAttribute("inputmode")));
  }

  /* Names on the parts of a question and an answer. They are how a change
     gets asked for — "make question-prompt bigger" — so the thing worth
     testing is that they are there, that they mean one element each, and
     that the gap above the answer box is real rather than a class React
     threw away. */
  {
    const named = () =>
      [...document.querySelectorAll(".at-exercise [data-el]")].map((e) => e.getAttribute("data-el"));

    const asking = named();
    for (const want of ["question-instruction", "question-prompt", "answer-box", "answer-input", "check-button", "dont-know-button"]) {
      check(`the question names ${want}`, asking.includes(want), asking.join(" "));
    }

    /* One name, one element — except the minimal pairs, which are a list
       and are named as one. */
    const dupes = asking.filter((n, i) => n !== "minimal-pair" && asking.indexOf(n) !== i);
    check("each name means exactly one thing", dupes.length === 0, dupes.join(", "));

    /* A block comment written without braces in a JSX children position is
       not a comment — it is text, and it renders. Nothing else here would
       have caught it: every name was present and every class was right,
       and the card simply had a paragraph of source code across the top. */
    const card = must(document.querySelector(".at-exercise"), "the exercise card");
    check("no source comment leaked into the card",
      !/\/\*|\*\/|data-el name/.test(card.textContent || ""),
      (card.textContent || "").slice(0, 100));

    /* The gap that a duplicated className attribute used to swallow. */
    const box = document.querySelector('[data-el="answer-box"]');
    check("the answer box keeps the gap above it",
      box && box.classList.contains("at-mt4"), box ? box.className : "no answer box");

    /* And the hint button says which field it reveals, in the language's
       own word for it. */
    /* Icon-only now, and sitting in the row with "I don't know" — so what
       it is called lives in its accessible name rather than in its text,
       and that is the thing worth holding to. */
    const hint = document.querySelector(".at-hintbtn");
    check("the hint button names the field it shows",
      !hint || /Show transliteration|Show meaning/.test(hint.getAttribute("aria-label") || ""),
      hint ? `aria-label=${hint.getAttribute("aria-label")} text=${JSON.stringify(hint.textContent)}` : "no hint on this exercise");
    check("and it carries no words of its own",
      !hint || !hint.textContent.trim(), hint ? JSON.stringify(hint.textContent) : "");
    check("it stands with the other ways out of the question",
      !hint || !!hint.closest(".at-row"),
      hint ? (hint.parentElement || {}).className : "");

    /* A revealed hint goes through one wrapper whichever field it came
       from, which is what lets a meaning and a transliteration be set at
       the same size. jsdom has no stylesheet, so the structure is what can
       be checked here; the sizes are measured in the browser. */
    if (hint) {
      click(hint);
      await sleep(150);
      const val = document.querySelector('[data-el="hint-value"]');
      check("the revealed hint sits in the one slot that sizes it",
        !!val && val.classList.contains("at-hintvalue") && !!val.firstElementChild,
        val ? val.className : "no hint value");
      check("and the value inside it is named too",
        !!val && !!val.firstElementChild &&
          val.firstElementChild.getAttribute("data-el") === "hint-value-text",
        val && val.firstElementChild ? val.firstElementChild.outerHTML.slice(0, 60) : "");
    }

    /* Now answer it, so the second half of the card can be looked at. */
    const countBefore = countNow();
    click(buttonNamed(/^I don't know$/));
    await sleep(250);
    const answered = named();
    for (const want of ["verdict", "answer-value", "continue-button", "flag-button"]) {
      check(`the answer names ${want}`, answered.includes(want), answered.join(" "));
    }
    const dupes2 = answered.filter((n, i) => n !== "related-word" && answered.indexOf(n) !== i);
    check("and each of those means one thing too", dupes2.length === 0, dupes2.join(", "));

    /* The extras are folded behind a "Learn more" toggle (0.678): closed
       on every new answer, open on a tap, closed again on a second. */
    const moreHead = document.querySelector('[data-el="also-heading"]');
    check("what is not the answer is behind Learn more",
      !!moreHead && /^Learn more$/.test(moreHead.textContent.trim()), moreHead ? moreHead.textContent : "no heading");
    check("and Learn more is a button with a chevron, closed to begin with",
      !!moreHead && moreHead.tagName === "BUTTON" && !!moreHead.querySelector("svg") &&
        moreHead.getAttribute("aria-expanded") === "false" && !document.querySelector('[data-el="also"]'),
      moreHead ? moreHead.outerHTML : "");
    click(moreHead);
    await sleep(40);
    check("and a tap opens the box",
      !!document.querySelector('[data-el="also"]') && !!moreHead && moreHead.getAttribute("aria-expanded") === "true",
      "the box is still closed");
    click(moreHead);
    await sleep(40);
    check("and a second tap folds it away", !document.querySelector('[data-el="also"]'), "the box is still open");
    click(moreHead);
    await sleep(40);

    /* Everything that is not the answer, in one box. The members are each
       conditional, so what matters is that whichever turned up are inside
       it and in the order they are meant to read in. */
    const alsoBox = document.querySelector('[data-el="also"]');
    check("what is not the answer is gathered into a box",
      !!alsoBox && alsoBox.classList.contains("at-alsobox") && !!alsoBox.closest(".at-exercise"),
      alsoBox ? alsoBox.className : "no box");
    /* The short blocks sit two to a row, so a row is looked through to the
       blocks it holds. */
    const rowsIn = alsoBox ? [...alsoBox.children] : [];
    const inBox = rowsIn
      .flatMap((e) => (e.getAttribute("data-el") === "also-row" ? [...e.children] : [e]))
      .map((e) => e.getAttribute("data-el"));
    check("a row holds one or two of the short blocks, never the phrase",
      rowsIn.filter((e) => e.getAttribute("data-el") === "also-row").every((r) =>
        r.children.length >= 1 && r.children.length <= 2 &&
        [...r.children].every((c) => c.getAttribute("data-el") !== "also-context")),
      rowsIn.map((e) => e.getAttribute("data-el")).join(" "));
    /* A block alone on its row sits in the middle of it, not the left half. */
    const lone = rowsIn.filter((e) => e.getAttribute("data-el") === "also-row" && e.children.length === 1);
    check("a block alone on its row is centred in it",
      lone.every((r) => {
        const a = r.getBoundingClientRect(), b = r.children[0].getBoundingClientRect();
        return Math.abs((b.left - a.left) - (a.right - b.right)) <= 2;
      }),
      lone.map((r) => r.children[0].getAttribute("data-el")).join(" "));
    check("and every short block sits in a row, the related words included",
      rowsIn.every((e) => ["also-row", "also-context"].includes(e.getAttribute("data-el") || "")),
      rowsIn.map((e) => e.getAttribute("data-el")).join(" "));
    const hintRow = alsoBox && alsoBox.querySelector('[data-el="also-hint"]');
    const audioRow = alsoBox && alsoBox.querySelector('[data-el="also-audio"]');
    check("how it's pronounced and how it sounds share a row",
      !hintRow || !audioRow || hintRow.parentElement === audioRow.parentElement, "");
    const FAMILY = ["also-context", "also-script", "also-hint", "also-figures", "also-audio", "related-words"];
    check("and everything in it is one of the blocks that were loose on the page",
      inBox.length > 0 && inBox.every((n) => FAMILY.includes(n || "")), inBox.join(" ") || "empty");
    /* It used to sit three blocks below its own siblings, under the notes. */
    const shortIn = inBox.filter((n) => n !== "also-context");
    const heard = shortIn.indexOf("also-audio");
    check("how it sounds sits with its siblings, not below the notes",
      heard === -1 || heard === shortIn.length - 1 || shortIn.indexOf("related-words") > heard,
      inBox.join(" "));
    /* The phrase it turned up in closes the box, under the short blocks. */
    check("where it turned up is the last thing in the box",
      !inBox.includes("also-context") || inBox[inBox.length - 1] === "also-context",
      inBox.join(" "));
    check("the box holds only what it was given, never an empty shell",
      !alsoBox || alsoBox.children.length > 0, String(alsoBox && alsoBox.children.length));
    /* The notes are about the answer, not about learning more, so they
       stay outside it. */
    check("the card's own notes stay outside the box",
      !alsoBox || !inBox.includes("card-note"), inBox.join(" "));

    /* The way on sits where the hint, the nudge and the check sat: same
       bar, same place on the screen, so a long answer can never push it
       out of reach. */
    const cont = document.querySelector('[data-el="continue-button"]');
    const contBar = cont && cont.parentElement;
    check("continue is in the bar pinned to the foot of the screen",
      !!contBar && contBar.classList.contains("at-answerbar"),
      contBar ? contBar.className : "no continue button");
    check("and it is the only thing in it, so it takes the whole width",
      !!contBar && contBar.children.length === 1,
      contBar ? String(contBar.children.length) : "");

    /* Flagging is pinned with it, one step above. It used to trail below
       the answer, so on a long one you had to scroll to reach the button
       that says "this question is wrong" — the moment you least want to go
       looking. Above the bar rather than in it: it is not the way on. */
    const foot = cont && cont.closest(".at-foot");
    const flag = document.querySelector('[data-el="flag-button"]');
    check("the flag is pinned to the foot with continue",
      !!foot && !!flag && foot.contains(flag), foot ? foot.className : "no foot");
    check("and it sits above the bar, not inside it",
      !!flag && !!flag.closest(".at-footextra") && !flag.closest(".at-answerbar"),
      flag && flag.parentElement ? flag.parentElement.className : "no flag");
    check("the bar is the last thing in the foot, so the flag is above it",
      !!foot && !!foot.lastElementChild && foot.lastElementChild.classList.contains("at-answerbar"),
      foot ? [...foot.children].map((c) => c.className).join(" | ") : "");

    /* What can be wrong, as cards rather than as a list of labels: a title
       saying what it is and a line saying when to pick it. The labels alone
       left two of the four to be guessed at, and a guessed flag is worse
       than none — it is a report that sends whoever reads it to the wrong
       thing. */
    click(flag);
    await sleep(80);
    const menu = document.querySelector('[data-el="flag-menu"]');
    const opts = menu ? [...menu.querySelectorAll(".at-flagopt")] : [];
    check("the flag button opens the menu, and says that it has",
      !!menu && !!flag && flag.getAttribute("aria-expanded") === "true",
      menu && flag ? String(flag.getAttribute("aria-expanded")) : "no menu");
    /* A screen of its own, not a panel over the foot: the whole window,
       with the way back where every other screen keeps it. */
    const flagScreen = menu && menu.closest(".at-screen");
    check("and it is a full screen, not a sheet over the bar",
      !!flagScreen && !(menu && menu.closest(".at-foot")),
      menu && menu.parentElement ? menu.parentElement.className : "no menu");
    check("it offers the four things a learner can say, too easy third, something else fourth", opts.length === 4 &&
      /too easy/.test(opts[2].textContent || "") && /Something else/.test(opts[3].textContent || ""),
      opts.map((o) => (o.querySelector(".at-flagopt-title") || {}).textContent).join(" | "));
    check("and says what too easy does",
      /graduate this card to the next level/.test((opts[2] && opts[2].textContent) || ""),
      (opts[2] && opts[2].textContent) || "(no third option)");

    check("each is a card: what it is, and when to pick it",
      opts.length > 0 && opts.every((o) =>
        o.querySelector(".at-flagopt-title") && o.querySelector(".at-flagopt-what")),
      opts.map((o) => o.innerHTML.slice(0, 40)).join(" | "));
    check("and the screen says what it is",
      /Flag a problem/.test(
        ((flagScreen && flagScreen.querySelector(".at-screenhead h2")) || {}).textContent || ""),
      (flagScreen && flagScreen.textContent || "").slice(0, 40));

    /* One box for all four, there from the start and belonging to none of
       them: whichever is picked, there may be more to say. */
    const noteBox = document.querySelector('[data-el="flag-note"]');
    const noteInput = document.querySelector('[data-el="flag-note-input"]');
    const noteNeed = () => ((document.querySelector('[data-el="flag-note-need"]') || {}).textContent || "");
    check("Tell us what happened is its own box, under all four options",
      !!noteBox && !!noteInput && !!menu && menu.contains(noteBox) &&
        !opts.some((o) => o.contains(noteBox)) &&
        /Tell us what happened/.test(noteBox.textContent || ""),
      noteBox ? (noteBox.textContent || "").slice(0, 60) : "no note box");
    check("and Send is on screen from the start",
      !!buttonNamed(/^Send$/),
      [...(flagScreen ? flagScreen.querySelectorAll("button") : [])].map((b) => b.textContent).join(" | "));
    check("Send waits for one of them to be picked",
      buttonState(/^Send$/).disabled, String(buttonState(/^Send$/).disabled));

    /* On every option but the last the box is optional. */
    click(opts[1]);
    await sleep(60);
    check("on any other option the box is optional, and Send is ready without it",
      /Optional/.test(noteNeed()) && !buttonState(/^Send$/).disabled,
      `${noteNeed()} disabled=${buttonState(/^Send$/).disabled}`);

    /* Picking is now picking: nothing leaves the device until Send. */
    const somethingElse = opts.find((o) => /Something else/.test(o.textContent));
    click(somethingElse);
    await sleep(80);
    check("picking Something else says so rather than sending",
      !!somethingElse && somethingElse.getAttribute("aria-pressed") === "true" &&
        !calls.some((c) => c.includes("report-flag")),
      somethingElse ? String(somethingElse.getAttribute("aria-pressed")) : "no option");
    check("and it waits, because it is the one that has to be said in words",
      buttonState(/^Send$/).disabled && /Required/.test(noteNeed()),
      `${noteNeed()} disabled=${buttonState(/^Send$/).disabled}`);

    /* jsdom's value setter is the React-controlled one, so the change has
       to be made the way a keystroke makes it. */
    const setValue = must(
      Object.getOwnPropertyDescriptor(w.HTMLTextAreaElement.prototype, "value"),
      "the textarea's value descriptor"
    ).set;
    must(setValue, "the textarea's value setter")
      .call(must(noteInput, "the flag note box"), "the recording plays a different word");
    must(noteInput, "the flag note box").dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(60);
    check("typing enables it", !buttonState(/^Send$/).disabled);
    clickNamed(/^Send$/);
    await sleep(120);
    check("sending reports it to the server",
      calls.some((c) => c.includes("report-flag")), calls.slice(-3).join(", "));
    /* What is sent has to be readable at the other end months later, by an
       administrator who never saw the card: the typed words, the question
       itself, and a language named by its id rather than by handing over
       the whole pack. */
    const sentFlag = reported[reported.length - 1] || {};
    check("what it sends carries the person's own words",
      sentFlag.kind === "other" && sentFlag.note === "the recording plays a different word",
      JSON.stringify(sentFlag).slice(0, 120));
    check("and the question, with the language named as an id",
      typeof sentFlag.language === "string" && /^[a-z]{2}-[A-Z]{2}$/.test(sentFlag.language) &&
        !!sentFlag.cardId && !!sentFlag.exercise && !!sentFlag.prompt,
      JSON.stringify(sentFlag).slice(0, 200));
    /* The card named the way the server names it, not the way this device
       does. Course material arrives as items called srv<cardId>, and a
       report carrying that id points at a card nobody can open — which is
       what it did for a release: every one of them read on screen as a
       card the site had never held. */
    check("the card is named by its id on the server, not this device's",
      typeof sentFlag.cardId === "string" && !/^srv/.test(sentFlag.cardId),
      String(sentFlag.cardId));
    /* And the half of the report the learner cannot be expected to write
       out: what they put, what the app made of it, and which build they
       were on. All three are gathered from screen state at the moment the
       menu is used, so nothing but a walk like this one can tell whether
       they are actually being read — a unit test would be asserting
       against its own fixture. */
    check("it carries what the app made of the answer, and which build they were on",
      ["right", "near", "wrong", "shown", "skipped", "unanswered"].includes(sentFlag.verdict) &&
        /^\S+ \(\S+\)$/.test(String(sentFlag.release || "")),
      `verdict=${sentFlag.verdict} release=${sentFlag.release}`);
    /* A flag raised on the question rather than on the verdict is the
       ordinary way to report an unanswerable one, and it must not read as
       an answer of nothing. */
    check("a question flagged before it was answered says so, rather than reading as wrong",
      sentFlag.verdict !== "wrong" || typeof sentFlag.answer === "string",
      `verdict=${sentFlag.verdict} answer=${JSON.stringify(sentFlag.answer)}`);
    /* Where the card came from. This one is a course card, so it has a
       deck behind it; a card the learner made would send neither. */
    check("and where the card reached them from",
      !!sentFlag.deckId && !!sentFlag.courseId,
      `course=${sentFlag.courseId} deck=${sentFlag.deckId}`);
    const flagBtn = document.querySelector('[data-el="flag-button"]');
    check("the menu closes and the button says so",
      !document.querySelector('[data-el="flag-menu"]') &&
        /Flagged/.test((flagBtn && flagBtn.textContent) || ""),
      (flagBtn && flagBtn.textContent) || "no flag button");

    /* ---- too easy: one level up, on the spot ----
       Not a report: nothing is posted, and the form that was asked has
       every exercise on its level counted as learnt before the menu has
       closed. After the report above, on the same question: the two are
       different things and a learner may do both. */
    {
      click(document.querySelector('[data-el="flag-button"]'));
      await sleep(80);
      const easyOpt = [...document.querySelectorAll('[data-el="flag-menu"] .at-flagopt')]
        .find((o) => /too easy/.test(o.textContent || ""));
      const before = calls.filter((c) => c.includes("report-flag")).length;
      click(easyOpt);
      await sleep(60);
      clickNamed(/^Send$/);
      await sleep(800);
      check("too easy is not sent anywhere",
        calls.filter((c) => c.includes("report-flag")).length === before, calls.slice(-2).join(", "));
      check("and says what it did",
        /Moved up a level|Already at the top/.test(document.body.textContent || ""),
        ((document.querySelector(".at-snack") || {}).textContent || "").trim() || "(nothing said)");
      const doc = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
      /* Which keys were written just now, per form. */
      const freshOf = (/** @type {any} */ f) =>
        Object.entries(f.s || {}).filter(
          ([, st]) => /** @type {any} */ (st).phase === "review" &&
            Date.now() - (/** @type {any} */ (st).updated || 0) < 10000,
        );
      const lifted = (doc.items || [])
        .flatMap((/** @type {any} */ i) => [...(i.forms || []), ...(i.lines || [])])
        .filter((/** @type {any} */ f) => {
          const fresh = freshOf(f);
          /* One stamp: the whole level goes up in a single write, which is
             what says it was the lift and not a graded answer. */
          return fresh.length >= 1 &&
            new Set(fresh.map(([, st]) => /** @type {any} */ (st).updated)).size === 1;
        });
      const keys = lifted[0] ? freshOf(lifted[0]).map(([k]) => k) : [];
      check("the form that was asked has its level counted as learnt, in one stamp",
        lifted.length === 1,
        `${lifted.length} forms lifted: ${keys.join(",")}`);
      /*
       * And only for exercises the card can actually be asked.
       *
       * This walk flags a sentence card — "اسمي {{friend}}" — and a card
       * whose words change is never asked to be told apart from others:
       * there is nothing stable to put beside it, so `ar2pick` and the
       * grid are not on its ladder at all. The lift used to read that
       * ladder off the question instead of off the card, and a question
       * has had its blanks filled in by the time anybody sees it — so the
       * filled copy looked like an ordinary phrase, claimed every
       * exercise, and the lift wrote a review state for one the card can
       * never be dealt while leaving the level it was really on shut.
       *
       * Named rather than derived because deriving it would be
       * re-implementing which exercises a card supports, which is the
       * thing under test. The rule itself is asserted directly in
       * tests/cards.test.mjs.
       */
      check("and writes nothing for an exercise a card with a blank cannot be asked",
        !keys.includes("ar2pick") && !keys.includes("match") && !keys.includes("en2pick"),
        keys.join(",") || "(nothing written)");
      const flagBtnEasy = document.querySelector('[data-el="flag-button"]');
      check("and the menu closes",
        !document.querySelector('[data-el="flag-menu"]') && /Flagged/.test((flagBtnEasy && flagBtnEasy.textContent) || ""),
        (flagBtnEasy && flagBtnEasy.textContent) || "no flag button");
    }

    /* The naming scheme, kept honest. A -label or a -text is the second or
       third name of a block, so the block itself has to exist and has to be
       the thing wrapping them — otherwise there is no name for "move the
       whole 'this is how it's pronounced' section", which is exactly the
       kind of thing this vocabulary is for. Three blocks had labels and
       values and no name of their own until this test was written. */
    const inCard = [...document.querySelectorAll(".at-exercise [data-el]")];
    const all = new Set(inCard.map((e) => e.getAttribute("data-el")));
    const orphans = [];
    for (const el of inCard) {
      const n = el.getAttribute("data-el") || "";
      const m = /^(.*)-(label|text)$/.exec(n);
      if (!m) continue;
      const block = document.querySelector(`[data-el="${m[1]}"]`);
      if (!block) orphans.push(`${n} has no ${m[1]}`);
      else if (!block.contains(el)) orphans.push(`${n} is not inside ${m[1]}`);
    }
    check("every -label and -text sits inside a block of the same name",
      orphans.length === 0, orphans.join("; "));
    /* Which extras a card has depends on which exercise the session
       picked, and that is not the same every run — so what is checked is
       that whatever turned up is one of the named blocks, not that a
       particular one did. */
    check("the blocks that hold the extras after an answer are named",
      ["also-hint", "also-context", "also-script", "also-audio", "related-words"].some((n) => all.has(n)),
      [...all].filter((n) => (n || "").startsWith("also") || n === "related-words").join(" ") || "none on this card");

    click(buttonNamed(/Continue|Next/));
    await sleep(300);
    /* That "I don't know" was a miss, and its question went back on the end
       of the queue: the count at the top stays where it was. Checked here
       when the walk above reached a typed question at once. */
    if (countHeld === null && /^\d+ \/ \d+$/.test(countBefore) && document.querySelector(".at-instruction")) {
      countHeld = `${countBefore} → ${countNow()}`;
      check("a wrong answer leaves the count at the top as it was", countNow() === countBefore, countHeld);
    }
  }
  check("the count after a wrong answer was looked at", countHeld !== null, "no counted question was missed");

  /* The band of empty page above a question. 66px of the root's padding is
     room for the fixed chrome, and none of that chrome renders during an
     exercise — so the class that takes the room back has to be on while a
     question is up, and off the moment it isn't. */
  const root = must(document.querySelector(".at"), "the app's root element");
  check("an exercise reclaims the room reserved for the chrome",
    root.classList.contains("in-exercise"), root.className);

  /* Out again, so the rest of the run starts its own session rather than
     inheriting this one. */
  click([...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Leave session"));
  await sleep(120);
  click(buttonNamed(/^Leave$/));
  await sleep(250);
  check("and you can leave it again", !document.querySelector(".at-instruction"),
    (document.body.textContent || "").slice(0, 80));
  const back = must(document.querySelector(".at"), "the app's root element");
  check("and gives it back, so the chrome has somewhere to sit",
    !back.classList.contains("in-exercise"), back.className);

  /* And the session kept a few steps ago, which is only worth keeping if
     there is a way back to it. */
  /* Under a heading of its own on Focused training (0.680), where a
     button used to open a screen listing them. */
  const savedHead = () => ((document.querySelector(".at-screen.training .at-trainsaved .at-sectionhead") || {}).textContent || "").trim();
  check("a kept session puts a way back to it in Focused training, under a heading",
    (await toTraining()) && savedHead() === "Saved sessions" && !buttonNamed(/^Saved sessions$/),
    savedHead() || [...document.querySelectorAll("button")].map((b) => b.textContent).join("|").slice(0, 120));
  /* As a tile, with how much of it is learnt — a glance at each. */
  const tileNamed = (/** @type {RegExp} */ re) => [...document.querySelectorAll(".at-screen.training .at-savedtile")]
    .find((b) => re.test(((b.querySelector(".nmtext") || {}).textContent || "")));
  const tile = tileNamed(/^Thursday's verbs$/);
  check("a kept session is a tile in Focused training", !!tile,
    [...document.querySelectorAll(".at-savedtile")].map((b) => b.textContent).join("|") || "no tiles");
  check("and the tile says how much of its cards is learnt",
    !!tile && /^\d{1,3}%$/.test(((tile.querySelector(".pc") || {}).textContent || "").trim()),
    tile ? (tile.textContent || "").trim() : "(no tile)");
  /* What the session is, and the dots in its corner that do the rest
     from here (0.675), in a panel from the foot of the screen (0.680). */
  const tileLine = ((tile && tile.querySelector(".ln")) || {}).textContent || "";
  check("and the tile says what kind of session it is",
    / · .*\bcards?\b/.test(tileLine), tileLine || "(no line)");
  const panelFor = async (/** @type {string} */ name) => {
    const t = tileNamed(new RegExp(`^${name}$`));
    click(t && t.querySelector(`button[aria-label="More for ${name}"]`));
    await sleep(150);
    return [...document.querySelectorAll(".at-savedsheet .at-sheetact")];
  };
  const actNamed = (/** @type {Element[]} */ acts, /** @type {RegExp} */ re) => acts.find((b) => re.test(((b.querySelector("b") || {}).textContent || "")));
  let acts = await panelFor("Thursday's verbs");
  check("its dots open a panel, named for it, to start, edit, pin or delete it",
    acts.map((b) => (b.querySelector("b") || {}).textContent).join("|") === "Start|Edit|Pin to Home|Delete" &&
      ((document.querySelector(".at-savedsheet .at-modaltitle") || {}).textContent || "") === "Thursday's verbs",
    acts.map((b) => b.textContent).join("|") || "no panel");
  click(actNamed(acts, /^Delete$/));
  await sleep(150);
  check("and Delete asks before it forgets the session",
    !document.querySelector(".at-savedsheet") && /Delete Thursday's verbs\?/.test(document.body.textContent || ""),
    (document.body.textContent || "").slice(0, 120));
  clickNamed(/^Cancel$/);
  await sleep(150);
  check("and cancelling keeps it", !!tileNamed(/^Thursday's verbs$/), "the tile went");

  /* Pinned to Home: a pin on its tile here, and the tile on Home under
     Practice, without its dots. */
  acts = await panelFor("Thursday's verbs");
  click(actNamed(acts, /^Pin to Home$/));
  await sleep(200);
  check("pinning it puts a pin on its tile",
    !document.querySelector(".at-savedsheet") && !!tileNamed(/^Thursday's verbs$/)?.querySelector(".at-savedpin"),
    (tileNamed(/^Thursday's verbs$/)?.outerHTML || "no tile").slice(0, 160));
  await leaveTraining();
  const homePin = () => [...document.querySelectorAll(".at-homepins .at-savedtile")];
  check("and the tile is on Home, under Practice, without its dots",
    homePin().length === 1 && /Thursday's verbs/.test(homePin()[0].textContent || "") &&
      !homePin()[0].querySelector(".at-savedtilemore") &&
      !!document.querySelector(".at-startrow + .at-homepins"),
    homePin().map((t) => t.textContent).join("|") || "no pinned tile on Home");
  /* Built from the cards it named rather than replayed: the point of
     keeping a description instead of a snapshot. */
  click(homePin()[0]?.querySelector(".at-savedtilego"));
  await sleep(500);
  check("and pressing it there builds the session again",
    !!document.querySelector(".at-instruction"),
    (document.body.textContent || "").slice(0, 100));
  click([...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Leave session"));
  await sleep(120);
  clickNamed(/^Leave$/);
  await sleep(250);

  /* Start from the panel closes Focused training behind it. */
  await toTraining();
  acts = await panelFor("Thursday's verbs");
  click(actNamed(acts, /^Start$/));
  await sleep(500);
  check("Start in the panel starts it, and closes Focused training behind it",
    !!document.querySelector(".at-instruction") && !document.querySelector(".at-screen.training"),
    (document.body.textContent || "").slice(0, 100));
  click([...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Leave session"));
  await sleep(120);
  clickNamed(/^Leave$/);
  await sleep(250);

  /* Changed rather than built again: the Build screen opens on what was
     kept, and saving puts the change back under the same session. */
  await toTraining();
  acts = await panelFor("Thursday's verbs");
  click(actNamed(acts, /^Edit$/));
  await sleep(250);
  check("a kept session opens on the Build screen to be changed",
    /Regular/.test(sessionModeSaid()), sessionModeSaid() || (document.body.textContent || "").slice(0, 120));
  check("with its deck already picked, as a deck", sessionPills().some((p) => /Introductions/.test(p)),
    sessionPills().join("|"));
  const renameBox = [...document.querySelectorAll(".at-formblock")]
    .find((d) => d.querySelector(".at-formnum")?.textContent === "Name")?.querySelector("input");
  if (renameBox) {
    must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value")?.set, "the input's value setter")
      .call(renameBox, "Friday's verbs");
    renameBox.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(60);
  }
  check("and its button saves rather than starts",
    !!buttonNamed(/^Save$/)?.closest(".at-screenhead") && !buttonNamed(/^Start$/),
    [...document.querySelectorAll("button")].map((b) => b.textContent).join("|").slice(-120));
  clickNamed(/^Save$/);
  await sleep(250);
  check("and the change is kept under the same session, still pinned",
    !!tileNamed(/^Friday's verbs$/)?.querySelector(".at-savedpin") && !tileNamed(/^Thursday's verbs$/),
    [...document.querySelectorAll(".at-screen.training .at-savedtile")].map((t) => t.textContent).join("|") || "no tiles");

  /* And off Home again. */
  acts = await panelFor("Friday's verbs");
  click(actNamed(acts, /^Unpin from Home$/));
  await sleep(200);
  check("unpinning takes its pin away", !!tileNamed(/^Friday's verbs$/) && !tileNamed(/^Friday's verbs$/)?.querySelector(".at-savedpin"),
    acts.map((b) => b.textContent).join("|") || "no panel");
  await leaveTraining();
  check("and its tile off Home", homePin().length === 0, homePin().map((t) => t.textContent).join("|"));
  await toTraining();
  await leaveTraining();

  /* Kept for the browser check, which needs cards to have a session at
     all and cannot make them through the UI in reasonable time. */
  if (process.env.DUMP_DOC) {
    const { writeFileSync } = await import("node:fs");
    writeFileSync(process.env.DUMP_DOC, localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "");
  }
}

/* ---- the version line ----
   It answers two questions: "which version am I on?", which wants the
   release number in the headline, and "is what I merged actually
   running?", which only the commit can answer. So the checks are that
   both are shown, that the release leads, and that it does not claim to
   be current when the server is serving something else — which for an
   installed app is the ordinary case for a minute after a deploy, not an
   exotic one. */
{
  const openMenu = async () => {
    click(document.querySelector(".at-cornerbtn"));
    await sleep(150);
  };
  /* The version moved from the menu into Settings, above Sign out
     (0.521): reached through the menu's Settings, and left by its back. */
  const openVersion = async () => {
    if (!document.querySelector(".at-cmenu")) await openMenu();
    click([...document.querySelectorAll(".at-cmenu .at-cline")].find((b) => /Settings/.test(b.textContent || "")));
    await sleep(150);
  };
  const closeVersion = async () => {
    const back = [...document.querySelectorAll(".at-screen .at-back")].pop();
    if (back) click(back);
    await sleep(80);
  };
  const verBtnOf = (/** @type {Element | null} */ v) => v && v.querySelector(".at-btn");

  await openVersion();
  const ver = document.querySelector(".at-cver");
  check("Settings carries a version", !!ver,
    ver ? "" : document.querySelector(".at-screen") ? "Settings open, no version line" : "Settings did not open");
  const verHead = ver && ver.querySelector("b");
  const verWhen = ver && ver.querySelector("i");
  check("the headline is the release, not a hash",
    !!verHead && /^Version 0\.1\b/.test((verHead.textContent || "").trim()),
    (verHead && verHead.textContent) || "");
  check("it names the build this bundle came from", !!ver && /abc1234/.test(ver.textContent || ""),
    (ver && ver.textContent) || "");
  check("it says when, so two deploys in a day are distinguishable",
    !!verWhen && /\d/.test(verWhen.textContent || ""), (verWhen && verWhen.textContent) || "");
  /* The look is chosen in App preferences, and only there. */
  check("the menu no longer carries a second Appearance picker",
    !document.querySelector(".at-cmenu .at-segmented"),
    document.querySelector(".at-cmenu .at-segmented") ? "still there" : "gone");

  const verBtn = verBtnOf(ver);
  check("nothing to reload when it is the deployed one",
    !!ver && !ver.classList.contains("stale") && !!verBtn && /^Check$/.test(verBtn.textContent.trim()),
    verBtn ? verBtn.textContent : "no button");

  /* The button's whole job: ask again, without closing and reopening the
     menu, which was the only way to re-check before it existed. */
  {
    const before = versionHits;
    click(verBtn);
    await sleep(80);
    check("Check asks the server again", versionHits > before, `${before} → ${versionHits}`);
    const after = document.querySelector(".at-cver");
    check("and Settings is still open, so the answer can be read", !!after);
    check("nothing changes when nothing has changed",
      !!after && !after.classList.contains("stale"), (after && after.className) || "");
    /* Nothing on the line moved, so without a word the button reads as
       dead. */
    const said = document.querySelector(".at-snack");
    check("and it says so, rather than looking like a dead button",
      !!said && /latest version/i.test(said.textContent), (said && said.textContent) || "nothing said");
  }

  /* The sync row states where sync has got to; the button is the only
     thing that starts one. The whole row used to be the button, so
     reading the state meant risking the action — and the state is the
     part you open the menu for. */
  {
    await closeVersion();
    await openMenu();
    const row = [...document.querySelectorAll(".at-cline")].find((r) => r.querySelector(".at-cact"));
    check("the sync row is a label, not a button", !!row && row.tagName !== "BUTTON",
      row ? row.tagName : "no sync row");
    const act = row && row.querySelector(".at-cact");
    check("and Sync now is a button of its own", !!act && act.tagName === "BUTTON",
      act ? `${act.tagName} "${act.textContent.trim()}"` : "none");
    const syncs = () => calls.filter((c) => c === "POST /api/sync").length;
    const before = syncs();
    click(must(row, "the sync row").querySelector(".at-clinetext"));
    await sleep(90);
    check("tapping the row starts nothing", syncs() === before, `${before} → ${syncs()}`);
    click(act);
    await sleep(140);
    check("tapping the button syncs", syncs() > before, `${before} → ${syncs()}`);
  }

  /* A deploy that landed while the menu was open: found by pressing the
     button, not by reopening the menu. */
  {
    await openVersion();
    deployedVersion = { release: "0.2", commit: "9999999", builtAt: "2026-09-05T15:00:00.000Z" };
    click(verBtnOf(document.querySelector(".at-cver")));
    await sleep(80);
    const found = document.querySelector(".at-cver");
    const btn = verBtnOf(found);
    check("Check finds a deploy that landed while the menu was open",
      !!found && found.classList.contains("stale") && /9999999/.test(found.textContent),
      (found && found.textContent) || "");
    check("and the button becomes the one that fixes it",
      !!btn && /^Reload$/.test(btn.textContent.trim()), btn ? btn.textContent : "no button");
    deployedVersion = { release: "0.1", commit: "abc1234", builtAt: "2026-09-05T13:00:00.000Z" };
    await closeVersion();
  }

  /* A deploy lands while this bundle is the one in hand. */
  deployedVersion = { release: "0.2", commit: "def5678", builtAt: "2026-09-05T14:00:00.000Z" };
  await openVersion();
  await sleep(60);
  const stale = document.querySelector(".at-cver");
  check("a newer deploy is reported rather than passed over",
    !!stale && stale.classList.contains("stale") && /def5678/.test(stale.textContent),
    (stale && stale.textContent) || "");
  check("and it offers the one thing that fixes it", !!stale && /Reload/.test((verBtnOf(stale) || { textContent: "" }).textContent || ""));
  /* Updating used to take a press and two refreshes. The worker skips
     waiting and claims the page, so a deployed one takes charge as soon as
     it has installed — but nothing told the page, so the tab went on
     running the build it loaded with and only the *next* navigation showed
     the new one. Pressing Reload before the handover had finished put you
     back at the start of it.

     jsdom has no service worker and will not let location.reload be
     stubbed, so neither half can be watched here — what is checked is that
     both are still wired up. The behaviour itself is checked in a real
     browser, against two real builds and a real worker, which is the only
     place it can be. */
  {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(path.resolve("src/ArabicTrainer.tsx"), "utf8");
    const updates = readFileSync(path.resolve("src/updates.ts"), "utf8");
    const watching = updates.slice(updates.indexOf("export function watchForUpdates"));
    const applying = updates.slice(updates.indexOf("export function applyUpdate"));
    check("the page takes the handover itself only when nobody has touched it",
      /addEventListener\("controllerchange"/.test(watching) && /!touched/.test(watching),
      "a reload could land on a page somebody is working on");
    check("but not on a first install, which updates nothing",
      /wasControlled/.test(watching), "a first install would reload for nothing");
    check("otherwise it says an update is ready instead of reloading",
      /* Said in the band across the top since 0.475 — see TopBanner. */
      /markReady\(\)/.test(watching) && /onUpdateReady/.test(src) && /A new version is ready/.test(src),
      "nothing tells the person an update is waiting");
    check("and never reloads just because the app is put away",
      !/document\.hidden\)\s*\{[^}]*reload/.test(watching), "a reload on leaving the app loses unsaved work");
    check("a reload asked for still saves what is owed first",
      /runBeforeReloads\(\)/.test(applying), "Reload skips the last write");
    check("Reload waits for the new worker to take control",
      /addEventListener\("controllerchange"/.test(applying), "no controllerchange listener");
    check("and it does not reload the moment it is pressed",
      !/await reg\.update\(\);\s*\n\s*window\.location\.reload/.test(applying));
    check("and it says it is working while it waits",
      /Reloading/.test(src), "the button gives no sign it was pressed");
  }

  check("the newer deploy is named by its release too", !!stale && /0\.2/.test(stale.textContent),
    (stale && stale.textContent) || "");

  /* Same build, differently labelled. Only the commit decides: a release
     string that disagreed would otherwise send everyone to Reload for
     nothing. */
  await closeVersion();
  deployedVersion = { release: "0.9", commit: "abc1234", builtAt: "2026-09-05T13:00:00.000Z" };
  await openVersion();
  await sleep(60);
  const relabelled = document.querySelector(".at-cver");
  const relabelledBtn = verBtnOf(relabelled);
  check("a relabelled release on the same build is not a new deploy",
    !!relabelled && !relabelled.classList.contains("stale") &&
      !!relabelledBtn && /^Check$/.test(relabelledBtn.textContent.trim()),
    (relabelled && relabelled.textContent) || "");

  /* Offline is not a failed deploy, and must not be shown as one. */
  await closeVersion();
  const realFetch = w.fetch;
  w.fetch = globalThis.fetch = async (input, opts) => {
    if (String(input).includes("/api/version")) throw new Error("offline");
    return realFetch(input, opts);
  };
  await openVersion();
  await sleep(60);
  const offline = document.querySelector(".at-cver");
  check("unreachable is not reported as out of date",
    !!offline && !offline.classList.contains("stale") && /abc1234/.test(offline.textContent),
    (offline && offline.textContent) || "");
  w.fetch = globalThis.fetch = realFetch;

  /*
   * And what the menu says about sync while there is no connection.
   *
   * It used to say one sentence — "Offline — will retry" — for every way a
   * sync can fail, including the two that never clear by themselves. So a
   * learner whose passphrase had been refused was told, for ever, that
   * they were offline and it would sort itself out. Now the line says
   * which it is, and being offline says where the work is rather than only
   * what is missing.
   */
  const wasOnline = Object.getOwnPropertyDescriptor(w.navigator, "onLine");
  Object.defineProperty(w.navigator, "onLine", { value: false, configurable: true });
  w.dispatchEvent(new w.Event("offline"));
  await sleep(60);
  /* The menu is already open from the check above — asked rather than
     assumed, so this reads the same whether or not that changes. */
  {
    const back = [...document.querySelectorAll(".at-screen .at-back")].pop();
    if (back) { click(back); await sleep(80); }
  }
  if (!document.querySelector(".at-cmenu")) await openMenu();
  await sleep(60);
  /* The sync row is at the foot of the menu now, under Courses and the
     rest (0.521), so it is found by its button rather than as the first
     line. */
  const syncRow = [...document.querySelectorAll(".at-cmenu .at-cline")].find((r) => r.querySelector(".at-cact"));
  const line = syncRow && syncRow.querySelector(".at-clinetext");
  check("offline, the sync line says so and says the work is safe",
    !!line && /offline/i.test(line.textContent) && /this device/i.test(line.textContent),
    (line && line.textContent) || "no sync line in the menu");
  const dot = document.querySelector(".at-cmenu .at-cdot");
  check("and the dot stands for offline rather than for a failure",
    !!dot && dot.className.includes("off"), (dot && dot.className) || "no dot");
  if (document.querySelector(".at-cmenu")) {
    click(document.querySelector(".at-cornerbtn"));
    await sleep(40);
  }
  if (wasOnline) Object.defineProperty(w.navigator, "onLine", wasOnline);
  else Object.defineProperty(w.navigator, "onLine", { value: true, configurable: true });
  w.dispatchEvent(new w.Event("online"));
  await sleep(60);

  deployedVersion = { release: "0.1", commit: "abc1234", builtAt: "2026-09-05T13:00:00.000Z" };
  click(document.querySelector(".at-cornerbtn"));
  await sleep(50);
  /* The snackbar the Check raised outlives this block — it dwells for four
     seconds — and the gallery below counts what is on screen. Dismissed
     here rather than there, because the pill is portalled outside the menu
     and clicking it closes the menu with it. */
  click(document.querySelector(".at-snackx"));
  await sleep(40);
}

/* ---- Courses, from the student's menu (0.694) ----
   It broke with "reading 'filter'" once the code said module: Learning
   still handed the screen its modules under the old name, and the screen
   got none. A course tile counting its modules is the proof it got them. */
{
  const before = errors.length;
  if (!document.querySelector(".at-cmenu")) click(document.querySelector(".at-cornerbtn"));
  await sleep(60);
  click([...document.querySelectorAll(".at-cmenu button, .at-cmenu [role=menuitem]")]
    .find((b) => /^Courses$/.test((b.textContent || "").trim())) || null);
  await sleep(500);
  const tile = [...document.querySelectorAll(".at-deckcard")].find((t) => /Arabic 101/.test(t.textContent || ""));
  const said = tile ? (tile.textContent || "").replace(/\s+/g, " ") : document.body.textContent.slice(0, 160).replace(/\s+/g, " ");
  check("the student's Courses opens from the menu and counts each course's modules",
    !!tile && /[1-9]\d* modules?/.test(said) && !/Something broke/.test(document.body.textContent || ""), said);
  /* Teaching's join became a button and a panel in 0.733; the learner's
     stays the box it was, under its own heading. */
  {
    const joinBox = document.querySelector(".at-joinbox");
    const heads = [...document.querySelectorAll(".at-sectionhead")].map((h) => (h.textContent || "").trim());
    check("the learner's Courses page still has its join box, under Join a course",
      !!joinBox && heads.includes("Join a course") && !!joinBox.querySelector('input[placeholder="Course code"]') && !document.querySelector(".at-joinmore"),
      heads.join(" | ") || "(no headings)");
  }
  check("and nothing threw opening it", errors.length === before, errors.slice(before, before + 3).join(" | "));
  click(document.querySelector(".at-screen .at-back, [aria-label='Back']"));
  await sleep(200);
}

/* ---- the card tiles, in the student's list ----
   They carried the language, the decks the card was in, how many forms it
   had and how many recordings — four facts in a tile you scan past. Now:
   the word, what it means, and when it was added, in the same tile the
   progress screen uses, three to a row. */
{
  click(buttonNamed(/^Cards$/));
  await sleep(400);
  const tiles = [...document.querySelectorAll(".at-cardgrid .at-minicard")];
  check("the student's cards are tiles from the library, not a copy of one",
    tiles.length > 0,
    tiles.length ? tiles[0].className : `no tile — ${document.body.textContent.slice(0, 80).replace(/\s+/g, " ")}`);
  /* The teacher's grids changed in 0.733; the learner's did not. */
  check("and none of the learner's tiles is drawn as the teacher's",
    tiles.length > 0 && !tiles.some((t) => t.classList.contains("teach")), tiles.map((t) => t.className).join(" | "));
  /* The tile for a known card, found by the word itself rather than by
     being first in a list nothing here decides the order of — and matched
     whole, because "كتاب" sits inside "الكتاب كبير" and a substring match
     reads the phrase's tile as the word's. */
  const tile = tiles.find((t) => ((t.querySelector(".ar") || {}).textContent || "").trim() === card.ar);
  const shown = tile ? tile.textContent : "";
  /* Its first meaning: a tile shows one of each, not every one accepted. */
  check("a tile says the word, its meaning and when it was added",
    !!tile &&
      ((tile.querySelector(".at-minien") || {}).textContent || "").trim() === asMeaning(card.en.split("\u001F")[0].trim()) &&
      /\d/.test(((tile.querySelector(".at-minimeta") || {}).textContent || "")),
    shown.replace(/\s+/g, " ").trim() ||
      tiles.map((t) => (t.textContent || "").replace(/\s+/g, " ").slice(0, 16)).join(" | ") || "(no tile)");
  check("and nothing about decks, forms, recordings or the language",
    !!tile && !tile.querySelector(".at-minidecks, .at-flag") && !/form|♪|Arabic/i.test(shown),
    shown.replace(/\s+/g, " ").trim() || "(no tile)");

  /* A frame is listed as it was written, holes and all — drawn the way
     the editor draws them since 0.179: the blank's name, and not the
     braces it is stored as, which are a storage format and are on no
     screen any more. The name is Latin inside a line sized for the
     taught script, and left plain it came out larger and heavier than
     the Arabic beside it, so the hole is marked for the stylesheet to
     size it as the Latin it is. What it is marked with is checked here,
     and what that costs in size in layers.test.mjs. */
  {
    const frameTile = tiles.find((t) => !!t.querySelector(".ar .at-slot"));
    const face = frameTile && frameTile.querySelector(".ar");
    const holes = face ? [...face.querySelectorAll(".at-slot")] : [];
    check("a frame's tile marks the hole in it",
      holes.length === 1 && holes[0].textContent === "friend",
      face ? `${holes.length} marked in "${face.textContent}"` : "no frame tile");
    /* The words around it are left alone: marking the whole line would
       shrink the card's own script to the size of its blank. */
    check("and marks only the hole",
      !!face && face.textContent.replace("friend", "").trim() === "اسمي",
      face ? face.textContent : "no frame tile");
    check("and the braces it is stored with are not on the tile",
      !!face && !/[{}]/.test(face.textContent || ""),
      face ? face.textContent : "no frame tile");
  }

  click(buttonNamed(/^Home$/));
  await sleep(300);
}

/* ---- a progress tile opens the card ----
   Every other small card in the app opens when you tap it. These showed
   you how far along a card was and then had nothing to say when you
   asked to see it, which is the moment you most want to.

   The cards behind a count are the only list of them on this screen now:
   the collapsible deck sections, which carried their own copy of every
   card, are gone. */
{
  click(buttonNamed(/^Progress$/));
  await sleep(400);
  const opener = /** @type {HTMLButtonElement[]} */ ([
    ...document.querySelectorAll("button.at-rung"),
  ]).find((b) => !b.disabled);
  click(opener);
  await sleep(250);
  const tile = document.querySelector(".at-cardgrid .at-minicard");
  /* Not a real button — two of these carry Edit and Delete inside them —
     but a keyboard has to reach it and Enter has to open it. */
  check("a progress tile can be tapped and tabbed to",
    !!tile && tile.getAttribute("role") === "button" && tile.getAttribute("tabindex") === "0",
    tile ? `role=${tile.getAttribute("role")} tabindex=${tile.getAttribute("tabindex")}` : "no tile");
  /* Opened with the keyboard rather than the mouse, so the handler that
     makes the role true is the one under test. */
  if (tile) tile.dispatchEvent(new anyWindow.KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
  await sleep(300);
  const open = document.querySelector(".at-screen .at-readout, .at-readout");
  check("tapping one opens the whole card", !!open,
    (document.body.textContent || "").slice(0, 100).replace(/\s+/g, " "));
  /* The same readout the Cards tab opens, not a second description of a
     card written for this screen. */
  const tileWord = tile && tile.querySelector(".ar");
  check("and it is the card the tile was showing",
    !!open && !!tileWord && (open.textContent || "").includes((tileWord.textContent || "").trim()),
    open ? (open.textContent || "").slice(0, 60).replace(/\s+/g, " ") : "(nothing open)");
  /* Which decks a card came in, and which language pack it belongs to, are
     a teacher's questions about their own material. The student opened the
     card to look at the card. */
  const readout = open ? (open.textContent || "") : "";
  check("and it stops at the card, without the shelf it came off",
    !!open && !/Where it lives/i.test(readout) && !/In no module/i.test(readout),
    readout.replace(/\s+/g, " ").slice(0, 120) || "(nothing open)");
  click([...document.querySelectorAll("button")].find((b) => /^(Back|Done|Close)$/i.test(b.textContent || "") || b.getAttribute("aria-label") === "Back"));
  await sleep(250);
  /* And put the list away again, so the walk below starts where it thinks
     it does: pressing a count toggles it, and this one is already open. */
  click(opener);
  await sleep(200);

  /* ---- and the counts at the top open too ----
     A number you want to see the cards behind is a number worth pressing.
     They were plain text, so the only way to find out which cards were
     still new was to read every deck. */
  const counts = /** @type {HTMLButtonElement[]} */ ([...document.querySelectorAll("button.at-rung")]);
  /* Three groups since 0.705: Learning, Almost there, Learnt. They used
     to be seven tiles, every card and then one per level. */
  check("every count at the top is a button", counts.length === 3, `${counts.length} tiles`);
  const live = counts.find((b) => !b.disabled);
  check("a count with cards behind it can be pressed", !!live,
    counts.map((b) => `${(b.textContent || "").replace(/\s+/g, " ")}${b.disabled ? " (off)" : ""}`).join(" · "));
  const said = Number(((live || {}).textContent || "").trim().match(/^\d+/));
  click(live);
  await sleep(300);
  const shown = document.querySelectorAll(".at-cardgrid .at-minicard");
  check("pressing it shows that many cards, at the size they come smallest",
    shown.length === said, `said ${said}, showed ${shown.length}`);
  /* And this one — every card at once — carries no bars: its cards are
     spread over every level, so one card's 40% and another's would be
     forty per cent of different climbs. The bars belong under a level,
     where they measure the same thing on every tile. */
  check("but the list carries no bars, which would compare different climbs",
    ![...shown].some((t) => t.querySelector(".at-minibar")),
    `${[...shown].filter((t) => t.querySelector(".at-minibar")).length} of ${shown.length} barred`);
  /* On a screen of its own, titled by the tile that opened it. They used
     to open as a strip under the grid, which put a list of any length
     between the tiles and everything below them — reading it meant
     scrolling past the tiles, and getting back meant scrolling up to find
     the one that was open and pressing it again. */
  const openHead = () =>
    (([...document.querySelectorAll(".at-screen.over .at-screenhead h2")].pop() || {}).textContent || "").trim();
  const pressed = /** @type {any} */ (live || null);
  check("and they open on a screen of their own, named after the tile",
    !!openHead() && !!pressed && (pressed.textContent || "").includes(openHead()),
    `screen "${openHead()}", tile "${pressed ? (pressed.textContent || "").replace(/\s+/g, " ").trim() : "none"}"`);
  check("the tile says it opens one, rather than claiming to expand",
    !!pressed && pressed.getAttribute("aria-haspopup") === "dialog" && !pressed.getAttribute("aria-expanded"),
    pressed ? `haspopup=${pressed.getAttribute("aria-haspopup")} expanded=${pressed.getAttribute("aria-expanded")}` : "no tile");
  /* And Back is the way out, the same as every other screen in the app.
     The topmost screen's Back, not the first one found: a walk above this
     left its own screen open underneath, and screens stack. */
  const topScreen = [...document.querySelectorAll(".at-screen.over")].pop();
  click([...(topScreen ? topScreen.querySelectorAll("button") : [])]
    .find((b) => b.getAttribute("aria-label") === "Back"));
  await sleep(250);
  check("and Back is the way out of them",
    document.querySelectorAll(".at-cardgrid .at-minicard").length === 0,
    `${document.querySelectorAll(".at-cardgrid .at-minicard").length} still up`);
  check("which brings the tiles back",
    document.querySelectorAll("button.at-rung").length === 3,
    `${document.querySelectorAll("button.at-rung").length} tiles`);

  /* ---- the tiles say what a level asks, not what number it is ----
     Six of these used to share one row, which on a phone is three columns
     of eight-point capitals: a row of numbers whose captions could not be
     read, on the screen whose job is saying where you are. */
  {
    const named = counts.map((b) => (b.textContent || "").replace(/\s+/g, " ").trim());
    const labels = counts.map((b) => ((b.querySelector(".at-rungname") || {}).textContent || "").trim());
    check("the three groups are Learning, Almost there and Learnt, in that order",
      labels.join("|") === "Learning|Almost there|Learnt", labels.join(" · "));
    check("and each says what it means in words, with a number",
      counts.length === 3 && named.every((t) => /^\d+/.test(t) && /[A-Za-z]{3}.*[A-Za-z]{3}/.test(t)) &&
        !named.some((t) => /Level \d/.test(t)),
      named.join(" · "));
    check("and each carries a drawing of what it asks",
      counts.every((b) => !!b.querySelector("svg")),
      `${counts.filter((b) => b.querySelector("svg")).length} of ${counts.length} drawn`);
    /* Learnt is what the other five are climbing towards, so it is the one
       that has to carry across a room. */
    const learnt = counts.find((b) => /Learnt/.test(b.textContent || ""));
    check("with Learnt marked out from the rest",
      !!learnt && learnt.className.includes("learnt"),
      learnt ? learnt.className : "no Learnt tile");
  }

  /* ---- and the two at the top say when each card comes back ----
     Cleared and Learnt are the tiles where the climb is over and what is
     left is time. The bar a level's list draws would be full on every card
     there — a column of hundreds telling two cards apart from nothing — so
     each one says when it is next asked instead. That was on the card's
     own screen and nowhere in the list, which left a card coming back
     tonight looking exactly like one coming back in a month. */
  {
    const top = counts.filter((b) => /Almost there|Learnt/.test(b.textContent || ""));
    check("both tiles at the top of the ladder are there to open", top.length === 2,
      counts.map((b) => (b.textContent || "").replace(/\s+/g, " ").trim()).join(" · "));
    const openable = top.filter((b) => !b.disabled);
    /* Asserted rather than assumed: with neither tile holding a card the
       three checks below would pass by never running, and the fixture is
       what puts cards up there. */
    check("and at least one of them has cards behind it", openable.length > 0,
      top.map((b) => `${(b.textContent || "").replace(/\s+/g, " ").trim()}${b.disabled ? " (off)" : ""}`).join(" · "));
    for (const tile of openable) {
      const name = ((tile.querySelector(".at-rungname") || {}).textContent || "").trim();
      click(tile);
      await sleep(300);
      const cards = [...document.querySelectorAll(".at-cardgrid .at-minicard")];
      const said = cards.map((t) => ((t.querySelector(".at-minimeta") || {}).textContent || "").trim());
      const isCleared = /Almost there/.test(name);
      /* Under Cleared, which of the reviews still to make is next — "First
         review in 3d" — because that is what the card is waiting on. Under
         Learnt there is nothing left to count, so it is simply the next
         time the card is asked. */
      check(`${name}: every card says when it is next reviewed`,
        cards.length > 0 && said.every((l) => isCleared
          ? /^(First|Second) review (in \S+|due now)$/.test(l)
          : /^(Next review in \S+|Review due now)$/.test(l)),
        said.join(" · ").slice(0, 140) || "(no small print)");
      /* As how long away it is, rather than a date to count from: hours
         while it is hours, days once it is days. */
      check(`${name}: as a gap, in hours or days`,
        said.every((l) => / due now$/.test(l) || /in \d+(\.\d+)?(m|h|d|mo|y)$/.test(l)),
        said.join(" · ").slice(0, 140));
      /* And Cleared says, once, how many of those reviews there are — the
         ordinal on each card means nothing without it. Learnt has no
         such line: there is nothing left to count. */
      const screen = [...document.querySelectorAll(".at-screen.over")].pop();
      const lede = screen ? screen.querySelector(".at-lede") : null;
      const ledeText = lede ? (lede.textContent || "").replace(/\s+/g, " ").trim() : "";
      check(`${name}: ${isCleared ? "says how many reviews make a card learnt" : "and no count of reviews to go"}`,
        isCleared
          ? /^It takes 2 reviews to move a card from Cleared to Learnt — on each of its questions/.test(ledeText)
          : !/reviews? to move a card/.test(ledeText),
        ledeText || "(no line)");
      /* And no bar, which is the whole reason there is a line here at all. */
      check(`${name}: and no bar, which would be full on every one of them`,
        !cards.some((t) => t.querySelector(".at-minibar")),
        `${cards.filter((t) => t.querySelector(".at-minibar")).length} of ${cards.length} barred`);
      const over = [...document.querySelectorAll(".at-screen.over")].pop();
      click([...(over ? over.querySelectorAll("button") : [])]
        .find((b) => b.getAttribute("aria-label") === "Back"));
      await sleep(250);
    }
  }

  /* ---- and the decks, as how far each is from finished ----
     The ladder says where the cards are; this says where the decks are,
     which is the question somebody working through a course has. A
     percentage rather than a count, because a deck of thirty and a deck of
     three hundred are not comparable by how many cards are left. */
  {
    const modules = [...document.querySelectorAll(".at-deckstat")];
    check("each deck being studied has a tile of its own", modules.length > 0,
      `${modules.length} decks`);
    const said = modules.map((d) => (d.textContent || "").replace(/\s+/g, " ").trim());
    /* A card in two decks is in both, and a deck reaches this side of the
       app as a tag on a card — so a card kept under the first deck that
       carried it had left every other deck it is in. The book is in Lesson
       1 and in Review; without both tiles here, one of them is counting a
       card it holds as somebody else's. */
    const named = (/** @type {string} */ name) =>
      modules.find((d) => new RegExp(`^${name}`).test((d.textContent || "").trim()));
    check("a deck holding a card that is also in another deck still counts it",
      !!named("Review"), said.join(" · ") || "(no deck tiles)");
    check("and the deck it was already in counts it too",
      !!named("Lesson 1"), said.join(" · ") || "(no deck tiles)");
    const countOf = (/** @type {any} */ d) =>
      d ? ((d.querySelector(".at-deckstatnote") || {}).textContent || "").trim() : "";
    /* Review holds the book and nothing else. Lesson 1 is unchanged by the
       book also being in Review — a card in two decks is in both, not moved
       from one to the other. */
    check("each counting the cards it actually holds",
      /of 1 card fully learnt$/.test(countOf(named("Review"))) &&
        /of 8 cards fully learnt$/.test(countOf(named("Lesson 1"))),
      `Review: ${countOf(named("Review"))} · Lesson 1: ${countOf(named("Lesson 1"))}`);
    /* And a value is in no deck. "Raphael" is sent with whichever deck's
       phrase leaves a hole of its name, which is not the same as being
       filed in it — so Introductions holds its one phrase and not the two
       names borrowed to fill it. */
    check("while a value borrowed by a deck is not counted as one of its cards",
      !named("Introductions") || /of 1 card fully learnt/.test(countOf(named("Introductions"))),
      countOf(named("Introductions")) || "(no Introductions tile)");
    /* Read off the figure itself rather than the tile's text: a deck
       called "Lesson 1" beside 42% reads as 142 when the two are run
       together, which is how this check first passed while measuring
       nothing. */
    const pctOf = (/** @type {Element} */ d) =>
      ((d.querySelector("b") || {}).textContent || "").trim();
    check("saying how much of it is learnt, as a percentage",
      modules.every((d) => /^\d+%$/.test(pctOf(d))),
      modules.map(pctOf).join(" · "));
    check("and drawn as a bar of the same width as the number",
      modules.every((d) => {
        const bar = /** @type {any} */ (d.querySelector(".at-deckbar > span"));
        return !!bar && bar.style.width === pctOf(d);
      }),
      modules.map((d) => {
        const bar = /** @type {any} */ (d.querySelector(".at-deckbar > span"));
        return bar ? bar.style.width : "no bar";
      }).join(" · "));
    /* The bar is the number again, so a screen reader is told once. */
    check("the bar is drawing, and not read out twice",
      modules.every((d) => {
        const bar = d.querySelector(".at-deckbar");
        return !!bar && bar.getAttribute("aria-hidden") === "true";
      }));
    /* And how many are finished outright, which is a different fact from
       the figure above it now that the figure counts the levels in
       between: one says how far the deck has got, the other how much of it
       is behind you for good. It said "learnt" while the two were the same
       number. */
    check("and beside it, how many of its cards are finished outright",
      modules.every((d) => /\d+ of \d+ cards? fully learnt/.test((d.textContent || "").replace(/\s+/g, " "))),
      said.join(" · "));

    /* ---- and a deck opens on a screen of its own ----
       How far it has got, two dates for when it could all be learnt —
       at the learner's own pace, which it names, and the earliest the
       rules allow — and every card in it by where it stands. */
    const lesson = named("Lesson 1");
    check("a deck's tile is a button that opens it",
      !!lesson && lesson.tagName === "BUTTON", lesson ? lesson.tagName : "(no Lesson 1 tile)");
    if (lesson) {
      click(lesson);
      await sleep(250);
      const moduleScreen = () => [...document.querySelectorAll(".at-screen.over")].pop();
      const text = () => ((moduleScreen() || {}).textContent || "").replace(/\s+/g, " ");
      check("on a screen named after the deck", /Lesson 1/.test(text()), text().slice(0, 80));
      check("saying how many of its cards are learnt", /\d+ of 8 cards fully learnt/.test(text()),
        (text().match(/\d+ of \d+ cards? fully learnt/) || ["(none)"])[0]);
      check("with the learner's pace named, or said to be missing",
        /At your pace/.test(text()) &&
          (/about [\d.]+ sessions? a day, your average over the past week/.test(text()) ||
            /haven't practised in the past week/.test(text())),
        (text().match(/At your pace.{0,90}/) || ["(no pace line)"])[0]);
      /* Worked out a slice at a time, so it is waited for rather than
         read on arrival. */
      for (let i = 0; i < 120 && /Working it out/.test(text()); i++) await sleep(250);
      check("and the earliest date the rules allow, with the practice it takes",
        /Earliest possible\s*About [\d.]+ sessions? a day would get it\s*learnt by .+\((today|tomorrow|in \d+ days)\)/.test(text()) ||
          /more than two years away, however much you practise/.test(text()),
        (text().match(/Earliest possible.{0,120}/) || ["(no earliest line)"])[0]);
      check("with every card listed, least advanced first",
        (moduleScreen() || document).querySelectorAll(".at-cardtile, [class*=cardtile]").length > 0 ||
          /Not started|Learnt|Cleared/.test(text()),
        text().slice(0, 200));
      click([...((moduleScreen() || document).querySelectorAll("button"))]
        .find((b) => b.getAttribute("aria-label") === "Back"));
      await sleep(250);
    }
  }

  /* ---- and a level's cards come out grouped by how they are going ----
     Every card under a level tile is on that level, so what tells them
     apart is the status: paused first, because it is the one that means
     something slipped and the list is paged. "Cards" pressed above is the
     one tile that is not grouped — its cards are spread over every level,
     and a run would mean nothing. */
  /* A level tile says what its level asks — "What it means" — and carries
     the number underneath, so it is the number that names it here rather
     than the whole of its text. */
  const levelTile = counts.find(
    (b) => !b.disabled && /^Learning$/.test(((b.querySelector(".at-rungname") || {}).textContent || "").trim()),
  );
  check("Learning has cards behind it", !!levelTile,
    counts.map((b) => (b.textContent || "").replace(/\s+/g, " ")).join(" · "));
  click(levelTile);
  await sleep(300);
  const heads = [...document.querySelectorAll(".at-cardgrid .at-grouphead")];
  const headed = heads.map((h) => (h.textContent || "").replace(/\s+/g, " ").trim());
  check("the cards under it are grouped by how they are going", heads.length > 1,
    headed.join(" · ") || "no headings");
  /* Named in the order the runs are declared in, and never one the cards
     are not in: a heading over nothing is a run that should not be drawn. */
  /* The count sits against the label with a gap laid on by the styles
     rather than a space in the markup, so there is nothing between them
     to match. */
  check("and each heading is a status, with how many are in it",
    heads.length > 0 && headed.every((h) => /^(Paused|Learning|Not started)\s*\d+$/.test(h)),
    headed.join(" · ") || "no headings");
  /* ---- and each of them says where it is (0.705) ----
     Learning holds all four levels, so a percentage of one level would
     compare different climbs: each card says its level instead. */
  {
    const tiles = [...document.querySelectorAll(".at-cardgrid .at-minicard")];
    const metaOf = (/** @type {Element} */ t) => ((t.querySelector(".at-minimeta") || {}).textContent || "").trim();
    check("every card under Learning says where it is, and carries no bar",
      tiles.length > 0 && tiles.every((t) => !!metaOf(t) && !t.querySelector(".at-minibar")),
      tiles.map(metaOf).map((p) => p || "(none)").join(" · ") || "no tiles");
  }

  /* The counts are of the whole run, so they add up to the number on the
     tile whichever page the list is showing. */
  const inRuns = headed.reduce((n, h) => n + Number(h.match(/\d+$/)), 0);
  const onTile = Number(((levelTile || {}).textContent || "").trim().match(/^\d+/));
  check("and the runs together are the number on the tile", inRuns === onTile,
    `runs ${inRuns}, tile ${onTile}`);
  click(levelTile);
  await sleep(200);

  /* ---- prep mode: decks to have cleared or learnt by a date ----
     Set up from Focused training (on Progress until 0.671), offered on the
     home screen as a session of its own, edited, and cleared. */
  {
    const setValue = must(
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
      "the input's value descriptor"
    ).set;
    const typeIn = (/** @type {any} */ box, /** @type {string} */ v) => {
      must(setValue, "the input's value setter").call(box, v);
      box.dispatchEvent(new w.Event("input", { bubbles: true }));
      box.dispatchEvent(new w.Event("change", { bubbles: true }));
    };
    const top = () => [...document.querySelectorAll(".at-screen.over")].pop();
    const inMonth = new Date(Date.now() + 30 * 86400000);
    const pad = (/** @type {number} */ n) => String(n).padStart(2, "0");
    const day = `${inMonth.getFullYear()}-${pad(inMonth.getMonth() + 1)}-${pad(inMonth.getDate())}`;

    check("Progress no longer has the goal (Prep mode until 0.681), which moved to Focused training",
      ![...document.querySelectorAll("h3.at-sectionhead")].some((h) => /^(Prep mode|Set a goal|Your goal)$/.test(h.textContent || "")) &&
        !buttonNamed(/(prep mode|set a goal|your goal)$/i),
      [...document.querySelectorAll(".at-sectionhead")].map((h) => h.textContent).join(" | "));
    const prepChoice = () => /** @type {HTMLButtonElement | null} */ (
      document.querySelector('.at-screen.training .at-trainchoice[aria-label="Set a goal"], .at-screen.training .at-trainchoice[aria-label="Your goal"]'));
    const status = () => ((document.querySelector(".at-screen.training .at-trainchoicestatus") || {}).textContent || "");
    /* Into Focused training from Home, and Prep mode from there. */
    const openPrep = async () => {
      click(buttonNamed(/^Home$/));
      await sleep(300);
      await toTraining();
      click(prepChoice());
      await sleep(250);
    };
    click(buttonNamed(/^Home$/));
    await sleep(300);
    await toTraining();
    /* Called Set a goal since 0.681 (Prep mode before), and Your goal once
       there is one. */
    check("Focused training offers Set a goal, saying what it is, with nothing set yet",
      prepChoice()?.getAttribute("aria-label") === "Set a goal" && /ready by a date/.test(prepChoice()?.textContent || "") && !status(),
      (prepChoice() || {}).textContent || "(no Set a goal)");
    click(prepChoice());
    await sleep(250);
    check("and opens Set a goal on a screen of its own",
      /Set a goal/.test(((top() || {}).textContent || "")), ((top() || {}).textContent || "").slice(0, 60));
    const nameBox = document.getElementById("at-prep-name");
    const dateBox = document.getElementById("at-prep-date");
    check("asking what it is for and when", !!nameBox && !!dateBox);
    if (nameBox) typeIn(nameBox, "Start of class");
    if (dateBox) typeIn(dateBox, day);
    await sleep(80);
    /* The decks as a card's editor chooses them: a button opening a sheet,
       and the chosen ones as pills. */
    click(buttonNamed(/^Choose modules$/));
    await sleep(80);
    const lessonPick = [...document.querySelectorAll(".at-decksheet button.at-deckpick")]
      .find((b) => /Lesson 1/.test(b.textContent || ""));
    check("and which decks to target, from the sheet a card's decks are chosen in", !!lessonPick);
    click(lessonPick);
    await sleep(80);
    click([...document.querySelectorAll(".at-decksheet button")].find((b) => b.getAttribute("aria-label") === "Close"));
    await sleep(80);
    check("the deck chosen stands as a pill",
      [...((top() || document).querySelectorAll(".at-deckpill"))].some((p) => /Lesson 1/.test(p.textContent || "")));
    const levelPick = (/** @type {RegExp} */ re) =>
      [...((top() || document).querySelectorAll(".at-segmented button"))].find((b) => re.test(b.textContent || ""));
    check("and the level to have them at, Learnt to begin with",
      !!levelPick(/^Cleared$/) && levelPick(/^Learnt$/)?.getAttribute("aria-pressed") === "true",
      (levelPick(/^Learnt$/) || {}).outerHTML || "(no level picker)");
    const foot = () => (top() || document).querySelector(".at-screenfoot");
    check("Save sits in the bar at the foot of the screen",
      !!foot()?.contains(buttonNamed(/^Start working towards it$/) || null), (foot() || {}).textContent || "(no foot)");
    const readyText = () => ((document.querySelector(".at-prepready") || {}).textContent || "");
    for (let i = 0; i < 160 && (!readyText() || /Working out/.test(readyText())); i++) await sleep(250);
    check("saying how much practice being ready takes, or when it could be",
      /sessions? a day will get you ready before|can't be fully ready|already learnt/.test(readyText()),
      readyText().slice(0, 160));
    click(buttonNamed(/^Start working towards it$/));
    await sleep(300);
    const note = status;
    check("once started, back on Focused training, Your goal says what is being worked towards and how long is left",
      prepChoice()?.getAttribute("aria-label") === "Your goal" &&
        (/Working towards Start of class · (\d+ days|1 day) left/.test(note()) || /Ready for Start of class/.test(note())),
      `${prepChoice()?.getAttribute("aria-label")}: ${note() || "(no note)"}`);

    await leaveTraining();
    click(buttonNamed(/^Home$/));
    await sleep(300);
    const prepButton = () => buttonNamed(/^Practice for /);
    check("the home screen offers a session for it",
      !!prepButton() && /^Practice for Start of class$/.test((prepButton() || {}).textContent || ""),
      (prepButton() || {}).textContent || "(no prep button)");
    const prepTile = () => document.querySelector(".at-preptile");
    check("in a tile of its own at the top, with the prep's own climb and its button the primary one",
      !!prepTile() && prepTile()?.contains(prepButton() || null) && !!prepTile()?.querySelector(".at-climb") &&
        !!prepButton()?.classList.contains("primary") &&
        !!homeCard() && !!((prepTile()?.compareDocumentPosition(/** @type {Node} */ (homeCard())) || 0) & 4),
      prepTile() ? (prepTile()?.textContent || "").replace(/\s+/g, " ").slice(0, 120) : "(no prep tile)");
    check("the climb over everything is left off, and the sessions tile below has no primary button",
      !homeCard()?.querySelector(".at-climb") && !homeCard()?.querySelector(".at-btn.primary") &&
        !!buttonNamed(/^Practice(?! this)/) && !!homeCard()?.querySelector('[data-el="focused-training"]'),
      (homeCard()?.textContent || "").replace(/\s+/g, " ").slice(0, 120));
    check("and the card with the drawing and the fact is left off, so Home is less crowded (0.673)",
      !document.querySelector('[data-el="home-fact"]'),
      (document.querySelector('[data-el="home-fact"]') || {}).textContent || "");
    const counter = () => ((document.querySelector(".at-preptoday") || {}).textContent || "");
    check("under it, today's sessions against what today needs, as a count and a row of dots",
      /^Today's sessions\d+(\/\d+)?$/.test(counter()) &&
        (!/\//.test(counter()) || !!document.querySelector(".at-preptoday .at-preppips i")),
      counter() || "(no counter)");
    const line = () => ((document.querySelector(".at-prepline") || {}).textContent || "");
    check("beside it, the days left and whether the pace gets you there",
      /^Days? left\d+(On track|Too soon|All learnt)?$/.test(line()) &&
        (/\d$/.test(line()) ? !document.querySelector(".at-prepline .at-preppill") : !!document.querySelector(".at-prepline .at-preppill.good, .at-prepline .at-preppill.late")),
      line() || "(no line)");
    const detail = () => ((document.querySelector(".at-prepdetail") || {}).textContent || "");
    check("and, where the pace falls short, what it takes on one line under both",
      /On track|All learnt$/.test(line()) ? !detail() : /will get you ready|Too soon to learn it all/.test(detail()),
      detail() || "(no detail)");
    click(prepButton());
    await sleep(300);
    check("and the button starts a session",
      !!document.querySelector('[data-el="leave-session"]'), (document.body.textContent || "").slice(0, 80));
    click([...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Leave session"));
    await sleep(120);
    click(buttonNamed(/^Leave$/));
    await sleep(250);

    /* Edited: the same screen, holding what was set. */
    await openPrep();
    const again = /** @type {any} */ (document.getElementById("at-prep-name"));
    check("opening it again holds the prep as it was set",
      !!again && again.value === "Start of class" && !!buttonNamed(/^Save changes$/),
      again ? again.value : "(no name box)");
    if (again) typeIn(again, "Exam");
    await sleep(80);
    click(buttonNamed(/^Save changes$/));
    await sleep(300);
    check("and a change is saved", /Exam/.test(note()), note() || "(no note)");
    await leaveTraining();
    click(buttonNamed(/^Home$/));
    await sleep(300);
    check("and reaches the home screen's button",
      /^Practice for Exam$/.test((prepButton() || {}).textContent || ""), (prepButton() || {}).textContent || "(none)");
    check("whose ring counts cards learnt",
      / cards? learnt$/.test((prepTile()?.querySelector(".at-climbsay") || {}).textContent || ""),
      (prepTile()?.querySelector(".at-climbsay") || {}).textContent || "(no ring)");

    /* Aimed at Cleared instead: the tile counts cleared cards. */
    await openPrep();
    click(levelPick(/^Cleared$/));
    await sleep(80);
    click(buttonNamed(/^Save changes$/));
    await sleep(300);
    await leaveTraining();
    click(buttonNamed(/^Home$/));
    await sleep(300);
    const said = () => (prepTile()?.querySelector(".at-climbsay") || {}).textContent || "";
    check("aimed at Cleared, the tile counts cleared cards, and still offers the prep",
      / cards? cleared$/.test(said()) || !prepTile(), said() || "(no tile)");

    /* Cleared. */
    await openPrep();
    const del = () => [...((foot() || document).querySelectorAll("button"))].find((b) => b.getAttribute("aria-label") === "Delete this goal");
    check("the way to delete it is an icon in the same bar, before Save",
      !!del() && !(del()?.textContent || "").trim() &&
        !!((del()?.compareDocumentPosition(/** @type {Node} */ (buttonNamed(/^Save changes$/))) || 0) & 4),
      (foot() || {}).innerHTML?.slice(0, 160) || "(no foot)");
    click(del());
    await sleep(300);
    check("deleting clears it from Focused training, whose button is Set a goal again",
      prepChoice()?.getAttribute("aria-label") === "Set a goal" && !note(), note());
    await leaveTraining();
    click(buttonNamed(/^Home$/));
    await sleep(300);
    check("and from the home screen, which has its climb back, and the card with its drawing and fact",
      !prepButton() && !prepTile() && !!homeCard()?.querySelector(".at-climb") &&
        !!homeCard()?.querySelector('[data-el="home-fact"] .at-homeart') && !!homeCard()?.querySelector(".at-homecardfact"),
      (prepButton() || {}).textContent || "");
    click(buttonNamed(/^Progress$/));
    await sleep(300);
  }

  click(buttonNamed(/^Home$/));
  await sleep(300);
}

/* ---- the language switch ----
   This device has cards in two languages, so the switch is there. What it
   decides is meant to hold over the whole of Learning, and the count at
   the top of Progress is the cheapest place to watch it do that: switch a
   language off and its cards leave, everywhere. */
{
  click(buttonNamed(/^Progress$/));
  await sleep(400);
  /* Every card in view, as the line under "Your cards" counts them (0.705). */
  const cardCount = () =>
    Number(((document.body.textContent || "").match(/How well you know your (\d+) cards/) || [])[1]);
  const both = cardCount();
  /* The languages are in the sheet behind where you are, at the top of
     the page (0.601). */
  const swBtn = () => document.querySelector('[data-el="where-you-are"]');
  const rows = () => [...document.querySelectorAll(".at-wheresheet .at-tickrow")];
  const swSaid = () => rows().map((r) => `${(r.querySelector("b") || {}).textContent}:${String(!!(/** @type {any} */ (r.querySelector("input")) || {}).checked)}`).join(", ");

  click(swBtn());
  await sleep(200);
  check("pressing it opens the languages being learnt", rows().length === 2,
    rows().map((r) => (r.textContent || "").replace(/\s+/g, " ")).join(" · ") || "nothing opened");
  check("with every one of them ticked to start with",
    rows().length > 0 && rows().every((r) => String(!!(/** @type {any} */ (r.querySelector("input")) || {}).checked) === "true"),
    rows().map((r) => String(!!(/** @type {any} */ (r.querySelector("input")) || {}).checked)).join(","));

  /* Switch the second language off. */
  const viRow = rows().find((r) => /Vietnamese/.test(r.textContent || ""));
  check("the list names the languages", !!viRow,
    rows().map((r) => (r.textContent || "").replace(/\s+/g, " ")).join(" · "));
  click(viRow);
  await sleep(300);
  check("switching one off leaves only the other ticked",
    /Arabic:true/.test(swSaid()) && /Vietnamese:false/.test(swSaid()), swSaid());
  check("and its cards go from the rest of Learning", cardCount() === both - 1,
    `${both} with both, ${cardCount()} with one`);
  check("and the line at the top says which is left",
    /Learning · Palestinian Arabic only/.test((swBtn() || {}).textContent || ""),
    ((swBtn() || {}).textContent || "no line").replace(/\s+/g, " "));

  /* The last one on stays on: an app with no languages in it is a blank
     screen with nothing to say why. */
  const arRow = rows().find((r) => /Arabic/.test(r.textContent || ""));
  click(arRow);
  await sleep(250);
  check("the last language on cannot be switched off",
    !!arRow && String(!!(/** @type {any} */ (arRow.querySelector("input")) || {}).checked) === "true" && cardCount() === both - 1,
    `${arRow ? String(!!(/** @type {any} */ (arRow.querySelector("input")) || {}).checked) : "no row"}, ${cardCount()} cards`);
  check("and the row says only the language's name",
    /^\s*✓?\s*Palestinian Arabic\s*$/.test((arRow || {}).textContent || ""),
    ((arRow || {}).textContent || "").replace(/\s+/g, " "));

  /* And back on again, which is the state everything else expects. */
  click(rows().find((r) => /Vietnamese/.test(r.textContent || "")));
  await sleep(300);
  check("switching it back on brings its cards back",
    cardCount() === both && !/:false/.test(swSaid()),
    `${cardCount()} cards, button says ${swSaid()}`);
  /* Anywhere outside it puts it away: the sheet's backdrop. */
  click(document.querySelector(".at-wheresheet")?.closest(".at-modalback") || null);
  await sleep(200);
  check("and pressing away from it closes it",
    !document.querySelector(".at-wheresheet"),
    document.querySelector(".at-wheresheet") ? "still open" : "put away");
  check("and the line no longer says only one",
    !/only/.test((swBtn() || {}).textContent || ""), ((swBtn() || {}).textContent || "").replace(/\s+/g, " "));

  click(buttonNamed(/^Home$/));
  await sleep(300);
}

/* ---- a session: start, answer one card, continue ---- */
/*
 * Every schedule the document holds, keyed by the three things that say
 * which one it is — the card, the form or turn, and the exercise — with
 * the moment it was last written.
 *
 * This is the one place the whole path from pressing Check to a mark on
 * the disk is checked: the marking has its own tests, the scheduler has
 * its own tests, and what neither can see is whether the screen hands the
 * mark the key it dealt. So what is compared is the document before the
 * answer and the document after it.
 *
 * It used to read `it.s` and `it.subs`, which is how a card was stored
 * three shapes ago — an item carries `forms` and `lines` now, so both
 * sides of the comparison were empty lists and the check could only ever
 * compare nought with nought. It passed for a year, and would have passed
 * just as well with the save switched off.
 */
const schedules = () => {
  /** @type {Map<string, number>} */
  const out = new Map();
  const held = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
  for (const it of (held && held.items) || []) {
    for (const part of [...(it.forms || []), ...(it.lines || [])]) {
      for (const [key, st] of Object.entries((part && part.s) || {})) {
        out.set(`${it.id} · ${part.id} · ${key}`, (st && /** @type {any} */ (st).updated) || 0);
      }
    }
  }
  return out;
};
/* Which of them this answer wrote: one that was not there before, or one
   written again. A mark that moved nothing still stamps the schedule it
   was about, so "written again" is the case that catches practice. */
const writtenSince = (/** @type {Map<string, number>} */ before) =>
  [...schedules()].filter(([k, at]) => !before.has(k) || before.get(k) !== at).map(([k]) => k);
const beforeAnswer = schedules();
/* ---- the weak-skills button, on Focused training (0.650) ----
   Its own walk at the foot of this file drives it on a deck with something
   actually going wrong. Here it is the offer itself: on the ordinary home
   screen it is there, nothing is written beside it, and when there is
   nothing to fix it is dimmed and says so on being pressed rather than
   swallowing the press. */
{
  const startRow = buttonNamed(/^Practice(?! this)/)?.closest(".at-row");
  const dumbbell = document.querySelector('[data-el="focused-training"]');
  check("the dumbbell sits at the right of Practice, an icon with a name",
    !!startRow && startRow.lastElementChild === dumbbell && dumbbell?.getAttribute("aria-label") === "Focused training" &&
      !(dumbbell?.textContent || "").trim(),
    startRow ? (startRow.textContent || "").replace(/\s+/g, " ") : "no row");
  check("and Home no longer carries Weak spots, Build a session or Saved sessions",
    !buttonNamed(/^(Weak spots|Build a session|Saved sessions)$/), "one of them is still on Home");
  await toTraining();
  check("the dumbbell opens Focused training",
    !!document.querySelector('.at-screen.training[aria-label="Focused training"]'), "no Focused training screen");
  const weakBtn = /** @type {HTMLButtonElement | null} */ (
    document.querySelector('.at-screen.training .at-trainchoice[aria-label="Weak spots"]'));
  check("which offers a weak-spots session", !!weakBtn,
    (document.body.textContent || "").slice(0, 120).replace(/\s+/g, " "));
  check("saying what it is under its name, and nothing about how much is slipping",
    !!weakBtn && /got wrong lately/.test(weakBtn.textContent || "") && !/slipping/.test(weakBtn.textContent || ""),
    weakBtn ? (weakBtn.textContent || "").replace(/\s+/g, " ") : "no button");
  /* The four choices (0.671): two side by side, then two more side by
     side (0.681), each with its line and its icon on its name's line. */
  const choices = [...document.querySelectorAll(".at-screen.training .at-trainchoice")];
  check("Weak spots and Not seen lately side by side, then Build a session and Set a goal side by side",
    choices.map((b) => b.getAttribute("aria-label")).join("|") === "Weak spots|Not seen lately|Build a session|Set a goal" &&
      choices.every((b) => !!b.parentElement?.classList.contains("at-trainpair")) &&
      choices[0]?.parentElement !== choices[2]?.parentElement && choices[2]?.parentElement === choices[3]?.parentElement &&
      choices.every((b) => !!b.querySelector(".at-trainchoicenote")?.textContent),
    choices.map((b) => b.getAttribute("aria-label")).join("|"));
  check("each with its icon on the same line as its name",
    choices.every((b) => !!b.querySelector(".at-trainchoicehead > .at-trainchoiceico + .at-trainchoicename")),
    choices.map((b) => b.querySelector(".at-trainchoicehead") ? "ok" : "no head").join("|"));
  const unseenBtn = /** @type {HTMLButtonElement | undefined} */ (choices[1]);
  check("and Not seen lately is lit for a learner with cards they have not met in days",
    !!unseenBtn && unseenBtn.getAttribute("aria-disabled") !== "true",
    unseenBtn ? `aria-disabled=${unseenBtn.getAttribute("aria-disabled")}` : "no button");
  /* Dimmed here — this learner has nothing going wrong — and dimmed is not
     dead: the press arrives and comes back with the reason. */
  const dimmed = !!weakBtn && weakBtn.getAttribute("aria-disabled") === "true";
  check("with nothing slipping, the button is dimmed and still takes a press",
    dimmed && !weakBtn.disabled,
    weakBtn ? `aria-disabled=${weakBtn.getAttribute("aria-disabled")} disabled=${weakBtn.disabled}` : "no button");
  if (dimmed) {
    click(weakBtn);
    await sleep(200);
    const said = document.querySelector(".at-snack");
    check("and pressing it says why nothing happened, rather than nothing at all",
      !!said && /no weak spot to fix right now/i.test(said.textContent || ""),
      said ? (said.textContent || "").replace(/\s+/g, " ") : "nothing said");
    /* And it started no session: the whole point of the dimming. */
    check("and no session starts from it", !document.querySelector(".at-instruction"),
      (document.querySelector(".at-instruction") || {}).textContent || "none");
    const shut = document.querySelector(".at-snackx");
    if (shut) click(shut);
    await sleep(200);
  }
  check("and Focused training's Back goes home", (await leaveTraining()) && !document.querySelector(".at-screen.training"),
    "still open");
}
click(buttonNamed(/^Practice(?! this)/));
await sleep(400);
const instruction = document.querySelector(".at-instruction");
check("a session started and shows an exercise", !!instruction, (instruction && instruction.textContent) || "");
const input = document.querySelector(".at-answerbox input");
const choice = document.querySelector(".at-answerbox .at-chips button");
/* A question answered by tapping one of a few: which word this is, or
   which of these meanings it has. Whichever tile is first will do — this
   walk is about a session starting and an answer being marked, not about
   reading Arabic. */
const tile = document.querySelector('[data-el="answer-choices"] .at-reply');
/* Which kind of question came up, because a grid is five questions at once
   and writes five schedules where the others write one. */
let askedKind = "one";
if (input) {
  const lang = input.getAttribute("lang");
  check(
    "answer input is declared as the card's language (or none for English), never hard-coded 'ar'",
    lang === null || lang === "ar-PS",
    `lang=${lang}, exercise: ${instruction && instruction.textContent}`
  );
  const setter = must(
    Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
    "the input's value descriptor"
  ).set;
  must(setter, "the input's value setter").call(input, "book");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await sleep(50);
  click(buttonNamed(/^Check$/));
} else if (choice || tile) {
  click(choice || tile);
  await sleep(50);
  click(buttonNamed(/^Check$/));
} else if (await playGrid()) {
  /* A grid answers itself, Check and all. */
  askedKind = "grid";
} else {
  check("found something to answer with", false, document.body.textContent.slice(0, 200));
}
await sleep(200);
check("the answer was marked", /The answer is:|Incorrect\.|Not all of them|Correct!|Good job!|Nicely done!|Great!/.test(document.body.textContent),
  (document.querySelector('[data-el="verdict"]') || {}).textContent || (document.body.textContent || "").slice(0, 80));
click(buttonNamed(/Continue|Next/));
await sleep(900); // the 600 ms save debounce
const after = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
check("the course card is still in storage after the session", after.items.some((/** @type {any} */ i) => i.id === "srv" + card.id), `items=${after.items.map((/** @type {any} */ i) => i.id).join(",")}`);
const wroteKeys = writtenSince(beforeAnswer);
check("answering a question writes the answer to the device",
  wroteKeys.length > 0,
  `kind=${askedKind}, ${wroteKeys.length} schedule(s) written`);
check("and writes one schedule per question asked, touching nothing else",
  askedKind === "grid" ? wroteKeys.length >= 2 : wroteKeys.length === 1,
  `kind=${askedKind}, wrote: ${wroteKeys.join(" | ") || "nothing"}`);
/* And what it wrote names a card the document actually holds, under an
   exercise the app has — a mark filed under a key nothing reads is a mark
   the learner never gets back. */
{
  const { TYPES } = await import(path.resolve("src/languages.ts"));
  const held = new Set(after.items.map((/** @type {any} */ i) => i.id));
  const known = new Set(TYPES);
  const bad = wroteKeys.filter((/** @type {string} */ k) => {
    const [id, , key] = k.split(" · ");
    return !held.has(id) || !known.has(String(key).split("@")[0]);
  });
  check("and files it against a card that is here, under an exercise that exists",
    bad.length === 0, bad.join(" | "));
}
check("no console errors during the session", errors.length === 0, errors.slice(0, 3).join(" | "));

/* ---- the component gallery ----
   Every specimen in it is a real component called with real props, so
   rendering the whole thing is what catches a prop shape that has drifted:
   the gallery is only worth having if it is right. */
{
  const before = errors.length;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const { ComponentGallery } = await import(path.join(out, "gallery.js"));
  const galleryRoot = createRoot(host);
  galleryRoot.render(React.createElement(ComponentGallery));
  await sleep(400);

  const shown = host.textContent;
  check("the gallery renders", /Every reusable component/.test(shown), shown.slice(0, 80));
  check("no console errors rendering the gallery", errors.length === before,
    errors.slice(before, before + 3).join(" | "));

  /* Named rather than counted: a component quietly dropped from the gallery
     is the way it stops being a full list. */
  const missing = [
    "Lede", "Help", "Meta", "Notice", "Button", "IconButton", "Segmented", "Field",
    "CheckList", "LanguageRadio", "ModeSelector", "Section", "Tabs", "Screen",
    "SpaceFrame", "Empty", "Stat", "Tile", "TileNote", "CardTile", "CardReadout",
    "ItemList", "ConfirmModal", "PlayButton", "ClipList", "Icon", "LanguageTag",
    "Snackbar", "KeysButton", "FilterBar", "ChipPick", "Switch", "TileChoice",
  ].filter((n) => !shown.includes(n));
  check("every component in the library has a row", missing.length === 0, `missing: ${missing.join(", ")}`);

  /* A card the teacher has named is listed under that name rather than
     under its own words — a verb whose word is the form a dictionary lists
     names one cell of its table, not the verb. The name stands in the
     meaning's line and is drawn as a meaning is, so "to eat" is not
     followed by "he ate" correcting it, and the tile is the same shape as
     every other. */
  const named = host.querySelector(".at-mininame");
  check("a card with a name of its own is listed under it",
    !!named && /To eat/.test(named.textContent || ""),
    named ? (named.textContent || "").trim() : "(no named tile)");
  const namedTile = named ? named.closest(".at-minicard") : null;
  check("and the script it is built on is still shown underneath",
    !!namedTile && /\u0623\u0643\u0644/.test((namedTile.querySelector(".ar") || {}).textContent || ""),
    namedTile ? (namedTile.textContent || "").replace(/\s+/g, " ").trim() : "(no tile)");
  check("while the dictionary form's own meaning is not",
    !!namedTile && !/he ate/.test(namedTile.textContent || ""),
    namedTile ? (namedTile.textContent || "").replace(/\s+/g, " ").trim() : "(no tile)");

  /* The specimens have to actually render something, not just be listed. */
  check("specimens rendered, not just names", host.querySelectorAll(".at-galvbody").length >= 30,
    `${host.querySelectorAll(".at-galvbody").length} specimens`);

  /* Every place a component turns up has a name a person would use.
     Without this, adding a screen quietly falls through to its function
     name with the capitals spaced out — readable, but not the answer to
     "where would I see this?", and nothing would say so. */
  {
    const { placeOf } = await import(path.join(out, "gallery.js"));
    const { COMPONENT_USES } = await import(path.resolve("src/component-uses.js"));
    const nameless = new Set();
    for (const uses of Object.values(COMPONENT_USES)) {
      for (const use of uses) if (!placeOf(use).known) nameless.add(use.where);
    }
    check("every place a component is used has a name in plain words",
      nameless.size === 0, [...nameless].join(", ") || "all named");
  }

  /* The picker's two widths, named the way they are asked for. "Full
     size" said nothing about which dimension; the difference is width. */
  const segRow = [...host.querySelectorAll(".at-galrow")]
    .find((r) => (r.querySelector(".at-galname") || {}).textContent === "Segmented");
  const variants = segRow
    ? [...segRow.querySelectorAll(".at-galvlabel")].map((e) => e.textContent)
    : [];
  check("the picker's variants say compact from full-width",
    variants.some((t) => /full-width/.test(t)) && !variants.some((t) => /full size/.test(t)),
    variants.join(" | ") || "no Segmented row");

  /* Numbers to point at. Counted while rendering, so the way they break is
     by carrying on from where the last render left off — 1, 2, 3 on the
     first pass and 36, 37, 38 on the next — which is why the sequence
     itself is what is checked rather than merely that a badge exists. */
  const badges = [...host.querySelectorAll(".at-galrow")]
    .map((r) => (r.querySelector(".at-galid") || {}).textContent || "");
  check("every component carries a number, counting from one in order",
    badges.length > 20 && badges.every((b, i) => Number(b) === i + 1),
    `${badges.length} rows, ${badges.slice(0, 3).join(",")} … ${badges.slice(-2).join(",")}`);
  const subs = [...host.querySelectorAll(".at-galid.sub")].map((e) => e.textContent);
  check("and every specimen is numbered under its own component",
    subs.length > 20 && subs.every((t) => /^\d+\.\d+$/.test(t)),
    `${subs.length} specimens, e.g. ${subs.slice(0, 3).join(" ")}`);
  check("the icon set is laid out", host.querySelectorAll(".at-galicon").length >= 30,
    `${host.querySelectorAll(".at-galicon").length} icons`);
  /* The snackbar, driven the way the app drives it: the gallery's own
     buttons go through useSnackbarState, so this exercises the hook, the
     portal and the styles' one contract — that it lands inside `.at` and
     not on the body, where it would render themeless. */
  {
    const raise = [...host.querySelectorAll(".at-galrow")]
      /* Past the entry's number badge, which is the first thing in the
         head now — matching from the very start would find nothing. */
      .find((r) => /^\d*\s*Snackbar/.test(r.textContent))
      ;
    const good = raise && [...raise.querySelectorAll("button")].find((b) => b.textContent === "good");
    click(good);
    await sleep(60);
    const pill = document.querySelector(".at-snack");
    check("a snackbar appears when one is raised", !!pill && /Kitaab saved/.test(pill.textContent),
      (pill && pill.textContent) || "nothing showed");
    check("it is announced to a screen reader", !!pill && pill.getAttribute("role") === "status");

    const warn = raise && [...raise.querySelectorAll("button")].find((b) => b.textContent === "warn");
    click(warn);
    await sleep(60);
    check("a second message replaces the first rather than stacking",
      document.querySelectorAll(".at-snack").length === 1,
      `${document.querySelectorAll(".at-snack").length} on screen`);
  }

  /* The confirmation, for the same contract as the snackbar and one more.
     `--z-modal` is the highest layer in the app, but a z-index only ranks an
     element against its siblings: a confirmation left where it was written —
     inside a space frame, which is itself a layer — was sealed into that
     frame and a screen opened over the frame covered it, however high the
     modal's own number went. That was the restore-backup bug: the question
     appeared only once you left the screen that asked it. So what is checked
     is where it lands, not what it is numbered. */
  {
    const modalRow = [...host.querySelectorAll(".at-galrow")]
      .find((r) => /^\d*\s*ConfirmModal/.test(r.textContent));
    const open = modalRow && [...modalRow.querySelectorAll("button")]
      .find((b) => b.textContent === "Show the modal");
    click(open);
    await sleep(60);

    const back = document.querySelector(".at-modalback");
    check("a confirmation appears when one is asked", !!back && /A confirm modal/.test(back.textContent),
      (back && back.textContent.slice(0, 40)) || "nothing showed");
    check("it leaves the layer it was written in",
      !!back && !host.contains(back), back ? "still inside its parent" : "no modal");
    check("and lands in the app root, where the theme and the screens are",
      !!back && back.parentElement === (document.querySelector(".at") || document.body),
      back ? `parent: ${(back.parentElement || {}).className}` : "no modal");

    const cancel = back && [...back.querySelectorAll("button")].find((b) => b.textContent === "Cancel");
    click(cancel);
    await sleep(60);
    check("and goes when it is answered", !document.querySelector(".at-modalback"));
  }

  galleryRoot.unmount();
  host.remove();
  check("it goes with the component that raised it", !document.querySelector(".at-snack"));
}

/* ---- the text styles ----
   Beside the gallery on the same tab, and the same promise: every row is
   the real class on a real element, so rendering the lot is what catches a
   specimen that has stopped being the style it claims to be. The sizes it
   shows are measured off those specimens in a browser; here there is no
   stylesheet, so what is checked is that it says so by falling back to the
   stylesheet's own words rather than reporting the browser's 16px default
   for everything. */
{
  const before = errors.length;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const { TextStyles } = await import(path.join(out, "gallery.js"));
  const stylesRoot = createRoot(host);
  stylesRoot.render(React.createElement(TextStyles));
  await sleep(200);

  const shown = host.textContent;
  check("the text styles render", /Every size a person actually reads/.test(shown), shown.slice(0, 80));
  check("no console errors rendering the text styles", errors.length === before,
    errors.slice(before, before + 3).join(" | "));

  const { TEXT_STYLES } = await import(path.resolve("src/text-styles.ts"));
  const listed = TEXT_STYLES.flatMap((/** @type {any} */ [, styles]) => styles);
  const drawn = [...host.querySelectorAll("[data-ts]")].map((e) => e.getAttribute("data-ts"));
  const undrawn = listed
    .map((/** @type {any} */ s) => s.name)
    .filter((/** @type {string} */ n) => !drawn.includes(n));
  check("every style listed is drawn as a specimen", undrawn.length === 0,
    `not drawn: ${undrawn.join(", ")}`);

  /* No stylesheet, so no measurement — and a row with nothing measured
     shows what the stylesheet says instead of a number that would be the
     browser's default dressed up as the app's. */
  check("with no stylesheet applied it falls back to the declared size",
    shown.includes("var(--fs-md)") && shown.includes("calc(54px * var(--sscale, 1))"),
    shown.slice(0, 200));

  stylesRoot.unmount();
  host.remove();
}

/* ---- the app chrome cannot be wedged hidden ----
   The space selector and corner menu are hidden by a body class while a
   screen is open. It used to come off only when a counter emptied, so an
   entry that outlived its component hid the chrome until the page was
   reloaded. */
/* ---- a list with nothing for its three dots but Select (0.728) ----
   People: New and Select and no more. Dots opening onto one row would be a
   press for nothing, so Select is its own icon and there are no dots — and
   with no order or view to say, no line under the bar either. A list that
   has more in its dots holds Select there, first. */
{
  const { ItemList } = await import(path.join(out, "shared.js"));
  const host = document.createElement("div");
  document.body.appendChild(host);
  const listRoot = createRoot(host);
  const people = [{ id: "a", name: "Amal" }, { id: "b", name: "Basim" }];
  /** @param {any} extra */
  const draw = async (extra) => {
    listRoot.render(React.createElement(ItemList, {
      noun: "person", plural: "people", items: people,
      match: (/** @type {any} */ p, /** @type {string} */ q) => p.name.toLowerCase().includes(q),
      onNew() {}, selected: new Set(), onSelectedChange() {},
      bulkActions: [{ label: "Suspend", icon: "block", onClick() {} }],
      renderItem: (/** @type {any} */ p) => React.createElement("div", { className: "at-item" }, p.name),
      ...extra,
    }));
    await sleep(80);
  };
  await draw({});
  const labels = () => [...host.querySelectorAll(".at-listbar button")].map((b) => b.getAttribute("aria-label") || "");
  check("a list with nothing else for its dots has a Select icon and no three dots",
    labels().join(" | ") === "New person | Select" && !host.querySelector(".at-morebtn") && !!host.querySelector(".at-listbar .at-selectbtn"),
    labels().join(" | "));
  check("and no line under the bar", !host.querySelector(".at-listline"), (host.querySelector(".at-listline") || {}).textContent || "");
  check("and New is + alone, named in words for a screen reader",
    !!host.querySelector('.at-newbtn[aria-label="New person"] .at-btnword'), labels().join(" | "));
  await draw({ more: [{ label: "Import", icon: "upload", onClick() {} }] });
  check("a list with more to offer holds Select in its three dots instead",
    labels().join(" | ") === "New person | More for these people" && !host.querySelector(".at-listbar .at-selectbtn"),
    labels().join(" | "));
  listRoot.unmount();
  host.remove();
}

{
  const { Screen } = await import(path.join(out, "shared.js"));
  const host = document.createElement("div");
  document.body.appendChild(host);
  const screenRoot = createRoot(host);

  check("no screen open to start with", !document.body.classList.contains("at-screening"),
    `body="${document.body.className}"`);

  screenRoot.render(React.createElement(Screen, { title: "A screen", onBack() {} }, "body"));
  await sleep(100);
  check("a screen hides the chrome", document.body.classList.contains("at-screening"));

  screenRoot.render(null);
  await sleep(100);
  check("closing it brings the chrome back", !document.body.classList.contains("at-screening"));

  /* The leak the old counter could not recover from: a screen whose element
     is gone from the document while its entry stays behind. Its root is
     abandoned rather than unmounted, which is what a leak is. */
  const leakHost = document.createElement("div");
  document.body.appendChild(leakHost);
  createRoot(leakHost).render(React.createElement(Screen, { title: "Leaked", onBack() {} }, "body"));
  await sleep(100);
  const open = document.querySelectorAll(".at-screen.over");
  open[open.length - 1].remove();
  check("the leaked screen is out of the document", !document.querySelector(".at-screen.over"));

  /* Any screen opening and closing afterwards must clear it. */
  screenRoot.render(React.createElement(Screen, { title: "Another", onBack() {} }, "body"));
  await sleep(100);
  screenRoot.render(null);
  await sleep(100);
  check("a leaked screen does not hide the chrome for good",
    !document.body.classList.contains("at-screening"),
    `body="${document.body.className}"`);

  screenRoot.unmount();
  host.remove();
  leakHost.remove();
}

/* ---- "can't listen right now" ----
   The queue rewrite, driven directly: it is a pure function over a queue, an
   index, the cards and the settings, which is the whole reason it is one. */
{
  const { requeueUnaskable, setOfflineNow, setAudibleClips, soundLevelOf, noCardsYet,
          SOUNDS, SOUND_LEVELS, setSounds, PRAISE, WRONG_VERDICT, praiseFor, verdictSound } =
    await import(path.join(out, "ArabicTrainer.js"));

  /* The verdict. A miss says the same thing every time and hands over to
     the answer below it; praise rotates so a long session does not repeat
     itself, and rotates in order — random would repeat, which is the one
     thing rotating is for. */
  check("a miss names what happened and points at the answer",
    /^Incorrect\./.test(WRONG_VERDICT) && /:$/.test(WRONG_VERDICT), WRONG_VERDICT);
  check("praise is the four phrases, in order",
    [0, 1, 2, 3].every((i) => praiseFor(i) === PRAISE[i]),
    [0, 1, 2, 3].map(praiseFor).join(" "));
  check("and it comes round again rather than running out",
    praiseFor(4) === PRAISE[0] && praiseFor(9) === PRAISE[1], `${praiseFor(4)} / ${praiseFor(9)}`);
  check("no two in a row are the same",
    [0, 1, 2, 3, 4, 5].every((i) => praiseFor(i) !== praiseFor(i + 1)),
    [0, 1, 2, 3, 4, 5, 6].map(praiseFor).join(" "));

  /* Several accepted answers are one stored string, an answer to a line
     after a mark nobody can type — edited as one box per answer. Nothing
     typed inside a box splits it (0.439): a stored "a / b" is one answer,
     and so is "a; b". An added field left empty must leave nothing behind. */
  const { splitAlternatives, joinAlternatives } = await import(path.join(out, "shared.js"));
  check("a stored \"a / b\" opens as one answer, slash and all",
    JSON.stringify(splitAlternatives("book / notebook")) === JSON.stringify(["book / notebook"]),
    JSON.stringify(splitAlternatives("book / notebook")));
  check("and so does a ; typed inside it",
    JSON.stringify(splitAlternatives("book; notebook")) === JSON.stringify(["book; notebook"]),
    JSON.stringify(splitAlternatives("book; notebook")));
  check("an empty field opens as one empty answer, never none",
    JSON.stringify(splitAlternatives("")) === JSON.stringify([""]), JSON.stringify(splitAlternatives("")));
  check("two boxes store as two answers and read back as two",
    JSON.stringify(splitAlternatives(joinAlternatives(["book", " notebook "]))) === JSON.stringify(["book", "notebook"]),
    JSON.stringify(joinAlternatives(["book", " notebook "])));
  check("an added answer left empty leaves nothing behind",
    joinAlternatives(["book", ""]) === "book", JSON.stringify(joinAlternatives(["book", ""])));

  /*
   * The feedback sounds, added up rather than listened to.
   *
   * There is no audio engine out here, so each sound is played against a
   * stub that records what it scheduled: when each note starts, how long
   * it runs, and the level it ramps to — which already carries the loud
   * multiplier, because that is applied inside the player.
   *
   * Two things worth knowing and impossible to hear from a test: that
   * turning the volume up has not pushed the sum of overlapping notes
   * past full scale, where it would clip into a rasp; and that the four
   * sounds you get during a session are long enough to register as a
   * verdict rather than a click.
   */
  /*
   * Every note one sound schedules, as a level and a span.
   *
   * The stub stands in for an AudioContext and answers only what the sound
   * engine reaches for, which is what makes it a check of the engine and
   * not of the browser.
   */
  /** @param {string} kind */
  const played = (kind) => {
    /** @type {{ at: number, level: number, ends: number }[]} */
    const notes = [];
    const stub = {
      currentTime: 0,
      createOscillator: () => ({
        type: "", frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {}, start() {}, stop() {},
      }),
      createGain: () => {
        const n = { at: 0, level: 0, ends: 0 };
        notes.push(n);
        return {
          gain: {
            /**
             * @param {number} v
             * @param {number} t
             */
            setValueAtTime(v, t) { n.at = t; },
            /**
             * @param {number} v
             * @param {number} t
             */
            exponentialRampToValueAtTime(v, t) {
              if (v > n.level) n.level = v;
              if (t > n.ends) n.ends = t;
            },
          },
          connect() {},
        };
      },
      destination: {},
    };
    SOUNDS[kind](/** @type {AudioContext} */ (/** @type {unknown} */ (stub)));
    return notes;
  };
  /* The worst moment: every note that is still sounding at the loudest
     one's peak, added together. Exponential decay means this over-counts,
     which is the direction a headroom check should err in. */
/** @typedef {{ at: number, level: number, ends: number }} Note */
  /** @param {Note[]} notes */
  const loudest = (notes) =>
    Math.max(...notes.map((n) => notes.filter((o) => o.at <= n.at && o.ends >= n.at)
      .reduce((sum, o) => sum + o.level, 0)));
  /** @param {Note[]} notes */
  const runs = (notes) => Math.max(...notes.map((n) => n.ends)) - Math.min(...notes.map((n) => n.at));

  setSounds("loud");
  check("loud is louder than it was", SOUND_LEVELS.loud > 2.6, String(SOUND_LEVELS.loud));
  for (const kind of Object.keys(SOUNDS)) {
    const peak = loudest(played(kind));
    check(`${kind} has headroom at loud`, peak < 1, `${peak.toFixed(2)} of full scale`);
  }
  /* The four you hear in a session: right, wrong, given up, and moving on. */
  /** @type {[string, number][]} */
  const HEARD = [["correct", 0.55], ["wrong", 0.55], ["warn", 0.35], ["tick", 0.14]];
  for (const [kind, least] of HEARD) {
    const len = runs(played(kind));
    check(`${kind} lasts long enough to be noticed`, len >= least,
      `${len.toFixed(2)}s, wanted ${least}s`);
  }
  /* "Read the forms" is marked by the learner: a table with some, or all,
     misread is noted, not sounded as a wrong answer (0.827). */
  {
    const read = { answerMode: "vread" };
    check("a table read with some misread is noted, not sounded wrong",
      verdictSound(read, false, false) === "noted" && verdictSound(read, true, false) === "correct",
      `${verdictSound(read, false, false)} / ${verdictSound(read, true, false)}`);
    check("and a typed answer that is wrong still sounds wrong", verdictSound({ answerMode: "ar" }, false, false) === "wrong",
      verdictSound({ answerMode: "ar" }, false, false));
    const len = runs(played("noted"));
    check("noted lasts long enough to be noticed", len >= 0.4, `${len.toFixed(2)}s`);
  }
  /* A tap on a matching tile is heard ten times in a grid of five, so it
     has to be over before the next tap. */
  {
    const len = runs(played("select"));
    check("a matching tile's tap is short", len <= 0.12, `${len.toFixed(2)}s`);
  }
  setSounds("off");
  check("off schedules nothing at all", played("correct").length === 0);
  setSounds("loud");

  /* Why a student has no cards, said the same way on all three screens
     that have to say it. Home and Progress used to tell someone already
     in a course to join one — Home with a button to do it with — while
     the Cards tab got it right, which is what three hand-written
     sentences buys you. */
  check("nobody in a course is told to join one",
    !/join/i.test(noCardsYet(1)) && !/join/i.test(noCardsYet(4)),
    `${noCardsYet(1)} / ${noCardsYet(4)}`);
  check("one course is one course, and it holds no cards",
    noCardsYet(1) === "You're in 1 course, but there are no cards in it yet.", noCardsYet(1));
  check("several courses agree with themselves",
    noCardsYet(3) === "You're in 3 courses, but there are no cards in them yet.", noCardsYet(3));
  /* Someone in no course is the one person the invitation is for. */
  check("and someone in none is invited to join",
    /join a course/i.test(noCardsYet(0)), noCardsYet(0));

  /* One sentence, three screens: the drift is what the helper exists to
     stop, so the source is checked for a second copy of it. */
  {
    const { readFileSync } = await import("node:fs");
    const src = readFileSync(path.resolve("src/ArabicTrainer.tsx"), "utf8");
    const invites = src.split("Join a course and").length - 1;
    check("the invitation is written once, not once per screen", invites === 1,
      `${invites} copies`);
    const uses = src.split("noCardsYet(").length - 1;
    /* Cards and Progress; the home screen has its own shorter line
       since 0.641 — see homeEmptySays. */
    check("and every screen that says it calls the same function", uses >= 3,
      `${uses} mentions, one of them the declaration`);

    /* Arriving somewhere starts at the top of it. jsdom reports every
       scrollTop as 0 whether or not anything reset it, so this cannot be
       checked by driving the app here — it is checked in a browser, and
       what is checked here is that the wiring is still present. Three
       scrollers, because the app has three: the page for the learner's
       tabs, the frame's own body for a space's tabs, and a screen's body
       for a screen that replaces another. */
    const shared = readFileSync(path.resolve("src/shared.tsx"), "utf8");
    check("the learner's tabs put the page back to the top",
      /useScrollTop\(`\$\{space\}:\$\{tab\}`\)/.test(src));
    check("a space's tabs put its own panel back",
      /useEffect\(\(\) => \{\s*if \(bodyRef\.current\) bodyRef\.current\.scrollTop = 0;\s*\}, \[tab\]\)/.test(shared));
    check("and a screen replacing another starts at its own top",
      /* Keyed on the title, or on a steadier key where Edit and Save
         change the title but not the place (0.523). */
      /const placeKey = scrollKey === undefined \? title : scrollKey;\s*useEffect\(\(\) => \{\s*if \(bodyRef\.current\) bodyRef\.current\.scrollTop = 0;\s*\}, \[placeKey\]\)/.test(shared));
  }

  /* The sound setting used to be a boolean and is now a level, and a
     document written before the change still says true. It has to keep
     working, and it has to mean loud rather than soft — the reason this
     became a choice at all is that "on" was too quiet to hear. */
  check("a sound setting stored as a boolean still means something",
    soundLevelOf(true) === "loud" && soundLevelOf(false) === "off",
    `${soundLevelOf(true)} / ${soundLevelOf(false)}`);
  check("and the three levels mean themselves",
    ["loud", "soft", "off"].every((l) => soundLevelOf(l) === l));
  check("a setting nobody wrote is loud, which is the new default",
    soundLevelOf(undefined) === "loud" && soundLevelOf(null) === "loud",
    `${soundLevelOf(undefined)} / ${soundLevelOf(null)}`);
  /* Anything unrecognised plays rather than falling silent: a learner who
     hears nothing assumes the app is broken, where one who hears something
     unexpected reaches for the setting. */
  check("something unrecognised is not silence", soundLevelOf("banana") === "loud");
  const stored2 = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
  /** @type {Record<string, any>} */
  const byId2 = Object.fromEntries(stored2.items.map((/** @type {any} */ i) => [i.id, i]));
  /* oldclient1 is ar + en + lat and has no recordings, so it supports the
     reading and writing types and none of the listening ones. */
  const card1 = byId2.oldclient1;
  const set = stored2.settings;

  const queue = [
    { id: card1.id, subId: null, type: "ar2en" },
    { id: card1.id, subId: null, type: "rec2en" },
    { id: card1.id, subId: null, type: "rec2ar" },
    { id: card1.id, subId: null, type: "en2ar" },
  ];
  const out2 = requeueUnaskable(queue, 1, stored2.items, set);

  check("the answered questions are left exactly as they were",
    out2[0] === queue[0], `first=${JSON.stringify(out2[0])}`);
  check("no listening exercise survives the rewrite",
    out2.every((/** @type {any} */ e) => !["rec2en", "rec2ar", "rec2attr"].includes(e.type)),
    out2.map((/** @type {any} */ e) => e.type).join(","));
  check("the question in front of you is replaced, not skipped",
    out2.length > 1 && out2[1].id === card1.id && out2[1].type !== "rec2en",
    out2.map((/** @type {any} */ e) => e.type).join(","));
  /* Prefer a question the card is not already being asked. Which type that
     turns out to be is the table's business — asserting the name of it here
     only pinned the order exercises are declared in, and broke the day a new
     one was added. What matters is that the substitute is a question this
     card is not already down for. */
  /* On a card that has earned more than one level: oldclient1 is still on
     recognition, where reading is the only question it has not been
     asked, and repeating that is what the next check is about. The walks
     above have been answering "I don't know", which closes levels, so the
     card is handed in with its bottom level mastered rather than read off
     the device — the rewrite reads states from the items it is given. */
  const done = { phase: "review", reps: 3, interval: 5, due: 0, updated: 5 };
  const card2 = reworded(byId2.tied1, { s: { ...lead(byId2.tied1).s, ar2en: done, match: done } });
  const one = requeueUnaskable(
    [
      { id: card2.id, subId: null, type: "ar2en" },
      { id: card2.id, subId: null, type: "rec2en" },
      { id: card2.id, subId: null, type: "en2ar" },
    ],
    1,
    stored2.items.map((/** @type {any} */ i) => (i.id === card2.id ? card2 : i)),
    set,
  );
  check("a substitute avoids what the card is already being asked",
    !!one[1] && !["ar2en", "en2ar", "rec2en"].includes(one[1].type),
    one.map((/** @type {any} */ e) => e.type).join(","));

  /* And when every alternative is already queued, repeat one rather than
     drop the practice — the card is still worth answering. */
  check("with nothing free it still substitutes rather than dropping",
    out2.length === queue.length, out2.map((/** @type {any} */ e) => e.type).join(","));

  /* A card with nothing but sound to offer, once the sound has gone: the
     entry goes rather than sitting in the queue unanswerable.

     Driven through the connection, which is the case this is really about —
     a queue built with a recording in it, carried into a tunnel. While the
     recording can still be played the question is perfectly askable and
     must be left exactly where it is, which is the check underneath. */
  const soundOnly = {
    ...reworded(card1, { id: "soundonly", en: "", lat: "", recs: [{ id: "z".repeat(64) }] }),
    id: "soundonly",
  };
  const soundQueue = [{ id: "soundonly", subId: null, type: "rec2ar" }];
  const withSound = stored2.items.concat([soundOnly]);

  const kept = requeueUnaskable(soundQueue, 0, withSound, set);
  check("a recording that can still be played is left alone",
    kept.length === 1 && kept[0].type === "rec2ar", JSON.stringify(kept));

  setOfflineNow(true);
  setAudibleClips(new Set());
  const dropped = requeueUnaskable(soundQueue, 0, withSound, set);
  setOfflineNow(false);
  setAudibleClips(null);
  check("and a card that can only be listened to drops out once it cannot be heard",
    dropped.length === 0, JSON.stringify(dropped));

  /* Unless the session holds a backup, which stands in so its length holds. */
  setOfflineNow(true);
  setAudibleClips(new Set());
  const backup = { id: card1.id, subId: null, type: "ar2en" };
  const covered = requeueUnaskable(soundQueue, 0, withSound, set, [backup]);
  setOfflineNow(false);
  setAudibleClips(null);
  check("a backup stands in for a card that can only be listened to",
    covered.length === 1 && covered[0] === backup, JSON.stringify(covered));

  /* Nothing to do when there is nothing to listen to. */
  const untouched = requeueUnaskable(queue.filter((e) => e.type === "ar2en"), 0, stored2.items, set);
  check("a queue with no listening exercises is returned unchanged",
    untouched.length === 1 && untouched[0].type === "ar2en");
}


/* ---- a conversation, met and practised ----
   The dialog feature end to end, through the real screens: a scene of
   four turns arrives the way every card arrives — from a teacher, over
   sync — and is then met in a session. Read through first, because a
   scene never opens with a blank, and afterwards drilled a line and a
   whole scene at a time.

   Nothing in it has a recording, which is the point: a silent scene
   supports every exercise there is.

   Filed in a deck of its own, so the session below is only this scene. A
   session drawn from everything would be a coin toss over which questions
   came up, and a test that passes four times in five is worse than none.

   Written rather than typed into the editor because making your own cards
   is switched off in this build — OWN_CARDS — so the learner's card sheet
   is not in the bundle to drive. What a teacher writes is checked where a
   teacher writes it, in tests/server.test.mjs. */
{
  /** The React-controlled value setter, the way a keystroke sets one. */
  const typeInto = (/** @type {any} */ el, /** @type {string} */ value) => {
    if (!el) return false;
    const proto = el.tagName === "TEXTAREA" ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype;
    const setter = must(Object.getOwnPropertyDescriptor(proto, "value"), "the value descriptor").set;
    must(setter, "the value setter").call(el, value);
    el.dispatchEvent(new w.Event("input", { bubbles: true }));
    return true;
  };

  /* Whatever the walk above left running, this starts from the home
     screen: a session on screen is a screen over the tabs, and clicking
     underneath it does nothing at all. */
  if (document.querySelector('[data-el="leave-session"]')) {
    click(document.querySelector('[data-el="leave-session"]'));
    await sleep(150);
    click(buttonNamed(/^Leave$/));
    await sleep(300);
  }

  const sceneSpeakers = ["Layla", "Karim"];
  /* With how each line sounds on it, so that reading the scene through has
     both things to reveal and they can be told apart. */
  const said = [
    { ar: "سلام", en: "peace", lat: "salaam", who: 0 },
    { ar: "وسلام", en: "and peace", lat: "wa salaam", who: 1 },
    { ar: "كيف حالك", en: "how are you", lat: "kayf haalak", who: 0 },
    { ar: "بخير", en: "well", lat: "bikhayr", who: 1 },
  ];
  const remote = must(remoteDocs.get(realToken), "the synced document");
  remote.data = {
    ...remote.data,
    items: remote.data.items.concat([
      {
        id: "scene1",
        kind: "dialog",
        ar: "",
        en: "At the door",
        lat: "",
        note: "Two neighbours meet in the morning",
        tags: ["Scenes"],
        speakers: sceneSpeakers,
        /* Nobody's part: the teacher wrote a scene worth holding up from
           either end and was not made to pick a side. The question picks
           one, and picks the other next time. */
        you: null,
        lines: said.map((l, i) => ({
          id: `sl${i + 1}`,
          who: l.who,
          ar: l.ar,
          en: l.en,
          lat: l.lat,
          /* The first line contains a word this learner already has, so
             the scene also becomes somewhere that word turned up. */
          uses: i === 0 ? ["oldclient1"] : [],
          recs: [],
        })),
        created: 2,
        updated: 9,
      },
    ]),
  };
  remote.etag = "e-scene";
  /* Fetched the way a learner fetches something new at once: Sync now, in
     the corner menu. It used to ride on the sync four seconds after the
     last answer, which a session no longer makes — answers go up when it
     stops, and this one had nothing left to send. */
  click(document.querySelector(".at-cornerbtn"));
  await sleep(150);
  click([...document.querySelectorAll(".at-cline .at-cact")][0] || null);
  await sleep(300);
  click(document.querySelector(".at-cornerbtn"));
  w.dispatchEvent(new w.Event("focus"));
  await sleep(1600);

  const doc = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
  const scene = (doc.items || []).find((/** @type {any} */ i) => i.id === "scene1");
  check("a conversation arrives as one card with its lines on it",
    !!scene && (scene.lines || []).length === 4 && (scene.speakers || []).length === 2,
    scene ? `${(scene.lines || []).length} lines` : "no dialog stored");
  check("with each turn carrying who said it, what it means and its own id",
    !!scene &&
      scene.lines.every((/** @type {any} */ l, /** @type {number} */ i) =>
        l.id && l.en === said[i].en && l.who === said[i].who) &&
      scene.lines.every((/** @type {any} */ l) => (l.recs || []).length === 0),
    scene ? JSON.stringify(scene.lines[0]).slice(0, 110) : "");
  /* Stored sparse, like every other unit: a line nobody has answered yet
     keeps no states at all, and they are put back on load. The states it
     earns by being answered are checked at the end of the session
     below. */
  check("and a turn nobody has answered yet is stored without a schedule",
    !!scene && scene.lines.every((/** @type {any} */ l) => Object.keys(l.s || {}).length === 0),
    scene ? JSON.stringify(scene.lines.map((/** @type {any} */ l) => Object.keys(l.s || {}).length)) : "");

  /* ---- practise it ---- */
  click(buttonNamed(/^Home$/));
  await sleep(300);
  await toTraining();
  click(buttonNamed(/Build a session|Choose what to practice|Pick cards/));
  await sleep(300);
  await sessionMode(/Regular/);
  check("the scene's own deck is there to practise from", await sessionModule(/Scenes/), sessionPills().join("|"));
  click([...document.querySelectorAll(".at-lengthgroup button")].find((b) => (b.textContent || "").trim() === "10"));
  await sleep(60);
  clickNamed(/^(Start|Choose a length)$/);
  await sleep(500);

  const instruction = () => (document.querySelector(".at-instruction") || {}).textContent || "";
  const checkBtn = () => document.querySelector('[data-el="check-button"]');
  const verdict = () => (document.querySelector('[data-el="verdict"]') || {}).textContent || "";
  const praised = () => /Correct|Good job|Nicely done|Great/.test(verdict());

  check("a session built from one conversation starts on that conversation",
    !!document.querySelector('[data-el="scene"]'), instruction() || "no question");
  /* The first thing a scene ever does is show itself. Nothing is marked,
     there is no way to be wrong, and the only way on is having read it. */
  check("and it opens by reading the scene through, not with a blank",
    /Read the scene/.test(instruction()) &&
      !document.querySelector('[data-el="dont-know-button"]') &&
      !document.querySelector('[data-el="answer-input"]'),
    `${instruction()} / ${(checkBtn() || {}).textContent || "no button"}`);
  check("the read-through shows every line with who said it, and no English yet",
    document.querySelectorAll('[data-el="scene-line"]').length === 4 &&
      document.querySelectorAll('[data-el="scene-line-meaning"]').length === 0 &&
      /Layla/.test(document.body.textContent || ""),
    `${document.querySelectorAll('[data-el="scene-line"]').length} lines shown, ${document.querySelectorAll('[data-el="scene-line-meaning"]').length} meanings`);
  /* The English is a tap on a line away, one line at a time (0.794), and
     a line under the heading says so. */
  check("a line under the heading says what tapping a line does",
    /Tap a line once for how it sounds, again for what it means/.test((document.querySelector('[data-el="scene-tap-hint"]') || {}).textContent || ""),
    (document.querySelector('[data-el="scene-tap-hint"]') || {}).textContent || "no hint");
  {
    /* Once for how it sounds, again for what it means, a third time shut
       (0.797) — one line at a time. */
    const taps = () => [...document.querySelectorAll('[data-el="scene-line"] [aria-expanded]')];
    const count = (/** @type {string} */ el) => document.querySelectorAll(`[data-el="${el}"]`).length;
    click(taps()[1]);
    await sleep(80);
    const said1 = (taps()[1].querySelector('[data-el="scene-line-said"]') || {}).textContent || "";
    check("tapping a line once shows how it sounds, and only that line's",
      count("scene-line-said") === 1 && count("scene-line-meaning") === 0 && said1.trim().length > 0,
      `${count("scene-line-said")} said, ${count("scene-line-meaning")} meant: ${said1}`);
    click(taps()[1]);
    await sleep(80);
    check("tapping it again adds what it means",
      count("scene-line-said") === 1 && count("scene-line-meaning") === 1,
      `${count("scene-line-said")} said, ${count("scene-line-meaning")} meant`);
    click(taps()[1]);
    await sleep(80);
    check("and a third tap closes it",
      count("scene-line-said") === 0 && count("scene-line-meaning") === 0,
      `${count("scene-line-said")} said, ${count("scene-line-meaning")} meant`);
  }
  check("and the way on says what it is", /read it/i.test((checkBtn() || {}).textContent || ""),
    (checkBtn() || {}).textContent || "no button");
  /* Two people, one down each side, so whose turn it is is seen rather
     than read. The opener leads and they alternate from there. */
  const sides = [...document.querySelectorAll('[data-el="scene-line"]')].map((el) =>
    el.classList.contains("side0") ? 0 : el.classList.contains("side1") ? 1 : null
  );
  check("a two-hander is laid out with one speaker down each side",
    !!document.querySelector('[data-el="scene"].sided') && sides.join("") === "0101",
    `${(document.querySelector('[data-el="scene"]') || {}).className || "no scene"} · ${sides.join(",")}`);

  click(checkBtn());
  await sleep(300);

  /* Then the questions themselves, each answered the way its own control
     is used. The walk records which ones turned up. */
  const met = new Set();
  for (let n = 0; n < 14 && document.querySelector(".at-instruction"); n++) {
    const asked = instruction();
    const order = document.querySelector('[data-el="answer-order"]');
    const self = document.querySelector('[data-el="answer-self"]');
    const selves = [...document.querySelectorAll('[data-el="answer-self"]')];
    const choices = document.querySelector('[data-el="answer-choices"]');
    if (/Read the scene/.test(asked)) {
      met.add("read-again");
      click(checkBtn());
      await sleep(250);
      continue;
    }
    if (/What does it mean/.test(asked) && choices) {
      /* A sentence of the scene, its meaning chosen: level one, beside
         reading it. The tile that is the meaning of the sentence shown. */
      met.add("meaning-pick");
      const shownAr = ((document.querySelector('[data-el="question-prompt-text"]') || {}).textContent || "").trim();
      const wanted = (said.find((l) => l.ar === shownAr) || {}).en;
      click([...choices.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === wanted) ||
        choices.querySelector("button"));
      await sleep(40);
    } else if (order) {
      met.add("order");
      /* Tapped into place, in the order the scene was written: the taps
         are the answer, so this is somebody getting it right. */
      for (const line of said) {
        /* Matched on the whole line, not on part of one: "سلام" sits
           inside "وسلام", and a substring match taps the wrong turn. */
        click(
          [...order.querySelectorAll("button")].find(
            (b) => ((b.querySelector(".at-arabic") || {}).textContent || "").trim() === line.ar
          )
        );
        await sleep(40);
      }
    } else if (self) {
      met.add("whole");
      /* The script is what is on screen; how it sounds and what it means
         are each a tap away. Both taken here, to prove they arrive — a
         reader would take one or neither. */
      check("reading a scene through shows the script and nothing else",
        document.querySelectorAll('[data-el="scene-line-text"]').length === 4 &&
          document.querySelectorAll('[data-el="scene-line-said"]').length === 0 &&
          document.querySelectorAll('[data-el="scene-line-meaning"]').length === 0,
        `${document.querySelectorAll('[data-el="scene-line-meaning"]').length} meanings up front`);
      check("how it sounds and what it means are taps on a line, not buttons for the whole scene",
        !document.querySelector('[data-el="reveal-meaning"]') && !document.querySelector('[data-el="reveal-said"]') &&
          !!document.querySelector('[data-el="scene-tap-hint"]'),
        (document.querySelector('[data-el="scene-tap-hint"]') || {}).textContent || "no hint");
      const lineTaps = () => [...document.querySelectorAll('[data-el="scene-line"] [aria-expanded]')];
      for (const el of lineTaps()) {
        click(el);
        await sleep(40);
      }
      await sleep(80);
      check("every line's first tap shows how it sounds",
        document.querySelectorAll('[data-el="scene-line-said"]').length === 4 &&
          document.querySelectorAll('[data-el="scene-line-meaning"]').length === 0,
        `${document.querySelectorAll('[data-el="scene-line-said"]').length} sounds shown`);
      for (const el of lineTaps()) {
        click(el);
        await sleep(40);
      }
      await sleep(80);
      check("and its second what it means",
        document.querySelectorAll('[data-el="scene-line-meaning"]').length === 4 &&
          document.querySelectorAll('[data-el="scene-line-said"]').length === 4,
        `${document.querySelectorAll('[data-el="scene-line-meaning"]').length} meanings shown`);
      /* And the reader says whether they followed it, because nobody else
         was in the room. */
      const answers = selves.map((b) => (b.textContent || "").trim());
      check("then the reader marks it themselves",
        answers.length === 2 && /^Not all of it$/.test(answers[0]) && /^Yes, all of it$/.test(answers[1]),
        answers.join(" | ") || "(nothing to answer with)");
      /* In the foot, where Continue is (0.824), and the only way on: no
         "I don't know" beside them. */
      check("the two answers are pinned in the foot, as Continue is",
        selves.every((b) => !!b.closest(".at-foot .at-answerbar")) && !document.querySelector('[data-el="dont-know-button"]'),
        selves.map((b) => (b.parentElement || {}).className).join(" | "));
      check("with no Check button to press after it",
        !checkBtn(), (checkBtn() || {}).textContent || "");
      /* One tap (0.822): "Yes, all of it" is the answer, the check and
         Continue at once, and no verdict comes up to say it was right. */
      const before = instruction() + "|" + ((document.querySelector('[data-el="progress"]') || {}).textContent || "");
      const yes = selves[1];
      click(yes);
      await sleep(60);
      /* The tap is seen to land before the next question (0.824). */
      check("the tapped answer shows it took, for a moment, before moving on",
        yes.classList.contains("at-selfpicked") && !!yes.querySelector("svg") &&
          selves[0].classList.contains("at-selfpassed") && !!document.querySelector('[data-el="answer-self"]'),
        `${yes.className} · ${selves[0].className}`);
      await sleep(SELF_WAIT);
      met.add("whole-marked");
      check("saying you followed the whole scene moves straight on, with no verdict",
        !document.querySelector('[data-el="verdict"]') && !document.querySelector('[data-el="answer-self"]') &&
          !/Correct|Good job|Nicely done|Great/.test(document.body.textContent || ""),
        `${before} → ${verdict() || instruction() || "ended"}`);
      continue;
    } else if (choices) {
      met.add("pick");
      /* The reply that actually comes next: the scene on screen ends with
         the blank, so the turn wanted is the one after the last line
         shown with words in it. Matched whole, since one line of this
         scene sits inside another. */
      const shown = [...document.querySelectorAll('[data-el="scene-line-text"]')].map(
        (e) => (e.textContent || "").trim()
      );
      const last = said.findIndex((l) => l.ar === shown[shown.length - 1]);
      const want = (said[last + 1] || {}).ar;
      click(
        [...choices.querySelectorAll("button")].find(
          (b) => ((b.querySelector(".at-arabic") || {}).textContent || "").trim() === want
        ) || choices.querySelector("button")
      );
      await sleep(40);
    } else {
      met.add(/mean/i.test(asked) ? "meaning" : "reply");
      typeInto(document.querySelector('[data-el="answer-input"]'), "something");
      await sleep(40);
    }
    click(checkBtn());
    await sleep(250);
    if (!document.querySelector('[data-el="verdict"]')) {
      check(`answering "${asked.slice(0, 34)}" produced a verdict`, false,
        (document.body.textContent || "").slice(0, 100).replace(/\s+/g, " "));
      break;
    }
    if (met.has("order") && !met.has("order-marked")) {
      met.add("order-marked");
      check("putting the lines back in the order they were said is marked right", praised(), verdict());
    }
    if (met.has("pick") && !met.has("pick-marked")) {
      met.add("pick-marked");
      check("choosing the reply that actually comes next is marked right", praised(), verdict());
    }
    click(buttonNamed(/^Continue$/));
    await sleep(250);
  }

  /* A scene nobody has read yet is on the bottom level of the ladder: it is
     read through, and read again for marking, and nothing harder. Putting
     it in order and choosing a reply wait until the reading is mastered,
     which no walk can be — so what is checked is that the reading is
     asked and marked, and that the harder questions are not. */
  check("a session on one new scene asks it to be read, and marks that",
    met.has("whole") && met.has("whole-marked"), [...met].join(", ") || "nothing asked");
  check("and asks nothing harder of it until the reading is mastered",
    !met.has("order") && !met.has("pick"), [...met].join(", "));
  check("and the scene is not read through twice in one session",
    !met.has("read-again"), [...met].join(", "));

  /* Answers are written to the device 600ms after the last one, so the
     document is read once that has had time to happen. Reading straight
     after the final Continue caught it mid-flight. */
  await sleep(900);
  const afterDoc = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
  const afterScene = (afterDoc.items || []).find((/** @type {any} */ i) => i.id === "scene1");
  const answered = (/** @type {any} */ u) =>
    Object.values((u && u.s) || {}).some((/** @type {any} */ st) => (st.reps || 0) > 0);
  check("what was answered is recorded against the line it was about",
    !!afterScene && (afterScene.lines || []).concat(formsIn(afterScene)).some(answered),
    afterScene ? JSON.stringify((afterScene.lines || []).map((/** @type {any} */ l) => Object.keys(l.s || {}).length)) : "");
  /* The read-through leaves nothing behind: it is an introduction, not an
     exercise, so there is nothing to schedule and nothing to store. */
  check("but the read-through is not scheduled, because it was never marked",
    !!afterScene && !("dlgread" in (lead(afterScene).s || {})),
    afterScene ? Object.keys(lead(afterScene).s || {}).join(",") : "");

  /* A scene of three exercises runs out inside the loop above, so what is
     on screen is the end of the session rather than the middle of one —
     and a finished session is a screen over the tabs, not a tab. */

  /* Keep going (0.656): above Done, the primary button, and it starts this
     session over the way it was built — the same one scene, the same ten
     questions — dealt afresh. */
  {
    const keep = document.querySelector('[data-el="keep-going-button"]');
    const done = document.querySelector('[data-el="done-button"]');
    check("the end of a built session offers Keep going above Done, as the primary button",
      !!keep && !!done && keep.parentElement === done.parentElement &&
        !!(keep.compareDocumentPosition(done) & 4) && /primary/.test(keep.className) && !/primary/.test(done.className),
      `keep:${!!keep} done:${!!done} ${keep ? keep.className : ""}`);
    /* The line above is in plain words (0.703). */
    check("the end of a session does not talk about gaps",
      !/Every gap/.test(document.body.textContent || ""), (document.body.textContent || "").slice(0, 200));
    if (keep) {
      click(keep);
      await sleep(300);
      const again = instruction();
      check("and Keep going starts the same session again, on the scene",
        !!document.querySelector('[data-el="leave-session"]') && /scene|lines|follow|read|missing/i.test(again), again);
      click([...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Leave session") || null);
      await sleep(300);
    }
  }
  if (buttonNamed(/^Done$/)) {
    click(buttonNamed(/^Done$/));
    await sleep(250);
  }
  click(buttonNamed(/^Home$/));
  await sleep(200);
}

/* ---- leaving a session and starting another ----
   The bug this was written for: a session was built out of orderings that
   left ties — everything due ranks together, everything nobody has been
   wrong about is equally easy — and the ties kept whatever order the
   document happened to hold. Nothing in building one ever rolled a die,
   so leaving half way through and starting again gave back the same
   questions in the same order, for good.

   Six sessions, each abandoned on the first question. They do not have to
   differ from each other one by one — with a handful of cards two draws
   can coincide — but six identical ones is the old behaviour exactly. */
{
  /* Whatever is on screen from the walk above. */
  if (document.querySelector('[data-el="leave-session"]')) {
    click(document.querySelector('[data-el="leave-session"]'));
    await sleep(150);
    click(buttonNamed(/^Leave$/));
    await sleep(300);
  }
  click(buttonNamed(/^Home$/));
  await sleep(300);

  /** What a session opens with, as a string.
   *
   *  The answer surface is part of it, not just the prompt: a matching grid
   *  puts its words where an answer goes and asks nothing above them, so
   *  reading the prompt alone made every grid in the app look like the same
   *  question and this guard went blind to a whole exercise. */
  const queueNow = () => {
    const el = document.querySelector('[data-el="session-count"]');
    const asked = (document.querySelector(".at-instruction") || {}).textContent || "";
    const prompt = (document.querySelector('[data-el="question-prompt"]') || {}).textContent || "";
    const answer = (document.querySelector(".at-answerbox") || {}).textContent || "";
    return `${(el || {}).textContent || "?"}|${asked}|${prompt}|${answer}`.replace(/\s+/g, " ");
  };

  const openings = [];
  for (let n = 0; n < 6; n++) {
    click(buttonNamed(/^Practice(?! this)/));
    await sleep(450);
    if (!document.querySelector(".at-instruction")) {
      check("a session starts from the home screen", false,
        (document.body.textContent || "").slice(0, 90).replace(/\s+/g, " "));
      break;
    }
    openings.push(queueNow());
    /* Left in the middle, which is the whole point: nothing is answered,
       so nothing about the cards has changed and the next session is
       built from exactly the same state. */
    click(document.querySelector('[data-el="leave-session"]'));
    await sleep(150);
    click(buttonNamed(/^Leave$/));
    await sleep(350);
  }

  check("six sessions built from the same cards are not one session six times",
    new Set(openings).size > 1,
    `${new Set(openings).size} distinct opening(s): ${openings[0] || "none"}`);
  check("and every one of them actually started", openings.length === 6, `${openings.length} started`);
}

/* ---- an answer already marked is recorded however the session ends ----
   (0.771; docs/AUDIT-stability-0.759.md #1, 0.601 #1 and #18.) The mark
   was written by Continue alone, so leaving with a verdict on screen threw
   the answer away while the dialog said "Answers so far are already
   saved"; and two presses of Continue with no redraw between them marked
   it twice and skipped the next question. */
{
  const answered = () => {
    const doc = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
    return Object.values((doc && doc.log) || {}).reduce((/** @type {number} */ n, v) => n + (typeof v === "number" ? v : 0), 0);
  };
  click(buttonNamed(/^Practice(?! this)/));
  await sleep(400);
  const before = answered();
  click(buttonNamed(/^I don't know$/));
  await sleep(200);
  check("a verdict is up to leave on", !!document.querySelector('[data-el="verdict"]'));
  click(document.querySelector('[data-el="leave-session"]'));
  await sleep(150);
  check("Leave says the answer on screen is kept",
    /this one too/.test(document.body.textContent || ""), (document.body.textContent || "").slice(0, 200));
  click(buttonNamed(/^Leave$/));
  await sleep(1200);
  check("leaving with a verdict up records that answer", answered() === before + 1, `${before} → ${answered()}`);

  click(buttonNamed(/^Practice(?! this)/));
  await sleep(400);
  const count = () => ((document.querySelector('[data-el="session-count"]') || {}).textContent || "").trim();
  const at = answered();
  const shown = count();
  click(buttonNamed(/^I don't know$/));
  await sleep(200);
  const go = document.querySelector('[data-el="continue-button"]');
  check("Continue is up", !!go);
  click(go);
  click(go);
  await sleep(1200);
  check("two presses of Continue mark the answer once", answered() === at + 1, `${at} → ${answered()}`);
  /* A miss is not counted as a question done (sessionCount), so what
     shows the move is the next question, up and unanswered. */
  check("and the next question is up, unanswered",
    !document.querySelector('[data-el="verdict"]') && !!document.querySelector('[data-el="leave-session"]'),
    `${shown} → ${count()}`);

  /* ---- put away with a verdict up (0.831) ----
     The answer is recorded and sent to the account as the app goes, and
     coming back finds it still on screen. The trip to the account used to
     be made a moment before the answer was recorded, so it carried
     everything but that answer, or was not made at all. */
  const sentLogs = /** @type {number[]} */ ([]);
  const fetchBefore = anyGlobal.fetch;
  anyWindow.fetch = anyGlobal.fetch = (/** @type {any} */ input, /** @type {any} */ opts = {}) => {
    if (String(input).includes("/api/sync") && (opts.method || "GET") === "POST") {
      const data = (JSON.parse(opts.body || "{}").data) || {};
      sentLogs.push(Object.values(data.log || {}).reduce((/** @type {number} */ n, v) => n + (typeof v === "number" ? v : 0), 0));
    }
    return fetchBefore(input, opts);
  };
  /** @param {boolean} hidden */
  const setHidden = (hidden) => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => (hidden ? "hidden" : "visible") });
    Object.defineProperty(document, "hidden", { configurable: true, get: () => hidden });
    document.dispatchEvent(new w.Event("visibilitychange"));
  };
  const away = answered();
  click(buttonNamed(/^I don't know$/));
  await sleep(200);
  setHidden(true);
  await sleep(300);
  check("putting the app away with a verdict up records that answer", answered() === away + 1, `${away} → ${answered()}`);
  check("and sends it to the account then, with the answer in it",
    sentLogs.length > 0 && sentLogs[sentLogs.length - 1] === away + 1, `sent ${JSON.stringify(sentLogs)}, on the device ${answered()}`);
  setHidden(false);
  await sleep(300);
  check("coming back finds the answer still on screen", !!document.querySelector('[data-el="verdict"]'));
  click(document.querySelector('[data-el="flag-button"]'));
  await sleep(150);
  const flagText = document.body.textContent || "";
  check("where nothing may change what was saved: not \"should have been accepted\" or \"too easy\"",
    !/My answer should have been accepted|This was too easy/.test(flagText) && /Something else/.test(flagText));
  click(buttonNamed(/Back to the question/));
  await sleep(150);
  click(document.querySelector('[data-el="continue-button"]'));
  await sleep(1200);
  check("and Continue then moves on without marking it twice",
    answered() === away + 1 && !document.querySelector('[data-el="verdict"]'), `${away} → ${answered()}`);
  delete (/** @type {any} */ (document)).visibilityState;
  delete (/** @type {any} */ (document)).hidden;
  anyWindow.fetch = anyGlobal.fetch = fetchBefore;

  click(document.querySelector('[data-el="leave-session"]'));
  await sleep(150);
  click(buttonNamed(/^Leave$/));
  await sleep(300);
}

/* ---- pausing a timed session ----
   A clock that cannot be stopped turns a knock at the door into lost
   minutes. Pausing holds the countdown and the bar where they are and
   hides the question, so the pause is not free thinking time; carrying on
   picks up with the same time left. A counted session has nothing to
   pause, so it offers nothing. */
{
  click(buttonNamed(/^Practice(?! this)/));
  await sleep(400);
  check("a counted session has no pause, because nothing is running out",
    !!document.querySelector(".at-instruction") && !document.querySelector('[data-el="session-pause"]'));
  click(document.querySelector('[data-el="leave-session"]'));
  await sleep(150);
  click(buttonNamed(/^Leave$/));
  await sleep(300);

  await toTraining();
  click(buttonNamed(/Build a session|Choose what to practice|Pick cards/));
  await sleep(300);
  await sessionMode(/Regular/);
  await sessionModule(/Introductions/);
  const groups = [...document.querySelectorAll(".at-lengthgroup")];
  const minutesGroup = groups.find((g) => /Minutes/.test(g.textContent || ""));
  click(minutesGroup && [...minutesGroup.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "2"));
  await sleep(60);
  clickNamed(/^(Start|Choose a length)$/);
  await sleep(400);

  const clockText = () => ((document.querySelector('[data-el="session-count"]') || {}).textContent || "").trim();
  const pauseBtn = () => document.querySelector('[data-el="session-pause"]');
  check("a timed session counts down and offers a pause beside the bar",
    /^\d+:\d\d$/.test(clockText()) && !!pauseBtn(), `${clockText()} / ${pauseBtn() ? "pause" : "no pause"}`);

  /* The clock is all that redraws as it runs. It used to tick in the
     trainer, twice a second, rebuilding the whole session screen to move
     one number. React hands a node a new props object whenever the
     component that draws it draws again with a new handler — the way out
     has an inline one — so counting the objects the way out has carried
     counts the trainer's renders. A background refresh landing in the
     window is two at most; the old tick was five. */
  {
    /** @param {Element | null} el */
    const reactProps = (el) => {
      const key = el ? Object.keys(el).find((k) => k.startsWith("__reactProps$")) : undefined;
      return el && key ? /** @type {Record<string, unknown>} */ (/** @type {unknown} */ (el))[key] : null;
    };
    const exit = document.querySelector('[data-el="leave-session"]');
    const from = clockText();
    const carried = new Set();
    for (let i = 0; i < 22; i++) {
      carried.add(reactProps(exit));
      await sleep(100);
    }
    check("the clock ticks without redrawing the session around it",
      !!reactProps(exit) && clockText() !== from && carried.size <= 3,
      reactProps(exit)
        ? `${carried.size - 1} redraws of the session in 2.2s, clock ${from} → ${clockText()}`
        : "no React props on the way out — this check needs a new way to count renders");
  }

  click(pauseBtn());
  await sleep(100);
  const held = clockText();
  const root = document.querySelector(".at");
  check("pausing hides the question and says it is paused",
    !!root && root.classList.contains("paused") && !!document.querySelector('[data-el="session-paused"]'),
    root ? root.className : "no root");
  check("and the pause button turns into play",
    (pauseBtn() || { getAttribute: () => null }).getAttribute("aria-label") === "Carry on",
    (pauseBtn() || { getAttribute: () => "no button" }).getAttribute("aria-label") || "");
  await sleep(1600);
  check("while paused the clock does not move", clockText() === held, `${held} then ${clockText()}`);

  click(buttonNamed(/^Carry on$/));
  await sleep(100);
  check("carrying on brings the question back with the time it had",
    !!root && !root.classList.contains("paused") && clockText() === held &&
      !!document.querySelector(".at-instruction"),
    `${held} then ${clockText()}`);
  await sleep(1600);
  check("and the clock runs again", clockText() !== held, `${held} then ${clockText()}`);

  click(document.querySelector('[data-el="leave-session"]'));
  await sleep(150);
  click(buttonNamed(/^Leave$/));
  await sleep(300);
  click(buttonNamed(/^Home$/));
  await sleep(300);
}

/* The seeded words this file's walks lean on, both ways round, for a walk
   that has to answer a choice question right rather than by draw. Longest
   first, so "books" is found before "book" in a prompt that says Books. */
const FIXTURE_PAIRS = [
  ["كتاب", "book"], ["كتب", "books"], ["بيت", "house"], ["باب", "door"],
  ["شمس", "sun"], ["قمر", "moon"], ["نجم", "star"], ["ورد", "roses"],
];
/** @param {Element[]} tiles @param {string} shown */
const rightTile = (tiles, shown) => {
  const said = shown.trim().toLowerCase();
  const pair = [...FIXTURE_PAIRS]
    .sort((a, b) => b[1].length - a[1].length)
    .find(([ar, en]) => said === ar || said === en);
  if (!pair) return null;
  const want = said === pair[0] ? pair[1] : pair[0];
  return tiles.find((b) => (b.textContent || "").trim().toLowerCase() === want) || null;
};

/* ---- a word, and the phrase it turns up in ----
   The seeded course holds كتاب and "الكتاب كبير", and the phrase says it
   teaches the word. What that link is worth is the whole of this block:
   the word can be chosen out of the phrase before it has to be written
   into it, and the phrase is shown after any question about the word
   rather than only the two built out of it.

   Driven through Ultimate, which asks every type a card supports, so
   which questions come up is not a draw — everything else about a session
   now is. The climbed cards are what have those types open, and
   Ultimate leaves a Cleared or Learnt card out until it is due (0.450), so
   they are marked high priority for this walk — a card asked for by name
   comes whatever its schedule — and the marks taken off at the end. */
/* The two climbed cards, and كتاب, up the same two levels and not due either. */
const PICKED_OUT = ["tied1", "tied2", "srvk111111111111"];
/** Mark or clear high priority on cards, through the learner's card list. */
const setPriority = async (/** @type {string[]} */ ids, /** @type {boolean} */ on) => {
  click(buttonNamed(/^Cards$/));
  await sleep(400);
  for (const id of ids) {
    click(must(document.querySelector(`.at-cardgrid .at-minicard[data-card="${id}"]`), `the tile of ${id}`));
    await sleep(350);
    click(must(buttonNamed(on ? /^Practise this first$/ : /Practising first — tap to stop/), `the priority button on ${id}`));
    await sleep(300);
    backOut();
    await sleep(350);
  }
};
{
  if (document.querySelector('[data-el="leave-session"]')) {
    click(document.querySelector('[data-el="leave-session"]'));
    await sleep(150);
    click(buttonNamed(/^Leave$/));
    await sleep(300);
  }
  await setPriority(PICKED_OUT, true);
  click(buttonNamed(/^Home$/));
  await sleep(300);
  await toTraining();
  click(buttonNamed(/Build a session|Choose what to practice|Pick cards/));
  await sleep(300);
  await sessionMode(/Ultimate/);
  await sessionModule(/Lesson 1/);
  clickNamed(/^(Start|Choose a length)$/);
  await sleep(500);

  const instruction = () => (document.querySelector(".at-instruction") || {}).textContent || "";
  const prompt = () => (document.querySelector('[data-el="question-prompt"]') || {}).textContent || "";
  let sawPicker = false;
  let pickerOptions = 0;
  let pickerHadTheWord = false;
  /* The matching grid, met on the way past: it answers nothing this walk is
     about, but it is a question the session now deals, and worth reporting
     on where it is met. */
  /** @type {Awaited<ReturnType<typeof playGrid>>} */
  let grid = false;
  let sawWhereItTurnedUp = 0;
  let sawOnAPlainQuestion = false;
  let whereNotLast = false;
  let sawUnderAGap = false;
  /* The two that put four whole cards up and ask which one: the meanings
     of the word on screen, and the word a meaning belongs to. What is
     checked of each is that its tiles are drawn from the right side of the
     card — an English tile set in the script's size and direction is the
     bug this catches. */
  /** @type {{options: number, script: number} | null} */
  let meaningTiles = null;
  /** @type {{options: number, script: number} | null} */
  let wordTiles = null;
  /* And the on-screen keys, which need a question asking for the script.
     Ultimate asks every exercise a card has open, and one of these cards
     has the writing open, so one comes up here without being hunted. */
  let sawKeys = false;
  /* Whether the frame came up. Not one of the things this walk waits for —
     it is one card among several and a session has a budget, so hunting it
     here only exhausts the turns — but worth knowing, because what is
     checked about it below is worth nothing if it never came up. */
  let sawFrame = false;
  /* Whether "Choose the meaning" left anything behind. It puts up the word
     and its meaning between the question and the answer, and used to end
     with no Learn more at all — the box showed whatever the exercise offers
     as a hint *during* the question, and that one offers none. */
  /** @type {{ box: boolean, said: string } | null} */
  let alsoOnMeaning = null;

  /* Walk until this block has met everything it asserts, rather than for a
     fixed number of turns.

     A count was a bad measure twice over. A session does not end when the
     queue is walked once — a question given up on comes round again — so no
     cap reaches the end of one; and Ultimate shuffles, so a cap that only
     just covered the queue decided by draw whether the one question this
     block is about fell inside it. Every exercise added to the app tightened
     that, and adding the thirteenth is what made it fail. */
  const metEverything = () =>
    sawPicker && !!grid && sawWhereItTurnedUp > 0 && sawOnAPlainQuestion && sawKeys &&
    !!meaningTiles && !!wordTiles;
  let asked_ = 0;
  for (let n = 0; n < 120 && !metEverything() && document.querySelector(".at-instruction"); n++) {
    asked_ = n + 1;
    const asked = instruction();
    const gapped = /____/.test(prompt());
    const choices = document.querySelector('[data-el="answer-choices"]');
    const contextQuestion = gapped || /phrase/i.test(asked);

    const scriptField = document.querySelector(".at-answerbox .at-input.ar");
    if (scriptField && !sawKeys) sawKeys = await checkKeys(scriptField);
    /* The frame, recognised by its own words rather than by the name that
       fills it — which one that is is the very thing under test. */
    if (/اسمي|My name is/.test(prompt() + " " + document.body.textContent)) sawFrame = true;

    if (choices && gapped) {
      /* Move one: the gentle half of the gap-fill. The word is chosen out
         of a few before it ever has to be spelled into the gap. */
      sawPicker = true;
      const options = [...choices.querySelectorAll("button")];
      pickerOptions = options.length;
      pickerHadTheWord = options.some((b) => (b.textContent || "").includes("كتاب"));
      click(options[0]);
      await sleep(40);
    } else if (choices) {
      const tiles = [...choices.querySelectorAll("button")];
      const seen = {
        options: tiles.length,
        script: tiles.filter((b) => !!b.querySelector(".at-arabic")).length,
      };
      if (/Choose the meaning/.test(asked)) meaningTiles = seen;
      if (/Choose the word/.test(asked)) wordTiles = seen;
      /* The right tile where the walk knows it, and the first where it does
         not. Tapping the first blindly missed كتاب twice on its first level
         whenever the draw put a wrong tile there, which shuts the level the
         gap-fill sits on, and the walk then waited for a question the app
         was right not to ask. Which tile comes first is a draw this walk is
         not about. */
      click(rightTile(tiles, (document.querySelector('[data-el="question-prompt-text"]') || {}).textContent || "") || tiles[0]);
      await sleep(40);
    } else if (document.querySelector('[data-el="answer-match"]')) {
      grid = (await playGrid()) || grid;
    } else if (document.querySelector('[data-el="answer-input"]')) {
      /* كتاب's first level, written: what it means, read or heard (only
         كتاب has a recording here). Answered right, for the reason the
         tiles above are: giving up on one of these twice running shuts
         the level the gap-fill sits on, and whether the gap-fill comes up
         before that is the order of the queue, which is a draw. Every
         other written question is still given up on. */
      const shownText = ((document.querySelector('[data-el="question-prompt-text"]') || {}).textContent || "").trim();
      const firstLevel = /Write in English/.test(asked) && shownText === "كتاب" || /Listen, then write it in English/.test(asked);
      const box = /** @type {any} */ (document.querySelector('[data-el="answer-input"]'));
      if (firstLevel && box) {
        const setValue = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the input's value descriptor").set;
        must(setValue, "the input's value setter").call(box, "book");
        box.dispatchEvent(new w.Event("input", { bubbles: true }));
        await sleep(40);
        click(document.querySelector('[data-el="check-button"]'));
        await sleep(200);
      } else {
        click(buttonNamed(/^I don't know$/));
        await sleep(200);
      }
    } else if (document.querySelector('[data-el="check-button"]')) {
      click(document.querySelector('[data-el="check-button"]'));
      await sleep(200);
    }
    if (!document.querySelector('[data-el="verdict"]')) {
      click(document.querySelector('[data-el="check-button"]'));
      await sleep(250);
    }

    /* Move two: what the answer screen says about where the word lives.
       Under "Learn more", which is where everything that is not the
       answer lives, opened with a tap. */
    const moreToggle = document.querySelector('[data-el="also-heading"]');
    if (moreToggle) {
      click(moreToggle);
      await sleep(40);
    }
    const more = document.querySelector('[data-el="also"]');
    if (/Choose the meaning/.test(asked) && !alsoOnMeaning) {
      alsoOnMeaning = {
        box: !!more,
        said: ((document.querySelector('[data-el="also-hint"]') || {}).textContent || "")
          .replace(/\s+/g, " ").trim(),
      };
    }
    if (more) {
      const where = document.querySelector('[data-el="also-context"]');
      if (where && /الكتاب كبير/.test(where.textContent || "")) {
        sawWhereItTurnedUp += 1;
        if (!contextQuestion) sawOnAPlainQuestion = true;
        if (more.lastElementChild !== where) whereNotLast = true;
      }
      if (where && gapped) sawUnderAGap = true;
    }
    click(buttonNamed(/^Continue$/));
    await sleep(200);
  }

  /* If the walk ran out of turns, everything below is reporting on half a
     session and the failures under it are noise. Said here, once, with the
     question it gave up on. */
  check("the walk met every question this block is about, without running out of turns",
    metEverything(),
    `${asked_} answered, last on "${instruction()}" — picker:${sawPicker} grid:${!!grid} context:${sawWhereItTurnedUp} plain:${sawOnAPlainQuestion} keys:${sawKeys} frame:${sawFrame}`
      .replace(/\s+/g, " "));
  check("a question asking for the script was reached, so the keys were looked at",
    sawKeys, "no card in this deck has the writing open");

  /* The gentlest question there is: the word, and four meanings to choose
     between. It is where a card starts, so every card in the deck is asked
     it. */
  /* The third field. The question showed the word and the answer showed
     its meaning, so how it is pronounced is the one thing nobody said —
     and where the box had nothing at all, it is now what is in it. */
  check("choosing what a word means still leaves something worth knowing behind",
    !!alsoOnMeaning && alsoOnMeaning.box,
    !alsoOnMeaning
      ? "that question never came up"
      : alsoOnMeaning.box
        ? "the box was there"
        : "the question was asked and left nothing behind");
  check("which is the field the question never showed",
    !!alsoOnMeaning && /pronounced/.test(alsoOnMeaning.said),
    (alsoOnMeaning && alsoOnMeaning.said) || "(nothing in the box)");

  check("a word can be met by choosing what it means, out of a few",
    !!meaningTiles && meaningTiles.options > 1,
    meaningTiles ? `${meaningTiles.options} meanings offered` : "never asked");
  check("and the meanings are set as meanings, not as words in the script",
    !!meaningTiles && meaningTiles.script === 0,
    meaningTiles ? `${meaningTiles.script} of ${meaningTiles.options} tiles in the script` : "never asked");
  /* And the other way round, a level up. */
  check("a word can be chosen out of a few from its meaning",
    !!wordTiles && wordTiles.options > 1,
    wordTiles ? `${wordTiles.options} words offered` : "never asked");
  check("and those tiles are the words themselves, in the script",
    !!wordTiles && wordTiles.script === wordTiles.options,
    wordTiles ? `${wordTiles.script} of ${wordTiles.options} tiles in the script` : "never asked");

  /* The matching grid, which every card can be asked because it wants
     nothing but a word and a meaning. */
  check("a session deals the matching grid alongside everything else",
    !!grid && grid.words > 1, grid ? `${grid.words} words, ${grid.meanings} meanings` : "never dealt");
  check("and puts up more meanings than words, so the last pair is never free",
    !!grid && grid.meanings > grid.words, grid ? `${grid.words} words, ${grid.meanings} meanings` : "never dealt");
  check("a half-paired grid is not an answer to it",
    !!grid && grid.checkedEarly, String(grid && grid.checkedEarly));
  /* Pairing runs from the first tile down, so this is also the guard on
     the first one: the tiles are held by where they are, and a grid whose
     first meaning counted as "unpaired" could never be finished. */
  check("and pairing them all is, and gets marked",
    !!grid && grid.marked, String(grid && grid.marked));
  check("with no Learn more under it, which could only ever speak of one word",
    !!grid && grid.marked && !grid.learnMore, String(grid && grid.learnMore));
  /* Half the pairs above were begun from the meanings, and the grid was
     finished and marked all the same: a learner reading down the right-hand
     column starts there rather than crossing the screen first. */
  check("a pair in the grid can be begun from either side",
    !!grid && grid.fromRight > 0,
    grid ? `${grid.fromRight} of ${Math.floor(grid.words / 2)} pairs made meaning first` : "never dealt");
  /* Reported four times in one evening: two tiles reading alike cannot be
     told apart by anybody, a right pairing is as likely to be marked wrong
     as right, and both learners gave up and pressed "I don't know". */
  check("no two meanings in a grid read alike, which would make it a guess",
    !!grid && new Set(grid.meaningText || []).size === (grid.meaningText || []).length,
    grid ? (grid.meaningText || []).join(" · ") : "never dealt");
  /* The two lists are two columns, the language being learnt first and
     English second — which the stylesheet lays side by side at every width.
     jsdom has no layout to measure, so what is checked here is the order
     the columns are written in; that they sit beside each other rather than
     stacking is measured in a browser. */
  check("the words are one column and the meanings another, in that order",
    !!grid && grid.columns === 2 && grid.firstColumn === "words",
    grid ? `${grid.columns} columns, first holds ${grid.firstColumn}` : "never dealt");

  /* And what is never in one: a frame, whose hole is filled only for the
     card being asked, and a value, which is in the deck to fill somebody
     else's sentence rather than to be told apart from four other words. */
  check("no frame and no value ever stands in the grid",
    !!grid && !/\{\{|Raphael|Victor|رافائيل|فيكتور|My name is/.test(grid.text || ""),
    (grid && grid.text) ? (grid.text || "").replace(/\s+/g, " ").slice(0, 90) : "never dealt");

  check("a word can be chosen out of the phrase before it has to be written into it",
    sawPicker, sawPicker ? "the gap was offered as a choice" : "no question offered it");
  check("and the choice is between a few real words, one of them right",
    pickerOptions > 1 && pickerHadTheWord, `${pickerOptions} offered, the right one among them: ${pickerHadTheWord}`);
  check("the phrase a word turns up in is shown after the question",
    sawWhereItTurnedUp > 0, `shown after ${sawWhereItTurnedUp} answers`);
  check("including after questions that are not about the phrase at all",
    sawOnAPlainQuestion,
    sawOnAPlainQuestion
      ? "which is the thing that changed: the link pays out everywhere now"
      : "it only paid out on the questions built from it");
  /* At the foot of "Learn more", under the short blocks — until 0.445 it
     opened the box. */
  check("and it is the last thing under Learn more",
    sawWhereItTurnedUp > 0 && !whereNotLast,
    whereNotLast ? "something sat below it" : `last each of the ${sawWhereItTurnedUp} times`);
  /* But not under the gap itself, whose phrase is still at the top of the
     screen: a learner reported it as the prompt shown again. */
  check("and not after a gap question, whose phrase is still on the screen",
    !sawUnderAGap, sawUnderAGap ? "the phrase was shown twice" : "shown once, at the top");

  if (document.querySelector('[data-el="leave-session"]')) {
    click(document.querySelector('[data-el="leave-session"]'));
    await sleep(150);
    click(buttonNamed(/^Leave$/));
    await sleep(300);
  }
  await setPriority(PICKED_OUT, false);
  check("the marks put on for this walk come off again",
    document.querySelectorAll(".at-cardgrid .at-minipri").length === 0,
    `${document.querySelectorAll(".at-cardgrid .at-minipri").length} still marked`);
}

/* ---- a frame remembers which of its names it has been met with ----

   A name like Raphael is never drilled on its own — "what does Raphael
   mean" is not a question — so it has no progress anywhere to read, and the
   frame is the only place it is ever met. That is what this record is for:
   a value with no ladder of its own may stand one level above the highest
   it has already been seen at, so nobody is asked to write a sentence
   containing a word they have never been shown. Written on any answer,
   right or wrong, because the question is whether they have seen it.

   A session of its own, on the deck the frame is actually in. The walk
   above is dealt from Lesson 1, which the frame is not in — hunting it
   there only ran the turns out, and a check that fires on some runs and not
   others is one that will stop firing without saying so.

   The rule itself is checked in tests/variables.test.mjs, over every
   combination rather than the one a session happens to deal. What is
   checked here is the wiring: that a real question, answered in the real
   app, leaves the record the rule reads. */
{
  if (document.querySelector('[data-el="leave-session"]')) {
    click(document.querySelector('[data-el="leave-session"]'));
    await sleep(150);
    click(buttonNamed(/^Leave$/));
    await sleep(300);
  }
  click(buttonNamed(/^Home$/));
  await sleep(300);
  await toTraining();
  click(buttonNamed(/Build a session|Choose what to practice|Pick cards/));
  await sleep(300);
  await sessionMode(/Ultimate/);
  check("the deck the frame is in can be practised on its own", await sessionModule(/Introductions/),
    sessionPills().join(" | "));
  clickNamed(/^(Start|Choose a length)$/);
  await sleep(500);

  /* The question comes up filled: the hole is filled before anybody sees
     it, and a visible {{friend}} is the bug this whole gate could have
     introduced. */
  const shown = (document.body.textContent || "").replace(/\s+/g, " ");
  check("a frame is asked with its hole filled, and never with the braces showing",
    /\u0627\u0633\u0645\u064a|My name is/.test(shown) && !/\{\{/.test(shown),
    shown.slice(0, 120));
  /* And the deck's three cards are one question's worth, not three: the two
     names in it are values, and a hand-built session used to drill them as
     cards in their own right — which a dealt one has never done, and which
     is the one thing "practised on its own" is switched off to prevent. */
  const counter = (shown.match(/\d+ \/ \d+/) || ["(no counter)"])[0];
  check("and the names that fill it are not themselves asked",
    counter === "1 / 1", `${counter} — the deck holds a frame and the two names that fill it`);

  /* Answer it, however it was asked. */
  const choices = document.querySelector('[data-el="answer-choices"]');
  if (choices) {
    click([...choices.querySelectorAll("button")][0]);
    await sleep(60);
  } else if (document.querySelector('[data-el="answer-input"]')) {
    click(buttonNamed(/^I don't know$/));
    await sleep(200);
  }
  if (!document.querySelector('[data-el="verdict"]')) {
    click(document.querySelector('[data-el="check-button"]'));
    await sleep(250);
  }
  click(buttonNamed(/^Continue$/));
  /* Answers reach the device 600ms after the last one; read once that has
     had time to happen, as the scene walk above does. */
  await sleep(900);

  const raw = w.localStorage.getItem("arabic-trainer:arabic-trainer-v3");
  const doc = raw ? JSON.parse(raw) : { items: [] };
  const frame = (doc.items || []).find((/** @type {any} */ i) => /k444444444444/.test(i.id || ""));
  const met = lead(frame).met || {};
  const keys = Object.keys(met);
  check("answering it records which name it was asked with",
    keys.length > 0 && keys.every((k) => /^friend:srvk[56]/.test(k)),
    JSON.stringify(met));
  check("at the level the question stood on",
    keys.every((k) => Number.isInteger(met[k]) && met[k] >= 1 && met[k] <= 4),
    JSON.stringify(met));

  /* And no card without a hole keeps one: the first cut of this wrote an
     empty record onto every card in the document the moment it was
     answered. */
  const forms = (doc.items || []).flatMap((/** @type {any} */ i) =>
    formsIn(i).concat(i.lines || []));
  check("while a card with no hole in it keeps no such record",
    forms.every((/** @type {any} */ f) => !f.met || Object.keys(f.met).length > 0) &&
      forms.some((/** @type {any} */ f) => /k111111111111/.test(f.id || "") && !f.met),
    `${forms.filter((/** @type {any} */ f) => f.met).length} of ${forms.length} forms carry one`);

  if (document.querySelector('[data-el="leave-session"]')) {
    click(document.querySelector('[data-el="leave-session"]'));
    await sleep(150);
    click(buttonNamed(/^Leave$/));
    await sleep(300);
  }
}

/* ---- a card the learner asks for ----
   High priority is the one place a learner overrides the schedule: they
   mark a card in their own card list and it is in the very next session,
   however far off its review was. Driven through the real screens, because
   what makes it worth having is that the mark reaches the session — and
   between the two sit the ready count, the card list and the builder. */
{
  if (document.querySelector('[data-el="leave-session"]')) {
    click(document.querySelector('[data-el="leave-session"]'));
    await sleep(150);
    click(buttonNamed(/^Leave$/));
    await sleep(300);
  }
  click(buttonNamed(/^Cards$/));
  await sleep(400);

  const tileOf = (/** @type {Element} */ el) => el && el.closest(".at-minicard");
  const firstTile = must(document.querySelector(".at-cardgrid .at-minicard"), "a card to mark");
  const marked = (firstTile.textContent || "").slice(0, 24);
  click(firstTile);
  await sleep(350);

  const markBtn = buttonNamed(/^Practise this first$/);
  check("a learner can mark a card high priority from their own card list", !!markBtn,
    (document.body.textContent || "").slice(-160).replace(/\s+/g, " "));
  click(markBtn);
  await sleep(300);
  check("and the button then says how to take it off",
    !!buttonNamed(/Practising first — tap to stop/),
    (document.body.textContent || "").slice(-120).replace(/\s+/g, " "));

  backOut();
  await sleep(350);
  const priTiles = [...document.querySelectorAll(".at-cardgrid .at-minipri")];
  check("the list says which card it was", priTiles.length === 1,
    `${priTiles.length} tiles marked`);
  const priTile = priTiles.length ? tileOf(priTiles[0]) : null;
  check("and it is the one that was marked",
    !!priTile && (priTile.textContent || "").includes(marked.trim().slice(0, 8)),
    `${(priTile && priTile.textContent) || "none"} vs ${marked}`);

  /* And into a session, which is the whole point of the mark. A marked
     card opens the session, so the first question is about it. */
  click(buttonNamed(/^Home$/));
  await sleep(400);
  click(buttonNamed(/^Practice(?! this)/));
  await sleep(500);
  const asked = (document.querySelector('[data-el="question-prompt"]') || {}).textContent || "";
  const answers = (document.querySelector(".at-answerbox") || {}).textContent || "";
  /* Which card the first question is about, not merely that there is one.
     This used to check that a session had started at all — which it would
     have done with or without the mark, so the one thing the mark is for
     was the one thing nobody was asking about. The card's own script is
     what names it: it is on the tile that was marked and on the screen it
     is asked on, whichever way round the question goes. */
  const scriptOf = (/** @type {string} */ s) =>
    (s.match(/[؀-ۿݐ-ݿЀ-ӿ]+/) || [""])[0];
  const markedScript = scriptOf(marked);
  /* By the card each is about, where both say: a listening question shows
     no script, so the words alone failed this whenever the marked card's
     first question happened to be heard rather than read. */
  const markedId = priTile ? priTile.getAttribute("data-card") || "" : "";
  const askedId = (document.querySelector(".at-exercise") || { getAttribute: () => "" }).getAttribute("data-card") || "";
  /* Or stands in the grid that opens it, which is a question about every
     word in it: on its second level since 0.833, the marked card is asked
     the matching grid, and a grid is dealt on whichever of its words comes
     first. */
  const gridText = (document.querySelector('[data-el="answer-match"]') || {}).textContent || "";
  check("a marked card opens the very next session",
    (!!markedScript && gridText.includes(markedScript)) || (markedId && askedId
      ? markedId === askedId
      : !!markedScript && `${asked} ${answers}`.includes(markedScript)),
    `marked ${markedScript || marked} (${markedId || "no id"}) · asked ${asked.slice(0, 40)} (${askedId || "no id"}) · ${answers.slice(0, 60)}`);

  /* Take the mark off again and the card list agrees. Marked for ever is
     what the setting says it is, so the way out has to work. */
  click(document.querySelector('[data-el="leave-session"]'));
  await sleep(150);
  click(buttonNamed(/^Leave$/));
  await sleep(350);
  click(buttonNamed(/^Cards$/));
  await sleep(400);
  click(must(document.querySelector(".at-cardgrid .at-minipri"), "the marked tile").closest(".at-minicard"));
  await sleep(350);
  click(must(buttonNamed(/Practising first — tap to stop/), "the button that clears it"));
  await sleep(300);
  backOut();
  await sleep(350);
  check("clearing the mark takes it off the card list",
    document.querySelectorAll(".at-cardgrid .at-minipri").length === 0,
    `${document.querySelectorAll(".at-cardgrid .at-minipri").length} still marked`);
  check("and the question it was asked was about a real card",
    asked.length > 0 || answers.length > 0,
    `prompt=${asked.slice(0, 40)} answers=${answers.slice(0, 40)}`);
}

/* ---- every exercise a card could be asked, on the teacher's card ----
   A teacher writing cards could not see what a student is actually asked.
   The foot of a card in the teaching space now lists every exercise that
   card could be asked, one button each, with the ones it cannot do out of
   reach and saying what they are waiting for. Pressing one runs that
   question for real, through the screen a student is asked on.

   The seeded phrase is the card to look at: script and meaning, no
   recording, and it teaches the word — so it can be read and written and
   not heard, which is the split this is here to show. */
{
  if (document.querySelector('[data-el="leave-session"]')) {
    click(document.querySelector('[data-el="leave-session"]'));
    await sleep(150);
    click(buttonNamed(/^Leave$/));
    await sleep(300);
  }

  /* First: it is gone from the student's side, where it was built by
     mistake. A learner opening their own card gets the card. */
  click(buttonNamed(/^Cards$/));
  await sleep(400);
  click(document.querySelector(".at-cardgrid .at-minicard"));
  await sleep(300);
  check("a student's card screen does not offer exercises to try",
    document.querySelectorAll(".at-try").length === 0,
    `${document.querySelectorAll(".at-try").length} on the learner's card`);
  backOut();
  await sleep(250);

  /* Into the teaching space, which this person now teaches in: from where
     you are, at the top of the page (0.601), under the space's own row. */
  click(document.querySelector('[data-el="where-you-are"]'));
  await sleep(200);
  const toTeaching = [...document.querySelectorAll(".at-wheremode")]
    .find((b) => /^Teach$/.test(b.textContent || ""));
  check("a teacher can reach the teaching space", !!toTeaching,
    [...document.querySelectorAll(".at-wheremode")].map((b) => b.textContent).join(",") || "no sheet");
  click(toTeaching);
  await sleep(700);

  /* The teaching space's own Cards tab. Both spaces have one, and the
     learner's nav is still in the document behind this, so the tab is
     taken from inside the frame rather than by name alone. */
  /* The space is a screen over the app, which is what "bare" marks. The
     learner's own nav and card list are still in the document behind it,
     so everything below is looked for inside the frame. */
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  /* Since 0.550 the space's cards are under Material, chosen there with
     its own Decks / Cards tabs. */
  click(frameButtons(frame).find((b) => /^Material$/.test((b.textContent || "").trim())) || null);
  await sleep(500);
  const teachTabs = frameButtons(frame).filter((b) => /^Cards$/.test((b.textContent || "").trim()));
  check("the teaching space has a Cards tab of its own", teachTabs.length > 0,
    [...document.querySelectorAll('.at-dock [role="tab"]')].map((b) => b.textContent).join("|"));
  click(teachTabs[teachTabs.length - 1]);
  await sleep(500);
  const teachTiles = [...frame.querySelectorAll(".at-minicard")];
  const phraseTile = teachTiles.find((t) => (t.textContent || "").includes("The book is big"));
  check("their own cards are listed there", !!phraseTile,
    teachTiles.map((t) => (t.textContent || "").slice(0, 18)).join(" | ") || "no cards");
  click(phraseTile);
  await sleep(450);

  /* A teacher's card opens in the card editor itself, locked: the same
     screen as editing it, every field in a disabled fieldset — decks
     included. The card opens over the space rather than inside its frame,
     so it is taken as the last one in the document. */
  const teachRead = [...document.querySelectorAll(".at-screen.cardform")].pop();
  check("a teacher's card opens in the card editor, locked, decks and all",
    !!teachRead && !!teachRead.querySelector("fieldset.at-cardlock[disabled]") &&
      /Modules/.test(teachRead.textContent || "") && !document.querySelector(".at-readout"),
    teachRead ? (teachRead.textContent || "").replace(/\s+/g, " ").slice(0, 120) : "(no card screen)");
  /* And where it stands with students, beside Edit: the app's own menu
     button, the height of the buttons beside it, opening the app's own
     menu of what can be done from here. A card saved before there were
     statuses is published, and says so. */
  const statusBtn = /** @type {HTMLButtonElement | null} */ ([...document.querySelectorAll(".at-statusmenu .at-statusbtn")].pop() || null);
  check("a teacher's card says where it stands with students, beside Edit",
    !!statusBtn && /Published/.test(spokenName(statusBtn)) && statusBtn.classList.contains("at-btn") &&
      statusBtn.classList.contains("sm") && !document.querySelector(".at-statusmenu select") &&
      /Published/.test(statusBtn.textContent || "") && !statusBtn.classList.contains("iconly"),
    statusBtn ? `${statusBtn.className}: ${spokenName(statusBtn)}` : "(no status button)");
  if (statusBtn) click(statusBtn);
  await sleep(100);
  /* In the app's one panel since 0.690: a row per choice, the one that
     holds now ticked. */
  const statusLines = [...document.querySelectorAll(".at-statussheet .at-sheetact")]
    .map((b) => `${((b.querySelector("b") || {}).textContent || "").trim()}${b.classList.contains("on") ? " ✓" : ""}`);
  check("and it opens the app's panel of what can be done from there, the status now ticked",
    statusLines.join(" | ") === "Published ✓ | Draft | Ready for review", statusLines.join(" | ") || "(no panel)");
  /* Each row with its line (0.740, the owner's choice): no Unpublish step. */
  const statusNotes = [...document.querySelectorAll(".at-statussheet .at-sheetact")]
    .map((b) => ((b.querySelector("i") || {}).textContent || "").trim());
  check("each status row says what it does, and none is red",
    statusNotes.join(" | ") === "Students see it. | Takes it back from students. | Takes it back from students. Marked to be checked." &&
      !document.querySelector(".at-statussheet .at-sheetact.danger"),
    statusNotes.join(" | ") || "(no lines)");
  click(document.querySelector('.at-statussheet [aria-label="Close"]'));
  await sleep(100);
  /* On the title's own line since 0.484, as icons, each named out loud,
     with Export by the "This card" heading rather than among them. */
  const cardHead = statusBtn && statusBtn.closest(".at-screenhead");
  const headButtons = cardHead ? [...cardHead.querySelectorAll(".at-screenaction button")] : [];
  /* Icons, each named — but the status, which says itself in words. */
  check("and its buttons are icons on the card's title line, each with a name, the status in words",
    !!cardHead && !cardHead.classList.contains("below") &&
      !!cardHead.querySelector(".at-screenaction .at-statusmenu") &&
      headButtons.length > 0 && headButtons.every((b) => !!b.getAttribute("aria-label") &&
        (b.classList.contains("at-statusbtn") || !(b.textContent || "").trim())) &&
      !headButtons.some((b) => /Export/.test(b.getAttribute("aria-label") || "")),
    headButtons.map((b) => b.getAttribute("aria-label") || (b.textContent || "").trim()).join(" | ") || "(no header)");
  /* Read, the card opens with the card itself (0.732, the owner's 4a):
     its word large, how it is said and what it means, Export behind its
     three dots; "This card", the advanced box and the stars wait for Edit. */
  {
    const hero = /** @type {any} */ ((teachRead || document).querySelector(".at-cardhero"));
    check("a card being read opens with its word, how it is said and what it means, at the top",
      !!hero && (hero.querySelector(".at-cardheroword") || {}).textContent === "الكتاب كبير" &&
        (hero.querySelector(".at-cardherolat") || {}).textContent === "il-kitaab kbiir" &&
        (hero.querySelector(".at-cardheroen") || {}).textContent === "the book is big" &&
        !hero.closest("fieldset"),
      hero ? (hero.textContent || "").trim() : "(no card at the top)");
    const heads = teachRead ? [...teachRead.querySelectorAll('[role="tabpanel"]:not([hidden]) .at-formnum')].map((h) => (h.textContent || "").trim()) : [];
    check("and no This card heading, no advanced box and no Export by a heading",
      !heads.includes("This card") && !/Build an advanced card/.test((teachRead || {}).textContent || "") &&
        !(teachRead || document).querySelector('[aria-label="Export this card"]'),
      heads.join(" | "));
    const { readFileSync: readCss } = await import("node:fs");
    check("and the stylesheet hides a field's star while the card is read",
      /fieldset\.at-cardlock:disabled \.at-reqstar \{ display:\s*none; \}/.test(readCss(path.resolve("src/teaching.css"), "utf8")));
    /* Since 0.761 (the owner's 15) the dots are on the top line, beside
       the status, with no outline: they act on the whole card. */
    const dots = /** @type {any} */ (teachRead && teachRead.querySelector('.at-screenhead .at-screenaction [aria-label="More for this card"]'));
    check("and its three dots, on the top line with no outline, work while it is only read",
      !!dots && !dots.disabled && dots.classList.contains("bare") && !(hero && hero.querySelector('[aria-label="More for this card"]')),
      dots ? (dots.disabled ? "dimmed" : dots.className) : "(no dots on the top line)");
    click(dots);
    await sleep(150);
    const lines = [...document.querySelectorAll(".at-moresheet .at-sheetact b")].map((x) => (x.textContent || "").trim());
    check("and hold Export", lines.includes("Export"), lines.join(" | ") || "(no sheet)");
    click(document.querySelector('.at-moresheet [aria-label="Close"]'));
    await sleep(150);
    /* One page and its exercises (0.760, the owner's 1a and 8b). */
    const readTabNames = [...(teachRead || document).querySelectorAll(".at-cardtabs [role=tab]")].map((t) => (t.textContent || "").trim());
    check("a card being read has two tabs, Card and Exercises",
      readTabNames.join("|") === "Card|Exercises", readTabNames.join("|") || "(no tabs)");
    /* A word with one form: no table under the box, which says its grammar
       on the grey line (0.760, the owner's 5a and 9a). */
    const heroKind = ((teachRead || document).querySelector('.at-cardhero [data-el="kind-line"]') || {}).textContent || "";
    check("a one-form word has no forms table, and its grammar is on the grey line in its box",
      !(teachRead || document).querySelector(".at-readforms") &&
        ![...(teachRead || document).querySelectorAll(".at-formnum")].some((n) => (n.textContent || "").trim() === "Forms") &&
        /singular/i.test(heroKind) && /masculine/i.test(heroKind),
      `${heroKind || "(no line)"} · ${(teachRead || document).querySelector(".at-readforms") ? "a table" : "no table"}`);
    check("and the card names what is not filled in on one line at most",
      (teachRead || document).querySelectorAll('[data-el="read-unfilled"]').length <= 1 &&
        ((teachRead || document).textContent || "").split("Not filled in").length <= 2,
      `${(teachRead || document).querySelectorAll('[data-el="read-unfilled"]').length} lines`);
    /* A word with no vowel marks says so in one amber line under the box,
       with no heading, and a link to fix it (0.760, the owner's 6a). */
    const improve = (teachRead || document).querySelector('[data-el="card-to-improve"]');
    check("a word written without vowel marks says so in one short line under its box, with Add harakat, This word doesn't have harakat and no heading",
      !!improve && !improve.querySelector(".at-formnum") && !/thing to improve/.test(improve.textContent || "") &&
        /^No harakat yet\. Add harakat · This word doesn't have harakat$/.test((improve.textContent || "").trim()) &&
        !!improve.querySelector(".at-formneed.unmet") &&
        !improve.previousElementSibling && !(teachRead || document).querySelector('[data-el="editor-no-marks"]'),
      improve ? (improve.textContent || "").trim() : "(no line)");
    click(improve && [...improve.querySelectorAll("button, [role=button]")].find((x) => /Add harakat/.test(x.textContent || "")));
    await sleep(300);
    const nowOn = [...document.querySelectorAll(".at-screen.cardform")].pop();
    const editHeads = nowOn ? [...nowOn.querySelectorAll('[role="tabpanel"]:not([hidden]) .at-formnum')].map((h) => (h.textContent || "").trim()) : [];
    check("and Add harakat turns the screen to editing, with This card and the advanced box back",
      !!nowOn && !nowOn.querySelector("fieldset.at-cardlock[disabled]") && editHeads.includes("This card") &&
        /Build an advanced card/.test(nowOn.textContent || "") && !nowOn.querySelector(".at-cardhero"),
      editHeads.join(" | ") || "(no screen)");
    click(nowOn && nowOn.querySelector('.at-screenhead .at-back[aria-label="Cancel"]'));
    await sleep(300);
    check("and Cancel goes back to reading it",
      !!document.querySelector(".at-screen.cardform fieldset.at-cardlock[disabled]") && !!document.querySelector(".at-cardhero"),
      "(not read again)");
  }

  const tries = () => /** @type {HTMLButtonElement[]} */ ([...document.querySelectorAll(".at-try")]);
  check("a card in the teaching space lists the exercises it could be asked",
    tries().length > 1, `${tries().length} offered`);
  const enabled = tries().filter((b) => !b.disabled);
  const disabled = tries().filter((b) => b.disabled);
  check("the ones it has the data for can be pressed", enabled.length > 0,
    `${enabled.length} of ${tries().length}`);
  /* The phrase has no recording, so every listening exercise is here and
     out of reach — the half that had to be built deliberately rather than
     by leaving them out. */
  check("and the ones it cannot do are shown too, out of reach",
    disabled.length > 0, `${disabled.length} greyed out`);
  check("each of those says what it is waiting for",
    disabled.every((b) => /Needs /.test(b.textContent || "")),
    disabled.map((b) => (b.textContent || "").replace(/\s+/g, " ").trim()).slice(0, 2).join(" | "));
  check("a recording is what the listening ones are waiting for",
    disabled.some((b) => /recording/.test(b.textContent || "")),
    disabled.map((b) => (b.textContent || "").replace(/\s+/g, " ").trim()).join(" | ").slice(0, 110));
  check("and a button nobody can press still names itself",
    disabled.every((b) => /—/.test(b.getAttribute("aria-label") || "")),
    (disabled[0] && disabled[0].getAttribute("aria-label")) || "");

  /* Pressing one runs that question, on the teacher's own card, through
     the screen a student is asked on. */
  const before = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
  click(enabled[0]);
  await sleep(600);
  check("pressing one runs that question on the teacher's own card",
    !!document.querySelector(".at-instruction") &&
      /الكتاب كبير/.test((document.querySelector('[data-el="question-prompt"]') || {}).textContent || ""),
    ((document.querySelector(".at-instruction") || {}).textContent || "no question") +
      " · " + ((document.querySelector('[data-el="question-prompt"]') || {}).textContent || ""));
  /* One question has no "how far through are you". "1 / 1" and a bar that
     can only be empty or full answer a question nobody asked. */
  check("and it says nothing about how far through you are",
    !document.querySelector('[data-el="session-count"]') &&
      !document.querySelector('[data-el="session-progress"]'),
    `${document.querySelector('[data-el="session-count"]') ? "count " : ""}${
      document.querySelector('[data-el="session-progress"]') ? "bar" : ""}` || "neither");
  check("but the way out is still there",
    !!document.querySelector('[data-el="leave-session"]'),
    document.querySelector('[data-el="leave-session"]') ? "the close button" : "nothing to close it with");

  /* Answering it puts the teacher back on the card it was about. There is
     no score to show and nothing left to do, so the screen that used to
     say so was a tap between the answer and the card. */
  click(buttonNamed(/^I don't know$/) || document.querySelector('[data-el="check-button"]'));
  await sleep(300);
  check("a trial question can be answered", !!document.querySelector('[data-el="verdict"]'),
    (document.body.textContent || "").slice(0, 70).replace(/\s+/g, " "));
  click(buttonNamed(/^Continue$/));
  await sleep(700);
  check("and Continue goes straight back, with no screen in between",
    !/That's the exercise/.test(document.body.textContent || ""),
    (document.body.textContent || "").slice(0, 70).replace(/\s+/g, " "));
  const landed = cardOnScreen();
  check("landing on the card that was being tested",
    !!landed && cardSays(landed).includes("الكتاب كبير") &&
      !document.querySelector(".at-instruction"),
    landed ? cardSays(landed).replace(/\s+/g, " ").slice(0, 70) : "no card open");
  check("with its exercises there to try again",
    document.querySelectorAll(".at-try").length > 1,
    `${document.querySelectorAll(".at-try").length} offered`);

  /* And the other way out — closing it unanswered — asks nothing and
     lands in the same place. */
  click(tries().filter((b) => !b.disabled)[0]);
  await sleep(600);
  click(document.querySelector('[data-el="leave-session"]'));
  await sleep(500);
  check("leaving a trial asks no questions",
    !buttonNamed(/^Leave$/) && !/Leave this session/.test(document.body.textContent || ""),
    (document.body.textContent || "").slice(0, 80).replace(/\s+/g, " "));
  const backOnCard = cardOnScreen();
  check("and it goes back to the card it was asked about",
    !!backOnCard && cardSays(backOnCard).includes("الكتاب كبير") &&
      !document.querySelector(".at-instruction"),
    backOnCard ? cardSays(backOnCard).replace(/\s+/g, " ").slice(0, 70) : "no card open");

  /* And nothing about it was recorded. The card is the teacher's own
     material, not something this device is learning. */
  const after = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
  check("a trial leaves the document exactly as it found it",
    JSON.stringify(after.items) === JSON.stringify(before.items),
    `${(after.items || []).length} cards before and after`);
  check("and adds nothing to the day's count",
    JSON.stringify(after.log) === JSON.stringify(before.log),
    `${JSON.stringify(after.log)} vs ${JSON.stringify(before.log)}`);

  /* ---- Save, and Cancel ----
     Save keeps the card open to go on with it; the cross in the top left
     leaves editing, asking first only when something is unsaved. Every
     save is this card, under its own id. */
  const cardId = (phraseTile && phraseTile.getAttribute("data-card")) || "";
  click(cardEdit());
  await sleep(400);
  await openKind();
  const editorOpen = () => !!document.querySelector(".at-screen.cardform");
  /* Since 0.520 Edit and Save float in the bottom corner, and the title
     line holds nothing on the right while the card is written. */
  check("Edit opens the card editor, with Save floating in the corner and nothing on its title line",
    editorOpen() && !!buttonNamed(/^Save as draft$/) && !buttonNamed(/^Save and exit$/) && !buttonNamed(/^Status/) &&
      (/** @type {Element} */ (buttonNamed(/^Save as draft$/))).classList.contains("at-fab") &&
      !document.querySelector(".at-screen.cardform .at-screenaction button"),
    editorOpen() ? [...document.querySelectorAll(".at-screen.cardform button.at-fab, .at-screen.cardform .at-screenaction button")].map(spokenName).join(" | ") : "(no editor)");
  /* Nothing changed yet, so there is nothing to save. */
  const saveOff = () => isOff(buttonNamed(/^Save as draft$/));
  check("Save is off until something changes", !!saveOff(),
    `Save ${isOff(buttonNamed(/^Save as draft$/)) ? "off" : "on"}`);
  /* And beside it, Save and publish: before Save in the row, so Save keeps
     the corner, and off whenever Save is. */
  const fabNames = () => [...document.querySelectorAll(".at-screen.cardform button.at-fab")].map(spokenName);
  check("Save and publish floats beside Save, off with it",
    fabNames().join(" | ") === "Save as draft | Save and publish" && isOff(buttonNamed(/^Save and publish$/)),
    fabNames().join(" | "));
  /* And a tap on it says so, rather than nothing happening. */
  clickNamed(/^Save as draft$/);
  await sleep(150);
  const snackSays = () => ((document.querySelector(".at-snack") || {}).textContent || "").trim();
  check("and tapping it says there is nothing to save", /No changes to save/.test(snackSays()), snackSays() || "(nothing said)");
  /* A change anywhere in the card turns them on: a word added to the
     first box with something written in it. */
  const noteBox = () => /** @type {HTMLInputElement | HTMLTextAreaElement | null} */ (
    [...document.querySelectorAll(".at-screen.cardform input:not([type]), .at-screen.cardform input[type=text], .at-screen.cardform textarea")]
      .find((b) => !!(/** @type {any} */ (b)).value && !(/** @type {any} */ (b)).closest("fieldset[disabled]")) || null);
  /** @param {HTMLInputElement | HTMLTextAreaElement | null} box @param {string} v */
  const typeOn = (box, v) => {
    if (!box) return;
    const proto = box.tagName === "TEXTAREA" ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype;
    must(Object.getOwnPropertyDescriptor(proto, "value"), "the value descriptor").set?.call(box, v);
    box.dispatchEvent(new w.Event("input", { bubbles: true }));
  };
  /* A card from before every card had a name is asked for one first. */
  await nameIt();
  const firstBox = noteBox();
  typeOn(firstBox, `${firstBox ? firstBox.value : ""} x`);
  await sleep(150);
  check("and come on once something has", !!firstBox && !saveOff(), firstBox ? "typed in a box" : "(no box to type in)");
  takeSaves = true;
  const savesBefore = savedCards.length;
  clickNamed(/^Save as draft$/);
  await sleep(500);
  /* Saving goes back to reading the card as saved (0.520). */
  check("Save saves the card and goes back to reading it",
    savedCards.length === savesBefore + 1 && !!buttonNamed(/^Edit$/) && !buttonNamed(/^Save as draft$/),
    `${savedCards.length - savesBefore} saved · ${buttonNamed(/^Edit$/) ? "reading" : "still editing"}`);
  click(cardEdit());
  await sleep(400);
  await openKind();
  /* Its description folded to one row while it has none (0.735), and
     written here so the card is saved with one. */
  const descBlock = () => /** @type {any} */ (document.querySelector('.at-screen.cardform [data-el="editor-description"]'));
  const descEnBox = () => /** @type {any} */ (document.querySelector('.at-screen.cardform input[aria-label="Description in English"]'));
  const descBox = () => /** @type {any} */ (document.querySelector('.at-screen.cardform [data-el="editor-description"] input[aria-label="Description"]'));
  check("a card with no description, being written, shows it as one row with Add",
    !!descBlock() && !!descBlock().querySelector(".at-descrow") && !descEnBox(),
    descBlock() ? (descBlock().textContent || "").trim() : "(no description)");
  click(descBlock() && [...descBlock().querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Add"));
  await sleep(200);
  /* Both: the English is kept only beside one in the language itself. */
  typeOn(descBox(), "فيه صفحات");
  await sleep(100);
  typeOn(descEnBox(), "where you buy books");
  await sleep(150);
  typeOn(noteBox(), `${(noteBox() || { value: "" }).value}y`);
  await sleep(150);
  clickNamed(/^Cancel$/);
  await sleep(300);
  const asked = /Discard your changes\?/.test(document.body.textContent || "");
  check("with a change unsaved, the cross asks whether to discard it", asked, asked ? "asked" : "(not asked)");
  clickNamed(/^Cancel$/);
  await sleep(200);
  clickNamed(/^Save as draft$/);
  await sleep(500);
  const both = savedCards.slice(savesBefore);
  check("and a second Save saves the same card again",
    both.length === 2 && !!both[0].id && both[0].id === both[1].id &&
      (!cardId || both[0].id === cardId),
    both.map((c) => c.id).join(", "));
  check("and with it saved the card is read again, Edit in the corner",
    !!buttonNamed(/^Edit$/) && !buttonNamed(/^Save as draft$/),
    [...document.querySelectorAll(".at-fab")].map(spokenName).join(" | "));
  /* Save and publish: the same save, asking to be published, and back to
     reading the card as Save is. A plain Save never asks. */
  click(cardEdit());
  await sleep(400);
  await openKind();
  check("a card saved with a description opens to be written with its boxes showing",
    (savedCards[savedCards.length - 1]?.forms || [])[0]?.descEn === "where you buy books" &&
      !!descEnBox() && descEnBox().value === "where you buy books" && !!descBox() && descBox().value === "فيه صفحات" &&
      !(descBlock() && descBlock().querySelector(".at-descrow")),
    `${JSON.stringify((savedCards[savedCards.length - 1]?.forms || [])[0]?.descEn)} · ${descEnBox() ? descEnBox().value : "(no box)"}`);
  typeOn(noteBox(), `${(noteBox() || { value: "" }).value}z`);
  await sleep(150);
  clickNamed(/^Save and publish$/);
  await sleep(500);
  const asks = savedPublish.slice(savesBefore);
  check("Save and publish saves the card asking for it to be published, and goes back to reading it",
    asks.length === 3 && !asks[0] && !asks[1] && asks[2] && savedCards[savedCards.length - 1].id === both[0].id &&
      !!buttonNamed(/^Edit$/) && !buttonNamed(/^Save and publish$/),
    `${asks.join(", ")} · ${buttonNamed(/^Edit$/) ? "reading" : "still editing"}`);
  clickNamed(/^Back$/);
  await sleep(400);
  takeSaves = false;
}

/* ---- one meaning is one question ----
   A card may mean two things — "book / notebook" — and both are right when
   the question is what it means. Asked for the word instead, the meaning is
   the question, and showing both asked neither: the prompt read as one
   English phrase with a slash through the middle of it, and a card that
   means two things gave away more of itself than the question meant to.

   Driven through the teacher's own trial, because that asks one named
   exercise rather than whichever one a shuffled queue reaches. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const teachTabs = frameButtons(frame).filter((b) => /^Cards$/.test(b.textContent || ""));
  click(teachTabs[teachTabs.length - 1]);
  await sleep(500);

  const wordTile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => (t.textContent || "").includes("كتاب"));
  /* Listed under one of them: a tile names the card, and every meaning
     it accepts is on the card itself. */
  check("the card that means two things is listed with one of them",
    !!wordTile && /Book/.test(wordTile.textContent || "") && !/Notebook/.test(wordTile.textContent || ""),
    wordTile ? (wordTile.textContent || "").replace(/\s+/g, " ").slice(0, 60) : "no tile");
  click(wordTile);
  await sleep(450);

  const toScript = [...document.querySelectorAll(".at-try")]
    .find((b) => /^Try English → Arabic$/.test(b.getAttribute("aria-label") || ""));
  check("writing it from its meaning is one of the exercises offered", !!toScript,
    [...document.querySelectorAll(".at-try")].map((b) => b.getAttribute("aria-label")).join(" | "));
  click(toScript);
  await sleep(600);

  const prompt = () =>
    ((document.querySelector('[data-el="question-prompt"]') || {}).textContent || "").replace(/\s+/g, " ").trim();

  /* The line above it, while a question is on screen. It named the card —
     "Write this card in Arabic" — which is the thing underneath it,
     and it lowered the language's own name, which is a name wherever it
     lands. */
  const asked = () =>
    ((document.querySelector(".at-instruction") || {}).textContent || "").replace(/\s+/g, " ").trim();
  check("the line above the question says what to do, without naming the card",
    asked() === "Write in Arabic", asked() || "(no instruction)");
  /* Which of the two it is depends on how often the card has been asked
     this, and this one has been through a session already — so what is
     checked is that it is one of them and whole, rather than which. */
  check("the question shows one meaning, not the pair",
    ["Book", "Notebook"].includes(prompt()),
    `${prompt() || "(no prompt)"} · ${(document.querySelector(".at-instruction") || {}).textContent || ""}`);

  /* And what is accepted is untouched: the answer is the word, and the
     question narrowing to one meaning does not narrow that. */
  const scriptInput = document.querySelector('[data-el="answer-input"]');
  check("with the script asked for in the answer box",
    !!scriptInput && scriptInput.getAttribute("lang") === "ar-PS",
    scriptInput ? `lang=${scriptInput.getAttribute("lang")}` : "no answer input");
  if (scriptInput) {
    const setter = must(
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
      "the input's value descriptor",
    ).set;
    must(setter, "the input's value setter").call(scriptInput, card.ar);
    scriptInput.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(60);
    click(buttonNamed(/^Check$/));
    await sleep(300);
    check("and the word itself is still the answer",
      /Correct|Good job|Nicely done|Great/.test((document.querySelector('[data-el="verdict"]') || {}).textContent || ""),
      (document.querySelector('[data-el="verdict"]') || {}).textContent || "(no verdict)");
    click(buttonNamed(/^Continue$/));
    await sleep(700);
  } else {
    click(document.querySelector('[data-el="leave-session"]'));
    await sleep(500);
  }
}

/* ---- a misspelt answer says which letter ----

   "Not quite" and the word underneath was the whole of what a misspelling
   came back with, and on a script a learner is still learning to read,
   finding the one letter that differs is most of the work and the part
   they are least able to do. One letter is wrong; the screen now says
   which — in what they wrote, and in the answer, because a letter left
   out has no mark on their side at all. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const teachTabs = frameButtons(frame).filter((b) => /^Cards$/.test(b.textContent || ""));
  click(teachTabs[teachTabs.length - 1]);
  await sleep(500);
  const bookTile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => /book/i.test(t.textContent || ""));
  click(bookTile);
  await sleep(450);
  const tryScript = [...document.querySelectorAll(".at-try")]
    .find((b) => /^Try English → Arabic$/.test(b.getAttribute("aria-label") || ""));
  check("the card offers writing it from its meaning, to try a misspelling on",
    !!tryScript,
    [...document.querySelectorAll(".at-try")].map((b) => b.getAttribute("aria-label")).join(" | "));
  click(tryScript);
  await sleep(600);

  const box = document.querySelector('[data-el="answer-input"]');
  const setValue = must(
    Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
    "the input's value descriptor",
  ).set;
  /* One letter out of four is a typo, and since 0.202 a typo is not marked
     at all: the question is asked again, once, and the second try is what
     counts. So the first attempt here is spent on the benefit of the
     doubt — and on checking that the app does not point at the letter
     while the retry is still to come, which would make the retry a
     copying exercise. */
  const typeIn = (/** @type {string} */ word) => {
    must(setValue, "the input's value setter").call(box, word);
    if (box) box.dispatchEvent(new w.Event("input", { bubbles: true }));
  };
  typeIn("كتاف");
  await sleep(60);
  click(buttonNamed(/^Check$/));
  await sleep(350);

  const spelt = () => /** @type {any} */ (document.querySelector('[data-el="answer-spelt"]'));
  check("one letter out is given the benefit of the doubt and asked again",
    !!document.querySelector('[data-el="answer-input"]') && !document.querySelector('[data-el="verdict"]'),
    document.querySelector('[data-el="verdict"]')
      ? `marked instead: ${(document.querySelector('[data-el="verdict"]') || {}).textContent}`
      : "asked again");
  check("and the retry is not told which letter was wrong",
    !spelt(),
    spelt() ? `marked: ${(spelt().textContent || "").trim()}` : "nothing pointed at");
  check("with the box emptied to write it again",
    ((/** @type {any} */ (document.querySelector('[data-el="answer-input"]')) || {}).value || "") === "",
    `"${(/** @type {any} */ (document.querySelector('[data-el="answer-input"]')) || {}).value}"`);

  /* Wrong a second time, and now it is a miss with the full marking under
     it — which is the behaviour every check below was written for. */
  typeIn("كتاف");
  await sleep(60);
  click(buttonNamed(/^Check$/));
  await sleep(350);

  const marksIn = (/** @type {Element | null} */ el) =>
    [...(el ? el.querySelectorAll("mark.at-spellwrong") : [])]
      .map((m) => (m.textContent || "").trim());
  check("a misspelt answer is marked wrong, as it was before",
    /Not quite|Very close/.test(
      ((document.querySelector('[data-el="verdict"]') || {}).textContent || "") +
        ((document.querySelector('[data-el="verdict-reason"]') || {}).textContent || "")),
    (document.querySelector('[data-el="verdict"]') || {}).textContent || "(no verdict)");
  check("and what they wrote comes back with the wrong letter highlighted",
    !!spelt() && JSON.stringify(marksIn(spelt())) === JSON.stringify(["ف"]),
    spelt() ? `${(spelt().textContent || "").trim()} · marked ${marksIn(spelt()).join(", ") || "nothing"}` : "(not shown)");
  /* The whole word, not just the letter: the runs are what is drawn in
     place of what they typed, so anything missing from them is a letter
     they wrote and can no longer see. */
  check("with the rest of the word still there around it",
    !!spelt() && (spelt().textContent || "").trim() === "كتاف",
    spelt() ? `"${(spelt().textContent || "").trim()}"` : "(not shown)");
  /* And the box is not shown twice: the answer they wrote is already the
     thing on the screen, so the marked one stands where it stood. */
  check("and stands where the answer box stood, rather than under it",
    !document.querySelector('[data-el="answer-input"]'),
    document.querySelector('[data-el="answer-input"]') ? "both are on screen" : "in its place");
  /* The answer underneath is shown clean (0.811): the marks are on what
     they wrote and nowhere else. */
  const right = document.querySelector('[data-el="answer-value-text"]');
  check("and the answer underneath is the word itself, with nothing marked on it",
    !!right && (right.textContent || "").trim() === "كتاب" && marksIn(right).length === 0,
    right ? `${(right.textContent || "").trim()} · marked ${marksIn(right).join(", ") || "nothing"}` : "(no answer shown)");

  click(buttonNamed(/^Continue$/));
  await sleep(700);
  if (document.querySelector('[data-el="leave-session"]')) {
    click(document.querySelector('[data-el="leave-session"]'));
    await sleep(500);
  }
}

/* ---- what kind of word a card is, wherever it is asked ----

   A drop-down since 0.183, shutting to the answer with a pencil beside it:
   on most cards it is answered once and then read, and a column of radio
   buttons standing open above the word itself is a decision nobody is
   making, in the way of the fields they came to fill in. So every walk
   below opens the list before reading it — by the pencil where there is an
   answer, and by the button where there is not. At the top level because
   four walks in three blocks ask the same question. */
const wordKindBtn = () => /** @type {any} */ ([...document.querySelectorAll(".at-choosebtn")]
  .find((b) => /^(What kind of word this is|Conversation or text)/.test(b.getAttribute("aria-label") || "")) || null);
const wordKindPencil = () => /** @type {any} */ ([...document.querySelectorAll("button")]
  .find((b) => b.getAttribute("aria-label") === "Change what kind of word this is") || null);
/* What the word-kind row is showing, read off the row the pencil is on:
   the card's own type wears the same shut row, one section above. */
const wordKindSaid = () => {
  const row = wordKindPencil() ? wordKindPencil().closest(".at-shutrow") : null;
  return ((row && row.querySelector(".at-shutname") || {}).textContent || "").trim();
};
/* "This card" — the block every editor opens with, and what it asks. What
   a card is called lives in it since 0.194: a verb's name and a sentence's
   are facts about the card, in the same class as what kind of card it is
   and what kind of word, so they are asked where those are and wear the
   same heading rather than a framed section of their own. */
const thisCardBlock = () => /** @type {any} */ ([...document.querySelectorAll(".at-formblock")]
  .find((b) => /^This card$/.test(((b.querySelector(".at-formnum") || {}).textContent || "").trim()))
  || null);
/* And "What it is", at the head of the Advanced tab since 0.515, of the Content tab since 0.755: the type,
   the subtype and what follows from it. */
/* The questions it asks, in the order it asks them. */
const thisCardAsks = () => {
  /* Since 0.515 the name is on the Basic tab and the type and subtype head
     the Content tab (Advanced before 0.755), under "What it is": read as one list, in that order. */
  const kind = kindBlock();
  return [thisCardBlock(), kind].filter(Boolean)
    .flatMap((block) => [...block.querySelectorAll(".at-label, [role=radiogroup] > .at-label, legend")])
    .map((l) => (l.textContent || "").trim());
};
const cardNameField = () => {
  const block = thisCardBlock();
  return /** @type {any} */ ((block && [...block.querySelectorAll(".at-field")]
    .find((f) => /^Card name$/.test(((f.querySelector(".at-label") || {}).textContent || "").trim())))
    || null);
};
const formRows = () => [...document.querySelectorAll(
  '[role="radiogroup"][aria-label="What kind of word this is"] .at-tickrow, [role="radiogroup"][aria-label="Conversation or text"] .at-tickrow')];
/* The subtype's options are in a sheet since 0.241; the rows are the same
   radio rows, looked for wherever they are drawn. */
const openWordKind = async () => {
  if (formRows().length) return;
  /* Folded to its line on a saved card since 0.757: Change first. */
  await openKind();
  /* The subtype is on the Content tab (Advanced from 0.515 to 0.754), there only while
     "Build an advanced card" is ticked. */
  const box = [...document.querySelectorAll(".at-tickrow")]
    .find((r) => /Build an advanced card/.test(r.textContent || ""));
  const tick = /** @type {any} */ (box ? box.querySelector("input") : null);
  if (tick && !tick.checked && !tick.disabled) {
    click(tick);
    await sleep(250);
  }
  click(wordKindPencil() || wordKindBtn());
  await sleep(250);
};
/* Choosing one: open the list where it is shut, tick the answer, and let
   the screen settle — which is a table appearing or going. */
const pickKind = async (/** @type {RegExp} */ want) => {
  await openWordKind();
  const row = formRows().find((r) => want.test((r.textContent || "").trim()));
  click(row ? row.querySelector("input") : null);
  await sleep(320);
};
/* A form's table of attached pronouns is folded inside the form's own
   panel since 0.319, under a heading that opens it — so a check that reads
   its boxes opens every one first. */
const pronounFolds = () => [...document.querySelectorAll(".at-formtile .at-groupfold")]
  .filter((b) => /^(Its |With attached pronouns$)/.test(((b.querySelector("span") || {}).textContent) || ""));
const openPronounTables = async () => {
  for (const b of pronounFolds()) {
    if (b.getAttribute("aria-expanded") !== "true") click(b);
  }
  await sleep(150);
};

/* ---- a conversation, opened by the teacher who wrote it ----
   Opening one from Teaching > Cards put the word editor up: one script
   box, one meaning, and the whole scene out of reach behind it. A stored
   card carries its turns but no label saying it is a conversation, and
   every teacher's screen was asking the label.

   Which side the student takes is asked here too, and is allowed to go
   unanswered — a scene worth holding up from either end should not make a
   teacher commit to one before the second line is written. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const teachTabs = frameButtons(frame).filter((b) => /^Cards$/.test(b.textContent || ""));
  click(teachTabs[teachTabs.length - 1]);
  await sleep(500);

  const talkTile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => (t.textContent || "").includes("At the door"));
  check("a conversation is listed with the teacher's other cards", !!talkTile,
    [...frame.querySelectorAll(".at-minicard")].map((t) => (t.textContent || "").slice(0, 16)).join(" | "));
  click(talkTile);
  await sleep(450);

  /* Opened, it is the conversation editor, locked: the same screen as
     editing it, with every turn there to read and none of them open to
     typing until Edit. */
  const read = cardOnScreen();
  const turnBoxes = () => /** @type {HTMLInputElement[]} */ ([...document.querySelectorAll("input")]
    .filter((i) => /^What line \d+ means$/.test(i.getAttribute("aria-label") || "")));
  check("opening it shows the whole conversation, locked",
    !!read && turnBoxes().length === 3 && turnBoxes().every((i) => i.matches(":disabled")),
    `${turnBoxes().length} turns · ${turnBoxes().filter((i) => i.matches(":disabled")).length} locked`);
  /* Read the same way it is written: one speaker down each side. */
  const readSides = read
    ? [...read.querySelectorAll(".at-formblock")].map((el) =>
        el.classList.contains("side0") ? 0 : el.classList.contains("side1") ? 1 : null
      ).filter((x) => x !== null)
    : [];
  check("and the scene reads with one speaker down each side",
    readSides.join("") === "010", readSides.join(",") || "(no turns)");

  click(cardEdit());
  await sleep(450);
  await openKind();


  /* The bug, in one assertion: which editor came up. */
  const heading = (
    [...document.querySelectorAll(".at-screenhead h2")].pop() || {}
  ).textContent || "";
  check("editing it opens the conversation editor, not the word editor",
    /conversation/i.test(document.body.textContent || "") &&
      document.querySelectorAll(".at-formblock").length > 3,
    `${heading || "(no title)"} · ${document.querySelectorAll(".at-formblock").length} blocks`);
  /* And it is an editor for a card, which this one happens to be a
     conversation. A screen called "Edit conversation" said the opposite. */
  check("it is still the card editor, headed Edit card, saying which kind of card this is",
    heading.trim() === "Edit card" &&
      /This card/.test(document.body.textContent || "") &&
      !document.querySelector(".at-screen.cardform fieldset.at-cardlock[disabled]"),
    heading.trim() || "(no title)");
  /* And written the same way. A column of identical blocks made a teacher
     read the "who says it" picker on every one to see the shape of what
     they had; the shape is the shape of the page now. */
  const editSides = [...document.querySelectorAll(".at-screen.over .at-formblock")]
    .map((el) => (el.classList.contains("side0") ? 0 : el.classList.contains("side1") ? 1 : null))
    .filter((x) => x !== null);
  check("and each turn is written on its speaker's side",
    editSides.join("") === "010", editSides.join(",") || "(no sided blocks)");

  check("with every turn there to edit",
    [...document.querySelectorAll("input")].filter((i) => /^What line \d+ means$/.test(i.getAttribute("aria-label") || "")).length === 3,
    `${[...document.querySelectorAll("input")].filter((i) => /^What line/.test(i.getAttribute("aria-label") || "")).length} turns`);

  /* And the part is offered as a question the teacher may decline. */
  const parts = [...document.querySelectorAll('[role="group"][aria-label="Who the student plays"] .at-seg')];
  check("the student's part offers 'either' alongside the named parts",
    parts.length === 3 && /Either/.test(parts[0].textContent || ""),
    parts.map((b) => b.textContent).join(" | ") || "(no part picker)");
  check("and 'either' is what an unset card comes back on",
    !!parts[0] && parts[0].getAttribute("aria-pressed") === "true",
    parts.map((b) => `${b.textContent}=${b.getAttribute("aria-pressed")}`).join(" "));

  backOut();
  await sleep(300);

  /* ---- somewhere to put them that does not exist yet ----

     Selecting thirty cards and then finding no deck for them used to mean
     leaving to make one, which threw the selection away: the way out of
     the screen was to lose the work that got you there. */
  const cardsFrame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  await startSelecting(cardsFrame);
  const firstPick = cardsFrame.querySelector(".at-ckbox.pick");
  check("cards can be selected in the teaching space", !!firstPick,
    cardsFrame.querySelectorAll(".at-tilewrap").length + " tiles");
  click(firstPick);
  await sleep(200);
  check("and ticking one raises the bulk actions", !!document.querySelector(".at-bulkfloat"),
    (document.body.textContent || "").slice(-80));

  /* ---- selecting keeps the search and Filter (0.728) ----
     Narrowing to what is to be ticked is half of selecting; New and the
     three dots give way to a cross that ends it. */
  {
    const bar = cardsFrame.querySelector(".at-listbar");
    const lineSays = () => ((cardsFrame.querySelector(".at-listline .at-listcount") || {}).textContent || "").trim();
    check("while selecting, the search box and Filter stay, and New and the dots give way to a cross",
      !!bar && !!bar.querySelector("input.at-search") && !!bar.querySelector(".at-filterbtn") &&
        !bar.querySelector(".at-newbtn") && !bar.querySelector(".at-morebtn") &&
        !!bar.querySelector('[aria-label="Done selecting"]'),
      bar ? [...bar.querySelectorAll("button, input")].map((b) => b.getAttribute("aria-label") || b.tagName).join(" | ") : "(no bar)");
    check("and the line under it says how many are ticked, with Select all",
      lineSays() === "1 selected" && !!cardsFrame.querySelector(".at-listline .at-linebtn") &&
        /^Select all \d+$/.test((cardsFrame.querySelector(".at-listline .at-linebtn") || {}).textContent || ""),
      `${lineSays()} · ${(cardsFrame.querySelector(".at-listline") || {}).textContent || "(no line)"}`);
    const box = /** @type {HTMLInputElement | null} */ (bar && bar.querySelector("input.at-search"));
    const setBox = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set;
    if (box) {
      setBox?.call(box, "zzz-nothing-is-called-this");
      box.dispatchEvent(new w.Event("input", { bubbles: true }));
      await sleep(200);
    }
    check("and typing a search keeps what was ticked",
      lineSays() === "1 selected" && !!document.querySelector(".at-bulkfloat") &&
        cardsFrame.querySelectorAll(".at-tilewrap").length === 0,
      `${lineSays()} · ${cardsFrame.querySelectorAll(".at-tilewrap").length} tiles shown`);
    if (box) {
      setBox?.call(box, "");
      box.dispatchEvent(new w.Event("input", { bubbles: true }));
      await sleep(200);
    }
    check("and emptying it again shows the tick where it was",
      cardsFrame.querySelectorAll(".at-tilewrap.picked").length === 1, `${cardsFrame.querySelectorAll(".at-tilewrap.picked").length} ticked`);
  }

  /* ---- one Actions button, and the panel it opens (0.728) ----
     The tray held every action as a button, seven of them, over half a
     phone's screen. Now the foot bar says how many and opens a panel of
     them, each with a picture of its own, Delete last. */
  {
    const foot = document.querySelector(".at-bulkfloat");
    check("the foot bar says how many are ticked and has one Actions button",
      !!foot && /1 selected/.test(foot.textContent || "") &&
        [...foot.querySelectorAll("button")].map((b) => (b.textContent || "").trim()).join(" | ") === "Actions",
      foot ? (foot.textContent || "").trim() : "(no foot bar)");
    await openActions();
    check("and Actions opens a panel named for the selection, listing every bulk action with Delete last",
      actionRows().join(" | ") === "Add to a module | Remove from a module | Add to groups | Remove from groups | Change status | Export | Delete" &&
        ((document.querySelector(".at-actionsheet .at-modaltitle") || {}).textContent || "") === "1 selected" &&
        !!document.querySelector(".at-actionsheet .at-sheetact:last-child.danger"),
      actionRows().join(" | ") || "(no panel)");
    const pictures = [...document.querySelectorAll(".at-actionsheet .at-sheetact path")].map((p) => p.getAttribute("d"));
    check("each with a picture of its own",
      pictures.length === 7 && new Set(pictures).size === 7, `${new Set(pictures).size} different of ${pictures.length}`);
  }
  await bulkAction(/^Add to a module$/);
  await sleep(150);
  check("the deck screen offers to make one on the spot", !!buttonNamed(/^New deck$/),
    [...document.querySelectorAll("button")].map((b) => b.textContent).join("|").slice(-120));
  clickNamed(/^New deck$/);
  await sleep(200);
  const moduleName = [...document.querySelectorAll(".at-formblock")]
    .find((d) => /New deck/.test(d.textContent || ""));
  const moduleInput = moduleName && moduleName.querySelector("input");
  if (moduleInput) {
    const setInput = must(
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
      "the input's value descriptor"
    ).set;
    must(setInput, "the input's value setter").call(moduleInput, "Week 3 · Verbs");
    moduleInput.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(80);
    clickNamed(/^Create$/);
    await sleep(400);
    check("making one takes the language from the cards going into it",
      madeModules.length === 1 && madeModules[0].lang === "ar-PS",
      JSON.stringify(madeModules[0] || null));
    const rows = [...document.querySelectorAll(".at-tickrow")];
    const made = rows.find((r) => /Week 3/.test(r.textContent || ""));
    check("the new deck joins the list", !!made,
      rows.map((r) => (r.textContent || "").slice(0, 14)).join(" | ") || "no decks listed");
    /* Ticked, because it is the one they were about to choose: choosing it
       again by hand is a step that says nothing. */
    check("and is already ticked, which is why it was made",
      !!made && !!made.querySelector("input:checked"),
      made ? (made.textContent || "").slice(0, 40) : "");
  }
  clickNamed(/^Cancel$/);
  await sleep(250);
  await stopSelecting(cardsFrame);

  /* ---- a group tag on several cards at once ----

     A tag could only be put on a card from inside that card's editor, so
     tagging a set of words meant opening each in turn. The selection
     carries a tag now, made on the spot if it does not exist yet. */
  takeSaves = true;
  const savedBefore = savedCards.length;
  await startSelecting(cardsFrame);
  click(cardsFrame.querySelector(".at-ckbox.pick"));
  await sleep(200);
  check("the selection offers to add tags", await bulkAction(/^Add to groups$/),
    [...document.querySelectorAll("button")].map((b) => b.textContent).join("|").slice(-160));
  await sleep(300);
  const tagBox = /** @type {HTMLInputElement | null} */ (document.querySelector('input[aria-label="Name a new group"]'));
  check("and a tag can be made there", !!tagBox, "no box for a new tag");
  if (tagBox) {
    const setTag = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the input's value descriptor").set;
    must(setTag, "the input's value setter").call(tagBox, "Smoke Colours");
    tagBox.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(80);
    clickNamed(/^Create$/);
    await sleep(150);
    const tagRow = [...document.querySelectorAll(".at-tickrow")].find((r) => /smokecolours/.test(r.textContent || ""));
    check("made as a tag is named, and ticked", !!tagRow && !!tagRow.querySelector("input:checked"),
      tagRow ? (tagRow.textContent || "") : "not listed");
    const addBtns = [...document.querySelectorAll("button")].filter((b) => /^Add$/.test((b.textContent || "").trim()));
    click(addBtns[addBtns.length - 1]);
    await sleep(400);
    const sent = savedCards.slice(savedBefore);
    check("the selected card is saved carrying it",
      sent.length === 1 && fillNames(sent[0]).includes("smokecolours"),
      JSON.stringify(sent.map((c) => c.fills)));
  }
  takeSaves = false;
  if (cardsFrame.querySelector(".at-ckbox.pick")) await stopSelecting(cardsFrame);

  /* ---- a finger held on a card starts selecting it (0.728) ----
     jsdom has no PointerEvent, so the press is a mouse event of the
     pointer's type carrying `pointerType`, which is all React reads of it. */
  {
    const press = (/** @type {Element} */ el, /** @type {string} */ type, /** @type {string} */ kind, x = 20) => {
      const e = new w.MouseEvent(type, { bubbles: true, cancelable: true, clientX: x, clientY: 20 });
      Object.defineProperty(e, "pointerType", { value: kind });
      el.dispatchEvent(e);
    };
    const firstTile = () => /** @type {Element} */ (cardsFrame.querySelector(".at-tilewrap"));
    const selectingNow = () => !!cardsFrame.querySelector('.at-listbar [aria-label="Done selecting"]');
    press(firstTile(), "pointerdown", "mouse");
    await sleep(650);
    press(firstTile(), "pointerup", "mouse");
    check("a mouse held on a card does not start selecting", !selectingNow());
    press(firstTile(), "pointerdown", "touch");
    await sleep(100);
    press(firstTile(), "pointermove", "touch", 45);
    await sleep(600);
    press(firstTile(), "pointerup", "touch", 45);
    check("nor does a finger that moves, which is a scroll", !selectingNow());
    const screensBefore = document.querySelectorAll(".at-screen.cardform").length;
    press(firstTile(), "pointerdown", "touch");
    await sleep(650);
    check("a finger held on a card starts selecting, with that card ticked",
      selectingNow() && firstTile().classList.contains("picked") &&
        cardsFrame.querySelectorAll(".at-tilewrap.picked").length === 1,
      `${selectingNow() ? "selecting" : "not selecting"} · ${cardsFrame.querySelectorAll(".at-tilewrap.picked").length} ticked`);
    press(firstTile(), "pointerup", "touch");
    click(firstTile().querySelector(".at-minicard"));
    await sleep(250);
    check("and letting go neither opens the card nor unticks it",
      document.querySelectorAll(".at-screen.cardform").length === screensBefore &&
        firstTile().classList.contains("picked"),
      `${document.querySelectorAll(".at-screen.cardform").length - screensBefore} screens opened`);
    await stopSelecting(cardsFrame);
  }

  /* ---- and the report sees it ----
     A conversation keeps its words in its turns, so a report reading the
     card's own text saw nothing in it: words taught only through dialogue
     read as bare, and the turns using them never came up to confirm. The
     session builder had been drilling those same words inside those same
     turns all along. */
  const inFrame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const ctxTab = frameButtons(inFrame).find((b) => /^In context$/.test(b.textContent || ""));
  /* In context is hidden for now, on the owner's word. These checks come
     back with it, when the tab is offered again. */
  check("In context is not offered in the bar for now", !ctxTab, ctxTab ? "still there" : "hidden");
  if (ctxTab) {
    click(ctxTab);
    await sleep(500);

    const rows = [...inFrame.querySelectorAll(".at-findrow")].map((r) => (r.textContent || "").replace(/\s+/g, " "));
    const turnRow = rows.find((t) => t.includes("وين الكتاب"));
    check("a turn of a conversation is offered as somewhere a word turns up",
      !!turnRow, rows.slice(0, 3).join(" // ") || "no rows at all");
    check("and it reads as a turn, with the person who says it",
      !!turnRow && /Layla says/.test(turnRow), turnRow || "(no row)");
    /* The counterpart: the word is no longer listed as turning up nowhere.
       Matched on the whole word rather than on the text of the panel — the
       phrase card "الكتاب كبير" is two tokens, so it is word-shaped itself
       and legitimately bare, and it has the word inside it. */
    const barePanel = [...inFrame.querySelectorAll(".at-panel")]
      .find((p) => /Words in no phrase/.test((p.querySelector(".at-eyebrow") || {}).textContent || ""));
    const bareWords = barePanel
      ? [...barePanel.querySelectorAll(".at-tag")].map((b) => (b.textContent || "").trim())
      : [];
    check("a word said in a conversation is not a word in no phrase",
      !!barePanel && !bareWords.includes("كتاب"),
      bareWords.join(" | ") || "(nothing bare)");
  }

  /* ---- one way to make a card, whatever kind of card it is ----
     A conversation had a button of its own in a deck's card list, which
     made it read as a separate sort of thing to make — and meant this tab,
     with only the one New button, could not make one at all. The kind is
     the first field in the editor now. */
  const toCards = frameButtons(inFrame).filter((b) => /^Cards$/.test(b.textContent || ""));
  click(toCards[toCards.length - 1]);
  await sleep(450);
  check("there is no second button for making a conversation",
    !buttonNamed(/^New conversation$/),
    buttonNamed(/^New conversation$/) ? "one is still offered" : "just New card");
  click([...inFrame.querySelectorAll("button")].find((b) => /^New card$/.test((b.textContent || "").trim())));
  await sleep(450);

  /* New card opens straight onto the card screen, as a basic card (0.515):
     "Build an advanced card" over the card's name (0.517), the word itself
     and its decks. What
     kind of card it is — word, sentence or scene — is asked only of a
     teacher building an advanced card, on the Content tab. */
  const advancedBox = () => /** @type {any} */ ([...document.querySelectorAll(".at-tickrow")]
    .find((r) => /Build an advanced card/.test(r.textContent || "")) || null);
  const advancedTick = () => /** @type {any} */ ((advancedBox() || document.createElement("div")).querySelector("input"));
  const tabNames = () => [...document.querySelectorAll('.at-screen.over [role="tab"]')]
    .map((t) => (t.textContent || "").trim());
  /* Which tab is showing, and which tab's panel a thing is drawn in — the
     panels are named by their ids: content, sentences, more (0.755). */
  const tabNow = () => (([...document.querySelectorAll('.at-screen.over [role="tab"]')]
    .find((t) => t.getAttribute("aria-selected") === "true") || {}).textContent || "").trim();
  const panelOf = (/** @type {Element | null | undefined} */ el) =>
    ((el && el.closest('[role="tabpanel"]')) || { getAttribute: () => "" }).getAttribute("aria-label") || "";
  const headedBlock = (/** @type {RegExp} */ re) => [...document.querySelectorAll(".at-screen.over .at-formblock")]
    .find((b) => re.test(((b.querySelector(".at-formnum") || {}).textContent || "").trim())) || null;
  check("New card opens straight onto a basic card, with no question first",
    !document.querySelector('[role="radiogroup"][aria-label="What kind of card is this?"]') &&
      !!advancedTick() && !advancedTick().checked && tabNames().join("|") === "Basic|Exercises",
    `${tabNames().join("|")} · box ${advancedTick() ? (advancedTick().checked ? "ticked" : "unticked") : "missing"}`);
  /* Since 0.735 (the owner's 8a) one line under it says what it is for. */
  check("the box is the first thing in This card, above the card's name, with one line saying what it is for",
    !!advancedBox() && advancedBox().closest(".at-formblock") === thisCardBlock() &&
      !!cardNameField() && !!(advancedBox().compareDocumentPosition(cardNameField()) & 4) &&
      ((advancedBox().querySelector("b") || {}).textContent || "").trim() === "Build an advanced card" &&
      ((advancedBox().querySelector("i") || {}).textContent || "").trim() === "For several forms, a sentence with blanks, a verb table or a conversation." &&
      !cardNameField().querySelector(".at-label .req"),
    advancedBox() ? (advancedBox().textContent || "").trim() : "(no box)");
  check("whose Basic tab holds the word itself",
    [...document.querySelectorAll(".at-formblock .at-formnum")].some((n) => /^Content$/.test((n.textContent || "").trim())),
    "(no word)");
  /* ---- the Basic tab while writing (0.735, the owner's 9a and 10a) ----
     No bare + beside the script or English heading: another answer is a
     worded link under the box once it has something in it. And
     Description is one row with Add until it is wanted. */
  {
    const editor = () => /** @type {any} */ ([...document.querySelectorAll(".at-screen.over")].pop() || document.createElement("div"));
    const setBox = (/** @type {any} */ el, /** @type {string} */ v) => {
      if (!el) return;
      if (el.getAttribute("contenteditable") === "true") {
        el.textContent = v;
      } else {
        must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set?.call(el, v);
      }
      el.dispatchEvent(new w.Event("input", { bubbles: true }));
    };
    const scriptBoxes = () => [...editor().querySelectorAll(".at-answerpair.headed .at-altfield")]
      .map((f) => f.querySelector('input, [contenteditable="true"]')).filter(Boolean);
    const englishBoxes = () => [...editor().querySelectorAll(".at-softrule .at-alts .at-altfield")]
      .map((f) => f.querySelector('input, [contenteditable="true"]')).filter(Boolean);
    const links = () => [...editor().querySelectorAll("button.at-addanswer")].map((b) => (b.textContent || "").trim());
    check("a new card's Basic tab has no + button in the script or English heading",
      editor().querySelectorAll(".at-answerheadrow").length >= 2 &&
        !editor().querySelector(".at-answerheadrow button") && links().length === 0,
      `${editor().querySelectorAll(".at-answerheadrow button").length} buttons in the headings · ${links().join(" | ")}`);
    setBox(scriptBoxes()[0], "كتاب");
    await sleep(200);
    /* Since 0.738 (the owner's 4b): a + picture and the words, green and
       bold, no underline — not the app's link style. */
    check("typing the word brings Another way to write it under it, with a + picture, named for a screen reader as before",
      links().join(" | ") === "Another way to write it" &&
        !!editor().querySelector("button.at-addanswer svg.at-ic") && !editor().querySelector("button.at-addanswer.at-linkbtn") &&
        editor().querySelector("button.at-addanswer")?.getAttribute("aria-label") === "Add another accepted answer",
      links().join(" | ") || "(no link)");
    click(editor().querySelector("button.at-addanswer"));
    await sleep(200);
    check("and pressing it adds a second box, with no link until that one is written",
      scriptBoxes().length === 2 && links().length === 0,
      `${scriptBoxes().length} boxes · ${links().join(" | ")}`);
    click(editor().querySelector('.at-answerpair.headed.extra [aria-label="Remove this answer"]'));
    await sleep(150);
    setBox(scriptBoxes()[0], "");
    await sleep(150);
    setBox(englishBoxes()[0], "book");
    await sleep(200);
    check("and typing the English brings Another accepted answer under it",
      scriptBoxes().length === 1 && links().join(" | ") === "Another accepted answer",
      `${scriptBoxes().length} script boxes · ${links().join(" | ") || "(no link)"}`);
    setBox(englishBoxes()[0], "");
    await sleep(150);
    const desc = () => /** @type {any} */ (editor().querySelector('[data-el="editor-description"]'));
    check("Description is one row saying it is optional, with Add",
      !!desc() && !!desc().querySelector(".at-descrow") &&
        ((desc().querySelector(".at-formrole") || {}).textContent || "").trim() === "Optional. Adds two kinds of exercise." &&
        !desc().querySelector("input, [contenteditable]"),
      desc() ? (desc().textContent || "").trim() : "(no description)");
    click(desc() && [...desc().querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Add"));
    await sleep(200);
    check("and Add shows its two boxes",
      !!desc() && !desc().querySelector(".at-descrow") && !!desc().querySelector('input[aria-label="Description in English"]'),
      desc() ? (desc().textContent || "").replace(/\s+/g, " ").slice(0, 160) : "(no description)");
  }
  const typeRows = () => [...document.querySelectorAll(
    '[role="radiogroup"][aria-label="What type of card"] .at-tickrow')];
  /* Ticking the box opens the Content tab, whose first question is the
     type; picking one there makes the card that kind. */
  const pickCardKind = async (/** @type {RegExp} */ want) => {
    if (advancedTick() && !advancedTick().checked) {
      click(advancedTick());
      await sleep(250);
    }
    const tab = [...document.querySelectorAll('.at-screen.over [role="tab"]')]
      .find((t) => /^Content$/.test((t.textContent || "").trim()));
    click(tab);
    await sleep(200);
    const row = typeRows().find((r) => want.test((r.textContent || "").trim()));
    click(row ? row.querySelector("input") : null);
    await sleep(450);
    await nameIt();
  };
  const screenTitle = () =>
    ((document.querySelector(".at-screen.over .at-screenhead h2") || {}).textContent || "").trim();
  const leaveScreen = async () => {
    backOut();
    await sleep(350);
  };
  const newCard = async () => {
    click([...document.querySelectorAll("button")].find((b) => /^New card$/.test((b.textContent || "").trim())));
    await sleep(450);
  };

  /* A conversation is made the same way as everything else: by answering
     this question. It had a button of its own once, and then a segment
     inside the editor that turned a half-written word into one. */
  await pickCardKind(/^Scene/);
  const talkEditor = [...document.querySelectorAll(".at-screen.over")].pop();
  const talkText = talkEditor ? (talkEditor.textContent || "").replace(/\s+/g, " ") : "";
  check("picking Scene opens the editor for one",
    /The scene/.test(talkText) && /People in this conversation/.test(talkText) &&
      [...document.querySelectorAll('[role="group"][aria-label="Who says line 1"]')].length === 1,
    talkText.slice(0, 100) || "(no editor open)");
  check("and the screen is named for what is being made",
    screenTitle() === "Create card", screenTitle() || "(no title)");
  /* What was the Advanced tab is three since 0.755; a scene has neither
     of the two new ones. */
  check("a scene has three tabs: Basic, Content, Exercises",
    tabNames().join("|") === "Basic|Content|Exercises" && tabNow() === "Content",
    `${tabNames().join("|")} · on ${tabNow()}`);

  /* A scene is a conversation or a text, asked the way a word's subtype
     is, and nothing is chosen for the teacher. */
  check("a new scene is asked whether it is a conversation or a text",
    !!wordKindBtn() && /Choose/.test(wordKindBtn().textContent || ""),
    wordKindBtn() ? (wordKindBtn().textContent || "").trim() : "(nothing asked)");
  await openWordKind();
  check("and the two answers each say what they are",
    formRows().length === 2 &&
      /^Conversation/.test((formRows()[0].textContent || "").trim()) &&
      /^Text/.test((formRows()[1].textContent || "").trim()) &&
      formRows().every((r) => !!r.querySelector("i")),
    formRows().map((r) => (r.textContent || "").slice(0, 16)).join(" | ") || "(no sheet)");
  await pickKind(/^Text/);
  check("a scene's What it is line says Text once Text is chosen",
    kindLineText() === "Text", kindLineText() || "(no line)");
  const textEditor = [...document.querySelectorAll(".at-screen.over")].pop();
  const textText = textEditor ? (textEditor.textContent || "").replace(/\s+/g, " ") : "";
  check("a text has nobody in it: no speakers, and sentences where turns were",
    /The text/.test(textText) && !/People in this conversation/.test(textText) && /Sentence 1/.test(textText) &&
      ![...document.querySelectorAll('[role="group"][aria-label="Who says line 1"]')].length,
    textText.slice(0, 120) || "(no editor open)");
  /* A sentence of a text says, while it is written, which of its words no
     card teaches and whether it is long. */
  {
    const sentenceBox = () => {
      const block = [...document.querySelectorAll(".at-formblock")].find((b) =>
        ((b.querySelector(".at-formnum") || {}).textContent || "").trim() === "Sentence 1");
      return block ? /** @type {any} */ (block.querySelector("[contenteditable], input")) : null;
    };
    /* A scene's script box is an input; a sentence card's draws its blanks
       and is editable text. Either is written the way a keystroke would. */
    const write = async (/** @type {string} */ value) => {
      const el = sentenceBox();
      if (!el) return;
      if (el.tagName === "INPUT") {
        must(must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set,
          "the value setter").call(el, value);
      } else el.textContent = value;
      el.dispatchEvent(new w.Event("input", { bubbles: true }));
      await sleep(300);
    };
    const said = (/** @type {string} */ name) =>
      ((document.querySelector(`[data-el="${name}"]`) || {}).textContent || "").replace(/\s+/g, " ").trim();
    await write("الكتاب على الطاولة");
    const bare = said("sentence-bare");
    check("a sentence of a text names the words no card teaches, and not the ones a card does",
      /2 words have no card/.test(bare) && /على/.test(bare) && /الطاولة/.test(bare) && !/الكتاب/.test(bare) &&
        !said("sentence-long"),
      bare || "(nothing said)");
    await write("الكتاب الكتاب الكتاب الكتاب الكتاب الكتاب الكتاب الكتاب الكتاب الكتاب الكتاب الكتاب الكتاب");
    check("and says when it is long enough to be worth splitting",
      /13 words long/.test(said("sentence-long")) && !said("sentence-bare"),
      `${said("sentence-long") || "(nothing said)"} / ${said("sentence-bare")}`);
    await write("");
  }

  /* And a line can be picked from a sentence card rather than typed. */
  click(buttonNamed(/^Pick a sentence card$/));
  await sleep(400);
  const topTitle = () =>
    (([...document.querySelectorAll(".at-screen.over .at-screenhead h2")].pop() || {}).textContent || "").trim();
  check("a sentence card can be picked as a line, from a screen of its own",
    topTitle() === "Pick a sentence card" && !!document.querySelector('[aria-label="Find a sentence"]'),
    topTitle() || "(no picker)");
  click([...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Back to the scene"));
  await sleep(350);

  /* ---- a person written from either side ----

     A noun for a person or an animal has a masculine and a feminine side,
     and either alone is a card: a teacher who knows the feminine and not
     the masculine writes that and saves. The card's own word goes where
     the words are — see leadFirst — so the box written in is the card's
     own and Save comes alive, with the masculine left empty. */
  await leaveScreen();
  await newCard();
  await pickCardKind(/^Word or phrase/);
  await pickKind(/^Noun/);
  /* ---- an advanced word's five tabs (0.755) ----
     Content holds what it is and its forms; In sentences its groups and
     exact name; More its description, meanings and capitals. */
  check("an advanced word has five tabs: Basic, Content, In sentences, More, Exercises",
    tabNames().join("|") === "Basic|Content|In sentences|More|Exercises",
    tabNames().join("|"));
  check("and Content holds What it is and the forms, and nothing about sentences or meanings",
    panelOf(kindBlock()) === "content" && panelOf(headedBlock(/^Forms$/)) === "content" &&
      !headedBlock(/^How sentences can use this card$/)?.closest('[aria-label="content"]') &&
      !headedBlock(/^Meanings$/)?.closest('[aria-label="content"]'),
    `What it is on ${panelOf(kindBlock()) || "none"} · Forms on ${panelOf(headedBlock(/^Forms$/)) || "none"}`);
  check("its groups and exact name are on the In sentences tab",
    panelOf(headedBlock(/^How sentences can use this card$/)) === "sentences",
    panelOf(headedBlock(/^How sentences can use this card$/)) || "(no How sentences can use this card)");
  /* Capital letters are about the word once it is in a sentence, so they
     are one line in that section (0.780, the owner's 47a), not on More. */
  const capitalsLine = () => document.querySelector('.at-screen.over [data-el="editor-capitals"]');
  check("and its description and meanings are on More, capital letters with sentences",
    panelOf(document.querySelector('.at-screen.over [data-el="editor-description"]')) === "more" &&
      panelOf(headedBlock(/^Meanings$/)) === "more" && panelOf(capitalsLine()) === "sentences" &&
      !!capitalsLine()?.closest(".at-formblock")?.querySelector(".at-formnum") &&
      /^How sentences can use this card$/.test((capitalsLine()?.closest(".at-formblock")?.querySelector(".at-formnum")?.textContent || "").trim()) &&
      !headedBlock(/^Capital letters$/),
    `Description on ${panelOf(document.querySelector('.at-screen.over [data-el="editor-description"]')) || "none"} · Meanings on ${panelOf(headedBlock(/^Meanings$/)) || "none"} · capitals on ${panelOf(capitalsLine()) || "none"}`);
  /* ---- What it is, as answered fields (0.776, the owner's 4a) ---- */
  {
    const saveOff = () => isOff(buttonNamed(/^Save as draft$/));
    const open = () => !!kindToggle() && kindToggle().getAttribute("aria-expanded") === "true";
    check("a new card asks its type, and its word's property starts open with a tick",
      /^Noun( · thing)?$/.test(kindLineText()) && open() && typeRows().length === 3,
      `${kindLineText()} · ${kindToggle() ? (open() ? "open" : "shut") : "(no button)"} · ${typeRows().length} types`);
    const was = saveOff();
    click(kindToggle());
    await sleep(150);
    check("the tick shuts it to a box with a pencil, which is not a change to the card",
      !open() && !!kindBlock().querySelector('[data-el="word-grammar"] .at-shutrow') && typeRows().length === 3 && saveOff() === was,
      `${open() ? "open" : "shut"} · ${typeRows().length} types · save ${saveOff() === was ? "as it was" : "changed"}`);
    click(kindToggle());
    await sleep(150);
    check("and the pencil opens it again, in place",
      open() && saveOff() === was,
      `${open() ? "open" : "shut"}`);
  }
  {
    /* Unticked while on one of the new tabs, the card is basic and the
       screen goes back to Basic; ticked again, the tabs come back. */
    const tabNamed = (/** @type {string} */ n) => [...document.querySelectorAll('.at-screen.over [role="tab"]')]
      .find((t) => (t.textContent || "").trim() === n);
    for (const n of ["In sentences", "More", "Content"]) {
      click(tabNamed(n));
      await sleep(150);
      click(advancedTick());
      await sleep(250);
      check(`unticking the advanced box while on ${n} goes back to Basic`,
        tabNames().join("|") === "Basic|Exercises" && tabNow() === "Basic",
        `${tabNames().join("|")} · on ${tabNow()}`);
      click(advancedTick());
      await sleep(250);
    }
    click(tabNamed("Content"));
    await sleep(150);
  }
  {
    await pickToggle("Person, animal or thing", "Animal");
    /* Shut, the property's box says what was picked. */
    if (kindToggle() && kindToggle().getAttribute("aria-expanded") === "true") {
      click(kindToggle());
      await sleep(150);
    }
    check("the answers say what is chosen: Noun · animal",
      kindLineText() === "Noun · animal", kindLineText() || "(no line)");
    const input = (/** @type {string} */ label) => /** @type {any} */ ([...document.querySelectorAll("input")]
      .find((i) => (i.getAttribute("aria-label") || "") === label) || null);
    const write = (/** @type {any} */ el, /** @type {string} */ value) => {
      if (!el) return;
      must(must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set,
        "the value setter").call(el, value);
      el.dispatchEvent(new w.Event("input", { bubbles: true }));
    };
    write(input("Arabic for feminine singular"), "قطة");
    await sleep(200);
    write(input("English for feminine singular"), "cat");
    await sleep(250);
    const tileOf = (/** @type {string} */ title) => [...document.querySelectorAll(".at-formblock")].find((b) =>
      ((b.querySelector(".at-formnum") || {}).textContent || "").trim() === title) || null;
    const fem = tileOf("Feminine singular");
    const masc = tileOf("Masculine singular");
    check("an animal written only in the feminine is the card's own word, and can be saved",
      !!fem && fem.classList.contains("main") && !!masc && !masc.classList.contains("main") &&
        (input("Arabic for feminine singular") || {}).value === "قطة" &&
        (input("Arabic for masculine singular") || {}).value === "" &&
        !!buttonNamed(/^Save as draft$/) && !isOff(buttonNamed(/^Save as draft$/)),
      `feminine ${fem && fem.classList.contains("main") ? "is" : "is not"} the word · ` +
        `save ${buttonNamed(/^Save as draft$/) && !isOff(buttonNamed(/^Save as draft$/)) ? "on" : "off"}`);
  }

  /* A person's boxes, a side for each gender, all start folded under their
     names — even where something is written, and even when they appear
     because the card has just been said to be a person. An animal's are
     not: they open as they appear, the way any form asked for does. */
  await leaveScreen();
  openFormsAsDrawn = false;
  await newCard();
  await pickCardKind(/^Word or phrase/);
  await pickKind(/^Noun/);
  {
    const shut = () => formFolds().filter((b) => b.getAttribute("aria-expanded") === "false").length;
    await pickToggle("Person, animal or thing", "Person");
    await sleep(250);
    check("a person's forms all start folded under their names",
      formFolds().length > 2 && shut() === formFolds().length,
      `${shut()} of ${formFolds().length} folded`);
    await pickToggle("Person, animal or thing", "Thing");
    await sleep(250);
    await pickToggle("Person, animal or thing", "Animal");
    await sleep(250);
    check("while an animal's open as they appear",
      formFolds().length > 2 && shut() === 0,
      `${shut()} of ${formFolds().length} folded`);
  }
  openFormsAsDrawn = true;

  await leaveScreen();
  openFormsAsDrawn = false;
  await newCard();
  await pickCardKind(/^Word or phrase/);
  check("and picking the ordinary kind opens a screen headed Create card",
    screenTitle() === "Create card", screenTitle() || "(no editor)");
  /* A form with nothing written in it is folded under its name, the way a
     form's attached pronouns are, and says so under the name. */
  {
    const fold = formFolds()[0];
    const tile = fold ? fold.closest(".at-formtile") : null;
    check("an empty form starts folded under its name, saying nothing is written yet",
      formFolds().length === 1 && fold.getAttribute("aria-expanded") === "false" &&
        /^Form 1\s*none yet$/.test((fold.textContent || "").trim()) &&
        !!tile && !tile.querySelector("input"),
      fold ? `${(fold.textContent || "").trim()} · ${fold.getAttribute("aria-expanded")}` : "(no fold)");
    const add = [...document.querySelectorAll("button")].find((b) => /^Add a form$/.test((b.textContent || "").trim()));
    click(add);
    await sleep(250);
    check("while a form added to be written in opens",
      formFolds().length === 2 && formFolds()[1].getAttribute("aria-expanded") === "true",
      formFolds().map((b) => b.getAttribute("aria-expanded")).join(" | ") || "(no folds)");
    click([...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Remove this form"));
    await sleep(250);
    click(formFolds()[0]);
    await sleep(150);
    check("and the heading opens the form it names",
      formFolds().length === 1 && formFolds()[0].getAttribute("aria-expanded") === "true" &&
        !!(formFolds()[0].closest(".at-formtile") || document).querySelector("input"),
      formFolds().map((b) => b.getAttribute("aria-expanded")).join(" | ") || "(no folds)");
  }
  openFormsAsDrawn = true;
  check("which asks the type on the Content tab, free until the card is saved",
    typeRows().length === 3 && /It cannot be changed once the card is saved/.test(document.body.textContent || ""),
    `${typeRows().length} types`);
  /* And, underneath, what kind of word it is — which is a second question
     and not a third answer to the first. The list is the language's own,
     and what follows from the answer is which table the card is offered.

     A drop-down since 0.183, and the answer shuts to a row with a pencil
     on it: on most cards this is answered once and then read, and a column
     of radio buttons standing open above the word itself is a decision
     nobody is making, in the way of the fields they came to fill in. So
     the list has to be opened before it can be read — by the pencil where
     there is an answer, and by the button where there is not. */
  check("and what kind of word it is, as a question of its own",
    !!wordKindBtn(),
    wordKindBtn() ? (wordKindBtn().textContent || "").trim() : "(nothing asked)");
  check("and nothing has been said yet, so the button says so and the list is shut",
    !!wordKindBtn() && /Choose/.test(wordKindBtn().textContent || "") && !formRows().length,
    `${wordKindBtn() ? (wordKindBtn().textContent || "").trim() : "(no button)"} · ${formRows().length} rows`);
  await openWordKind();
  check("the subtypes open in a sheet of their own",
    !!document.querySelector('.at-kindsheet[role="dialog"]') &&
      !!document.querySelector('.at-kindsheet [role="radiogroup"][aria-label="What kind of word this is"]'),
    document.querySelector(".at-kindsheet") ? "open" : "(no sheet)");
  check("and opening it lists what the language lets a word be",
    formRows().length > 2 &&
      /^Noun/.test((formRows()[0].textContent || "").trim()) &&
      formRows().some((r) => /^Verb/.test((r.textContent || "").trim())),
    formRows().map((r) => (r.textContent || "").slice(0, 16)).join(" | ") || "(nothing asked)");
  /* Each answer says what it gets you, which is what a row of ticks is for
     and what a track of segments cannot hold. */
  check("each of them saying what it gets you",
    formRows().every((r) => !!r.querySelector("i")),
    formRows().map((r) => ((r.querySelector("i") || {}).textContent || "—")).join(" | "));
  /* And a tap outside the sheet puts it away again, the rule every sheet
     on this screen goes by. */
  click(/** @type {any} */ (document.querySelector(".at-kindsheet")).closest(".at-modalback"));
  await sleep(200);
  check("and a tap outside puts the sheet away without answering it",
    !formRows().length && !!wordKindBtn() && /Choose/.test(wordKindBtn().textContent || ""),
    wordKindBtn() ? (wordKindBtn().textContent || "").trim() : "(no button)");

  /* ---- where the card goes, beside what kind of card it is ----
     Both are facts about the card rather than about its words, and this
     one decides whether a student ever sees it — so it is a button at the
     top rather than the section of ticks that used to be several hundred
     pixels below, under everything about the words. */
  {
    /* The outline of a pill that is not there yet. It is the whole of the
       control while the card is in nothing, and it says what pressing it
       is for rather than what the state is — "In no deck" was a true
       thing to read and no invitation to do anything about it. */
    const addBtn = () => /** @type {any} */ (document.querySelector(".at-deckadd"));
    const pills = () => [...document.querySelectorAll(".at-deckpill .nm")]
      .map((n) => (n.textContent || "").trim());
    check("a new card says where it goes, at the top", !!addBtn(),
      addBtn() ? (addBtn().textContent || "").trim() : "no button");
    /* A section of its own, directly under what kind of card this is: it
       is a fact about the card rather than about the kind, and at the foot
       of that block it read as one more thing about the kind. */
    const named = () => [...document.querySelectorAll(".at-formblock .at-formnum")]
      .map((n) => (n.textContent || "").trim());
    check("and the decks are a section of their own, under the kind of card",
      named().indexOf("Modules this card belongs to") === named().indexOf("This card") + 1 &&
        !!addBtn() && !!addBtn().closest(".at-formblock") &&
        /^Modules this card belongs to$/.test(((addBtn().closest(".at-formblock").querySelector(".at-formnum") || {}).textContent || "").trim()),
      named().join(" | "));
    check("and says it is in none yet, as the offer to put it in one",
      !pills().length && /add this card to a module/i.test(addBtn() ? addBtn().textContent || "" : ""),
      `${pills().length} pills · ${addBtn() ? (addBtn().textContent || "").trim() : "no button"}`);
    /* The same screen selected cards are put in decks from (0.594): the
       decks to tick, with New deck at the top, so a card written for a
       deck not yet made need not be left to make it. */
    const pickScreen = () => [...document.querySelectorAll(".at-screen.over")]
      .find((x) => x.getAttribute("aria-label") === "Add this card to…") || null;
    const tickRows = () => [...((pickScreen() || document.createElement("div")).querySelectorAll(".at-tickrow"))];
    const inScreen = (/** @type {RegExp} */ re) => [...((pickScreen() || document.createElement("div")).querySelectorAll("button"))]
      .find((x) => re.test((x.textContent || "").trim()));
    const setValue = must(
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
      "the input's value descriptor"
    ).set;
    check("the decks are put away until asked for", !pickScreen());

    click(addBtn());
    await sleep(250);
    check("pressing it opens the screen selected cards are put in decks from",
      !!pickScreen() && tickRows().length > 0 && !!inScreen(/^New deck$/),
      `${tickRows().length} decks · ${pickScreen() ? "screen" : "no screen"}`);
    const firstModule = ((tickRows()[0] && tickRows()[0].querySelector("b")) || {}).textContent || "";
    click(tickRows()[0] && tickRows()[0].querySelector("input"));
    await sleep(150);
    /* Ticks are a draft until Done: Cancel leaves the card as it was. */
    click(inScreen(/^Cancel$/));
    await sleep(200);
    check("Cancel shuts it and leaves the card's decks as they were",
      !pickScreen() && !pills().length, pills().join(" | ") || "(none)");

    click(addBtn());
    await sleep(250);
    click(tickRows()[0] && tickRows()[0].querySelector("input"));
    await sleep(150);
    click(inScreen(/^Done$/));
    await sleep(200);
    check("Done stands the ticked deck in the section as a deck of its own",
      !pickScreen() && pills().length === 1 && pills()[0] === firstModule.trim(),
      pills().join(" | ") || "(no decks named)");

    /* ---- a deck made on the spot, from the card ---- */
    click(addBtn());
    await sleep(250);
    check("and it opens with the card's decks already ticked",
      tickRows().some((r) => (r.textContent || "").includes(firstModule.trim()) && !!r.querySelector("input:checked")));
    const madeBefore = madeModules.length;
    click(inScreen(/^New deck$/));
    await sleep(150);
    const nameBox = /** @type {any} */ ((pickScreen() || document.createElement("div")).querySelector(".at-formblock input"));
    check("New deck asks for a name, saying which language the deck will be",
      !!nameBox && /It will be a .+ deck\./.test((pickScreen() || {}).textContent || ""),
      ((pickScreen() || {}).textContent || "").slice(0, 120));
    if (nameBox) {
      must(setValue, "the input's value setter").call(nameBox, "Week 4 · Food");
      nameBox.dispatchEvent(new w.Event("input", { bubbles: true }));
      await sleep(80);
      click(inScreen(/^Create$/));
      await sleep(400);
    }
    check("Create makes the deck in the card's language",
      madeModules.length === madeBefore + 1 && madeModules[madeModules.length - 1].title === "Week 4 · Food" &&
        madeModules[madeModules.length - 1].lang === "ar-PS",
      JSON.stringify(madeModules[madeModules.length - 1] || null));
    const madeRow = tickRows().find((r) => /Week 4/.test(r.textContent || ""));
    check("and it joins the list already ticked, which is why it was made",
      !!madeRow && !!madeRow.querySelector("input:checked"),
      tickRows().map((r) => (r.textContent || "").slice(0, 14)).join(" | ") || "no decks listed");
    click(inScreen(/^Done$/));
    await sleep(200);
    check("and after Done the card is in it",
      pills().length === 2 && pills().includes("Week 4 · Food"),
      pills().join(" | ") || "(no decks named)");

    /* Out again from the pill itself, which is where a teacher looking at
       the deck they want rid of already is. */
    const drop = () => /** @type {any} */ (document.querySelector(".at-deckdrop"));
    check("the deck carries the cross that takes the card out of it", !!drop());
    click(drop());
    await sleep(200);
    click(drop());
    await sleep(200);
    check("and pressing it leaves the card in no deck, offering one again",
      !pills().length && /add this card to a module/i.test(addBtn() ? addBtn().textContent || "" : ""),
      `${pills().length} pills · ${addBtn() ? (addBtn().textContent || "").trim() : "no button"}`);
  }

  /* ---- each accepted answer, and how that one is said ----
     A card may accept two spellings, and each is its own word with its own
     pronunciation. One transliteration under the pair belonged to one of
     them and lied about the other — and a question built from it could
     show one pronunciation and mark the other spelling right. */
  /* Boxes rather than inputs: a sentence's fields hold its blanks as
     pills, which an input cannot — see fieldNamed below. */
  const saidFields = () =>
    [...document.querySelectorAll("input, [contenteditable]")].filter((i) =>
      /^Transliteration$|^Transliteration of accepted answer \d+$/.test(i.getAttribute("aria-label") || "")
    );
  check("a card written in a script asks how its answer is said, beside it",
    saidFields().length === 1, `${saidFields().length} fields`);
  const addAnswer = [...document.querySelectorAll("button")]
    .find((b) => b.getAttribute("aria-label") === "Add another accepted answer");
  check("and another answer can be added", !!addAnswer,
    addAnswer ? "the + beside the last one" : "no add button");
  click(addAnswer);
  await sleep(250);
  check("a second accepted answer brings its own transliteration",
    saidFields().length === 2,
    saidFields().map((i) => i.getAttribute("aria-label")).join(" | ") || "none");
  check("each saying which answer it belongs to",
    saidFields().every((i, n) => (i.getAttribute("aria-label") || "").endsWith(String(n + 1))),
    saidFields().map((i) => i.getAttribute("aria-label")).join(" | "));
  /* And its own grammar. Two accepted answers may be a masculine and a
     feminine — one thing to know, two right answers — so what each one is
     grammatically belongs to it rather than to the card over both. */
  const grammarBtns = () =>
    [...document.querySelectorAll("button")].filter((b) =>
      /^Grammar of accepted answer \d+$/.test(b.getAttribute("aria-label") || "")
    );
  check("each accepted answer carries its own grammar",
    grammarBtns().length === 2,
    grammarBtns().map((b) => b.getAttribute("aria-label")).join(" | ") || "none");
  click(grammarBtns()[1]);
  await sleep(200);
  /* A radiogroup per axis since 0.188 — one line of radios rather than a
     stack of segmented tracks — so the pickers are found by the role the
     control actually has. */
  const genderGroup = document.querySelector('[role="radiogroup"][aria-label="Gender of accepted answer 2"]');
  check("and opens onto the pickers for that answer alone",
    !!genderGroup &&
      !document.querySelector('[role="radiogroup"][aria-label="Gender of accepted answer 1"]'),
    genderGroup ? "the second answer's" : "(no pickers)");
  /* Every value of the axis is on the line, named rather than counted:
     a picker that dropped one would still pass a count. */
  const genderPicks = [...(genderGroup ? genderGroup.querySelectorAll('input[type="radio"]') : [])]
    .map((i) => i.getAttribute("aria-label") || "");
  /* The language's values and no other: Arabic has two genders, and a
     third — "neutral" — was offered until the choices became the pack's. */
  check("with every value the language has on the one line, and a way back to none",
    ["not set", "masculine", "feminine"].every((v) => genderPicks.includes(v)) &&
      !genderPicks.includes("neutral"),
    genderPicks.join(" | ") || "(no radios)");
  click(
    [...(genderGroup ? genderGroup.querySelectorAll('input[type="radio"]') : [])]
      .find((b) => /feminine/i.test(b.getAttribute("aria-label") || ""))
  );
  await sleep(200);
  check("choosing one names that answer without touching the other",
    /sg\. f\.|f\./.test((grammarBtns()[1] || {}).textContent || "") &&
      !/f\./.test((grammarBtns()[0] || {}).textContent || ""),
    grammarBtns().map((b) => (b.textContent || "").trim()).join(" | "));

  /* And removing an answer takes its pronunciation with it, which is the
     whole guard against the two stored lists drifting apart. */
  click([...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Remove this answer"));
  await sleep(250);
  check("removing an answer takes its transliteration with it",
    saidFields().length === 1, `${saidFields().length} left`);

  /* ---- a hole has to be left in every field, or in none ----
     A frame whose English has a hole and whose script has not is a question
     that asks for a name and marks an answer that never contained one. The
     editor is where somebody can still fix it, so it is refused here rather
     than discovered in a session. */
  /* The fields are labelled by the text above them rather than by an
     aria-label, so they are found the way the eye finds them: the block
     holding that label, and the box in it.

     A sentence's fields are not <input>s since 0.179 — they hold the
     blanks of the sentence as pills, which an input cannot — so the box
     is whichever of the two is there, and what it holds is read rather
     than taken off .value. A verb's table, the numbers and every other
     box on this screen are still inputs. */
  const boxIn = (/** @type {any} */ field) =>
    field ? field.querySelector("[contenteditable], input") : null;
  const fieldNamed = (/** @type {RegExp} */ re) => {
    const field = [...document.querySelectorAll(".at-formblock.main .at-field")].find((f) =>
      re.test(((f.querySelector(".at-label") || {}).textContent || "").trim())
    );
    return boxIn(field);
  };
  /** What a box holds, with its blanks read back as what a card stores. */
  const readField = (/** @type {any} */ el) => {
    if (!el) return "";
    if (el.tagName === "INPUT" || el.tagName === "TEXTAREA") return el.value;
    let out = "";
    /** @param {any} node */
    const walk = (node) => {
      if (node.nodeType === 3) {
        out += node.nodeValue || "";
        return;
      }
      const slot = node.getAttribute && node.getAttribute("data-slot");
      if (slot) {
        out += `{{${slot}}}`;
        return;
      }
      [...node.childNodes].forEach(walk);
    };
    [...el.childNodes].forEach(walk);
    return out.split("\u200B").join("");
  };
  /** The blanks standing in a box, in the order they are written. */
  const pillsIn = (/** @type {any} */ el) =>
    el ? [...el.querySelectorAll("[data-slot]")].map((n) => n.getAttribute("data-slot")) : [];
  /** The React-controlled value setter, the way a keystroke sets one. */
  const typeInto = (/** @type {any} */ el, /** @type {string} */ value) => {
    if (!el) return false;
    if (el.getAttribute && el.getAttribute("contenteditable") === "true") {
      el.textContent = value;
      el.dispatchEvent(new w.Event("input", { bubbles: true }));
      return true;
    }
    const proto = el.tagName === "TEXTAREA" ? w.HTMLTextAreaElement.prototype : w.HTMLInputElement.prototype;
    const setter = must(Object.getOwnPropertyDescriptor(proto, "value"), "the value descriptor").set;
    must(setter, "the value setter").call(el, value);
    el.dispatchEvent(new w.Event("input", { bubbles: true }));
    return true;
  };
  const saveBtn = () => /** @type {any} */ (buttonNamed(/^Save as draft$|^Saving…$/) || null);

  /* ---- the card's ID ----

     The other way a blank is filled. A group tag is a set of words a
     sentence will take any of; a card's own ID is the name that reaches
     that one word — "{{colour-red}} is heavy". Offered on every new card,
     checked against everything else that answers to a name while the
     teacher is still looking at it, and shut with a tick once it is free.

     Offered, not demanded. Until 0.182 a new card could not be saved
     without one, so the commonest job on this screen — write a word, save
     it — waited on a decision about a card that did not exist yet, behind
     a Save that stayed grey with nothing saying why. Most cards are never
     pointed at by name. */
  {
    const idBox = () => /** @type {any} */ (
      [...document.querySelectorAll("input")].find((i) => i.getAttribute("aria-label") === "Card ID") || null);
    const withLabel = (/** @type {string} */ label) => /** @type {any} */ (
      [...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === label) || null);
    const idName = () => (((document.querySelector(".at-idname") || {}).textContent) || "").trim();

    /* Folded away as optional since 0.740 (the owner's choice): one row,
       its title, "Optional" and Add. */
    const fold = () => document.querySelector('[data-el="id-fold"]');
    check("a new card is offered a card ID, folded as optional",
      !!fold() && !idBox() && /Card ID/.test((fold() || {}).textContent || "") &&
        /Optional/.test((fold() || {}).textContent || ""),
      ((fold() || {}).textContent) || "no such row");
    click([...((fold() || document.createElement("div")).querySelectorAll("button"))].find((b) => /Add/.test(b.textContent || "")) || null);
    await sleep(200);
    check("and Add opens the box, saying what it is for", !!idBox() &&
        /in a sentence to use this card and no other\./.test(document.body.textContent || ""),
      idBox() ? "opened" : "no box");

    /* A card is its words, and with those written it can be saved —
       nameless, which is what nearly every card is. */
    typeInto(fieldNamed(/^Arabic$/i), "شمس");
    await sleep(80);
    typeInto(fieldNamed(/^English$/), "sun");
    await sleep(200);
    check("and a card with its words is saved without one",
      !!saveBtn() && !isOff(saveBtn()) && !idBox().value,
      `save is ${saveBtn() && isOff(saveBtn()) ? "refused" : "offered"} with the ID box empty`);

    /* And with a word written, the form can be recorded. The button is
       beside the answer's grammar, under the word it records, rather than
       in a field of its own — and what it opens is the screen recordings
       have always been made on, reached from inside the rows the answer is
       edited in, because that is where what it writes has to land. */
    {
      const recOf = () => /** @type {any} */ (
        [...document.querySelectorAll(".at-formblock.main .at-answerabout button")]
          .find((b) => /Recordings/.test(b.getAttribute("aria-label") || "")) || null
      );
      check("a written answer can be recorded, from beside its grammar",
        !!recOf() && !recOf().disabled,
        recOf() ? (recOf().getAttribute("aria-label") || "") : "(no button)");
      click(recOf());
      await sleep(300);
      const screens = () => [...document.querySelectorAll(".at-screen")];
      const top = () => screens()[screens().length - 1];
      check("and the button opens the screen recordings are made on",
        !!top() && /^Recording for \S/.test(top().getAttribute("aria-label") || ""),
        top() ? (top().getAttribute("aria-label") || "(unnamed screen)") : "(no screen)");
      click([...(top() ? top().querySelectorAll("button") : [])]
        .find((b) => b.getAttribute("aria-label") === "Back"));
      await sleep(300);
      check("and closing it puts the card back as it was",
        readField(fieldNamed(/^Arabic$/i)) === "شمس",
        `"${readField(fieldNamed(/^Arabic$/i))}"`);
    }

    /* Narrowed as it is typed to what can go between braces, so a teacher
       typing "Name Is!" is not handed "nameis" by a save they have already
       forgotten about. */
    typeInto(idBox(), "Name Is!");
    await sleep(200);
    check("what is typed is narrowed to what a blank can be called",
      /Kept as/.test((document.body.textContent || "")) &&
        /nameis/.test((document.body.textContent || "")),
      ([...document.querySelectorAll(".at-hint")].map((h) => (h.textContent || "").replace(/\s+/g, " ").trim())
        .find((t) => /^Kept as/.test(t))) || "(nothing said)");

    /* A name a group tag already answers to is taken: both go between
       braces, so they are one namespace or they are two cards answering to
       one name. Nothing is said about a name that is free — the rim is the
       whole of "yes". */
    typeInto(idBox(), "friend");
    await sleep(200);
    check("a name something else answers to is refused, and says so",
      /already/.test((document.body.textContent || "")) && !!withLabel("Lock this ID") &&
        withLabel("Lock this ID").disabled,
      ([...document.querySelectorAll(".at-formneed.unmet")].map((p) => (p.textContent || "").replace(/\s+/g, " ").trim())
        .find((t) => /already/.test(t))) || "(nothing said)");

    /* And a kind of word is taken too, since 0.189: a card called `noun`
       would be one more thing answering to `{{noun}}`, beside every noun
       in the language — which is the one thing an ID is for preventing. */
    typeInto(idBox(), "verb");
    await sleep(200);
    check("a kind of word is taken as surely as another card's name is",
      !!withLabel("Lock this ID") && withLabel("Lock this ID").disabled &&
        /that is a kind of word/.test(document.body.textContent || ""),
      ([...document.querySelectorAll(".at-formneed.unmet")].map((p) => (p.textContent || "").replace(/\s+/g, " ").trim())
        .find((t) => /kind of word/.test(t))) || "(nothing said)");

    typeInto(idBox(), "name-is");
    await sleep(200);
    check("and a free one lights the tick, with nothing else said",
      !!withLabel("Lock this ID") && !withLabel("Lock this ID").disabled,
      withLabel("Lock this ID") ? "offered" : "no tick");

    /* The tick shuts the box, which is the state a saved card opens in —
       an ID is written once and read a hundred times, and a box you can
       type in is a box you can type in by accident. */
    click(withLabel("Lock this ID"));
    await sleep(250);
    check("the tick shuts the box and the ID is read rather than typed",
      !idBox() && idName() === "name-is",
      idName() || "(still a field)");
    check("and the pencil opens it again", !!withLabel("Edit this ID"),
      withLabel("Edit this ID") ? "there" : "no way back in");
    click(withLabel("Edit this ID"));
    await sleep(250);
    check("which puts the name back in the box, as it was",
      !!idBox() && idBox().value === "name-is",
      idBox() ? idBox().value : "(no field)");
    click(withLabel("Lock this ID"));
    await sleep(250);
  }

  typeInto(fieldNamed(/^Arabic$/i), "ismi");
  await sleep(80);
  typeInto(fieldNamed(/^English$/), "My name is {{friend}}");
  await sleep(200);

  /* ---- only a sentence may have a blank ----

     The card on screen is a word, and it has just had braces typed into
     it. Until 0.176 the app answered that for the teacher by quietly
     calling the card a sentence — which on a word with a table under it
     hid the table and offered to drop every box in it on the next save.
     It is refused now, and both ways out are named, because the two
     things it can mean are opposite and only the teacher knows which. */
  check("a blank typed into a word is refused rather than quietly allowed",
    !!saveBtn() && isOff(saveBtn()) &&
      /only a sentence can have one/.test(document.body.textContent || ""),
    ([...document.querySelectorAll(".at-formneed.unmet")].map((p) => (p.textContent || "").replace(/\s+/g, " ").trim())
      .find((t) => /only a sentence/.test(t))) || "(nothing said)");
  /* One way out, since 0.187: the kind was answered before this screen
     opened, so there is nothing here to call a sentence. */
  check("and the way out is named: take the braces out, or start a sentence",
    /Take the braces out of its words/.test(document.body.textContent || "") &&
      /start a new card and pick Sentence/.test(document.body.textContent || ""),
    ([...document.querySelectorAll(".at-hint")].map((h) => (h.textContent || "").replace(/\s+/g, " ").trim())
      .find((t) => /Take the braces out/.test(t))) || "(nothing said)");

  /* So a sentence is made as one, from the beginning — which is the whole
     of what changed in 0.187. */
  await leaveScreen();
  await newCard();
  await pickCardKind(/^Sentence/);
  check("a sentence is made by saying so before the editor, not by typing braces",
    screenTitle() === "Create card" &&
      !/only a sentence can have one/.test(document.body.textContent || ""),
    screenTitle() || "(no editor)");
  {
    /* Not yet saved, the type is still the question, answered Sentence. */
    const ticked = [...document.querySelectorAll('[role="radiogroup"][aria-label="What type of card"] .at-tickrow')]
      .filter((r) => !!r.querySelector("input:checked")).map((r) => (r.textContent || "").trim());
    check("a new sentence's type is answered Sentence",
      ticked.length === 1 && /^Sentence/.test(ticked[0]), ticked.join(" | ") || "(nothing ticked)");
  }
  /* No More on a sentence: nothing on it belongs there (0.755). */
  check("a sentence has four tabs: Basic, Content, Blanks, Exercises, its blanks on Blanks",
    tabNames().join("|") === "Basic|Content|Blanks|Exercises" &&
      panelOf(headedBlock(/^Blanks other cards fill$/)) === "sentences",
    `${tabNames().join("|")} · blanks on ${panelOf(headedBlock(/^Blanks other cards fill$/)) || "none"}`);
  typeInto(fieldNamed(/^Arabic$/i), "ismi");
  await sleep(80);
  typeInto(fieldNamed(/^English$/), "My name is {{friend}}");
  await sleep(300);
  check("a card with a hole in one field only cannot be saved",
    !!saveBtn() && isOff(saveBtn()),
    `save is ${saveBtn() && isOff(saveBtn()) ? "refused" : "offered"}`);
  check("and the editor says which field is short of it",
    /is missing\s+friend\b/.test(document.body.textContent || ""),
    ([...document.querySelectorAll(".at-formneed.unmet")].map((p) => (p.textContent || "").replace(/\s+/g, " ").trim())[0]) || "(nothing said)");
  typeInto(fieldNamed(/^Arabic$/i), "ismi {{friend}}");
  await sleep(200);
  check("and it can be saved once every field leaves the same hole",
    !!saveBtn() && !isOff(saveBtn()),
    `save is ${saveBtn() && isOff(saveBtn()) ? "still refused" : "offered"}`);

  /* ---- which way a field with blanks in it reads ----

     A blank is drawn as a pill and a blank's name is Latin, so a field
     that asked the browser to lay itself out by its own first strong
     character — dir="auto" — was answered about the pill. An Arabic
     sentence beginning with a blank came out running left to right, and
     so did a field holding nothing but blanks, which every field of a
     frame is while it is being written. The words decide now, and where
     there are none the language does. */
  {
    const script = () => fieldNamed(/^Arabic$/i);
    const dirOfScript = () => (script() ? script().getAttribute("dir") : "(no field)");
    typeInto(script(), "{{friend}}");
    await sleep(200);
    check("a field holding nothing but blanks reads the way the language does",
      dirOfScript() === "rtl", `dir=${dirOfScript()}`);
    typeInto(script(), "{{friend}} اسمي");
    await sleep(200);
    check("and so does an Arabic sentence that begins with one",
      dirOfScript() === "rtl", `dir=${dirOfScript()}`);
    /* And what the teacher wrote still decides, which is what laying a
       field out by its own text was for: a phrase in another script does
       not take the deck's direction. */
    typeInto(script(), "ismi {{friend}}");
    await sleep(200);
    check("while the words themselves still decide where there are any",
      dirOfScript() === "ltr", `dir=${dirOfScript()}`);
  }

  /* ---- blanks ----

     The section was called Variables and did two opposite jobs at once,
     under ninety words explaining a syntax the teacher typed by hand into
     three fields that had to agree. What is checked here is the part that
     makes the rest possible: the braces are written by a button, into
     every field at once, so the fields cannot disagree. */
  {
    const blanks = () => [...document.querySelectorAll(".at-formblock")]
      .find((b) => /^(How sentences can use this card|Blanks other cards fill)$/.test(((b.querySelector(".at-formnum") || {}).textContent || "").trim()));
    /* Which half of the section a thing is in. The block is named
       subsections doing opposite jobs and each has a box and a list, so a
       selector over the whole block would answer about whichever came
       first — and "the list under this heading" is the actual claim.
       Each subsection is a panel of its own since 0.179, so the claim is
       "inside the panel this heading names". */
    const half = (/** @type {RegExp} */ re) => {
      const block = blanks();
      if (!block) return [];
      const part = [...block.querySelectorAll(".at-part")].find((p) => {
        const line = p.querySelector(".at-groupline");
        return !!line && re.test((line.textContent || "").trim());
      });
      return part ? [...part.children].filter((k) => !k.classList.contains("at-groupline")) : [];
    };
    const inHalf = (/** @type {RegExp} */ re, /** @type {string} */ sel) =>
      half(re).flatMap((n) => [
        ...(n.matches(sel) ? [n] : []),
        ...n.querySelectorAll(sel),
      ]);
    const HOLES = /^Blanks in this card$/;
    /* The heading of the folded half carries the count of what is behind
       it — "Examples of this card with filled blanks · 2 examples" — so it
       is matched from the front rather than whole. */
    const SHOWN = /^Sentences students will see/;
    const CARDID = /^Card ID$/;
    const FILLS = /^Blanks this card can fill$/;

    check("the section is called for what it does (0.740), not Variables or Filling blanks", !!blanks(),
      [...document.querySelectorAll(".at-formnum")].map((n) => n.textContent).join(" | "));
    /* The sentences a student will be asked, filled from the cards that
       exist — the explanation that replaced the paragraphs. Each is three
       lines and not one: the sentence in the script, how it is said, and
       what it means. So the transliteration is written here too, because
       an example is only all three where the card has all three.

       They are a named subsection of their own since 0.174: they are not a
       fact about the holes but the card itself, as a student meets it, and
       a list worth reading down is worth a heading saying what it is. It
       is folded away until it is asked for, because the list is now every
       filling the card has rather than the first few of them. */
    typeInto(saidFields()[0], "ismi {{friend}}");
    await sleep(200);
    const examples = () => inHalf(SHOWN, ".at-askedline")
      .map((line) => ({
        ar: (((line.querySelector(".at-askedscript") || {}).textContent) || "").trim(),
        lat: (((line.querySelector(".at-askedsaid") || {}).textContent) || "").trim(),
        en: (((line.querySelector(".at-askedmeans") || {}).textContent) || "").trim(),
      }));
    const asked = () => examples().map((e) => [e.ar, e.lat, e.en].join(" · "));
    const fold = () => /** @type {any} */ (
      [...((blanks() || document).querySelectorAll(".at-groupfold"))]
        .find((b) => SHOWN.test(((b.querySelector("span") || {}).textContent) || "")) || null);
    check("the filled examples are a named subsection, not a preface to the holes",
      !!fold() && !inHalf(HOLES, ".at-askedline").length,
      [...((blanks() || document).querySelectorAll(".at-groupline"))]
        .map((g) => (g.textContent || "").replace(/\s+/g, " ").trim()).join(" | ") || "(no headings)");
    /* Folded to start with, and the heading is the thing that opens it:
       every filling of a frame the whole vocabulary fills is a list nobody
       asked to scroll past to reach the rest of the card. */
    check("and it is folded away until it is asked for",
      !!fold() && fold().getAttribute("aria-expanded") === "false" && !examples().length,
      fold() ? `${fold().getAttribute("aria-expanded")} · ${examples().length} lines` : "(no heading)");
    check("with the heading saying how many are in there, so it need not be opened to be answered",
      !!fold() && /2 examples/.test((fold().textContent || "").replace(/\s+/g, " ")),
      fold() ? (fold().textContent || "").replace(/\s+/g, " ").trim() : "(no heading)");
    click(fold());
    await sleep(200);
    check("and pressing it opens the list",
      !!fold() && fold().getAttribute("aria-expanded") === "true" && examples().length > 0,
      `${examples().length} shown`);
    check("and shows the sentences a student will actually be asked",
      asked().length > 0 && asked().every((line) => !/\{\{/.test(line)),
      asked().join(" / ") || "(none shown)");
    check("each one a different word, so one card does not print the same sentence twice",
      new Set(asked()).size === asked().length, asked().join(" / "));
    /* All of them, not the first few: the question a teacher has — is the
       right vocabulary behind this blank — is asked of the whole list. */
    check("as many examples as the card has fillings, not a handful of them",
      asked().length === 2, `${asked().length} shown`);
    check("and the section says the same number as what the card is met as",
      /\b2 sentences\b/.test((((blanks() || document).querySelector(".at-formrole") || {}).textContent) || ""),
      ((((blanks() || document).querySelector(".at-formrole") || {}).textContent) || "").trim() || "(nothing said)");
    /* The English alone is the one line of the question a learner is never
       asked to produce, so a preview of an Arabic frame that showed it
       alone was a preview of everything except the Arabic. */
    check("each one in the script, in how it is said, and in what it means",
      examples().length > 0 && examples().every((e) =>
        /\u0631\u0627\u0641|\u0641\u064a\u0643/.test(e.ar) && /^ismi /.test(e.lat) && /^My name is /.test(e.en)),
      asked().join(" / ") || "(none shown)");
    /* And back out, so the walk below goes on from the card it had. */
    typeInto(saidFields()[0], "");
    await sleep(200);
    check("the blank is named as a fact about the card",
      [...(blanks() || document).querySelectorAll(".at-blankchip")]
        .map((c) => (c.textContent || "").trim()).includes("friend"),
      [...(blanks() || document).querySelectorAll(".at-blankchip")].map((c) => c.textContent).join(", ") || "(none)");

    /* ---- and pointing at one says what will be put in it ----

       The chip said the blank's name and stopped there, which is the least
       of what a teacher wants to know about it: the three sentences above
       show three of its words standing in the frame, and every other word
       behind it was a question only answerable by leaving the card. */
    {
      const chip = () => /** @type {any} */ (
        [...(blanks() || document).querySelectorAll(".at-blankchip")]
          .find((c) => (c.textContent || "").trim() === "friend") || null);
      const panel = () => (blanks() || document).querySelector(".at-blankfills");
      check("a blank is something to point at, not a label",
        !!chip() && (chip().tagName === "BUTTON" || chip().getAttribute("role") === "button"),
        chip() ? chip().tagName.toLowerCase() : "(no chip)");
      check("and says nothing until it is pointed at", !panel(),
        panel() ? "already open" : "closed");
      chip().dispatchEvent(new w.MouseEvent("mouseover", { bubbles: true }));
      await sleep(200);
      const words = () => [...((panel() || document).querySelectorAll(".at-filllist li"))]
        .map((li) => ({
          ar: (((li.querySelector("b") || {}).textContent) || "").trim(),
          lat: (((li.querySelector("em") || {}).textContent) || "").trim(),
          en: (((li.querySelector("i") || {}).textContent) || "").trim(),
        }));
      check("hovering it lists the words that will fill it", !!panel() && words().length > 0,
        words().map((v) => v.en).join(", ") || "(nothing shown)");
      check("each in the script, in how it is said, and in what it means",
        words().length > 0 && words().every((v) => v.ar && v.lat && v.en),
        words().map((v) => `${v.ar} ${v.lat} ${v.en}`).join(" | ") || "(nothing shown)");
      check("which is every card that says it fills the blank, not only the three above",
        words().some((v) => /^Raphael$/.test(v.en)) && words().some((v) => /^Victor$/.test(v.en)),
        words().map((v) => v.en).join(", ") || "(nothing shown)");
      check("and how many fill it, which is whether the blank has the right words behind it",
        /\b2 words fill it\b/.test(((panel() || {}).textContent) || ""),
        (((panel() || document).querySelector(".at-eyebrow") || {}).textContent || "").trim() || "(nothing said)");
      chip().dispatchEvent(new w.MouseEvent("mouseout", { bubbles: true }));
      await sleep(200);
      check("and it goes away again on the way out", !panel(),
        panel() ? "still open" : "closed");
    }

    /* ---- and what the card leaves is read off the card ----

       This half went through a menu and then a tick list before it was a
       readout, and the tick list was the instructive mistake: it was every
       blank in the language with the card's two ticked, so a tick sat
       beside {{verb}} on a card with no verb in it, under a heading saying
       these are the blanks in this card. What a card leaves is in its own
       words — the braces are in the text — so there is nothing to decide
       and nothing to tick. It says what is there. */
    const ar = () => /** @type {any} */ (fieldNamed(/^Arabic$/i));
    const en = () => /** @type {any} */ (fieldNamed(/^English$/));
    const chips = () => inHalf(HOLES, ".at-blankchip")
      .map((c) => (c.textContent || "").trim());
    check("this half decides nothing: no list of blanks, and nothing to tick",
      !inHalf(HOLES, ".at-ticklist").length && !inHalf(HOLES, "input[type=checkbox]").length,
      `${inHalf(HOLES, ".at-tickrow").length} ticks, ${inHalf(HOLES, ".at-choosebtn").length} menus`);

    /* Taken out of the card's words, it is gone from here — and the half
       says what to write instead of listing what could be written. */
    typeInto(ar(), "ismi");
    await sleep(80);
    typeInto(en(), "My name is");
    await sleep(250);
    check("a card with no blank in its words shows none",
      chips().length === 0,
      chips().join(", ") || "(none)");
    check("and says where one is put in, which is beside the words themselves",
      /Blank/.test(((half(HOLES).map((n) => n.textContent || "").join(" ")) || "")),
      (half(HOLES).map((n) => (n.textContent || "").replace(/\s+/g, " ").trim())
        .find((t) => /None yet/.test(t))) || "(nothing said)");

    /* ---- a blank is put in, not typed ----

       Writing one meant typing the braces, the name and the spelling, and
       then the same name again in each of the other fields, with nothing
       on screen to say whether it matched what the other cards call it. A
       name half a letter out matched nothing for ever and looked exactly
       like one that matched: the last silent failure on this screen.

       So each field a sentence has carries a bar — the blanks the card
       already knows, and a button for one it does not — and the card is
       on "ismi" / "My name is" with no blanks at all, which is where a
       sentence is actually written from. */
    {
      const addIn = (/** @type {RegExp} */ re) => /** @type {any} */ (
        [...document.querySelectorAll(".at-blankadd")]
          .find((b) => re.test(b.getAttribute("aria-label") || "")) || null);
      const chip = (/** @type {RegExp} */ re) => /** @type {any} */ (
        [...document.querySelectorAll(".at-blankput")]
          .find((b) => re.test(b.getAttribute("aria-label") || "")) || null);
      /* A screen rather than a sheet since 0.251 — see BlankScreen. */
      const sheet = () => document.querySelector(".at-screen.blanks");
      const rows = () => [...((sheet() || document).querySelectorAll(".at-blanklist button"))]
        .map((b) => (b.textContent || "").replace(/\s+/g, " ").trim());
      const rowFor = (/** @type {RegExp} */ re) => /** @type {any} */ (
        [...((sheet() || document).querySelectorAll(".at-blanklist button"))]
          .find((b) => re.test((((b.querySelector("b") || {}).textContent) || "").trim())) || null);

      check("every field a sentence has offers to put a blank into it",
        !!addIn(/into Arabic$/) && !!addIn(/into Transliteration$/) && !!addIn(/into English$/),
        [...document.querySelectorAll(".at-blankadd")]
          .map((b) => b.getAttribute("aria-label")).join(" | ") || "(no buttons)");

      click(addIn(/into English$/));
      await sleep(300);
      check("the button opens a screen of the blanks this language has",
        !!sheet() && rows().length > 0, rows().slice(0, 3).join(" / ") || "(nothing offered)");
      /* The one thing a teacher cannot tell from a name: whether the hole
         they are about to write has anything to fill it. */
      check("each saying what would stand in it, and how many words do today",
        !!rowFor(/^friend$/) &&
          /2 words behind it/.test((rowFor(/^friend$/).textContent || "").replace(/\s+/g, " ")),
        rowFor(/^friend$/)
          ? (rowFor(/^friend$/).textContent || "").replace(/\s+/g, " ").trim()
          : "(no row for name)");
      /* Four kinds of name reach a card and the sheet says which is which,
         because they are four different questions: anything at all, a kind
         of word, a group somebody made, and one card by the ID it answers
         to. Two of the four are in this collection today. */
      check("and which kind of name it is, because the four are not the same question",
        /Any word/.test((rowFor(/^word$/) || {}).textContent || "") &&
          /Kind of word/.test((rowFor(/^noun$/) || {}).textContent || ""),
        rows().join(" / ") || "(nothing offered)");
      /* And it is named the way it is named everywhere else on the
         screen. The braces are how a card is stored; nothing asks a
         teacher to read them. */
      check("and names it as the blank it is, not as the braces it is stored as",
        !/[{}]/.test(rows().join(" ")), rows().slice(0, 3).join(" / "));

      click(rowFor(/^friend$/));
      await sleep(300);
      const enNow = () => /** @type {any} */ (fieldNamed(/^English$/));
      check("choosing one puts it into the field it was asked from",
        readField(enNow()) === "My name is {{friend}}",
        readField(enNow()) || "(no field)");
      check("and the screen closes behind it", !sheet(), sheet() ? "still open" : "closed");

      /* ---- and it is in the words, not beside them ----

         The bar used to carry a chip for every blank the card knew,
         marked as in this field or not, which was two pictures of one
         thing the moment the field itself could draw a blank where it
         stands. The field has it; the bar is what the field cannot say. */
      check("the blank is a pill inside the field itself",
        JSON.stringify(pillsIn(enNow())) === JSON.stringify(["friend"]),
        JSON.stringify(pillsIn(enNow())));
      check("and the field that has it is not offered it again on the bar",
        !chip(/into English$/),
        (chip(/into English$/) || {}).getAttribute?.("aria-label") || "not offered");

      /* The other half of the bargain, and the thing that used to be typed
         twice: a blank belongs to the card, so the moment one field has it
         the others offer it — which is the rule the save has always
         enforced and never once helped anybody keep. */
      check("the other fields then offer the same blank, rather than waiting to be typed",
        !!chip(/^Put the friend blank into Arabic$/) &&
          !!chip(/^Put the friend blank into Transliteration$/),
        [...document.querySelectorAll(".at-blankput")]
          .map((b) => b.getAttribute("aria-label")).join(" | ") || "(no chips)");

      click(chip(/^Put the friend blank into Arabic$/));
      await sleep(300);
      const arNow = () => /** @type {any} */ (fieldNamed(/^Arabic$/i));
      check("and one tap puts it there too",
        readField(arNow()) === "ismi {{friend}}", readField(arNow()) || "(no field)");
      check("with a space around it, because a blank is a word and is spaced like one",
        !/\S\{\{/.test(readField(arNow())) && !/\}\}\S/.test(readField(arNow())),
        readField(arNow()) || "(no field)");

      /* ---- and the cross on it takes it off ----

         The blank is in the sentence, so what takes it out is on the
         blank: one cross, and it goes from the form's three fields
         together — a blank taken out of the English alone is the
         disagreement the bar exists to keep a teacher out of. */
      click(enNow().querySelector("[data-off]"));
      await sleep(300);
      check("the cross on a blank takes it out of every field of the form",
        readField(enNow()) === "My name is" && readField(arNow()) === "ismi",
        `English "${readField(enNow())}", script "${readField(arNow())}"`);
      check("and the card is left whole rather than half a blank short",
        !!saveBtn() && !isOff(saveBtn()) && !pillsIn(enNow()).length && !pillsIn(arNow()).length,
        `save is ${saveBtn() && isOff(saveBtn()) ? "refused" : "offered"}, ` +
          `${pillsIn(enNow()).length + pillsIn(arNow()).length} pills left`);

      /* ---- one pronoun, then how it reads ----

         A pronoun reads as "I", "I am" or "am I" in English and is the
         same word in Arabic, so the list has one pronoun and choosing it
         asks which of the three. */
      click(addIn(/into English$/));
      await sleep(300);
      const names = () => [...((sheet() || document).querySelectorAll(".at-blanklist button"))]
        .map((b) => b.getAttribute("data-blank") || "");
      check("the pronoun is one blank on the list, not three",
        names().includes("pronoun") && !names().includes("pronoun-is") && !names().includes("is-pronoun"),
        names().join(" ") || "(nothing offered)");
      check("and so is the demonstrative, which reads this, this is or is this",
        names().includes("demonstrative") && !names().includes("demonstrative-is") && !names().includes("is-demonstrative"),
        names().join(" ") || "(nothing offered)");
      check("and the noun, whose readings are asked once it is chosen rather than listed",
        names().includes("noun") && !names().includes("noun-is") && !names().includes("is-noun"),
        names().join(" ") || "(nothing offered)");
      click(rowFor(/^pronoun$/));
      await sleep(300);
      const title = () => {
        const open = sheet();
        const head = open ? open.querySelector("h2") : null;
        return ((head && head.textContent) || "").trim();
      };
      check("and choosing it asks how it reads, rather than putting it in",
        title() === "How the pronoun reads" &&
          JSON.stringify(names()) === JSON.stringify(["pronoun", "pronoun-is", "is-pronoun"]) &&
          readField(enNow()) === "My name is",
        `${title()} · ${names().join(" ")} · ${readField(enNow())}`);
      click([...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Back to the blanks"));
      await sleep(300);
      check("Back from there is the list of blanks again, not the card",
        title() === "Put in a blank" && names().includes("friend"), title() || "(closed)");
      click(rowFor(/^pronoun$/));
      await sleep(300);
      click(/** @type {any} */ ((sheet() || document).querySelector('[data-blank="pronoun-is"]')));
      await sleep(300);
      check("and the reading chosen is the blank put in",
        readField(enNow()) === "My name is {{pronoun-is}}" && !sheet(),
        `${readField(enNow())} · ${sheet() ? "still open" : "closed"}`);

      /* ---- one adjective, then whether it says who ----

         An adjective is the word itself, or the word said about a person
         with no pronoun — تعبان, *I am tired* — so it too is one blank on
         the list and asks which once chosen. Looked at and left: nothing
         is put in. */
      click(addIn(/into English$/));
      await sleep(300);
      check("the adjective is one blank on the list, not two",
        names().includes("adjective") && !names().includes("adjective-is"),
        names().join(" ") || "(nothing offered)");
      click(rowFor(/^adjective$/));
      await sleep(300);
      check("and choosing it asks whether it is the word or the word said about a person",
        title() === "How the adjective reads" &&
          JSON.stringify(names()) === JSON.stringify(["adjective", "adjective-is"]),
        `${title()} · ${names().join(" ")}`);
      click([...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Back to the blanks"));
      await sleep(300);
      /* The same question for one adjective asked for by its ID. */
      click(rowFor(/^big$/));
      await sleep(300);
      check("an adjective asked for by its ID asks the same",
        title() === "How the big reads" && JSON.stringify(names()) === JSON.stringify(["big", "big-is"]),
        `${title()} · ${names().join(" ")}`);
      click([...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Back to the blanks"));
      await sleep(300);
      click([...document.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Back to the card"));
      await sleep(300);
      check("and leaving puts nothing in",
        readField(enNow()) === "My name is {{pronoun-is}}" && !sheet(),
        `${readField(enNow())} · ${sheet() ? "still open" : "closed"}`);

      /* ---- a word with a pronoun on the end, or without ----

         The pen in this collection has "my pen" written out, and it is a
         word, so a {{word}} blank asks whether the sentence wants the word
         itself or its forms with a pronoun on the end. No noun here has
         any, so {{noun}} is put straight in. */
      click(addIn(/into English$/));
      await sleep(300);
      click(rowFor(/^noun$/));
      await sleep(300);
      check("a blank whose words have no pronoun endings is put straight in",
        readField(enNow()) === "My name is {{pronoun-is}} {{noun}}" && !sheet(),
        `${readField(enNow())} · ${title() || "closed"}`);
      click(addIn(/into English$/));
      await sleep(300);
      click(rowFor(/^word$/));
      await sleep(300);
      const options = () => [...((sheet() || document).querySelectorAll(".at-blanklist button"))]
        .map((b) => (b.textContent || "").replace(/\s+/g, " ").trim());
      check("one whose words have them asks whether to use the word or those forms",
        title() === "How the word reads" && options().length === 2 &&
          /^Main form.*8 words behind it/.test(options()[0]) &&
          /^With a pronoun on the end.*my pen.*1 word behind it/.test(options()[1]),
        `${title()} · ${options().join(" / ")}`);
      click(/** @type {any} */ ((sheet() || document).querySelector('[data-rows="attached"]')));
      await sleep(300);
      const endsPicked = () => /** @type {any} */ (document.querySelector('input[name="ends-word"]:checked'));
      check("and the choice is put in with the blank, and shown under Blanks to be changed",
        readField(enNow()) === "My name is {{pronoun-is}} {{noun}} {{word}}" && !sheet() &&
          !!endsPicked() && /With a pronoun on the end/.test((endsPicked().closest("label") || {}).textContent || ""),
        `${readField(enNow())} · ${endsPicked() ? (endsPicked().closest("label") || {}).textContent : "(nothing chosen)"}`);
    }

    /* And written back into the words, it is read off them again. Into
       every field, because a card whose English has a hole and whose
       script has not cannot be saved — which this half is where you find
       out about. */
    typeInto(ar(), "ismi {{friend}}");
    await sleep(80);
    typeInto(en(), "My name is {{friend}}");
    await sleep(300);
    check("and a blank written into the words is read off them",
      JSON.stringify(chips()) === JSON.stringify(["friend"]),
      chips().join(", ") || "(none)");
    check("so the fields agree, and the card saves",
      !!saveBtn() && !isOff(saveBtn()) && !/is missing \{\{/.test(document.body.textContent || ""),
      `save is ${saveBtn() && isOff(saveBtn()) ? "refused" : "offered"}`);

    /* ---- and a sentence is a kind of card in its own right ----

       A card made of blanks is what the blanks are for, and until 0.139
       there was no way to say you were writing one: the teacher typed
       braces into a word card and hoped. Saying so puts the card's own
       editor up — the sentence, its blanks, and nothing about parts of
       speech or tables, because a sentence is not a word. */
    const blockNames = () =>
      [...document.querySelectorAll(".at-formnum")].map((n) => (n.textContent || "").trim());

    check("the editor is the sentence's own, named after what is in it",
      blockNames().includes("The sentence"), blockNames().join(" | "));
    /* And asks what to call it, exactly as a verb is asked. A sentence is
       saved as a frame with a hole in it, so a list of sentences reads as
       a list of holes unless the teacher says what each one is for. */
    const sentenceName = cardNameField();
    check("a sentence can be given a name to be listed under, as a verb can",
      !!sentenceName, thisCardAsks().join(" | "));
    /* In "This card" with the other facts about the card, and not in a
       framed section of its own between the card and its words. */
    check("and it is asked first in This card, above the sentence itself",
      !!sentenceName && /^Card name$/.test(thisCardAsks()[0] || "") &&
        !blockNames().includes("What to call it"),
      `${thisCardAsks().join(" | ")} · ${blockNames().join(" | ")}`);
    /* No "required" marker since 0.517: the line under an empty name says
       every card needs one. */
    check("and says what it is for",
      !!sentenceName && /listed and searched/.test(sentenceName.textContent || "") &&
        !/required/.test(sentenceName.textContent || ""),
      sentenceName ? (sentenceName.textContent || "").replace(/\s+/g, " ").slice(0, 160) : "(no field)");
    /* The control itself, not the list behind it: the list is on screen
       only while it is open, so a card that is still asked and shut would
       pass a check that only looked for the rows. */
    check("and stops asking what kind of word it is, because it is not one",
      !wordKindBtn() && !wordKindPencil() &&
        ![...document.querySelectorAll(".at-label")]
          .some((l) => /^What kind of word this is$/.test((l.textContent || "").trim())),
      wordKindBtn() || wordKindPencil() ? "still asked" : "not asked");
    check("and offers no second form, because another way of saying it is another sentence",
      ![...document.querySelectorAll("button")]
        .some((b) => /^Add another form$/.test((b.textContent || "").trim())),
      [...document.querySelectorAll("button")].map((b) => (b.textContent || "").trim())
        .filter((t) => /another form/i.test(t)).join(" | ") || "no such button");

    /* A blank named after a kind of word — "{{noun}} {{adjective}}" is all
       a teacher has to write and every noun they have made joins in — and
       the section reads it off the words like any other. */
    typeInto(ar(), "ismi {{friend}} {{noun}}");
    await sleep(80);
    typeInto(en(), "My name is {{friend}} {{noun}}");
    await sleep(300);
    check("a blank named after a kind of word is read off the words too",
      JSON.stringify(chips()) === JSON.stringify(["friend", "noun"]),
      chips().join(", ") || "(none)");
    check("and the sentence saves, because every field leaves the same two",
      !!saveBtn() && !isOff(saveBtn()) && !/is missing \{\{/.test(document.body.textContent || ""),
      `save is ${saveBtn() && isOff(saveBtn()) ? "refused" : "offered"}`);
    /* And it is filled by the words that say they are nouns, with nothing
       written on any of them to say so — which is the whole bargain: a
       teacher writes the sentence, and the vocabulary joins in. Asked for
       again, because calling the card a sentence built the editor afresh
       and the examples fold away on every card until somebody opens them. */
    if (fold() && fold().getAttribute("aria-expanded") === "false") {
      click(fold());
      await sleep(200);
    }
    const nounLines = () => [...((blanks() || document).querySelectorAll(".at-askedline .at-askedmeans"))]
      .map((n) => (n.textContent || "").trim());
    check("and a blank named after a kind of word is filled by the words of that kind",
      nounLines().length > 0 && nounLines().every((line) => /teacher/.test(line)),
      nounLines().join(" / ") || "(none shown)");

    /* ---- which tenses a blank asks its verbs for ----

       A verb card is right to carry every tense, and the sentence is what
       says when the thing happened: "yesterday {{friend}} {{verb}}" is met
       as the present, the past and the command one after another, and two
       of those say something nobody means. So the one thing in this
       subsection that is not a readout is here — under the blanks, because
       it is a fact about a blank rather than about the words behind it.

       Only where there is something to ask. {{friend}} and {{noun}} above
       are filled by words with no tenses, and neither was offered a row of
       ticks; a language whose verbs take one form would be offered none
       either. */
    {
      /* The ticks, not the radio buttons beside them saying which blank
         each agrees with. */
      const tenseRows = () => inHalf(HOLES, ".at-ticklist .at-tickrow")
        .filter((r) => r.querySelector("input[type=checkbox]"));
      const tenseNames = () => tenseRows()
        .map((r) => (((r.querySelector("b") || {}).textContent) || "").trim());
      const tenseRow = (/** @type {RegExp} */ re) => /** @type {any} */ (
        tenseRows().find((r) => re.test((((r.querySelector("b") || {}).textContent) || "").trim())) || null);
      const tenseSaid = () => inHalf(HOLES, ".at-field .at-label, .at-field .at-hint")
        .map((n) => (n.textContent || "").replace(/\s+/g, " ").trim()).join(" · ");

      check("a blank with no verbs behind it is asked nothing about tenses",
        !tenseRows().length, tenseNames().join(", ") || "(nothing asked)");

      typeInto(ar(), "mbaari7 {{friend}} {{verb}}");
      await sleep(80);
      typeInto(en(), "yesterday {{friend}} {{verb}}");
      await sleep(320);
      check("a blank that verbs fill is asked which tenses it wants them in",
        JSON.stringify(tenseNames()) === JSON.stringify(["present", "past", "command", "subjunctive"]),
        tenseNames().join(", ") || "(nothing asked)");
      /* And which blank the verb agrees with: the first other, until the
         teacher links it to another or to nothing. */
      const linkRows = () => inHalf(HOLES, ".at-ticklist .at-tickrow")
        .filter((r) => r.querySelector("input[type=radio][name='agrees-verb']"))
        .map((r) => (r.textContent || "").replace(/\s+/g, " ").trim());
      check("and which blank it agrees with, the first other one until it says",
        linkRows().length === 3 && /first other blank/.test(linkRows()[0]) && /friend/.test(linkRows()[0])
          && /Nothing/.test(linkRows()[2]),
        linkRows().join(" | ") || "(nothing asked)");
      check("and says which blank it is about, and that nothing ticked is any tense",
        /verb/.test(tenseSaid()) && /Any tense/.test(tenseSaid()),
        tenseSaid() || "(nothing said)");

      /* Every form of every verb, until the teacher says otherwise — which
         is what every sentence written before this was met as. */
      if (fold() && fold().getAttribute("aria-expanded") === "false") {
        click(fold());
        await sleep(200);
      }
      const verbLines = () => [...((blanks() || document).querySelectorAll(".at-askedline .at-askedmeans"))]
        .map((n) => (n.textContent || "").trim());
      check("and until it does, the sentence is met in every one of them",
        verbLines().some((l) => /he ate/.test(l)) && verbLines().some((l) => /he eats/.test(l)),
        verbLines().join(" / ").slice(0, 160) || "(none shown)");

      click(/** @type {any} */ (tenseRow(/^past$/)).querySelector("input"));
      await sleep(320);
      check("ticking one takes the sentence down to the verbs of that tense",
        verbLines().length > 0 && verbLines().every((l) => /ate/.test(l)),
        verbLines().join(" / ").slice(0, 160) || "(none shown)");
      check("and the dictionary form goes with them, being in no tense at all",
        !verbLines().some((l) => /to eat/i.test(l)),
        verbLines().join(" / ").slice(0, 160) || "(none shown)");
      /* The word in the other hole is not a verb, so nothing here touches
         it: a name is in no tense, and dropping it would answer a question
         nobody asked. */
      check("while the words in the blank beside it stand where they always did",
        verbLines().some((l) => /Raphael/.test(l)) && verbLines().some((l) => /Victor/.test(l)),
        verbLines().join(" / ").slice(0, 160) || "(none shown)");
      check("and the section says what it has been narrowed to",
        /past/.test(tenseSaid()) && !/Any tense/.test(tenseSaid()),
        tenseSaid() || "(nothing said)");

      /* And unticking the last one is how it is taken off again, which is
         why there is no third state to explain. */
      click(/** @type {any} */ (tenseRow(/^past$/)).querySelector("input"));
      await sleep(320);
      check("unticking the last one gives the sentence every tense back",
        verbLines().some((l) => /he eats/.test(l)) && /Any tense/.test(tenseSaid()),
        tenseSaid() || "(nothing said)");

      /* Left as the teacher found it, so what follows is about the same
         sentence the checks above were written against. */
      typeInto(ar(), "ismi {{friend}} {{noun}}");
      await sleep(80);
      typeInto(en(), "My name is {{friend}} {{noun}}");
      await sleep(320);
    }

    /* And back, because a word and a sentence are the same card written
       two ways. What was typed is still there — and, since 0.176, saying
       it is a word again is saying its blanks should not be there, which
       is refused rather than acted on: the braces are the teacher's words
       and nothing here is going to delete them for them. */

    /* ---- the section's other half: this card filling somebody else's ----

       Two jobs in one block, and until 0.159 the second appeared and
       disappeared with nothing naming it, so a teacher looking for where a
       word is offered to other cards found either an unlabelled button or
       nothing at all. They are two named subsections now, both always on
       screen, and the second is a list — of blank ids, on the screen, with
       the box that names a new one above it — because a word stands in
       more than one kind of hole as soon as somebody writes a second frame
       about it. */
    {
      const groups = () => [...((blanks() || document).querySelectorAll(".at-groupline"))]
        .map((g) => (g.textContent || "").trim());
      /* Three named parts rather than one block doing three jobs: what
         this card leaves open, the name it answers to, and the groups it
         is in. The last two are both about being borrowed, which is why
         they are neighbours under one heading rather than a field at the
         top of the screen and a list at the bottom. */
      /* The card's own name folded to one row while it has none (0.740). */
      const idFold = () => (blanks() || document).querySelector('[data-el="id-fold"]');
      check("the section is named parts, not one block doing several jobs",
        groups().includes("Blanks in this card") &&
          (groups().includes("Card ID") || !!idFold()),
        groups().join(" | ") || "(no headings)");
      /* And the ID is one of them rather than a field at the top of the
         screen: what it is for is filling somebody else's blank, so it is
         read beside the groups that do the same job. */
      const idHalf = () => idFold() ? ((idFold() || {}).textContent || "") : inHalf(CARDID, ".at-hint, .at-idrow, .at-shutrow")
        .map((n) => (n.textContent || "").replace(/\s+/g, " ").trim()).join(" · ");
      check("the card's own name is one of them, folded as optional or saying what it is for",
        (!!idFold() && /Optional/.test(idHalf())) || /Lets a sentence ask for this card and no other/.test(idHalf()),
        idHalf() || "(nothing there)");
      /* A card with a blank of its own fills none — a sentence dropped
         into somebody else's hole is a sentence with a gap where the point
         was — so the half that offers it says why rather than offering a
         control there is no answer to. */
      /* The custom tags live in a sheet of their own now, opened from the
         section — see TagSheet — so what is in it is looked for there. */
      const inSheet = (/** @type {string} */ sel) =>
        [...document.querySelectorAll(`.at-tagsheet ${sel}`)];
      const tagsBtn = () => /** @type {any} */ (
        inHalf(FILLS, "button").find((b) => /^Add a group$/.test((b.textContent || "").trim())) || null);
      const openTags = async () => {
        if (document.querySelector(".at-tagsheet") || !tagsBtn()) return;
        click(tagsBtn());
        await sleep(200);
      };
      const newBox = () => /** @type {any} */ (inSheet(".at-blanknew")[0] || null);
      /* Since 0.740 a box that does not apply is not drawn: no Groups part
         and no paragraph saying why on a sentence that fills none. */
      check("and a sentence that leaves a blank shows no Groups part at all",
        !groups().includes("Blanks this card can fill") && !/fills none/.test(((blanks() || {}).textContent) || "") && !newBox(),
        groups().join(" | "));

      /* The card that fills somebody else's blank has to be a word to be
         offered the question at all: a sentence dropped into a hole is a
         sentence with a gap where the point was. */
      check("a sentence is offered no group to join, because it fills none",
        !tagsBtn() && !inSheet(".at-tickrow").length,
        tagsBtn() ? "a button to add them" : `${inSheet(".at-tickrow").length} groups offered`);

      /* And the other half comes alive on a word — which is a different
         card, not this one called something else: a sentence goes on being
         one, and since 0.187 there is nowhere to say otherwise. */
      await leaveScreen();
      await newCard();
      await pickCardKind(/^Word or phrase/);
      typeInto(fieldNamed(/^Arabic$/i), "rafa");
      await sleep(80);
      typeInto(fieldNamed(/^English$/), "Raphael");
      await sleep(300);

      /* The blanks it may fill, as a list on the screen. It was a menu
         that had to be opened — and a list you have to open to see is a
         list you answer without reading. */
      /* Under Custom tags, a button — and what it opens is the list. */
      check("custom tags are added from a button under their heading",
        !!tagsBtn() && !inSheet(".at-tickrow").length,
        tagsBtn() ? "a button, nothing listed yet" : "(no button)");
      await openTags();
      check("which opens a sheet of them, titled for what it is",
        !!document.querySelector('.at-tagsheet[role="dialog"]') &&
          /^Your groups$/.test(((document.querySelector(".at-tagsheet .at-modaltitle") || {}).textContent || "").trim()),
        document.querySelector(".at-tagsheet") ? "open" : "(no sheet)");
      const fillList = () => inSheet(".at-tickrow");
      const fillNames = () => fillList()
        .map((r) => (((r.querySelector("b") || {}).textContent) || "").trim());
      const fillRow = (/** @type {RegExp} */ re) => /** @type {any} */ (
        fillList().find((r) => re.test((((r.querySelector("b") || {}).textContent) || "").trim())) || null);
      const ticked = () => fillList()
        .filter((r) => /** @type {any} */ (r.querySelector("input")).checked)
        .map((r) => (((r.querySelector("b") || {}).textContent) || "").trim());
      /* On a word that fills nothing yet, the heading says what the section
         is for on this kind of card. */
      check("a word's section says it is about filling sentence cards' blanks",
        /A sentence can leave a gap for any word in a group, like colours or foods\./.test(
          (((blanks() || document).querySelector(".at-formrole") || {}).textContent) || ""),
        (((blanks() || document).querySelector(".at-formrole") || {}).textContent) || "(no line)");
      check("the groups it can join are a list on the screen, not a menu to open",
        fillList().length > 0 && !inHalf(FILLS, ".at-choosebtn").length,
        fillNames().join(", ") || "(no list)");
      /* The ticked list is the tags somebody wrote. A card fills {{noun}}
         by saying it is a noun, so a tick for it would do nothing — and
         since 0.239 that holds for every kind of word, `name` included,
         however many sentences leave a {{name}} blank: a tag named for a
         subtype is the subtype. {{friend}} is a tag of the teacher's own. */
      check("and they are the tags somebody wrote, never a subtype's name",
        fillNames().includes("friend") &&
          !["word", "name", "person", "place", "noun", "verb", "adjective", "pronoun", "preposition"]
            .some((kind) => fillNames().includes(kind)),
        fillNames().join(", ") || "(no list)");
      check("with what each is worth, which is whether to tick it",
        fillList().every((r) => /\d/.test(((r.querySelector("i") || {}).textContent) || "")),
        fillList().map((r) => (((r.querySelector("i") || {}).textContent) || "").trim()).join(" | "));

      /* ---- and above them, the tags the card wears anyway ----

         A card fills its kind of word and {{word}} with nothing ticked, so
         leaving those out left a teacher reading a list of the blanks
         their card fills that did not have the commonest two in it. They
         are shown since 0.189 — grouped, flat rather than ticked, because
         the answer to them is the kind of word further up the screen. */
      {
        const fixed = () => inHalf(FILLS, ".at-tagchips:not(.at-customchips) .at-tagchip");
        const fixedNames = () => fixed()
          .map((r) => (r.textContent || "").trim());
        const runs = () => inHalf(FILLS, ".at-eyebrow")
          .map((n) => (n.textContent || "").trim());
        check("the default tags are listed too, in a run of their own",
          runs()[0] === "Groups based on the kind of card" && runs().includes("Groups you added") && !runs().includes("Custom tags"),
          runs().join(" | ") || "(no runs)");
        /* And each run says what it is directly under its own heading. */
        const underHead = (/** @type {string} */ head) => {
          const h = inHalf(FILLS, ".at-eyebrow").find((e) => (e.textContent || "").trim() === head);
          return h && h.nextElementSibling ? (h.nextElementSibling.textContent || "").replace(/\s+/g, " ").trim() : "";
        };
        check("each run of tags is explained right under its heading",
          /follow from the kind of card this is/.test(underHead("Groups based on the kind of card")) &&
            /group that already exists/.test(underHead("Groups you added")),
          `${underHead("Groups based on the kind of card")} | ${underHead("Groups you added")}`);
        /* Only the ones this card has: it is a word nobody has said the
           kind of, so {{word}} and no kind of word. */
        check("and only the ones this card actually has are shown",
          JSON.stringify(fixedNames()) === JSON.stringify(["word"]),
          fixedNames().join(", ") || "(none listed)");
        /* And nothing about them says they can be pressed. */
        check("shown as plain labels, with nothing to tick",
          fixed().length > 0 && fixed().every((r) =>
            r.tagName === "SPAN" && !r.querySelector("input, button, .at-icon")),
          fixed().map((r) => r.outerHTML.slice(0, 60)).join(" | "));
        /* And none of them can be typed in as a group, because each is
           already a name on this list. */
        const newInput = () => /** @type {any} */ (inSheet(".at-blanknew input")[0] || null);
        const addBtn = () => /** @type {any} */ (inSheet(".at-blanknew > .at-btn")[0] || null);
        typeInto(newInput(), "noun");
        await sleep(200);
        check("and a group cannot be named after one of them",
          !!addBtn() && addBtn().disabled,
          addBtn() ? (addBtn().disabled ? "refused" : "offered") : "(no button)");
        /* A search box with something in it has a cross that empties it
           (0.599), and only then. */
        const cross = () => inSheet(".at-blanknew .at-searchclear")[0] || null;
        check("a search box with something typed has a cross to clear it",
          !!cross() && cross()?.getAttribute("aria-label") === "Clear the search",
          cross() ? "there" : "(no cross)");
        click(cross());
        await sleep(150);
        check("and the cross empties it, and goes",
          newInput()?.value === "" && !cross(),
          `"${newInput()?.value}" ${cross() ? "cross still there" : ""}`);
        typeInto(newInput(), "");
        await sleep(150);
      }

      /* And the box that names a new one, above the list rather than at
         the bottom of a menu: naming the first blank of a kind is the one
         thing here nobody can do by choosing. */
      check("the box that names a new group is on the screen too",
        !!newBox() && !!newBox().querySelector("input"),
        newBox() ? "there" : "still behind a button");
      check("and above the list, where it is reached without scrolling past it",
        !!newBox() && !!fillList().length &&
          !!(newBox().compareDocumentPosition(fillList()[0]) & 4),
        newBox() && fillList().length ? "above" : "(nothing to compare)");
      /* And the same box finds a tag as it names one: what is typed there
         narrows the list under it, so a tag that exists is found before a
         second one like it is made. */
      {
        const findBox = () => /** @type {any} */ (inSheet(".at-blanknew input")[0] || null);
        const addNew = () => /** @type {any} */ (inSheet(".at-blanknew > .at-btn")[0] || null);
        const all = fillNames();
        typeInto(findBox(), "fri");
        await sleep(200);
        const narrowed = fillNames();
        check("typing in the box narrows the tags to the ones that match",
          narrowed.includes("friend") && narrowed.every((n) => n.includes("fri")),
          `${all.join(", ")} → ${narrowed.join(", ") || "(none)"}`);
        typeInto(findBox(), "zzqq");
        await sleep(200);
        const none = inSheet(".at-tagsheetlist .at-hint")
          .map((n) => (n.textContent || "").replace(/\s+/g, " ").trim()).join(" ");
        check("and says so when none matches, with Add still there to make it",
          !fillList().length && /No group has .zzqq. in its name/.test(none) &&
            !!addNew() && !addNew().disabled,
          none || "(nothing said)");
        typeInto(findBox(), "");
        await sleep(200);
        check("and emptying it brings every tag back",
          JSON.stringify(fillNames()) === JSON.stringify(all),
          fillNames().join(", "));
      }
      /* And the button that opens it is under the Custom tags heading, not
         over the default tags it has nothing to do with. */
      {
        const customHead = inHalf(FILLS, ".at-eyebrow")
          .find((e) => (e.textContent || "").trim() === "Groups you added");
        check("and the button is under the Custom tags heading",
          !!tagsBtn() && !!customHead && !!(customHead.compareDocumentPosition(tagsBtn()) & 4),
          customHead ? "compared" : "(no heading)");
      }

      /* What the card's own ticks say about being drilled, before and
         after it joins a group — see `guess` in the draft. */
      const ownTick = (/** @type {RegExp} */ re) =>
        practiceTick(/^(The main form|The verb)$/, re.test("On its own") ? "own" : "lend");
      await openPractice();
      check("a card in no group is a question of its own, like any other",
        !!ownTick(/On its own/) && ownTick(/On its own/).checked,
        ownTick(/On its own/) ? String(ownTick(/On its own/).checked) : "(no tick)");

      /* Ticking one is what says the card fills it. */
      click(/** @type {any} */ (fillRow(/^friend$/).querySelector("input")));
      await sleep(250);
      /* The form's heading carries its own actions as icons, and the
         recording button is the answer's, beside its grammar. */
      {
        const head = /** @type {any} */ (document.querySelector(".at-formtile.main .at-formhead"));
        const about = /** @type {any} */ (document.querySelector(".at-formtile.main .at-answerabout"));
        const formsRole = [...document.querySelectorAll(".at-formhead")]
          .find((h) => ((h.querySelector(".at-formnum") || {}).textContent || "").trim() === "Forms");
        check("what a form is is said once, under Forms, and not on each panel",
          !!formsRole && /A form is one shape of the word/.test(formsRole.textContent || "") &&
            !/main form of the card|Another form of the same card/.test(document.body.textContent || ""),
          formsRole ? (formsRole.textContent || "").trim() : "(no Forms heading)");
        await openPractice();
        const list = /** @type {any} */ ((cardOnScreen() || document).querySelector(".at-practice"));
        const listHead = list ? list.closest(".at-formblock").querySelector(".at-formrole") : null;
        check("the practice ticks are explained once, under their heading, not in each tick",
          !!listHead && /^Choose where each form comes up in practice\.( Inside sentence cards lets any sentence use it; each sentence chooses which kinds of form it wants\.)?$/.test(
            (listHead.textContent || "").trim()) &&
            practiceRows().every((r) => !/Choose where/.test(r.textContent || "")),
          list ? (list.closest(".at-formblock").textContent || "").trim().slice(0, 160) : "(no ticks)");
        check("a form's heading has Duplicate as an icon, and no recording button",
          !!head && !!head.querySelector('.at-icon[aria-label="Duplicate this form"]') &&
            !/Record/.test(head.textContent || "") && !head.querySelector('[aria-label^="Recordings"]'),
          head ? (head.textContent || "").trim() : "(no heading)");
        check("the recording button sits beside Grammar, under the word",
          !!about && !!about.querySelector('[aria-label^="Recordings"]') && /Grammar/.test(about.textContent || ""),
          about ? (about.textContent || "").trim() : "(no row)");
        /* And beside it, the way to add a picture of what the word means. */
        const imgBtn = about ? /** @type {any} */ (about.querySelector('[aria-label^="Images"]')) : null;
        check("with Add image beside Record",
          !!imgBtn && /^Add image$/.test((imgBtn.textContent || "").trim()) &&
            !!(about.querySelector('[aria-label^="Recordings"]').compareDocumentPosition(imgBtn) & 4),
          imgBtn ? (imgBtn.textContent || "").trim() : "(no button)");
        click(imgBtn);
        await sleep(250);
        const shot = () => /** @type {any} */ ([...document.querySelectorAll(".at-screen")]
          .find((sc) => /^Images/.test(((sc.querySelector(".at-screenhead h2") || {}).textContent || "").trim())) || null);
        check("which opens a screen of its own, as recording does",
          !!shot() && [...(shot() || document).querySelectorAll("label.at-btn")]
            .some((l) => /Choose an image/.test(l.textContent || "") && !!l.querySelector('input[type="file"][accept="image/*"]')) &&
            [...(shot() || document).querySelectorAll("label.at-btn")]
              .some((l) => /Take a photo/.test(l.textContent || "") && !!l.querySelector('input[capture="environment"]')),
          shot() ? (shot().textContent || "").replace(/\s+/g, " ").slice(0, 160) : "(no screen)");
        click([...(shot() || document).querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Back to the card"));
        await sleep(250);
        check("and goes back to the card", !shot(), shot() ? "still open" : "closed");
      }
      check("ticking one says this card fills it",
        JSON.stringify(ticked()) === JSON.stringify(["friend"]),
        ticked().join(", ") || "(none ticked)");
      /* And with a tag ticked the section still says what it is for, the
         tag says where it is used, and nothing under the list says it all
         again. */
      {
        const role = (((blanks() || document).querySelector(".at-formrole") || {}).textContent || "").trim();
        check("the section's line stays the same once a tag is ticked",
          role === "A sentence can leave a gap for any word in a group, like colours or foods.", role || "(no line)");
        check("a tag says how many cards use it",
          /used in \d+ card/.test((fillRow(/^friend$/) || {}).textContent || ""),
          ((fillRow(/^friend$/) || {}).textContent || "").trim());
        const customPills = inHalf(FILLS, ".at-customchips .at-tagchip").map((c) => (c.textContent || "").trim());
        check("and a ticked tag shows on the card as a pill, as the default ones do",
          JSON.stringify(customPills) === JSON.stringify(["friend"]),
          customPills.join(", ") || "(no pills)");
        check("and nothing after the tags repeats what ticking one did",
          !/can borrow this word|under the form itself/.test(((blanks() || {}).textContent) || ""),
          "said");
      }
      /* And joining a group is what makes a card look like a value —
         "what does Raphael mean" is not a question — so the tick under
         the form goes off with it, where the teacher can see it and say
         otherwise. It used to be a hidden third state of a card-wide
         toggle nobody was shown. */
      await openPractice();
      check("joining its first group stops it being asked on its own",
        !!ownTick(/On its own/) && !ownTick(/On its own/).checked,
        ownTick(/On its own/) ? String(ownTick(/On its own/).checked) : "(no tick)");
      check("while it goes on being lent to the sentences that borrow it",
        !!ownTick(/Inside sentence cards/) && ownTick(/Inside sentence cards/).checked,
        ownTick(/Inside sentence cards/)
          ? String(ownTick(/Inside sentence cards/).checked) : "(no tick)");

      /* And a second, which is the whole reason this is a list: the one
         word is a name and a greeting, rather than two cards carrying it
         and two schedules for the same word. */
      typeInto(newBox().querySelector("input"), "greeting");
      await sleep(120);
      click([...newBox().querySelectorAll("button")]
        .find((b) => /^Add$/.test((b.textContent || "").trim())));
      await sleep(300);
      check("a group nobody has named yet is typed in, and joins the list ticked",
        JSON.stringify(ticked().slice().sort()) === JSON.stringify(["friend", "greeting"]),
        ticked().join(", ") || "(none ticked)");

      const modal = () => /** @type {any} */ (document.querySelector(".at-modal"));
      const modalBtns = () => modal() ? [...modal().querySelectorAll("button")] : [];
      const modalBtn = (/** @type {RegExp} */ re) => /** @type {any} */ (
        modalBtns().find((b) => re.test((b.textContent || "").trim())) || null);

      /* ---- taking one off every card ----

         The other thing done to a name several cards share, beside the
         pencil and for the same reason: a group nobody wants any more is
         only visible from a card that is in it. It can mean one thing —
         taking this card out is the tick two rows to its left — so the
         question is whether to do it at all, and what it costs. */
      const bin = (/** @type {RegExp} */ re) => /** @type {any} */ (
        (fillRow(re) ? fillRow(re).parentElement : document)
          .querySelector('button[aria-label^="Take every card out of the group"]') || null);
      check("a group cards actually fill offers to come off all of them",
        !!bin(/^friend$/), bin(/^friend$/) ? "there" : "(no bin)");
      /* And one nothing fills does not: there is nothing to take off
         anybody, and a button that would do nothing is worse than none. */
      check("while one nobody fills yet does not, having nothing to come off",
        !bin(/^greeting$/), bin(/^greeting$/) ? "offered anyway" : "not offered");

      click(bin(/^friend$/));
      await sleep(300);
      check("the bin asks before it reaches past this card",
        !!modal() && /^Take every card out of friend\?$/.test(
          ((modal().querySelector(".at-modaltitle") || {}).textContent || "").trim()),
        modal() ? ((modal().querySelector(".at-modaltitle") || {}).textContent || "").trim() : "(nothing asked)");
      /* Not "are you sure" — what it costs, in both directions: the cards
         that lose the tag and keep everything else, and the sentences left
         asking for a name nothing answers to. That second half is the one
         nobody would think of and the one that re-ticking cannot undo. */
      const asked = () => ((modal() || {}).textContent || "").replace(/\s+/g, " ");
      check("and says what goes with it, and what does not",
        /leave the group/.test(asked()) && /progress/.test(asked()),
        asked().slice(0, 160) || "(nothing said)");
      check("including the sentences that go on asking for the name",
        /goes on being asked/.test(asked()),
        asked().slice(0, 240) || "(nothing said)");

      /* Answered no, nothing has happened. */
      click(modalBtn(/^Cancel$/));
      await sleep(250);
      check("answering no leaves the group exactly as it was",
        !modal() && JSON.stringify(ticked().slice().sort()) === JSON.stringify(["friend", "greeting"]),
        ticked().join(", ") || "(none ticked)");

      click(bin(/^friend$/));
      await sleep(300);
      click(modalBtn(/^Take them all out$/));
      await sleep(300);
      check("and answering yes takes it off this card with the rest",
        !modal() && JSON.stringify(ticked()) === JSON.stringify(["greeting"]),
        ticked().join(", ") || "(none ticked)");
      /* The row stays, because the list is the collection as it is stored
         and nothing is stored until the card is saved — the same way a
         rename leaves the old name on the list until then. */
      check("the row stays until the save that carries the answer out",
        fillNames().includes("friend"), fillNames().join(", "));

      /* Ticked back on, so the walk below meets the card it expects: this
         card is in the group again, and the answer it carries out is the
         one being tested here rather than a card that quietly left. */
      click(/** @type {any} */ (fillRow(/^friend$/).querySelector("input")));
      await sleep(250);

      /* And unticking is how one is taken off. */
      click(/** @type {any} */ (fillRow(/^friend$/).querySelector("input")));
      await sleep(250);
      check("and unticking one takes it off, leaving the others",
        JSON.stringify(ticked()) === JSON.stringify(["greeting"]),
        ticked().join(", ") || "(none ticked)");
      click(/** @type {any} */ (fillRow(/^greeting$/).querySelector("input")));
      await sleep(250);
      check("down to none, which is what an ordinary card is",
        ticked().length === 0 && fillNames().includes("friend"),
        ticked().join(", ") || "(none ticked)");
      await openPractice();
      check("and leaving the last group makes it a question again",
        !!ownTick(/On its own/) && ownTick(/On its own/).checked,
        ownTick(/On its own/) ? String(ownTick(/On its own/).checked) : "(no tick)");

      /* ---- renaming one ----

         A group tag is a name several cards share and the only place a
         misspelt one is visible is a card that carries it, so the pencil
         that renames it is on the row. What it asks is the one question a
         rename has: does the new name follow into every card that writes
         it, or does this card alone move? */
      click(/** @type {any} */ (fillRow(/^friend$/).querySelector("input")));
      await sleep(250);
      const pencil = (/** @type {RegExp} */ re) => /** @type {any} */ (
        (fillRow(re) ? fillRow(re).parentElement : document)
          .querySelector('button[aria-label^="Rename the group"]') || null);
      click(pencil(/^friend$/));
      await sleep(250);
      const renameBox = () => /** @type {any} */ (inSheet(".at-tagrow input.at-input")[0] || null);
      check("the pencil on a tag opens its name for editing, in place",
        !!renameBox() && renameBox().value === "friend",
        renameBox() ? renameBox().value : "(no box)");
      typeInto(renameBox(), "friends");
      await sleep(150);
      click([...document.querySelectorAll("button")]
        .find((b) => b.getAttribute("aria-label") === "Rename the group friend"));
      await sleep(300);

      check("renaming a tag asks whether the name follows it everywhere",
        !!modal() && !!modalBtn(/^Change it everywhere$/) && !!modalBtn(/^Only here$/),
        modalBtns().map((b) => (b.textContent || "").trim()).join(" | ") || "(nothing asked)");

      /* Answered the narrow way: this card leaves the group for one of the
         new name, and every other card that carries the old one is left
         exactly as it was. */
      click(modalBtn(/^Only here$/));
      await sleep(300);
      check("and answering “only here” moves this card alone",
        JSON.stringify(ticked()) === JSON.stringify(["friends"]) && fillNames().includes("friend"),
        `${ticked().join(", ") || "(none ticked)"} · offered ${fillNames().join(", ")}`);
      click(/** @type {any} */ (fillRow(/^friends$/).querySelector("input")));
      await sleep(250);
    }
  }

  /* ---- a verb, where the dictionary form is a cell of its own table ----

     Arabic has no infinitive: a dictionary lists the he-past, which is a
     cell of the table. So on this language the cell carries everything the
     card's own word does, and the block asking for it again was asking for
     the same word twice and then for the two to be kept in step by hand.
     The block is not shown; the cell is the card. */
  {
    /* Back to a plain word, out of the frame the walk above left behind. */
    typeInto(fieldNamed(/^Arabic$/i), "akal");
    await sleep(80);
    typeInto(fieldNamed(/^English$/), "to eat");
    await sleep(200);

    /* And the plainest card there is says what of it is drilled — under
       the word itself, which is what the ticks are about. 0.134 hid the
       question altogether on a card with one part, which is every
       ordinary word; 0.158 put it back as a list at the foot of the
       screen naming parts in the editor's own words; 0.179 asks it where
       the thing being drilled is. */
    {
      await openPractice();
      const formBlock = [...document.querySelectorAll(".at-formblock")].find((b) =>
        /^Form 1$/.test(((b.querySelector(".at-formnum") || {}).textContent || "").trim()));
      const parts = formBlock ? [...formBlock.querySelectorAll(".at-part")] : [];
      /* The form's own fields are the one subsection with no name across
         the top: the block above already says which form this is, and the
         others are named because they are additions to it. */
      check("a form is cut into subsections, and its own fields are the unnamed one",
        parts.length >= 1 && !parts[0].querySelector(":scope > .at-groupline"),
        parts.map((g) => ((g.querySelector(":scope > .at-groupline") || {}).textContent || "").trim() || "(unnamed)")
          .join(" | ") || "(no subsections)");
      /* Since 0.482 what is drilled is one list on the Exercises tab, a
         line per form showing the form's own words — not ticks at the
         foot of each form. */
      const list = /** @type {any} */ ((cardOnScreen() || document).querySelector('[role=tabpanel][aria-label="exercises"] .at-practice'));
      const section = list ? list.closest(".at-formblock") : null;
      const own = practiceRows()[0];
      check("an ordinary word says what of it is drilled, on the Exercises tab, a line naming the word",
        !!list && !!own && /^The main form$/.test(((own.querySelector(".at-practicetitle") || {}).textContent || "").trim()) &&
          !!(own.querySelector(".at-practicenote") || {}).textContent &&
          !(formBlock && formBlock.querySelector(".at-practicetick")),
        practiceRows().map((r) => (r.textContent || "").trim()).join(" | ") || "(no list)");
      const drillName = () => section
        ? ((section.querySelector(".at-formnum") || {}).textContent || "").trim() : "";
      check("named for what it answers about, which is what is practised",
        /^How each form is practised$/.test(drillName()), drillName() || "(no heading)");
      const heads = list ? [...list.querySelectorAll(".at-practicerow.head [role=columnheader]")].map((h) => (h.textContent || "").trim()) : [];
      const only = own ? [...own.querySelectorAll("input.at-practicetick")] : [];
      check("two ticks — on its own, and in sentences — both on",
        only.length === 2 && heads[1] === "On its own" && heads[2] === "In sentences" &&
          only.every((t) => /** @type {any} */ (t).checked),
        heads.join(" | ") || "(no lines)");
      /* And the second says what it decides, beside what a sentence
         decides: whether the form may be used at all, where the sentence
         chooses the kinds of form it wants. */
      check("the line over the ticks says the sentence tick lets any sentence use the form, and each sentence chooses the kinds it wants",
        !!section && /Inside sentence cards lets any sentence use it; each sentence chooses which kinds of form it wants\./.test(
          ((section.querySelector(".at-formrole") || {}).textContent) || ""),
        section ? ((section.querySelector(".at-formrole") || {}).textContent || "").trim() : "(no ticks)");
    }

    const block = (/** @type {RegExp} */ re) =>
      [...document.querySelectorAll(".at-formblock")].find((b) =>
        re.test(((b.querySelector(".at-formnum") || {}).textContent || "").trim()));
    /* Re-queried each time rather than held: the list re-renders between
       clicks, so a row kept in a variable is a row that is no longer on the
       screen. And it has to be opened first — see openWordKind. */
    const formsRow = (/** @type {RegExp} */ re) =>
      /** @type {any} */ ([...document.querySelectorAll(
        '[role="radiogroup"][aria-label="What kind of word this is"] .at-tickrow')]
        .find((r) => re.test((r.textContent || "").trim())) || null);
    const kindBtn = (/** @type {RegExp} */ re) => {
      const row = formsRow(re);
      return row ? row.querySelector("input") : null;
    };
    await openWordKind();
    check("a word can be called a verb", !!kindBtn(/^Verb/),
      kindBtn(/^Verb/) ? "the list offers it" : "no such answer");
    check("and until it is, the card's own word is where it always was", !!block(/^The verb$|^Form 1$/),
      [...document.querySelectorAll(".at-formnum")].map((n) => n.textContent).join(" | "));

    await pickKind(/^Verb/);

    /* Answering shuts the list, and what is on screen is the answer with
       the pencil that opens it again — the state a question that has been
       answered sits in. */
    check("answering shuts the list and leaves the answer on screen",
      !formsRow(/^Verb/) && !!wordKindPencil() &&
        /^Verb/.test(wordKindSaid()),
      wordKindSaid() || "(nothing shown)");
    await openWordKind();
    check("and the pencil opens it again, on the answer",
      !!kindBtn(/^Verb/) && kindBtn(/^Verb/).checked,
      [...document.querySelectorAll('[aria-label="What kind of word this is"] .at-tickrow input')]
        .map((/** @type {any} */ b) => b.checked).join(" "));
    click(document.querySelector(".at-screenhead h2"));
    await sleep(200);
    check("choosing it takes the block away rather than asking for the word twice",
      !block(/^The verb$/),
      [...document.querySelectorAll(".at-formnum")].map((n) => n.textContent).join(" | "));
    /* And the word is not left behind in a block that has just gone: it
       moves into the cell that is about to hold it, which is also the
       clearest way to be told which cell that is. */
    const cellNamed = (/** @type {string} */ label) =>
      /** @type {any} */ ([...document.querySelectorAll("input")]
        .find((i) => (i.getAttribute("aria-label") || "") === label) || null);
    const script = cellNamed("Arabic for past · he");
    const meaning = cellNamed("English for past · he");
    check("the word moves into the dictionary form's own cell",
      !!script && script.value === "akal" && !!meaning && meaning.value === "to eat",
      script ? `script "${script.value}", English "${meaning ? meaning.value : "—"}"` : "no such cell");
    /* And the table says nothing about which cell that is. A gold "· the
       dictionary form" label made one row a different width and colour
       from the rest and asked for a piece of grammar theory to be held in
       mind while typing; where it matters, the editor says so below. */
    /* And it is named. A verb has no one word of its own — it is a table
       — so without a name a list would read "أكل · he ate", which is one
       cell of the table rather than the verb the card is about. The name
       is what a verb is listed as, so it is asked for rather than
       offered, and the English just typed into the word is what it starts
       as: nothing anybody wrote is lost by the block going away. */
    const nameBlock = cardNameField();
    check("a verb is asked what to call it", !!nameBlock,
      thisCardAsks().join(" | "));
    const nameBox = () => /** @type {any} */ (
      (cardNameField() || { querySelector: () => null }).querySelector("input"));
    /* A verb's name is its infinitive, which its English is checked
       against. Nothing fills it in: it is asked before any word is. */
    typeInto(nameBox(), "to eat");
    await sleep(200);
    /* In "This card" and directly under what subtype it is: both are one
       fact about the whole card, settled once and then read, and neither
       belongs to any one of its forms. Not a framed section of its own
       standing between the card and its table. */
    const heads = [...document.querySelectorAll(".at-formnum")].map((n) => (n.textContent || "").trim());
    check("and it is asked first in This card, before what subtype it is",
      /^Card name$/.test(thisCardAsks()[0] || "") && thisCardAsks().indexOf("What kind of word this is") > 0 &&
        !heads.includes("What to call it"),
      `${thisCardAsks().join(" | ")} · ${heads.join(" | ")}`);
    /* And it says what it is for, and nothing more: a verb's name carries
       no paragraph about what a verb is. */
    check("and says only what it is for",
      !!nameBlock && /listed and searched/.test(nameBlock.textContent || "") &&
        !/Nobody is ever asked this/.test(nameBlock.textContent || "") &&
        !/A verb is its table/.test(nameBlock.textContent || ""),
      nameBlock ? (nameBlock.textContent || "").replace(/\s+/g, " ").slice(0, 150) : "(no field)");

    check("without the table labelling the cell it went into",
      !/the dictionary form/i.test(document.body.textContent || ""),
      /the dictionary form/i.test(document.body.textContent || "") ? "still labelled" : "the table is plain");
    check("and the card can be saved on the strength of it",
      !!saveBtn() && !isOff(saveBtn()),
      `save is ${saveBtn() && isOff(saveBtn()) ? "refused" : "offered"}`);

    /*
     * ---- no box of the table is the card ----
     *
     * The he-past is the form a dictionary lists and it used to be the
     * card itself: the editor refused a verb until that one box and its
     * English were filled in, whatever else was written. A teacher
     * writing the present of a verb whose past they had not taught was
     * writing half a card. It is an ordinary box now.
     */
    typeInto(script, "");
    typeInto(meaning, "");
    await sleep(200);
    typeInto(cellNamed("Arabic for present · he"), "byaakul");
    typeInto(cellNamed("English for present · he"), "he eats");
    await sleep(250);
    check("a verb with the box a dictionary lists left empty still saves",
      !!saveBtn() && !isOff(saveBtn()),
      `save is ${saveBtn() && isOff(saveBtn()) ? "refused" : "offered"}`);
    check("and nothing on the screen asks for that box",
      !/past · he/.test(([...document.querySelectorAll(".at-formneed.unmet")]
        .map((n) => n.textContent || "").join(" ")) || ""),
      ([...document.querySelectorAll(".at-formneed.unmet")]
        .map((n) => (n.textContent || "").replace(/\s+/g, " ").trim())[0]) || "(nothing said)");

    /* What it is held to instead: a name, because that is what it is
       listed as and nothing else on a verb can be, and one form of the
       verb with its English, because a table with nothing in it teaches
       nothing. */
    typeInto(nameBox(), "");
    await sleep(250);
    check("a verb with no name is refused, because a name is what it is listed as",
      !!saveBtn() && isOff(saveBtn()),
      `save is ${saveBtn() && isOff(saveBtn()) ? "refused" : "still offered"}`);
    /* Said only once Save has been tapped (0.519): a line standing there
       before anybody tried reads as a telling-off. */
    check("and nothing says so until Save is tapped",
      !!cardNameField() && !cardNameField().querySelector(".at-formneed.unmet"),
      "said already");
    /* Since 0.520 a tap on the grey Save says so in a message at the foot,
       and the name wears the red asterisk every required field does. */
    click(saveBtn());
    await sleep(200);
    const said = ((document.querySelector(".at-snack") || {}).textContent || "").trim();
    check("and tapping Save says required fields are missing, the name marked required",
      /Some required fields are missing/.test(said) && !!cardNameField() && !!cardNameField().querySelector(".at-reqstar"),
      said || "(nothing said)");
    typeInto(nameBox(), "to eat");
    await sleep(250);

    /* And with the whole table empty, the line is about the table as a
       whole — any box of it, and the teacher chooses which. */
    typeInto(cellNamed("Arabic for present · he"), "");
    typeInto(cellNamed("English for present · he"), "");
    await sleep(250);
    check("a verb with nothing written in its table is refused",
      !!saveBtn() && isOff(saveBtn()),
      `save is ${saveBtn() && isOff(saveBtn()) ? "refused" : "still offered"}`);
    const unmetLines = () => [...document.querySelectorAll(".at-formneed.unmet")]
      .map((n) => (n.textContent || "").replace(/\s+/g, " ").trim());
    check("and what it asks for is any one form, not a named box",
      unmetLines().some((t) => /at least one form of the verb/.test(t)) &&
        !unmetLines().some((t) => /past · he/.test(t)),
      unmetLines().join(" · ") || "(nothing said)");

    /* A verb is not offered a form outside its table. The offer used to be
       a quieter-worded button that revealed a block which was not there —
       it could only ever show while there was nothing to show — and then
       turned into the "Add a form" it stood in for. */
    const addForm = () => /** @type {any} */ ([...document.querySelectorAll("button")]
      .find((b) => /^Another way to say it$|^Add a form$/.test((b.textContent || "").trim())) || null);
    check("a verb is offered no form outside its table", !addForm(),
      addForm() ? `still offered: "${(addForm().textContent || "").trim()}"` : "no such button");

    /* ---- the subjunctive, practised in examples ----

       Its forms have no English of their own — تاكل is nothing anybody
       says — so they have no English box, and the verb carries up to
       three examples they are practised in instead. A subjunctive form
       written with no example is a form nothing could ever ask, and the
       card is not saved until one is written. */
    check("the subjunctive's forms have no English box of their own",
      !!cellNamed("Arabic for subjunctive · she") && !cellNamed("English for subjunctive · she"),
      cellNamed("English for subjunctive · she") ? "still asked" : "no subjunctive cell");
    const examplesSection = () => /** @type {any} */ (document.querySelector('[data-el="editor-verb-examples"]'));
    check("and its examples are written under them", !!examplesSection(),
      "no examples section");
    typeInto(nameBox(), "to eat");
    typeInto(cellNamed("Arabic for subjunctive · she"), "تاكل");
    typeInto(cellNamed("Arabic for subjunctive · I"), "آكل");
    await sleep(250);
    check("a subjunctive form with no example to be asked in is refused",
      !!saveBtn() && isOff(saveBtn()) && unmetLines().some((t) => /at least one example/.test(t)),
      `${saveBtn() && isOff(saveBtn()) ? "refused" : "offered"} · ${unmetLines().join(" · ")}`);
    /* The example's boxes are plain boxes, written in as a sentence is
       said: no chip for a gap, and none for the English. Until 0.469 they
       were a sentence card's, with the gap and three ways of reading the
       verb put in from chips, and the owner could not follow it. */
    const chipsIn = () => (examplesSection() ? examplesSection().querySelectorAll(".at-blankput, .at-blankadd").length : -1);
    check("an example is written in plain boxes, with no chips for a gap",
      !!cellNamed("Arabic for example 1") && !!cellNamed("Transliteration for example 1") &&
        !!cellNamed("English for example 1") && chipsIn() === 0,
      `${chipsIn()} chips · ${["Arabic", "Transliteration", "English"].map((f) => `${f}: ${cellNamed(`${f} for example 1`) ? "box" : "none"}`).join(", ")}`);
    check("and the examples sit inside the subjunctive's own section, each a panel under the explanation",
      !!examplesSection() && examplesSection().classList.contains("at-part") &&
        /subjunctive/i.test(((examplesSection().closest(".at-formblock") || {}).querySelector(".at-formnum") || {}).textContent || "") &&
        /Sentences the subjunctive is practised in/.test(((examplesSection().querySelector(".at-groupline")) || {}).textContent || "") &&
        !!examplesSection().querySelector('.at-part[data-el="editor-verb-example"] .at-groupline'),
      examplesSection() ? (examplesSection().textContent || "").slice(0, 120) : "no section");
    check("and the explanation shows one, said with a form written above",
      /for example, لازم تاكل — She must eat/.test((examplesSection().textContent || "").replace(/\s+/g, " ")),
      (examplesSection().textContent || "").replace(/\s+/g, " ").slice(0, 240));
    typeInto(cellNamed("Arabic for example 1"), "لازم تاكل");
    typeInto(cellNamed("English for example 1"), "I must eat");
    await sleep(250);
    check("an example whose English names somebody its form is not is refused, and says so",
      !!saveBtn() && isOff(saveBtn()) && unmetLines().some((t) => /The English says “I”, but تاكل is/.test(t)),
      `${saveBtn() && isOff(saveBtn()) ? "refused" : "offered"} · ${unmetLines().join(" · ")}`);
    typeInto(cellNamed("English for example 1"), "she must eat");
    await sleep(250);
    check("one said for her saves the verb on its subjunctive alone",
      !!saveBtn() && !isOff(saveBtn()),
      `${saveBtn() && isOff(saveBtn()) ? "refused" : "offered"} · ${unmetLines().join(" · ")}`);
    const previewText = () => ((document.querySelector('[data-el="editor-verb-example-preview"]') || {}).textContent || "").replace(/\s+/g, " ");
    check("and under it is what another person will read it as",
      /لازم آكل — I must eat/.test(previewText()) && !/She must eat/.test(previewText()),
      previewText() || "(no preview)");
    check("nobody is asked whose wish it is: the sentence says",
      !document.querySelector('select[aria-label^="Whose wish is it"]'), "asked anyway");
    typeInto(cellNamed("Arabic for example 1"), "بدي تاكل");
    typeInto(cellNamed("English for example 1"), "I want her to eat");
    await sleep(250);
    check("and somebody else's wish is read out of the sentence too",
      /بدي آكل — I want to eat/.test(previewText()) && !!saveBtn() && !isOff(saveBtn()),
      `${previewText() || "(no preview)"} · ${saveBtn() && isOff(saveBtn()) ? "refused" : "offered"}`);
    const addExample = () => /** @type {any} */ ([...document.querySelectorAll("button")]
      .find((b) => /^Add an example$/.test((b.textContent || "").trim())) || null);
    click(addExample());
    await sleep(150);
    click(addExample());
    await sleep(150);
    check("three examples at most",
      document.querySelectorAll('[data-el="editor-verb-example"]').length === 3 && !addExample(),
      `${document.querySelectorAll('[data-el="editor-verb-example"]').length} examples, ${addExample() ? "still offered more" : "no more offered"}`);
    /* Taken back off, so what follows is about the table it was. */
    for (let n = 0; n < 4; n++) {
      const remove = [...document.querySelectorAll('[data-el="editor-verb-example"] button')]
        .find((b) => /^Remove$/.test((b.textContent || "").trim()));
      if (!remove) break;
      click(remove);
      await sleep(120);
    }
    typeInto(cellNamed("Arabic for subjunctive · she"), "");
    typeInto(cellNamed("Arabic for subjunctive · I"), "");
    await sleep(200);

    /* Back to a word, and the one the block was holding is still there —
       putting the table away must not read as having thrown the card away.
       Still offered here because this card has never been saved: a stored
       verb is not asked, because the answer would drop its table. */
    await pickKind(/^Something else/);
    const back = fieldNamed(/^Arabic$/i);
    check("choosing an ordinary word again brings the block back with the word still in it",
      !!block(/^Form 1$|^The verb$/) && !!back && back.value === "akal",
      back ? `"${back.value}"` : "no field");
    check("and an ordinary card is still offered another form", !!addForm(),
      addForm() ? (addForm().textContent || "").trim() : "no button");

    /* A form the card already carries is shown whatever kind of card it is
       called: it is saved either way, so hiding it would read as having
       lost it. This is what the reveal got wrong — a card given a second
       form as a word, then called a verb, had that form disappear. */
    click(addForm());
    await sleep(250);
    check("a second form can be added to the word", !!block(/^Form 2$/),
      [...document.querySelectorAll(".at-formnum")].map((n) => n.textContent).join(" | "));
    await pickKind(/^Verb/);
    check("and calling it a verb does not hide the form it already has",
      !!block(/^Form 2$/),
      [...document.querySelectorAll(".at-formnum")].map((n) => n.textContent).join(" | "));

    /* The table was emptied above to see Save refuse; fill the box a
       dictionary lists again, so what follows is about a table with
       something in it and a card that saves. */
    typeInto(cellNamed("Arabic for past · he"), "akal");
    typeInto(cellNamed("English for past · he"), "he ate");
    await sleep(200);

    /* ---- each kind of word gets the editor its grammar wants ----

       Eight answers, and until 0.140 only three of them changed anything
       on screen. What each shows now, read off the language's own
       declaration: which table, and which grammar axes. Nothing is typed
       here, so the table already filled in above is what the warning
       below still counts. */
    {
      const grammarBtn = () => /** @type {any} */ ([...document.querySelectorAll("button")]
        .find((b) => /^Grammar of /.test(b.getAttribute("aria-label") || "")) || null);
      const boxes = (/** @type {RegExp} */ re) => [...document.querySelectorAll("input")]
        .map((i) => i.getAttribute("aria-label") || "").filter((l) => re.test(l));
      const tables = () => boxes(/attached pronouns|agreement|counted|for (present|past|command) · /);
      const dimGroups = () => [...document.querySelectorAll('[role="radiogroup"]')]
        .map((g) => g.getAttribute("aria-label") || "").filter((l) => / of accepted answer| of this answer/.test(l));
      /* What the card itself is asked, which since 0.191 is a line of
         radios under the kind of word rather than an axis on every
         answer. */
      const cardAxis = () => toggleGroup("Person, animal or thing");
      const axisPicks = () => toggleNames("Person, animal or thing");
      const askAxes = async () => {
        click(grammarBtn());
        await sleep(200);
        const seen = dimGroups().map((l) => l.replace(/ of (accepted answer \d+|this answer)$/, ""));
        click(grammarBtn());
        await sleep(100);
        return seen;
      };

      await pickKind(/^Preposition/);
      await openPronounTables();
      check("a preposition takes the pronouns on its end, and is asked no number or gender",
        boxes(/attached pronouns · me$/).length > 0 && !grammarBtn() && !boxes(/for past · he$/).length,
        `${tables().length} table boxes · grammar ${grammarBtn() ? "asked" : "not asked"}`);

      /* A name is a Person or a Place since 0.242. Name itself is kept for
         the cards that already say it, and is no longer one of the
         answers. */
      await openWordKind();
      const offered = formRows().map((r) => (r.textContent || "").trim());
      check("a name is offered as a person or a place, and Name is not offered",
        offered.some((t) => /^Person/.test(t)) && offered.some((t) => /^Place/.test(t)) &&
          !offered.some((t) => /^Name/.test(t)),
        offered.map((t) => t.slice(0, 12)).join(" | "));
      await pickKind(/^Place/);
      check("a place has no table and is asked its number and gender",
        !tables().length && !!grammarBtn(), `${tables().length} table boxes · grammar ${grammarBtn() ? "asked" : "not asked"}`);
      await pickKind(/^Person/);
      check("a person has no table and is asked its number and gender — the verb beside it reads both",
        !tables().length && !!grammarBtn(), `${tables().length} table boxes · grammar ${grammarBtn() ? "asked" : "not asked"}`);
      const nameAxes = grammarBtn() ? await askAxes() : [];
      check("and not whether it is a person or a thing",
        nameAxes.includes("Number") && nameAxes.includes("Gender") && !nameAxes.includes("Person, animal or thing"),
        nameAxes.join(" | ") || "(no axes)");
      check("which is asked of nothing that is not asked it",
        !cardAxis(), cardAxis() ? "the kind block asks it anyway" : "not asked");

      await pickKind(/^Noun/);
      await openPronounTables();
      /* Person, animal or thing is one fact about the card — as true of
         the plural as of the singular — so it is asked once, under the kind
         of word. And since 0.320 a noun's number is the box it is written
         in, so no answer of it is asked anything. */
      const cardGender = () => toggleGroup("Gender");
      check("a noun is asked whether it is a person, an animal or a thing, beside the kind of word it is",
        !!cardAxis() && !grammarBtn(),
        `${cardAxis() ? "asked once" : "not asked"} · answers ${grammarBtn() ? "asked their grammar" : "asked nothing"}`);
      check("and it is one toggle in the block that says what kind it is",
        !!cardAxis() && !!cardAxis().closest(".at-formblock") &&
          cardAxis().closest(".at-formblock") === kindBlock() &&
          ["Thing", "Person", "Animal"].every((v) => axisPicks().includes(v)),
        axisPicks().join(" | ") || "(no toggle)");
      /* A box per number, already marked, each with its own pronouns. */
      const nounBlocks = () => [...document.querySelectorAll(".at-formnum")]
        .map((n) => (n.textContent || "").trim());
      check("its forms are a box for each number, the singular first, each with the pronouns on its end",
        ["Singular", "Plural", "Dual"].every((t) => nounBlocks().includes(t)) &&
          !!boxes(/^Arabic for plural$/).length && boxes(/attached pronouns · me$/).length > 0,
        nounBlocks().join(" | "));
      check("and a thing's gender is asked once, beside it, and may be left unset",
        !!cardGender() && !!cardGender().closest(".at-formblock") &&
          toggleNames("Gender").includes("Not set"),
        cardGender() ? "asked" : "not asked");
      check("with no button to add a form beside the boxes",
        ![...document.querySelectorAll("button")].some((b) => /Add a form/.test(b.textContent || "")),
        "an Add a form button is shown");
      /* A thing until somebody says otherwise, and what they say is kept:
         it is one answer for the card, so there is nowhere else for it to
         be read back off. */
      const axisOn = () => toggleOn("Person, animal or thing");
      check("and it starts as a thing, which is what most nouns are", axisOn() === "Thing", axisOn() || "(nothing chosen)");
      await pickToggle("Person, animal or thing", "Person");
      check("saying it is a person is the card's answer and stays said", axisOn() === "Person", axisOn() || "(nothing chosen)");
      check("and a person has a masculine and a feminine side, and is not asked a gender",
        ["Masculine singular", "Masculine plural", "Feminine singular", "Feminine dual"].every((t) => nounBlocks().includes(t)) &&
          !cardGender(),
        nounBlocks().join(" | "));
      await pickToggle("Person, animal or thing", "Thing");

      await pickKind(/^Adjective/);
      check("an adjective lays out the forms it takes beside a noun, and nothing else",
        !!boxes(/^Arabic for feminine$/).length && !!boxes(/^Arabic for plural$/).length &&
          !boxes(/attached pronouns|for (present|past|command) · /).length,
        tables().join(" | ") || "(no table)");
      /* Including a pair, which this app could not say until 0.207: a
         dual noun matched no column, so the adjective beside it fell back
         to the card's own word — the one wrong answer that looks right. */
      check("including the form beside a pair",
        !!boxes(/^Arabic for dual$/).length,
        boxes(/ for (feminine|plural|dual)$/).join(" | ") || "(no table)");
      /* A section each, named in the language's own words and written in
         exactly the fields the card's own word is written in. They have
         been a heading further down the page, full blocks, a short list,
         and a row of that list — and what was wrong each time was the
         size of the boxes, not that a shape of a word is a lesser thing.
         The boxes are short now, so each can have the room. */
      const blockNames = () => [...document.querySelectorAll(".at-formnum")]
        .map((n) => (n.textContent || "").trim());
      const fieldNames = () => [...document.querySelectorAll(".at-label")]
        .map((n) => (n.textContent || "").trim());
      check("each of them a section of its own, in the same fields the word is written in",
        ["Feminine", "Plural", "Dual"].every((c) => blockNames().includes(c)) &&
          !blockNames().includes("Its other forms") &&
          !!boxes(/^English for feminine$/).length &&
          !!boxes(/^Transliteration for dual$/).length,
        `${blockNames().join(" | ")} · ${fieldNames().join(" | ")}`);
      /* And the word itself is the first of them, named the way they are:
         it was "Form 1" and then "The main form", and both were the app
         naming its own layout while the three below it were named after
         the language. */
      check("and the word itself is named by the language, like the shapes of it",
        blockNames()[blockNames().indexOf("Forms") + 1] === "Masculine" &&
          !blockNames().some((n) => /^(Form 1|The main form)$/.test(n)),
        blockNames().join(" | "));
      /* With nothing under the heading explaining the heading. */
      check("with no line under it telling a teacher what they can read",
        !/shapes it takes beside a noun/.test(document.body.textContent || "") &&
          !/You can add additional forms/.test(document.body.textContent || ""),
        [...document.querySelectorAll(".at-formrole")].map((n) => (n.textContent || "").trim())
          .join(" | ") || "(no lines)");
      /* And a shape of the word now has what only the word had: a second
         accepted answer, and a recording per answer. Its recordings are
         not a field any more — they hang off the answer they are of, on
         the line under it, which is where its grammar is for the same
         reason. */
      const addFor = (/** @type {RegExp} */ re) => [...document.querySelectorAll("button")]
        .some((b) => re.test(b.getAttribute("aria-label") || ""));
      check("and every one of them takes a second accepted answer, as the word does",
        addFor(/^Add another accepted answer$/) &&
          addFor(/^Add another accepted answer for feminine$/) &&
          !fieldNames().includes("Recordings"),
        fieldNames().join(" | "));
      const recBtn = () => [...document.querySelectorAll(".at-formblock.main .at-answerabout button")]
        .filter((b) => /Recordings/.test(b.getAttribute("aria-label") || ""));
      check("with how it sounds beside its grammar, not standing beside the English",
        recBtn().length === 1 && /none yet/.test(recBtn()[0].getAttribute("aria-label") || ""),
        recBtn().map((b) => b.getAttribute("aria-label")).join(" | ") || "(no button)");
      check("and every shape of it carries the same button, under its own word",
        ["feminine", "plural", "dual"].every((c) =>
          [...document.querySelectorAll(".at-answerabout button")]
            .some((b) => new RegExp(`^Recordings for ${c} —`).test(b.getAttribute("aria-label") || ""))),
        [...document.querySelectorAll(".at-answerabout button")]
          .map((b) => b.getAttribute("aria-label")).filter(Boolean).join(" | ") || "(no buttons)");
      /* And the box says which language it wants, in that language. The
         heading used to name two fields at once and the box itself said
         nothing. */
      const arBox = () => /** @type {any} */ (fieldNamed(/^Arabic$/i));
      check("and the box says what goes in it, in the language",
        !!arBox() && arBox().getAttribute("placeholder") === "العربية",
        arBox() ? `"${arBox().getAttribute("placeholder")}"` : "(no box)");
      check("with no number or gender on the word, because the table is its number and gender",
        !grammarBtn(), grammarBtn() ? "grammar asked" : "not asked");
      /* And the ticks are about the card rather than about the block they
         used to sit at the foot of: on a card that can hold only one
         form, "this form" and "this card" are the same thing, and the
         answer belongs in a section rather than tucked under a field. */
      check("and how it is practised is a section about the card, not a footnote to a form",
        blockNames().includes("How each form is practised") &&
          !/How this form can be practiced/.test(document.body.textContent || ""),
        blockNames().join(" | "));
      const blocksUp = () => [...document.querySelectorAll(".at-formnum")].map((n) => (n.textContent || "").trim());
      check("and no second form offered, because a spelling is an accepted answer",
        !addForm() && blocksUp().includes("Masculine"),
        addForm() ? "a form is offered" : blocksUp().join(" | "));
      /* Nor any other way to one. Taking the Add button away and leaving
         Duplicate on the card's own word was not taking it away: the
         invitation was on every adjective in the app, under a line that
         told teachers to accept it. */
      const copyBtn = () => [...document.querySelectorAll("button")]
        .find((b) => /^Duplicate/.test(b.getAttribute("aria-label") || ""));
      check("and no other way to one either, because the table is the forms",
        !copyBtn(), copyBtn() ? "still offered" : "no such button");
      /* And the four sections are in the order the language declares them,
         the card's own word first. Which one a box belongs to is said out
         loud on the box itself, because four blocks of identical fields
         under four headings are four boxes called "English" to anybody
         reading the screen aloud — a heading is not a label. */
      check("the four read in the order the language declares, the word first, under one heading",
        blocksUp().slice(blocksUp().indexOf("Forms"), blocksUp().indexOf("Forms") + 5)
          .join(" | ") === "Forms | Masculine | Feminine | Plural | Dual",
        blocksUp().join(" | "));
      check("and every box says which of them it belongs to",
        ["feminine", "plural", "dual"].every((c) =>
          !!boxes(new RegExp(`^Arabic for ${c}$`)).length &&
          !!boxes(new RegExp(`^English for ${c}$`)).length),
        boxes(/ for (feminine|plural|dual)$/).join(" | ") || "(nothing named)");

      /* A number is not one of the answers any more: the faces a numeral
         takes are boxes in the language's number system, and the card
         under one is written by the app out of what the teacher typed
         there. The kind is still read — a card saved while it was offered
         goes on saying what it is — but nobody is offered it. */
      await openWordKind();
      check("a number is not a kind of word anybody is offered, because it is a system now",
        !formRows().some((r) => /^Number/.test((r.textContent || "").trim())),
        formRows().map((r) => (r.textContent || "").slice(0, 10)).join(" | ") || "(nothing offered)");

      check("a pronoun is not a kind of word anybody is offered, because the Pronouns screen writes them",
        !formRows().some((r) => /^Pronoun/.test((r.textContent || "").trim())),
        formRows().map((r) => (r.textContent || "").slice(0, 10)).join(" | ") || "(nothing offered)");

      await pickKind(/^Something else/);
      check("something else is the word alone: no table, no grammar",
        !tables().length && !grammarBtn(), `${tables().length} table boxes · grammar ${grammarBtn() ? "asked" : "not asked"}`);

      await pickKind(/^Verb/);
    }

    /* A card that has never been saved is not locked into being a verb, so
       it is the one place a typed table can still be dropped. It says so,
       and counts what is at stake rather than warning in the abstract. */
    await pickKind(/^Something else/);
    check("a table typed into a new card says what dropping it would cost",
      /table is put aside/.test(document.body.textContent || "") &&
        /1 box filled in/.test((document.body.textContent || "").replace(/\s+/g, " ")),
      ([...document.querySelectorAll(".at-formneed.unmet")]
        .map((n) => (n.textContent || "").replace(/\s+/g, " ").trim())
        .find((t) => /put aside/.test(t))) || "(nothing said)");

    /* And back, which is the other half of saying it: the table is not
       thrown away until the card is saved, so answering again brings every
       box back. What kind of *card* this is cannot be answered again at
       all — it was settled before this screen opened — so the one way a
       table can be put aside is this question. */
    await pickKind(/^Verb/);
    check("and coming back brings the table with its cells still in it",
      !!cellNamed("Arabic for past · he") &&
        cellNamed("Arabic for past · he").value === "akal",
      cellNamed("Arabic for past · he")
        ? `"${cellNamed("Arabic for past · he").value}"` : "no such cell");
  }

  backOut();
  await sleep(300);
}

/* ---- a word written weeks ago can still be called a verb ----
   This is what the tick had over the selector it sat under, and the reason
   the question is asked of a saved card at all: a verb is usually written
   as a plain word and given its tenses when the course reaches them. What
   a saved card is not offered is the kind it cannot become — a conversation
   has turns, and there would be nowhere to put them. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const teachTabs = frameButtons(frame).filter((b) => /^Cards$/.test(b.textContent || ""));
  click(teachTabs[teachTabs.length - 1]);
  await sleep(500);

  const savedTile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => (t.textContent || "").includes("كتاب"));
  click(savedTile);
  await sleep(450);
  openFormsAsDrawn = false;
  click(cardEdit());
  await sleep(450);
  await openKind();
  await nameIt();
  check("a form with anything written in it opens already open, its word under its name",
    formFolds().length > 0 && formFolds()[0].getAttribute("aria-expanded") === "true" &&
      /كتاب/.test(formFolds()[0].textContent || ""),
    formFolds().map((b) => `${(b.textContent || "").trim()} · ${b.getAttribute("aria-expanded")}`).join(" | ") || "(no folds)");
  openFormsAsDrawn = true;

  const saved = () => [...document.querySelectorAll(
    '[role="radiogroup"][aria-label="What kind of word this is"] .at-tickrow')];
  /* A card written before the question existed says nothing about what
     kind of word it is and holds no table to be read as one, so it opens
     unanswered — the button, saying so, with the list behind it. */
  check("a card written weeks ago opens with the question unanswered rather than guessed at",
    !!wordKindBtn() && /Choose/.test(wordKindBtn().textContent || "") && !saved().length,
    wordKindBtn() ? (wordKindBtn().textContent || "").trim() : "(nothing offered)");
  await openWordKind();
  check("and is still asked what kind of word it is",
    saved().length > 2 && saved().some((r) => /^Verb/.test((r.textContent || "").trim())),
    saved().map((r) => (r.textContent || "").slice(0, 24)).join(" | ") || "(nothing offered)");
  /* The kind itself is settled: a written word does not become a
     conversation, and there would be nowhere to put the turns. */
  const kindSegs = [...document.querySelectorAll(
    '[role="group"][aria-label="The kind of card"] .at-seg')];
  check("but it is not offered the kind it can no longer become",
    !kindSegs.some((b) => /Conversation/.test(b.textContent || "")),
    kindSegs.map((b) => b.textContent).join(" | ") || "(the kind is settled, and says so)");

  await pickKind(/^Verb/);
  const cited = /** @type {any} */ ([...document.querySelectorAll("input")]
    .find((i) => (i.getAttribute("aria-label") || "") === "Arabic for past · he") || null);
  check("calling it one moves its word into the box a dictionary lists it under",
    !!cited && cited.value === "كتاب", cited ? `"${cited.value}"` : "no such cell");
  /* And the plural it already carried is still on screen: it is saved
     either way, so hiding it would read as having lost it. */
  check("and the form it already had is still there",
    [...document.querySelectorAll(".at-formnum")].some((n) => /^Form 2$/.test((n.textContent || "").trim())),
    [...document.querySelectorAll(".at-formnum")].map((n) => n.textContent).join(" | "));

  /* Back to a word, which is still offered because the stored card has no
     table — only a saved verb is held to what it is. Left without saving,
     so nothing later counts a card differently. */
  /* ---- and the other table a word may lay out ----

     Arabic writes "my book" as one word, and the same endings carry a
     preposition. Those are forms of the word and things to learn, and the
     verb table has no axis for them: it says who is doing it and when,
     never who it is about. One row, the same component, and cells told
     apart from a verb's by the row they sit in. */
  await openWordKind();
  check("a word can be called a noun, which is what takes them",
    saved().some((r) => /^Noun/.test((r.textContent || "").trim())),
    saved().map((r) => (r.textContent || "").slice(0, 24)).join(" | "));
  await pickKind(/^Noun/);

  /* The table is the form's, so it is inside the form's own panel — the
     one its fields are in — and folded there under a heading that opens
     it, which is what keeps a card with a plural from being two screens
     of boxes. */
  const folds = pronounFolds();
  check("each form's attached pronouns sit inside that form's own panel",
    folds.length === 2 && folds.every((b) => {
      const panel = b.closest(".at-part");
      const outer = panel && panel.parentElement ? panel.parentElement.closest(".at-part") : null;
      return !!outer && !!outer.querySelector(":scope > .at-formhead");
    }),
    `${folds.length} folds`);
  check("and are folded away until opened",
    folds.length > 0 && folds.every((b) => b.getAttribute("aria-expanded") === "false") &&
      ![...document.querySelectorAll("input")].some((i) => /attached pronouns/.test(i.getAttribute("aria-label") || "")),
    folds.map((b) => b.getAttribute("aria-expanded")).join(" | ") || "(no folds)");
  await openPronounTables();

  const attachedCell = (/** @type {string} */ label) =>
    /** @type {any} */ ([...document.querySelectorAll("input")]
      .find((i) => (i.getAttribute("aria-label") || "") === label) || null);
  /* A table per form, which is what these are: the singular has its
     pronouns and the plural has its own, and one table hanging off the
     card said the plural's were the singular's. This card carries a
     plural, so there are two. */
  check("which puts a table of them under the word",
    !!attachedCell("Arabic for the word · attached pronouns · me") &&
      !!attachedCell("Arabic for the word · attached pronouns · them"),
    [...document.querySelectorAll(".at-celllabel")].map((n) => n.textContent).join(" | ") || "(no table)");
  check("and another under the form beside it",
    !!attachedCell("Arabic for form 2 · attached pronouns · me"),
    [...document.querySelectorAll("input")]
      .map((i) => i.getAttribute("aria-label"))
      .filter((l) => l && /attached/.test(l)).join(" | ") || "(one table only)");
  /* Which are two boxes and not one drawn twice: typing into the plural's
     leaves the word's own alone. Before every form carried its own table,
     a row and a column named one cell between them and the second form's
     wrote over the first's. */
  const typeIn = (/** @type {any} */ box, /** @type {string} */ text) => {
    const setValue = must(
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
      "the input's value descriptor"
    ).set;
    must(setValue, "the input's value setter").call(box, text);
    box.dispatchEvent(new w.Event("input", { bubbles: true }));
  };
  typeIn(attachedCell("Arabic for form 2 · attached pronouns · me"), "كتبي");
  await sleep(120);
  check("and filling one of them does not fill the other",
    attachedCell("Arabic for form 2 · attached pronouns · me").value === "كتبي" &&
      attachedCell("Arabic for the word · attached pronouns · me").value === "",
    `the word's: "${attachedCell("Arabic for the word · attached pronouns · me").value}" · ` +
      `form 2's: "${attachedCell("Arabic for form 2 · attached pronouns · me").value}"`);
  /* And the mic beside a box opens that box's recordings. It used to be
     found by its row and column alone, which on two tables is two cells
     with one name. */
  const mic = [...document.querySelectorAll("button")]
    .find((b) => /form 2 · attached pronouns · me/.test(b.getAttribute("aria-label") || ""));
  click(mic);
  await sleep(300);
  const recTitle = [...document.querySelectorAll(".at-title, h1, h2")]
    .map((n) => (n.textContent || "").trim()).find((t) => /^Recording for/.test(t)) || "";
  /* Named by the word in the box, and only form 2's box has one: the
     word's own would be named by its place in the table instead. */
  check("and the mic beside a box opens that box's recordings",
    recTitle === "Recording for كتبي", recTitle || "(no recording screen)");
  /* Its own way back, and not the editor's: the recording screen stands
     over the card, so both are on the page and the editor's is the one a
     plain search for "Back" finds first. */
  click([...document.querySelectorAll("button")]
    .find((b) => (b.getAttribute("aria-label") || "") === "Back to the card"));
  await sleep(250);
  /* And the verb's table is not also up: a card lays out one or the
     other, and the radio is what says which. */
  check("and not the verb's table as well",
    !attachedCell("Arabic for past · he"),
    attachedCell("Arabic for past · he") ? "both tables are up" : "one table at a time");
  /* The word's own block stays. A verb whose dictionary form is a cell
     replaces it; an attached pronoun is a form of the word, not a
     stand-in for it. And since 0.320 a noun's blocks are its boxes: the
     word is the singular, and the plural it carried is in the plural's. */
  const blockOrder = () =>
    [...document.querySelectorAll(".at-formnum")].map((n) => (n.textContent || "").trim());
  check("while the word itself keeps its own block, the singular's, and its plural is in the plural's",
    blockOrder().includes("Singular") && blockOrder().includes("Plural") &&
      !!attachedCell("Arabic for singular") && attachedCell("Arabic for singular").value === "كتاب" &&
      !!attachedCell("Arabic for plural") && !!attachedCell("Arabic for plural").value,
    blockOrder().join(" | "));
  /* No form is added beside the boxes — they are the forms, and a second
     spelling is a second accepted answer — but an empty box is there to be
     written in, and is never asked until it is. */
  const addForm = () => [...document.querySelectorAll("button")]
    .find((b) => /^Add a form$/.test((b.textContent || "").trim()));
  check("no form is added beside the boxes", !addForm(), addForm() ? "offered" : "none");
  check("while an empty box says it is never asked, and has no table yet",
    !!attachedCell("Arabic for dual") && attachedCell("Arabic for dual").value === "" &&
      [...document.querySelectorAll(".at-formrole")].some((n) => /Empty — never asked/.test(n.textContent || "")) &&
      !attachedCell("Arabic for form 3 · attached pronouns · me"),
    blockOrder().join(" | "));
  /* That line is about what to write in the box, so it goes when the box
     is folded and comes back when it is opened. */
  {
    const fold = formFolds().find((b) => /^Dual/.test(((b.querySelector(".at-formnum") || {}).textContent || "").trim()));
    const tile = fold ? fold.closest(".at-formtile") : null;
    const said = () => !!tile && !!tile.querySelector(".at-formrole");
    const before = said();
    click(fold);
    await sleep(150);
    const folded = said();
    click(fold);
    await sleep(150);
    check("and a folded box keeps the line about what to write in it for when it is open",
      before && !folded && said(), `${before} → ${folded} → ${said()}`);
  }
  typeIn(attachedCell("Arabic for dual"), "كتابين");
  await sleep(300);
  await openPronounTables();
  check("and writing in it makes it a form, with a table of its own",
    !!attachedCell("Arabic for dual") && attachedCell("Arabic for dual").value === "كتابين" &&
      !!attachedCell("Arabic for form 3 · attached pronouns · me"),
    blockOrder().join(" | "));

  const plainHere = () => {
    const row = saved().find((r) => /^Something else/.test((r.textContent || "").trim()));
    return /** @type {any} */ (row ? row.querySelector("input") : null);
  };
  click(plainHere());
  await sleep(350);
  const mainField = /** @type {any} */ ([...document.querySelectorAll(".at-formblock.main .at-field")]
    .find((f) => /^Arabic$/i.test(
      ((f.querySelector(".at-label") || {}).textContent || "").trim())) || null);
  const own = mainField ? mainField.querySelector("input") : null;
  check("and calling it a word again leaves the word where it was",
    !!own && own.value === "كتاب", own ? `"${own.value}"` : "no field");

  backOut();
  await sleep(300);
  backOut();
  await sleep(300);
}

/* ---- a saved verb still says what kind of word it is ----

   A verb is the one card whose table only one kind of word lays out, so
   nothing is offered: choosing a kind that lays out another table would be
   offering to throw this one away, and a list of one answer is not a
   question. The section used to go with the list, and a teacher opening a
   verb they had saved was shown no answer to "what kind of word is this"
   at all — the card's plainest fact missing from the one screen that knows
   it. It is shown and not asked now, the way the kind of card above it is
   when it is settled. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  /* The verb, which is listed under the name its teacher gave it. */
  const tile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => ((t.querySelector(".at-mininame") || {}).textContent || "").trim() === "To eat");
  click(tile);
  await sleep(450);
  /* Read, only the grey line in the word's box (0.760, the owner's 9a):
     no heading block, no Change and no padlocks. */
  check("a verb being read says Verb on the grey line in its box, with no Change and no padlock",
    kindLineText() === "Verb" && !kindToggle() && !kindBlock() &&
      !!document.querySelector('.at-cardhero [data-el="kind-line"]') &&
      !document.querySelector(".at-screen.cardform.reading .at-shutlock:not([hidden])"),
    `${kindLineText()} · ${kindToggle() ? "a button" : "no button"} · ${kindBlock() ? "a heading block" : "no block"}`);
  click(cardEdit());
  await sleep(450);

  /* Its word is a box of its table, so nothing is left for a Forms
     section to hold — and a heading over nothing is not drawn. */
  check("a verb whose table stands in for its word has no empty Forms section",
    ![...document.querySelectorAll(".at-formnum")].some((n) => (n.textContent || "").trim() === "Forms"),
    [...document.querySelectorAll(".at-formnum")].map((n) => (n.textContent || "").trim()).join(" | "));
  /* Saved, What it is is its answers, with no heading line (0.776). */
  check("a saved verb's What it is says Verb, with its type padlocked and no heading line",
    kindLineText() === "Verb" && !!kindBlock().querySelector(".at-shutlock") &&
      !kindBlock().querySelector(".at-formhead"),
    `${kindLineText()} · ${kindBlock().querySelector(".at-shutlock") ? "padlock" : "no padlock"}`);
  await openKind();
  check("a saved verb is still asked nothing about its subtype",
    !wordKindBtn() && !formRows().length,
    wordKindBtn() ? "a list is offered" : "nothing is offered");
  check("but the subtype is still on the screen, under its own heading",
    thisCardAsks().includes("What kind of word this is"),
    thisCardAsks().join(" | ") || "(nothing asked)");
  const subtypeRow = () => {
    const block = kindBlock();
    const field = block && [...block.querySelectorAll(".at-field")].find(
      (f) => /^What kind of word this is$/.test(((f.querySelector(".at-label") || {}).textContent || "").trim()));
    return /** @type {any} */ (field ? field.querySelector(".at-shutrow") : null);
  };
  check("and it says Verb",
    !!subtypeRow() && /^Verb/.test(
      ((subtypeRow().querySelector(".at-shutname") || {}).textContent || "").trim()),
    subtypeRow() ? (subtypeRow().textContent || "").replace(/\s+/g, " ").trim() : "(no row)");
  /* With a padlock where the pencil sits on a question that can still be
     answered again — the same row the kind of card wears one section up. */
  check("with a padlock rather than a pencil, and says why",
    !!subtypeRow() && !!subtypeRow().querySelector(".at-shutlock") && !wordKindPencil() &&
      /cannot be changed while the card carries its table/.test(
        (kindBlock().textContent || "")),
    subtypeRow() && subtypeRow().querySelector(".at-shutlock") ? "locked" : "no padlock");
  /* And no line explaining what a verb is — at the foot of the block or
     under its name. The padlock says it is settled; that is enough. */
  check("and neither the block nor the name explains what a verb is",
    !/Empty the table and it is a word again/.test(document.body.textContent || "") &&
      !/A verb is its table/.test(document.body.textContent || ""),
    (thisCardBlock().textContent || "").replace(/\s+/g, " ").slice(-120));

  backOut();
  await sleep(300);
  backOut();
  await sleep(300);
}

/* ---- a card saved as a Name ----

   Name was split into Person and Place in 0.242 and is kept for the cards
   that already say it. Opened, one of them still reads Name — not "Not
   set", which is what a kind no longer offered used to show — says it can
   be moved across, and is offered the new two rather than Name again. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const tile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => ((t.querySelector(".ar") || {}).textContent || "").trim() === "نابلس");
  click(tile);
  await sleep(450);
  click(cardEdit());
  await sleep(450);
  await openKind();
  check("a card saved as a Name still says Name",
    wordKindSaid() === "Name", wordKindSaid() || "(nothing said)");
  check("and says Person or Place is the way forward",
    /choose Person or Place instead/.test((kindBlock() || {}).textContent || ""),
    "said");
  await openWordKind();
  const offered = formRows().map((r) => (r.textContent || "").trim());
  check("and changing it offers Person and Place, not Name again",
    offered.some((t) => /^Person/.test(t)) && offered.some((t) => /^Place/.test(t)) &&
      !offered.some((t) => /^Name/.test(t)),
    offered.map((t) => t.slice(0, 12)).join(" | "));
  click(/** @type {any} */ (document.querySelector(".at-kindsheet")).closest(".at-modalback"));
  await sleep(200);
  backOut();
  await sleep(300);
  backOut();
  await sleep(300);
}

/* ---- a save that fails, one that waits, and one refused (0.580) ----

   The audit of 0.579 found four ways a teacher's save went missing. A
   failed save said why on the frame behind the editor, where nobody could
   see it. A save kept offline was dropped the first time the server
   answered with anything but its own JSON — a 502 page during a deploy —
   and dropped silently when it was refused. A full device kept nothing
   and said it had. And a kept save was sent to whichever space the app
   was in by then. Each is walked here, on the card saved as a Name. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const OUTBOX = "arabic-trainer:outbox";
  const queued = () => {
    try {
      return /** @type {any[]} */ (JSON.parse(w.localStorage.getItem(OUTBOX) || "[]")).filter((p) => p.kind === "card");
    } catch (e) {
      return [];
    }
  };
  const saveFab = () => /** @type {any} */ ((cardOnScreen() || document).querySelector('.at-fab[aria-label="Save as draft"]'));
  /** Write into the card's name box, as a teacher would. */
  const setName = async (/** @type {string} */ v) => {
    const screen = cardOnScreen();
    const field = screen && [...screen.querySelectorAll(".at-field")].find((f) =>
      /^Card name$/.test(((f.querySelector(".at-label") || {}).textContent || "").trim()));
    const box = /** @type {HTMLInputElement | null} */ (field ? field.querySelector("input") : null);
    if (!box) return false;
    must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set?.call(box, v);
    box.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(150);
    return true;
  };
  const openNablus = async () => {
    const tile = [...frame.querySelectorAll(".at-minicard")]
      .find((t) => ((t.querySelector(".ar") || {}).textContent || "").trim() === "نابلس");
    click(tile);
    await sleep(450);
    click(cardEdit());
    await sleep(450);
    await openKind();
  };
  const online = () => {
    w.dispatchEvent(new w.Event("online"));
  };
  /** @param {number} status @param {string} body */
  const answer = (status, body) => () => ({
    ok: status < 300, status, json: async () => JSON.parse(body), text: async () => body,
  });
  const offlineSave = () => {
    throw new TypeError("Failed to fetch");
  };
  const errorBanner = () => [...document.querySelectorAll(".at-banner.error")].map((b) => b.textContent || "").join(" ");
  const before = queued().length;

  /* A server error: the editor stays, and says why inside itself. */
  await openNablus();
  await setName("Nablus, the city");
  saveReply = answer(500, JSON.stringify({ error: "server" }));
  click(saveFab());
  await sleep(500);
  const editorNow = cardOnScreen();
  check("a save the server fails leaves the editor open",
    !!editorNow && !!saveFab(), editorNow ? "open" : "closed");
  check("and says why inside the editor, not behind it",
    !!editorNow && !!editorNow.querySelector(".at-notice.error"),
    editorNow ? ((editorNow.querySelector(".at-notice") || {}).textContent || "(no notice)") : "no editor");
  check("with Save still on, to try again", !!saveFab() && !isOff(saveFab()), "Save is off");

  /* A full device: nothing kept, and said. */
  const realSet = w.Storage.prototype.setItem;
  w.Storage.prototype.setItem = function (/** @type {string} */ k, /** @type {string} */ v) {
    if (k === OUTBOX) throw new w.DOMException("full", "QuotaExceededError");
    return realSet.call(this, k, v);
  };
  saveReply = offlineSave;
  click(saveFab());
  await sleep(500);
  w.Storage.prototype.setItem = realSet;
  check("with the device full, a save that cannot be sent keeps the editor open",
    !!cardOnScreen(), "the editor closed as though it were kept");
  check("and says the device is full",
    /storage is full/.test((cardOnScreen() || document.body).textContent || ""),
    ((cardOnScreen() || document.body).querySelector(".at-notice.error") || {}).textContent || "(nothing said)");
  check("and keeps nothing it cannot keep", queued().length === before, `${queued().length} queued`);

  /* Offline: kept on the device, with the space it was made in. */
  click(saveFab());
  await sleep(600);
  const held = queued();
  check("offline, the save is kept on the device", held.length === before + 1, `${held.length} queued`);
  check("with the space it was made in",
    held.length > 0 && "org" in held[held.length - 1].body, JSON.stringify(held.length ? Object.keys(held[held.length - 1].body) : []));
  /* Made in another space than the one the app is in now. */
  if (held.length) {
    held[held.length - 1].body.org = "lingua";
    const all = /** @type {any[]} */ (JSON.parse(w.localStorage.getItem(OUTBOX) || "[]"))
      .map((p) => (p.id === held[held.length - 1].id ? held[held.length - 1] : p));
    w.localStorage.setItem(OUTBOX, JSON.stringify(all));
  }
  if (cardOnScreen()) {
    backOut();
    await sleep(300);
  }

  /* The connection comes back mid-deploy: a gateway's page, not the
     server's answer. It waits, and nothing is said. */
  saveReply = answer(502, "<!doctype html><title>Bad gateway</title>");
  online();
  await sleep(600);
  check("a 502 page on reconnecting leaves the save waiting", queued().length === before + 1, `${queued().length} queued`);
  check("and says nothing is lost", !/discarded/.test(errorBanner()), errorBanner());
  /* And the server comes back: sent, to the space it was made in. */
  const orgsBefore = saveOrgs.length;
  saveReply = answer(200, JSON.stringify({ ok: true, card: { ...oldName, decks: [] }, decks: [] }));
  online();
  await sleep(600);
  check("once the server answers, it is sent", queued().length === before, `${queued().length} queued`);
  check("to the space it was made in", saveOrgs.slice(orgsBefore).includes("lingua"), saveOrgs.slice(orgsBefore).join(",") || "(none sent)");

  /* Refused: dropped, and named. */
  await openNablus();
  await setName("Nablus again");
  saveReply = offlineSave;
  click(saveFab());
  await sleep(600);
  if (cardOnScreen()) {
    backOut();
    await sleep(300);
  }
  saveReply = answer(400, JSON.stringify({ error: "not-yours" }));
  online();
  await sleep(600);
  check("a save the server refuses is dropped", queued().length === before, `${queued().length} queued`);
  check("and the teacher is told which card", /نابلس/.test(errorBanner()), errorBanner() || "(no banner)");
  clickNamed(/^Dismiss$/);
  await sleep(200);
  check("until they dismiss it", !errorBanner(), errorBanner());
  saveReply = null;
}

/* ---- reviewing sentences from inside an editor keeps what was typed ----

   Saving a review used to redraw the editor from the saved card, and
   everything typed since Edit went with it (0.580, audit finding 9). */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const tile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => /اسمي/.test(t.textContent || ""));
  click(tile);
  await sleep(450);
  click(cardEdit());
  await sleep(450);
  await openKind();
  const field = [...((cardOnScreen() || document).querySelectorAll(".at-field"))].find((f) =>
    /^Card name$/.test(((f.querySelector(".at-label") || {}).textContent || "").trim()));
  const box = /** @type {HTMLInputElement | null} */ (field ? field.querySelector("input") : null);
  if (box) {
    must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set?.call(box, "Typed before reviewing");
    box.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(150);
  }
  check("the frame's editor offers Review sentences", clickNamed(/^Review sentences$/), "no Review sentences button");
  await sleep(450);
  const sentBefore = reviewsSent.length;
  check("and the review screen saves", clickNamed(/^Save review$/), "no Save review button");
  await sleep(600);
  check("the review went to the server", reviewsSent.length === sentBefore + 1, `${reviewsSent.length - sentBefore} sent`);
  const after = [...((cardOnScreen() || document).querySelectorAll(".at-field"))].find((f) =>
    /^Card name$/.test(((f.querySelector(".at-label") || {}).textContent || "").trim()));
  const afterBox = /** @type {HTMLInputElement | null} */ (after ? after.querySelector("input") : null);
  check("what was typed is still there", !!afterBox && afterBox.value === "Typed before reviewing",
    afterBox ? afterBox.value : "no name box");
  const save = /** @type {any} */ ((cardOnScreen() || document).querySelector('.at-fab[aria-label="Save as draft"]'));
  check("and Save is still on", !!save && !isOff(save), save ? "off" : "no Save");
  check("and nothing asked to discard it", !buttonNamed(/^Discard changes$/), "a Discard question is up");
  /* Out: Cancel and Discard, which puts the card back to being read, then
     Back off it — see backOut. As many times as it takes, and said if it
     will not go, since every walk after this starts from the card list. */
  for (let i = 0; i < 3 && cardOnScreen(); i++) {
    backOut();
    await sleep(400);
  }
  check("and the card can be left afterwards", !cardOnScreen(),
    [...document.querySelectorAll("button.at-back")].map((b) => b.getAttribute("aria-label")).join(", "));
}

/* ---- a language's pronouns, written once ----

   The Pronouns screen, a word set (0.569): reached from the Word sets tab
   beside Modules and Cards (0.689), which lists every set.
   One row per column of the verb table. Filled in and saved, each row goes
   up as a card of the Pronoun kind that says which column it is. */
{
  takeSaves = true;
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  check("the Cards tab no longer has an icon each for Numbers and Pronouns",
    !frameButtons(frame).some((b) => /^(Numbers|Pronouns)$/.test(b.getAttribute("aria-label") || "")),
    frameButtons(frame).map((b) => b.getAttribute("aria-label")).filter(Boolean).join(" | "));
  check("nor a Word sets row above the cards, now that they have a tab",
    ![...frame.querySelectorAll("button.at-openrow")].some((b) => /^Word sets/.test((b.textContent || "").trim())));
  const innerTab = (/** @type {string} */ name) => /** @type {any} */ ([...(document.querySelector(".at-screen.bare") || document)
    .querySelectorAll('[role="tab"]')].find((b) => (b.textContent || "").trim() === name) || null);
  check("but Word sets is a tab beside Modules and Cards",
    !!innerTab("Modules") && !!innerTab("Cards") && !!innerTab("Word sets"),
    [...frame.querySelectorAll('[role="tab"]')].map((b) => (b.textContent || "").trim()).join(" | "));
  click(innerTab("Word sets"));
  await sleep(400);
  const setsScreen = () => /** @type {any} */ (innerTab("Word sets") && innerTab("Word sets").getAttribute("aria-selected") === "true"
    ? document.querySelector(".at-screen.bare") : null);
  const setTile = (/** @type {string} */ name) => /** @type {any} */ (setsScreen()
    ? [...setsScreen().querySelectorAll("button.at-openrow")].find((b) => ((b.querySelector(".at-decktitle") || {}).textContent || "").trim() === name) || null
    : null);
  check("which lists each set",
    !!setTile("Numbers") && !!setTile("Pronouns"),
    setsScreen() ? (setsScreen().textContent || "").slice(0, 200) : "(no screen)");
  check("each saying how much of it is written and how many decks hold it",
    /^Not started · not in a module yet$/.test(((setTile("Pronouns") || {}).querySelector?.(".at-deckmeta") || {}).textContent || "") &&
      /( parts? written|Not started) · (in|not in) /.test(((setTile("Numbers") || {}).querySelector?.(".at-deckmeta") || {}).textContent || ""),
    `${((setTile("Pronouns") || {}).textContent || "")} | ${((setTile("Numbers") || {}).textContent || "")}`);
  click(setTile("Pronouns"));
  await sleep(400);
  const screen = () => /** @type {any} */ ([...document.querySelectorAll(".at-screen")]
    .find((sc) => /^Pronouns · /.test(((sc.querySelector(".at-screenhead h2") || {}).textContent || "").trim())) || null);
  const rows = () => screen() ? [...screen().querySelectorAll("[data-person]")].map((r) => r.getAttribute("data-person")) : [];
  /* One "I" since 0.851: أنا is said by a man and a woman alike, so "I
     (f)" has no row of its own. */
  check("which lists one row for each person that has a pronoun of its own, one I",
    JSON.stringify(rows()) === JSON.stringify(["i", "you-m", "you-f", "he", "she", "we", "you-pl", "they"]),
    rows().join(" ") || "(no screen)");
  const setValue = (/** @type {any} */ el, /** @type {string} */ v) => {
    if (!el) return;
    const setter = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the setter").set;
    must(setter, "the setter").call(el, v);
    el.dispatchEvent(new w.Event("input", { bubbles: true }));
  };
  const iRow = () => screen() && screen().querySelector('[data-person="i"]');
  setValue(iRow() && iRow().querySelector("input"), "أنا");
  await sleep(120);
  const latBox = iRow() && [...iRow().querySelectorAll("input")].find((i) => /Transliteration for I/.test(i.getAttribute("aria-label") || ""));
  setValue(latBox, "ana");
  await sleep(120);
  const saveBtn = () => /** @type {any} */ ([...(screen() || document).querySelectorAll("button")]
    .find((b) => /^Save$/.test((b.textContent || "").trim()) && !b.disabled) || null);
  /* At the top right since 0.854, as on the other word sets: "Save", open
     once something has changed. */
  check("and Save, at the top right, opens once something is written",
    !!saveBtn() && !!saveBtn().closest(".at-screenaction"),
    [...(screen() || document).querySelectorAll("button")].map((b) => (b.textContent || "").trim()).join(" | "));
  click(saveBtn());
  await sleep(400);
  const sent = savedCards[savedCards.length - 1] || {};
  check("each row goes up as a Pronoun card that says which person it is",
    sent.person === "i" && sent.category === "pronoun" && sent.lang === "ar-PS" &&
      ((sent.forms || [])[0] || {}).ar === "أنا" && ((sent.forms || [])[0] || {}).lat === "ana",
    JSON.stringify(sent).slice(0, 200));
  /* The row's name — plain "I" since 0.851, there being one. */
  check("and the English is the person's name where none was typed",
    ((sent.forms || [])[0] || {}).en === "I", JSON.stringify((sent.forms || [])[0]));
  const reading = (/** @type {string} */ what) => {
    const box = iRow() && [...iRow().querySelectorAll("input")].find((i) => (i.getAttribute("aria-label") || "") === (what === "English" ? "English for I" : `${what}, for I`));
    return box ? /** @type {any} */ (box).value : "(no box)";
  };
  /* Its English is one line until Change is pressed (0.732, the owner's 3b). */
  check("a pronoun shows no English box until Change is pressed, its English on one line",
    !!iRow() && reading("With to be") === "(no box)" && reading("English") === "(no box)" &&
      /English: “I”, “I am”, “am I”/.test((iRow() || {}).textContent || "") &&
      !!iRow().querySelector('[aria-label="Change the English for I"]'),
    ((iRow() || {}).textContent || "(no row)").slice(0, 200));
  click(iRow() && iRow().querySelector('[aria-label="Change the English for I"]'));
  await sleep(150);
  check("and Change shows the three boxes, and turns to Done",
    reading("English") !== "(no box)" && reading("With to be") !== "(no box)" && reading("As a question") !== "(no box)" &&
      !!iRow().querySelector('[aria-label="Done with the English for I"]'),
    `${reading("English")} | ${reading("With to be")}`);
  check("each row reads its pronoun with to be and as a question, filled in already",
    reading("With to be") === "I am" && reading("As a question") === "am I",
    `${reading("With to be")} | ${reading("As a question")}`);
  check("and a reading left as it came is not stored, so it goes on following the English",
    !sent.enIs && !sent.enAsk, JSON.stringify({ enIs: sent.enIs, enAsk: sent.enAsk }));
  /* A value typed there is saved as before. */
  setValue(iRow() && [...iRow().querySelectorAll("input")].find((i) => i.getAttribute("aria-label") === "With to be, for I"), "I'm");
  await sleep(120);
  click(saveBtn());
  await sleep(400);
  check("and a reading changed in its box is saved",
    (savedCards[savedCards.length - 1] || {}).enIs === "I'm",
    JSON.stringify({ enIs: (savedCards[savedCards.length - 1] || {}).enIs }));
  /* The long introduction is one sentence, the rest behind a button. */
  click(screen() && [...screen().querySelectorAll("button")].find((b) => /^How sentences use them$/.test((b.textContent || "").trim())));
  await sleep(150);
  {
    const how = [...document.querySelectorAll(".at-modal, .at-sheet, [role=dialog]")]
      .find((el) => /In a sentence card/.test(el.textContent || ""));
    check("How sentences use them opens a panel showing the blanks",
      !!how && /\{\{pronoun-is\}\}/.test(how.textContent || "") && /\{\{is-pronoun\}\}/.test(how.textContent || ""),
      how ? (how.textContent || "").slice(0, 200) : "(no panel)");
    click(how && how.querySelector('[aria-label="Close"]'));
    await sleep(150);
  }
  /* A women-only plural, for the whole space (0.851): a tick under "you
     (pl)" and "they", and none under anything else. */
  {
    const ticks = () => screen() ? [...screen().querySelectorAll("[data-switch]")].map((t) => t.getAttribute("data-switch")) : [];
    check("the feminine plural is a tick under you (pl) and under they, and nowhere else",
      JSON.stringify(ticks()) === JSON.stringify(["you-pl-f", "they-f"]) &&
        /^\s*Add a feminine form\s*$/.test(((screen() || document).querySelector('[data-switch="you-pl-f"]') || {}).textContent || "") &&
        !!(screen() && screen().querySelector('[data-person="you-pl"] [data-switch="you-pl-f"]')),
      ticks().join(" ") || "(no ticks)");
    click(screen() && screen().querySelector('[data-switch="you-pl-f"] input'));
    await sleep(400);
    check("and ticking it adds a row for it",
      JSON.stringify(rows()) === JSON.stringify(["i", "you-m", "you-f", "he", "she", "we", "you-pl", "you-pl-f", "they"]),
      rows().join(" "));
    click(screen() && screen().querySelector('[data-switch="you-pl-f"] input'));
    await sleep(400);
    check("and unticking takes the row away again",
      !rows().includes("you-pl-f"), rows().join(" "));
  }
  check("once one is written, the set can be put in a deck from its own screen",
    !!screen() && [...screen().querySelectorAll("button")].some((b) => /^Add this word set to a module$/.test((b.textContent || "").trim())),
    screen() ? [...screen().querySelectorAll("button")].map((b) => (b.textContent || "").trim()).join(" | ") : "(no screen)");
  click([...(screen() || document).querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Back"));
  await sleep(300);
  check("closing the set goes back to Word sets, which counts what was written",
    !!setsScreen() && /^1 of 8 pronouns written/.test(((setTile("Pronouns") || {}).querySelector?.(".at-deckmeta") || {}).textContent || ""),
    setsScreen() ? ((setTile("Pronouns") || {}).textContent || "(no tile)") : "(not on Word sets)");
  /* The endings word set (0.851), Arabic's: written once, then words
     chosen to practise them on. */
  {
    check("Word sets lists Attached pronouns for Arabic", !!setTile("Attached pronouns"),
      setsScreen() ? (setsScreen().textContent || "").slice(0, 300) : "(no screen)");
    click(setTile("Attached pronouns"));
    await sleep(400);
    const endScreen = () => /** @type {any} */ ([...document.querySelectorAll(".at-screen")]
      .find((sc) => /^Attached pronouns · /.test(((sc.querySelector(".at-screenhead h2") || {}).textContent || "").trim())) || null);
    const endRows = () => endScreen() ? [...endScreen().querySelectorAll("[data-person]")].map((r) => r.getAttribute("data-person")) : [];
    check("which opens a row for each ending, the singular ones and the plural ones",
      JSON.stringify(endRows()) === JSON.stringify(["me", "you-m", "you-f", "him", "her", "us", "you-pl", "them"]),
      endRows().join(" ") || "(no screen)");
    check("with no record button, a bare ending having no recording",
      !!endScreen() && ![...endScreen().querySelectorAll("button")].some((b) => /Record|recording/.test(b.textContent || "")),
      endScreen() ? [...endScreen().querySelectorAll("button")].map((b) => (b.textContent || "").trim()).join(" | ") : "(no screen)");
    /* The same ticks as on Pronouns (0.856): one switch for the space. */
    {
      const ticks = () => endScreen() ? [...endScreen().querySelectorAll("[data-switch]")].map((t) => t.getAttribute("data-switch")) : [];
      const theirs = () => /** @type {any} */ (endScreen() && endScreen().querySelector('[data-person="them"] [data-switch="they-f"] input'));
      check("Attached pronouns has the feminine tick under your (pl) and under their, and nowhere else",
        JSON.stringify(ticks()) === JSON.stringify(["you-pl-f", "they-f"]) && !!theirs(), ticks().join(" ") || "(no ticks)");
      click(theirs());
      await sleep(400);
      check("ticking it adds the feminine row right after its own",
        JSON.stringify(endRows()) === JSON.stringify(["me", "you-m", "you-f", "him", "her", "us", "you-pl", "them", "them-f"]) &&
          !!theirs() && theirs().checked, endRows().join(" "));
      click(theirs());
      await sleep(400);
      check("and unticking takes it away again", !endRows().includes("them-f"), endRows().join(" "));
    }
    const meRow = () => /** @type {any} */ (endScreen() && endScreen().querySelector('[data-person="me"]'));
    setValue(meRow() && meRow().querySelector("input"), "ـي");
    await sleep(150);
    click([...(endScreen() || document).querySelectorAll("button")].find((b) => /^Save$/.test((b.textContent || "").trim()) && !b.disabled));
    await sleep(400);
    const sentEnding = savedCards[savedCards.length - 1] || {};
    check("an ending goes up as a card of its own, saying which column it is, meaning my, me",
      sentEnding.category === "ending" && sentEnding.person === "me" && ((sentEnding.forms || [])[0] || {}).ar === "ـي" &&
        ((sentEnding.forms || [])[0] || {}).en === "my, me",
      JSON.stringify(sentEnding).slice(0, 200));
    const words = () => /** @type {any} */ (endScreen() && endScreen().querySelector('[data-el="ending-words"]'));
    check("the words to practise on start at 0 of 5, under Practised on these words",
      !!endScreen() && /Practised on these words/.test(endScreen().textContent || "") && /0 of 5/.test(endScreen().textContent || ""),
      endScreen() ? (endScreen().textContent || "").slice(0, 300) : "(no screen)");
    click(words() && [...words().querySelectorAll("button")].find((b) => /Add a word/.test(b.textContent || "")));
    await sleep(300);
    /* The sheet, not the Endings screen under it, which is a dialog too. */
    const picker = () => /** @type {any} */ ([...document.querySelectorAll(".at-sheet[role=dialog]")].find((el) => /Add a word/.test(el.textContent || "")) || null);
    const bookPick = () => /** @type {any} */ (picker() && [...picker().querySelectorAll("button.at-deckpick")].find((b) => /كتاب/.test(b.textContent || "")));
    check("Add a word lists the teacher's own words", !!bookPick(),
      picker() ? (picker().textContent || "").slice(0, 300) : "(no picker)");
    click(bookPick());
    await sleep(400);
    const ticked = savedCards[savedCards.length - 1] || {};
    check("and picking one marks it for the endings, and nothing else about it",
      ticked.id === "k111111111111" && ticked.withEndings === true && JSON.stringify(ticked).includes("كتاب"),
      JSON.stringify(ticked).slice(0, 200));
    click(picker() && picker().querySelector('[aria-label="Close"]'));
    await sleep(300);
    check("then the word is listed, 1 of 5, with the way to write its endings",
      !!words() && /كتاب/.test(words().textContent || "") && /Write its attached pronouns/.test(words().textContent || "") &&
        /1 of 5/.test((endScreen() || {}).textContent || ""),
      endScreen() ? (endScreen().textContent || "").slice(0, 400) : "(no screen)");
    check("and asks for a word ending in ة, so learners see how it changes",
      /Add a word ending in ة, so learners see how it changes\./.test((endScreen() || {}).textContent || ""),
      endScreen() ? (endScreen().textContent || "").slice(0, 400) : "(no screen)");
    click([...(endScreen() || document).querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Back"));
    await sleep(300);
    check("closing it goes back to Word sets, which counts the ending written",
      !!setsScreen() && /^1 of 8 attached pronouns written/.test(((setTile("Attached pronouns") || {}).querySelector?.(".at-deckmeta") || {}).textContent || ""),
      setsScreen() ? ((setTile("Attached pronouns") || {}).textContent || "(no tile)") : "(not on Word sets)");
  }
  click(innerTab("Cards"));
  await sleep(300);

  /* And on the Cards tab they are one entry, not a tile each: the set is
     written on one screen, and the entry opens it. */
  /* Asked of the frame as it stands now: an open screen replaces the
     teaching space's frame, so the one found above is gone. */
  const tiles = () => [...(document.querySelector(".at-screen.bare") || document).querySelectorAll(".at-minicard")];
  const faceOf = (/** @type {Element} */ t) => ((t.querySelector(".ar") || {}).textContent || "").trim();
  const nameOf = (/** @type {Element} */ t) => ((t.querySelector(".at-mininame") || {}).textContent || "").trim();
  const entry = () => /** @type {any} */ (tiles().find((t) => nameOf(t) === "Pronouns") || null);
  /* Marked as a word set, or — while some are still to write, as here
     with one of them — saying how many are left, on the tile itself
     (0.758, the owner's 4a). */
  check("the pronouns are listed as one Pronouns entry, not a tile each, marked as a word set or saying what is left",
    !!entry() && !tiles().some((t) => nameOf(t) !== "Pronouns" && faceOf(t) === "أنا") &&
      /Word set · 1 pronoun|pronouns? still to write/.test((entry() || {}).textContent || "") &&
      !/Built-in/.test((entry() || {}).textContent || ""),
    tiles().map((t) => nameOf(t) || faceOf(t)).join(" | "));
  click(entry());
  await sleep(400);
  check("and tapping it opens the Pronouns screen", !!screen(), screen() ? "open" : "(not open)");
  click([...(screen() || document).querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Back"));
  await sleep(300);
  takeSaves = false;
}

/* ---- one card per meaning ----

   The fixture's word carries two meanings on one card ("book /
   notebook"), so the Cards tab offers it for splitting. Its editor has a
   Meanings section, and "Add another meaning of كتاب" saves it and opens
   a copy with the word kept and the meaning emptied, which names the
   original as sharing its word. */
{
  takeSaves = true;
  const frameNow = () => /** @type {any} */ (document.querySelector(".at-screen.bare") || document);
  /* Said in To do on Home since 0.693, not over the Cards list. */
  check("the Cards list no longer carries a line about cards with more than one meaning",
    !/more than one meaning on/.test(frameNow().textContent || ""), "(line still there)");
  const dockTab = (/** @type {RegExp} */ re) => /** @type {any} */ ([...document.querySelectorAll(".at-dock [role=tab]")]
    .find((b) => re.test((b.textContent || "").trim())) || null);
  click(dockTab(/^Home/));
  await sleep(400);
  const item = /** @type {any} */ (frameNow().querySelector('[data-todo="meanings"]'));
  check("Home's To do says which cards have more than one meaning on them",
    !!item && /more than one meaning/.test(item.textContent || ""),
    item ? (item.textContent || "").trim() : ((frameNow().querySelector('[data-el="todo"]') || {}).textContent || "(no To do)"));
  check("and Home's button in the bar counts what To do holds",
    /^Home\d+$/.test(((dockTab(/^Home/) || {}).textContent || "").trim()), ((dockTab(/^Home/) || {}).textContent || "(no tab)").trim());
  /* One quiet list since 0.753 (the owner's 10a, 12a): slim rows, each
     with its way to fix it as a link; no box, no amber frame, no green
     button. */
  const todoBox = /** @type {any} */ (frameNow().querySelector('[data-el="todo"]'));
  const todoRows = todoBox ? [...todoBox.querySelectorAll('[data-el="todo-item"]')] : [];
  check("To do is one list of slim rows, with no box and no green button",
    !!todoBox && !!todoBox.querySelector('[data-el="todo-list"]') && !todoBox.querySelector(".at-nudge") &&
      !todoBox.querySelector(".at-btn.primary") && todoRows.length > 0 && todoRows.length <= 3,
    todoBox ? `${todoRows.length} rows · ${todoBox.querySelectorAll(".at-nudge, .at-btn.primary").length} boxes or buttons` : "(no To do)");
  check("and each row has its way to fix it as a link",
    todoRows.every((r) => !!r.querySelector(".at-todolink")),
    todoRows.map((r) => (r.textContent || "").trim()).join(" | "));
  click(item && [...item.querySelectorAll("button.at-todolink")].find((b) => /^Review$/.test((b.textContent || "").trim())));
  await sleep(300);
  const splits = [...document.querySelectorAll(".at-screen")]
    .find((sc) => /^More than one meaning$/.test(((sc.querySelector(".at-screenhead h2") || {}).textContent || "").trim()));
  check("and lists each with a way to split it or keep it",
    !!splits && /book · notebook/.test(splits.textContent || "") && /Split into 2 cards/.test(splits.textContent || "") &&
      /Keep as one card/.test(splits.textContent || ""),
    splits ? (splits.textContent || "").slice(0, 160) : "(no screen)");
  click(splits && [...splits.querySelectorAll("button")].find((b) => b.getAttribute("aria-label") === "Back"));
  await sleep(300);
  click(dockTab(/^Material$/));
  await sleep(300);
  click([...frameNow().querySelectorAll("[role=tab]")].find((b) => /^Cards$/.test((b.textContent || "").trim())) || null);
  await sleep(300);

  const tile = [...frameNow().querySelectorAll(".at-minicard")]
    .find((t) => ((t.querySelector(".ar") || {}).textContent || "").trim() === "كتاب");
  click(tile);
  await sleep(450);
  click(cardEdit());
  await sleep(450);
  await openKind();
  await nameIt();
  const text = () => document.body.textContent || "";
  check("the editor has a Meanings section with a clue",
    /Meanings/.test(text()) && !!document.querySelector('input[aria-label="Clue"]'),
    /Meanings/.test(text()) ? "there" : "(no section)");
  const buttonText = [...document.querySelectorAll("button")].map((b) => (b.textContent || "").trim());
  check("the buttons name the word and the meaning, and the meaning's language",
    buttonText.includes("Add another meaning of كتاب") && buttonText.includes("Add another Arabic word for “book”"),
    buttonText.filter((t) => /^Add another/.test(t)).join(" | ") || "(no buttons)");
  const before = savedCards.length;
  /* A card from before every card had a name is given one first. */
  await nameIt("book");
  const another = /** @type {any} */ ([...document.querySelectorAll("button")].find((b) => /^Add another meaning of كتاب$/.test((b.textContent || "").trim())) || null);
  click(another);
  await sleep(600);
  const sent = savedCards[before] || {};
  check("another meaning saves this card first", sent.id === "k111111111111", sent.id || "(nothing saved)");
  const heading = (([...document.querySelectorAll(".at-screenhead h2")].pop() || {}).textContent || "").trim();
  const inputs = [...document.querySelectorAll("input")];
  const values = inputs.map((i) => /** @type {any} */ (i).value);
  const meanings = values.filter((v) => /^(book|notebook|books)/.test(v));
  check("then opens a new card with the word and its forms in it and every meaning empty",
    heading === "Create card" && values.includes("كتاب") && values.includes("كتب") && meanings.length === 0,
    `${heading} · ${values.filter(Boolean).join(" | ")}`);
  check("which names the original as sharing its word",
    /Same word:\s*book/.test(text()), (text().match(/Same word:[^.]{0,30}/) || ["(no line)"])[0]);
  check("and, with no meaning written yet, its button says this meaning",
    [...document.querySelectorAll("button")].some((b) => (b.textContent || "").trim() === "Add another Arabic word for this meaning"),
    "(looked for the button)");
  backOut();
  await sleep(300);
  takeSaves = false;
}

/* ---- a saved adjective opens on the table it agrees out of ----

   The first table that is neither a verb's nor the pronouns, so the first
   time the editor has had to open a card on a table it was never told
   about by name. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  /* The word itself, not the phrase that happens to contain it. */
  const tile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => ((t.querySelector(".ar") || {}).textContent || "").trim() === "كبير");
  click(tile);
  await sleep(450);
  /* Read, What is practised is a row per form saying in words where it
     comes up, with no tick-boxes (0.732, the owner's 5a). */
  {
    const said = practiceRows().map((r) => ((r.querySelector(".at-practicesaid") || {}).textContent || "").trim());
    check("read, What is practised says in words where each form comes up, with no tick-boxes",
      said.length > 0 && said.every(Boolean) && !(cardOnScreen() || document).querySelector(".at-practicetick") &&
        said.includes("On its own and in sentences"),
      said.join(" | ") || "(no rows)");
  }
  click(cardEdit());
  await sleep(450);
  await openKind();
  check("and after Edit the tick-boxes are back",
    !!(cardOnScreen() || document).querySelector(".at-practicetick") && !(cardOnScreen() || document).querySelector(".at-practicesaid"));
  await nameIt();
  const box = (/** @type {string} */ label) =>
    /** @type {any} */ ([...document.querySelectorAll("input")]
      .find((i) => (i.getAttribute("aria-label") || "") === label) || null);
  const fem = box("Arabic for feminine");
  /* Its default tags are shown as pills; nothing at the foot of the
     tags says the same thing again in a sentence. */
  check("a card with a subtype is not told again what its default tags are",
    !/It also fills|Neither is ticked here/.test(document.body.textContent || ""),
    "said");
  check("a saved adjective opens on the forms it takes beside a noun",
    !!fem && fem.value === "كبيرة", fem ? `"${fem.value}"` : "no such box");
  check("and on no other table",
    !box("Arabic for past · he") && !box("Arabic for the word · attached pronouns · me"),
    "one table");
  /* Each named, because three blocks of identical fields under three
     headings are four boxes called the same thing to anybody reading the
     screen aloud — a heading is not a label. */
  check("and every box says which form it belongs to",
    !!box("Transliteration for feminine") && !!box("English for feminine") &&
      !!box("Arabic for dual"),
    [...document.querySelectorAll("input")].map((i) => i.getAttribute("aria-label"))
      .filter((l) => l && / for /.test(l)).join(" | ") || "(nothing named)");
  /* And with the table written there are two answers about practice, not
     one: the word, and the shapes beside it. Both in the one section. */
  check("and the practice section holds an answer for the word and one for its other forms",
    /How each form is practised/.test(document.body.textContent || "") && practiceRows().length === 2,
    practiceRows().map((r) => ((r.querySelector(".at-practicetitle") || {}).textContent || "").trim()).join(" | ") || "(no heads)");
  {
    const heads = [...document.querySelectorAll(".at-formnum")].map((n) => (n.textContent || "").trim());
    check("with the word the first of them, named the way they are",
      heads.slice(heads.indexOf("Forms"), heads.indexOf("Forms") + 5)
        .join(" | ") === "Forms | Masculine | Feminine | Plural | Dual",
      heads.join(" | "));
  }
  /* And a shape nobody has written yet can be written. These are edited
     through the same component the card's own word is — accepted answers
     and all — so what lands in the card is a packed answer rather than
     the one string the box used to write, and the cell has to be minted
     out of it. */
  {
    const setValue = must(
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
      "the input's value descriptor"
    ).set;
    const dual = must(box("Arabic for dual"), "the box for the dual");
    must(setValue, "the input's value setter").call(dual, "كبيرين");
    dual.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(200);
    check("and a shape nobody had written can be written into",
      !!box("Arabic for dual") && box("Arabic for dual").value === "كبيرين",
      box("Arabic for dual") ? `"${box("Arabic for dual").value}"` : "(the box went)");
    /* And with a word in it, it is something that can be recorded — which
       is the cell having been minted rather than the box holding text
       nothing kept. */
    const recFor = () => /** @type {any} */ (
      [...document.querySelectorAll(".at-answerabout button")]
        .find((b) => /^Recordings for dual —/.test(b.getAttribute("aria-label") || "")) || null
    );
    check("and is then something that can be recorded, the cell having been made",
      !!recFor() && !recFor().disabled,
      recFor() ? (recFor().getAttribute("aria-label") || "") : "(no button)");
  }
  backOut();
  await sleep(300);
  backOut();
  await sleep(300);
}

/* ---- a saved word with pronouns on its end opens as what it is ----

   The editor seeded a verb's dictionary form into any card that had a cell,
   and a cell of the attached table is a cell. So a saved attached-pronoun
   card in Arabic opened on the verb table, its pronouns put aside, the radio
   hidden because the stored card is attached — and Save dropped them. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const tile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => (t.textContent || "").includes("قلم"));
  click(tile);
  await sleep(450);
  click(cardEdit());
  await sleep(450);
  await openKind();
  await nameIt();

  const box = (/** @type {string} */ label) =>
    /** @type {any} */ ([...document.querySelectorAll("input")]
      .find((i) => (i.getAttribute("aria-label") || "") === label) || null);
  await openPronounTables();
  const me = box("Arabic for attached pronouns · me");
  check("a saved word with pronouns on its end opens on its pronouns",
    !!me && me.value === "قلمي", me ? `"${me.value}"` : "no such box");
  check("and not on a verb table it never had",
    !box("Arabic for past · he"),
    box("Arabic for past · he") ? "a past · he box is up" : "no verb table");
  check("and says which it is",
    /Attached pronouns: every form/.test(document.body.textContent || ""),
    ([...document.querySelectorAll(".at-hint, .at-help, p")]
      .map((n) => (n.textContent || "").trim()).find((t) => /^(A verb|Attached pronouns):/.test(t)) || "(nothing said)"));

  /* ---- and cannot be made into another kind of card ----

     A card is a word, a sentence or a conversation, and that is settled
     when it is made. It is what a student's whole record hangs on and what
     every other card's blanks are written against, so the block that asked
     it says what the card is instead of offering to change it. Until 0.180
     a saved word with no table could be called a sentence and back again,
     which is the one pair that looked harmless. */
  {
    const kind = kindBlock();
    check("a saved card is not offered another kind",
      !!kind && !kind.querySelector('[aria-label="The kind of card"]'),
      kind
        ? (kind.querySelector('[aria-label="The kind of card"]') ? "the track is still there" : "no track")
        : "(no such section)");
    /* Said as the answered question it is: the type, read, with a padlock
       where a question that can still be answered again wears a pencil. */
    check("and says what it is, and that it was settled when the card was made",
      !!kind && /The type of card cannot be changed/.test(kind.textContent || "") &&
        !!kind.querySelector(".at-shutlock"),
      kind ? (kind.textContent || "").replace(/\s+/g, " ").slice(0, 160) : "(no such section)");
  }

  /* ---- and what of it is drilled, subsection by subsection ----

     A card is a word and a pile of forms of it, and until 0.134 all of it
     was asked about: the only way to stop a form being drilled was to
     delete it, which took its recordings and every student's progress with
     it. Until 0.179 the answer was given in one list at the foot of the
     screen naming each part in the editor's own words — so a teacher
     looking at the pronoun table they had just filled in had to scroll
     past everything else to a line called "Its attached pronouns" and work
     out that it meant the table above. Now each subsection asks for
     itself, at its own foot: the word, and the pronouns on the end of it —
     which since 0.319 is a subsection inside the word's, folded under a
     heading of its own. */
  {
    /* A noun's own word is its singular's box since 0.320. */
    const partsOf = () => {
      const block = [...document.querySelectorAll(".at-formblock")].find((b) =>
        /^Singular$/.test(((b.querySelector(".at-formnum") || {}).textContent || "").trim()));
      return block ? [...block.querySelectorAll(".at-part")] : [];
    };
    /* A subsection's own heading, and not one inside it: the pronouns'
       panel sits in the word's, and its fold is a heading the word's
       panel holds but is not named by. A fold's count is not its name. */
    const named = partsOf().map((g) => {
      const head = g.querySelector(":scope > .at-groupline");
      return head ? (((head.querySelector("span") || head).textContent) || "").trim() : "";
    });
    const [word, ends] = partsOf();
    check("the form is cut into the word and the pronouns on its end, inside the word's panel",
      named.length === 2 && named[0] === "" && /^With attached pronouns$/.test(named[1]) &&
        !!ends && !!ends.parentElement && ends.parentElement.closest(".at-part") === word,
      named.map((n) => n || "(unnamed)").join(" | ") || "(no subsections)");
    await openPractice();
    /* Since 0.482 each of them is a line of the Exercises tab's list —
       the word, and the pronouns on its end — rather than ticks at the
       foot of its own subsection. */
    const drillsIn = () => [
      practiceRows().find((r) => /^The main form$/.test(((r.querySelector(".at-practicetitle") || {}).textContent || "").trim())),
      practiceRows().find((r) => /^With attached pronouns$/.test(((r.querySelector(".at-practicetitle") || {}).textContent || "").trim())),
    ];
    check("and each of them says for itself what is drilled",
      drillsIn().length === 2 && drillsIn().every(Boolean),
      practiceRows().map((r) => ((r.querySelector(".at-practicetitle") || {}).textContent || "").trim()).join(", ") || "(no list)");
    /* One named tick on one line. */
    const tickIn = (/** @type {any} */ at, /** @type {RegExp} */ re) => {
      const ticks = at ? [...at.querySelectorAll("input.at-practicetick")] : [];
      return /** @type {any} */ ((re.test("On its own") ? ticks[0] : ticks[1]) || null);
    };
    check("all of it is drilled until somebody says otherwise",
      drillsIn().every((d) => d && [...d.querySelectorAll("input.at-practicetick")]
        .every((/** @type {any} */ t) => t.checked)),
      drillsIn().map((d) => d ? [...d.querySelectorAll("input.at-practicetick")]
        .map((/** @type {any} */ t) => t.checked).join("/") : "-").join(" | "));

    /* Untick the pronouns' own "on its own": the answer is written where
       the table is, the word above it is untouched, the pronouns go on
       standing in other cards' blanks, and the table stays on the card —
       which is the whole reason this is here rather than a Delete
       button. */
    click(tickIn(drillsIn()[1], /On its own/));
    await sleep(250);
    const back = drillsIn();
    check("switching the pronouns off leaves them lent to sentence cards",
      back.length === 2 && tickIn(back[1], /On its own/) &&
        !tickIn(back[1], /On its own/).checked &&
        tickIn(back[1], /Inside sentence cards/).checked,
      back.length === 2 && back[1]
        ? [...back[1].querySelectorAll("input.at-practicetick")]
            .map((/** @type {any} */ t) => `${t.getAttribute("aria-label")}=${t.checked}`)
            .join(" | ")
        : "(no ticks)");
    check("and the word itself is still drilled",
      back.length === 2 && tickIn(back[0], /On its own/).checked,
      back.length === 2 ? String(!!(tickIn(back[0], /On its own/) || {}).checked) : "(no ticks)");
    /* And the table itself is untouched by the tick: the whole reason
       this is a tick rather than a Delete button is that the words, the
       recordings and every student's progress stay exactly where they
       were. What the box still holds is the evidence. */
    check("while the table stays on the card, recordings and progress and all",
      !!me && me.value === "قلمي",
      me ? `"${me.value}"` : "(no such box)");
  }

  backOut();
  await sleep(300);
  backOut();
  await sleep(300);
}

/* ---- a prompt two forms of one card answer says which it wants ----

   A card's forms are drilled on their own, and two of them can answer the
   same question: both forms of this one mean "teacher". Asked to write it
   in the script, a learner has no way to know which was wanted, and writing
   the other is marked wrong for knowing the word.

   Driven through the teacher's own trial, because that asks one named
   exercise on one named card rather than whichever a shuffled queue
   reaches. The rule itself is checked over every combination in
   tests/cards.test.mjs; what is checked here is that the question is
   actually handed the card's other forms and what is on screen beside it. */
{
  if (document.querySelector('[data-el="leave-session"]')) {
    click(document.querySelector('[data-el="leave-session"]'));
    await sleep(150);
    click(buttonNamed(/^Leave$/));
    await sleep(300);
  }
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const teachTabs = frameButtons(frame).filter((b) => /^Cards$/.test(b.textContent || ""));
  click(teachTabs[teachTabs.length - 1]);
  await sleep(500);

  const tile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => /teacher/i.test(t.textContent || ""));
  check("the card whose two forms mean one thing is listed", !!tile,
    tile ? (tile.textContent || "").replace(/\s+/g, " ").slice(0, 40) : "no tile");
  click(tile);
  await sleep(450);

  const toScript = [...document.querySelectorAll(".at-try")]
    .find((b) => /^Try English →/.test(b.getAttribute("aria-label") || ""));
  click(toScript);
  await sleep(600);

  const said = () =>
    ((document.querySelector('[data-el="question-instruction"]') || {}).textContent || "")
      .replace(/\s+/g, " ").trim();
  const tag = () =>
    ((document.querySelector('[data-el="question-form-tag"]') || {}).textContent || "")
      .replace(/\s+/g, " ").trim();
  check("writing it from its meaning says which form it wants", !!tag(), said() || "(no question up)");
  /* The card's own form, which is the half that never got this: the tag was
     shown on sub-forms alone, so the masculine standing beside its own
     feminine was left bare. */
  /* In whole words, as every exercise names grammar since 0.275. */
  check("and names it by the grammar the language declares", /^masculine\b/.test(tag()),
    tag() || "(nothing said)");
  /* Beside the word it is about, where a learner looks for it, rather than
     after an instruction that reads the same on every question of a kind. */
  check("and says it under the word being asked, not in the instruction",
    !!document.querySelector('[data-el="question-prompt"] [data-el="question-form-tag"]') &&
      !document.querySelector('[data-el="question-instruction"] [data-el="question-form-tag"]'),
    said() || "(no question up)");

  /* Answered and continued rather than left, the way the other trial is:
     the teaching space is unmounted while a question is up, and Continue is
     what puts it back. Backing out of a trial leaves nothing behind either
     way — a teacher trying their own exercise is not learning. */
  click(buttonNamed(/^I don't know$/));
  await sleep(200);
  if (!document.querySelector('[data-el="verdict"]')) {
    click(document.querySelector('[data-el="check-button"]'));
    await sleep(250);
  }
  /* And the answer does not say it again: the tag under the prompt is
     still on the screen, and saying it twice was reported as crowding it
     — see formTagsAt. */
  check("and the answer leaves the form to the tag still under the prompt",
    !document.querySelector('[data-el="answer-form-tag"]') && /^masculine\b/.test(tag()),
    tag() || "(nothing said)");
  click(buttonNamed(/^Continue$/));
  await sleep(700);

  click(buttonNamed(/^Continue$/));
  await sleep(700);
  backOut();
  await sleep(300);
}

/* ---- and one it cannot say which of takes either ----

   مِش منيح and مِش منيحة are both "Not good", and nothing on either says
   which is masculine: the question has no tag to put up, so writing the
   other form is right. Tried on the teacher's own trial, for the reason the
   block above is. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const teachTabs = frameButtons(frame).filter((b) => /^Cards$/.test(b.textContent || ""));
  click(teachTabs[teachTabs.length - 1]);
  await sleep(500);
  const tile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => (t.textContent || "").includes("Not good"));
  check("the phrase whose two forms mean one thing is listed", !!tile, "no tile");
  click(tile);
  await sleep(450);
  const tryIt = [...document.querySelectorAll(".at-try")]
    .find((b) => /^Try English → Arabic$/.test(b.getAttribute("aria-label") || ""));
  check("it can be tried written from its meaning", !!tryIt,
    [...document.querySelectorAll(".at-try")].map((b) => b.getAttribute("aria-label")).join(" | "));
  click(tryIt);
  await sleep(600);
  check("it has no form to name", !document.querySelector('[data-el="question-form-tag"]'),
    ((document.querySelector('[data-el="question-form-tag"]') || {}).textContent || "").trim());
  const box = /** @type {any} */ (document.querySelector('[data-el="answer-input"]'));
  const setter = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set;
  must(setter, "the value setter").call(box, "مش منيحة");
  box.dispatchEvent(new w.Event("input", { bubbles: true }));
  await sleep(150);
  click(document.querySelector('[data-el="check-button"]'));
  await sleep(300);
  const verdict = ((document.querySelector('[data-el="verdict"]') || {}).textContent || "").replace(/\s+/g, " ").trim();
  check("and the feminine, written where the masculine was asked, is right",
    !!box && /^(Correct|Right|Yes|Nice|Great|Well done)/i.test(verdict) ||
      !!document.querySelector(".at-shout.ok"),
    verdict || "(no verdict)");
  click(buttonNamed(/^Continue$/));
  await sleep(700);
  click(buttonNamed(/^Continue$/));
  await sleep(700);
  backOut();
  await sleep(300);
}

/* ---- a gap in a phrase comes with what the phrase means ----

   The missing word's own meaning is what the word's own questions already
   ask, and a learner said so: the gap question should give the whole
   phrase in English and leave the missing word to be worked out. It then
   waited behind the nudge for a while, and a learner took the question for
   a test of remembering the phrase, so since 0.605 it is up from the
   start, and the nudge is the word's pronunciation. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const teachTabs = frameButtons(frame).filter((b) => /^Cards$/.test(b.textContent || ""));
  click(teachTabs[teachTabs.length - 1]);
  await sleep(500);
  const tile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => ((t.querySelector(".ar") || {}).textContent || "").trim() === "كتاب");
  click(tile);
  await sleep(450);
  const tryIt = [...document.querySelectorAll(".at-try")]
    .find((b) => /^Try In a phrase → Arabic$/.test(b.getAttribute("aria-label") || ""));
  check("the word can be tried in the phrase that uses it", !!tryIt,
    [...document.querySelectorAll(".at-try")].map((b) => b.getAttribute("aria-label")).join(" | "));
  click(tryIt);
  await sleep(600);
  const means = ((document.querySelector('[data-el="question-context-meaning"]') || {}).textContent || "").trim();
  check("the phrase's English is on the screen from the start, not the word's", means === "The book is big",
    means || "(nothing said)");
  const nudge = document.querySelector('[data-el="hint-button"]');
  check("the nudge offers the pronunciation, not the meaning",
    !!nudge && !/phrase means/.test(nudge.getAttribute("aria-label") || ""),
    nudge ? nudge.getAttribute("aria-label") || "" : "(no hint button)");
  /* Answered: the phrase is whole again, and what it means stays where it
     was, under it — not moved down under the verdict (0.835). */
  click(buttonNamed(/^I don't know$/));
  await sleep(200);
  if (!document.querySelector('[data-el="verdict"]')) {
    click(document.querySelector('[data-el="check-button"]'));
    await sleep(250);
  }
  const after = ((document.querySelector('[data-el="answer-meaning"]') || {}).textContent || "").trim();
  const above = ((document.querySelector('[data-el="question-context-meaning"]') || {}).textContent || "").trim();
  const whole = ((document.querySelector('[data-el="question-prompt-text"]') || {}).textContent || "").trim();
  check("once answered, the phrase is whole again and its English stays under it, not under the verdict",
    !after && above === "The book is big" && whole === "الكتاب كبير", JSON.stringify({ after, above, whole }));
  click(buttonNamed(/^Continue$/));
  await sleep(700);
  click(buttonNamed(/^Continue$/));
  await sleep(700);
  backOut();
  await sleep(300);
}

/* ---- and two forms of one card never share a grid ----

   In a matching grid every word is asked: what a learner has to do is put
   the right English against each of five words. Two forms of one card
   standing in the same grid is the pairing they cannot reason out — كبير
   and كبيرة are both "big". Tagging the two with their grammar settled it
   and gave it away, since only those two tiles carried a tag; a learner
   reported both. So the two are never dealt together, and no tile needs a
   tag.

   Driven through the teacher's trial for the reason the block above is: it
   asks one named exercise on one named card, and the adjective's feminine
   is the word in this material most like it, so it is the company the grid
   would be filled with if anything let it in. The dealing is checked over
   every combination in tests/chance.test.mjs; what is checked here is the
   grid on screen. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const teachTabs = frameButtons(frame).filter((b) => /^Cards$/.test(b.textContent || ""));
  click(teachTabs[teachTabs.length - 1]);
  await sleep(500);
  /* The word itself, not the phrase that happens to contain it. */
  const tile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => ((t.querySelector(".ar") || {}).textContent || "").trim() === "كبير");
  click(tile);
  await sleep(450);

  const toGrid = [...document.querySelectorAll(".at-try")]
    .find((b) => /^Try Match the pairs$/.test(b.getAttribute("aria-label") || ""));
  check("a card with company can be tried on the matching grid", !!toGrid,
    [...document.querySelectorAll(".at-try")].map((b) => b.getAttribute("aria-label")).join(" | "));
  click(toGrid);
  await sleep(700);

  /** @param {string} sel */
  const tiles = (sel) => [...document.querySelectorAll(sel)];
  /** @param {Element} el */
  const tagOn = (el) =>
    ((el.querySelector('[data-el="match-form-tag"]') || {}).textContent || "").trim();
  /** @param {string} word */
  const wordTile = (word) =>
    tiles('[data-el="match-word"]').find(
      (el) => ((el.querySelector(".at-arabic") || {}).textContent || "").replace(/\s+/g, "") === word);
  /** @param {RegExp} re */
  const meaningTile = (re) =>
    tiles('[data-el="match-meaning"]').find((el) => re.test((el.textContent || "").trim()));

  check("the grid does not stand a card's two forms beside each other",
    !!wordTile("كبير") && !wordTile("كبيرة"),
    tiles('[data-el="match-word"]').map((el) => (el.textContent || "").replace(/\s+/g, " ").trim()).join(" · "));
  check("nor put the other form's meaning up as a spare",
    !meaningTile(/^big \(f\)/),
    tiles('[data-el="match-meaning"]').map((el) => (el.textContent || "").replace(/\s+/g, " ").trim()).join(" · "));
  /* And so nothing on it is labelled: a grid in which some tiles carry
     their grammar tells a learner which tiles go together. */
  check("and no tile carries a grammar tag",
    tiles('[data-el="match-word"], [data-el="match-meaning"]').every((el) => !tagOn(el)),
    tiles('[data-el="match-word"]').map((el) => `${(el.textContent || "").replace(/\s+/g, " ").trim()}`).join(" · "));

  click(document.querySelector('[data-el="leave-session"]'));
  await sleep(500);
  backOut();
  await sleep(300);
}

/* ---- a hole in a card, filled ----
   "My name is {{friend}}" is a frame, not a sentence: the question fills it
   with one of the cards that say they fill `name`, and fills every field
   with the same one — so the prompt, the marking and the answer screen are
   looking at the same person. Driven through the teacher's own trial,
   because that asks one named exercise rather than whichever one a shuffled
   queue reaches. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  const teachTabs = frameButtons(frame).filter((b) => /^Cards$/.test(b.textContent || ""));
  click(teachTabs[teachTabs.length - 1]);
  await sleep(500);

  const holeTile = [...frame.querySelectorAll(".at-minicard")]
    .find((t) => (t.textContent || "").includes("My name is"));
  check("a card with a variable is listed as it was written",
    !!holeTile && holeTile.querySelectorAll(".at-slot").length > 0 &&
      !/[{}]/.test(holeTile.textContent || ""),
    holeTile ? (holeTile.textContent || "").replace(/\s+/g, " ").slice(0, 60) : "no tile");
  click(holeTile);
  await sleep(450);

  /* What a card with a variable can and cannot be asked. The listening ones
     are gone and say why: a recording says one of the names, and the next
     asking wants another. */
  const tryLabels = [...document.querySelectorAll(".at-try")].map((b) => b.getAttribute("aria-label") || "");
  check("a card whose words change cannot be asked by ear, and says so",
    tryLabels.some((l) => /^Listen/.test(l) && /words that don't change/.test(l)),
    tryLabels.filter((l) => /^Listen/.test(l)).join(" | ") || "(no listening exercises listed)");
  check("and everything that reads it is still offered",
    tryLabels.some((l) => /^Try English →/.test(l)) && tryLabels.some((l) => /^Try Arabic → English$/.test(l)),
    tryLabels.join(" | "));

  const toScript = [...document.querySelectorAll(".at-try")]
    .find((b) => /^Try English →/.test(b.getAttribute("aria-label") || ""));
  click(toScript);
  await sleep(600);

  const asked = () =>
    ((document.querySelector('[data-el="question-prompt"]') || {}).textContent || "").replace(/\s+/g, " ").trim();
  check("the question is asked with the hole filled in",
    asked() === "My name is Raphael", asked() || "(no prompt)");
  check("and nothing of the frame is left showing",
    !/[{}]/.test(asked()), asked());

  /* The marking is looking at the same person. Typing the name that was
     shown is right; typing the other one — a real card, a real name, the
     one this question did not ask about — is not. */
  const answerBox = document.querySelector('[data-el="answer-input"]');
  const setValue = must(
    Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
    "the input's value descriptor",
  ).set;
  const answer = (/** @type {string} */ value) => {
    must(setValue, "the input's value setter").call(answerBox, value);
    if (answerBox) answerBox.dispatchEvent(new w.Event("input", { bubbles: true }));
  };
  answer("اسمي رافائيل");
  await sleep(60);
  click(buttonNamed(/^Check$/));
  await sleep(300);
  check("the answer is marked against the name the question showed",
    /Correct|Good job|Nicely done|Great/.test(
      (document.querySelector('[data-el="verdict"]') || {}).textContent || ""
    ),
    (document.querySelector('[data-el="verdict"]') || {}).textContent || "(no verdict)");
  click(buttonNamed(/^Continue$/));
  await sleep(700);

  /* And the other name is a card in its own right on this device, which is
     never asked as a question of its own. */
  const stored = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
  const held = (stored.items || []).find((/** @type {any} */ i) => i.id === "srv" + viktor.id);
  check("a value is held like any card, and practised like none",
    !!held && JSON.stringify(held.fills) === JSON.stringify(["friend"]) && held.drill === false,
    held ? `fills=${JSON.stringify(held.fills)} drill=${held.drill}` : "not on the device");
}

/* ---- one set of controls over every card list ----
   The Cards tab and an open deck show the same material and were two
   different screens about it: the tab could be sorted and narrowed, the deck
   could do neither, and Select was an unlabelled icon up in the search row.
   Both now carry the same bar and the same settings, so a deck opened while
   the list is narrowed opens narrowed the same way.

   The bar is one row since 0.728: New, the search box, Filter and the three
   dots, which hold Select. Under it a quiet line says how many there are,
   the order, and the view; Sort and Filter open in the panel from the foot
   of the screen rather than pushing the list down. */
{
  const frame = must(document.querySelector(".at-screen.bare"), "the teaching space's frame");
  /* The last one in the document: the learner's nav is still behind this. */
  const tabNamed = (/** @type {RegExp} */ re) =>
    frameButtons(frame).filter((b) => re.test((b.textContent || "").trim())).pop();
  const rows = () => [...frame.querySelectorAll(".at-toolbar")];
  /* The name each control carries, in order — the search box's own clear
     cross aside. */
  const named = (/** @type {Element | null} */ row) =>
    row
      ? [...row.querySelectorAll("button")]
          .filter((b) => !b.classList.contains("at-searchclear"))
          .map((b) => (b.getAttribute("aria-label") || "").trim())
      : [];
  const filterBtn = () => /** @type {any} */ (frame.querySelector(".at-listbar .at-filterbtn") || {});
  const tiles = () => frame.querySelectorAll(".at-cardgrid .at-minicard").length;
  const listed = () => frame.querySelectorAll(".at-cardgrid .at-tilewrap").length;
  /* Whatever this finds, it is a DOM node or nothing — the walk asks it for
     attributes and styles, which is what the cast is for. */
  const one = (/** @type {string} */ sel, /** @type {any} */ root) =>
    /** @type {any} */ ((root || document).querySelector(sel) || null);
  const lineCount = () => ((frame.querySelector(".at-listline .at-listcount") || {}).textContent || "").trim();
  const orderSays = () => ((frame.querySelector(".at-listline .at-sortbtn") || {}).textContent || "").trim();
  const order = () => [...frame.querySelectorAll(".at-cardgrid .at-tilewrap")].map((t) => (t.textContent || "").slice(0, 40)).join(" | ");
  const sheetLabels = (/** @type {string} */ sheet) =>
    [...document.querySelectorAll(`${sheet} .at-filterlabel`)].map((s) => (s.textContent || "").trim());
  /* Since 0.735 (the owner's 1a) "Sort by" is rows with a mark — real
     radios, so this answers the row's own input — and "Order" is one
     two-part switch under them. */
  const seg = (/** @type {string} */ group, /** @type {RegExp} */ re) =>
    /** @type {any} */ (group === "Sort by"
      ? ([...document.querySelectorAll('.at-sortsheet [role="radiogroup"][aria-label="Sort by"] .at-tickrow')]
          .find((r) => re.test(((r.querySelector("b") || {}).textContent || "").trim())) || { querySelector: () => null }).querySelector("input")
      : [...document.querySelectorAll(`.at-sortsheet [role="group"][aria-label="${group}"] .at-seg`)]
          .find((b) => re.test((b.textContent || "").trim())));
  const picked = (/** @type {any} */ el) => !!el && (el.tagName === "INPUT" ? el.checked : el.getAttribute("aria-pressed") === "true");
  const sortRows = () => [...document.querySelectorAll('.at-sortsheet [role="radiogroup"][aria-label="Sort by"] .at-tickrow b')]
    .map((b) => (b.textContent || "").trim());
  const orderWords = () => [...document.querySelectorAll('.at-sortsheet [role="group"][aria-label="Order"] .at-seg')]
    .map((b) => (b.textContent || "").trim()).join(" | ");
  const sheetFoot = (/** @type {string} */ sheet) => /** @type {any} */ (document.querySelector(`${sheet} .at-sheetfoot button`));
  const shutSheet = async (/** @type {string} */ sheet) => {
    click(document.querySelector(`${sheet} [aria-label="Close"]`));
    await sleep(200);
  };

  click(tabNamed(/^Cards$/));
  await sleep(500);

  const bar = /** @type {any} */ (frame.querySelector(".at-listbar"));
  check("the Cards tab's controls are one row: New, the search box, Filter and the three dots",
    rows().length === 1 && !!bar &&
      named(bar).join(" | ") === "New card | Filter | More for these cards" &&
      bar.querySelectorAll("input").length === 1 && !!bar.querySelector("input.at-search[placeholder='Search cards']"),
    `${rows().length} rows · ${named(bar).join(" | ")} · ${bar ? bar.querySelectorAll("input").length : 0} boxes`);
  check("with no Sort and no view button in it",
    !!bar && !bar.querySelector(".at-viewbtn, .at-sortbtn") && !named(bar).some((n) => /^(Sort|View)/.test(n)),
    named(bar).join(" | "));
  click(one(".at-morebtn", bar));
  await sleep(150);
  /* The app's one context menu (0.690): the sheet a saved session's dots
     open, named for what it acts on, a row per action — Select first. */
  const moreLines = () => [...document.querySelectorAll(".at-moresheet .at-sheetact b")].map((b) => (b.textContent || "").trim());
  check("and the three dots open a sheet named Cards, holding Select and Restore from a backup file",
    moreLines().join(" | ") === "Select | Restore from a backup file" &&
      ((document.querySelector(".at-moresheet .at-modaltitle") || {}).textContent || "") === "Cards",
    moreLines().join(" | ") || "(no sheet)");
  click(document.querySelector('.at-moresheet [aria-label="Close"]'));
  await sleep(150);
  check("and its cross closes it", !document.querySelector(".at-moresheet"));
  check("the line under the bar says how many cards there are and the order they are in",
    /^\d+ cards?$/.test(lineCount()) && orderSays() === "Newest changes" &&
      /^Sort: Newest changes$/.test(one(".at-listline .at-sortbtn", frame)?.getAttribute("aria-label") || ""),
    `${lineCount()} · ${orderSays() || "(no order)"}`);
  const sizeName = () => {
    const btn = one(".at-listline .at-viewbtn", null);
    return btn ? btn.getAttribute("aria-label") || "" : "(no view button)";
  };
  check("and at its end the view switch says which view it is in and what pressing it does",
    /^View: Grid — press for table$/.test(sizeName()), sizeName());

  /* ---- Sort waits for Apply (0.728, the owner's word) ----
     Picking in the panel changes nothing behind it; Apply does; shutting
     it any other way leaves the order as it was. */
  const before = order();
  click(one(".at-listline .at-sortbtn", frame));
  await sleep(200);
  const sortSheetLabels = () => [...document.querySelectorAll(".at-sortsheet .at-label")].map((s) => (s.textContent || "").trim());
  check("the order opens the Sort panel: what to sort by, and which way",
    sortSheetLabels().join(" | ") === "Sort by | Order" &&
      orderWords() === "Newest first | Oldest first" &&
      (sheetFoot(".at-sortsheet") || {}).textContent === "Apply",
    sortSheetLabels().join(" | ") || "(nothing open)");
  check("Sort by is four rows with a mark on the one in force, and nothing in capitals' boxes",
    sortRows().join(" | ") === "Added | Changed | Recordings | Forms" &&
      picked(seg("Sort by", /^Changed$/)) && !document.querySelector('.at-sortsheet [role="group"][aria-label="Sort by"]'),
    sortRows().join(" | ") || "(no rows)");
  check("and Order is one two-part switch, in the panel's own word",
    document.querySelectorAll('.at-sortsheet [role="group"][aria-label="Order"] .at-seg').length === 2 &&
      !!document.querySelector(".at-sortsheet .at-sortorder [role=\"group\"]"),
    orderWords());
  click(seg("Sort by", /^Recordings$/));
  await sleep(150);
  check("picking Recordings says With first or Without first, and the list behind has not moved",
    orderWords() === "With first | Without first" && order() === before && orderSays() === "Newest changes",
    `${orderWords()} · ${orderSays()}`);
  click(seg("Sort by", /^Forms$/));
  await sleep(150);
  check("and the directions take the words of what is picked",
    orderWords() === "Most first | Fewest first",
    orderWords());
  click(seg("Sort by", /^Added$/));
  await sleep(100);
  click(seg("Order", /^Oldest first$/));
  await sleep(200);
  check("picking a different order in the panel does not reorder the list behind it",
    order() === before && orderSays() === "Newest changes", orderSays());
  await shutSheet(".at-sortsheet");
  check("and shutting the panel without Apply leaves the order and the line as they were",
    !document.querySelector(".at-sortsheet") && order() === before && orderSays() === "Newest changes", orderSays());
  click(one(".at-listline .at-sortbtn", frame));
  await sleep(200);
  check("and it opens again at the order in force, not the one let go",
    picked(seg("Sort by", /^Changed$/)) && picked(seg("Order", /^Newest first$/)),
    [...document.querySelectorAll(".at-sortsheet .at-seg")].map((b) => `${(b.textContent || "").trim()}=${b.getAttribute("aria-pressed")}`).join(" "));
  click(seg("Sort by", /^Added$/));
  await sleep(100);
  click(seg("Order", /^Oldest first$/));
  await sleep(100);
  click(sheetFoot(".at-sortsheet"));
  await sleep(250);
  const applied = order();
  check("and Apply reorders the list, says so in the line and shuts the panel",
    !document.querySelector(".at-sortsheet") && orderSays() === "Oldest added" &&
      (applied !== before || listed() < 2),
    `${orderSays()} · ${applied === before ? "same order" : "reordered"}`);
  /* Back to how it was, for what follows. */
  click(one(".at-listline .at-sortbtn", frame));
  await sleep(200);
  click(seg("Sort by", /^Changed$/));
  await sleep(100);
  click(seg("Order", /^Newest first$/));
  await sleep(100);
  click(sheetFoot(".at-sortsheet"));
  await sleep(250);
  check("and back again", order() === before && orderSays() === "Newest changes", orderSays());

  /* Filter opens onto its own panel; only one is open at a time. */
  click(filterBtn());
  await sleep(200);
  const sortLabels = () => sheetLabels(".at-filtersheet");
  check("Filter opens its own panel of what to leave out, and no other panel with it",
    document.querySelectorAll(".at-sheet").length === 1 && !document.querySelector(".at-sortsheet") &&
      sortLabels().join(" | ") === "Kind | Status | Recordings | Forms | Modules | Blanks | Review",
    `${document.querySelectorAll(".at-sheet").length} panels · ${sortLabels().join(" | ")}`);
  /* One line saying what a chip does (0.738, the owner's 1a and 5a). */
  check("the Filter panel says, under its title, what tapping a chip does",
    ((document.querySelector(".at-filtersheet .at-hint") || {}).textContent || "").trim() === "Tap to show only matching cards." &&
      !!((document.querySelector(".at-filtersheet .at-hint") || { compareDocumentPosition: () => 0 }).compareDocumentPosition(document.querySelector(".at-filtersheet .at-filterbar") || document.body) & 4),
    ((document.querySelector(".at-filtersheet .at-hint") || {}).textContent || "(no line)").trim());
  check("with a button that says how many cards it is showing",
    (sheetFoot(".at-filtersheet") || {}).textContent === `Show ${listed()} card${listed() === 1 ? "" : "s"}`,
    (sheetFoot(".at-filtersheet") || {}).textContent || "(no button)");

  /* ---- chips, and no "Any" (0.735, the owner's 2a and 3a) ----
     Every group is chips; nothing lit is what narrows nothing, so there is
     no "Any" to press, and a lit chip pressed again lets go. */
  const chipName = (/** @type {Element} */ b) => {
    const note = b.querySelector(".at-chipnote");
    return ((b.textContent || "").slice(0, (b.textContent || "").length - (note ? (note.textContent || "").length : 0))).trim();
  };
  const chipsIn = (/** @type {string} */ group) =>
    [...document.querySelectorAll(`.at-filtersheet [role="group"][aria-label="${group}"] .at-chipopt`)];
  const chipOf = (/** @type {string} */ group, /** @type {RegExp} */ re) =>
    /** @type {any} */ (chipsIn(group).find((b) => re.test(chipName(b))) || null);
  const lit = (/** @type {any} */ b) => !!b && b.getAttribute("aria-pressed") === "true" && b.classList.contains("on");
  const panelButtons = () => [...document.querySelectorAll(".at-filtersheet .at-sheetbody button")].map((b) => (b.textContent || "").trim());
  check("the Filter panel has no Any to press, in any group",
    !panelButtons().some((t) => /^Any( module| card)?$/.test(t)) &&
      document.querySelectorAll(".at-filtersheet .at-chipopt").length > 0 &&
      !document.querySelector(".at-filtersheet .at-segmented, .at-filtersheet .at-filtergroup.wide"),
    panelButtons().join(" | "));
  check("and with nothing narrowing, no chip in it is lit",
    !document.querySelector(".at-filtersheet .at-chipopt.on"),
    [...document.querySelectorAll(".at-filtersheet .at-chipopt.on")].map(chipName).join(" | "));
  const everyCard = tiles();
  /* Every card here is published, so Published lights and keeps them all;
     Waiting to publish is the one that narrows. */
  click(chipOf("Status", /^Published$/));
  await sleep(250);
  check("pressing the Published chip lights it, keeps the published cards and counts as a filter",
    lit(chipOf("Status", /^Published$/)) && tiles() === everyCard && /1/.test(filterBtn().textContent || "") &&
      (sheetFoot(".at-filtersheet") || {}).textContent === `Show ${listed()} card${listed() === 1 ? "" : "s"}`,
    `${tiles()} of ${everyCard} · ${filterBtn().textContent || ""}`);
  click(chipOf("Status", /^Published$/));
  await sleep(250);
  check("and pressing it again unlights it and the count goes",
    !lit(chipOf("Status", /^Published$/)) && tiles() === everyCard && !/\d/.test(filterBtn().textContent || ""),
    `${tiles()} of ${everyCard} · ${filterBtn().textContent || ""}`);
  click(chipOf("Status", /^Waiting to publish$/));
  await sleep(250);
  check("pressing Waiting to publish lights it alone and narrows the list",
    lit(chipOf("Status", /^Waiting to publish$/)) && !lit(chipOf("Status", /^Published$/)) && tiles() < everyCard &&
      (sheetFoot(".at-filtersheet") || {}).textContent === `Show ${listed()} card${listed() === 1 ? "" : "s"}`,
    `${tiles()} of ${everyCard}`);
  click(chipOf("Status", /^Waiting to publish$/));
  await sleep(250);
  check("and pressing it again gives every card back",
    !lit(chipOf("Status", /^Waiting to publish$/)) && tiles() === everyCard && !/\d/.test(filterBtn().textContent || ""),
    `${tiles()} of ${everyCard} · ${filterBtn().textContent || ""}`);

  /* ---- and by kind, with each kind's subtypes under it ----
     Offered once the kind is lit and only then: "verbs" says nothing
     about a sentence. */
  check("the filter offers the three kinds of card, as chips with their counts",
    !!chipOf("Kind", /^Word or phrase$/) && !!chipOf("Kind", /^Sentence$/) && !!chipOf("Kind", /^Scene$/) &&
      !!chipOf("Kind", /^Word or phrase$/).querySelector(".at-chipnote") &&
      !/Tick a kind/.test((document.querySelector(".at-filtersheet") || {}).textContent || ""),
    chipsIn("Kind").map((b) => (b.textContent || "").trim()).join(" | "));
  check("and no subtypes before a kind is lit",
    !chipOf("Which words or phrases", /^Kind not set$/) && !chipOf("Which scenes", /^Conversation$/), "");
  const tilesBefore = tiles();
  click(chipOf("Kind", /^Word or phrase$/));
  await sleep(250);
  check("lighting words and phrases offers their subtypes, and no scene's",
    !!chipOf("Which words or phrases", /^Noun$/) && !!chipOf("Which words or phrases", /^Kind not set$/) &&
      !chipOf("Which scenes", /^Conversation$/),
    chipsIn("Which words or phrases").map(chipName).join(" | "));
  check("and narrows the list to them", tiles() <= tilesBefore, `${tiles()} of ${tilesBefore}`);
  /* Filters take hold as they are lit (0.728): the list behind the
     panel has already changed, and its button counts what is left. */
  check("and the panel's button counts the cards now listed",
    (sheetFoot(".at-filtersheet") || {}).textContent === `Show ${listed()} card${listed() === 1 ? "" : "s"}`,
    `${(sheetFoot(".at-filtersheet") || {}).textContent} · ${listed()} listed`);
  click(chipOf("Kind", /^Sentence$/));
  await sleep(250);
  check("and pressing a second kind lights both",
    lit(chipOf("Kind", /^Word or phrase$/)) && lit(chipOf("Kind", /^Sentence$/)) && !lit(chipOf("Kind", /^Scene$/)),
    chipsIn("Kind").map((b) => `${chipName(b)}=${b.getAttribute("aria-pressed")}`).join(" "));
  click(chipOf("Kind", /^Sentence$/));
  await sleep(150);
  click(chipOf("Kind", /^Word or phrase$/));
  await sleep(250);
  check("and letting go of the kind gives the list back",
    tiles() === tilesBefore && !chipOf("Which words or phrases", /^Kind not set$/) && !lit(chipOf("Kind", /^Word or phrase$/)),
    `${tiles()} of ${tilesBefore}`);

  /* ---- and by a blank, from either side of it ----
     A blank has two sides and a teacher wants both: the sentences it is a
     hole in, and the words that go in the hole. The filter could name only
     the second — it could say which words fill {{friend}} and not which cards
     ask for one — which is half an answer to "what is going on with this
     blank". */
  const all = tiles();
  check("every card is listed before either filter is used", all >= 3, `${all} tiles`);
  const sideLabel = '[role="group"][aria-label="Which side of a blank a card is on"] .at-chipopt';
  const sides = () => [...document.querySelectorAll(sideLabel)]
    .map((b) => (b.textContent || "").trim());
  const blankSide = (/** @type {RegExp} */ re) =>
    [...document.querySelectorAll(sideLabel)].find((b) => re.test((b.textContent || "").trim()));
  check("the filter asks which side of a blank a card is on, with no Any card to press",
    sides().join(" | ") === "Leaves one | Fills one | Fills none",
    sides().join(" | ") || "(no blanks filter)");

  /* The words other cards borrow. */
  click(blankSide(/^Fills one$/));
  await sleep(250);
  const values = tiles();
  check("choosing the filling side shows the values and nothing else",
    values > 0 && values < all, `${values} of ${all}`);
  /* The blanks themselves are listed, read off the cards that wrote them,
     each saying what it is worth on both sides. */
  const blankRow = () => /** @type {any} */ (
    [...document.querySelectorAll(".at-filtersheet .at-tickrow")]
      .find((r) => /^friend\b/.test((((r.querySelector("b") || {}).textContent) || "").trim())) || null);
  check("and the blanks are there to pick from, named and counted from both sides",
    !!blankRow() && /left by .*card/.test(blankRow().textContent || "") &&
      /filled by .*card/.test(blankRow().textContent || ""),
    blankRow() ? (blankRow().textContent || "").replace(/\s+/g, " ").trim()
      : [...document.querySelectorAll(".at-filtersheet .at-tickrow")]
          .map((r) => (r.textContent || "").slice(0, 12)).join(" | ") || "no blanks listed");
  click(blankRow() && blankRow().querySelector("input"));
  await sleep(250);
  const filling = tiles();
  check("ticking one narrows to the cards that fill it",
    filling > 0 && filling <= values, `${filling} of ${values} values`);

  /* And the same blank from the other side: the sentences with the hole in
     them, which is the half that did not exist. The tick stays put, because
     it is the same blank being asked about either way. */
  click(blankSide(/^Leaves one$/));
  await sleep(250);
  const leaving = tiles();
  check("and the same blank the other way round shows the cards that leave it",
    leaving > 0 && leaving < all, `${leaving} of ${all}`);
  /* Never the same card: one with a hole in it fills nothing, whatever it
     says, so the two sides of a blank cannot both hold one. */
  const leftText = [...frame.querySelectorAll(".at-minicard")]
    .map((t) => (t.textContent || "").replace(/\s+/g, " ").trim());
  check("and they are the sentences, not the words — never both",
    [...frame.querySelectorAll(".at-minicard")].every((t) =>
      [...t.querySelectorAll(".at-slot")].some((n) => (n.textContent || "").trim() === "friend")),
    leftText.join(" | ").slice(0, 120) || "(nothing listed)");

  /* And the other way: everything that is not a value, which is the
     material a student is actually asked about. */
  click(blankSide(/^Fills none$/));
  await sleep(250);
  check("and fills-none leaves the values out",
    tiles() === all - values, `${tiles()} ordinary, ${values} values, ${all} in all`);
  /* No "Any card" since 0.735: the lit side pressed again lets go. */
  click(blankSide(/^Fills none$/));
  await sleep(250);
  check("and pressing the lit side again shows every card again, with no side lit",
    tiles() === all && !document.querySelector(sideLabel.replace(".at-chipopt", ".at-chipopt.on")),
    `${tiles()} of ${all}`);

  /* ---- the deck filter ----
     Which decks a card is in, or is not in. A mode with nothing ticked
     narrows nothing: it is the state the filter is in until the first box is
     ticked, and emptying the list in the meantime would read as a list that
     had lost its cards. */
  const moduleMode = (/** @type {RegExp} */ re) =>
    [...document.querySelectorAll('[role="group"][aria-label="In or out of the chosen modules"] .at-chipopt')]
      .find((b) => re.test((b.textContent || "").trim()));
  check("the filter offers in, not in, or in no deck, with no Any module to press",
    [...document.querySelectorAll('[role="group"][aria-label="In or out of the chosen modules"] .at-chipopt')]
      .map((b) => (b.textContent || "").trim()).join(" | ") === "In these | Not in these | In no module",
    [...document.querySelectorAll('[role="group"][aria-label="In or out of the chosen modules"] .at-chipopt')]
      .map((b) => (b.textContent || "").trim()).join(" | ") || "(no deck filter)");
  click(moduleMode(/^Not in these$/));
  await sleep(200);
  check("picking a mode with no deck ticked leaves the list alone",
    tiles() === all, `${tiles()} of ${all} still listed`);
  const lesson1 = /** @type {any} */ (
    [...document.querySelectorAll(".at-filtersheet .at-tickrow")].find((r) => /Lesson 1/.test(r.textContent || ""))
  );
  check("and the decks are there to tick, with how many cards each holds",
    !!lesson1 && /card/.test(lesson1.textContent || ""),
    lesson1 ? (lesson1.textContent || "").replace(/\s+/g, " ").trim() : "no decks listed");
  click(lesson1 && lesson1.querySelector("input"));
  await sleep(250);
  const outside = tiles();
  check("ticking one shows the cards that are in no deck of that name",
    outside > 0 && outside < all, `${outside} of ${all}`);
  check("and the Filter button says the list is narrowed",
    /1/.test(filterBtn().textContent || "") &&
      !!filterBtn().classList &&
      filterBtn().classList.contains("on"),
    filterBtn().textContent || "(no filter button)");
  /* The other way round shows exactly the rest of them: "in" and "not in"
     are two halves of the same cut. */
  click(moduleMode(/^In these$/));
  await sleep(250);
  check("the other way round shows the rest, and the two make the whole",
    tiles() === all - outside, `${tiles()} in, ${outside} out, ${all} in total`);
  /* And the cards in no deck at all, with nothing to tick: fewer than
     every card, and every one of them outside Lesson 1. */
  click(moduleMode(/^In no module$/));
  await sleep(250);
  const loose = tiles();
  check("in no deck shows the cards no deck holds, with nothing ticked",
    loose > 0 && loose < all && loose <= outside && !document.querySelector(".at-filtersheet .at-deckfilter .at-tickrow"),
    `${loose} in no deck, ${outside} outside Lesson 1, ${all} in all`);
  /* And one press takes every filter off again. */
  const clearAll = () => [...document.querySelectorAll(".at-filtersheet .at-filterclear button")]
    .find((b) => /Clear all filters/.test(b.textContent || ""));
  check("a narrowed list offers to clear every filter at once", !!clearAll(), "(no Clear all filters)");
  click(clearAll());
  await sleep(250);
  check("and clearing them shows every card, with nothing left to clear",
    tiles() === all && !clearAll() && !/\d/.test(filterBtn().textContent || ""),
    `${tiles()} of ${all}; ${filterBtn().textContent || ""}`);

  /* ---- the filters in force, under the bar (0.728) ----
     With the panel shut, the line says how many of how many, offers to
     clear, and each filter on is a chip whose cross takes it alone off. */
  const chips = () => [...frame.querySelectorAll(".at-filterchips .at-filterchip")].map((c) => (c.textContent || "").trim());
  const whole = lineCount();
  click(moduleMode(/^Not in these$/));
  await sleep(150);
  click(/** @type {any} */ ([...document.querySelectorAll(".at-filtersheet .at-tickrow")].find((r) => /Lesson 1/.test(r.textContent || ""))).querySelector("input"));
  await sleep(150);
  click(chipOf("Forms", /^One$/));
  await sleep(200);
  const narrowedTo = listed();
  click(sheetFoot(".at-filtersheet"));
  await sleep(200);
  check("Show only shuts the panel, leaving the filters on",
    !document.querySelector(".at-filtersheet") && listed() === narrowedTo && /2/.test(filterBtn().textContent || ""),
    `${listed()} listed · ${filterBtn().textContent || ""}`);
  check("and the line reads how many of how many, with Clear",
    lineCount() === `${listed()} of ${whole.replace(/ cards?$/, "")}` && !!frame.querySelector(".at-listline .at-lineclear"),
    `${lineCount()} (all: ${whole}) · ${frame.querySelector(".at-listline .at-lineclear") ? "Clear" : "no Clear"}`);
  check("and each filter in force is a chip, on one line",
    chips().join(" | ") === "One form | Not in 1 module" &&
      !!frame.querySelector('.at-filterchips [aria-label="Remove filter: One form"]'),
    chips().join(" | ") || "(no chips)");
  click(frame.querySelector('.at-filterchips [aria-label="Remove filter: One form"]'));
  await sleep(250);
  check("and a chip's cross takes that filter off and no other",
    chips().join(" | ") === "Not in 1 module" && tiles() === outside && /1/.test(filterBtn().textContent || ""),
    `${chips().join(" | ")} · ${tiles()} listed, ${outside} expected`);
  click(frame.querySelector(".at-listline .at-lineclear"));
  await sleep(250);
  check("and Clear takes every one off",
    chips().length === 0 && tiles() === all && lineCount() === whole && !frame.querySelector(".at-listline .at-lineclear"),
    `${chips().join(" | ")} · ${lineCount()}`);

  click(filterBtn());
  await sleep(200);
  click(moduleMode(/^In these$/));
  await sleep(250);
  click(/** @type {any} */ ([...document.querySelectorAll(".at-filtersheet .at-tickrow")].find((r) => /Lesson 1/.test(r.textContent || ""))).querySelector("input"));
  await sleep(250);
  click(sheetFoot(".at-filtersheet"));
  await sleep(200);
  /* ---- and the same controls over one deck ----
     Including the filter still in force, which is the point of one setting
     for both. */
  click(tabNamed(/^Modules$/));
  await sleep(500);
  const moduleTile = [...frame.querySelectorAll(".at-deckcard, .at-minicard, .at-tile")]
    .find((t) => /Lesson 1/.test(t.textContent || ""));
  check("the teacher's decks are there to open", !!moduleTile,
    [...frame.querySelectorAll(".at-deckcard, .at-minicard, .at-tile")]
      .map((t) => (t.textContent || "").slice(0, 14)).join(" | ") || "no decks");
  click(moduleTile);
  await sleep(500);
  /* Since 0.732 (the owner's 1a) Manage cards is folded into the deck's
     own screen: its bar is the Cards tab's — New card, search, Filter and
     three dots — over the same line, and nothing else above the list. */
  check("an open deck carries the Cards tab's bar and line: New card, search, Filter, three dots, then the order",
    !document.querySelector(".at-toolsrow") &&
      /^New card \| Filter \| More/.test(named(document.querySelector(".at-listbar")).join(" | ")) &&
      !!document.querySelector(".at-listbar input.at-search") &&
      ((document.querySelector(".at-listline .at-sortbtn") || {}).textContent || "").trim() === "Newest changes",
    `${named(document.querySelector(".at-listbar")).join(" | ") || "(no bar)"} · ${((document.querySelector(".at-listline") || {}).textContent || "(no line)").trim()}`);
  check("and no Manage button anywhere on it",
    ![...document.querySelectorAll("button")].some((b) => /^Manage/.test((b.textContent || "").trim())));
  check("and the same filter, still in force",
    !!document.querySelector(".at-listbar .at-filterbtn.on") && /^In 1 module$/.test(((document.querySelector(".at-filterchip") || {}).textContent || "").trim()),
    [...document.querySelectorAll(".at-filterbtn, .at-filterchip")].map((b) => (b.textContent || "").trim()).join(" | "));
  /* Laid out like a card's screen. Since 0.756 (the owner's 4c) the
     deck's own name is the bar's title, and Rename, Export and Delete are
     behind three dots beside it (the owner's 2a); no pencil, and no Edit
     floating in the corner. */
  {
    const moduleSheet = () => [...document.querySelectorAll(".at-screen.cardform.named")]
      .find((el) => !!el.querySelector('[data-el="module-head"]'));
    const barName = () => ((moduleSheet() && must(moduleSheet(), "the deck").querySelector(".at-screenhead h2")) || {}).textContent || "";
    /* The name, then any heading drawn in the sheet itself: there should be none. */
    const moduleHeads = () => moduleSheet()
      ? [barName().trim(), ...[...must(moduleSheet(), "the deck").querySelectorAll(".at-screenbody .at-formnum, .at-section > .at-sectiontop > .at-eyebrow")].map((h) => (h.textContent || "").trim())].filter(Boolean)
      : [];
    check("an open deck has its own name in the bar, with no heading in the sheet under it",
      moduleHeads().join(" | ") === "Lesson 1",
      moduleHeads().join(" | ") || "(not laid out like the card editor)");
    /* Marked `named`, whose title wraps to two lines and is cut short past
       them (.at-screen.cardform.named in the stylesheet; jsdom lays nothing
       out, so the two lines themselves were checked in a real browser). */
    check("and the screen is marked as one whose title is a name",
      !!moduleSheet() && must(moduleSheet(), "the deck").classList.contains("named"));
    const thisModule = () => { const m = moduleSheet(); return m && m.querySelector('[data-el="module-head"]'); };
    const openRename = async () => {
      click(must(moduleSheet(), "the deck").querySelector('.at-screenhead [aria-label="More for this deck"]'));
      await sleep(150);
      click([...document.querySelectorAll(".at-moresheet .at-sheetact")].find((b) => /^Rename this deck$/.test(((b.querySelector("b") || b).textContent || "").trim())) || null);
      await sleep(200);
    };
    /* Cards, Courses and Quality are tabs since 0.753 (the owner's 14a),
       under the name, which shows on every tab; Cards opens first. */
    const strip = () => { const m = moduleSheet(); return m ? m.querySelector('[role="tablist"]') : null; };
    const tabsNow = () => { const t = strip(); return t ? [...t.querySelectorAll('[role="tab"]')].map((b) => (b.textContent || "").trim()) : []; };
    const tabOn = () => { const t = strip(); return ((t && t.querySelector('[aria-selected="true"]')) || {}).textContent || ""; };
    const panel = () => { const m = moduleSheet(); return m ? m.querySelector('[role="tabpanel"]') : null; };
    check("and under it the tabs Cards, Courses and Quality, Cards open first, and no name box",
      tabsNow().join(" | ") === "Cards | Courses | Quality" && tabOn().trim() === "Cards" &&
        !must(thisModule(), "the block").querySelector("input, .at-label"),
      `${tabsNow().join(" | ") || "(no tabs)"} · on ${tabOn() || "(none)"}`);
    check("and the line under the name sits above the tabs, outside the panel",
      !!strip() && !!thisModule() && !!panel() &&
        !!(must(thisModule(), "the block").compareDocumentPosition(must(strip(), "tabs")) & 4) &&
        !must(panel(), "panel").querySelector('[data-el="module-head"]'),
      "(the line is not above the tabs)");
    check("and the list is straight inside the Cards tab",
      !!panel() && !!must(panel(), "panel").querySelector('[data-el="module-cards"] .at-listbar'),
      "(no list in the Cards tab)");
    /* The quality is the Quality tab since 0.753: the score and the
       advice, in the module's own screen; no row and no screen of its own. */
    {
      const qTab = () => { const t = strip(); return t ? [...t.querySelectorAll('[role="tab"]')].find((b) => /Quality/.test(b.textContent || "")) : null; };
      check("its quality is no row on the Cards tab",
        !!moduleSheet() && !must(moduleSheet(), "the deck").querySelector(".at-qualityrow, .at-qfix, .at-qualityreach"),
        "a quality row or advice is still on the Cards tab");
      click(qTab());
      await sleep(300);
      const qSheet = () => { const p = panel(); return p && p.querySelector('[data-el="module-quality"]'); };
      check("pressing the Quality tab shows the score and the advice in the module's own screen",
        !!qSheet() && !!must(qSheet(), "quality").querySelector(".at-qualityscore") &&
          must(qSheet(), "quality").querySelectorAll(".at-qfix").length > 0 &&
          ![...document.querySelectorAll(".at-screen .at-screenhead h2")].some((h) => (h.textContent || "").trim() === "Deck quality"),
        qSheet() ? `${must(qSheet(), "quality").querySelectorAll(".at-qfix").length} suggestions` : "(no quality in the panel)");
      check("and the name is still in the bar there",
        barName().trim() === "Lesson 1", "(no name)");
      const heads = () => [...must(qSheet(), "quality").querySelectorAll("button.at-qfixhead")];
      check("and each piece of advice is a row, closed until pressed",
        heads().length > 0 && heads().every((h) => h.getAttribute("aria-expanded") === "false") &&
          !must(qSheet(), "quality").querySelector(".at-qfixes .at-qfixtext, .at-qfixes .at-qfixword") &&
          heads().every((h) => !!h.querySelector(".at-qfixico") && !!h.querySelector(".at-qfixtitle") && /^\+\d+points$/.test(((h.querySelector(".at-qfixgain") || {}).textContent || "").trim())),
        heads().map((h) => `${h.getAttribute("aria-expanded")} ${(h.textContent || "").trim()}`).join(" | "));
      /* Since 0.812 (the owner's 8 and 9): the top three, then any about
         words the course doesn't teach, then "N more ways to improve";
         and no box of untaught words under them. */
      const UNTAUGHT = ["unknown", "both", "starved-unknown"];
      const keysNow = () => [...must(qSheet(), "quality").querySelectorAll(".at-qfix")].map((li) => li.getAttribute("data-fix") || "");
      const moreBtn = () => must(qSheet(), "quality").querySelector("button.at-qmore");
      check("and the top three are shown, with only words the course doesn't teach after them, and no box of them",
        keysNow().length >= 1 && keysNow().slice(3).every((k) => UNTAUGHT.includes(k)) &&
          !must(qSheet(), "quality").querySelector(".at-qwarn, .at-qfixword"),
        keysNow().join(", "));
      const withWords = heads().find((h) => /sentence/i.test(h.textContent || "")) || heads()[0];
      click(withWords);
      await sleep(150);
      const rows = () => [...must(qSheet(), "quality").querySelectorAll(".at-qfixes .at-qrow button.at-qrowopen")];
      check("pressing one opens it: what to do, and its cards as rows, each with a chevron",
        withWords.getAttribute("aria-expanded") === "true" && !!must(qSheet(), "quality").querySelector(".at-qfixtext") &&
          rows().length > 0 && rows().every((r) => !!r.querySelector(".at-qrowgo svg") && !r.hasAttribute("title")),
        `${withWords.getAttribute("aria-expanded")} · ${rows().map((r) => r.textContent).join(" | ")}`);
      check("and a word's row says what it lacks, with the needs from the data",
        (() => {
          const words = must(qSheet(), "quality").querySelector('.at-qfix[data-fix="words"]');
          if (!words || words.querySelector(".at-qfixhead")?.getAttribute("aria-expanded") !== "true") return true;
          return [...words.querySelectorAll(".at-qrowtext small")].every((s) => /needs \d|never used/.test(s.textContent || ""));
        })(),
        [...must(qSheet(), "quality").querySelectorAll(".at-qrowtext small")].map((s) => s.textContent).join(" | "));
      if (rows().length) {
        const topTitle = () => {
          const t = [...document.querySelectorAll(".at-screen")].pop();
          return ((t && t.querySelector(".at-screenhead h2")) || {}).textContent || "";
        };
        const word = (rows()[0].textContent || "").trim();
        click(rows()[0]);
        await sleep(300);
        check("and pressing a row opens that card, over the module",
          topTitle().trim() !== "Lesson 1" && /^Card/.test(topTitle().trim()),
          `${word} · on top: ${topTitle() || "(none)"}`);
        click([...document.querySelectorAll(".at-screen .at-back")].pop());
        await sleep(300);
        check("and Back from the card returns to the module with the Quality tab still open",
          topTitle().trim() === "Lesson 1" && tabOn().trim() === "Quality" && !!qSheet(),
          `${topTitle() || "(none)"} · on ${tabOn() || "(none)"}`);
      }
      if (moreBtn()) {
        const before = keysNow().length;
        const said = (must(moreBtn(), "more").textContent || "").trim();
        click(moreBtn());
        await sleep(150);
        check("and \"N more ways to improve\" shows the rest, and then reads Show fewer",
          new RegExp(`^${keysNow().length - before} more ways? to improve$`).test(said) &&
            /^Show fewer$/.test((must(moreBtn(), "more").textContent || "").trim()),
          `${said} · ${before} → ${keysNow().length}`);
        click(moreBtn());
        await sleep(150);
      }
      click(tabsNow().length ? [...must(strip(), "tabs").querySelectorAll('[role="tab"]')][0] : null);
      await sleep(300);
      check("and the Cards tab brings the list back",
        tabOn().trim() === "Cards" && !!panel() && !!must(panel(), "panel").querySelector(".at-listbar"),
        `on ${tabOn() || "(none)"}`);
    }
    check("and under the bar, what it is and its language on one line, with no count (said over the list)",
      /^Deck · Palestinian Arabic$/.test(((thisModule() && must(thisModule(), "the block").querySelector(".at-formrole .at-formline")) || {}).textContent || ""),
      ((thisModule() && must(thisModule(), "the block").querySelector(".at-formrole")) || {}).textContent || "(no line)");
    check("and no Edit floating in the corner, nor Export by the heading",
      !!moduleSheet() && !must(moduleSheet(), "the deck").querySelector(".at-fab") &&
        !must(moduleSheet(), "the deck").querySelector('[aria-label="Export this deck"]'),
      moduleSheet() ? "an Edit or Export is still there" : "(no deck screen)");
    check("and who made it, where that is known, is under that line, above the tabs, and not at the foot (0.756)",
      (() => {
        const m = moduleSheet();
        if (!m) return false;
        const head = thisModule();
        const inHead = head ? head.querySelector(".at-madeline") : null;
        const atFoot = [...m.querySelectorAll(".at-help")].some((h) => /^Made by|last changed/.test((h.textContent || "").trim()));
        return !atFoot && (!inHead || /Made by|last changed/.test(inHead.textContent || ""));
      })(),
      "(a made-by line at the foot)");
    /* The three dots: Rename, Share with a student (0.848), Export and Delete, and nothing else. */
    click(must(moduleSheet(), "the deck").querySelector('.at-screenhead [aria-label="More for this deck"]'));
    await sleep(150);
    const sheetLines = [...document.querySelectorAll(".at-moresheet .at-sheetact b")].map((b) => (b.textContent || "").trim());
    check("its three dots hold exactly Rename, Share with a student, Export and Delete this deck",
      sheetLines.join(" | ") === "Rename this deck | Share with a student | Export | Delete this deck", sheetLines.join(" | ") || "(no sheet)");
    click(document.querySelector('.at-moresheet [aria-label="Close"]'));
    await sleep(150);
    check("and no pencil beside the name", !must(moduleSheet(), "the deck").querySelector('.at-formacts [aria-label="Rename this deck"]'));
    /* Rename turns the line under the bar into a name box with Save. */
    await openRename();
    const nameBox = /** @type {any} */ (thisModule() && must(thisModule(), "the block").querySelector("input"));
    check("Rename shows the name in a box, with Save and Cancel, in place of the line under the bar",
      !!nameBox && nameBox.value === "Lesson 1" && !must(thisModule(), "the block").querySelector(".at-formrole") &&
        !!buttonNamed(/^Save$/) && !!buttonNamed(/^Cancel$/),
      `${nameBox ? nameBox.value : "(no box)"} · ${moduleHeads().join(" | ")}`);
    check("and Save is dimmed until the name changes",
      !!buttonNamed(/^Save$/) && /** @type {any} */ (buttonNamed(/^Save$/)).disabled);
    if (nameBox) {
      const setter = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the setter").set;
      must(setter, "the setter").call(nameBox, "Lesson 1 renamed");
      nameBox.dispatchEvent(new w.Event("input", { bubbles: true }));
    }
    await sleep(100);
    click(buttonNamed(/^Cancel$/));
    await sleep(200);
    check("and Cancel leaves the name as it was",
      moduleHeads().join(" | ") === "Lesson 1" && !(thisModule() && must(thisModule(), "the block").querySelector("input")),
      moduleHeads().join(" | "));
    await openRename();
    const box2 = /** @type {any} */ (thisModule() && must(thisModule(), "the block").querySelector("input"));
    if (box2) {
      const setter = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the setter").set;
      must(setter, "the setter").call(box2, "Lesson 1 renamed");
      box2.dispatchEvent(new w.Event("input", { bubbles: true }));
    }
    await sleep(100);
    click(buttonNamed(/^Save$/));
    await sleep(600);
    check("and Save renames the deck, the bar showing the new name",
      moduleHeads().join(" | ") === "Lesson 1 renamed" && !(thisModule() && must(thisModule(), "the block").querySelector("input")) &&
        JSON.stringify(renamedDecks[renamedDecks.length - 1]) === JSON.stringify({ deckId: "d1", title: "Lesson 1 renamed" }),
      moduleHeads().join(" | "));
    /* Put back, since the walk below looks for Lesson 1 by name. */
    await openRename();
    const box3 = /** @type {any} */ (thisModule() && must(thisModule(), "the block").querySelector("input"));
    if (box3) {
      const setter = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the setter").set;
      must(setter, "the setter").call(box3, "Lesson 1");
      box3.dispatchEvent(new w.Event("input", { bubbles: true }));
    }
    await sleep(100);
    click(buttonNamed(/^Save$/));
    await sleep(600);
    check("and renamed back, it reads Lesson 1 again", moduleHeads().join(" | ") === "Lesson 1", moduleHeads().join(" | "));
  }

  /* Two views, in turn (0.714): the grid, and a table of five columns. */
  const sizeBtn = () => one(".at-listline .at-viewbtn", null);
  const viewIcon = () => {
    const p = one(".at-viewbtn path", null);
    return p ? p.getAttribute("d") || "" : "";
  };
  check("the list starts as a grid of tiles", !!one(".at-cardgrid .at-minicard", null) && !one(".at-cardtable", null));
  /* A tile is the card and its three dots: Edit and Remove are in them,
     not two buttons on every tile (0.714). */
  {
    const tile = one(".at-cardgrid .at-minicard", null);
    const acts = tile ? [...tile.querySelectorAll("button")].map((b) => b.getAttribute("aria-label") || "") : [];
    check("a tile carries three dots, and no Edit or Remove of its own",
      acts.includes("More for this card") && !acts.includes("Edit") && !acts.some((a) => /^Remove/.test(a)),
      acts.join(" | ") || "(no tile)");
    /* In the tile's top corner, not along its foot (0.717). */
    check("and the dots are in the tile's corner",
      !!tile && !!tile.querySelector(".at-minicorner .at-morebtn") && !tile.querySelector(".at-miniacts"));
    check("and no date", !!tile && !/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) \d/.test(tile.textContent || ""),
      tile ? (tile.textContent || "").slice(0, 80) : "(no tile)");
  }
  const smallIcon = viewIcon();
  click(sizeBtn());
  await sleep(200);
  check("pressing the view button draws the table", !!one(".at-cardtable", null) && !one(".at-cardgrid .at-minicard", null));
  check("and the button now offers the grid",
    /^View: Table — press for grid$/.test(sizeName()), sizeName());
  check("and its icon changes with the view", !!viewIcon() && viewIcon() !== smallIcon, viewIcon().slice(0, 20));
  /* Kept on the device, and per list: the deck's view is not the Cards tab's. */
  check("the view is remembered on the device, for this list",
    localStorage.getItem("arabic-trainer-view:teacher-deck") === "table",
    String(localStorage.getItem("arabic-trainer-view:teacher-deck")));
  const heads = [...document.querySelectorAll(".at-cardtable thead th")].map((th) => (th.textContent || "").trim()).filter(Boolean);
  check("the table has five columns, status last",
    heads.join(" | ") === "Card | Meaning | Kind | Modules | Status",
    heads.join(" | ") || "(no table)");
  check("and a row per card", document.querySelectorAll(".at-cardtable tbody tr[data-card]").length > 0,
    String(document.querySelectorAll(".at-cardtable tbody tr").length));
  /* Nothing to show, no table: a heading row with no rows under it was
     left standing over the "nothing matches" line (0.581). */
  {
    const box = /** @type {any} */ (one("input.at-search", null));
    const put = (/** @type {string} */ v) => {
      if (!box) return;
      const setter = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the setter").set;
      must(setter, "the setter").call(box, v);
      box.dispatchEvent(new w.Event("input", { bubbles: true }));
    };
    put("zzqqxx-no-such-card");
    await sleep(150);
    check("a search that finds nothing leaves no empty table behind",
      !!box && !one(".at-cardtable", null),
      box ? `${document.querySelectorAll(".at-cardtable thead th").length} headings still drawn` : "(no search box)");
    put("");
    await sleep(150);
  }
  click(sizeBtn());
  await sleep(150);
  check("and it comes back round to the grid",
    !!one(".at-cardgrid .at-minicard", null) && localStorage.getItem("arabic-trainer-view:teacher-deck") === "small",
    `stored ${localStorage.getItem("arabic-trainer-view:teacher-deck")}`);

  /* ---- and what a deck holds besides cards ----
     Numbers are one document per language, so a deck takes them in parts,
     by name, from a screen of their own. */
  /* Since 0.523 the word sets (built-in cards before 0.569) are among the
     deck's cards, added with the rest and saved there and then; since
     0.732 that is on the deck's own screen. */
  check("an open deck has no Choose built-in cards button",
    !buttonNamed(/^Choose built-in cards$/), "the button is there");
  /* Selecting a card offers taking it out of this deck (0.732). */
  {
    const sheet = must([...document.querySelectorAll(".at-screen.cardform")]
      .find((el) => !!el.querySelector('[data-el="module-head"]')), "the deck's screen");
    const started = await startSelecting(sheet);
    const pick = sheet.querySelector(".at-ckbox.pick");
    click(pick);
    await sleep(200);
    await openActions();
    check("on the deck's own screen, a ticked card can be taken out of the deck",
      actionRows()[0] === "Remove from this deck",
      actionRows().join(" | ") || `(no panel: selecting ${started}, tick ${!!pick}, foot ${!!document.querySelector(".at-bulkfloat")})`);
    click(document.querySelector('.at-actionsheet [aria-label="Close"]'));
    await sleep(150);
    await stopSelecting(sheet);
  }
  /* One green + inside a module since 0.736 (the owner's choice): no
     "Add existing cards" button under the list; the + asks which. */
  check("inside a deck with cards there is no Add existing cards button in the list",
    !buttonNamed(/^Add existing cards/) && !document.querySelector(".at-addexisting"),
    "an Add existing cards button is still there");
  {
    const sheet = () => /** @type {HTMLElement} */ (document.querySelector(".at-sheet.at-addhow"));
    click(document.querySelector(".at-listbar .at-newbtn") || buttonNamed(/^New card$/));
    await sleep(250);
    const title = ((sheet() && sheet().querySelector(".at-modaltitle")) || {}).textContent || "";
    const rows = () => [...(sheet() ? sheet().querySelectorAll(".at-sheetact b") : [])].map((b) => (b.textContent || "").trim());
    check("the green + opens a panel headed with the deck's name in quotes",
      /^Add to the deck \u201c.+\u201d$/.test(title.trim()), title || "(no panel)");
    check("and it lists exactly New card, Add existing cards, Add word sets and Add several cards, each with a line saying what it does",
      rows().join(" | ") === "New card | Add existing cards | Add word sets | Add several cards" &&
        [...sheet().querySelectorAll(".at-sheetact")].every((r) => !!r.querySelector("i") && !!r.querySelector(".at-sheetactico")),
      rows().join(" | ") || "(no rows)");
    click([...sheet().querySelectorAll(".at-sheetact")][0]);
    await sleep(300);
    const editor = [...document.querySelectorAll(".at-screen")].pop();
    check("and New card there opens a new card",
      !sheet() && !!editor && /New card|card/i.test(((editor.querySelector(".at-screenhead h2") || {}).textContent || "")),
      ((editor && editor.querySelector(".at-screenhead h2")) || {}).textContent || "(no screen)");
    click([...document.querySelectorAll(".at-screen .at-back")].pop());
    await sleep(300);
    const discard = buttonNamed(/^Discard/);
    if (discard) { click(discard); await sleep(200); }
    click(document.querySelector(".at-listbar .at-newbtn") || buttonNamed(/^New card$/));
    await sleep(250);
    click([...(sheet() ? sheet().querySelectorAll(".at-sheetact") : [])].find((r) => /Add existing cards/.test(r.textContent || "")));
    await sleep(300);
    check("and Add existing cards opens the picker", !sheet(), "the panel is still open");
  }
  /* Word sets left Add existing cards in 0.808 (the owner's 1a, 2a): the
     picker starts at the cards, and the sets have a panel of their own off
     the green +, saved as each is tapped. */
  check("and Add existing cards no longer lists the word sets above the cards",
    ![...document.querySelectorAll(".at-eyebrow")].some((e) => (e.textContent || "").trim() === "Word sets"),
    [...document.querySelectorAll(".at-eyebrow")].map((e) => e.textContent).join(" | "));
  click([...document.querySelectorAll(".at-screen .at-back")].pop());
  await sleep(300);
  click(document.querySelector(".at-listbar .at-newbtn") || buttonNamed(/^New card$/));
  await sleep(250);
  click([...document.querySelectorAll(".at-sheet.at-addhow .at-sheetact")].find((r) => /Add word sets/.test(r.textContent || "")));
  await sleep(300);
  const setsSheet = () => /** @type {HTMLElement} */ (document.querySelector(".at-sheet.at-decksheet"));
  const partRow = (/** @type {RegExp} */ re) =>
    [...(setsSheet() ? setsSheet().querySelectorAll(".at-deckpick") : [])].find((r) => re.test(r.textContent || ""));
  check("and Add word sets opens a panel headed Word sets",
    !!setsSheet() && ((setsSheet().querySelector(".at-modaltitle") || {}).textContent || "").trim() === "Word sets",
    setsSheet() ? (setsSheet().querySelector(".at-modaltitle") || {}).textContent || "(no title)" : "(no panel)");
  check("which lists the parts of the numbers, with counting inside them rather than parts of its own",
    !!partRow(/Numbers · 0 to 9/) && !!partRow(/Numbers · 10 to 19/) && !partRow(/Counting things/) &&
      !!partRow(/Telling the hour/),
    [...(setsSheet() ? setsSheet().querySelectorAll(".at-deckpick") : [])].map((r) => (r.textContent || "").slice(0, 24)).join(" | ") || "(no list)");
  const partsBefore = savedParts.length;
  click(partRow(/Numbers · 0 to 9/) || null);
  await sleep(600);
  const sent = savedParts[savedParts.length - 1];
  check("and tapping a set tells the server at once which parts the deck holds",
    savedParts.length === partsBefore + 1 && !!sent && sent.deckId === "d1" && JSON.stringify(sent.parts) === JSON.stringify(["numbers:0-9"]),
    JSON.stringify(savedParts.slice(partsBefore)));
  check("and the panel stays open, the row now saying Added",
    ((partRow(/Numbers · 0 to 9/) || { getAttribute: () => "" }).getAttribute("aria-pressed")) === "true",
    (partRow(/Numbers · 0 to 9/) || { textContent: "(no row)" }).textContent || "");
  click(setsSheet() ? setsSheet().querySelector('[aria-label="Close"], .at-modalclose') : null);
  await sleep(250);

  /* Locking is set aside for now (0.523): no button for it anywhere. */
  check("a deck offers no Lock button while locks are set aside",
    ![...document.querySelectorAll("button")].some((b) => /^(Lock|Unlock)$/.test((b.textContent || "").trim())),
    "a Lock button is still there");
}

/* ---- a deck whose cards accept two spellings ----
   The bug: Start session did nothing at all. The screen rendered, the
   count of what was ready was right, and pressing the button was a no-op
   — because the press threw, and a throw inside a click handler leaves
   the page exactly as it was.

   A second accepted answer is scheduled in its own right under its own key
   ("ar2en@1"), and that key is deliberately not written to the document
   until it is answered — which is what let the change introducing it leave
   every existing document untouched. So the key exists and the state
   behind it does not, and the session builder read `.due` straight off it.

   Every walk above runs on cards that accept one spelling, which is why
   none of them saw this, and why one deployment could be dead on the one
   button that matters while another, on the same build, was fine: it is
   the material that differs, not the code.

   Mounted on its own document, at the end, so that nothing above it has to
   be re-counted to make room for a card the rest of the fixture never had. */
{
  root.unmount();
  await sleep(200);
  const before = errors.length;
  /* Two spellings for one meaning, in the convention a teacher types: the
     alternatives separated, positionally paired with their pronunciations.
     No schedule at all on either card, which is the ordinary state of a
     deck that has just arrived — and the state in which both the record
     and the key behind it are missing. */
  const twoWays = (/** @type {string} */ id, /** @type {string} */ ar, /** @type {string} */ en, /** @type {string} */ lat) =>
    ({ id, ar, en, lat, kind: "word", tags: ["Lesson 1"], created: 1, updated: Date.now() });
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {},
    settings: { language: "ar-PS" },
    account,
    items: [
      twoWays("twoways1", "سفر / رحلة", "journey", "safar / riHla"),
      twoWays("twoways2", "بيت / دار", "house", "beit / daar"),
    ],
  }));
  const host2 = document.createElement("div");
  document.body.appendChild(host2);
  const root2 = createRoot(host2);
  root2.render(React.createElement(App));
  await sleep(1500);

  const startBtn = [...host2.querySelectorAll("button")]
    .find((b) => /^Practice(?! this)/.test((b.textContent || "").trim()));
  check("a deck of two-spelling cards offers a session to start", !!startBtn && !startBtn.disabled,
    startBtn ? "the button is there but dimmed"
      : (host2.textContent || "").slice(0, 90).replace(/\s+/g, " ") || "nothing rendered");
  click(startBtn);
  await sleep(600);
  /* The whole of the report: the button did something. */
  const asked = host2.querySelector(".at-instruction");
  check("pressing Start session on them starts a session rather than doing nothing",
    !!asked, (host2.textContent || "").slice(0, 120).replace(/\s+/g, " "));
  check("and nothing threw while the session was built",
    errors.length === before, errors.slice(before, before + 2).join(" | "));
  root2.unmount();
  await sleep(200);
}

/* ---- a deck with something actually going wrong ----
   The weak-skills session, end to end: a deck of four ordinary cards, one
   of which has been missed twice running on reading it into English and is
   fine at everything else. The button should come up live rather than
   dimmed, open a session, and that session should be about that card — not
   the three the learner has never got wrong.

   On its own document at the end, for the same reason the walk above is:
   nothing here has to be counted against a fixture the rest of the file
   shares. */
{
  const before = errors.length;
  /* The history is the record with an order to it: 1 right, 0 wrong, most
     recent last. Two zeros on the end is wrong, seen again, wrong again —
     which is what the app calls a gap rather than a slip. */
  const missedTwice = {
    phase: "review", step: 0, ease: 2.0, interval: 1, due: Date.now() - 86400000,
    reps: 4, lapses: 1, right: 2, wrong: 2, skips: 0, near: 0, hints: 0,
    hist: [1, 1, 0, 0], updated: Date.now(),
  };
  const plain = (/** @type {string} */ id, /** @type {string} */ ar, /** @type {string} */ en, /** @type {string} */ lat, /** @type {any} */ s) =>
    ({ id, ar, en, lat, kind: "word", tags: ["Lesson 1"], created: 1, updated: Date.now(), ...(s ? { s } : null) });
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: { "2026-01-05": 4 }, /* a day of practice before today: the dumbbell is there (0.667) */
    settings: { language: "ar-PS" },
    account,
    items: [
      plain("weak1", "كِتاب", "book", "kitaab", { ar2en: missedTwice }),
      plain("fine1", "قَلَم", "pen", "qalam", null),
      plain("fine2", "بَيت", "house", "beit", null),
      plain("fine3", "باب", "door", "baab", null),
    ],
  }));
  /* Mounted offline, which is the only way to hold the deck still: a
     signed-in device pulls its courses down over what was seeded, and the
     cards the rest of this file has been answering arrive carrying the
     histories those answers wrote. The count is the point of the walk, so
     the deck has to be the four cards written above and no others. */
  const online = Object.getOwnPropertyDescriptor(w.navigator, "onLine");
  Object.defineProperty(w.navigator, "onLine", { value: false, configurable: true });
  const host3 = document.createElement("div");
  document.body.appendChild(host3);
  const root3 = createRoot(host3);
  root3.render(React.createElement(App));
  await sleep(1500);

  await toTraining(host3);
  const weakBtn = /** @type {HTMLButtonElement | null} */ (
    document.querySelector('.at-screen.training .at-trainchoice[aria-label="Weak spots"]'));
  check("a card missed twice running lights the weak-spots button",
    !!weakBtn && weakBtn.getAttribute("aria-disabled") !== "true",
    weakBtn ? "the button is there but dimmed"
      : (host3.textContent || "").slice(0, 90).replace(/\s+/g, " ") || "nothing rendered");
  check("and says nothing about how much is slipping, now that there is something to fix",
    !!weakBtn && !/slipping/.test((weakBtn.textContent || "").replace(/\s+/g, " ")),
    weakBtn ? (weakBtn.textContent || "").replace(/\s+/g, " ") : "no button");

  click(weakBtn);
  await sleep(600);
  const asked = host3.querySelector(".at-instruction");
  check("pressing it opens a session", !!asked,
    (host3.textContent || "").slice(0, 120).replace(/\s+/g, " "));
  /* And the session is about the word that is going wrong. The three cards
     this learner has never missed are not in it, which is the whole of
     what the button promises. */
  const prompt = host3.querySelector('[data-el="question-prompt-text"]');
  check("and it asks the card that is going wrong, not the ones that are fine",
    !!prompt && /كِتاب/.test(prompt.textContent || ""),
    prompt ? (prompt.textContent || "").trim() : (host3.textContent || "").slice(0, 120).replace(/\s+/g, " "));
  check("and nothing threw while the weak session was built",
    errors.length === before, errors.slice(before, before + 2).join(" | "));
  if (online) Object.defineProperty(w.navigator, "onLine", online);
  /* Taken down like every other app this file mounts. Left up, it sat in
     its session for the rest of the run, answering every focus, every
     return to the page and every sync timer it had — and a sync sends
     under whichever token the device's sync settings hold, so it went on
     pushing this document over whatever the walks below had put there. */
  root3.unmount();
  host3.remove();
}

/* ---- the number system's own screen ----

   Driven directly rather than through the teaching space, which this
   harness does not mount: it is a plain component over a document, which
   is most of why it is one.

   What is worth checking is the loop the screen exists for. A word typed
   into a box changes what a student would be asked, on the same line, at
   once — the preview is the composer and not a second idea of it — and a
   line that is wrong can be tapped and written out by hand. Everything
   else on that screen is a list of boxes. */
{
  const { NumberSystemEditor } = await import(path.join(out, "number-system-editor.js"));
  const { SnackbarProvider } = await import(path.join(out, "shared.js"));
  /** Every message the screen put up, in order (0.736). */
  const snacks = /** @type {string[]} */ ([]);
  const { LANGUAGES } = await import(path.resolve("src/languages.ts"));
  const { emptyNumberSystem, emptyTimeSystem, readNumberSystem } = await import(path.resolve("src/numbers/schema.ts"));

  const host = document.createElement("div");
  document.body.appendChild(host);
  const editorRoot = createRoot(host);
  /** What the screen handed back, every time Save was pressed. */
  const saves = /** @type {{ kind: string, sys: any }[]} */ ([]);
  /** Whether the next save fails, as one does with no connection. */
  let refuseSave = false;
  const system = emptyNumberSystem("n1", "lena", "ar-PS", Date.now(), 1);

  /* The decks in the language, as the teaching space hands them over, and
     what was asked of them: a part ticked on its own screen is the same
     setting a deck's own screen writes. */
  const moduleCalls = /** @type {[string, string, boolean][]} */ ([]);
  const modules = [
    { id: "d1", title: "Lesson 1", parts: [] },
    { id: "d2", title: "Lesson 2", parts: ["numbers:0-10"] },
    { id: "d3", title: "Old lesson", parts: [], locked: true },
  ];
  /* And one noun card, which is what a counting part counts — no list of
     nouns is written on this screen any more. Its words are the golden
     system's, so this file holds none. */
  const { readFileSync: readGoldenNouns } = await import("node:fs");
  const goldNoun = JSON.parse(readGoldenNouns(path.resolve("tests/golden/ar-PS.numbers.json"), "utf8")).system.nouns[0];
  const nounCards = [{
    id: "c-book", lang: "ar-PS", category: "noun",
    forms: [
      { ar: goldNoun.sg, en: "book", lat: "", number: "singular", gender: "masculine" },
      { ar: goldNoun.pl, en: "books", lat: "", number: "plural", gender: "masculine" },
    ],
  }];

  /* As the space draws it: a clock nobody has saved is made afresh on
     every draw, new stamps and all — which once made the screen call it
     changed after any save of the numbers. */
  const draw = (/** @type {any} */ numbers) =>
    editorRoot.render(
      React.createElement(SnackbarProvider, { show: (/** @type {string} */ m) => { snacks.push(m); } }, React.createElement(NumberSystemEditor, {
        lang: LANGUAGES["ar-PS"],
        numbers,
        times: emptyTimeSystem("", "lena", "ar-PS", numbers.id, Date.now(), 1),
        cards: nounCards,
        modules,
        onModulePart: (/** @type {string} */ moduleId, /** @type {string} */ rangeId, /** @type {boolean} */ on) => {
          moduleCalls.push([moduleId, rangeId, on]);
        },
        /* As the server does: what is stored is what its reader makes of
           the save — a word trimmed, an emptied box gone — and comes back a
           revision on, which the screen takes as what is saved. */
        onSave: (/** @type {string} */ kind, /** @type {any} */ sys) => {
          if (refuseSave) return undefined;
          const stored = { ...readNumberSystem(sys), rev: (sys.rev || 0) + 1, updated: Date.now() };
          saves.push({ kind, sys: stored });
          draw(stored);
          return stored;
        },
        onClose() {},
      })),
    );

  /* A screen is drawn at the app's root rather than where it was written:
     it portals out, so that it stays inside the theme and outside whatever
     layer the space that opened it sits in. So the boxes are never under
     the div this mounted into, and looking there would find an empty
     screen that is in fact drawn and working.

     Named, because this walk steps through several of them: the parts, one
     part, the screen one number is written out on, and the one a number is
     checked on. Asking for "the screen" would find whichever was drawn
     first and quietly pass while the wrong one was up. */
  const screenNamed = (/** @type {string} */ name) =>
    document.querySelector(`.at-screen[aria-label="${name}"]`);
  const panel = () => [...document.querySelectorAll(".at-screen")].find((sc) => /^Numbers · /.test(sc.getAttribute("aria-label") || "")) || host;
  /* Whichever of them is up. The last one in the document, because a
     portal appends: earlier blocks of this walk left their own screens
     mounted, and asking for the first would find a teaching screen from
     half an hour ago and quietly agree with everything asked of it. */
  const up = () => {
    const all = [...document.querySelectorAll(".at-screen")];
    return all[all.length - 1] || host;
  };
  const boxNamed = (/** @type {string} */ name) =>
    [...up().querySelectorAll("input")].find((i) => i.getAttribute("aria-label") === name);
  const buttonIn = (/** @type {RegExp} */ re) =>
    [...up().querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim()));
  const tileNamed = (/** @type {string} */ name) =>
    [...up().querySelectorAll(".at-deckcard")].find((t) => (t.querySelector(".at-decktitle") || {}).textContent === name);
  const typeIn = (/** @type {any} */ box, /** @type {string} */ text) => {
    const setValue = must(
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
      "the input's value descriptor"
    ).set;
    must(setValue, "the input's value setter").call(box, text);
    box.dispatchEvent(new w.Event("input", { bubbles: true }));
  };
  const goBack = async () => {
    click(buttonIn(/^Back$/) || (up().querySelector && up().querySelector(".at-back")));
    await sleep(250);
  };

  draw(system);
  await sleep(200);
  const tiles = [...panel().querySelectorAll(".at-numparts .at-deckcard")];
  check("the number system's editor opens on its parts, one button each",
    tiles.length >= 8 && !!tileNamed("0 to 9") && !!tileNamed("10 to 19") &&
      !!tileNamed("20 to 99") && !!tileNamed("Thousands and millions") &&
      !!tileNamed("A billion and over"),
    tiles.map((t) => (t.textContent || "").trim()).join(" | "));
  /* Since 0.736 (the owner's choice) the screen opens on what students can
     do now, as a headline with no box, and the parts are named by their
     range alone, under no heading of their own. */
  const heroText = (/** @type {string} */ sel) => ((panel().querySelector(`.at-numhero ${sel}`) || {}).textContent || "").trim();
  check("an empty set's headline says how many words to write to begin, with the instruction under it",
    /^Write \d+ words to begin$/.test(heroText(".at-numherotitle")) &&
      /builds every number from a few words/.test(heroText(".at-numherosub")) &&
      !panel().querySelector(".at-numhero .at-numherotitle")?.closest("button"),
    `${heroText(".at-numherotitle")} · ${heroText(".at-numherosub")}`);
  check("and a step for each of the six parts",
    panel().querySelectorAll(".at-numsteps > i").length === 6,
    `${panel().querySelectorAll(".at-numsteps > i").length} steps`);
  check("and no step is on", panel().querySelectorAll(".at-numsteps > i.on").length === 0);
  check("there is no heading Parts, and no part's name starts with Numbers",
    ![...panel().querySelectorAll(".at-eyebrow")].some((e) => (e.textContent || "").trim() === "Parts") &&
      !tiles.some((t) => /^Numbers/.test(((t.querySelector(".at-decktitle") || {}).textContent || "").trim())),
    tiles.map((t) => ((t.querySelector(".at-decktitle") || {}).textContent || "").trim()).join(" | "));
  check("the note that any teacher can edit it is not at the top",
    !panel().querySelector(".at-screenbody > .at-hint:first-child, .at-screeninner > .at-hint:first-child"));
  check("a part under way shows a thin bar of how much is written",
    !!(/** @type {any} */ (tileNamed("0 to 9") || {}).querySelector?.(".at-numbar > i")),
    (/** @type {any} */ (tileNamed("0 to 9") || {}).innerHTML || "").slice(0, 200));
  /* One plain line each since 0.732 (the owner's 7a): how many words are
     still to write, or which part is needed first. */
  check("the screen is named for the numbers and the language",
    /^Numbers · .*Arabic/.test((panel().getAttribute && panel().getAttribute("aria-label")) || ""),
    (panel().getAttribute && panel().getAttribute("aria-label")) || "(no screen)");
  check("and each part says in a line how many of its words are still to write",
    /^\d+ words? still to write$/.test((/** @type {any} */ (tileNamed("0 to 9") || {}).querySelector?.(".at-numstate") || {}).textContent || ""),
    (/** @type {any} */ (tileNamed("0 to 9") || {}).textContent || "").trim());
  check("or which part it needs first, drawn fainter",
    /^Needs 0 to 9 first$/.test((/** @type {any} */ (tileNamed("20 to 99") || {}).querySelector?.(".at-numstate") || {}).textContent || "") &&
      !!/** @type {any} */ (tileNamed("20 to 99") || {}).closest?.(".at-numwait") && !/** @type {any} */ (tileNamed("0 to 9") || {}).closest?.(".at-numwait"),
    (/** @type {any} */ (tileNamed("20 to 99") || {}).textContent || "").trim());
  check("and the first part to write is marked Start here, and no other",
    (/** @type {any} */ (tileNamed("0 to 9") || {}).querySelector?.(".at-statusbadge") || {}).textContent === "Start here" &&
      panel().querySelectorAll(".at-numparts .at-statusbadge").length === 1,
    [...panel().querySelectorAll(".at-numparts .at-statusbadge")].map((b) => ((b.closest(".at-deckcard") || {}).textContent || "").slice(0, 30)).join(" | ") || "(no badge)");
  check("there are no counting parts, and no counting line on a part not yet ready",
    !tiles.some((t) => /Counting things/.test(t.textContent || "")) &&
      !/Counting:/.test(/** @type {any} */ (tileNamed("0 to 9") || {}).textContent || ""),
    (/** @type {any} */ (tileNamed("0 to 9") || {}).textContent || "").trim());
  check("the foot is headed Fix a number",
    [...panel().querySelectorAll(".at-eyebrow")].some((e) => (e.textContent || "").trim() === "Fix a number"),
    [...panel().querySelectorAll(".at-eyebrow")].map((e) => e.textContent).join(" | "));
  /* With zero to nine written, Start here moves on to the next part. */
  {
    const { readFileSync: readGoldenDigits } = await import("node:fs");
    const gold = JSON.parse(readGoldenDigits(path.resolve("tests/golden/ar-PS.numbers.json"), "utf8")).system;
    const digits = Object.fromEntries(Object.entries(gold.lexemes).filter(([k]) => /^unit\.\d$/.test(k)));
    /* Drawn afresh: the screen keeps its own draft of what it was opened on. */
    editorRoot.render(React.createElement("div"));
    await sleep(50);
    draw({ ...system, lexemes: { ...system.lexemes, ...digits } });
    await sleep(250);
    const zero = /** @type {any} */ (tileNamed("0 to 9") || {});
    const oneSaid = String((digits["unit.1"] || { forms: {} }).forms.standalone || (digits["unit.1"] || { forms: {} }).forms.m || "");
    check("with zero to nine written, that part has a tick and its first numbers as the app says them, and Start here moves on",
      !!zero.querySelector?.(".at-numtick") && !!oneSaid &&
        ((zero.querySelector?.(".at-numsample1") || {}).textContent || "").includes(oneSaid) &&
        /…$/.test((zero.querySelector?.(".at-numsample1") || {}).textContent || "") &&
        !zero.querySelector?.(".at-statusbadge") &&
        (/** @type {any} */ (tileNamed("10 to 19") || {}).querySelector?.(".at-statusbadge") || {}).textContent === "Start here" &&
        panel().querySelectorAll(".at-numparts .at-statusbadge").length === 1,
      [...panel().querySelectorAll(".at-numparts .at-deckcard")].slice(0, 3).map((t) => (t.textContent || "").trim()).join(" | "));
    check("and it keeps the ordinary tile, not the chosen look",
      !!zero.closest?.(".at-numdone") && !zero.classList?.contains("on") && !zero.querySelector?.(".at-numbar"),
      zero.className || "(no tile)");
    check("and the headline says how far students can count, with how many parts are ready and what is next",
      heroText(".at-numherotitle") === "Students can count to 9" &&
        heroText(".at-numherosub") === "1 of 6 parts ready. Next: 10 to 19." &&
        panel().querySelectorAll(".at-numsteps > i.on").length === 1,
      `${heroText(".at-numherotitle")} · ${heroText(".at-numherosub")}`);
    check("and nothing there is marked Just finished, since it was not saved here",
      !panel().querySelector(".at-numjust") && ![...panel().querySelectorAll(".at-statusbadge")].some((b) => /Just finished/.test(b.textContent || "")));
    editorRoot.render(React.createElement("div"));
    await sleep(50);
    draw(system);
    await sleep(250);
  }
  check("with no boxes on the main screen any more",
    panel().querySelectorAll(".at-numrow, .at-numtile").length === 0,
    `${panel().querySelectorAll(".at-numrow, .at-numtile").length} boxes`);
  check("and the things-to-count list gone",
    !/Things to count/.test(panel().textContent || ""));
  check("the clock and the corrections are screens of their own, opened from here",
    !!tileNamed("Telling the time") && !!tileNamed("Correct how a number is said"));
  check("and nothing on the main screen is edited, so it has no Save and no Publish",
    !buttonIn(/Save/) && !buttonIn(/Publish/) && !/What a student will be asked/.test(panel().textContent || ""),
    [...up().querySelectorAll("button")].map((b) => (b.textContent || "").trim()).filter(Boolean).join(" | "));

  /* One part opens on a screen of its own, with the words it is the first
     to need. */
  click(tileNamed("0 to 9"));
  await sleep(250);
  check("a part opens on a screen of its own",
    !!screenNamed("Numbers · 0 to 9"),
    ((up().getAttribute && up().getAttribute("aria-label")) || "(no screen)"));
  check("which holds the boxes for zero to nine and none of the teens or tens",
    up().querySelectorAll(".at-numtile").length + up().querySelectorAll(".at-numrow.at-numpair").length === 10 &&
      !boxNamed("10, counting") && !boxNamed("40, counting"),
    `${up().querySelectorAll(".at-numtile").length} panels, ${up().querySelectorAll(".at-numrow.at-numpair").length} rows`);
  /* Since 0.736 (the owner's choice) a number with two boxes is a row:
     its figure, then its two boxes side by side under column headings. A
     number with one box (0) or three (1 and 2) keeps a panel of its own. */
  const tileOf = (/** @type {string} */ n) =>
    [...up().querySelectorAll(".at-numtile")].find((t) => ((t.querySelector(".at-numhead > span") || {}).textContent || "") === n) ||
    [...up().querySelectorAll(".at-numrow.at-numpair")].find((t) => ((t.querySelector(".at-numrowfig > span") || {}).textContent || "") === n);
  check("0, 1 and 2 are panels headed by the number, holding their own boxes, each box labelled",
    ["0", "1", "2"].every((n) => { const t = tileOf(n); return !!t && t.classList.contains("at-numtile") && t.classList.contains("at-part") && !!t.querySelector(".at-groupline"); }) &&
      (/** @type {any} */ (tileOf("0"))).querySelectorAll(".at-numcell > .at-label").length === 1 &&
      (/** @type {any} */ (tileOf("1"))).querySelectorAll('.at-numcell input').length >= 3,
    [...up().querySelectorAll(".at-numtile .at-numhead")].map((h) => (h.textContent || "").trim()).join(" | "));
  check("3 is one row with its two boxes side by side under two column headings",
    !!tileOf("3") && (/** @type {any} */ (tileOf("3"))).classList.contains("at-numrow") &&
      !!(/** @type {any} */ (tileOf("3"))).querySelector('input[aria-label="3, counting"]') &&
      !!(/** @type {any} */ (tileOf("3"))).querySelector('input[aria-label="3, before a noun"]') &&
      [...up().querySelectorAll(".at-numrowhead .at-label")].map((l) => (l.textContent || "").trim()).join(" | ") === "counting | before a noun",
    [...up().querySelectorAll(".at-numrowhead .at-label")].map((l) => (l.textContent || "").trim()).join(" | ") || "(no headings)");
  {
    const shared = "The counting form, and the form that goes before a noun";
    const hints = [...up().querySelectorAll(".at-numhint")].filter((h) => (h.textContent || "").includes(shared));
    check("the explanation shared by 3 to 9 is said once, above them",
      hints.length === 1 && !hints[0].closest(".at-numrow, .at-numtile"),
      `${hints.length} times`);
  }

  const sevenBox = boxNamed("7, counting");
  check("and every box is named by the number it is and the face of it",
    !!sevenBox,
    [...up().querySelectorAll("input")].slice(0, 4)
      .map((i) => i.getAttribute("aria-label")).join(" | "));
  /* With a space after it, as a phone's keyboard leaves one: the server
     keeps the word without it, and the screen must still agree that what
     it saved is what it has. */
  if (sevenBox) {
    typeIn(sevenBox, "sab3a ");
    await sleep(200);
  }

  /* One word typed into a box, and the line for that number says it. The
     preview is the composer itself, so there is nothing here that could be
     right while what a student meets is wrong. */
  const rows = [...up().querySelectorAll(".at-numsamplerow")];
  const seven = rows.find((r) => (r.querySelector(".at-numfig") || {}).textContent === "7");
  check("a word typed into a box is what the part's own list says for that number",
    !!seven && /sab3a/.test(seven.textContent || ""),
    seven ? (seven.textContent || "").trim() : `${rows.length} preview rows`);
  const partRows = [...up().querySelectorAll(".at-numsamplerow[data-part]")];
  check("a number it cannot say in full yet says so on the line",
    partRows.length > 5 && /not yet/.test((partRows[0] || {}).textContent || ""),
    `${partRows.length} of ${rows.length} marked · ${((partRows[0] || {}).textContent || "").trim()}`);
  check("and the one it can say is not marked",
    !!seven && !seven.hasAttribute("data-part"),
    seven ? (seven.textContent || "").trim() : "(no row)");

  /* And a filled box asks how it sounds, on the same condition the Record
     button appears on: there is a word here to say. */
  const sevenLat = boxNamed("Transliteration for 7, counting");
  check("a box with a word in it asks how the word sounds",
    !!sevenLat,
    [...up().querySelectorAll("input")].map((i) => i.getAttribute("aria-label"))
      .filter((l) => l && /Transliteration/.test(l)).slice(0, 3).join(" | ") || "(none asked)");
  check("and an empty box is not asked, because there is nothing to sound like",
    !boxNamed("Transliteration for 8, counting"));
  check("in a row, how it sounds and Record sit under the box typed into, in its column",
    !!sevenLat && !!sevenLat.closest(".at-numrow.at-numpair .at-numcell") &&
      !!(/** @type {any} */ (sevenLat.closest(".at-numcell"))).querySelector('input[aria-label="7, counting"]') &&
      [...(/** @type {any} */ (sevenLat.closest(".at-numcell"))).querySelectorAll("button")].some((b) => /^Record/.test((b.textContent || "").trim())),
    sevenLat ? "(not in the box's column)" : "(no transliteration box)");
  if (sevenLat) {
    typeIn(sevenLat, "sabʕa");
    await sleep(200);
  }

  /* Under the boxes, examples of the number counting things: read only,
     made of the words typed and the noun card. Seven has a box for its
     word before a noun, so nothing shows until that box is filled — and
     nothing under a number with no word yet, since there is nothing to
     count with. */
  /* A panel holds its examples; a row has them under it, full width. */
  const counts = (/** @type {string} */ n) => {
    const t = tileOf(n);
    if (!t) return "";
    if (t.classList.contains("at-numtile")) return (t.querySelector(".at-numcount") || {}).textContent || "";
    const after = t.nextElementSibling;
    return after && after.classList.contains("at-numcount") ? after.textContent || "" : "";
  };
  check("no example under a number until its word before a noun is typed",
    !counts("7"), counts("7"));
  const sevenBefore = boxNamed("7, before a noun");
  if (sevenBefore) {
    typeIn(sevenBefore, "sab3at");
    await sleep(200);
  }
  check("then under its boxes are examples of counting things, read only",
    !!sevenBefore && /Examples of counting things/.test(counts("7")) && /sab3at/.test(counts("7")) && /7 books/.test(counts("7")) &&
      !(/** @type {any} */ (tileOf("7"))).querySelector(".at-numcount input") &&
      !((/** @type {any} */ (tileOf("7"))).nextElementSibling || { querySelector: () => null }).querySelector("input"),
    counts("7") || "(nothing under seven)");
  check("and nothing under a number with no word to count with",
    !counts("8"), counts("8"));

  /* The decks that hold the part, first on its screen and chosen the way a
     card's decks are: the decks it is in as pills, and a sheet to add it
     to another. The same setting as a deck's own screen, so a pick here is
     a call the space saves straight away. */
  const heads = [...up().querySelectorAll(".at-formhead .at-formnum")].map((h) => h.textContent);
  check("the part's sections are headed as a card's are, decks first",
    up().classList.contains("cardform") && heads[0] === "Modules" && heads.includes("Words"),
    heads.join(" | "));
  const pills = [...up().querySelectorAll(".at-deckpill .nm")].map((p) => p.textContent);
  check("the decks that hold the part are pills",
    JSON.stringify(pills) === JSON.stringify(["Lesson 2"]),
    pills.join(" | ") || "(no pills)");
  click(up().querySelector(".at-deckadd"));
  await sleep(200);
  const pick = (/** @type {string} */ title) =>
    [...document.querySelectorAll(".at-deckpick")].find((r) => (r.textContent || "").includes(title));
  check("and another is added from the same sheet a card uses",
    !!pick("Lesson 1") && !!pick("Lesson 2") && (/** @type {any} */ (must(pick("Old lesson"), "Old lesson"))).disabled,
    [...document.querySelectorAll(".at-deckpick")].map((r) => (r.textContent || "").trim()).join(" | ") || "(no sheet)");
  click(must(pick("Lesson 1"), "Lesson 1"));
  await sleep(150);
  check("picking a deck asks for the part to be put in it",
    JSON.stringify(moduleCalls[moduleCalls.length - 1]) === JSON.stringify(["d1", "numbers:0-9", true]),
    JSON.stringify(moduleCalls));
  const shut = document.querySelector('.at-sheet[aria-label="Modules"] .at-iconbtn, .at-sheet[aria-label="Modules"] button[aria-label="Close"]');
  click(shut);
  await sleep(150);

  /* And the blanks it fills: two fixed tags, said the way a card's
     default tags are, and nothing to type. */
  const tags = [...up().querySelectorAll(".at-tagchips .at-tagchip")].map((t) => t.textContent);
  check("the part shows the tags it fills blanks under, as a card shows its default tags, counting's too",
    JSON.stringify(tags) === JSON.stringify(["0-9", "number", "count-0-9", "count"]) &&
      /Use in sentences/.test(up().textContent || ""),
    tags.join(" | ") || "(no tags)");
  check("and they cannot be changed", !boxNamed("A blank this part fills") && !buttonIn(/^Add$/));

  /* A line that is wrong is tapped, and that is a screen of its own rather
     than a block unfolding under the list. */
  click(seven);
  await sleep(250);
  check("tapping a line opens a screen for writing that number out",
    !!screenNamed("7, written out"),
    ((up().getAttribute && up().getAttribute("aria-label")) || "(no screen)"));
  check("which says what the app makes of it by itself, to be corrected against",
    /What the app says now/.test(up().textContent || "") && /sab3a/.test(up().textContent || ""),
    (up().textContent || "").slice(0, 160).replace(/\s+/g, " "));

  const outBox = boxNamed("7 in Palestinian Arabic");
  check("and a box to write what it should say", !!outBox);
  if (outBox) {
    typeIn(outBox, "sabʕa-wahde");
    await sleep(200);
  }
  check("which asks how that sounds too, once there is something to sound like",
    !!boxNamed("Transliteration for 7"));

  const keep = buttonIn(/^Keep it$/);
  check("and the top bar keeps it", !!keep && !!keep.closest(".at-screenhead"));
  if (keep) {
    click(keep);
    await sleep(250);
    check("which goes back to the part, with it filed among the numbers you wrote out",
      !!screenNamed("Numbers · 0 to 9") && /Numbers you wrote out/.test(up().textContent || ""),
      (up().textContent || "").slice(0, 200).replace(/\s+/g, " "));
  }

  /* Leaving with something unsaved is asked, not carried back to a screen
     with no Save on it. Cancel stays. */
  await goBack();
  const asked = [...document.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Don't save");
  check("leaving a part with unsaved changes asks whether to save them",
    !!asked && /Save your changes/.test(document.body.textContent || ""));
  const cancel = [...document.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Cancel");
  click(cancel);
  await sleep(200);
  check("and cancelling stays on the part", !!screenNamed("Numbers · 0 to 9"));

  const save = buttonIn(/^Save$/);
  check("the part's Save is in the top bar", !!save && !!save.closest(".at-screenhead"));
  if (save) {
    click(save);
    await sleep(250);
    const saved = saves[saves.length - 1];
    check("saving hands back a number system", !!saved && saved.kind === "numbers",
      saved ? saved.kind : "nothing saved");
    check("with the word that was typed, how it sounds, and the line that was written out",
      !!saved &&
        ((saved.sys.lexemes["unit.7"] || { forms: {} }).forms.standalone === "sab3a") &&
        ((saved.sys.lexemes["unit.7"] || { lat: {} }).lat || {}).standalone === "sabʕa" &&
        (saved.sys.overrides["7"] || {}).text === "sabʕa-wahde",
      saved
        ? `${JSON.stringify(saved.sys.lexemes["unit.7"])} · ${JSON.stringify(saved.sys.overrides)}`
        : "nothing saved");
    check("and no list of nouns",
      !!saved && saved.sys.nouns.length === 0,
      saved ? `${saved.sys.nouns.length} nouns` : "nothing saved");
  }

  /* Saved, so going back asks nothing. */
  check("once saved, there is nothing left to save",
    !!buttonIn(/^Save$/) && isOff(buttonIn(/^Save$/)));
  await goBack();
  check("once saved, going back asks nothing", panel() !== host && !/Save your changes/.test(document.body.textContent || ""));
  check("and the main screen does not say anything is unsaved",
    !/not saved/.test(panel().textContent || ""),
    (panel().textContent || "").slice(0, 200).replace(/\s+/g, " "));
  /* Counting is a section of each part: the noun cards it counts, and
     what the rest are missing — here a pair form, which two needs. */
  click(tileNamed("0 to 9"));
  await sleep(250);
  const countingBlock = [...up().querySelectorAll(".at-formblock")]
    .find((b) => ((b.querySelector(".at-formnum") || {}).textContent || "") === "Counting things");
  check("a part counts the teacher's noun cards in a section of its own",
    !!countingBlock && /book/.test(countingBlock.textContent || ""),
    [...up().querySelectorAll(".at-formhead .at-formnum")].map((h) => h.textContent).join(" | "));
  check("and says which noun has no pair form, which two needs",
    !!countingBlock && /no pair form/.test(countingBlock.textContent || ""),
    ((countingBlock || {}).textContent || "").slice(0, 300).replace(/\s+/g, " "));
  await goBack();

  /* The word between a number's pieces is not a number, and is on a
     screen of its own beside the parts rather than among the tens. */
  click(tileNamed("20 to 99"));
  await sleep(250);
  check("the part that first needs the connecting word does not hold its box",
    !!screenNamed("Numbers · 20 to 99") && !!boxNamed("40, counting") && !boxNamed("and, counting"),
    [...up().querySelectorAll("input")].map((i) => i.getAttribute("aria-label")).slice(0, 12).join(" | "));
  await goBack();
  check("the main screen offers the connecting words as a screen of their own",
    !!tileNamed("Connecting words") && /Not written yet/.test((tileNamed("Connecting words") || {}).textContent || ""),
    ((tileNamed("Connecting words") || {}).textContent || "(no tile)").trim());
  click(tileNamed("Connecting words"));
  await sleep(250);
  check("which holds the box for and, and nothing else",
    !!screenNamed("Connecting words") && up().querySelectorAll(".at-numtile").length === 1 && !!boxNamed("and, counting"),
    `${up().querySelectorAll(".at-numtile").length} panels`);
  check("with numbers under it that use the word",
    [...up().querySelectorAll(".at-numsamplerow .at-numfig")].some((f) => f.textContent === "21"));
  await goBack();

  /* And the last screen: type a number, see it said. */
  click(buttonIn(/^Check a number$/));
  await sleep(250);
  check("there is a screen for checking a number",
    !!screenNamed("Check a number"),
    ((up().getAttribute && up().getAttribute("aria-label")) || "(no screen)"));
  const tryBox = boxNamed("A number to try, in Arabic numerals");
  check("with one box, for Arabic numerals", !!tryBox);
  if (tryBox) {
    typeIn(tryBox, "7");
    await sleep(200);
    check("and what is typed comes back said in the words the teacher wrote",
      /sabʕa-wahde/.test(up().textContent || ""),
      (up().textContent || "").slice(0, 200).replace(/\s+/g, " "));
    typeIn(tryBox, "8");
    await sleep(200);
    check("a number it cannot say yet says what it is waiting for instead",
      /waiting on/.test(up().textContent || ""),
      (up().textContent || "").slice(0, 200).replace(/\s+/g, " "));
    typeIn(tryBox, "800,413,901");
    await sleep(200);
    check("a nine-digit number is answered for itself, not for its first seven digits",
      /800,413,901/.test(up().textContent || "") && !/8,004,139/.test(up().textContent || ""),
      (up().textContent || "").slice(0, 200).replace(/\s+/g, " "));
    typeIn(tryBox, "123,456,789,012");
    await sleep(200);
    check("and one longer than eleven digits says so, rather than answering for part of it",
      /12 digits/.test(up().textContent || "") && !/12,345,678,901/.test(up().textContent || ""),
      (up().textContent || "").slice(0, 200).replace(/\s+/g, " "));
  }
  await goBack();
  check("and coming back leaves the parts as they were",
    panel() !== host && panel().querySelectorAll(".at-numparts .at-deckcard").length >= 7);

  /* A number written out from Check a number is kept somewhere with a
     Save, not carried back to the main screen, which has none. */
  click(buttonIn(/^Check a number$/));
  await sleep(250);
  const tryAgain = boxNamed("A number to try, in Arabic numerals");
  if (tryAgain) {
    typeIn(tryAgain, "8");
    await sleep(200);
  }
  click(buttonIn(/^Write this one out yourself$/));
  await sleep(250);
  const eightBox = boxNamed("8 in Palestinian Arabic");
  if (eightBox) {
    typeIn(eightBox, "tamanye");
    await sleep(200);
  }
  click(buttonIn(/^Keep it$/));
  await sleep(250);
  check("a number written out from Check a number lands on the corrections, where its Save is",
    !!screenNamed("Correct how a number is said") && /tamanye/.test(up().textContent || "") &&
      !!buttonIn(/^Save$/) && !isOff(buttonIn(/^Save$/)),
    ((up().getAttribute && up().getAttribute("aria-label")) || "(no screen)"));
  await goBack();
  click([...document.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Don't save"));
  await sleep(250);
  check("and dropping it goes back to the main screen with nothing unsaved",
    panel() !== host && !/not saved/.test(panel().textContent || ""));

  /* A save that does not go through keeps the teacher beside its Save,
     and says so, rather than taking the change to the main screen. */
  click(tileNamed("0 to 9"));
  await sleep(250);
  const eightWord = boxNamed("8, counting");
  if (eightWord) {
    typeIn(eightWord, "tamanye");
    await sleep(200);
  }
  refuseSave = true;
  await goBack();
  click([...document.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Save" && !b.closest(".at-screenhead")));
  await sleep(250);
  check("a save on the way out that does not go through stays on the part, and says so",
    !!screenNamed("Numbers · 0 to 9") && /not saved/.test(up().textContent || "") &&
      !!buttonIn(/^Save$/) && !isOff(buttonIn(/^Save$/)),
    (up().textContent || "").slice(0, 160).replace(/\s+/g, " "));
  refuseSave = false;
  click(buttonIn(/^Save$/));
  await sleep(250);
  check("and saving again clears it", !/not saved/.test(up().textContent || ""));
  await goBack();
  check("after which going back asks nothing", panel() !== host && !/Save your changes/.test(document.body.textContent || ""));

  /* And the corrections: their own screen, with the one written out on top. */
  click(tileNamed("Correct how a number is said"));
  await sleep(250);
  check("the corrections screen lists what was written out, and a spread to find the rest",
    !!screenNamed("Correct how a number is said") && /sabʕa-wahde/.test(up().textContent || "") &&
      up().querySelectorAll(".at-numsamplerow").length > 20,
    (up().textContent || "").slice(0, 200).replace(/\s+/g, " "));
  await goBack();

  /* The moment a part becomes ready (0.736, the owner's choice): saving
     that finishes 0 to 9 says so in a message, and its tile glows and is
     marked Just finished until the teacher leaves Numbers. Drawn afresh
     on an empty set, typed in box by box, as a teacher would. */
  {
    const { readFileSync: readGoldenAll } = await import("node:fs");
    const gold = JSON.parse(readGoldenAll(path.resolve("tests/golden/ar-PS.numbers.json"), "utf8")).system;
    const FACE = /** @type {Record<string, string>} */ ({
      counting: "standalone", "with a masculine word": "m", "with a feminine word": "f",
      "before a noun": "construct.m", "before a masculine noun": "construct.m", "before a feminine noun": "construct.f",
    });
    editorRoot.render(React.createElement("div"));
    await sleep(50);
    draw(emptyNumberSystem("n2", "lena", "ar-PS", Date.now(), 1));
    await sleep(250);
    snacks.length = 0;
    click(tileNamed("0 to 9"));
    await sleep(250);
    let typed = 0;
    for (const box of [...up().querySelectorAll("input")]) {
      const m = /^(\d), (.+)$/.exec(box.getAttribute("aria-label") || "");
      if (!m) continue;
      const word = ((gold.lexemes[`unit.${m[1]}`] || { forms: {} }).forms || {})[FACE[m[2]] || ""];
      if (!word) continue;
      typeIn(box, word);
      typed += 1;
      await sleep(20);
    }
    await sleep(150);
    click(buttonIn(/^Save$/));
    await sleep(300);
    check("saving the words that finish 0 to 9 says it is ready, what students can do, and what is next",
      snacks.some((m) => m === "0 to 9 is ready. Students can now be asked these numbers. Next: 10 to 19."),
      `${typed} boxes typed · ${snacks.join(" | ") || "(no message)"}`);
    await goBack();
    const zero = /** @type {any} */ (tileNamed("0 to 9") || {});
    check("and back on the list, its tile glows and is marked Just finished, with its tick",
      !!zero.closest?.(".at-numjust") && !!zero.querySelector?.(".at-numtick") &&
        ((zero.querySelector?.(".at-statusbadge") || {}).textContent || "") === "Just finished",
      (zero.textContent || "(no tile)").trim());
    check("and Start here has moved on to 10 to 19, and the headline counts to 9",
      (/** @type {any} */ (tileNamed("10 to 19") || {}).querySelector?.(".at-statusbadge") || {}).textContent === "Start here" &&
        ((panel().querySelector(".at-numherotitle") || {}).textContent || "") === "Students can count to 9",
      ((panel().querySelector(".at-numherotitle") || {}).textContent || "(no headline)"));
    /* Leaving Numbers and coming back: no longer just finished. */
    editorRoot.render(React.createElement("div"));
    await sleep(50);
    draw(saves[saves.length - 1].sys);
    await sleep(250);
    check("and once the teacher leaves Numbers and comes back, it is no longer marked",
      !panel().querySelector(".at-numjust") && !!(/** @type {any} */ (tileNamed("0 to 9") || {}).querySelector?.(".at-numtick")) &&
        ![...panel().querySelectorAll(".at-statusbadge")].some((b) => /Just finished/.test(b.textContent || "")));
  }

  editorRoot.unmount();
  host.remove();
}

/* ---- a number, met as a question ----

   A teacher's number document reaches a learner as a pile of ordinary
   cards and a handful of skills, and a skill has no words on it at all:
   what it asks is built when the question is dealt and thrown away with
   the sitting. Every part of that has unit tests now — the words against
   a golden table, the dealing, the marking — and none of them can say
   whether a number ever reaches the screen. This does.

   On its own document at the end, like the two walks above it, so the
   counts the rest of the file asserts are left alone. */
{
  root.unmount();
  await sleep(200);
  const before = errors.length;

  const { readFileSync: readGolden } = await import("node:fs");
  const goldenNumbers = JSON.parse(readGolden(path.resolve("tests/golden/ar-PS.numbers.json"), "utf8")).system;
  const goldenTimes = JSON.parse(readGolden(path.resolve("tests/golden/ar-PS.times.json"), "utf8")).system;
  const { generate, isRangeSkill } = await import(path.resolve("src/numbers/generate.ts"));
  const { arComposer } = await import(path.resolve("src/numbers/ar-PS.ts"));
  const { arTimeComposer } = await import(path.resolve("src/numbers/ar-PS.time.ts"));

  const built = generate({
    composer: arComposer, sys: goldenNumbers, timeComposer: arTimeComposer,
    timeSys: goldenTimes, now: Date.now(),
  });
  /* The skills alone. The component words are cards like any other and
     are asked here only as themselves; what this walk is about is the
     skill, which is the thing with no words on it. */
  const rangeSkills = built.items.filter(isRangeSkill);
  check("a teacher's numbers become skills a learner can be dealt", rangeSkills.length > 0,
    `${built.items.length} items, ${rangeSkills.length} of them skills`);

  /* The systems have to reach the app as well as the skills: a skill with
     no system behind it is a question with nothing to say. They arrive
     with the material, which is where the app keeps them. */
  /* Flat, as the endpoint sends them: a number document and a clock
     document side by side, told apart by what they hold rather than by a
     label. The app pairs them up itself. */
  materialSystems = [goldenNumbers, goldenTimes];
  /* In a deck, every part of them, as a teacher would put them: numbers
     in no deck reach nobody. */
  materialModules = [{
    id: "dn", title: "Numbers deck", lang: "ar-PS", owner: "t-1", cardIds: [], cardCount: 0,
    courseId: "c1", courseLanguage: "ar-PS", courses: [{ courseId: "c1", addedAt: 1 }], version: 1,
    parts: rangeSkills.map((/** @type {any} */ it) => it.range.id),
  }];
  materialQuiet = true;
  localStorage.setItem("arabic-trainer:material", JSON.stringify({
    handle: account.handle, courses: [], decks: materialModules, systems: materialSystems,
    version: "v-numbers", at: Date.now(),
  }));
  /* The document starts empty on purpose: the cards and skills are the
     app's to build from the teacher's document, through the same fold a
     course refresh goes through. Seeding them here would test this walk's
     idea of what a system becomes rather than the app's. */
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" },
    account, items: [],
  }));
  /* And the shared copy goes with it. Every walk above has been syncing
     its own cards up under this account, and a merge is a union — so
     without this the session would be dealt from those as well, and a
     number would have to win a draw against them to be asked at all. */
  remoteDocs.clear();

  const host4 = document.createElement("div");
  document.body.appendChild(host4);
  const root4 = createRoot(host4);
  root4.render(React.createElement(App));
  await sleep(1500);

  const startNum = [...host4.querySelectorAll("button")]
    .find((b) => /^Practice(?! this)/.test((b.textContent || "").trim()));
  check("a teacher's number document is on its own enough to practise from", !!startNum && !startNum.disabled,
    !startNum ? ((host4.textContent || "").slice(0, 120).replace(/\s+/g, " ") || "nothing rendered")
      : startNum.disabled ? "the button is there but dimmed" : "live");
  click(startNum);
  await sleep(700);

  const numAsk = host4.querySelector(".at-instruction");
  check("and starting it asks about something the document taught", !!numAsk,
    (host4.textContent || "").slice(0, 160).replace(/\s+/g, " "));
  /*
   * The words come first and the ranges open behind them — a learner
   * meets the word for a quarter before being asked to tell the time — so
   * what comes up here is a component word, which is exactly as it should
   * be. What matters either way is that the question has something on it
   * to read: these cards are built rather than written, so an empty
   * prompt is the whole failure this walk exists to catch.
   */
  const numPrompt = host4.querySelector('[data-el="question-prompt"]');
  check("and what it puts up has something on it to read",
    !!numPrompt && (numPrompt.textContent || "").trim().length > 0,
    numPrompt ? `"${(numPrompt.textContent || "").trim().slice(0, 60)}"` : "no prompt at all");

  /* Answered in figures, which is what every level-one range question
     wants. Whatever is typed, the point is that it is marked and filed. */
  const numInput = host4.querySelector(".at-answerbox input");
  const numTile = host4.querySelector('[data-el="answer-choices"] .at-reply')
    || host4.querySelector(".at-answerbox .at-chips button");
  const beforeNum = schedules();
  const numPad = !!numInput && numInput.getAttribute("inputmode") === "numeric";
  const numFigures = /Arabic numerals \(123\)/.test((numAsk && numAsk.textContent) || "");
  if (numFigures) check("a question asking for Arabic numerals brings up the number pad", numPad);
  if (numInput) {
    const setter = must(
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
      "the input's value descriptor",
    ).set;
    must(setter, "the input's value setter").call(numInput, "7");
    numInput.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(50);
    click([...host4.querySelectorAll("button")].find((b) => /^Check$/.test((b.textContent || "").trim())));
  } else if (numTile) {
    click(numTile);
    await sleep(50);
    click([...host4.querySelectorAll("button")].find((b) => /^Check$/.test((b.textContent || "").trim())));
  } else {
    check("a number question offers a way to answer it", false,
      (host4.textContent || "").slice(0, 200).replace(/\s+/g, " "));
  }
  await sleep(250);
  check("a number answered is marked",
    /The answer is:|Incorrect\.|Correct!|Good job!|Nicely done!|Great!/.test(host4.textContent || ""),
    (host4.textContent || "").slice(0, 120).replace(/\s+/g, " "));
  /* Where the answer is put up — 7 was wrong — it says whether the pad
     was right to come up: figures and nothing else, or a word. */
  const numWanted = host4.querySelector('[data-el="answer-value-text"]');
  if (numInput && numWanted) {
    const wanted = (numWanted.textContent || "").trim();
    check("the number pad came up exactly where the answer is figures",
      numPad === /^\d{1,3}(?:,\d{3})*$|^\d+$/.test(wanted),
      `${wanted}: ${numPad ? "number pad" : "letters"}`);
  }

  click([...host4.querySelectorAll("button")].find((b) => /Continue|Next/.test((b.textContent || "").trim())));
  await sleep(900); // the save debounce
  const numWrote = writtenSince(beforeNum);
  check("and the answer is filed against the card the document built",
    numWrote.length > 0 && numWrote.every((k) => k.startsWith("sys:")),
    numWrote.join(" | ") || "nothing was written");

  /* On through the sitting to a number word asked for in writing — what it
     means, typed — which is the question the number pad is about. "I don't
     know" puts the answer up, and the answer says whether the pad was right
     to come up: figures and nothing else, or a word. */
  {
    const press = (/** @type {RegExp} */ name) =>
      click([...host4.querySelectorAll("button")].find((b) => name.test((b.textContent || "").trim())));
    /** @type {string[]} */
    const seen = [];
    let padWrong = "";
    for (let i = 0; i < 18; i++) {
      const box = host4.querySelector('[data-el="answer-input"]');
      if (host4.querySelector('[data-el="answer-match"]') || !host4.querySelector(".at-instruction")) break;
      const pad = !!box && box.getAttribute("inputmode") === "numeric";
      press(/^I don't know$/);
      await sleep(150);
      const wanted = ((host4.querySelector('[data-el="answer-value-text"]') || {}).textContent || "").trim();
      if (box && wanted) {
        seen.push(`${wanted}: ${pad ? "number pad" : "letters"}`);
        if (pad !== /^\d{1,3}(?:,\d{3})*$|^\d+$/.test(wanted)) padWrong = padWrong || seen[seen.length - 1];
      }
      press(/Continue|Next/);
      await sleep(250);
    }
    check("a number word's meaning brings up the number pad exactly where it is figures",
      seen.length > 0 && !padWrong, padWrong || seen.join(" | ") || "nothing typed was asked");
    check("and the walk met a meaning in figures, with the pad up",
      seen.some((s) => s.endsWith("number pad")), seen.join(" | "));
  }

  check("and nothing threw while a number was asked and answered",
    errors.length === before, errors.slice(before, before + 3).join(" | "));

  root4.unmount();
  host4.remove();

  materialSystems = [];
  materialModules = [];
  materialQuiet = false;
  await sleep(200);
}

/* ---- putting a conversation back in order ----

   The last of the exercises nothing had ever drawn on a screen. It is a
   scene's top rung — a learner who can follow a conversation is asked to
   rebuild it — and it is the one exercise whose answer is neither typed
   nor tapped from a list, so nothing else in this file exercises the
   shape of it.

   On its own document, with the scene already up its ladder, because that
   is the only state in which the ordering is dealt at all. And with the
   course quiet, as the walks after it are: the server's own lesson words
   otherwise arrive on start and, on a slow run, take the session over —
   twenty questions of somebody else's, with the scene never reached. */
{
  root.unmount();
  await sleep(200);
  materialQuiet = true;
  const before = errors.length;
  /* Answered right twice and due: the level-one reading is climbed, so
     the rung above it has opened. */
  const climbedState = {
    phase: "review", step: 0, ease: 2.5, interval: 4, due: Date.now() - 86400000,
    reps: 2, right: 2, wrong: 0, lapses: 0, skips: 0, near: 0, hints: 0,
    hist: [1, 1], updated: Date.now() - 86400000,
  };
  const turn = (/** @type {string} */ id, /** @type {string} */ ar, /** @type {string} */ en, /** @type {string} */ lat, /** @type {number} */ who) =>
    ({ id, ar, en, lat, who, recs: [], clips: [], slowClips: [], uses: [], s: { dlgwhole: { ...climbedState } } });
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" },
    account,
    items: [{
      id: "scene1", kind: "dialog", tags: ["Lesson 1"], created: 1, updated: 1, lang: "ar-PS",
      name: "At the door", speakers: ["Layla", "Karim"], you: null,
      /* And a missing word chosen back, and a sentence's meaning chosen
         either way: the scene's other rungs below the ordering. */
      /* Not due again until tomorrow, so the ordering, which is, is the
         scene's first pick rather than a draw among five (0.455). */
      forms: [{ id: "scene1", ar: "", en: "At the door", lat: "", s: Object.fromEntries(["dlgwhole", "gap2pick", "sen2en", "en2sen"]
        .map((k) => [k, { ...climbedState, due: Date.now() + 86400000 }])) }],
      lines: [
        turn("scene1-l0", "مرحبا", "hello", "marhaba", 0),
        turn("scene1-l1", "أهلا وسهلا", "welcome", "ahlan wa sahlan", 1),
        turn("scene1-l2", "كيف حالك", "how are you", "kiif haalak", 0),
      ],
    }],
  }));
  remoteDocs.clear();

  const host7 = document.createElement("div");
  document.body.appendChild(host7);
  const root7 = createRoot(host7);
  root7.render(React.createElement(App));
  await sleep(1200);

  /* The scene's own exercises are the only thing in hand, so the ordering
     is somewhere in this session — the reading of the whole conversation
     usually comes first. Walked forward one question at a time, saying "I
     don't know" to whatever is not it, which is the cheapest way past a
     question and moves the session on exactly as a learner would. */
  const here = (/** @type {RegExp} */ re) =>
    [...host7.querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim()));
  click(here(/^Practice(?! this)/));
  await sleep(500);
  let order = host7.querySelector('[data-el="answer-order"]');
  for (let asked = 0; asked < 10 && !order; asked += 1) {
    /* The reading of a whole conversation has no "I don't know" since
       0.824: "Not all of it" says the same, and moves on by itself. */
    const dunno = here(/^I don't know$/) || here(/^I don’t know$/) || here(/^Not all of it$/);
    if (!dunno) break;
    click(dunno);
    await sleep(200);
    const onward = here(/^(Continue|Next)$/);
    if (onward) click(onward);
    await sleep(onward ? 350 : 1200);
    order = host7.querySelector('[data-el="answer-order"]');
  }

  check("a scene that has been followed is asked to be put back in order", !!order,
    (host7.textContent || "").slice(0, 160).replace(/\s+/g, " "));
  if (order) {
    const lines = [...order.querySelectorAll(".at-orderline")];
    check("and every turn of it is on the screen to be placed", lines.length === 3,
      `${lines.length} turns`);
    /* Unnumbered until they are tapped: the dot is what says "not placed
       yet", and a question that arrived already numbered would be a
       question with its answer on it. */
    const numbered = lines.map((l) => (l.querySelector(".at-ordernum") || {}).textContent || "");
    check("and none of them arrives already placed",
      numbered.every((n) => n.trim() === "·"), numbered.join(" "));
    /* Tapping one places it first. */
    click(lines[0]);
    await sleep(150);
    const after = [...order.querySelectorAll(".at-orderline")]
      .map((l) => (l.querySelector(".at-ordernum") || {}).textContent || "");
    check("and tapping a turn puts it in the first place",
      after.filter((n) => n.trim() === "1").length === 1, after.join(" "));
    check("and says who says each turn",
      !!order.querySelector(".at-speaker"),
      (order.textContent || "").slice(0, 120).replace(/\s+/g, " "));
  }
  check("nothing threw while a scene was put in order", errors.length === before,
    errors.slice(before, before + 3).join(" | "));

  root7.unmount();
  host7.remove();
  await sleep(200);
  materialQuiet = false;
}

/* ---- the settings screens, and the menu that reaches them ----

   Three screens hang off the corner menu — the account, the app's
   preferences, and the guide — and no test had ever rendered any of
   them. They are where somebody changes the language they are learning,
   turns the sounds off, and closes their account, so a build that
   shipped one of them throwing would be a build that looked perfect
   until a learner opened the menu.

   On its own document, so opening and closing screens does not leave the
   walks above it looking at a different app. */
{
  root.unmount();
  await sleep(200);
  const before = errors.length;
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" },
    account,
    items: [{ id: "setcard", ar: "كتاب", en: "book", lat: "kitaab", kind: "word", tags: [], created: 1, updated: 1 }],
  }));
  remoteDocs.clear();

  const host6 = document.createElement("div");
  document.body.appendChild(host6);
  const root6 = createRoot(host6);
  root6.render(React.createElement(App));
  await sleep(1200);

  const rowNamed = (/** @type {RegExp} */ re) =>
    [...host6.querySelectorAll(".at-cline")].find((r) => re.test((r.textContent || "").trim()));
  /* A screen is drawn through a portal, so it lands in the body rather
     than inside this walk's own host — and the walks above left theirs
     mounted, so it is the last one with this name that is up. */
  const screenTitled = (/** @type {string} */ name) => {
    const all = [...document.querySelectorAll(`.at-screen[aria-label="${name}"]`)];
    return all[all.length - 1] || null;
  };
  const openCorner = async () => {
    click(host6.querySelector(".at-cornerbtn"));
    await sleep(200);
  };

  for (const [name, wanted] of /** @type {[RegExp, string][]} */ ([
    /* One Settings since 0.521: the preferences, then the account. */
    [/^Settings$/, "Settings"],
    [/^How it works$/, "How it works"],
  ])) {
    await openCorner();
    const row = rowNamed(name);
    check(`the corner menu offers ${String(name).replace(/[/^$]/g, "")}`, !!row,
      [...host6.querySelectorAll(".at-cline")].map((r) => (r.textContent || "").trim()).join(" · "));
    click(row);
    await sleep(350);
    const screen = screenTitled(wanted);
    check(`and opening ${wanted} draws the screen`, !!screen,
      (host6.textContent || "").slice(0, 140).replace(/\s+/g, " "));
    check(`and nothing threw drawing ${wanted}`, errors.length === before,
      errors.slice(before, before + 2).join(" | "));
    /* Back, so the next one opens from the same place. */
    const back = screen
      && ([...screen.querySelectorAll("button")].find((b) => /^Back$/.test((b.textContent || "").trim()))
        || screen.querySelector(".at-back"));
    click(back);
    await sleep(250);
  }

  /* The two things a learner actually changes in there, which is the
     whole reason the screen exists. */
  await openCorner();
  click(rowNamed(/^Settings$/));
  await sleep(350);
  const prefsText = ((screenTitled("Settings") || host6).textContent || "");
  check("the preferences screen offers the theme and the sounds",
    /Theme/.test(prefsText) && /Sounds/.test(prefsText),
    prefsText.slice(0, 220).replace(/\s+/g, " "));
  /* And no longer a language to learn: the switch in the top bar is where
     that is decided, and a second control here changed nothing visible —
     see AppPreferences. */
  check("and no Learning language choice, which the top bar's switch replaced",
    !/Learning/.test(prefsText) && !prefsText.includes("Language"),
    prefsText.slice(0, 220).replace(/\s+/g, " "));

  /* And the same screen names who is signed in, further down, which is
     the one fact the account part exists to carry. */
  const accountText = prefsText;
  check("the account screen says who is signed in",
    accountText.includes(account.displayName) || accountText.includes(account.handle),
    accountText.slice(0, 200).replace(/\s+/g, " "));

  check("and nothing threw while the settings screens were opened and closed",
    errors.length === before, errors.slice(before, before + 3).join(" | "));

  root6.unmount();
  host6.remove();
  await sleep(200);
}

/* ---- the screen that stands between a person and the app ----

   Onboarding was rendered by nothing. It is the first thing anybody sees
   and the only way in — both exits from it are requests to the server —
   so a build that shipped it broken would be a build nobody could start
   using, and every check in this file would still have been green,
   because every one of them starts from an account already in storage.

   Driven on its own at the end, with the storage emptied, which is the
   state a new phone is in. */
{
  root.unmount();
  await sleep(200);
  const before = errors.length;
  localStorage.clear();
  remoteDocs.clear();
  hideFirstSteps();

  const host5 = document.createElement("div");
  document.body.appendChild(host5);
  const root5 = createRoot(host5);
  root5.render(React.createElement(App));
  await sleep(900);

  const buttonHere = (/** @type {RegExp} */ re) =>
    [...host5.querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim()));

  check("a device with nothing on it opens on the way in, not on an empty session",
    !!buttonHere(/^Set up$/) && !!buttonHere(/sign-in key/),
    (host5.textContent || "").slice(0, 140).replace(/\s+/g, " "));
  /* 0.798: the line under the name ("Your language journey starts here…
     with or without internet") was taken off at the owner's request; the
     screen is the name and its two buttons. */
  check("and has no line under the name",
    !/journey starts here|with or without internet/i.test(host5.textContent || ""),
    (host5.textContent || "").slice(0, 200).replace(/\s+/g, " "));

  /* The way in for somebody who has been here before. */
  click(buttonHere(/sign-in key/));
  await sleep(200);
  const keyBox = host5.querySelector("#signin-key");
  check("asked for a key, it offers somewhere to type one", !!keyBox,
    (host5.textContent || "").slice(0, 120).replace(/\s+/g, " "));
  check("and the key is hidden as it is typed, with a way to show it",
    !!keyBox && keyBox.getAttribute("type") === "password" && !!buttonHere(/^Show$/),
    keyBox ? `type=${keyBox.getAttribute("type")}` : "no box");
  const signInBtn = buttonHere(/^Sign in$/);
  check("and signing in is not offered until something has been typed",
    !!signInBtn && signInBtn.disabled,
    !signInBtn ? "there is no Sign in button" : signInBtn.disabled ? "dimmed" : "live on an empty box");

  /* And the way in for somebody new, which is the path that makes an
     account. */
  click(buttonHere(/^Back$/));
  await sleep(200);
  click(buttonHere(/^Set up$/));
  await sleep(200);
  const nameBox = host5.querySelector(".at-input");
  check("setting up asks what to call you", !!nameBox,
    (host5.textContent || "").slice(0, 140).replace(/\s+/g, " "));
  if (nameBox) {
    const setter = must(
      Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"),
      "the input's value descriptor",
    ).set;
    must(setter, "the input's value setter").call(nameBox, "Newcomer");
    nameBox.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(80);
    const go = [...host5.querySelectorAll("button")]
      .find((b) => /^(Continue|Create|Set up|Next)$/.test((b.textContent || "").trim()));
    click(go || host5.querySelector("button[type=submit]"));
    await sleep(500);
  }
  check("and the name typed is what was asked for",
    signedUp.length > 0 && signedUp[signedUp.length - 1].displayName === "Newcomer",
    JSON.stringify(signedUp));
  /* The key is shown once, because nobody can look it up again. */
  check("and the key it hands back is put on the screen to be kept",
    /cedar-harbour-quartz-ember-4f2a/.test(host5.textContent || ""),
    (host5.textContent || "").slice(0, 200).replace(/\s+/g, " "));
  /* The key screen is short (0.698): the key, one Copy, one line; no
     sign-in link repeated, and no tick-box to get past. */
  {
    const text = host5.textContent || "";
    const carryOn = [...host5.querySelectorAll("button")].find((b) => /^I've saved it, carry on$/.test((b.textContent || "").trim()));
    check("the key screen asks only to save the key, with the button live straight away",
      /Save your sign-in key/.test(text) && !/Your private sign-in link/.test(text) && !!carryOn && !carryOn.disabled,
      text.slice(0, 200).replace(/\s+/g, " "));
  }
  check("nothing threw on the way in", errors.length === before,
    errors.slice(before, before + 3).join(" | "));

  root5.unmount();
  host5.remove();
  await sleep(200);
}

/* ---- a verb's subjunctive, practised in its own examples ----
   A verb with four of its subjunctive forms written and one example, لازم
   {{verb}}. New, each form is asked what the example means with it in the
   gap, the wrong answers being the same example in the other persons.
   Known that far, it is asked to pick the form out of the gap, with the
   example's English up from the start, since that is what says which
   person is wanted. Never the form on its own. */
{
  const before = errors.length;
  const solid = { phase: "review", reps: 4, interval: 9, ease: 2.5, due: Date.now() + 5 * 86400000,
    right: 4, wrong: 0, hist: [1, 1, 1, 1], updated: Date.now() };
  /** @type {Record<string, string>} */
  const meaning = { "آكل": "I must eat", "تاكلي": "You (f) must eat", "تاكل": "She must eat", "ناكل": "We must eat" };
  /** @param {Record<string, any>} s */
  const verbCard = (s) => ({
    id: "eatx", kind: "word", tags: ["Lesson 1"], created: 1, updated: Date.now(), lang: "ar-PS",
    category: "verb", name: "to eat",
    forms: [
      { id: "eatx", ar: "أكل", en: "to eat", lat: "akal", ask: false },
      ...Object.keys(meaning).map((word, i) => ({
        id: `eatx-s${i}`, ar: word, en: "", lat: "", row: "subjunctive", col: ["i", "you-f", "she", "we"][i], s: { ...s },
      })),
    ],
    examples: [{ ar: "لازم {{verb}}", lat: "laazim {{verb}}", en: "{{verb-who}} must {{verb-plain}}" }],
  });
  /* Company for the choices a word is offered, as every walk has. */
  const others = ["قهوة", "شاي", "خبز", "ماء"].map((ar, i) => ({
    id: `exw${i}`, kind: "word", tags: ["Lesson 1"], created: 2, updated: Date.now(), lang: "ar-PS",
    forms: [{ id: `exw${i}`, ar, en: ["coffee", "tea", "bread", "water"][i], lat: "", s: {} }],
  }));
  /** @param {any[]} items */
  const walk = async (items) => {
    remoteDocs.clear();
    localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
      version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items,
    }));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    const startBtn = () => [...host.querySelectorAll("button")].find((b) => /^Practice(?! this)/.test((b.textContent || "").trim()));
    for (let t = 0; t < 100 && !startBtn(); t++) await sleep(100);
    click(startBtn());
    await pastCaughtUp();
    for (let t = 0; t < 50 && !host.querySelector(".at-instruction"); t++) await sleep(100);
    const met = {
      meanings: 0, meaningRight: 0, meaningOptions: /** @type {string[]} */ ([]),
      picks: 0, pickRight: 0, pickOptions: /** @type {string[]} */ ([]), cueShown: false, bare: 0,
    };
    for (let n = 0; n < 30 && host.querySelector(".at-instruction"); n++) {
      const prompt = ((host.querySelector('[data-el="question-prompt-text"]') || {}).textContent || "").trim();
      const choices = host.querySelector('[data-el="answer-choices"]');
      const tiles = choices ? [...choices.querySelectorAll("button")] : [];
      const said = tiles.map((b) => (b.textContent || "").trim());
      const word = Object.keys(meaning).find((w) => prompt === `لازم ${w}`);
      if (Object.keys(meaning).includes(prompt)) met.bare += 1;
      if (word && tiles.length) {
        met.meanings += 1;
        met.meaningOptions = said;
        const right = tiles.find((b) => (b.textContent || "").trim().toLowerCase() === meaning[word].toLowerCase());
        click(right || tiles[0]);
      } else if (/^لازم /.test(prompt) && tiles.length) {
        met.picks += 1;
        met.pickOptions = said;
        const cue = ((host.querySelector('[data-el="question-context-meaning"]') || {}).textContent || "").trim();
        if (/must eat/i.test(cue)) met.cueShown = true;
        const want = Object.keys(meaning).find((w) => meaning[w].toLowerCase() === cue.toLowerCase());
        click(tiles.find((b) => (b.textContent || "").trim() === want) || tiles[0]);
      } else {
        const giveUp = [...host.querySelectorAll("button")].find((b) => /^I don.t know$/.test((b.textContent || "").trim()));
        if (giveUp) click(giveUp);
        else if (tiles.length) click(tiles[0]);
      }
      await sleep(120);
      if (!host.querySelector('[data-el="verdict"]')) {
        click(host.querySelector('[data-el="check-button"]'));
        await sleep(200);
      }
      const verdict = ((host.querySelector('[data-el="verdict"]') || {}).textContent || "").trim();
      const ok = !!host.querySelector(".at-verdict.ok, [data-el=\"verdict\"].ok") || /^(Correct|Right|Yes|Nice|Good|Great)/i.test(verdict);
      if (word && tiles.length && ok) met.meaningRight += 1;
      if (!word && /^لازم /.test(prompt) && tiles.length && ok) met.pickRight += 1;
      click([...host.querySelectorAll("button")].find((b) => /^Continue$/.test((b.textContent || "").trim())));
      await sleep(200);
    }
    r.unmount();
    host.remove();
    const KEY = "arabic-trainer:arabic-trainer-v3";
    let was = localStorage.getItem(KEY);
    for (let t = 0, still = 0; t < 40 && still < 4; t++) {
      await sleep(100);
      const now = localStorage.getItem(KEY);
      still = now === was ? still + 1 : 0;
      was = now;
    }
    return met;
  };
  materialQuiet = true;
  const fresh = await walk([verbCard({}), ...others]);
  check("a new subjunctive form is asked what an example means with it in the gap",
    fresh.meanings > 0, JSON.stringify(fresh));
  check("and the wrong answers are the same example in the verb's other persons",
    fresh.meaningOptions.length >= 2 && fresh.meaningOptions.every((t) => /must eat/i.test(t)),
    JSON.stringify(fresh.meaningOptions));
  check("and the right one is marked right", fresh.meaningRight > 0, JSON.stringify(fresh));
  check("and the form is never asked on its own", fresh.bare === 0, JSON.stringify(fresh));
  const known = await walk([verbCard({ ex2en: { ...solid } }), ...others]);
  materialQuiet = false;
  check("known that far, it is asked to pick the form out of the example's gap",
    known.picks > 0, JSON.stringify(known));
  check("with the example's English on the screen from the start, as that is what says which person",
    known.cueShown, JSON.stringify(known));
  check("out of the verb's other subjunctive forms",
    known.pickOptions.length >= 2 && known.pickOptions.every((t) => Object.keys(meaning).includes(t)),
    JSON.stringify(known.pickOptions));
  check("and the right one is marked right", known.pickRight > 0, JSON.stringify(known));
  check("nothing threw while a subjunctive was practised", errors.length === before,
    errors.slice(before, before + 3).join(" | "));
}

/* ---- a verb's tense, practised as a whole ----
   A verb with its present written for six persons — two of them spelt the
   same, بتكتب being "you (m)" and "she" — and its cited past. New, the
   first thing asked of the present is the tense on its own, "I get it" or
   "I don't get it", and nothing else about it until that has been said.
   Then, a level at a time: the forms read with their pronunciation
   hidden, who a form is about, the row put back together from tiles, and
   a form written for another person. Each on its own document, as the
   walks above. */
{
  const before = errors.length;
  const solid = { phase: "review", step: 0, reps: 4, interval: 9, ease: 2.5, due: Date.now() + 5 * 86400000,
    lapses: 0, right: 4, wrong: 0, skips: 0, near: 0, hints: 0, hist: [1, 1, 1, 1], updated: Date.now() - 86400000 };
  /** @type {[string, string, string, string][]} */
  const present = [
    ["i", "I", "بكتب", "baktub"], ["you-m", "you (m)", "بتكتب", "btiktub"], ["you-f", "you (f)", "بتكتبي", "btiktbi"],
    ["he", "he", "بيكتب", "biktub"], ["she", "she", "بتكتب", "btiktub"], ["they", "they", "بيكتبوا", "biktbu"],
  ];
  const formOf = Object.fromEntries(present.map(([, label, ar]) => [label, ar]));
  /** @param {string} said */
  const personOf = (said) => Object.keys(formOf).find((label) => label.toLowerCase() === said.toLowerCase()) || "";
  /* Every exercise up to a level, settled, so what is new is what the walk
     is about. The levels are the ladder's: see the exercise table. */
  const LEVELS = {
    1: ["vpattern", "vread", "ar2pick", "ar2en", "rec2en", "rec2img", "ex2en", "vwho", "vwhorec"],
    2: ["match", "recmatch", "en2pick", "img2pick", "ctx2pick", "vrow"],
    3: ["tr2ar", "rec2ar", "rec2attr", "vshift"],
  };
  /** @param {number} upTo @param {string[]} fresh */
  const settled = (upTo, fresh) => {
    /** @type {Record<string, any>} */
    const s = {};
    for (const [lvl, keys] of Object.entries(LEVELS)) {
      if (Number(lvl) > upTo) continue;
      for (const k of keys) if (!fresh.includes(k)) s[k] = { ...solid };
    }
    return s;
  };
  /* The cited past answered and not due: a session takes one form of a
     card, the most overdue, and these walks are about the present. */
  const { TYPES: everyKey } = await import(path.resolve("src/languages.ts"));
  const pastDone = Object.fromEntries(everyKey.map((/** @type {string} */ k) => [k, { ...solid }]));
  /** @param {Record<string, any>} s @param {Record<string, any>} [shape] what to change on a column's form */
  const verbCard = (s, shape = {}) => ({
    id: "writex", kind: "word", tags: ["Lesson 1"], created: 1, updated: Date.now(), lang: "ar-PS",
    category: "verb", name: "to write",
    forms: [
      { id: "writex", ar: "كتب", en: "to write", lat: "katab", s: {} },
      ...present.map(([col, label, ar, lat]) => ({
        id: `writex-${col}`, ar, en: `${label.replace(" (m)", "")} write${col === "he" || col === "she" ? "s" : ""}`, lat,
        row: "present", col, s: { ...s }, ...(/** @type {Record<string, any>} */ (shape)[col] || {}),
      })),
      { id: "writex-past-he", ar: "كتب", en: "he wrote", lat: "katab", row: "past", col: "he", s: pastDone },
    ],
  });
  const others = ["قهوة", "شاي", "خبز", "ماء"].map((ar, i) => ({
    id: `vdw${i}`, kind: "word", tags: ["Lesson 1"], created: 2, updated: Date.now(), lang: "ar-PS",
    forms: [{ id: `vdw${i}`, ar, en: ["coffee", "tea", "bread", "water"][i], lat: "", s: {} }],
  }));
  const typeIn = (/** @type {any} */ el, /** @type {string} */ value) => {
    if (!el) return;
    const setter = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set;
    must(setter, "the value setter").call(el, value);
    el.dispatchEvent(new w.Event("input", { bubbles: true }));
  };
  /** @param {any[]} items @param {{ misread?: RegExp, lost?: boolean }} [opts] the rows marked Misread on the first reading; "I don't get it" the first time the table is up */
  const walk = async (items, opts = {}) => {
    remoteDocs.clear();
    localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
      version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items,
    }));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    const startBtn = () => [...host.querySelectorAll("button")].find((b) => /^Practice(?! this)/.test((b.textContent || "").trim()));
    for (let t = 0; t < 100 && !startBtn(); t++) await sleep(100);
    click(startBtn());
    await pastCaughtUp();
    for (let t = 0; t < 50 && !host.querySelector(".at-instruction"); t++) await sleep(100);
    const met = {
      order: /** @type {string[]} */ ([]), pattern: 0, patternRows: 0, read: 0, readRight: 0, hidden: 0,
      who: 0, whoRight: 0, whoOptions: /** @type {string[]} */ ([]), row: 0, rowRight: 0, tiles: 0,
      shift: 0, shiftRight: 0, verdicts: /** @type {string[]} */ ([]), patternMore: false,
      patternCheck: false, patternVerdict: false, patternStayed: false, patternInFoot: false, patternTook: false, lostSaid: "", lostNext: false,
      more: /** @type {string[]} */ ([]), whoTag: /** @type {string[]} */ ([]),
      /* A single form's name under the verdict of a whole-table drill. */
      tableTag: /** @type {string[]} */ ([]),
      readRows: /** @type {string[][]} */ ([]), readSaid: /** @type {string[]} */ ([]),
      readHeard: 0, readMarks: 0, playToCheck: 0,
      /* Each reading's rows still to be uncovered, by their English. */
      readAsked: /** @type {string[][]} */ ([]), readShownNote: 0,
    };
    const btn = (/** @type {RegExp} */ re) => [...host.querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim()));
    for (let n = 0; n < 30 && host.querySelector(".at-instruction"); n++) {
      const table = host.querySelector('[data-el="verb-tense"]');
      const tiles = host.querySelector('[data-el="verb-tiles"]');
      const person = host.querySelector('[data-el="question-verb-person"]');
      const prompt = ((host.querySelector('[data-el="question-prompt-text"]') || {}).textContent || "").trim();
      const choices = host.querySelector('[data-el="answer-choices"]');
      const options = choices ? [...choices.querySelectorAll("button")] : [];
      let kind = "other";
      if (table && tiles) {
        kind = "row";
        met.row += 1;
        met.tiles = tiles.querySelectorAll("button").length;
        /* Place by place, in the table's order: the next empty place is
           chosen for you once a tile is put down. */
        for (const li of [...table.querySelectorAll("li")]) {
          const label = ((li.querySelector(".at-vperson") || {}).textContent || "").trim();
          const want = formOf[label];
          const tile = [...host.querySelectorAll('[data-el="verb-tiles"] button')].find((b) => (b.textContent || "").trim() === want);
          click(tile);
          await sleep(30);
        }
      } else if (table && host.querySelector('[data-el="verb-reveal"]')) {
        kind = "read";
        met.read += 1;
        met.hidden = table.querySelectorAll('[data-el="verb-reveal"]').length;
        met.readRows = [...table.querySelectorAll("li")].map((li) => [
          ((li.querySelector('[data-el="verb-row-english"]') || {}).textContent || "").trim(),
          ((li.querySelector('[data-el="verb-row-form"]') || {}).textContent || "").replace(/\s+/g, " ").trim(),
        ]);
        met.playToCheck = [...table.querySelectorAll('[data-el="verb-reveal"]')].filter((b) => /Play to check/.test(b.textContent || "")).length;
        met.readAsked.push([...table.querySelectorAll("li")]
          .filter((li) => li.querySelector('[data-el="verb-reveal"]'))
          .map((li) => ((li.querySelector('[data-el="verb-row-english"]') || {}).textContent || "").trim()));
        met.readShownNote = table.querySelectorAll('[data-el="verb-read-before"]').length;
        for (let k = 0; k < 10; k++) {
          const hidden = host.querySelector('[data-el="verb-reveal"]');
          if (!hidden) break;
          click(hidden);
          await sleep(30);
        }
        met.readSaid = [...table.querySelectorAll(".at-vlat")].map((el) => (el.textContent || "").trim());
        met.readHeard = table.querySelectorAll('[data-el="verb-recording"]').length;
        met.readMarks = host.querySelectorAll('[data-el="verb-read-mark"]').length;
        for (const mark of [...host.querySelectorAll('[data-el="verb-read-mark"]')]) {
          const en = ((mark.closest("li")?.querySelector('[data-el="verb-row-english"]') || {}).textContent || "").trim();
          const miss = met.read === 1 && !!opts.misread && opts.misread.test(en);
          click([...mark.querySelectorAll("button")].find((b) => (miss ? /^Misread$/ : /Read it right/).test((b.textContent || "").trim())));
          await sleep(20);
        }
      } else if (table) {
        kind = "pattern";
        met.pattern += 1;
        met.patternRows = table.querySelectorAll("li").length;
        met.patternCheck = !!host.querySelector('[data-el="check-button"]');
        const tapped = btn(opts.lost && met.pattern === 1 ? /^I don.t get it$/ : /^I get it$/);
        met.patternInFoot = !!tapped && !!tapped.closest(".at-foot .at-answerbar");
        click(tapped);
        await sleep(60);
        met.patternTook = !!tapped && tapped.classList.contains("at-selfpicked") && !!tapped.querySelector("svg");
        /* One tap (0.822): no verdict, no Continue — the next question. */
        await sleep(SELF_WAIT);
        if (opts.lost && met.pattern === 1) {
          met.lostSaid = [...document.querySelectorAll(".at-snack")].map((e) => (e.textContent || "").trim()).join(" | ");
          met.lostNext = !host.querySelector('[data-el="answer-self"]') && !host.querySelector('[data-el="verdict"]');
        }
        met.patternVerdict = !!host.querySelector('[data-el="verdict"]');
        met.patternStayed = !!host.querySelector('[data-el="answer-self"]');
        met.order.push(kind);
        continue;
      } else if (person) {
        kind = "shift";
        met.shift += 1;
        const label = ((person.querySelector("strong") || {}).textContent || "").trim();
        typeIn(host.querySelector('[data-el="answer-input"]'), formOf[label] || "؟");
      } else if (options.length && options.some((b) => !!personOf((b.textContent || "").trim()))) {
        /* A person on a tile is said as the meanings are, capital first. */
        kind = "who";
        met.who += 1;
        met.whoOptions = options.map((b) => (b.textContent || "").trim());
        /* Every person the form could be is ticked (since 0.586), one tap
           each — the tiles toggle. */
        const right = options.filter((b) => formOf[personOf((b.textContent || "").trim())] === prompt);
        for (const b of right.length ? right : [options[0]]) {
          click(b);
          await sleep(20);
        }
      } else {
        const giveUp = btn(/^I don.t know$/);
        if (giveUp) click(giveUp);
        else if (options.length) click(options[0]);
      }
      met.order.push(kind);
      await sleep(120);
      if (!host.querySelector('[data-el="verdict"]')) {
        click(host.querySelector('[data-el="check-button"]'));
        await sleep(200);
      }
      const verdict = host.querySelector('[data-el="verdict"]');
      const ok = !!verdict && verdict.classList.contains("ok");
      if (host.querySelector('[data-el="also-heading"]')) met.more.push(kind);
      const formTag = host.querySelector('[data-el="answer-form-tag"]');
      if (kind === "who" && formTag) met.whoTag.push((formTag.textContent || "").trim());
      if ((kind === "read" || kind === "row") && formTag) met.tableTag.push(`${kind}:${(formTag.textContent || "").trim()}`);
      if (kind !== "other") met.verdicts.push(`${kind}:${ok ? "ok" : (verdict && verdict.textContent) || "none"}`);
      if (kind === "read" && ok) met.readRight += 1;
      if (kind === "who" && ok) met.whoRight += 1;
      if (kind === "row" && ok) met.rowRight += 1;
      if (kind === "shift" && ok) met.shiftRight += 1;
      click(btn(/^Continue$/));
      await sleep(200);
    }
    r.unmount();
    host.remove();
    const KEY = "arabic-trainer:arabic-trainer-v3";
    let was = localStorage.getItem(KEY);
    for (let t = 0, still = 0; t < 40 && still < 4; t++) {
      await sleep(100);
      const now = localStorage.getItem(KEY);
      still = now === was ? still + 1 : 0;
      was = now;
    }
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    const verb = (saved.items || []).find((/** @type {any} */ c) => c.id === "writex");
    return { met, verb };
  };
  materialQuiet = true;
  const fresh = await walk([verbCard({}), ...others]);
  const seen = fresh.met.order.filter((k) => k !== "other");
  check("a new tense is first met as the tense on its own", fresh.met.pattern === 1 && seen[0] === "pattern",
    JSON.stringify(fresh.met));
  check("and nothing else about the tense is asked before it", seen.indexOf("pattern") === 0, JSON.stringify(seen));
  /* Since 0.454 the table is practised in the same session: "Who is it?"
     on the same tense, after it, and nothing more. */
  check("then the same session asks who a form is about, once", seen.join(",") === "pattern,who", JSON.stringify(seen));
  check("\"I get it\" sits pinned in the foot, as Continue does", fresh.met.patternInFoot, JSON.stringify(fresh.met));
  check("and tapped, it shows it took before moving on", fresh.met.patternTook, JSON.stringify(fresh.met));
  check("\"I get it\" is one tap: no Check, no verdict, straight to the next question",
    !fresh.met.patternCheck && !fresh.met.patternVerdict && !fresh.met.patternStayed, JSON.stringify(fresh.met));
  check("laid out one row a person, the two spelt alike included", fresh.met.patternRows === 6, JSON.stringify(fresh.met));
  /* Since 0.457 the tense is one skill: "I get it" is an answer about the
     tense, and counts for nobody in it. */
  const forms = (fresh.verb && fresh.verb.forms) || [];
  const tense = forms.find((/** @type {any} */ f) => f.tense === "present");
  const marked = forms.filter((/** @type {any} */ f) => f.row === "present" && f.s && f.s.vpattern && f.s.vpattern.right > 0);
  check("and \"I get it\" counts for the tense", !!tense && !!tense.s && !!tense.s.vpattern && tense.s.vpattern.right > 0,
    JSON.stringify(tense && tense.s));
  check("and for no person in it", marked.length === 0, `${marked.length} marked`);
  /* "I don't get it" is one tap too, and says in passing that the table
     will be back, which is the one thing its verdict used to say. */
  const lost = await walk([verbCard({}), ...others], { lost: true });
  check("\"I don't get it\" moves straight on, saying the table comes back later",
    lost.met.lostNext && /come back later in this session/.test(lost.met.lostSaid), JSON.stringify(lost.met));
  check("and the table does come back in the same session", lost.met.pattern === 2,
    JSON.stringify(lost.met.order));

  /* Pronouns the Pronouns screen wrote, for some persons and not "they",
     already learnt so they are not what the walk is asked. */
  const pronouns = [["i", "انا", "ana"], ["she", "هي", "hiyye"]].map(([person, ar, lat]) => ({
    id: `vpron-${person}`, kind: "word", tags: ["Lesson 1"], created: 1, updated: Date.now(), lang: "ar-PS",
    category: "pronoun", person, forms: [{ id: `vpron-${person}`, ar, en: person === "i" ? "I" : person, lat, s: pastDone }],
  }));
  const reading = await walk([verbCard(settled(1, ["vread", "vwho"])), ...others]);
  /* A whole table answered names no one form under its verdict: the one
     it was filed under meant nothing there (0.827). */
  /* A form is named under an answer where its English is shared with
     another of the card's: the case the label showed in. */
  const sameEn = Object.fromEntries(present.map(([col]) => [col, { en: "to write" }]));
  const named = await walk([verbCard(settled(1, ["vread", "vwho"]), sameEn), ...others]);
  check("a whole table read names no single form under its verdict", named.met.read > 0 && named.met.tableTag.length === 0,
    JSON.stringify(named.met.tableTag));
  const paired = await walk([verbCard(settled(1, ["vread"])), ...others, ...pronouns]);
  check("then the forms are read with their pronunciation hidden", reading.met.read > 0 && reading.met.hidden === 6,
    JSON.stringify(reading.met));
  /* Since 0.652: the whole form in English on the left, the whole form in
     the language on the right, its pronoun included where there is one. */
  const rowOf = (/** @type {string} */ en) => paired.met.readRows.find(([e]) => e === en) || [];
  check("each row reads the whole form in English, who it is about included",
    rowOf("I write")[0] === "I write" && rowOf("She writes")[0] === "She writes" && rowOf("You (f) write")[0] === "You (f) write",
    JSON.stringify(paired.met.readRows));
  check("and the whole form in the language, with its pronoun",
    rowOf("I write")[1] === "انا بكتب" && rowOf("She writes")[1] === "هي بتكتب", JSON.stringify(paired.met.readRows));
  check("and the verb alone for a person with no pronoun card", rowOf("They write")[1] === "بيكتبوا",
    JSON.stringify(paired.met.readRows));
  check("and what was hidden is how the whole of it is said", paired.met.readSaid.includes("ana baktub") &&
    paired.met.readSaid.includes("hiyye btiktub") && paired.met.readSaid.includes("biktbu"), JSON.stringify(paired.met.readSaid));
  /* Since 0.661 how a form is said may be its recording: a form with a
     recording and no transliteration is asked too, uncovered by playing
     it, and one with neither is shown and not asked. */
  const rec = (/** @type {string} */ n) => [{ id: n.repeat(64), label: "", speed: "" }];
  const heardWalk = await walk([verbCard(settled(1, ["vread"]), {
    i: { recs: rec("c") }, "you-m": { lat: "", recs: rec("d") }, "you-f": { lat: "" },
  }), ...others]);
  check("a form with only a recording is asked, by playing it", heardWalk.met.playToCheck === 1 && heardWalk.met.hidden === 5,
    JSON.stringify(heardWalk.met));
  check("and once uncovered each recorded form can be played", heardWalk.met.readHeard === 2, JSON.stringify(heardWalk.met));
  check("and a form with neither is shown and not asked", heardWalk.met.readMarks === 5, JSON.stringify(heardWalk.met));
  const heardMarks = (heardWalk.verb && heardWalk.verb.forms || []).filter((/** @type {any} */ f) => f.row === "present" && f.s && f.s.vread);
  check("and the five asked are marked, the recording-only one included",
    heardMarks.length === 5 && heardMarks.some((/** @type {any} */ f) => f.col === "you-m") && !heardMarks.some((/** @type {any} */ f) => f.col === "you-f"),
    heardMarks.map((/** @type {any} */ f) => f.col).join(","));
  check("and marked form by form as the learner says", reading.met.readRight > 0, JSON.stringify(reading.met.verdicts));
  const readMarks = (reading.verb && reading.verb.forms || []).filter((/** @type {any} */ f) => f.row === "present" && f.s && f.s.vread);
  check("each form read has a mark of its own", readMarks.length === 6, `${readMarks.length} marked`);
  check("and who a form is about is chosen among the persons of its tense", reading.met.who > 0 &&
    reading.met.whoOptions.every((t) => !!personOf(t)), JSON.stringify(reading.met));
  check("and the right person is marked right", reading.met.whoRight > 0, JSON.stringify(reading.met.verdicts));
  /* Since 0.805: Learn more is about one form, and these ask the whole
     tense, so it is left out under them as under the tense on its own. */
  check("reading the forms has no Learn more under it", !reading.met.more.includes("read"), JSON.stringify(reading.met.more));
  /* A learner reported "you (m)" under the praise, beside chips that
     already mark every right person: the form's own name says one of
     them as if it were the only one. Every person shares the English
     here, as on ساكن, which is what makes the name appear. */
  const alike = await walk([verbCard(settled(1, ["vwho"]), Object.fromEntries(present.map(([col]) => [col, { en: "live" }]))), ...others]);
  check("who a form is about names no one form under the answer", alike.met.who > 0 && alike.met.whoTag.length === 0,
    JSON.stringify({ who: alike.met.who, tags: alike.met.whoTag }));

  /* Since 0.806: a table with forms marked Misread comes back later in the
     session asking those forms and no others. The rest are there to read
     the pattern from, with how they are said showing, and marked as read
     right last time. */
  const reread = await walk([verbCard(settled(1, ["vread"])), ...others], { misread: /^(You \(f\) write|She writes)$/ });
  check("a table with misread forms comes back in the same session", reread.met.read === 2, JSON.stringify(reread.met));
  check("the first time every form is asked", (reread.met.readAsked[0] || []).length === 6, JSON.stringify(reread.met.readAsked));
  check("and when it comes back only the misread ones are",
    JSON.stringify([...(reread.met.readAsked[1] || [])].sort()) === JSON.stringify(["She writes", "You (f) write"]),
    JSON.stringify(reread.met.readAsked));
  check("and the rest say they were read right last time", reread.met.readShownNote === 4, JSON.stringify(reread.met));
  check("and read right the second time, it is marked right", reread.met.verdicts.filter((v) => v === "read:ok").length === 1,
    JSON.stringify(reread.met.verdicts));
  const rereadMarks = (reread.verb && reread.verb.forms || []).filter((/** @type {any} */ f) => f.row === "present" && f.s && f.s.vread);
  check("and the forms read right the first time are not marked a second time",
    rereadMarks.filter((/** @type {any} */ f) => f.col !== "you-f" && f.col !== "she").every((/** @type {any} */ f) => f.s.vread.right === 1) &&
    rereadMarks.filter((/** @type {any} */ f) => f.col === "you-f" || f.col === "she").every((/** @type {any} */ f) => f.s.vread.right === 1 && f.s.vread.wrong === 1),
    JSON.stringify(rereadMarks.map((/** @type {any} */ f) => [f.col, f.s.vread.right, f.s.vread.wrong])));

  const filling = await walk([verbCard(settled(2, ["vrow"])), ...others]);
  check("then the row is put back together from tiles, one a person", filling.met.row > 0 && filling.met.tiles === 6,
    JSON.stringify(filling.met));
  check("and put back right it is marked right", filling.met.rowRight > 0, JSON.stringify(filling.met.verdicts));
  check("and has no Learn more under it", filling.met.row > 0 && !filling.met.more.includes("row"), JSON.stringify(filling.met.more));

  const shifting = await walk([verbCard(settled(3, ["vshift"])), ...others]);
  check("then a form is written for another person", shifting.met.shift > 0, JSON.stringify(shifting.met));
  check("and written right it is marked right", shifting.met.shiftRight > 0, JSON.stringify(shifting.met.verdicts));
  materialQuiet = false;
  check("nothing threw while a verb's tense was practised", errors.length === before,
    errors.slice(before, before + 3).join(" | "));
}

/* ---- practising from pictures ----
   Five words, each with a recording and a picture. New, they are asked
   the gentlest picture question — hear the word, choose its picture among
   four. Known up to the third level, they are asked the other two: choose
   the word a picture shows, and write it from the picture. On their own
   document, at the end, like the walks above. */
{
  const before = errors.length;
  const pic = (/** @type {number} */ i) => String(i + 1).repeat(64);
  const pictured = (/** @type {number} */ i, /** @type {any} */ s = {}) => ({
    id: `pic${i}`, kind: "word", tags: ["Lesson 1"], created: 1, updated: Date.now(),
    forms: [{
      id: `pic${i}`, ar: ["قهوة", "شاي", "خبز", "ماء", "تفاح"][i], en: ["coffee", "tea", "bread", "water", "apples"][i],
      lat: ["ahwe", "shaay", "khubz", "mayy", "tuffaa7"][i],
      recs: [{ id: `clip-pic${i}` }], images: [pic(i)], s,
    }],
  });
  const solid = { phase: "review", reps: 4, interval: 9, ease: 2.5, due: Date.now() + 5 * 86400000,
    right: 4, wrong: 0, hist: [1, 1, 1, 1], updated: Date.now() };
  /** @param {string[]} keys */
  const known = (keys) => Object.fromEntries(keys.map((t) => [t, { ...solid }]));
  const level1 = ["ar2pick", "ar2en", "rec2en", "rec2img"];
  const upTo2 = known(level1);
  const upTo4 = known([...level1, "match", "recmatch", "en2pick", "img2pick", "ctx2pick", "tr2ar", "rec2ar", "rec2attr"]);
  /** @param {any[]} items */
  const walk = async (items) => {
    /* Its own five words and nothing else, as the walks above clear the
       server for theirs. Left alone, the sync on start brought in what
       earlier walks had left there — due cards and new ones, which a full
       session rightly asks before five words not due for days, so whether
       the picture questions came up at all was down to how much had been
       left behind. */
    remoteDocs.clear();
    localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
      version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items,
    }));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    /* Waited for rather than slept on. The first of these walks is the
       first time the app is started cold on its own document, and on a
       busy machine it was not up after a fixed second and a half: the
       button was not there to press, no session ran, and all three
       checks on it failed with nothing counted — one CI run in three. */
    const startBtn = () => [...host.querySelectorAll("button")].find((b) => /^Practice(?! this)/.test((b.textContent || "").trim()));
    for (let t = 0; t < 100 && !startBtn(); t++) await sleep(100);
    click(startBtn());
    await pastCaughtUp();
    for (let t = 0; t < 50 && !host.querySelector(".at-instruction"); t++) await sleep(100);
    const met = {
      chooseImage: 0, promptPicked: 0, promptWritten: 0, answerPicture: 0, tiles: 0,
      /** @type {string[]} */ writtenTags: [],
      /* The grid of recordings, where one comes up. */
      soundGrids: 0, soundTiles: 0, wordsInScript: false, noEnglish: false,
      unpairs: false, playPicks: false, playKeepsPair: false, playLeavesMeaning: false, tapPutsDown: false, soundVerdict: "", learnMore: false, marked: false,
    };
    for (let n = 0; n < 40 && host.querySelector(".at-instruction"); n++) {
      const pics = host.querySelector(".at-picchoices");
      const promptPic = host.querySelector(".at-picture.prompt");
      const choices = host.querySelector('[data-el="answer-choices"]');
      if (pics) {
        met.chooseImage += 1;
        met.tiles = Math.max(met.tiles, pics.querySelectorAll("button img").length);
        /* The right picture is only shown back after a wrong answer, so the
           first picture question is answered "I don't know" — which is
           wrong whatever order the tiles came in. A different tile each
           time after that. Picking by position alone used to leave it to
           the shuffle: a session that happened to put the answer at every
           position tried had nothing wrong in it, and the check below
           failed about one run in three. */
        const giveUp = host.querySelector('[data-el="dont-know-button"]');
        if (giveUp && met.chooseImage === 1) click(giveUp);
        else click(pics.querySelectorAll("button")[n % 4]);
      } else if (choices) {
        if (promptPic) met.promptPicked += 1;
        click(choices.querySelector("button"));
      } else if (host.querySelector('[data-el="answer-input"]')) {
        if (promptPic) {
          met.promptWritten += 1;
          const tag = host.querySelector('[data-el="question-form-tag"]');
          met.writtenTags.push(((tag && tag.textContent) || "").trim());
        }
        click([...host.querySelectorAll("button")].find((b) => /^I don't know$/.test((b.textContent || "").trim())));
      } else if (host.querySelector('[data-el="answer-match"]')) {
        const sounds = host.querySelectorAll('[data-el="match-sound"]').length;
        if (sounds) {
          met.soundGrids += 1;
          met.soundTiles = Math.max(met.soundTiles, sounds);
          const grid = host.querySelector('[data-el="answer-match"]');
          met.wordsInScript = [...host.querySelectorAll('[data-el="match-meaning"]')]
            .every((el) => /[\u0600-\u06FF]/.test(el.textContent || ""));
          met.noEnglish = !/coffee|tea|bread|water|apples/.test((grid && grid.textContent) || "");
          /* A sound tile behaves as a word tile does: paired, then tapped
             again, it lets go — and is left held, so one more tap puts it
             down before the grid is played through. */
          const w0 = () => /** @type {Element} */ (host.querySelector('[data-el="match-word"]'));
          const w1 = () => /** @type {Element} */ (host.querySelectorAll('[data-el="match-word"]')[1]);
          const m0 = () => /** @type {Element} */ (host.querySelector('[data-el="match-meaning"]'));
          const isOn = (/** @type {Element} */ el) => el.classList.contains("on");
          const isPaired = (/** @type {Element} */ el) => el.classList.contains("paired");
          /* Its play button plays the word and picks the tile up, ready to
             be paired with a tap on a word in the script. */
          click(w0().querySelector('[data-el="match-sound"]'));
          await sleep(25);
          met.playPicks = isOn(w0()) && !isPaired(w0());
          click(m0());
          await sleep(25);
          const paired = isPaired(w0());
          /* Played again once paired, it only plays: the pair is kept. */
          click(w0().querySelector('[data-el="match-sound"]'));
          await sleep(25);
          met.playKeepsPair = paired && isPaired(w0()) && !isOn(w0());
          /* With a word in the script held, playing a recording only plays
             it: nothing is paired, and the word stays held. */
          const free = /** @type {Element} */ (
            [...host.querySelectorAll('[data-el="match-meaning"]')].find((el) => !el.classList.contains("paired"))
          );
          click(free);
          await sleep(25);
          click(w1().querySelector('[data-el="match-sound"]'));
          await sleep(25);
          met.playLeavesMeaning = isOn(free) && !isOn(w1()) && !isPaired(w1());
          click(free);
          await sleep(25);
          /* Tapping the tile itself is as it was: a paired recording lets
             go and is left held, and one more tap puts it down before the
             grid is played through. */
          click(w0());
          await sleep(25);
          met.unpairs = !isPaired(w0()) && isOn(w0());
          click(w0());
          await sleep(25);
          met.tapPutsDown = !isOn(w0());
        }
        const seen = await playGrid();
        if (sounds) {
          met.soundVerdict = ((host.querySelector('[data-el="verdict"]') || {}).textContent || "").trim();
          met.learnMore = !!host.querySelector('[data-el="also-heading"]');
          met.marked = !!seen && !!seen.marked;
        }
      }
      await sleep(120);
      if (!host.querySelector('[data-el="verdict"]')) {
        click(host.querySelector('[data-el="check-button"]'));
        await sleep(200);
      }
      /* The answer's picture is read from storage, so give it a moment
         rather than look once — a busy machine can be slower than 200ms. */
      if (pics) {
        for (let t = 0; t < 20 && !host.querySelector(".at-picture.answer"); t++) await sleep(50);
        if (host.querySelector(".at-picture.answer")) met.answerPicture += 1;
      }
      click([...host.querySelectorAll("button")].find((b) => /^Continue$/.test((b.textContent || "").trim())));
      await sleep(200);
    }
    r.unmount();
    host.remove();
    /* Until the app put away has finished writing. Its last save lands
       after the unmount, and a fixed fifth of a second was only sometimes
       long enough: when it was not, that save landed on top of the next
       walk's document and the words went into it with this walk's
       answers instead of the levels it set. */
    const KEY = "arabic-trainer:arabic-trainer-v3";
    let was = localStorage.getItem(KEY);
    for (let t = 0, still = 0; t < 40 && still < 4; t++) {
      await sleep(100);
      const now = localStorage.getItem(KEY);
      still = now === was ? still + 1 : 0;
      was = now;
    }
    return met;
  };

  /* The new words alone, with no course material: the server's own lesson
     words — a frame, a book and its plural — otherwise arrive on start and
     take the session over, so whether a picture question came up at all
     turned on how the shared die had been rolled by every walk above. The
     walks after this one keep them, since the grid of recordings is
     filled from them. */
  materialQuiet = true;
  const fresh = await walk([0, 1, 2, 3, 4].map((i) => pictured(i)));
  materialQuiet = false;
  check("new words with a picture are asked to hear the word and choose its picture",
    fresh.chooseImage > 0, JSON.stringify(fresh));
  check("out of four pictures, each drawn",
    fresh.tiles === 4, JSON.stringify(fresh));
  check("and the answer shows the picture that was wanted",
    fresh.answerPicture > 0, JSON.stringify(fresh));

  const second = await walk([0, 1, 2, 3, 4].map((i) => pictured(i, upTo2)));
  check("words known by ear are asked to choose the word a picture shows",
    second.promptPicked > 0, JSON.stringify(second));
  const fourth = await walk([0, 1, 2, 3, 4].map((i) => pictured(i, upTo4)));
  check("and, known further, to write it from the picture",
    fourth.promptWritten > 0, JSON.stringify(fourth));
  check("a word with one form is written from its picture with nothing under it",
    fourth.writtenTags.length > 0 && fourth.writtenTags.every((t) => t === ""), JSON.stringify(fourth.writtenTags));
  /* A picture of one lemon did not say whether ليمونة or ليمون was
     wanted, and a learner reported it twice (0.660): on a card with
     another count, the count is said under the picture. */
  const base = pictured(0, upTo4);
  const lemon = { ...base, forms: [
    { ...base.forms[0], ar: "ليمونة", en: "lemon", lat: "laymoone", number: "singular", gender: "feminine" },
    { ...base.forms[0], id: "pic0-f1", ar: "ليمون", en: "lemons", lat: "laymoon", number: "plural", gender: "masculine", recs: [] },
  ] };
  const counted = await walk([lemon]);
  check("on a card with a singular and a plural, the picture says which is wanted",
    counted.writtenTags.length > 0 && counted.writtenTags.every((t) => /^(singular|plural)$/.test(t)), JSON.stringify(counted.writtenTags));
  /* Known by ear and every other second-level question passed, the one
     left to ask is the grid of recordings: a play button for each word, the
     words in the script beside them, and no English anywhere. */
  const byEar = known([...level1, "match", "en2pick", "img2pick", "ctx2pick"]);
  const heardGrid = await walk([0, 1, 2, 3, 4].map((i) => pictured(i, byEar)));
  check("words known by ear are asked to match each recording to its word",
    heardGrid.soundGrids > 0, JSON.stringify(heardGrid));
  check("five recordings, as the word grid has five words",
    heardGrid.soundTiles === 5, JSON.stringify(heardGrid));
  check("the other column is the words in the script, with no meaning on the screen",
    heardGrid.wordsInScript && heardGrid.noEnglish, JSON.stringify(heardGrid));
  check("tapping a paired recording lets go of its pair, as a word tile does",
    heardGrid.unpairs, JSON.stringify(heardGrid));
  check("its play button plays the recording and picks it up, ready to pair",
    heardGrid.playPicks, JSON.stringify(heardGrid));
  check("played again once paired, a recording keeps its pair",
    heardGrid.playKeepsPair, JSON.stringify(heardGrid));
  check("with a word held, playing a recording pairs nothing and the word stays held",
    heardGrid.playLeavesMeaning, JSON.stringify(heardGrid));
  check("and tapping a held recording outside its play button puts it down",
    heardGrid.tapPutsDown, JSON.stringify(heardGrid));
  check("the grid is marked, and a miss is told the right words are shown",
    heardGrid.marked && !/meanings/.test(heardGrid.soundVerdict), JSON.stringify(heardGrid));
  check("and there is no Learn more under it",
    !heardGrid.learnMore, JSON.stringify(heardGrid));
  check("and nothing threw while the pictures were practised",
    errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- the missing word in a text ----

   A text in the language alone — no meaning, no pronunciation — already
   read through, so the next thing it asks is a word taken out of one of
   its sentences: chosen out of four, and once that is solid, typed. Each
   walk starts the app cold on its own document, as the picture walks do. */
{
  const before = errors.length;
  const KEY = "arabic-trainer:arabic-trainer-v3";
  const sentences = ["ذهبت إلى المدرسة اليوم", "كان الطقس جميلا جدا", "رجعت إلى البيت مساء"];
  const solid = { phase: "review", reps: 4, interval: 9, ease: 2.5, due: Date.now() + 5 * 86400000,
    right: 4, wrong: 0, hist: [1, 1, 1, 1], updated: Date.now() };
  /** @param {Record<string, any>} s */
  const textCard = (s) => ({
    id: "gaptext", kind: "dialog", sceneKind: "text", tags: ["Texts"], created: 1, updated: Date.now(),
    forms: [{ id: "gaptext", ar: "", en: "", lat: "", s }],
    speakers: [], you: null,
    lines: sentences.map((ar, i) => ({ id: `gl${i}`, who: 0, ar, en: "", lat: "", recs: [], s: {} })),
  });
  /* The word a prompt is missing: the one that, put in the blank, makes
     one of the sentences. */
  /** @param {string} prompt @param {string[]} words */
  const fits = (prompt, words) => words.find((w) => sentences.includes(prompt.replace("____", w))) || "";
  /** @param {any[]} items @param {(host: HTMLElement, typeIn: (v: string) => void) => Promise<Record<string, any>>} answer */
  const walk = async (items, answer) => {
    remoteDocs.clear();
    localStorage.setItem(KEY, JSON.stringify({
      version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items,
    }));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    const startBtn = () => [...host.querySelectorAll("button")].find((b) => /^Practice(?! this)/.test((b.textContent || "").trim()));
    for (let t = 0; t < 100 && !startBtn(); t++) await sleep(100);
    click(startBtn());
    await pastCaughtUp();
    for (let t = 0; t < 50 && !host.querySelector(".at-instruction"); t++) await sleep(100);
    const typeIn = (/** @type {string} */ value) => {
      const el = /** @type {any} */ (host.querySelector('[data-el="answer-input"]'));
      if (!el) return;
      const setter = must(must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "value").set, "setter");
      setter.call(el, value);
      el.dispatchEvent(new w.Event("input", { bubbles: true }));
    };
    const seen = await answer(host, typeIn);
    r.unmount();
    host.remove();
    let was = localStorage.getItem(KEY);
    for (let t = 0, still = 0; t < 40 && still < 4; t++) {
      await sleep(100);
      const now = localStorage.getItem(KEY);
      still = now === was ? still + 1 : 0;
      was = now;
    }
    return seen;
  };
  const text = (/** @type {Element | null} */ el) => ((el && el.textContent) || "").trim();
  const prompt = (/** @type {HTMLElement} */ host) => text(host.querySelector('[data-el="question-prompt-text"]'));
  const verdictOf = (/** @type {HTMLElement} */ host) => text(host.querySelector('[data-el="verdict"]'));

  materialQuiet = true;
  /* What the sentences were introduced as, before their first question. */
  /** @type {{ instruction: string, scene: string, meaning: string, said: string, shut: string, hint: string }[]} */
  const introduced = [];
  /* The session may open on something else about the text — a sentence
     met before its first question, or another question about it — so it
     is walked on with "I've read it" and "I don't know" until the question
     wanted comes up. */
  const reach = async (/** @type {HTMLElement} */ host, /** @type {RegExp} */ wanted) => {
    const button = (/** @type {RegExp} */ re) =>
      [...host.querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim()));
    for (let n = 0; n < 16; n++) {
      if (wanted.test(text(host.querySelector(".at-instruction")))) return true;
      const read = button(/^(I.ve read it|Carry on)$/);
      if (read) {
        /* The sentence alone at first; its meaning and how it sounds wait
           behind one tap on it (0.794). */
        const shut = text(host.querySelector('[data-el="scene-text-meaning"]')) + text(host.querySelector('[data-el="scene-text-said"]'));
        const hint = text(host.querySelector('[data-el="scene-tap-hint"]'));
        /* Once for how it sounds, again for what it means (0.797); a
           sentence with no pronunciation written goes straight to its
           meaning. */
        click(host.querySelector('.at-scenetext[aria-expanded="false"]'));
        await sleep(60);
        const said = text(host.querySelector('[data-el="scene-text-said"]'));
        if (said) {
          click(host.querySelector('.at-scenetext[aria-expanded="true"]'));
          await sleep(60);
        }
        introduced.push({
          instruction: text(host.querySelector(".at-instruction")),
          scene: text(host.querySelector('[data-el="scene-text"]')),
          meaning: text(host.querySelector('[data-el="scene-text-meaning"]')),
          said: said || text(host.querySelector('[data-el="scene-text-said"]')),
          shut, hint,
        });
        click(read);
        await sleep(300);
        continue;
      }
      const dunno = button(/^I don.t know$/);
      /* Read through: one tap on an answer moves on by itself (0.822). */
      const self = host.querySelector('[data-el="answer-self"]');
      if (self) {
        click(self);
        await sleep(SELF_WAIT);
        continue;
      }
      if (dunno) click(dunno);
      else return false;
      await sleep(200);
      const onward = button(/^(Continue|Next)$/);
      if (!onward) return false;
      click(onward);
      await sleep(300);
    }
    return false;
  };
  const chosen = await walk([textCard({ dlgwhole: { ...solid } })], async (host) => {
    await reach(host, /Which word is missing/);
    const out = {
      instruction: text(host.querySelector(".at-instruction")), prompt: prompt(host), tiles: /** @type {string[]} */ ([]),
      verdict: "", after: "", filled: "", want: "", right: /** @type {string[]} */ ([]), wrong: 0, repeated: false,
    };
    const choices = host.querySelector('[data-el="answer-choices"]');
    if (!choices) return out;
    const buttons = [...choices.querySelectorAll("button")];
    out.tiles = buttons.map((b) => text(b));
    const want = fits(out.prompt, out.tiles);
    click(buttons.find((b) => text(b) === want) || null);
    await sleep(60);
    click(host.querySelector('[data-el="check-button"]'));
    await sleep(250);
    out.verdict = verdictOf(host);
    out.after = prompt(host);
    out.filled = text(host.querySelector('[data-el="question-prompt-filled"]'));
    out.want = want || "";
    out.right = [...choices.querySelectorAll(".at-reply.right")].map((b) => text(b).replace(/^✓/, "").trim());
    out.wrong = choices.querySelectorAll(".at-reply.wrong").length;
    out.repeated = !!host.querySelector('[data-el="answer-value"]');
    return out;
  });
  check("a text already read asks for a word taken out of one of its sentences",
    /Which word is missing/.test(chosen.instruction) && /____/.test(chosen.prompt), JSON.stringify(chosen));
  check("showing that one sentence and not the whole text",
    sentences.some((t) => chosen.prompt.split("____").every((/** @type {string} */ part) => t.includes(part.trim()))) &&
      !sentences.every((t) => chosen.prompt.includes(t.split(" ")[0])),
    chosen.prompt);
  check("out of four words, all from the text itself",
    chosen.tiles.length === 4 && chosen.tiles.every((/** @type {string} */ t) => sentences.some((s) => s.split(" ").includes(t))),
    chosen.tiles.join(" | "));
  check("and only the answer missing from the sentence on screen, so it cannot be found by elimination",
    chosen.tiles.filter((/** @type {string} */ t) => !chosen.prompt.split(" ").includes(t)).length === chosen.tiles.length,
    `${chosen.prompt} / ${chosen.tiles.join(" | ")}`);
  check("and none of them a word of one or two letters",
    chosen.tiles.every((/** @type {string} */ t) => t.length >= 3), chosen.tiles.join(" | "));
  check("choosing the word that fits is marked right, and the sentence is shown whole",
    /Correct|Good job|Nicely done|Great/.test(chosen.verdict) && sentences.includes(chosen.after),
    `${chosen.verdict} / ${chosen.after}`);
  check("with the word that went in highlighted in it, and the right option marked green and nothing red",
    chosen.filled !== "" && chosen.filled === chosen.want && chosen.right.length === 1 && chosen.right[0] === chosen.want && chosen.wrong === 0,
    JSON.stringify({ filled: chosen.filled, want: chosen.want, right: chosen.right, wrong: chosen.wrong }));

  const typed = await walk([textCard({ dlgwhole: { ...solid }, gap2pick: { ...solid } })], async (host, typeIn) => {
    await reach(host, /Fill the gap/);
    const out = { instruction: text(host.querySelector(".at-instruction")), prompt: prompt(host), choices: false, input: false, verdict: "", filled: "", want: "" };
    out.choices = !!host.querySelector('[data-el="answer-choices"]');
    out.input = !!host.querySelector('[data-el="answer-input"]');
    if (!out.input) return out;
    const words = sentences.flatMap((s) => s.split(" "));
    out.want = fits(out.prompt, words) || "";
    typeIn(out.want);
    await sleep(60);
    click(host.querySelector('[data-el="check-button"]'));
    await sleep(250);
    out.verdict = verdictOf(host);
    out.filled = text(host.querySelector('[data-el="question-prompt-filled"]'));
    return out;
  });
  /* The same text with each sentence's meaning written beside it. */
  const meanings = ["I went to school today", "The weather was very nice", "I came home in the evening"];
  /** @param {Record<string, any>} st */
  const meantCard = (st) => {
    const card = textCard(st);
    card.lines = card.lines.map((/** @type {any} */ l, /** @type {number} */ i) => ({ ...l, en: meanings[i] }));
    return card;
  };
  const meaningOf = (/** @type {string} */ ar) => meanings[sentences.indexOf(ar)] || "";
  const toMeaning = await walk([meantCard({ dlgwhole: { ...solid } })], async (host) => {
    await reach(host, /What does it mean/);
    const out = { instruction: text(host.querySelector(".at-instruction")), prompt: prompt(host), tiles: /** @type {string[]} */ ([]), verdict: "" };
    const choices = host.querySelector('[data-el="answer-choices"]');
    if (!choices) return out;
    const buttons = [...choices.querySelectorAll("button")];
    out.tiles = buttons.map((b) => text(b));
    click(buttons.find((b) => text(b) === meaningOf(out.prompt)) || null);
    await sleep(60);
    click(host.querySelector('[data-el="check-button"]'));
    await sleep(250);
    out.verdict = verdictOf(host);
    return out;
  });
  const toSentence = await walk([meantCard({ dlgwhole: { ...solid }, sen2en: { ...solid } })], async (host) => {
    await reach(host, /Which sentence means this/);
    const out = { instruction: text(host.querySelector(".at-instruction")), prompt: prompt(host), tiles: /** @type {string[]} */ ([]), verdict: "" };
    const choices = host.querySelector('[data-el="answer-choices"]');
    if (!choices) return out;
    const buttons = [...choices.querySelectorAll("button")];
    out.tiles = buttons.map((b) => text(b));
    click(buttons.find((b) => text(b) === sentences[meanings.indexOf(out.prompt)]) || null);
    await sleep(60);
    click(host.querySelector('[data-el="check-button"]'));
    await sleep(250);
    out.verdict = verdictOf(host);
    return out;
  });
  const clued = await walk(
    [meantCard({ dlgwhole: { ...solid }, sen2en: { ...solid }, gap2pick: { ...solid }, en2sen: { ...solid } })],
    async (host) => {
      await reach(host, /Fill the gap/);
      return {
        instruction: text(host.querySelector(".at-instruction")),
        prompt: prompt(host),
        clue: text(host.querySelector('[data-el="question-prompt-meaning"]')),
      };
    },
  );
  const chosenMeant = await walk([meantCard({ dlgwhole: { ...solid }, sen2en: { ...solid }, en2sen: { ...solid } })], async (host) => {
    await reach(host, /Which word is missing/);
    const out = {
      instruction: text(host.querySelector(".at-instruction")), before: "", after: "", meaning: "", above: "",
      wrongPick: false, pickRed: false, rightGreen: 0, filled: "", rightWord: "", repeated: false,
    };
    const choices = host.querySelector('[data-el="answer-choices"]');
    if (!choices) return out;
    out.before = text(host.querySelector('[data-el="question-prompt-meaning"]'));
    /* A wrong word, on purpose, where one can be told from the sentence. */
    const tiles = [...choices.querySelectorAll("button")];
    const blanked = prompt(host);
    const want = fits(blanked, tiles.map((b) => text(b)));
    const pick = tiles.find((b) => text(b) !== want) || tiles[0];
    out.wrongPick = !!want && text(pick) !== want;
    click(pick);
    await sleep(60);
    click(host.querySelector('[data-el="check-button"]'));
    await sleep(250);
    out.pickRed = !!pick && pick.classList.contains("wrong") && !!pick.querySelector('[data-el="answer-choice-wrong"]');
    out.rightGreen = choices.querySelectorAll(".at-reply.right").length;
    out.rightWord = text(choices.querySelector(".at-reply.right")).replace(/^✓/, "").trim();
    out.filled = text(host.querySelector('[data-el="question-prompt-filled"]'));
    out.repeated = !!host.querySelector('[data-el="answer-value"]');
    out.after = prompt(host);
    out.meaning = text(host.querySelector('[data-el="answer-meaning"]'));
    out.above = text(host.querySelector('[data-el="question-prompt-meaning"]'));
    return out;
  });
  /* A word of two tokens with a letter glued to its front, as reported
     (0.660): جمعية لحقوق الإنسان showed as "جمعية ____", the ل gone from
     the sentence and from every tile. */
  /* Everything a word is asked but the one wanted here already solid, so
     the session's one question about it is the gap. */
  const doneBut = (/** @type {string} */ open) => Object.fromEntries(
    ["ar2pick", "ar2en", "match", "en2pick", "tr2ar", "en2ar", "ctx2pick", "ctx2ar", "dlgwhole"]
      .filter((t) => t !== open).map((t) => [t, { ...solid }]));
  /** @param {string} id @param {string} ar @param {string} en @param {Record<string, any>} [extra] */
  const wordCard = (id, ar, en, extra = {}) => ({
    id, category: "noun", tags: ["Words"], created: 1, updated: Date.now(), uses: [],
    forms: [{ id, ar, en, lat: "", s: doneBut("ctx2pick") }],
    ...extra,
  });
  const glued = await walk([
    wordCard("w-rights", "حقوق الإنسان", "human rights"),
    wordCard("w-donkey", "حمار", "donkey"),
    wordCard("w-sister", "أختي", "my sister"),
    wordCard("w-house", "بيت", "house"),
    { id: "p-rights", tags: ["Phrases"], created: 1, updated: Date.now(), uses: ["w-rights"],
      forms: [{ id: "p-rights", ar: "جمعية لحقوق الإنسان", en: "human rights organization", lat: "", s: doneBut("") }] },
  ], async (host, typeIn) => {
    /* The phrase card is asked about too; given up on until the gap comes,
       chosen or typed — both show the same gapped phrase. */
    const GAP = /Which word is missing|Fill the gap/;
    for (let n = 0; n < 20 && !GAP.test(text(host.querySelector(".at-instruction"))); n++) {
      const giveUp = host.querySelector('[data-el="dont-know-button"]');
      if (!giveUp) break;
      click(giveUp);
      await sleep(250);
      click([...host.querySelectorAll("button")].find((b) => /^(Continue|Next)$/.test(text(b))) || null);
      await sleep(300);
    }
    const out = { reached: GAP.test(text(host.querySelector(".at-instruction"))), prompt: prompt(host), tiles: /** @type {string[]} */ ([]), filled: "", after: "" };
    const choices = host.querySelector('[data-el="answer-choices"]');
    if (choices) {
      const buttons = [...choices.querySelectorAll("button")];
      out.tiles = buttons.map((b) => text(b));
      click(buttons.find((b) => text(b) === "حقوق الإنسان") || null);
    } else typeIn("حقوق الإنسان");
    await sleep(60);
    click(host.querySelector('[data-el="check-button"]'));
    await sleep(250);
    out.filled = text(host.querySelector('[data-el="question-prompt-filled"]'));
    out.after = prompt(host);
    return out;
  });
  check("a word of two tokens keeps the letter glued to its front outside the gap",
    glued.reached && glued.prompt === "جمعية ل____" && (!glued.tiles.length || glued.tiles.includes("حقوق الإنسان")), JSON.stringify(glued));
  check("and put back, the sentence is whole and only the word is marked",
    glued.filled === "حقوق الإنسان" && glued.after.replace(/\s+/g, " ").includes("جمعية لحقوق الإنسان"), JSON.stringify(glued));
  materialQuiet = false;
  check("each sentence of a new text is met on its own before it is asked, its meaning a tap away",
    introduced.length > 0 && introduced.every((m) =>
      /Read the sentence/.test(m.instruction) && sentences.includes(m.scene.replace(/\.$/, ""))) &&
      introduced.some((m) => meanings.includes(m.meaning.replace(/\.$/, ""))),
    JSON.stringify(introduced));
  check("and nothing but the sentence shows until it is tapped, with a line saying so",
    introduced.every((m) => m.shut === "" &&
      /* A sentence written with nothing but its words has nothing behind a
         tap, and no line saying there is. */
      (m.meaning || m.said ? /^Tap the sentence (to see|once for) /.test(m.hint) : m.hint === "")) &&
      introduced.some((m) => m.hint !== ""),
    JSON.stringify(introduced));
  check("a text with its meanings asks a sentence's meaning, chosen out of four",
    /What does it mean/.test(toMeaning.instruction) && sentences.includes(toMeaning.prompt) &&
      toMeaning.tiles.length === 3 && toMeaning.tiles.every((/** @type {string} */ t) => meanings.includes(t)),
    JSON.stringify(toMeaning));
  check("and choosing the right meaning is marked right",
    /Correct|Good job|Nicely done|Great/.test(toMeaning.verdict), toMeaning.verdict);
  check("then the other way: the meaning shown, the sentence chosen",
    /Which sentence means this/.test(toSentence.instruction) && meanings.includes(toSentence.prompt) &&
      toSentence.tiles.every((/** @type {string} */ t) => sentences.includes(t)),
    JSON.stringify(toSentence));
  check("and choosing the right sentence is marked right",
    /Correct|Good job|Nicely done|Great/.test(toSentence.verdict), toSentence.verdict);
  check("typing a missing word shows the sentence's meaning as the clue",
    /Fill the gap/.test(clued.instruction) && /____/.test(clued.prompt) &&
      clued.clue !== "" && meanings.some((m) => clued.clue.includes(m)),
    JSON.stringify(clued));
  /* Under the sentence once answered, and not again under the verdict
     (0.835): the line used to move down there, which the owner found
     unnecessary. */
  check("choosing a missing word keeps the sentence's meaning back, then shows it under the sentence, not under the verdict",
    /Which word is missing/.test(chosenMeant.instruction) && chosenMeant.before === "" &&
      sentences.includes(chosenMeant.after) && chosenMeant.above.includes(meaningOf(chosenMeant.after)) &&
      chosenMeant.above !== "" && chosenMeant.meaning === "",
    JSON.stringify(chosenMeant));
  check("a wrong pick turns red, the right word green, and the right word is in the sentence, highlighted, and not written out again",
    chosenMeant.wrongPick && chosenMeant.pickRed && chosenMeant.rightGreen === 1 &&
      chosenMeant.filled === chosenMeant.rightWord && chosenMeant.filled !== "" && !chosenMeant.repeated,
    JSON.stringify(chosenMeant));
  check("once choosing it is solid, the missing word is typed instead",
    /Fill the gap/.test(typed.instruction) && typed.input && !typed.choices && /____/.test(typed.prompt),
    JSON.stringify(typed));
  check("and typing the word that fits is marked right",
    /Correct|Good job|Nicely done|Great/.test(typed.verdict), typed.verdict);
  check("and the typed word is highlighted in the sentence put back too",
    typed.filled !== "" && typed.filled === typed.want, JSON.stringify({ filled: typed.filled, want: typed.want }));
  /* The whole text with words missing (0.841): the teacher hid the first
     two words of each sentence; met for the first time, two of the six
     are taken out, and the words are put back from tiles in order. */
  /** @param {Record<string, any>} st */
  const holedCard = (st) => {
    const card = textCard(st);
    card.lines = card.lines.map((/** @type {any} */ l) => ({ ...l, holes: [0, 1] }));
    return card;
  };
  const solidAll = Object.fromEntries(["dlgwhole", "gap2pick", "gap2ar", "sen2en", "en2sen"].map((t) => [t, { ...solid }]));
  const holed = await walk([holedCard(solidAll)], async (host) => {
    await reach(host, /Put the missing words back/);
    const out = { instruction: text(host.querySelector(".at-instruction")), holes: 0, tiles: /** @type {string[]} */ ([]),
      want: /** @type {string[]} */ ([]), checkOff: false, verdict: "", right: 0, missed: 0, shown: false };
    const box = host.querySelector('[data-el="answer-holes"]');
    if (!box) return out;
    out.holes = box.querySelectorAll(".at-hole").length;
    /* The word each hole stands for: the line read with its holes as
       wildcards, matched against the sentences. */
    for (const line of box.querySelectorAll(".at-holesline")) {
      const parts = [...line.children].map((c) => (c.classList.contains("at-hole") ? null : c.textContent || ""));
      const re = new RegExp(`^${parts.map((p) => (p === null ? "(\\S+)" : p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))).join("")}$`);
      const m = sentences.map((t) => t.match(re)).find(Boolean);
      if (m) out.want.push(...m.slice(1));
    }
    const tiles = () => [...host.querySelectorAll('[data-el="answer-hole-tile"]')];
    out.tiles = tiles().map((b) => text(b));
    out.checkOff = !!(/** @type {any} */ (host.querySelector('[data-el="check-button"]')) || {}).disabled;
    for (const word of out.want) {
      click(tiles().find((b) => text(b) === word && !(/** @type {any} */ (b)).disabled) || null);
      await sleep(60);
    }
    click(host.querySelector('[data-el="check-button"]'));
    await sleep(250);
    out.verdict = verdictOf(host);
    const shown = host.querySelector('[data-el="answer-holes-shown"]');
    out.shown = !!shown;
    out.right = shown ? shown.querySelectorAll(".at-hole.right").length : 0;
    out.missed = shown ? shown.querySelectorAll(".at-hole.missed").length : 0;
    return out;
  });
  check("a text with words to hide asks for the whole text with two of them missing, the first time",
    /Put the missing words back/.test(holed.instruction) && holed.holes === 2 && holed.want.length === 2, JSON.stringify(holed));
  check("with a tile for each missing word, and Check waiting until every hole is filled",
    holed.tiles.length === 2 && holed.want.every((/** @type {string} */ w) => holed.tiles.includes(w)) && holed.checkOff,
    JSON.stringify(holed));
  check("and putting them back in order is marked right, every hole shown right",
    /Correct|Good job|Nicely done|Great/.test(holed.verdict) && holed.shown && holed.right === 2 && holed.missed === 0,
    JSON.stringify(holed));
  /* A text's song (0.843): a player above the whole text where it is read,
     never over one sentence, and on the holes only once answered. jsdom
     plays nothing, so what is checked is what is on screen. */
  const SONG = { clips: ["5".repeat(64)], name: "School song", secs: 220 };
  /* Each walk's text under a name of its own, so nothing met in an
     earlier walk of a text by the same name carries over. */
  let fresh = 0;
  /** @param {any} card */
  const renamed = (card) => {
    const id = `songtext${++fresh}`;
    return { ...card, id, forms: card.forms.map((/** @type {any} */ f) => ({ ...f, id })),
      lines: card.lines.map((/** @type {any} */ l, /** @type {number} */ i) => ({ ...l, id: `${id}-l${i}` })) };
  };
  /** @param {any} card */
  const sungOf = (card) => ({ ...renamed(card), song: SONG });
  /** @param {HTMLElement} host */
  const playerOf = (host) => {
    const el = host.querySelector('[data-el="song"]');
    if (!el) return null;
    const bar = /** @type {any} */ (el.querySelector('input[type="range"]'));
    return {
      play: !!el.querySelector('button[aria-label="Play the song"]'),
      barOff: !!bar && !!bar.disabled,
      time: text(el.querySelector(".at-songtime")),
      /* Its name over it where it leads the screen (0.845), or at its foot. */
      name: text(el.querySelector('[data-el="song-name"]')) || text(el.querySelector(".at-songname")),
    };
  };
  /* Every screen of a new text, walked on as `reach` walks: how many of
     its sentences show, and the player, if there is one. */
  /** @param {any} card @param {RegExp | null} [stop] */
  const screensOf = (card, stop = null) => walk([card], async (host) => {
    /** @type {{ instruction: string, lines: number, player: any, prompt: string, rows: number }[]} */
    const seen = [];
    const button = (/** @type {RegExp} */ re) =>
      [...host.querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim()));
    /* Far enough to meet the whole text: a session is shuffled, and other
       material can come first. */
    for (let n = 0; n < 40; n++) {
      const instruction = text(host.querySelector(".at-instruction"));
      if (!instruction) break;
      /* A text is one paragraph: how many of its sentences are in it. */
      const scene = text(host.querySelector('[data-el="scene-text"]')) || prompt(host);
      seen.push({ instruction, lines: scene ? sentences.filter((t) => scene.includes(t)).length : 0, player: playerOf(host), prompt: scene.slice(0, 40),
        rows: host.querySelectorAll('[data-el="song-line"]').length });
      if (stop && stop.test(instruction)) break;
      const read = button(/^(I.ve read it|Carry on)$/);
      const self = host.querySelector('[data-el="answer-self"]');
      if (read) click(read);
      else if (self) {
        click(self);
        await sleep(SELF_WAIT);
        continue;
      } else {
        const dunno = button(/^I don.t know$/);
        if (!dunno) break;
        click(dunno);
        await sleep(200);
        const onward = button(/^(Continue|Next|Got it)$/);
        if (!onward) break;
        click(onward);
      }
      await sleep(300);
    }
    return seen;
  });
  /** @type {{ instruction: string, lines: number, player: any, rows: number }[]} */
  const sungScreens = /** @type {any} */ (await screensOf(sungOf(meantCard({}))));
  const oneSung = sungScreens.filter((x) => x.lines === 1);
  /* Wherever the walk met the whole text, the player is there in full.
     Whether a walk meets it is up to the session — shuffled, sharing the
     day's new material with the rest of this run — so it is not required
     here; the emulated phone showed it (see PLAN-song-file.md, Progress). */
  const metWhole = sungScreens.filter((x) => x.lines === sentences.length);
  /** @param {any} p */
  const full = (p) => !!p && p.play && p.barOff && p.time === "0:00 / 3:40" && p.name === "School song";
  check("a text with a song has its player above the whole text, wherever it is met: play, the bar waiting, and how long it is",
    metWhole.every((x) => full(x.player)), JSON.stringify(sungScreens));
  check("and none over a sentence of it, met or asked",
    oneSung.length > 0 && oneSung.every((x) => !x.player), JSON.stringify(sungScreens));
  /** @type {{ instruction: string, lines: number, player: any }[]} */
  const plainScreens = /** @type {any} */ (await screensOf(renamed(meantCard({}))));
  check("a text without a song shows no player anywhere",
    plainScreens.length > 0 && plainScreens.every((x) => !x.player), JSON.stringify(plainScreens));
  /* A text timed to its song (0.844): wherever the whole text is met, a
     line to a row and none lit before play; a song with no timing keeps
     the paragraph. */
  const timedText = sungOf(meantCard({}));
  timedText.lines = timedText.lines.map((/** @type {any} */ l, /** @type {number} */ i) => ({ ...l, at: [10 + i * 20] }));
  /** @type {{ wholes: number, rows: number[], lit: number }} */
  const timedSeen = { wholes: 0, rows: [], lit: 0 };
  await walk([timedText], async (host) => {
    const button = (/** @type {RegExp} */ re) =>
      [...host.querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim()));
    for (let n = 0; n < 40; n++) {
      if (!text(host.querySelector(".at-instruction"))) break;
      if (host.querySelector('[data-el="song"]') && !host.querySelector('[data-el="answer-holes"]')) {
        timedSeen.wholes += 1;
        timedSeen.rows.push(host.querySelectorAll('[data-el="song-line"]').length);
        timedSeen.lit += host.querySelectorAll('[data-el="song-line"].lit').length;
      }
      const read = button(/^(I.ve read it|Carry on)$/);
      const self = host.querySelector('[data-el="answer-self"]');
      if (read) click(read);
      else if (self) {
        click(self);
        await sleep(SELF_WAIT);
        continue;
      } else {
        const dunno = button(/^I don.t know$/);
        if (!dunno) break;
        click(dunno);
        await sleep(200);
        const onward = button(/^(Continue|Next|Got it)$/);
        if (!onward) break;
        click(onward);
      }
      await sleep(300);
    }
    return {};
  });
  check("a text timed to its song is shown a line to a row wherever it is met whole, none lit before play",
    timedSeen.rows.every((n) => n === sentences.length) && timedSeen.lit === 0, JSON.stringify(timedSeen));
  check("and a song with no timing keeps the paragraph: no line rows anywhere",
    sungScreens.every((x) => x.rows === 0), JSON.stringify(sungScreens));
  /* The first round of a song's missing words is put back by ear (0.846,
     the owner's 6a): the song is there while the words are put back. */
  const holedSung = await walk([sungOf(holedCard(solidAll))], async (host) => {
    await reach(host, /put the missing words back/i);
    const out = { instruction: text(host.querySelector(".at-instruction")), before: /** @type {any} */ (null), after: /** @type {any} */ (null) };
    out.before = playerOf(host);
    const tiles = () => [...host.querySelectorAll('[data-el="answer-hole-tile"]')];
    for (let n = 0; n < 6 && tiles().some((b) => !(/** @type {any} */ (b)).disabled); n++) {
      click(tiles().find((b) => !(/** @type {any} */ (b)).disabled) || null);
      await sleep(60);
    }
    click(host.querySelector('[data-el="check-button"]'));
    await sleep(250);
    out.after = playerOf(host);
    return out;
  });
  check("on a song's text with holes, the first round is listened to: the song while the words are put back, and after",
    /^Listen and put the missing words back$/.test(holedSung.instruction) && !!holedSung.before && holedSung.before.play && !!holedSung.after && holedSung.after.play,
    JSON.stringify(holedSung));
  /* Later rounds are from memory: no song until answered. */
  /* Answered once, and due again now. */
  const roundTwo = { ...solidAll, holes2pick: { ...solid, phase: "learning", step: 1, interval: 0, reps: 1, right: 1, hist: [1],
    due: Date.now() - 60000 } };
  const holedLater = await walk([sungOf(holedCard(roundTwo))], async (host) => {
    await reach(host, /put the missing words back/i);
    return { instruction: text(host.querySelector(".at-instruction")), before: playerOf(host) };
  });
  check("and a later round is put back from memory: no song until it is answered",
    /^Put the missing words back$/.test(holedLater.instruction) && !holedLater.before,
    JSON.stringify(holedLater));
  check("and nothing threw while the missing words were practised",
    errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- the review screens ----

   Driven directly, as the number system's screen is: a card's sentences
   listed as a student sees them, approved and struck and sent; a frame
   too wide to read narrowed instead; and a report struck from the list. */
{
  const { ReviewScreen, ReportsScreen } = await import(path.join(out, "review-sheet.js"));
  const { LANGUAGES } = await import(path.resolve("src/languages.ts"));
  const before = errors.length;
  const lang = LANGUAGES["ar-PS"];
  const name = (/** @type {number} */ i) => ({
    id: `n${i}`, lang: "ar-PS", fills: ["name"], drill: false, created: i, decks: [],
    forms: [{ id: `n${i}`, ar: `اسم${i}`, en: `Name${i}`, lat: `Name${i}` }],
  });
  const frame = {
    id: "f", lang: "ar-PS", sentence: true, created: 0, decks: ["d"], review: { ok: [], no: [] },
    forms: [{ id: "f", ar: "اسمي {{name}}", en: "my name is {{name}}", lat: "ismi {{name}}" }],
  };
  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  const sent = /** @type {any[]} */ ([]);
  const narrowedTo = /** @type {any[]} */ ([]);
  const up = () => {
    const all = [...document.querySelectorAll(".at-screen")];
    return all[all.length - 1] || host;
  };
  const buttonIn = (/** @type {RegExp} */ re) =>
    [...up().querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim()));
  const drawReview = (/** @type {any[]} */ pool, /** @type {any} */ card) =>
    r.render(React.createElement(ReviewScreen, {
      card, cards: pool, lang, onClose() {},
      onReview: async (/** @type {any} */ change) => { sent.push(change); },
      onNarrow: async (/** @type {any[]} */ changed) => { narrowedTo.push(changed); },
    }));

  const three = [0, 1, 2].map(name);
  drawReview([...three, frame], frame);
  await sleep(200);
  const rows = up().querySelectorAll(".at-reviewlist .at-askedline");
  check("the review screen lists every sentence a card makes", rows.length === 3, `${rows.length} rows`);
  check("each one waiting to start with", up().querySelectorAll(".at-askedline.wait").length === 3);
  click(rows[0].querySelector(".at-reviewmark.ok"));
  await sleep(50);
  click(up().querySelectorAll(".at-reviewlist .at-askedline")[1].querySelector(".at-reviewmark.no"));
  await sleep(50);

  /* The screen opens on the sentences still waiting, and one marked there
     stays in its place until the tab is changed — then each tab holds only
     its own. */
  /* Real tabs since 0.685, each its name with its count under it. */
  const tabOf = (/** @type {string} */ name) =>
    [...up().querySelectorAll('.at-reviewtabs [role="tablist"][aria-label="Which sentences"] [role="tab"]')].find((b) =>
      (b.firstChild?.textContent || "") === name);
  const listed = () => up().querySelectorAll(".at-reviewlist .at-askedline").length;
  check("the review screen opens on Waiting",
    tabOf("Waiting")?.getAttribute("aria-selected") === "true",
    [...up().querySelectorAll(".at-reviewtabs [role=tab]")].map((b) => b.textContent).join(" "));
  check("with how many are on each tab, after its name",
    ["Waiting", "Struck", "Approved", "All"].map((t) => tabOf(t)?.querySelector(".at-tabcount")?.textContent).join(" ") === "1 1 1 3",
    [...up().querySelectorAll(".at-reviewtabs [role=tab]")].map((b) => b.textContent).join(" "));
  check("and a sentence marked there stays where it was", listed() === 3, `${listed()} rows`);
  /** @type {[string, number][]} */
  const tabs = [["Waiting", 1], ["Struck", 1], ["Approved", 1], ["All", 3]];
  for (const [name, n] of tabs) {
    click(tabOf(name));
    await sleep(30);
    check(`${name} lists only its own sentences`, listed() === n,
      `${listed()} rows; tab says ${tabOf(name)?.textContent}`);
  }

  click(buttonIn(/^Save review$/));
  await sleep(100);
  check("and Save review sends one approved and one struck",
    sent.length === 1 && sent[0].ok.length === 1 && sent[0].no.length === 1, JSON.stringify(sent));

  /* Select all, let one go, strike the rest: the whole tab in two taps,
     with the one worth a second look left waiting. */
  r.render(React.createElement("div"));
  await sleep(30);
  drawReview([...three, frame], frame);
  await sleep(200);
  click(buttonIn(/^Select all 3$/));
  await sleep(30);
  const picks = [...up().querySelectorAll(".at-reviewlist .at-reviewpick")];
  check("Select all ticks every sentence on the tab",
    picks.length === 3 && picks.every((p) => /** @type {HTMLInputElement} */ (p).checked),
    `${picks.filter((p) => /** @type {HTMLInputElement} */ (p).checked).length} of ${picks.length} ticked`);
  click(picks[2]);
  await sleep(30);
  click(buttonIn(/^Strike 2 sentences$/));
  await sleep(50);
  check("and Strike marks the ticked ones, leaving the rest waiting",
    up().querySelectorAll(".at-askedline.no").length === 2 && up().querySelectorAll(".at-askedline.wait").length === 1,
    `${up().querySelectorAll(".at-askedline.no").length} struck, ${up().querySelectorAll(".at-askedline.wait").length} waiting`);
  click(buttonIn(/^Save review$/));
  await sleep(100);
  check("and the save sends the two struck", sent.length === 2 && sent[1].no.length === 2 && sent[1].ok.length === 0,
    JSON.stringify(sent[1] || null));

  const many = Array.from({ length: 320 }, (_, i) => name(i));
  drawReview([...many, frame], frame);
  await sleep(300);
  const saveBtn = /** @type {HTMLButtonElement | undefined} */ (buttonIn(/^Save review$/));
  check("a frame too wide to read offers no approval, and a blank to narrow",
    !!saveBtn && saveBtn.disabled && /Narrow a blank/.test(up().textContent || ""),
    (up().textContent || "").slice(0, 160).replace(/\s+/g, " "));
  const ticks = up().querySelectorAll(".at-narrowlist input[type=checkbox], .at-narrowlist [role=checkbox], .at-narrowlist button");
  click(ticks[0]);
  await sleep(50);
  const box = must(up().querySelector("#at-narrow-name"), "the group name box");
  const setValue = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "value").set;
  must(setValue, "setter").call(box, "friends");
  box.dispatchEvent(new w.Event("input", { bubbles: true }));
  await sleep(50);
  click(buttonIn(/^Narrow to/));
  await sleep(100);
  const done = narrowedTo[0] || [];
  check("narrowing renames the blank and tags the word ticked",
    done.length === 2 && done[0].forms[0].ar === "اسمي {{friends}}" && done[1].fills.includes("friends"),
    JSON.stringify(done.map((/** @type {any} */ c) => [c.id, c.fills, c.forms[0].ar])));

  const struck = /** @type {any[]} */ ([]);
  r.render(React.createElement(ReportsScreen, {
    flags: [{ id: "fl1", kind: "data", note: "", handle: "s", handleName: "Sara", cardId: "f", exercise: "ar2en",
      subId: null, language: "ar-PS", prompt: "اسمي اسم0", meaning: "my name is Name0", at: Date.now(),
      sentence: "0123456789abcdef" }],
    cards: [frame], languages: LANGUAGES, onClose() {},
    onStrike: (/** @type {any} */ f) => struck.push(f.id), onReview() {}, onDismiss() {},
  }));
  await sleep(200);
  click(buttonIn(/^Strike this sentence$/));
  await sleep(50);
  check("a report about a sentence strikes it in one tap", struck.length === 1, JSON.stringify(struck));
  check("and nothing threw on the review screens", errors.length === before, errors.slice(before, before + 3).join(" | "));
  r.unmount();
  host.remove();
}

/* ---- the language switch, in Teaching ----
   The switch Learning has, over what a teacher writes: a teacher with cards
   in two languages gets it above Teaching, and what it leaves off goes from
   Teaching's lists. Stored apart from Learning's, so the learner's own
   choice is left as it was.

   Last, and on an app of its own: the second language is served only while
   this runs, and nothing above has to be re-counted — or dealt another
   hand by the seeded chance — to make room for it. */
{
  const before = errors.length;
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items: [],
  }));
  teachesTwo = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  r.render(React.createElement(App));
  await sleep(1500);

  /* The modes are in the sheet behind where you are (0.601), so it is
     opened to reach them. */
  const spaceBtn = async (/** @type {RegExp} */ re) => {
    if (!document.querySelector(".at-wheremode")) click(host.querySelector('[data-el="where-you-are"]'));
    await sleep(200);
    return [...document.querySelectorAll(".at-wheremode")].find((b) => re.test(b.textContent || ""));
  };
  /* A teacher opens into Teaching; asked for it all the same, in case this
     device has not yet heard that they teach. */
  if (!host.querySelector(".at-screen.bare")) {
    click(await spaceBtn(/^Teach$/));
    await sleep(900);
  }
  const frame = () => host.querySelector(".at-screen.bare");
  const swBtn = () => (frame() || host).querySelector('[data-el="where-you-are"]');
  const sheet = () => document.querySelector(".at-wheresheet");
  const rows = () => [...document.querySelectorAll(".at-wheresheet .at-tickrow")];
  const listed = () => [...((frame() || host).querySelectorAll(".at-minicard"))]
    .map((t) => (t.textContent || "").replace(/\s+/g, " "));
  const hasHouse = () => listed().some((t) => /house/i.test(t));
  const learnOff = () => JSON.stringify((JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "{}").settings || {}).langsOff);
  /* Since 0.550 the space's cards are under Material, then its Cards tab. */
  const inFrame = (/** @type {RegExp} */ re) => [...host.querySelectorAll(".at-dock [role=tab]"), ...((frame() || host).querySelectorAll("button"))]
    .filter((b) => re.test((b.textContent || "").trim())).pop();
  click(inFrame(/^Material$/) || null);
  await sleep(500);
  click(inFrame(/^Cards$/) || null);
  await sleep(500);

  /* The languages are in the sheet behind where you are (0.601). */
  check("a teacher of two languages has the line that holds the language switch",
    !!swBtn(), "no line at the top of the page");
  check("and the line names Teaching", /Teaching/.test((swBtn() || {}).textContent || ""),
    ((swBtn() || {}).textContent || "").replace(/\s+/g, " "));
  check("and it lists the cards in both", hasHouse(), listed().length + " cards");
  click(swBtn());
  await sleep(200);
  check("it offers the languages taught, each with its cards",
    rows().length === 2 && rows().some((r) => /Vietnamese/.test(r.textContent || "")),
    rows().map((r) => (r.textContent || "").replace(/\s+/g, " ")).join(" · ") || "nothing opened");
  check("and says what switching one off does here",
    /doesn't change anything for your students/.test((sheet() || {}).textContent || ""),
    ((sheet() || {}).textContent || "").slice(0, 80));
  const shown = listed().length;
  const learnWas = learnOff();
  click(rows().find((r) => /Vietnamese/.test(r.textContent || "")));
  await sleep(300);
  check("switching Vietnamese off takes its card out of Teaching's list",
    !hasHouse() && listed().length === shown - 1, `${shown} before, ${listed().length} after`);
  check("and Arabic is what is left ticked",
    rows().filter((r) => String(!!(/** @type {any} */ (r.querySelector("input")) || {}).checked) === "true").map((r) => r.textContent || "").join("|").includes("Arabic")
      && rows().filter((r) => String(!!(/** @type {any} */ (r.querySelector("input")) || {}).checked) === "true").length === 1,
    rows().map((r) => `${r.textContent}:${String(!!(/** @type {any} */ (r.querySelector("input")) || {}).checked)}`).join(", "));
  check("and Learning's own choice is not touched by it", learnOff() === learnWas, `${learnWas} before, ${learnOff()} after`);
  click(rows().find((r) => /Vietnamese/.test(r.textContent || "")));
  await sleep(300);
  check("switching it back on brings the card back", hasHouse(), listed().length + " cards");
  click(sheet()?.closest(".at-modalback") || null);
  await sleep(200);
  check("and nothing threw on the way", errors.length === before, errors.slice(before, before + 3).join(" | "));
  r.unmount();
  host.remove();
  teachesTwo = false;
}

/* ---- a teacher's first sign-in on a device opens Teaching (0.706) ----
   No stored answer yet about whether they teach: the device opens in
   Learning, and when the first answer says they teach, it moves to
   Teaching by itself, without the switch being touched. */
{
  const before = errors.length;
  await sleep(1500);
  for (const k of Object.keys(localStorage)) {
    if (k.startsWith("arabic-trainer-teaches:")) localStorage.removeItem(k);
  }
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items: [],
  }));
  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  r.render(React.createElement(App));
  await sleep(2500);
  const said = (host.textContent || "").replace(/\s+/g, " ");
  check("a teacher's first sign-in on a device opens Teaching's Home, not Learning's",
    !!host.querySelector(".at-screen.bare") && /Your courses/.test(said) && !/Join a course to get started/.test(said),
    said.slice(0, 200));
  check("and nothing threw on the way", errors.length === before, errors.slice(before, before + 3).join(" | "));
  r.unmount();
  host.remove();
}

/* ---- a number at the top of its ladder ----

   A learner whose numbers are up to the top of their ladder, which in
   Arabic is asked from Arabic's own figures — ٣ for the word, ٤٧ for a
   stretch — and from nothing else, because that is what "learnt" waits
   on. Everything below the top is kept and not due; the top has never
   been answered, which is a learner from before it was asked this way.
   The questions further down show both figures, so no question on a
   number shows the English figures alone.

   Last in the file, because every walk shares one seeded sequence of
   chance and this one draws from it: anywhere earlier it would change
   what the walks after it are dealt. */
{
  const { readFileSync: readGolden } = await import("node:fs");
  const goldenNumbers = JSON.parse(readGolden(path.resolve("tests/golden/ar-PS.numbers.json"), "utf8")).system;
  const goldenTimes = JSON.parse(readGolden(path.resolve("tests/golden/ar-PS.times.json"), "utf8")).system;
  const { generate, isRangeSkill } = await import(path.resolve("src/numbers/generate.ts"));
  const { arComposer } = await import(path.resolve("src/numbers/ar-PS.ts"));
  const { arTimeComposer } = await import(path.resolve("src/numbers/ar-PS.time.ts"));
  const parts = generate({ composer: arComposer, sys: goldenNumbers, timeComposer: arTimeComposer, timeSys: goldenTimes, now: Date.now() })
    .items.filter(isRangeSkill).map((/** @type {any} */ it) => it.range.id);
  materialSystems = [goldenNumbers, goldenTimes];
  materialModules = [{
    id: "dn", title: "Numbers deck", lang: "ar-PS", owner: "t-1", cardIds: [], cardCount: 0,
    courseId: "c1", courseLanguage: "ar-PS", courses: [{ courseId: "c1", addedAt: 1 }], version: 1, parts,
  }];
  materialQuiet = true;
  localStorage.setItem("arabic-trainer:material", JSON.stringify({
    handle: account.handle, courses: [], decks: materialModules, systems: materialSystems,
    version: "v-numbers-figures", at: Date.now(),
  }));
  const { LANGUAGES: packs, TYPES: allTypes, levelOf: levelAt } = await import(path.resolve("src/languages.ts"));
  const { freshState: fresh } = await import(path.resolve("src/scheduler.ts"));
  const climbed = generate({
    composer: arComposer, sys: goldenNumbers, timeComposer: arTimeComposer,
    timeSys: goldenTimes, now: Date.now(), numerals: packs["ar-PS"].numerals,
  }).items;
  const keptBelow = () => Object.fromEntries(
    allTypes.filter((/** @type {string} */ t) => levelAt(t) < 4).map((/** @type {string} */ t) => [t, {
      ...fresh(), phase: "review", interval: 30, due: Date.now() + 30 * 86400000,
      reps: 4, right: 4, hist: [1, 1, 1, 1], updated: Date.now() - 86400000,
    }]),
  );
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account,
    items: climbed.map((/** @type {any} */ it) => ({
      ...it,
      tags: ["Numbers deck"],
      forms: it.forms.map((/** @type {any} */ f) => ({ ...f, s: keptBelow() })),
    })),
  }));
  remoteDocs.clear();

  const host5 = document.createElement("div");
  document.body.appendChild(host5);
  const root5 = createRoot(host5);
  root5.render(React.createElement(App));
  await sleep(1500);
  click([...host5.querySelectorAll("button")].find((b) => /^Practice(?! this)/.test((b.textContent || "").trim())));
  await sleep(700);

  /** @type {string[]} */
  const prompts = [];
  let stopped = "after 30 questions";
  for (let i = 0; i < 30; i += 1) {
    const prompt = host5.querySelector('[data-el="question-prompt-text"]');
    /* A matching grid puts up no one prompt: passed over. */
    const pass = [...host5.querySelectorAll("button")].find((b) => /^I don.t know$/.test((b.textContent || "").trim()));
    if (!prompt && pass) {
      click(pass);
      await sleep(150);
      const on = [...host5.querySelectorAll("button")].find((b) => /Continue|Next/.test((b.textContent || "").trim()));
      if (!on) {
        stopped = `no way past a grid: ${(host5.textContent || "").slice(0, 160).replace(/\s+/g, " ")}`;
        break;
      }
      click(on);
      await sleep(250);
      continue;
    }
    if (!prompt) {
      stopped = `no prompt: ${(host5.textContent || "").slice(0, 160).replace(/\s+/g, " ")}`;
      break;
    }
    prompts.push((prompt.textContent || "").trim());
    const input = host5.querySelector(".at-answerbox input");
    const tile = host5.querySelector('[data-el="answer-choices"] .at-reply')
      || host5.querySelector(".at-answerbox .at-chips button");
    if (input) {
      const setter = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "value").set;
      must(setter, "value setter").call(input, "7");
      input.dispatchEvent(new w.Event("input", { bubbles: true }));
      await sleep(50);
    } else if (tile) {
      click(tile);
      await sleep(50);
    } else {
      stopped = `nothing to answer with: ${(host5.textContent || "").slice(0, 160).replace(/\s+/g, " ")}`;
      break;
    }
    click([...host5.querySelectorAll("button")].find((b) => /^Check$/.test((b.textContent || "").trim())));
    await sleep(150);
    /* A first miss by one letter is asked again rather than marked. */
    const again = [...host5.querySelectorAll("button")].find((b) => /^Check$/.test((b.textContent || "").trim()));
    if (again && host5.querySelector(".at-answerbox input")) {
      click(again);
      await sleep(150);
    }
    const next = [...host5.querySelectorAll("button")].find((b) => /Continue|Next/.test((b.textContent || "").trim()));
    if (!next) {
      stopped = `no way on: ${(host5.textContent || "").slice(0, 160).replace(/\s+/g, " ")}`;
      break;
    }
    click(next);
    await sleep(250);
  }
  check("a number at the top of its ladder is asked from Arabic's own figures alone",
    prompts.some((t) => /^[٠-٩٬:]+$/.test(t)), `${prompts.join(" | ") || "no question came up"} — stopped ${stopped}`);
  check("and no number is put up in the English figures alone",
    !prompts.some((t) => /^[0-9,:]+$/.test(t)), prompts.join(" | "));
  root5.unmount();
  host5.remove();
  materialSystems = [];
  materialModules = [];
  materialQuiet = false;
}

/* ---- writing in Eastern Arabic numerals ----

   The ten figures as cards, each read already and not yet written: so the
   question that comes up for them is 4 → ٤, answered on the keys under
   the box. The right number typed in Arabic numerals is asked again
   rather than marked, and written on the keys it is right.

   After the walk above and for the same reason: it draws from the shared
   sequence, and anywhere earlier it would change what the rest are dealt. */
{
  const { readFileSync: readGolden } = await import("node:fs");
  const goldenNumbers = JSON.parse(readGolden(path.resolve("tests/golden/ar-PS.numbers.json"), "utf8")).system;
  const goldenTimes = JSON.parse(readGolden(path.resolve("tests/golden/ar-PS.times.json"), "utf8")).system;
  const { generate, isRangeSkill, isNumeralCard } = await import(path.resolve("src/numbers/generate.ts"));
  const { arComposer } = await import(path.resolve("src/numbers/ar-PS.ts"));
  const { arTimeComposer } = await import(path.resolve("src/numbers/ar-PS.time.ts"));
  const { LANGUAGES: packs, TYPES: allTypes } = await import(path.resolve("src/languages.ts"));
  const { freshState: fresh } = await import(path.resolve("src/scheduler.ts"));
  const made = generate({
    composer: arComposer, sys: goldenNumbers, timeComposer: arTimeComposer,
    timeSys: goldenTimes, now: Date.now(), numerals: packs["ar-PS"].numerals,
  }).items;
  const parts = made.filter(isRangeSkill).map((/** @type {any} */ it) => it.range.id);
  materialSystems = [goldenNumbers, goldenTimes];
  materialModules = [{
    id: "dn", title: "Numbers deck", lang: "ar-PS", owner: "t-1", cardIds: [], cardCount: 0,
    courseId: "c1", courseLanguage: "ar-PS", courses: [{ courseId: "c1", addedAt: 1 }], version: 1, parts,
  }];
  materialQuiet = true;
  localStorage.setItem("arabic-trainer:material", JSON.stringify({
    handle: account.handle, courses: [], decks: materialModules, systems: materialSystems,
    version: "v-numbers-numerals", at: Date.now(),
  }));
  const keptOn = (/** @type {string[]} */ types) => Object.fromEntries(types.map((t) => [t, {
    ...fresh(), phase: "review", interval: 30, due: Date.now() + 30 * 86400000,
    reps: 4, right: 4, hist: [1, 1, 1, 1], passes: 2, updated: Date.now() - 86400000,
  }]));
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account,
    items: made.map((/** @type {any} */ it) => ({
      ...it,
      tags: ["Numbers deck"],
      /* Everything else kept and not due, so the figures are what is asked. */
      forms: it.forms.map((/** @type {any} */ f) => ({
        ...f,
        s: isNumeralCard(it) ? keptOn(["dig2fig"]) : keptOn(allTypes),
      })),
    })),
  }));
  remoteDocs.clear();

  const host6 = document.createElement("div");
  document.body.appendChild(host6);
  const root6 = createRoot(host6);
  root6.render(React.createElement(App));
  await sleep(1500);
  click([...host6.querySelectorAll("button")].find((b) => /^Practice(?! this)/.test((b.textContent || "").trim())));
  await sleep(700);

  const own = packs["ar-PS"].numerals;
  const met = { pad: 0, keys: 0, askedAgain: 0, rightOnKeys: 0, named: 0, allTen: 0, held: 0, shut: 0 };
  const orders = new Set();
  let stopped = "after 20 questions";
  const checkBtn = () => [...host6.querySelectorAll("button")].find((b) => /^Check$/.test((b.textContent || "").trim()));
  for (let i = 0; i < 20; i += 1) {
    const prompt = host6.querySelector('[data-el="question-prompt-text"]');
    const pad = host6.querySelector('[data-el="numeral-pad"]');
    const input = host6.querySelector(".at-answerbox input");
    if (!prompt || !input) {
      stopped = `no question to type into: ${(host6.textContent || "").slice(0, 160).replace(/\s+/g, " ")}`;
      break;
    }
    const setter = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "value").set;
    if (pad) {
      met.pad += 1;
      if (/Eastern Arabic numerals/.test(host6.textContent || "")) met.named += 1;
      const keys = [...pad.querySelectorAll("button")].filter((b) => /^[٠-٩]$/.test((b.textContent || "").trim()));
      met.keys = Math.max(met.keys, keys.length);
      /* Every one of the ten, once each, in an order dealt for this
         question rather than counting order. */
      const order = keys.map((b) => (b.textContent || "").trim()).join("");
      if ([...order].sort().join("") === [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map(own).join("")) met.allTen += 1;
      orders.add(order);
      /* And the box beside it never raises the phone's own keyboard. */
      if (/** @type {any} */ (input).readOnly && input.getAttribute("inputmode") === "none") met.shut += 1;
      const said = (prompt.textContent || "").trim();
      /* The right number, in the figures English uses. */
      must(setter, "value setter").call(input, said);
      input.dispatchEvent(new w.Event("input", { bubbles: true }));
      await sleep(50);
      click(checkBtn());
      await sleep(150);
      const box = host6.querySelector(".at-answerbox input");
      if (!host6.querySelector('[data-el="verdict"]') && box && /** @type {any} */ (box).value === "") met.askedAgain += 1;
      /* And on the keys, figure by figure. */
      for (const ch of said) {
        if (/[0-9]/.test(ch)) click(keys.find((b) => (b.textContent || "").trim() === own(Number(ch))));
        else if (ch === ":") click([...pad.querySelectorAll("button")].find((b) => (b.textContent || "").trim() === ":"));
        await sleep(30);
      }
      /* The keys have not moved under the learner's hand. */
      const now = [...pad.querySelectorAll("button")].filter((b) => /^[٠-٩]$/.test((b.textContent || "").trim()));
      if (now.map((b) => (b.textContent || "").trim()).join("") === order) met.held += 1;
      click(checkBtn());
      await sleep(150);
      if (host6.querySelector(".at-shout.ok")) met.rightOnKeys += 1;
    } else {
      must(setter, "value setter").call(input, "7");
      input.dispatchEvent(new w.Event("input", { bubbles: true }));
      await sleep(50);
      click(checkBtn());
      await sleep(150);
      if (checkBtn() && host6.querySelector(".at-answerbox input")) {
        click(checkBtn());
        await sleep(150);
      }
    }
    const next = [...host6.querySelectorAll("button")].find((b) => /Continue|Next/.test((b.textContent || "").trim()));
    if (!next) {
      stopped = `no way on: ${(host6.textContent || "").slice(0, 160).replace(/\s+/g, " ")}`;
      break;
    }
    click(next);
    await sleep(250);
  }
  check("a figure read already is asked to be written in Eastern Arabic numerals, on a pad of the ten",
    met.pad > 0 && met.keys === 10, `${JSON.stringify(met)} — stopped ${stopped}`);
  check("and the question names them", met.named > 0, JSON.stringify(met));
  const counting = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map(own).join("");
  check("the pad holds each of the ten figures once",
    met.pad > 0 && met.allTen === met.pad, JSON.stringify(met));
  check("in an order dealt again for each question, not counting order",
    met.pad > 1 && orders.size > 1 && [...orders].some((o) => o !== counting), `${JSON.stringify(met)} — ${orders.size} orders`);
  check("and the figures stay put while a question is answered",
    met.pad > 0 && met.held === met.pad, JSON.stringify(met));
  check("and the answer box leaves the phone's keyboard down",
    met.pad > 0 && met.shut === met.pad, JSON.stringify(met));
  check("the right number in Arabic numerals is asked again rather than marked",
    met.pad > 0 && met.askedAgain === met.pad, JSON.stringify(met));
  check("and written on the keys it is right",
    met.pad > 0 && met.rightOnKeys === met.pad, JSON.stringify(met));
  root6.unmount();
  host6.remove();
  materialSystems = [];
  materialModules = [];
  materialQuiet = false;
}

/* ---- what a session sends, and when ----

   A sync is the whole document both ways. It used to go four seconds after
   every change, and every answer is one, so a session was a round trip per
   question and the phone's radio never rested. While questions are being
   answered the trip now waits a few minutes and the answers ride along;
   putting the app away sends what is owed there and then, and so does the
   session stopping.

   On an account of its own, counted by its own token: the walk above
   leaves an app mounted in the middle of a session, and what that one
   sends is not this one's. Last, because it answers questions, which
   would change what the walks after it are dealt. */
{
  const { SYNC_SOON_MS, SESSION_END_SYNC_MS } = await import(path.resolve("src/sync.ts"));
  const quiet = { ...account, key: "quiet-ember-fjord-gable-0e0e" };
  const quietToken = await sha(quiet.key);
  /** @type {number[]} */
  const sent = [];
  const fetchBefore = anyGlobal.fetch;
  /** @param {any} input @param {any} [opts] */
  anyWindow.fetch = anyGlobal.fetch = (input, opts = {}) => {
    const url = new URL(String(input && input.url ? input.url : input), "https://manytongues.test/");
    if (url.pathname === "/api/sync" && !url.searchParams.get("audio") &&
        (opts.method || "GET") === "POST" && (opts.headers || {})["x-sync-token"] === quietToken) {
      sent.push(Date.now());
    }
    return fetchBefore(input, opts);
  };
  /** @param {boolean} away */
  const putAway = (away) => {
    const doc = /** @type {any} */ (document);
    if (away) {
      Object.defineProperty(doc, "visibilityState", { value: "hidden", configurable: true });
      Object.defineProperty(doc, "hidden", { value: true, configurable: true });
    } else {
      delete doc.visibilityState;
      delete doc.hidden;
    }
    document.dispatchEvent(new w.Event("visibilitychange"));
  };

  localStorage.setItem("arabic-account", JSON.stringify(quiet));
  localStorage.setItem("arabic-trainer:sync-config", JSON.stringify({ token: quietToken, lastSync: 0, uploaded: [] }));
  const words = [["بيت", "house", "beet"], ["قلم", "pen", "qalam"], ["باب", "door", "baab"],
    ["شمس", "sun", "shams"], ["ولد", "boy", "walad"], ["بنت", "girl", "bint"]];
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" },
    items: words.map(([ar, en, lat], i) => ({
      id: `quiet${i}`, ar, en, lat, kind: "word", tags: ["Quiet"], created: i + 1, updated: i + 1,
    })),
  }));
  remoteDocs.delete(quietToken);

  const host8 = document.createElement("div");
  document.body.appendChild(host8);
  const root8 = createRoot(host8);
  root8.render(React.createElement(App));
  /* The launch sync, and long enough after it for anything it armed. */
  await sleep(1500 + SYNC_SOON_MS);
  check("the app syncs as it opens", sent.length >= 1, `${sent.length} sent`);

  const named = (/** @type {RegExp} */ re) =>
    [...host8.querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim()));
  const asking = () => !!host8.querySelector('[data-el="leave-session"]');
  const giveUp = async () => {
    click(host8.querySelector('[data-el="dont-know-button"]'));
    await sleep(150);
    click(named(/^(Continue|Next)$/));
    await sleep(250);
  };
  const answered = () => {
    const held = JSON.parse(localStorage.getItem("arabic-trainer:arabic-trainer-v3") || "null");
    return ((held && held.items) || []).filter((/** @type {any} */ it) =>
      (it.forms || []).some((/** @type {any} */ f) => Object.keys(f.s || {}).length > 0)).length;
  };

  click(named(/^Practice(?! this)/));
  await sleep(700);
  const atStart = sent.length;
  await giveUp();
  await giveUp();
  await sleep(SYNC_SOON_MS + 600);
  check("answering sends nothing while the session runs",
    asking() && sent.length === atStart,
    asking() ? `${sent.length - atStart} sent after two answers` : "the session ended early");
  check("though each answer is on the device the moment it is given", answered() > 0,
    `${answered()} cards answered on the device`);

  putAway(true);
  await sleep(300);
  check("putting the app away sends what the session has done, there and then",
    sent.length === atStart + 1, `${sent.length - atStart} sent`);
  putAway(false);
  await sleep(200);

  await giveUp();
  click(host8.querySelector('[data-el="leave-session"]'));
  await sleep(150);
  click(named(/^Leave$/));
  await sleep(SESSION_END_SYNC_MS + 600);
  check("and leaving the session sends the rest",
    !asking() && sent.length === atStart + 2, `${sent.length - atStart} sent`);
  await sleep(SYNC_SOON_MS - SESSION_END_SYNC_MS + 200);
  check("once, with nothing left to follow it", sent.length === atStart + 2,
    `${sent.length - atStart} sent`);

  putAway(true);
  await sleep(300);
  check("and with nothing owed, putting the app away sends nothing", sent.length === atStart + 2,
    `${sent.length - atStart} sent`);
  putAway(false);

  root8.unmount();
  host8.remove();
  anyWindow.fetch = anyGlobal.fetch = fetchBefore;
  localStorage.setItem("arabic-account", JSON.stringify(account));
}

/* ---- memberships: one account, two spaces ----

   Learning shows both spaces' courses, and where you are (0.601) narrows
   every tab to one of them. An account in one space sees no line. And another space's invitation, followed signed in, asks to join
   it rather than to make a new account. */
{
  const MAIN = { id: "main", slug: "main", name: "Main", logo: "", colour: "" };
  const LINGUA = { id: "lingua", slug: "lingua", name: "Lingua", logo: "", colour: "" };
  const both = { ...account, org: MAIN, orgs: [MAIN, LINGUA] };
  const fresh = () => {
    localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
      version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, items: [],
    }));
    localStorage.removeItem("arabic-trainer:space-filter");
  };
  materialTwoSpaces = true;
  /* A learner: the device opens in Learning. The harness's first app is
     still mounted and polling, and an answer already on its way when the
     stub changed can write "teaches" back, so that settles first. Kept
     per space since 0.582: this opens at Main's address. */
  await sleep(1500);
  localStorage.setItem("arabic-trainer-teaches:main", "0");
  localStorage.setItem("arabic-account", JSON.stringify(both));
  whoamiAs = both;
  fresh();
  window.history.replaceState(null, "", "/main");

  const hostM = document.createElement("div");
  document.body.appendChild(hostM);
  const rootM = createRoot(hostM);
  rootM.render(React.createElement(App));
  await sleep(2500);
  const ready = () => Number((hostM.querySelector(".at-home[data-ready]") || { getAttribute: () => "-1" }).getAttribute("data-ready"));
  /* Since 0.601, where you are: a line at the top of the page, and a
     sheet behind it with a row for every place. */
  const line = () => hostM.querySelector('[data-el="where-you-are"]');
  /* Its words, not the space's initials in the badge before them. */
  const lineSays = () => (((line() || hostM).querySelector(".at-placetext") || {}).textContent || "").replace(/\s+/g, " ").trim();
  const listed = () => [...document.querySelectorAll('.at-wheresheet [data-el="where-place"]')];
  const openList = async () => {
    if (!listed().length && line()) {
      click(line());
      await sleep(200);
    }
  };
  /* By the name on the row, not its badge or the line under it. */
  const nameOf = (/** @type {Element} */ b) => ((b.querySelector(".at-wheretext b") || b).textContent || "").trim();
  const rowButton = (/** @type {RegExp} */ re) => listed().find((b) => re.test(nameOf(b)));
  /* Choosing another space goes to its address; jsdom does not navigate,
     so where it would have gone is noted instead. */
  const went = /** @type {string[]} */ ([]);
  const assignWas = window.location.assign;
  let stubbed = false;
  try {
    Object.defineProperty(window.location, "assign", { value: (/** @type {string} */ to) => went.push(String(to)), configurable: true });
    stubbed = true;
  } catch (e) {
    /* a jsdom that will not let it be replaced: what is narrowed is still checked */
  }
  check("an account in two spaces is told where Learning is", lineSays() === "All your spaces · Learning", lineSays() || "no line");
  await openList();
  check("and the sheet lists all of them, then each", !!rowButton(/^All your spaces$/) && !!rowButton(/^Lingua$/) && !!rowButton(/^Main$/),
    listed().map(nameOf).join(" · ") || "no sheet");
  const all = ready();
  click(rowButton(/^Lingua$/));
  await sleep(400);
  const inLingua = ready();
  check("choosing another space narrows Learning to it", lineSays() === "Lingua · Learning", lineSays());
  if (stubbed) {
    check("and goes to its address, to learn there", went.length === 1 && went[0] === "/lingua?open=learn", JSON.stringify(went));
  }
  await openList();
  click(rowButton(/^Main$/));
  await sleep(400);
  const inMain = ready();
  check("choosing a space narrows what is ready to practise", all > 0 && inLingua > 0 && inMain > 0 && inLingua < all && inMain < all,
    `all ${all}, Lingua ${inLingua}, Main ${inMain}`);
  check("and the space you are in is narrowed to without going anywhere", went.length <= 1, JSON.stringify(went));
  check("and the choice is remembered on the device", localStorage.getItem("arabic-trainer:space-filter") === "main",
    String(localStorage.getItem("arabic-trainer:space-filter")));
  await openList();
  click(rowButton(/^All your spaces$/));
  await sleep(300);
  check("All shows everything again", ready() === all && lineSays() === "All your spaces · Learning", `${ready()} of ${all}; ${lineSays()}`);
  if (stubbed) Object.defineProperty(window.location, "assign", { value: assignWas, configurable: true });

  click(hostM.querySelector(".at-cornerbtn"));
  await sleep(300);
  const menu = hostM.querySelector(".at-cmenu");
  check("the You menu is only about you: no spaces, modes or languages in it",
    !!menu && !/Lingua/.test(menu.textContent || "") && !menu.querySelector(".at-tickrow, .at-wheremode"),
    menu ? (menu.textContent || "").slice(0, 120) : "no menu");
  rootM.unmount();
  hostM.remove();

  /* One space: no row, and no list in the menu. */
  whoamiAs = { ...account, org: MAIN, orgs: [MAIN] };
  localStorage.setItem("arabic-account", JSON.stringify(whoamiAs));
  fresh();
  const hostO = document.createElement("div");
  document.body.appendChild(hostO);
  const rootO = createRoot(hostO);
  rootO.render(React.createElement(App));
  await sleep(2000);
  check("an account in one space, learning one language, has no line at the top",
    !hostO.querySelector('[data-el="where-you-are"]'));
  click(hostO.querySelector(".at-cornerbtn"));
  await sleep(300);
  check("and its You menu still names the space, as one quiet line",
    /Main/.test(((hostO.querySelector(".at-cmenu .at-spaceline") || {}).textContent) || ""),
    ((hostO.querySelector(".at-cmenu") || {}).textContent || "").slice(0, 80));

  /* Another space's invitation, followed signed in. */
  rootO.unmount();
  hostO.remove();
  window.history.replaceState(null, "", "/lingua?join=lingua-code");
  const hostJ = document.createElement("div");
  document.body.appendChild(hostJ);
  const rootJ = createRoot(hostJ);
  rootJ.render(React.createElement(App));
  await sleep(2000);
  const text = hostJ.textContent || "";
  check("another space's invitation asks to join it", /Join Lingua\?/.test(text) && !/make a new account/i.test(text),
    text.slice(0, 160));
  const join = [...hostJ.querySelectorAll("button")].find((b) => /^Join Lingua$/.test((b.textContent || "").trim()));
  /* jsdom does not navigate: the reload into the space is all that is left. */
  const assign = window.location.assign;
  try {
    Object.defineProperty(window.location, "assign", { value: () => {}, configurable: true });
  } catch (e) {
    /* a jsdom that will not let it be replaced: the join call is still checked */
  }
  click(join);
  await sleep(600);
  check("joining sends the invitation's code", joinedSpaces.length === 1 && joinedSpaces[0].code === "lingua-code",
    JSON.stringify(joinedSpaces));
  try {
    Object.defineProperty(window.location, "assign", { value: assign, configurable: true });
  } catch (e) {
    /* as above */
  }
  rootJ.unmount();
  hostJ.remove();

  materialTwoSpaces = false;
  whoamiAs = null;
  window.history.replaceState(null, "", "/");
  localStorage.setItem("arabic-account", JSON.stringify(account));
}

/* ---- no space to open: the panel, and only the panel (0.580) ----

   Someone removed from their only space saw the panel saying so with the
   learner's tabs and last screens still drawn behind it (audit finding
   15). Now the panel and the You menu are all there is — online, and
   when the app is opened again offline. */
{
  const stranded = { ...account, stranded: [{ space: { name: "Lingua" }, why: "removed" }] };
  whoamiAs = stranded;
  localStorage.setItem("arabic-account", JSON.stringify(stranded));
  const mountOnce = async () => {
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    await sleep(2000);
    return { host, r };
  };
  const look = (/** @type {Element} */ host) => ({
    panel: !!host.querySelector('[data-el="stranded"]'),
    /* Learning's own tabs, by name: the switch between spaces is not one. */
    tabs: [...host.querySelectorAll('[role="tab"]')]
      .filter((t) => /^(Home|Progress|Cards)$/.test((t.textContent || "").trim())).length,
    tabNames: [...host.querySelectorAll('[role="tab"]')].map((t) => (t.textContent || "").trim()).join("|"),
    home: !!host.querySelector(".at-home"),
    menu: !!host.querySelector(".at-cornerbtn"),
  });
  const one = await mountOnce();
  const seen = look(one.host);
  check("with no space to open, the panel says so", seen.panel, JSON.stringify(seen));
  check("and no Home, Progress or Cards is drawn behind it", seen.tabs === 0 && !seen.home, JSON.stringify(seen));
  check("and the You menu is still there", seen.menu, JSON.stringify(seen));
  one.r.unmount();
  one.host.remove();
  const wasOnline = Object.getOwnPropertyDescriptor(w.navigator, "onLine");
  Object.defineProperty(w.navigator, "onLine", { value: false, configurable: true });
  const two = await mountOnce();
  const offlineSeen = look(two.host);
  check("opened again offline, it is still only the panel",
    offlineSeen.panel && offlineSeen.tabs === 0 && !offlineSeen.home, JSON.stringify(offlineSeen));
  two.r.unmount();
  two.host.remove();
  if (wasOnline) Object.defineProperty(w.navigator, "onLine", wasOnline);
  else Object.defineProperty(w.navigator, "onLine", { value: true, configurable: true });
  whoamiAs = null;
  localStorage.setItem("arabic-account", JSON.stringify(account));
}

/* ---- logging out sets the practice aside, per person (0.580) ----

   Log out used to leave the document where it was, and the next person to
   sign in on the device had it — and pushed it up under their own key
   (audit finding 8). Now it is set aside under the person's handle, the
   next person starts clean, and it comes back when the first signs in
   again. */
{
  const MAIN_DOC = "arabic-trainer:arabic-trainer-v3";
  const PARKED = `${MAIN_DOC}:parked:${account.handle}`;
  const omar = { handle: "omar-1b2c", displayName: "Omar", key: "quartz-ember-fjord-gable-9c8d", admin: false };
  const mine = {
    id: "kparked00001", kind: "word", tags: [], created: 1, updated: 1, lang: "ar-PS",
    forms: [{ id: "kparked00001-f", ar: "شمس", en: "sun", lat: "shams", s: {} }],
  };
  localStorage.setItem("arabic-account", JSON.stringify(account));
  localStorage.setItem(MAIN_DOC, JSON.stringify({ version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, items: [mine] }));
  localStorage.removeItem(PARKED);
  remoteDocs.clear();
  whoamiAs = null;
  const tokenOf = async (/** @type {string} */ key) => {
    const bytes = new TextEncoder().encode(key.trim());
    const d = await crypto.subtle.digest("SHA-256", bytes);
    return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
  };
  const holds = (/** @type {any} */ doc) => !!doc && (doc.items || []).some((/** @type {any} */ it) => it.id === mine.id);
  const mainDoc = () => {
    try {
      return JSON.parse(localStorage.getItem(MAIN_DOC) || "null");
    } catch (e) {
      return null;
    }
  };

  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  r.render(React.createElement(App));
  await sleep(2500);
  const here = (/** @type {RegExp} */ re) => [...host.querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim()));
  let settingsChecked = false;
  const logOut = async () => {
    click(host.querySelector(".at-cornerbtn"));
    await sleep(300);
    /* The menu's lines carry an icon's name before their words. */
    click([...host.querySelectorAll("button.at-cline")].find((b) => /Settings$/.test((b.textContent || "").trim())));
    await sleep(400);
    /* Settings in the owner's order (0.740): your account first, Sign out
       at its end; the practising settings under When you practise. */
    if (!settingsChecked) {
      settingsChecked = true;
      const heads = [...host.querySelectorAll(".at-screen.cardform .at-formnum")].map((h) => (h.textContent || "").trim());
      check("Settings starts with Your account, and groups the practising settings under When you practise",
        heads[0] === "Your account" && heads.includes("When you practise") && heads.indexOf("When you practise") < heads.indexOf("Appearance") &&
          !/Log out/.test(host.textContent || ""),
        heads.join(" | "));
    }
    click(here(/^Sign out$/));
    await sleep(200);
    /* The confirmation's, which is the last button of that name. */
    click([...host.querySelectorAll("button")].filter((b) => /^Sign out$/.test((b.textContent || "").trim())).pop());
    await sleep(1500);
  };
  const signIn = async (/** @type {string} */ key) => {
    click(here(/sign-in key/));
    await sleep(200);
    const box = /** @type {HTMLInputElement | null} */ (host.querySelector("#signin-key"));
    if (box) {
      must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set?.call(box, key);
      box.dispatchEvent(new w.Event("input", { bubbles: true }));
      await sleep(100);
    }
    click(here(/^Sign in$/));
    await sleep(2500);
  };

  const tokenA = await tokenOf(account.key);
  check("signed in, the practice goes up under the person's own key", holds((remoteDocs.get(tokenA) || {}).data),
    remoteDocs.has(tokenA) ? "sent without it" : "nothing sent");
  await logOut();
  check("logging out empties the document on the device", !holds(mainDoc()),
    JSON.stringify(((mainDoc() || {}).items || []).map((/** @type {any} */ i) => i.id)));
  /* Not set aside on the device any more (0.779, the owner's 10): it is on
     the account, and nothing of it waits here for the next person. */
  check("and sets nothing aside on the device", localStorage.getItem(PARKED) === null, "set aside");
  check("because it is on the account", holds((remoteDocs.get(tokenA) || {}).data), "not on the account");

  /* Somebody else signs in here. */
  whoamiAs = omar;
  await signIn(omar.key);
  const tokenB = await tokenOf(omar.key);
  check("the next person signs in", remoteDocs.has(tokenB) || !here(/sign-in key/), (host.textContent || "").slice(0, 100));
  check("and nothing of the first person's goes up under their key", !holds((remoteDocs.get(tokenB) || {}).data),
    "the first person's card was sent under the second's key");
  check("nor is on the device for them", !holds(mainDoc()), "it is in the main document");

  /* And the first comes back. */
  await logOut();
  whoamiAs = null;
  await signIn(account.key);
  check("signing in again brings the practice back", holds(mainDoc()),
    JSON.stringify(((mainDoc() || {}).items || []).map((/** @type {any} */ i) => i.id)));
  check("and nothing is left set aside", localStorage.getItem(PARKED) === null, "still set aside");

  r.unmount();
  host.remove();
  whoamiAs = null;
  localStorage.setItem("arabic-account", JSON.stringify(account));
}

/* ---- sign-in links (0.638) ----

   A student's private link is the space's address with their key after
   `#`. Opened signed out, it signs them in with nothing to type and the key
   leaves the address bar; opened while someone else is signed in, it asks
   before switching; a teacher's or admin's is refused; and the account
   page offers the link only to a student. */
{
  const MAIN_DOC = "arabic-trainer:arabic-trainer-v3";
  const PARKED = `${MAIN_DOC}:parked:${account.handle}`;
  const main = { id: "main", slug: "main", name: "Main", logo: "", colour: "" };
  const lina = {
    handle: "lina-5d6e", displayName: "Lina", key: "willow-amber-quartz-fjord-7e3a", admin: false,
    keyOnly: false, keySaved: false, org: main,
    /* Her link's own code (0.640): not her key, but it signs her in. */
    linkKey: "meadow-raven-saffron-cedar-3c5d",
  };
  const tariq = {
    handle: "tariq-8f9a", displayName: "Tariq", key: "harbour-gable-ember-cedar-2b4c", admin: false,
    keyOnly: true, org: main,
  };
  const mine = {
    id: "klinkwalk0001", kind: "word", tags: [], created: 1, updated: 1, lang: "ar-PS",
    forms: [{ id: "klinkwalk0001-f", ar: "قمر", en: "moon", lat: "qamar", s: {} }],
  };
  const holds = (/** @type {any} */ doc) => !!doc && (doc.items || []).some((/** @type {any} */ it) => it.id === mine.id);
  const signedInAs = () => {
    try {
      return (JSON.parse(localStorage.getItem("arabic-account") || "null") || {}).key || "";
    } catch (e) {
      return "";
    }
  };
  whoamiAs = null;
  whoamiKeys.clear();
  whoamiKeys.set(lina.key, lina);
  whoamiKeys.set(lina.linkKey, lina);
  whoamiKeys.set(tariq.key, tariq);
  /** Opens the app at an address, as a fresh page would. */
  const open = async (/** @type {string} */ address) => {
    window.history.replaceState(null, "", address);
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    await sleep(2500);
    const here = (/** @type {RegExp} */ re) => [...host.querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim()));
    /* A dialog is put at the foot of the page, outside the app's own box. */
    const anywhere = (/** @type {RegExp} */ re) => [...document.querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim()));
    const close = () => {
      r.unmount();
      host.remove();
    };
    return { host, here, anywhere, close };
  };

  /* 1. Signed out, a student's link opened: it carries its own code
     (0.640), and her practice is kept under her key's digest, which the
     server tells the device. */
  const digestOf = async (/** @type {string} */ key) => {
    const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(key));
    return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
  };
  /** @type {any} */ (lina).syncToken = await digestOf(lina.key);
  remoteDocs.clear();
  localStorage.removeItem("arabic-account");
  {
    const app = await open(`/#key=${lina.linkKey}`);
    check("a sign-in link opened signed out signs the student in", !app.here(/sign-in key/) && signedInAs() === lina.linkKey,
      `${signedInAs() || "nobody"} · ${(app.host.textContent || "").slice(0, 100)}`);
    check("and her practice is kept where her key keeps it, not under the link's code",
      remoteDocs.has(/** @type {any} */ (lina).syncToken) && !remoteDocs.has(await digestOf(lina.linkKey)),
      [...remoteDocs.keys()].map((k) => k.slice(0, 8)).join(", ") || "nothing synced");
    check("without stopping them to tick that the key is saved", !/Save your sign-in key/.test(app.host.textContent || ""),
      (app.host.textContent || "").slice(0, 100));
    check("and the key is taken out of the address", window.location.hash === "", window.location.hash);
    app.close();
  }

  /* 4. A key-only person's link, signed out. */
  localStorage.removeItem("arabic-account");
  {
    const app = await open(`/#key=${tariq.key}`);
    check("a space admin's sign-in link is refused, with the key box offered",
      !!app.host.querySelector("#signin-key") && /Whoever runs a space signs in with their key/.test(app.host.textContent || ""),
      (app.host.textContent || "").slice(0, 160));
    check("and nobody is signed in", signedInAs() === "", signedInAs());
    app.close();
  }

  /* 2. Signed in as one person, another's link opened: asked, and kept. */
  localStorage.setItem("arabic-account", JSON.stringify(account));
  {
    const app = await open(`/#key=${lina.key}`);
    check("a link for someone else asks before switching", !!app.anywhere(/^Switch to Lina$/),
      (document.body.textContent || "").slice(0, 160));
    click([...document.querySelectorAll(".at-modal button")].find((b) => /^Cancel$/.test((b.textContent || "").trim())));
    await sleep(800);
    check("and Cancel keeps the person who was here", signedInAs() === account.key && !app.anywhere(/^Switch to Lina$/), signedInAs());
    app.close();
  }

  /* 3. The same, and switching. */
  localStorage.setItem("arabic-account", JSON.stringify(account));
  localStorage.setItem(MAIN_DOC, JSON.stringify({ version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, items: [mine] }));
  localStorage.removeItem(PARKED);
  {
    const app = await open(`/#key=${lina.key}`);
    click(app.anywhere(/^Switch to Lina$/));
    await sleep(3500);
    check("switching signs the link's person in", signedInAs() === lina.key, signedInAs() || "nobody");
    /* Nothing of the first person's stays for the one switched to (0.779). */
    check("and nothing of the first person's is left on the device",
      localStorage.getItem(PARKED) === null && !holds(JSON.parse(localStorage.getItem(MAIN_DOC) || "null")),
      "left on the device");

    /* 5. The account page offers the link to a student. */
    const settingsHave = async (/** @type {RegExp} */ re) => {
      click(app.host.querySelector(".at-cornerbtn"));
      await sleep(300);
      click([...app.host.querySelectorAll("button.at-cline")].find((b) => /Settings$/.test((b.textContent || "").trim())));
      await sleep(400);
      return !!app.here(re);
    };
    check("a student's account page offers their sign-in link", await settingsHave(/^Show my link$/),
      (app.host.textContent || "").slice(0, 160));
    app.close();
  }
  localStorage.setItem("arabic-account", JSON.stringify(account));
  {
    const app = await open("/");
    click(app.host.querySelector(".at-cornerbtn"));
    await sleep(300);
    click([...app.host.querySelectorAll("button.at-cline")].find((b) => /Settings$/.test((b.textContent || "").trim())));
    await sleep(400);
    check("a key-only account is offered no link",
      !!app.here(/^Show my key$/) && !app.here(/^Show my link$/), (app.host.textContent || "").slice(0, 160));
    app.close();
  }

  /* 6. A person's tile on an admin's list (0.640): folded, and opened by
     its name, to the student's sign-in link. */
  {
    const { PersonFold, PersonLink } = await import(path.join(out, "spaces.js"));
    /* It is the form panel's fold, which this file opens as drawn. */
    openFormsAsDrawn = false;
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    const tile = (/** @type {boolean} */ opened) =>
      React.createElement(PersonFold, { title: "Lina", meta: lina.handle, open: opened },
        React.createElement(PersonLink, { name: "Lina", slug: "lingua", code: lina.linkKey }));
    r.render(tile(false));
    await sleep(100);
    const head = /** @type {HTMLElement | null} */ (host.querySelector('[aria-expanded]'));
    check("a person's tile starts folded, with no link showing",
      !!head && head.getAttribute("aria-expanded") === "false" && !/sign-in link/i.test(host.textContent || ""),
      (host.textContent || "").slice(0, 120));
    click(head);
    await sleep(100);
    check("opened by its name, it shows the student's private sign-in link",
      /Private sign-in link for Lina/.test(host.textContent || "") &&
        (host.textContent || "").includes(`/lingua#key=${lina.linkKey}`),
      (host.textContent || "").slice(0, 200));
    r.render(tile(false));
    click(head);
    await sleep(100);
    r.render(tile(true));
    await sleep(100);
    check("and a tile whose person just had a key made opens by itself",
      /Private sign-in link for Lina/.test(host.textContent || ""), (host.textContent || "").slice(0, 120));
    r.unmount();
    host.remove();
    openFormsAsDrawn = true;
  }

  whoamiAs = null;
  whoamiKeys.clear();
  window.history.replaceState(null, "", "/");
  localStorage.removeItem(PARKED);
  localStorage.removeItem(`${MAIN_DOC}:parked:${lina.handle}`);
  localStorage.setItem("arabic-account", JSON.stringify(account));
}

/* ---- the sound engine rests ----

   A running audio context keeps the phone's audio hardware switched on,
   and nothing ever stopped this one: the first sound of the evening kept
   it running until the app was closed. Each sound now arms a rest a few
   seconds out, and the next sound wakes it. Played against a stand-in,
   because there is no audio out here; the rest is fired by hand rather
   than waited for. */
{
  const { sfx, SOUND_REST_MS, setSounds } = await import(path.join(out, "ArabicTrainer.js"));
  /** A stand-in engine: what the sound code reaches for, and its state. */
  class StandIn {
    constructor() {
      this.state = "suspended";
      this.currentTime = 0;
      this.destination = {};
      this.notes = 0;
      StandIn.last = this;
    }
    resume() { this.state = "running"; return Promise.resolve(); }
    suspend() { this.state = "suspended"; return Promise.resolve(); }
    createOscillator() {
      return { type: "", frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {}, start() {}, stop() {} };
    }
    createGain() {
      this.notes += 1;
      return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} };
    }
  }
  /** @type {StandIn | null} */
  StandIn.last = null;
  anyWindow.AudioContext = StandIn;
  setSounds("loud");

  /* Every rest a sound arms, caught on its way to the timer so it can be
     fired now rather than waited for. */
  /** @type {{ fire: () => void, handle: any }[]} */
  const rests = [];
  const realSetTimeout = globalThis.setTimeout;
  /** @param {string} kind */
  const play = async (kind) => {
    await sleep(100); // past the rate limit between two sounds
    anyGlobal.setTimeout = (/** @type {() => void} */ fn, /** @type {number} */ ms, /** @type {any[]} */ ...rest) => {
      const handle = realSetTimeout(fn, ms, ...rest);
      if (ms === SOUND_REST_MS) rests.push({ fire: fn, handle });
      return handle;
    };
    try {
      sfx(kind);
    } finally {
      anyGlobal.setTimeout = realSetTimeout;
    }
  };

  await play("tick");
  /* Read through a cast: the checker last saw this set to null, and cannot
     know the sound just played made one. */
  const engine = /** @type {StandIn | null} */ (StandIn.last);
  check("a sound wakes the engine and plays", !!engine && engine.state === "running" && engine.notes > 0,
    engine ? `${engine.state}, ${engine.notes} notes` : "no engine made");
  check("and arms a rest for after it", rests.length === 1, `${rests.length} armed`);
  if (engine && rests.length) {
    clearTimeout(rests[0].handle);
    rests[0].fire();
    check("which, once the quiet has lasted, puts the engine to sleep", engine.state === "suspended", engine.state);
    const before = engine.notes;
    await play("correct");
    check("and the next sound wakes it and is played", engine.state === "running" && engine.notes > before,
      `${engine.state}, ${engine.notes - before} notes`);
    check("arming the next rest afresh", rests.length === 2, `${rests.length} armed`);
  }
  for (const r of rests) clearTimeout(r.handle);
  delete anyWindow.AudioContext;
}

/* ---- reading without the harakat (0.608) ----
   Five words written with their harakat. New, a word is asked with them
   on: its meaning is still being learnt. Once that is done the same word
   is shown bare — on the prompt, the options and the tiles — and "Show
   the harakat" puts them back on the options, at the cost of a near miss.
   On their own document, at the end, like the walks above. */
{
  const before = errors.length;
  const HARAKA = /[ً-ْ]/;
  const words = [
    ["كِتاب", "book", "kitaab"], ["قَلَم", "pen", "qalam"], ["بَيْت", "house", "beet"],
    ["شَمْس", "sun", "shams"], ["بَاب", "door", "baab"],
  ];
  const card = (/** @type {number} */ i, /** @type {any} */ s = {}) => ({
    id: `hk${i}`, kind: "word", tags: ["Lesson 1"], created: 1, updated: Date.now(),
    forms: [{ id: `hk${i}`, ar: words[i][0], en: words[i][1], lat: words[i][2], s }],
  });
  const solid = { phase: "review", reps: 4, interval: 9, ease: 2.5, due: Date.now() + 5 * 86400000,
    right: 4, wrong: 0, hist: [1, 1, 1, 1], updated: Date.now() };
  const meaningKnown = { ar2pick: { ...solid }, ar2en: { ...solid } };
  const text = (/** @type {Element | null} */ el) => ((el && el.textContent) || "").trim();
  /** @param {any[]} items */
  const walk = async (items) => {
    remoteDocs.clear();
    localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
      version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items,
    }));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    const startBtn = () => [...host.querySelectorAll("button")].find((b) => /^Practice(?! this)/.test((b.textContent || "").trim()));
    for (let t = 0; t < 100 && !startBtn(); t++) await sleep(100);
    click(startBtn());
    await pastCaughtUp();
    for (let t = 0; t < 50 && !host.querySelector(".at-instruction"); t++) await sleep(100);
    const met = {
      promptsInScript: 0, promptsMarked: 0, promptsBare: 0, tip: false, tapped: false, tappedShows: false,
      choiceSets: 0, choicesBare: 0, revealButton: false, revealed: false, nearMiss: false, nearVerdict: "",
      afterMarked: false, tilesBare: false, asked: /** @type {string[]} */ ([]),
      gridHintTried: false, gridNoReveal: false, gridHintShows: false, gridHintHides: false,
    };
    for (let n = 0; n < 30 && host.querySelector(".at-instruction"); n++) {
      const promptEl = host.querySelector('[data-el="question-prompt-text"]');
      const promptAr = promptEl && /[؀-ۿ]/.test(text(promptEl));
      if (promptAr) {
        met.promptsInScript += 1;
        if (HARAKA.test(text(promptEl))) met.promptsMarked += 1;
        const bare = host.querySelector('[data-el="word-bare"]');
        if (bare) {
          met.promptsBare += 1;
          met.tip = met.tip || !!host.querySelector('[data-el="question-marks-tip"]');
          if (!met.tapped) {
            click(bare);
            await sleep(60);
            met.tapped = true;
            met.tappedShows = !!host.querySelector('[data-el="word-marks-lent"]') && HARAKA.test(text(host.querySelector('[data-el="question-prompt-text"]')));
          }
        }
      }
      const choices = host.querySelector('[data-el="answer-choices"]');
      const tiles = [...host.querySelectorAll('[data-el="match-word"]')];
      if (tiles.length) met.tilesBare = met.tilesBare || tiles.every((t) => !HARAKA.test(text(t)));
      if (choices && /[؀-ۿ]/.test(text(choices))) {
        met.choiceSets += 1;
        if (!HARAKA.test(text(choices))) met.choicesBare += 1;
        /* From the hint button in the bar at the foot (0.654), with no
           button over the options any more. */
        const reveal = host.querySelector('[data-el="reveal-marks"]') ? null : host.querySelector('[data-el="hint-button"]');
        met.revealButton = met.revealButton || !!reveal;
        /* The meaning asked, which the prompt may say with more round it. */
        const ask = text(promptEl).toLowerCase();
        const want = (words.find((w) => new RegExp(`\\b${w[1]}\\b`).test(ask)) || [""])[0];
        met.asked.push(ask);
        if (reveal && want && !met.nearMiss) {
          click(reveal);
          await sleep(60);
          met.revealed = HARAKA.test(text(host.querySelector('[data-el="answer-choices"]')));
          const unmark = (/** @type {string} */ t) => t.replace(/[\u064B-\u0652]/g, "");
          const right = [...host.querySelectorAll('[data-el="answer-choices"] button')].find((b) => unmark(text(b)) === unmark(want));
          click(right || null);
          await sleep(60);
          click(host.querySelector('[data-el="check-button"]'));
          await sleep(250);
          met.nearVerdict = text(host.querySelector('[data-el="verdict-marks-lent"]'));
          met.nearMiss = !!met.nearVerdict;
        } else {
          click(choices.querySelector("button"));
        }
      } else if (host.querySelector('[data-el="answer-match"]')) {
        /* A grid read bare has its harakat behind the hint button in the
           bar at the foot, not a button over the tiles (0.653). */
        const wordsText = () => [...host.querySelectorAll('[data-el="match-word"]')].map(text).join(" ");
        if (!met.gridHintTried && !HARAKA.test(wordsText())) {
          met.gridHintTried = true;
          const hint = host.querySelector('[data-el="hint-button"]');
          met.gridNoReveal = !host.querySelector('[data-el="reveal-marks"]');
          if (hint) {
            click(hint);
            await sleep(60);
            met.gridHintShows = HARAKA.test(wordsText()) && hint.getAttribute("aria-pressed") === "true";
            click(hint);
            await sleep(60);
            met.gridHintHides = !HARAKA.test(wordsText()) && hint.getAttribute("aria-pressed") === "false";
          }
        }
        await playGrid();
      } else {
        const dunno = [...host.querySelectorAll("button")].find((b) => /^I don't know$/.test((b.textContent || "").trim()));
        click(dunno || null);
      }
      await sleep(120);
      if (!host.querySelector('[data-el="verdict"]')) {
        click(host.querySelector('[data-el="check-button"]'));
        await sleep(200);
      }
      /* Once answered, a word's own prompt has its harakat back. */
      const after = host.querySelector('[data-el="question-prompt-text"]');
      if (after && /[؀-ۿ]/.test(text(after)) && HARAKA.test(text(after))) met.afterMarked = true;
      click([...host.querySelectorAll("button")].find((b) => /^Continue$/.test((b.textContent || "").trim())));
      await sleep(200);
    }
    r.unmount();
    host.remove();
    const KEY = "arabic-trainer:arabic-trainer-v3";
    let was = localStorage.getItem(KEY);
    for (let t = 0, still = 0; t < 40 && still < 4; t++) {
      await sleep(100);
      const now = localStorage.getItem(KEY);
      still = now === was ? still + 1 : 0;
      was = now;
    }
    return met;
  };

  materialQuiet = true;
  /* The tap tip shows in a learner's first three sessions with a bare
     word, counted on the device: none yet, whatever the walks above did. */
  localStorage.removeItem("arabic-trainer-marks-tip");
  const fresh = await walk([0, 1, 2, 3, 4].map((i) => card(i)));
  const known = await walk([0, 1, 2, 3, 4].map((i) => card(i, meaningKnown)));
  /* And past the third, it is not shown again. */
  localStorage.setItem("arabic-trainer-marks-tip", "3");
  const later = await walk([0, 1, 2, 3, 4].map((i) => card(i, meaningKnown)));
  materialQuiet = false;
  check("a new word is shown with its harakat while its meaning is learnt",
    fresh.promptsInScript > 0 && fresh.promptsMarked === fresh.promptsInScript && fresh.promptsBare === 0, JSON.stringify(fresh));
  /* Not every set: the walk answers the typed questions "I don't know",
     and two misses running on the first level rightly give a word its
     marks back. */
  check("once its meaning is known, its options are shown without them",
    known.choiceSets > 0 && known.choicesBare > 0, JSON.stringify(known));
  check("with the hint button, which puts them back on every option",
    known.revealButton && known.revealed, JSON.stringify(known));
  check("which makes a right answer a near miss, and says so",
    known.nearMiss && /near miss/.test(known.nearVerdict), JSON.stringify(known));
  check("a bare matching grid puts its harakat back from the hint button, and away again",
    known.gridHintTried && known.gridNoReveal && known.gridHintShows && known.gridHintHides, JSON.stringify(known));
  if (known.promptsBare > 0) {
    check("a bare word on the prompt says it can be tapped, and a tap puts its harakat back",
      known.tip && known.tappedShows, JSON.stringify(known));
  }
  /* Since 0.833 a card is asked the level it is working on and nothing under
     it, so a word whose meaning is known is not put on the prompt by itself
     any more: the questions that do that are its first level's. Where one
     still is (a level above with nothing it can ask yet), the tip and the
     tap are checked as before; otherwise that it is not. */
  if (later.promptsBare > 0) {
    check("after three sessions the tip is not shown, and the tap still works",
      !later.tip && later.tappedShows, JSON.stringify(later));
  } else {
    check("a word whose meaning is known is not asked on its own prompt again",
      later.promptsInScript === 0 && later.choicesBare > 0, JSON.stringify(later));
  }
  check("nothing went wrong on the way", errors.length === before, errors.slice(before).join("\n"));
}

/* ---- a course's path, for a learner (0.617) ----
   Home shows the course's current unit above Start session, with its
   stages; Progress shows the whole path above the deck tiles, where the
   units are not; a locked unit opens read-only, with no button. And a
   learner with no path is shown none of it. */
{
  const before = errors.length;
  const KEY = "arabic-trainer:arabic-trainer-v3";
  const mount = async () => {
    localStorage.setItem(KEY, JSON.stringify({ version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items: [] }));
    localStorage.removeItem("arabic-trainer:material");
    /* This account teaches too, and a teacher opens into Teaching; asked
       for Learning, as the space's own Learn button asks. */
    window.history.replaceState(null, "", `${window.location.pathname}?open=learn`);
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    await sleep(1800);
    return { host, r };
  };
  /* Last in the file: the app the walks above share is put away, so the
     tab bar on screen is this one's. */
  root.unmount();
  await sleep(200);
  const plain = await mount();
  check("a learner with no path has no path line on Home",
    !plain.host.querySelector('[data-el="path-home"]'), "a path line with no path");
  plain.r.unmount();
  plain.host.remove();

  studentPath = true;
  const { host, r } = await mount();
  const homeLine = host.querySelector('[data-el="path-home"]');
  const said = homeLine ? (homeLine.textContent || "").replace(/\s+/g, " ") : "";
  check("Home shows the course's current unit, with its stages, above Start session",
    /Arabic 101 · Unit 1 of 2 · Greetings unit/.test(said) && /Words 0\/1/.test(said) && /Sentences 0\/0/.test(said),
    said || "no path line");
  /* The current unit, opened from its line on Home. */
  click(/** @type {any} */ (homeLine));
  await sleep(500);
  const openPage = document.querySelector('[data-el="unit-page"]');
  check("the Home line opens its unit, which offers Practise this unit",
    !!openPage && /Practice this unit/.test(openPage.textContent || ""), openPage ? openPage.textContent || "" : "no page");
  check("and, being open, offers Mark as cleared", !!openPage && /Mark as cleared/.test(openPage.textContent || ""),
    openPage ? openPage.textContent || "" : "no page");
  backOut();
  await sleep(300);
  const tabsNow = () => [...document.querySelectorAll("[role=tab]")];
  const progressTab = tabsNow().find((b) => /^Progress$/.test((b.textContent || "").trim()) && host.contains(b))
    || tabsNow().find((b) => /^Progress$/.test((b.textContent || "").trim()));
  click(progressTab || null);
  await sleep(900);
  const pathRows = [...host.querySelectorAll('[data-el="progress-path"] button')].map((b) => (b.textContent || "").replace(/\s+/g, " "));
  check("Progress shows the path in order, current then locked",
    pathRows.length === 2 && /1\. Greetings unit.*Current/.test(pathRows[0]) && /2\. Family unit.*Locked/.test(pathRows[1]),
    pathRows.join(" | ") || `no path on Progress; bare: ${!!host.querySelector(".at-screen.bare")}; tabs: ${tabsNow().map((b) => `${(b.textContent || "").trim()}:${host.contains(b)}`).join(",")}; modes: ${[...document.querySelectorAll(".at-wheremode")].map((b) => b.textContent).join(",")}`);
  const tiles = [...host.querySelectorAll(".at-deckstatname")].map((t) => t.textContent || "");
  check("a unit is not among the deck tiles", !tiles.some((t) => /Greetings unit|Family unit/.test(t)), tiles.join(" | "));
  click([...host.querySelectorAll('[data-el="progress-path"] button')][1] || null);
  await sleep(500);
  const page = document.querySelector('[data-el="unit-page"]');
  const pageText = page ? (page.closest(".at-screen") || page).textContent || "" : "";
  check("a locked unit opens read-only, says what opens it, and offers no practice",
    /Finish unit 1 to open this one/.test(pageText) && !/Practice this unit|Mark as cleared/.test(pageText), pageText.replace(/\s+/g, " ").slice(0, 200));
  backOut();
  studentPath = false;
  r.unmount();
  host.remove();
  localStorage.removeItem("arabic-trainer:material");
  check("and nothing threw on a learner's path", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- a module shared with a student (0.848) ----
   The student's sign-in link with `?module=`: signed out or signed in as
   that student, it lands on the module's page, with Practice this module
   for a deck; a locked unit sent this way can be practiced; an unknown
   module says so and leaves the app on Home. */
{
  const before = errors.length;
  const KEY = "arabic-trainer:arabic-trainer-v3";
  const main = { id: "main", slug: "main", name: "Main", logo: "", colour: "" };
  const lina = {
    handle: "lina-5d6e", displayName: "Lina", key: "willow-amber-quartz-fjord-7e3a", admin: false,
    keyOnly: false, keySaved: true, org: main, linkKey: "meadow-raven-saffron-cedar-3c5d",
  };
  whoamiAs = null;
  whoamiKeys.clear();
  whoamiKeys.set(lina.key, lina);
  whoamiKeys.set(lina.linkKey, lina);
  /* A course card's item is its id with `srv` before it. */
  const asked = new Set([card.id, phrase.id].flatMap((id) => [id, `srv${id}`]));
  /** Opens the app at an address, as a fresh page would; signed in as Lina or nobody. */
  const open = async (/** @type {string} */ address, /** @type {boolean} */ signedIn) => {
    localStorage.setItem(KEY, JSON.stringify({ version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, items: [] }));
    localStorage.removeItem("arabic-trainer:material");
    for (const k of Object.keys(localStorage)) if (/teaches/.test(k)) localStorage.removeItem(k);
    if (signedIn) localStorage.setItem("arabic-account", JSON.stringify(lina));
    else localStorage.removeItem("arabic-account");
    window.history.replaceState(null, "", address);
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    let said = "";
    for (let i = 0; i < 40 && !document.querySelector('[data-el="module-page"], [data-el="unit-page"]'); i++) {
      await sleep(100);
      said = said || ((document.querySelector(".at-snack") || {}).textContent || "");
    }
    await sleep(300);
    said = said || ((document.querySelector(".at-snack") || {}).textContent || "");
    const close = () => {
      r.unmount();
      host.remove();
    };
    return { host, close, said };
  };
  const topScreen = (/** @type {string} */ el) => {
    const at = document.querySelector(`[data-el="${el}"]`);
    return at ? ((at.closest(".at-screen") || at).textContent || "").replace(/\s+/g, " ") : "";
  };
  const addressClean = () => !/module=/.test(window.location.search) && !/#key=/.test(window.location.hash);

  /* 1. Signed out: signed in, on the deck's page, and practice is that deck's. */
  {
    const app = await open(`/?module=d1#key=${lina.linkKey}`, false);
    const page = document.querySelector('[data-el="module-page"]');
    check("a shared deck's link opened signed out signs the student in and opens the deck's page",
      !!page && /Practice this module/.test(page.textContent || "") && /Lesson 1/.test(topScreen("module-page")),
      topScreen("module-page") || (app.host.textContent || "").slice(0, 160));
    check("and the address keeps neither the module nor the key", addressClean(), window.location.search + window.location.hash);
    click(page ? [...page.querySelectorAll("button")].find((b) => /^Practice this module$/.test((b.textContent || "").trim())) || null : null);
    await sleep(800);
    const seen = new Set();
    for (let i = 0; i < 8; i++) {
      const ex = document.querySelector(".at-exercise[data-card]");
      if (!ex) break;
      seen.add(ex.getAttribute("data-card") || "");
      click(document.querySelector('[data-el="dont-know-button"]'));
      await sleep(150);
      if (!document.querySelector('[data-el="verdict"]')) {
        click(document.querySelector('[data-el="check-button"]'));
        await sleep(150);
      }
      click([...document.querySelectorAll("button")].find((b) => /^Continue$/.test((b.textContent || "").trim())) || null);
      await sleep(200);
    }
    check("Practice this module starts a session whose cards are all from that deck",
      seen.size > 0 && [...seen].every((id) => asked.has(id)), [...seen].join(", ") || "no session");
    app.close();
  }

  /* 2. Signed in as that student already: the same page, and a clean address. */
  {
    const app = await open(`/?module=d1#key=${lina.linkKey}`, true);
    check("opened already signed in as that student, it lands on the same page",
      /Practice this module/.test(topScreen("module-page")) && /Lesson 1/.test(topScreen("module-page")),
      (app.host.textContent || "").slice(0, 160));
    check("and the address afterwards holds neither the module nor the key", addressClean(), window.location.search + window.location.hash);
    backOut();
    await sleep(300);
    /* 7. A deck opened from Progress in the normal way has the button too. */
    click([...app.host.querySelectorAll("button.at-deckstat")].find((b) => /Review/.test(b.textContent || "")) || null);
    await sleep(400);
    check("a deck opened from Progress has Practice this module",
      /Practice this module/.test(topScreen("module-page")) && /Review/.test(topScreen("module-page")),
      topScreen("module-page") || [...app.host.querySelectorAll("button.at-deckstat")].map((b) => b.textContent).join(" | "));
    app.close();
  }

  /* 3. A locked unit sent by link: practiced anyway; from Progress, still locked. */
  studentPath = true;
  {
    const app = await open(`/?module=u2#key=${lina.linkKey}`, true);
    const unit = topScreen("unit-page");
    check("a locked unit sent by link offers Practice this unit, and says the teacher sent it",
      /Family unit/.test(unit) && /Practice this unit/.test(unit) && /Your teacher sent you this unit, so you can practice it now\./.test(unit) &&
        !/Finish unit 1 to open this one/.test(unit) && !/Mark as cleared/.test(unit),
      unit || (app.host.textContent || "").slice(0, 160));
    backOut();
    await sleep(300);
    const progressTab = [...document.querySelectorAll("[role=tab]")].find((b) => /^Progress$/.test((b.textContent || "").trim()));
    click(progressTab || null);
    await sleep(600);
    click([...app.host.querySelectorAll('[data-el="progress-path"] button')][1] || null);
    await sleep(400);
    const again = topScreen("unit-page");
    check("opened from Progress, the same unit is still locked, with no button",
      /Finish unit 1 to open this one/.test(again) && !/Practice this unit|Your teacher sent you/.test(again), again || "(no page)");
    backOut();
    app.close();
  }
  studentPath = false;

  /* 4. A module that is not theirs: said, and Home stays. */
  {
    const app = await open(`/?module=dnothere#key=${lina.linkKey}`, true);
    check("an unknown module says it is not in their courses, and the app stays on Home",
      /That module is not in your courses\. Ask your teacher\./.test(app.said) &&
        !document.querySelector('[data-el="module-page"], [data-el="unit-page"]') && !!app.host.querySelector('[data-el="practice"]') &&
        addressClean(),
      `${app.said || "(nothing said)"} · ${window.location.search} · practice ${!!app.host.querySelector('[data-el="practice"]')}`);
    app.close();
  }

  whoamiKeys.clear();
  window.history.replaceState(null, "", "/");
  localStorage.removeItem("arabic-trainer:material");
  localStorage.setItem("arabic-account", JSON.stringify(account));
  check("and nothing threw opening shared modules", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- a personal set, asked of a learner (0.630) ----
   A set of three pictures with two word lists. Start session asks for the
   list first, then the teacher's question for each picture, in the
   teacher's own words; the answers are kept in the practice document, and
   Home says what is still waiting. */
{
  const before = errors.length;
  const KEY = "arabic-trainer:arabic-trainer-v3";
  localStorage.setItem(KEY, JSON.stringify({ version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items: [] }));
  localStorage.removeItem("arabic-trainer:material");
  window.history.replaceState(null, "", `${window.location.pathname}?open=learn`);
  studentSets = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  r.render(React.createElement(App));
  await sleep(1800);
  const waiting = () => {
    const el = host.querySelector('[data-el="set-waiting"]');
    return el ? (el.textContent || "").replace(/\s+/g, " ") : "";
  };
  check("Home says how many pictures of the set are waiting", /3 pictures in Our family are waiting for your answer/.test(waiting()), waiting() || "no line");
  click(buttonNamed(/^Practice(?! this)/));
  await sleep(500);
  const top = () => [...document.querySelectorAll(".at-screen")].pop();
  const text = () => ((top() || {}).textContent || "").replace(/\s+/g, " ");
  check("before the session, the learner is asked which list", /Which words do you want to learn\?/.test(text()) && /Hanoi/.test(text()) && /Saigon/.test(text()), text().slice(0, 200));
  const radio = (/** @type {RegExp} */ re) => [...(top() || document).querySelectorAll(".at-tickrow")].find((row) => re.test(row.textContent || ""));
  click(radio(/Hanoi/)?.querySelector("input"));
  await sleep(150);
  click(buttonNamed(/^Continue$/));
  await sleep(400);
  check("then the teacher's question for the first picture, with the list's meanings and the teacher's own buttons",
    /1 of 3/.test(text()) && /Who is she to you\?/.test(text()) && /father's younger sister/.test(text()) && /Not someone I know/.test(text()) && /Skip for now/.test(text()),
    text().slice(0, 300));
  click(radio(/grandmother/)?.querySelector("input"));
  await sleep(150);
  click(buttonNamed(/^Next$/));
  await sleep(400);
  check("the second picture comes next", /2 of 3/.test(text()), text().slice(0, 120));
  click(buttonNamed(/^Not someone I know$/));
  await sleep(400);
  check("then the third", /3 of 3/.test(text()), text().slice(0, 120));
  click(buttonNamed(/^Skip for now$/));
  await sleep(400);
  check("and at the end, thanks, with each answer", /Thanks\. That.s all for now\./.test(text()) && /grandmother/.test(text()) && /Not someone I know/.test(text()) && /Not answered yet/.test(text()),
    text().slice(0, 300));
  backOut();
  await sleep(1000); // the 600 ms save debounce
  const doc = JSON.parse(localStorage.getItem(KEY) || "{}");
  const answerOf = (/** @type {string} */ id) => {
    const it = (doc.items || []).find((/** @type {any} */ x) => x.id === `srv${id}`);
    return it && it.forms && it.forms[0] && it.forms[0].s ? it.forms[0].s["set-answer"] : null;
  };
  const [a, b, c] = SET_PICTURES.map((p) => answerOf(p.id));
  check("the practice document holds the three answers, each with the list",
    !!a && a.meaning === "grandmother" && a.list === "dNorth" && !!b && b.none === true && b.list === "dNorth" && !!c && c.skip === true && !c.meaning,
    JSON.stringify([a, b, c]));
  check("and Home says one picture is waiting", /1 picture in Our family is waiting for your answer/.test(waiting()), waiting() || "no line");
  studentSets = false;
  r.unmount();
  host.remove();
  localStorage.removeItem("arabic-trainer:material");
  check("and nothing threw asking a set's questions", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- Try it as a student (0.787) ----
   From a course's screen: a session over the cards its students get, under
   a strip, to the end screen with Back to teaching, and nothing stored.
   With every card a draft, the button is dimmed and says why. */
{
  const before = errors.length;
  const openCourse = async () => {
    localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
      version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items: [],
    }));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    await sleep(1500);
    if (!host.querySelector(".at-screen.bare")) {
      click(host.querySelector('[data-el="where-you-are"]'));
      await sleep(200);
      click([...document.querySelectorAll(".at-wheremode")].find((b) => /^Teach$/.test(b.textContent || "")) || null);
      await sleep(900);
    }
    click([...host.querySelectorAll(".at-dock [role=tab]")].find((b) => /^Home\d*$/.test((b.textContent || "").trim())) || null);
    await sleep(500);
    click([...document.querySelectorAll(".at-deckcard")].find((t) => /Arabic 101/.test(t.textContent || "")) || null);
    await sleep(500);
    return { host, r };
  };
  const tryBox = () => /** @type {any} */ (([...document.querySelectorAll(".at-screen.cardform")].pop() || document).querySelector('[data-el="try-student"]'));
  {
    const { host, r } = await openCourse();
    const btn = tryBox() ? tryBox().querySelector("button") : null;
    check("a course with published cards offers Try as a student, in the facts panel",
      !!btn && (btn.textContent || "").trim() === "Try as a student" && !btn.disabled &&
        !!btn.closest('[data-el="facts"]'), tryBox() ? tryBox().textContent : "(no button)");
    const stored = localStorage.getItem("arabic-trainer:arabic-trainer-v3");
    click(btn);
    await sleep(800);
    const strip = () => document.querySelector('[data-el="trial-strip"]');
    check("and it starts a session under the strip, counting its questions",
      !!strip() && /Practising as a student · nothing is recorded/.test((strip() || {}).textContent || "") &&
        ((strip() || document).querySelector(".at-trialstop") || {}).textContent === "Exit" &&
        /^1 \/ [1-8]$/.test(((document.querySelector('[data-el="session-count"]') || {}).textContent || "").trim()),
      `${(strip() || {}).textContent || "(no strip)"} · ${((document.querySelector('[data-el="session-count"]') || {}).textContent || "").trim()}`);
    let steps = 0;
    for (; steps < 12 && !document.querySelector('[data-el="back-to-teaching"]'); steps++) {
      if (document.querySelector('[data-el="answer-match"]')) await playGrid();
      else click(buttonNamed(/^I don't know$/));
      await sleep(150);
      click(buttonNamed(/Continue|Next/));
      await sleep(250);
    }
    const end = document.querySelector('[data-el="back-to-teaching"]');
    check("answered through, the end screen has Back to teaching and no Keep going or Done, under the strip",
      !!end && !!strip() && !document.querySelector('[data-el="keep-going-button"], [data-el="done-button"]'),
      end ? "ok" : `(no end after ${steps} steps) ${(document.body.textContent || "").slice(0, 120)}`);
    check("and nothing was written to the stored progress",
      localStorage.getItem("arabic-trainer:arabic-trainer-v3") === stored, "(changed)");
    click(end);
    await sleep(900);
    check("Back to teaching returns to the course's screen",
      !strip() && !!tryBox() && /^Arabic 101$/.test((([...document.querySelectorAll(".at-screen.cardform")].pop() || document).querySelector(".at-screenhead h2") || {}).textContent || ""),
      ((([...document.querySelectorAll(".at-screen.cardform")].pop() || document).querySelector(".at-screenhead h2") || {}).textContent || "(no screen)"));
    r.unmount();
    host.remove();
  }
  {
    allDraft = true;
    const { host, r } = await openCourse();
    const btn = tryBox() ? tryBox().querySelector("button") : null;
    check("with only drafts, Try as a student is dimmed and says to publish a card first",
      !!btn && btn.disabled && /Publish a card first\./.test((tryBox() || {}).textContent || ""), tryBox() ? tryBox().textContent : "(no button)");
    allDraft = false;
    r.unmount();
    host.remove();
  }
  check("and nothing threw trying as a student", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- First steps on Teaching's Home (0.789) ----
   A teacher whose one course is empty sees them, 1 of 4, in place of the
   To do row for that course; Hide puts the row back; the You menu brings
   them back; Home's count matches what To do shows. A course that already
   has a student keeps them away. */
{
  const before = errors.length;
  const openHome = async () => {
    localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
      version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items: [],
    }));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    await sleep(1500);
    if (!host.querySelector(".at-screen.bare")) {
      click(host.querySelector('[data-el="where-you-are"]'));
      await sleep(200);
      click([...document.querySelectorAll(".at-wheremode")].find((b) => /^Teach$/.test(b.textContent || "")) || null);
      await sleep(900);
    }
    click([...host.querySelectorAll(".at-dock [role=tab]")].find((b) => /^Home\d*$/.test((b.textContent || "").trim())) || null);
    await sleep(500);
    return { host, r };
  };
  const forget = () => {
    for (const k of [...Array(localStorage.length).keys()].map((i) => localStorage.key(i) || "")) {
      if (k.startsWith("arabic-trainer:first-steps:")) localStorage.removeItem(k);
    }
  };
  const block = () => document.querySelector('[data-el="first-steps"]');
  const rows = () => [...document.querySelectorAll('[data-el="first-step"]')];
  const todoKeys = () => [...document.querySelectorAll('[data-el="todo"] [data-el="todo-item"]')].map((el) => el.getAttribute("data-todo") || "");
  const badge = () => ((([...document.querySelectorAll(".at-dock [role=tab]")].find((b) => /^Home/.test((b.textContent || "").trim())) || {}).textContent) || "").trim().replace(/^Home/, "");
  forget();
  emptyTeacher = true;
  {
    const { host, r } = await openHome();
    const said = ((block() || {}).textContent || "").replace(/\s+/g, " ");
    check("a teacher with one empty course sees First steps, 1 of 4, with Hide",
      !!block() && /Welcome, /.test(said) && /Get your class going · 1 of 4/.test(said) && /Hide/.test(said) && rows().length === 4 &&
        rows()[0].classList.contains("done") && !rows()[1].classList.contains("done") && /Join a course/.test(rows()[0].textContent || "") &&
        /Create your first cards/.test(rows()[1].textContent || "") && /** @type {any} */ (rows()[2]).disabled,
      said.slice(0, 200) || "(no block)");
    /* 0.791: the same words throughout; the action word underlined while
       the step can be done; a done step plain text, not a button. */
    const verbOf = (/** @type {Element} */ el) => ((el.querySelector(".at-fsverb") || {}).textContent || "");
    check("each step keeps its words, the action word a link on open steps only",
      rows().map((r) => (r.querySelector(".at-fstext") || {}).textContent || "").join(" | ") ===
        "Join a course | Create your first cards | Practise as a studentA trial run, as if you were one of your students. | Invite your class" &&
        rows()[0].tagName !== "BUTTON" && !verbOf(rows()[0]) && verbOf(rows()[1]) === "Create" && !verbOf(rows()[2]) && verbOf(rows()[3]) === "Invite" &&
        !document.querySelector(".at-fsgo"),
      rows().map((r) => `${r.tagName}:${verbOf(r)}:${(r.textContent || "").trim()}`).join(" | "));
    /* 0.792: To do is not shown at all while the list is, nor counted. */
    check("and while it shows, To do is not on Home at all",
      !!block() && !document.querySelector('[data-el="todo"]'), todoKeys().join(" | ") || "(To do still there, empty)");
    check("and Home's button in the bar counts nothing",
      badge() === "", badge());
    const head = block() ? (block() || document).querySelector(".at-fshead h3.at-eyebrow") : null;
    check("and Get your class going is the small-capitals label, with Hide beside it (0.793)",
      !!head && /^Get your class going\s·\s1\sof\s4$/.test((head.textContent || "").trim()), head ? head.outerHTML.slice(0, 120) : "(no heading)");
    /* Invite your class opens over Home (0.793): back comes straight home. */
    click(document.querySelector('[data-el="first-step"][data-step="4"]'));
    await sleep(400);
    const invScreen = () => [...document.querySelectorAll(".at-screen.at-invite")].pop();
    check("Invite your class opens over Home, with no course screen under it",
      !!invScreen() && !document.querySelector('.at-screen.cardform [data-el="course-head"]'), invScreen() ? "(a course screen under it)" : "(no invite screen)");
    click(invScreen() ? /** @type {any} */ (invScreen()).querySelector('[aria-label="Back"]') : null);
    await sleep(400);
    check("and back from it is Home, with the list still there", !invScreen() && !!block() && !document.querySelector(".at-screen.cardform"),
      invScreen() ? "(still open)" : "(not Home)");
    click(block() ? [...(block() || document).querySelectorAll("button")].find((b) => (b.textContent || "").trim() === "Hide") || null : null);
    await sleep(400);
    check("Hide takes the block away, and To do's row for the course comes back",
      !block() && todoKeys().includes("start:c1"), todoKeys().join(" | ") || "(no To do)");
    check("and Home's count follows", badge() === String(todoKeys().length), `${badge()} · ${todoKeys().length}`);
    click(document.querySelector(".at-cornerbtn"));
    await sleep(250);
    const item = /** @type {any} */ (document.querySelector('[data-el="show-first-steps"]'));
    check("the You menu then offers Show first steps", !!item, "(no item)");
    click(item);
    await sleep(500);
    check("and it brings the block back, with its ticks",
      !!block() && /1\sof\s4/.test((block() || {}).textContent || "") && !document.querySelector('[data-el="todo"]'),
      ((block() || {}).textContent || "(no block)").slice(0, 120));
    r.unmount();
    host.remove();
  }
  forget();
  emptyTeacher = false;
  /* Two students, and a teacher of the course on the list too, are not a
     class yet (0.790); three are. */
  joinedStudents = ["rana-1", "omar-2", account.handle];
  {
    const { host, r } = await openHome();
    check("two students and the teacher themselves do not keep First steps away", !!block(), "(no block)");
    r.unmount();
    host.remove();
  }
  forget();
  joinedStudents = ["rana-1", "omar-2", "lina-3"];
  {
    const { host, r } = await openHome();
    check("a teacher whose course already has three students is not shown First steps", !block(), ((block() || {}).textContent || "").slice(0, 80));
    r.unmount();
    host.remove();
  }
  joinedStudents = [];
  forget();
  hideFirstSteps();
  check("and nothing threw on First steps", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- a course's path, in Teaching (0.616) ----
   A course with two units, the first published there: its page shows the
   path above its decks, each unit with its number and whether it is
   published, and a unit is not among the ordinary decks. Opened, a unit
   is headed with its number and shows its checklist. */
{
  const before = errors.length;
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items: [],
  }));
  teachesTwo = false;
  withPath = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  r.render(React.createElement(App));
  await sleep(1500);
  if (!host.querySelector(".at-screen.bare")) {
    click(host.querySelector('[data-el="where-you-are"]'));
    await sleep(200);
    click([...document.querySelectorAll(".at-wheremode")].find((b) => /^Teach$/.test(b.textContent || "")) || null);
    await sleep(900);
  }
  const frame = () => host.querySelector(".at-screen.bare") || host;
  const tab = [...host.querySelectorAll(".at-dock [role=tab]"), ...frame().querySelectorAll("button")]
    .filter((b) => /^Home\d*$/.test((b.textContent || "").trim())).pop();
  click(tab || null);
  await sleep(500);
  const courseTile = [...document.querySelectorAll(".at-deckcard")].find((t) => /Arabic 101/.test(t.textContent || ""));
  check("the teacher's course is listed", !!courseTile, "no Arabic 101 tile");
  click(courseTile || null);
  await sleep(500);
  /* A course's screen (0.740, the owner's choice): its name is the
     heading, with its language and students under it; one Modules section
     holds its units, studied in order, then its decks, studied in any
     order, as rows of one kind. No Path section, and no deck as a chip
     with a cross. */
  const courseScreen0 = () => [...document.querySelectorAll(".at-screen.cardform")].pop() || document.body;
  const pathBlock = courseScreen0().querySelector('[data-el="course-modules"]');
  const heads = [...courseScreen0().querySelectorAll(".at-formnum")].map((h) => (h.textContent || "").trim());
  const courseBar = ((courseScreen0().querySelector(".at-screenhead h2") || {}).textContent || "").trim();
  const headLine = [...courseScreen0().querySelectorAll('[data-el="course-head"] .at-formline')].map((l) => (l.textContent || "").trim()).join(" | ");
  /* Since 0.756 (the owner's 8a, 9a) the name is the bar's title; since
     0.795 (the owner's 6a) its language and counts are two lines of a
     dotted panel under it, without "Course ·". */
  check("a course's name is the bar's title, with its language, then students and modules, under it",
    courseBar === "Arabic 101" && /^Palestinian Arabic \| 3 students · \d+ modules?$/.test(headLine) && !heads.includes("Arabic 101") && !heads.includes("This course") && !heads.includes("Path"),
    `${courseBar} · ${heads.join(" | ")} · ${headLine}`);
  /* Above the tabs since 0.753 (the owner's 16a), so it shows on all
     three; and no pencil for a teacher who is not an administrator. */
  const courseHead = courseScreen0().querySelector('[data-el="course-head"]');
  check("and the name and line sit above the tabs, in no tab's panel",
    !!courseHead && !courseHead.closest('[role="tabpanel"]') &&
      !!(courseHead.compareDocumentPosition(courseScreen0().querySelector('[role="tablist"]') || courseHead) & 4),
    courseHead ? "(inside a panel, or under the tabs)" : "(no course head)");
  check("and a teacher who is not an administrator has no three dots or pencil to rename it",
    !courseScreen0().querySelector('[aria-label="Rename this course"], [aria-label="More for this course"]'), "(a way to rename is there)");
  const groupLabels = pathBlock ? [...pathBlock.querySelectorAll(".at-modgroup")].map((l) => (l.textContent || "").trim()) : [];
  check("one Modules section, its two labels word for word",
    groupLabels.join(" | ") === "Units, studied in order | Decks, studied in any order", groupLabels.join(" | ") || "no Modules section");
  const unitRows = () => [...((courseScreen0().querySelector('[data-el="course-units"]')) || document.createElement("div")).querySelectorAll('[data-el="path-unit"]')];
  const rows = unitRows().map((x) => (x.textContent || "").replace(/\s+/g, " "));
  check("the units in order, each with its number, whether it is published and its size",
    rows.length === 3 && /^1 · Greetings unit/.test(rows[0]) && /Greetings unitOpen to students · 1 card/.test(rows[0]) && !/\bUnit ·/.test(rows.join(" ")) &&
      /^2 · Family unit/.test(rows[1]) && /Family unitNot open yet · 0 cards/.test(rows[1]) && /^3 · Travel unit/.test(rows[2]),
    rows.join(" | ") || "no unit rows");
  const deckRows = pathBlock ? [...pathBlock.querySelectorAll('[data-el="course-deck"]')].map((x) => (x.textContent || "").replace(/\s+/g, " ")) : [];
  check("the decks under them, each with its kind and size, and no chip with a cross",
    deckRows.length === 1 && /^Lesson 12 cards/.test(deckRows[0]) && !/Deck ·/.test(deckRows[0]) && !courseScreen0().querySelector(".at-deckpill") &&
      !/Greetings unit|Family unit/.test(deckRows.join(" ")),
    deckRows.join(" | ") || "no deck rows");
  const unitRow = (/** @type {RegExp} */ re) => unitRows().find((x) => re.test(x.textContent || ""));
  const publishOf = (/** @type {RegExp} */ re) => [...(unitRow(re) || document.createElement("div")).querySelectorAll("button.at-btn")]
    .find((b) => (b.textContent || "").trim() === "Open to students");
  check("only a draft unit's row has Publish; an empty one's is grey",
    !publishOf(/Greetings unit/) && !!publishOf(/Family unit/) && !!publishOf(/Family unit/)?.classList.contains("off") &&
      !!publishOf(/Travel unit/) && !publishOf(/Travel unit/)?.classList.contains("off"),
    rows.join(" | "));
  /* The three dots in the row's top right (0.741), and along its foot
     Open to students alone: no arrows on any unit since 0.750. */
  {
    const row = unitRow(/Family unit/) || document.createElement("div");
    const foot = [...row.querySelectorAll(".at-unitfoot [aria-label], .at-unitfoot .at-btn")].map((b) => b.getAttribute("aria-label") || (b.textContent || "").trim());
    check("a unit row's three dots are in its top line, and its foot holds Open to students alone, with no arrows on any unit",
      !!row.querySelector(".at-deckacts .at-morebtn") && !row.querySelector(".at-unitfoot .at-morebtn") &&
        foot.join(" | ") === "Open to students" && !unitRows().some((x) => x.querySelector('[aria-label^="Move "]')) &&
        !(unitRow(/Greetings unit/) || document.createElement("div")).querySelector(".at-unitfoot"),
      foot.join(" | ") || "(no foot)");
  }
  click(publishOf(/Family unit/) || null);
  await sleep(300);
  const said = ((document.querySelector(".at-snack") || {}).textContent || "").trim();
  check("an empty unit's Publish says Add a card first, and asks nothing of the server",
    /Add a card first/.test(said) && publishedUnits.length === 0, said || "(nothing said)");
  click(document.querySelector(".at-snackx"));
  click(publishOf(/Travel unit/) || null);
  await sleep(600);
  check("a draft unit's Publish publishes it, with no checklist on the way",
    publishedUnits.length === 1 && publishedUnits[0].deckId === "u3" && !publishOf(/Travel unit/) &&
      /Travel unitOpen to students/.test((unitRow(/Travel unit/) || {}).textContent || "") && !document.querySelector('[data-el="unit-checklist"]'),
    `${JSON.stringify(publishedUnits)} · ${((unitRow(/Travel unit/) || {}).textContent || "").replace(/\s+/g, " ")}`);
  /* A published unit's three dots: three rows, each with its line. */
  click((unitRow(/Greetings unit/) || document.createElement("div")).querySelector(".at-morebtn"));
  await sleep(200);
  const dotRows = [...document.querySelectorAll(".at-moresheet .at-sheetact")].map((b) =>
    `${((b.querySelector("b") || {}).textContent || "").trim()} = ${((b.querySelector("i") || {}).textContent || "").trim()}`);
  check("a published unit's three dots: Move unit, Open it early, Remove from the course and Delete this unit, each with its line",
    dotRows.join(" | ") === "Move unit = Change the order students study units in. | " +
      "Open it early = Students can start this unit now, without finishing the earlier ones. | " +
      "Remove from Arabic 101 = It stays in Material, and in any other course it is in. | " +
      "Delete this unit = From every course, for good. You will be asked to confirm." && !document.querySelector(".at-screen.cardform .at-unitcourse"),
    dotRows.join(" | ") || "(no sheet)");
  click(document.querySelector('.at-moresheet [aria-label="Close"]'));
  await sleep(150);
  /* Move units (0.750, the owner's 1a, 2a, 3b, 7a): Move unit in a unit's
     dots opens a screen of slim rows with arrows; nothing is sent until
     Apply, which sends the whole order at once. */
  const moveScreen = () => /** @type {HTMLElement | null} */ (document.querySelector('[data-el="move-units"]')?.closest(".at-screen") || null);
  const moveRows = () => [...((moveScreen() || document.createElement("div")).querySelectorAll('[data-el="move-unit"]'))];
  const moveTitles = () => moveRows().map((x) => `${((x.querySelector(".at-movenum") || {}).textContent || "").trim()} ${((x.querySelector(".at-movetitle") || {}).textContent || "").trim()}`);
  const moveBtn = (/** @type {string} */ word) => /** @type {HTMLButtonElement | null} */ (
    [...((moveScreen() || document.createElement("div")).querySelectorAll("button"))].find((b) => (b.textContent || "").trim() === word) || null);
  const moveArrow = (/** @type {string} */ label) => /** @type {HTMLButtonElement | null} */ (
    (moveScreen() || document.createElement("div")).querySelector(`[aria-label="${label}"]`));
  const openMove = async (/** @type {RegExp} */ re) => {
    click((unitRow(re) || document.createElement("div")).querySelector(".at-morebtn"));
    await sleep(200);
    click([...document.querySelectorAll(".at-moresheet .at-sheetact")].find((b) => ((b.querySelector("b") || {}).textContent || "").trim() === "Move unit") || null);
    await sleep(400);
  };
  const orderNow = () => unitRows().map((x) => ((x.querySelector(".at-decktitle") || {}).textContent || "").trim());
  await openMove(/Family unit/);
  {
    const scr = moveScreen();
    const title = ((scr && scr.querySelector(".at-screentitle, h1, h2")) || {}).textContent || "";
    const on = moveRows().filter((x) => x.classList.contains("on")).map((x) => ((x.querySelector(".at-movetitle") || {}).textContent || "").trim());
    check("Move unit opens Move units: a row per unit, the tapped one marked, the first's up arrow off, Apply off",
      title.trim() === "Move units" && moveRows().length === 3 && on.join() === "Family unit" &&
        !!moveArrow("Move Greetings unit up")?.disabled && !moveArrow("Move Greetings unit down")?.disabled && !!moveBtn("Apply")?.disabled &&
        !!moveBtn("Cancel") && !moveBtn("Done"),
      `${title} · ${moveTitles().join(" | ")} · on: ${on.join()}`);
  }
  click(moveArrow("Move Greetings unit down"));
  await sleep(300);
  check("a down arrow reorders and renumbers the rows, sends nothing, and turns Apply on",
    moveTitles().join(" | ") === "1 Family unit | 2 Greetings unit | 3 Travel unit" && orderedUnits.length === 0 && movedUnits.length === 0 &&
      !moveBtn("Apply")?.disabled,
    `${moveTitles().join(" | ")} · ${orderedUnits.length} sent`);
  click(moveBtn("Apply"));
  await sleep(700);
  check("Apply sends the whole new order once, closes the screen, and the course shows it",
    orderedUnits.length === 1 && orderedUnits[0].courseId === "c1" && orderedUnits[0].order.join() === "u2,u1,u3" && !moveScreen() &&
      orderNow()[0] === "1 · Family unit" && orderNow()[1] === "2 · Greetings unit" && movedUnits.length === 0,
    `${JSON.stringify(orderedUnits)} · ${orderNow().join(" | ")}`);
  /* Cancel leaves without asking and changes nothing. */
  await openMove(/Travel unit/);
  click(moveArrow("Move Travel unit up"));
  await sleep(200);
  click(moveBtn("Cancel"));
  await sleep(400);
  check("Cancel closes Move units with nothing sent and the order as it was",
    !moveScreen() && orderedUnits.length === 1 && orderNow().join(" | ") === "1 · Family unit | 2 · Greetings unit | 3 · Travel unit" &&
      !document.querySelector(".at-modal"),
    orderNow().join(" | "));
  /* The cross, with a move made, asks first (7a); Discard leaves it. */
  await openMove(/Travel unit/);
  click(moveArrow("Move Travel unit up"));
  await sleep(200);
  click((moveScreen() || document.createElement("div")).querySelector('[aria-label="Close"]'));
  await sleep(300);
  {
    const modal = document.querySelector(".at-modal");
    const said = ((modal && modal.textContent) || "").replace(/\s+/g, " ");
    check("the close cross with a move made asks Apply the new order?",
      !!moveScreen() && /Apply the new order\?/.test(said) && /You moved units but have not applied the change\./.test(said),
      said || "(no question)");
    click([...((modal && modal.querySelectorAll("button")) || [])].find((b) => (b.textContent || "").trim() === "Discard") || null);
    await sleep(400);
  }
  check("and Discard closes it with nothing sent",
    !moveScreen() && !document.querySelector(".at-modal") && orderedUnits.length === 1 &&
      orderNow().join(" | ") === "1 · Family unit | 2 · Greetings unit | 3 · Travel unit",
    orderNow().join(" | "));
  /* + Add a unit: since 0.749 (the owner's 6a) the same panel as Add a
     deck: a search, Create a new unit, then every unit, Add or Added. */
  click([...courseScreen0().querySelectorAll("button.at-addwide")].find((b) => /Add a unit/.test(b.textContent || "")) || null);
  await sleep(200);
  {
    const sheet = document.querySelector(".at-sheet");
    const addTitle = (((sheet && sheet.querySelector(".at-modaltitle")) || {}).textContent || "").trim();
    const picks = [...((sheet && sheet.querySelectorAll(".at-deckpick")) || [])].map((b) => (b.textContent || "").replace(/\s+/g, " ").trim());
    const said = (sheet && sheet.textContent) || "";
    check("+ Add a unit opens the panel Add a deck uses: search, Create a new unit, then each unit as Add or Added",
      addTitle === "Add a unit" && !!sheet?.classList.contains("at-decksheet") && !!sheet?.querySelector('input[placeholder="Search units"]') &&
        /^Create a new unit/.test(picks[0] || "") && picks.some((x) => /^Spare unit.*Add$/.test(x)) && picks.some((x) => /^Greetings unit.*Added$/.test(x)) &&
        !/Units you already have/.test(said) && !sheet?.querySelector(".at-sheetact"),
      `${addTitle} · ${picks.join(" | ")}`);
  }
  click(document.querySelector('.at-sheet [aria-label="Close"]'));
  await sleep(150);
  click([...courseScreen0().querySelectorAll("button.at-addwide")].find((b) => /Add a deck/.test(b.textContent || "")) || null);
  await sleep(200);
  const deckSheet = document.querySelector(".at-sheet");
  /* Since 0.748 (the owner's 5a) its first row makes a deck, not "a
     module" with a kind to choose. */
  check("+ Add a deck opens the deck panel, with a way to make one first",
    ((deckSheet && deckSheet.querySelector(".at-modaltitle")) || {}).textContent === "Add a deck" &&
      /Create a new deck/.test((deckSheet && deckSheet.textContent) || "") && !/Create a new module/.test((deckSheet && deckSheet.textContent) || "") &&
      /Lesson 1/.test((deckSheet && deckSheet.textContent) || "") && !/Greetings unit/.test((deckSheet && deckSheet.textContent) || ""),
    ((deckSheet && deckSheet.textContent) || "(no panel)").slice(0, 200));
  /* And it asks the deck's title in the same box a new unit's is asked in,
     with no "What kind of module?" first. */
  click([...document.querySelectorAll(".at-sheet button")].find((b) => /Create a new deck/.test(b.textContent || "")) || null);
  await sleep(250);
  {
    const box = [...document.querySelectorAll(".at-modal, [role=dialog]")].pop();
    const said = ((box && box.textContent) || "").replace(/\s+/g, " ");
    check("Create a new deck asks its title in the box New unit uses, not which kind",
      /New deck/.test(said) && /Deck title/i.test(said) && !/What kind of module/.test(document.body.textContent || ""), said.slice(0, 160) || "(no box)");
    click([...document.querySelectorAll(".at-modal button, [role=dialog] button")].find((b) => /^Cancel$/.test((b.textContent || "").trim())) || null);
    await sleep(200);
  }
  click(document.querySelector('.at-sheet [aria-label="Close"]'));
  await sleep(150);
  /* Each group's line saying what it is for shows only while the course
     holds nothing (0.748, 1a). */
  check("a course with modules has no line under its group labels", !courseScreen0().querySelector(".at-modhint"),
    ((courseScreen0().querySelector(".at-modhint") || {}).textContent) || "");
  /* The Modules block itself: a unit is never among the decks. */
  const modulesPart = (((courseScreen0().querySelector('[data-el="course-decks"]')) || {}).textContent) || "";
  check("a unit is not among the course's ordinary decks", /Lesson 1/.test(modulesPart) && !/Greetings unit|Family unit/.test(modulesPart),
    modulesPart.replace(/\s+/g, " ").slice(0, 200));
  /* The Exercises tab (0.708): the four presets and a line; the switches
     one by one only under Custom. */
  {
    const courseScreen = (pathBlock && pathBlock.closest(".at-screen")) || document.body;
    const tabNamed = (/** @type {string} */ n) => [...courseScreen.querySelectorAll("[role=tab]")]
      .find((t) => (t.textContent || "").trim() === n);
    const panel = () => ((courseScreen.querySelector('[role=tabpanel][aria-label="exercises"]') || {}).textContent || "");
    click(tabNamed("Exercises") || null);
    await sleep(300);
    check("a course's Exercises tab shows the presets, without the switches one by one",
      /With translation/.test(panel()) && !/Match the pairs/.test(panel()), panel().slice(0, 200));
    /* Since 0.735 (the owner's 6a and 7a): four rows, each explaining
       itself; under a preset a fixed "What this asks" over four folded
       groups with their counts, read-only; under Custom sliding switches. */
    const tabPanel = () => /** @type {any} */ (courseScreen.querySelector('[role=tabpanel][aria-label="exercises"]') || document.createElement("div"));
    /* Since 0.738 (the owner's 2b) the four are tiles with a picture. */
    const modeRows = () => [...tabPanel().querySelectorAll('[role="radiogroup"][aria-label="How much English"] button.at-tilechoice[role="radio"]')];
    const modeRow = (/** @type {string} */ name) => /** @type {any} */ (modeRows().find((r) => ((r.querySelector("b") || {}).textContent || "").trim() === name) || null);
    check("the translation choice is four tiles, each with a picture and its explanation showing, the chosen one ticked",
      modeRows().length === 4 &&
        modeRows().map((r) => ((r.querySelector("b") || {}).textContent || "").trim()).join(" | ") === "With translation | Little translation | No translation | Custom" &&
        modeRows().every((r) => !!((r.querySelector("i") || {}).textContent || "").trim()) &&
        ((modeRow("No translation") || { querySelector: () => null }).querySelector("i") || {}).textContent === "No English: only pictures, sound and the language itself." &&
        modeRows().every((r) => !!r.querySelector(".at-tilechoiceico svg")) &&
        modeRow("With translation")?.getAttribute("aria-checked") === "true" && !!modeRow("With translation")?.querySelector(".at-tilechoicetick") &&
        modeRows().filter((r) => r.getAttribute("aria-checked") === "true").length === 1,
      modeRows().map((r) => (r.textContent || "").trim()).join(" | ") || "(no rows)");
    const folds = () => [...tabPanel().querySelectorAll("button.at-practice-fold")];
    const foldNamed = (/** @type {string} */ n) => /** @type {any} */ (folds().find((b) => ((b.querySelector("b") || {}).textContent || "").trim() === n) || null);
    check("under a preset, a label What this asks sits over four folded groups with counts, and no switch",
      ((tabPanel().querySelector(".at-practice-asks > .at-label") || {}).textContent || "").trim() === "What this asks" &&
        folds().map((b) => ((b.querySelector("b") || {}).textContent || "").trim()).join(" | ") === "What it means | Which word it is | Write it from a cue | Write it from its meaning" &&
        folds().every((b) => /^\d+ of \d+ on$/.test(((b.querySelector(".at-practice-foldcount") || {}).textContent || "").trim()) && b.getAttribute("aria-expanded") === "false") &&
        !tabPanel().querySelector('[role="switch"]'),
      folds().map((b) => (b.textContent || "").trim()).join(" | ") || "(no groups)");
    click(foldNamed("What it means"));
    await sleep(200);
    const openRows = () => [...tabPanel().querySelectorAll(".at-practice-group .at-practice-row")];
    check("pressing What it means shows its exercises to read, each ticked or dashed, with no switch",
      foldNamed("What it means")?.getAttribute("aria-expanded") === "true" && openRows().length > 0 &&
        openRows().every((r) => !!r.querySelector(".at-practice-state")) && !tabPanel().querySelector('[role="switch"]'),
      openRows().map((r) => (r.textContent || "").trim()).join(" | ") || "(nothing opened)");
    click(foldNamed("What it means"));
    await sleep(150);
    check("and pressing it again folds it", openRows().length === 0, `${openRows().length} rows still open`);
    check("With translation has no If needed key, since nothing in it is asked only if needed",
      !tabPanel().querySelector(".at-practice-key"), "(a key is showing)");
    /* "If needed" (0.738, the owner's 3a and 6b): under Little translation
       a key over the list says what it means, the term drawn as in the rows. */
    click(modeRow("Little translation"));
    await sleep(500);
    const key = () => /** @type {any} */ (tabPanel().querySelector(".at-practice-asks > .at-practice-key"));
    check("Little translation is ticked, and a key above the groups says what If needed means in the list below",
      modeRow("Little translation")?.getAttribute("aria-checked") === "true" && !!key() &&
        ((key().querySelector(".at-practice-keyhead") || {}).textContent || "") === "In the list below" &&
        ((key().querySelector(".at-practice-state.where") || {}).textContent || "") === "If needed" &&
        /= asked only for a card with no other way in, such as a word with no picture or recording\.$/.test((key().textContent || "").trim()) &&
        !!(key().compareDocumentPosition(folds()[0]) & 4),
      key() ? (key().textContent || "").trim() : "(no key)");
    click(foldNamed("What it means"));
    await sleep(200);
    const stateWords = () => openRows().map((r) => ((r.querySelector(".at-practice-state.where") || {}).textContent || "").trim()).filter(Boolean);
    check("and the English exercises in the list say If needed, not Where needed",
      stateWords().length > 0 && stateWords().every((w) => w === "If needed") && !/Where needed/.test(panel()),
      stateWords().join(" | ") || "(none)");
    const savesBefore = practiceSaves.length;
    click(modeRow("Custom"));
    await sleep(500);
    check("and Custom shows them", /Match the pairs/.test(panel()), panel().slice(0, 200));
    const switches = () => [...tabPanel().querySelectorAll('button[role="switch"]')];
    check("under Custom each exercise is one sliding switch, under small capital headings with counts",
      practiceSaves.length === savesBefore + 1 && practiceSaves[practiceSaves.length - 1].practice?.mode === "custom" &&
        switches().length > 4 && !tabPanel().querySelector(".at-segmented") && !tabPanel().querySelector("button.at-practice-fold") &&
        [...tabPanel().querySelectorAll(".at-practice-levelname")].every((h) => /\d+ of \d+$/.test((h.textContent || "").trim())),
      `${switches().length} switches · ${[...tabPanel().querySelectorAll(".at-practice-levelname")].map((h) => (h.textContent || "").trim()).join(" | ")}`);
    const matchSwitch = /** @type {any} */ (switches().find((b) => b.getAttribute("aria-label") === "Match the pairs") || null);
    const wasOn = matchSwitch && matchSwitch.getAttribute("aria-checked") === "true";
    click(matchSwitch);
    await sleep(400);
    const lastSave = practiceSaves[practiceSaves.length - 1] || {};
    check("and pressing a switch saves it as asked",
      !!matchSwitch && wasOn && practiceSaves.length === savesBefore + 2 && lastSave.practice?.mode === "custom" &&
        (lastSave.practice?.off || []).length === 1,
      `${matchSwitch ? matchSwitch.getAttribute("aria-label") : "(no Match the pairs switch)"} · ${JSON.stringify(lastSave.practice || null)}`);
    click(tabNamed("Modules") || null);
    await sleep(300);
  }
  /* Found again: the Course tab was drawn afresh. A unit's page (0.740):
     titled Unit, a Courses label with a row per course saying its place,
     and no publishing, ordering or checklist on it. */
  click((unitRows().find((x) => /Greetings unit/.test(x.textContent || "")) || document.createElement("div")).querySelector(".at-deckcard"));
  await sleep(600);
  const unitScreen = [...document.querySelectorAll(".at-screen.cardform")].pop();
  /* Its courses are on its Courses tab since 0.753 (the owner's 14a). */
  click(unitScreen ? [...unitScreen.querySelectorAll('[role="tab"]')].find((t) => /Courses/.test(t.textContent || "")) || null : null);
  await sleep(300);
  const unitText = unitScreen ? (unitScreen.textContent || "").replace(/\s+/g, " ") : "";
  const barTitle = ((unitScreen && unitScreen.querySelector(".at-screentitle, h1, h2")) || {}).textContent || "";
  const unitLine = ((unitScreen && unitScreen.querySelector('[data-el="module-head"] .at-formline')) || {}).textContent || "";
  check("a unit's page is titled with its name, says Unit under it, and has no checklist, Publish or moves on it",
    /^Greetings unit$/.test(barTitle.trim()) && /^Unit · /.test(unitLine.trim()) && !/Checklist|Publish unit|Move earlier|Move later|Open for the class/.test(unitText) &&
      !unitScreen?.querySelector('[data-el="unit-checklist-block"]'),
    `${barTitle} · ${unitLine} · ${unitText.slice(0, 300)}`);
  const place = unitScreen ? (unitScreen.querySelector('[data-el="unit-place"]') || {}).textContent || "" : "";
  const courseRow = unitScreen ? unitScreen.querySelector('[data-el="unit-course"]') : null;
  check("a Courses tab with a row per course, saying the unit's place there",
    /Courses/.test(unitText) && /^Unit 2 of 3 · Open to students$/.test(place) && /Arabic 101/.test((courseRow && courseRow.textContent) || "") &&
      /Open course/.test((courseRow && courseRow.textContent) || ""),
    place || "no place line");
  click(courseRow);
  await sleep(500);
  const backOnCourse = [...document.querySelectorAll(".at-screen.cardform")].pop();
  check("pressing the row opens the course",
    ((backOnCourse && backOnCourse.querySelector(".at-screenhead h2")) || {}).textContent === "Arabic 101" &&
      !!(backOnCourse && backOnCourse.querySelector('[data-el="course-modules"]')),
    ((backOnCourse && backOnCourse.textContent) || "").slice(0, 120));
  /* And in Material's Modules, a unit is labelled one; a deck is not. */
  /* Back from the unit to its course, and back from the course. */
  for (let i = 0; i < 1; i++) {
    click([...document.querySelectorAll(".at-screen.cardform")].pop()?.querySelector('[aria-label="Back"]') || null);
    await sleep(400);
  }
  click([...document.querySelectorAll(".at-dock [role=tab]"), ...frame().querySelectorAll("button")]
    .filter((b) => /^Material$/.test((b.textContent || "").trim())).pop() || null);
  await sleep(400);
  click([...frame().querySelectorAll("button, [role=tab]")].filter((b) => /^Modules$/.test((b.textContent || "").trim())).pop() || null);
  await sleep(500);
  const cardsNow = [...document.querySelectorAll(".at-deckcard")];
  const tiles = cardsNow.map((t) => (t.textContent || "").replace(/\s+/g, " "));
  const tileOf = (/** @type {RegExp} */ re) => tiles.find((t) => re.test(t)) || "";
  /* Since 0.729 every module's kind is a badge right after its name, and
     the line under the name no longer starts with "Unit". */
  const tileNamed = (/** @type {RegExp} */ re) =>
    cardsNow.find((t) => re.test(((t.querySelector(".at-decktitle") || {}).textContent || "").trim()));
  const kindOf = (/** @type {RegExp} */ re) => {
    const el = tileNamed(re);
    return ((el && el.querySelector('.at-decktitlerow > [data-el="module-kind"]')) || {}).textContent || "";
  };
  const lineOf = (/** @type {RegExp} */ re) => {
    const el = tileNamed(re);
    return ((el && el.querySelector(".at-deckmain > .at-reach")) || {}).textContent || "";
  };
  check("in Material's Modules, each tile's badge says Deck or Unit after the name",
    kindOf(/^Greetings unit$/) === "Unit" && kindOf(/^Family unit$/) === "Unit" && kindOf(/^Lesson 1$/) === "Deck",
    cardsNow.map((t) => `${(t.querySelector(".at-decktitle") || {}).textContent} [${(t.querySelector('[data-el="module-kind"]') || {}).textContent || ""}]`).join(" | ") || "no tiles");
  check("a unit's line under its name no longer starts with Unit",
    !!tileOf(/Greetings unit/) && !/^\s*Unit\b/.test(lineOf(/^Greetings unit$/)) && !document.querySelector('[data-el="unit-label"]'),
    lineOf(/^Greetings unit$/) || "(no line)");
  /* A module's tile (0.689): no language or size under its title, and
     Export and Delete behind three dots that do not open the module when
     pressed. Since 0.720 its quality is " · score: N" at the end of the
     line under its name (0.715), after the courses it is in, and the
     three dots have no outline. */
  {
    const lesson = cardsNow.find((t) => /^Lesson 1$/.test(((t.querySelector(".at-decktitle") || {}).textContent || "").trim()));
    const meta = ((lesson && lesson.querySelector(".at-deckmeta")) || {}).textContent || "";
    const line = ((lesson && lesson.querySelector(".at-deckmain > .at-reach")) || {}).textContent || "";
    check("a module's tile has no language or card count under its name",
      !!lesson && !/\bcards?\b|Arabic/.test(meta), lesson ? meta : "(no Lesson 1)");
    check("who can see it is right under the name, its score last on that line",
      !!lesson && !lesson.querySelector(".at-qring") && !lesson.querySelector(":scope > .at-reach") &&
        /^Available to students in the course .+ · score: \d+$/.test(line.replace(/\s+/g, " ").trim()),
      line || "(no line)");
    check("and its three dots have no outline",
      !!lesson && !!lesson.querySelector(".at-morebtn.bare"), lesson ? lesson.innerHTML.slice(-300) : "(no Lesson 1)");
    click(lesson ? lesson.querySelector(".at-morebtn") : null);
    await sleep(150);
    const lines = [...document.querySelectorAll(".at-moresheet .at-sheetact b")].map((b) => (b.textContent || "").trim());
    check("and its three dots open its sheet, with Export and Delete, without opening it",
      lines.join(" | ") === "Export deck | Delete deck" && !document.querySelector(".at-screen.cardform") &&
        ((document.querySelector(".at-moresheet .at-modaltitle") || {}).textContent || "") === "Lesson 1",
      lines.join(" | ") || "(no sheet)");
    click(document.querySelector('.at-moresheet [aria-label="Close"]'));
    await sleep(150);
  }
  /* Material's line over the list shows only under five items (0.740):
     here there are five modules, so it is gone. */
  check("with five modules, Material's line of explanation is gone",
    !/A module is a group of cards/.test(frame().textContent || ""), "still said");
  /* A unit in no course (0.740): titled Unit. Since 0.753 (the owner's
     13a, 14a): an amber dot on its Courses tab, and on that tab one line,
     "Not in a course yet", and a dotted Add to a course; no amber box.
     Empty, two dotted rows, and Restore from a backup file in the screen's
     own three dots. */
  {
    const spare = [...document.querySelectorAll(".at-deckcard")].find((t) =>
      /^Spare unit$/.test(((t.querySelector(".at-decktitle") || {}).textContent || "").trim()));
    click(spare || null);
    await sleep(600);
    const scr = [...document.querySelectorAll(".at-screen.cardform")].pop();
    const tabs = () => (scr ? [...scr.querySelectorAll('[role="tab"]')] : []);
    const coursesTab = tabs().find((t) => /Courses/.test(t.textContent || ""));
    check("a unit in no course has two tabs, the dot on Courses, and no amber box",
      /^Unit · /.test(((scr && scr.querySelector('[data-el="module-head"] .at-formline')) || {}).textContent || "") &&
        tabs().map((t) => (t.textContent || "").trim()).join(" | ") === "Cards | Courses" &&
        !!coursesTab && !!coursesTab.querySelector(".at-tabdot") && !!scr && !scr.querySelector(".at-nudge.attention"),
      tabs().map((t) => (t.textContent || "").trim()).join(" | ") || "(no tabs)");
    /* Since 0.750 (the owner's 4a, 5a, 6b): one line and two dotted rows,
       no amber box. */
    const box = scr ? scr.querySelector('[data-el="module-empty"]') : null;
    const boxBtns = box ? [...box.querySelectorAll("button")].map((b) => (b.textContent || "").trim()) : [];
    check("an empty module's box holds New card, Add existing cards, Add word sets and Add several cards, as dotted rows, with no amber box",
      boxBtns.join(" | ") === "New card | Add existing cards | Add word sets | Add several cards" && !!box && [...box.querySelectorAll("button")].every((b) => b.classList.contains("at-deckadd")) &&
        !(scr && [...scr.querySelectorAll(".at-nudge")].some((n) => /No cards/.test(n.textContent || ""))),
      boxBtns.join(" | ") || "(no box)");
    const cardsPanel = scr ? scr.querySelector('[role="tabpanel"]') : null;
    check("and an empty module's list draws no toolbar row, and no three dots in the Cards tab",
      !!cardsPanel && !cardsPanel.querySelector(".at-listbar, .at-morebtn"), cardsPanel ? "a toolbar or dots are drawn" : "(no Cards tab)");
    click(coursesTab || null);
    await sleep(300);
    const panelNow = scr ? scr.querySelector('[role="tabpanel"]') : null;
    const heed = panelNow ? panelNow.querySelector(".at-heed") : null;
    check("its Courses tab says Not in a course yet in one line, with a dotted Add to a course",
      !!heed && /Not in a course yet/.test(heed.textContent || "") &&
        [...heed.querySelectorAll("button.at-deckadd")].some((b) => (b.textContent || "").trim() === "Add to a course") &&
        !!scr && !scr.querySelector(".at-nudge.attention"),
      ((panelNow && panelNow.textContent) || "(no panel)").replace(/\s+/g, " ").slice(0, 200));
    click(scr ? scr.querySelector('[aria-label="More for this unit"]') : null);
    await sleep(200);
    const dotRows2 = [...document.querySelectorAll(".at-moresheet .at-sheetact b")].map((b) => (b.textContent || "").trim());
    check("and the screen's own three dots offer Restore from a backup file while it is empty", dotRows2.includes("Restore from a backup file"),
      dotRows2.join(" | ") || "(no sheet)");
    click(document.querySelector('.at-moresheet [aria-label="Close"]'));
    await sleep(150);
    /* Add cards (0.786): a list written at once, checked, then published. */
    {
      click(scr ? [...scr.querySelectorAll('[role="tab"]')].find((t) => /^Cards/.test((t.textContent || "").trim())) || null : null);
      await sleep(250);
      const box2 = scr ? scr.querySelector('[data-el="module-empty"]') : null;
      click(box2 ? [...box2.querySelectorAll("button")].find((b) => /^Add several cards$/.test((b.textContent || "").trim())) || null : null);
      await sleep(400);
      const adding = () => [...document.querySelectorAll(".at-screen")].find((sc) =>
        /^Add cards$/.test(((sc.querySelector(".at-screenhead h2") || {}).textContent || "").trim()));
      const rowsNow = () => [...((adding() || document).querySelectorAll('[data-el="add-row"]'))];
      const put = (/** @type {any} */ el, /** @type {string} */ v) => {
        const setter = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set;
        must(setter, "the value setter").call(el, v);
        el.dispatchEvent(new w.Event("input", { bubbles: true }));
      };
      const word = (/** @type {number} */ i) => /** @type {any} */ ((rowsNow()[i] || document).querySelector(".at-addword"));
      check("Add several cards opens Add cards, with one empty card, its box focused, and no deck to name",
        !!adding() && rowsNow().length === 1 && document.activeElement === word(0) &&
          !/Goes into the deck/.test((adding() || {}).textContent || ""),
        adding() ? `${rowsNow().length} rows · focus ${(document.activeElement || {}).className}` : "(no screen)");
      const chips = (/** @type {number} */ i) => [...((rowsNow()[i] || document).querySelectorAll(".at-addchip"))].map((b) => (b.textContent || "").trim());
      check("and each card offers its five things to add",
        chips(0).join(" | ") === "+ Meaning | + Description | + Picture | + Recording | + Transliteration", chips(0).join(" | "));
      put(word(0), "كتاب");
      word(0).dispatchEvent(new w.KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true }));
      await sleep(200);
      check("Next on the first card makes a second, and moves to it",
        rowsNow().length === 2 && document.activeElement === word(1), `${rowsNow().length} rows`);
      put(word(1), "قلم");
      click([...((rowsNow()[0] || document).querySelectorAll(".at-addchip"))].find((b) => /Meaning/.test(b.textContent || "")) || null);
      await sleep(150);
      put(/** @type {any} */ ((rowsNow()[0] || document).querySelector('input[aria-label="Meaning of card 1"]')), "book");
      await sleep(150);
      const foot = () => [...((adding() || document).querySelectorAll(".at-btn.primary"))].map((b) => (b.textContent || "").trim());
      check("two cards, one with a meaning: the meaning is ticked, and the foot says Check 2 cards",
        chips(0)[0] === "Meaning \u2713" && foot().includes("Check 2 cards") &&
          /Five or more cards let every exercise work/.test((adding() || {}).textContent || ""),
        `${chips(0)[0]} · ${foot().join(" | ")}`);
      click([...((adding() || document).querySelectorAll(".at-btn.primary"))].find((b) => /^Check 2 cards$/.test((b.textContent || "").trim())) || null);
      await sleep(300);
      const checkScr = [...document.querySelectorAll(".at-screen")].find((sc) =>
        /^Check your cards$/.test(((sc.querySelector(".at-screenhead h2") || {}).textContent || "").trim()));
      const lines = checkScr ? [...checkScr.querySelectorAll('[data-el="add-check-row"]')].map((b) => (b.textContent || "").trim()) : [];
      const sum = ((checkScr && checkScr.querySelector('[data-el="add-check-sum"]')) || {}).textContent || "";
      check("the check screen says what each card has, 1 ready and 1 kept as a draft",
        lines.join(" | ") === "كتابmeaning | قلمnothing yet" && sum === "1 is ready. 1 will be kept as a draft." &&
          !!checkScr && [...checkScr.querySelectorAll(".at-btn.primary")].some((b) => /^Publish 1 card$/.test((b.textContent || "").trim())),
        `${lines.join(" | ")} · ${sum}`);
      click(checkScr ? checkScr.querySelector('[aria-label="Back to the list"]') : null);
      await sleep(200);
      click(adding() ? /** @type {any} */ (adding()).querySelector('[aria-label="Back"]') : null);
      await sleep(300);
      check("and Back keeps the list on this device",
        [...Array(localStorage.length).keys()].some((i) => /^arabic-trainer:add-cards:/.test(localStorage.key(i) || "") &&
          /كتاب/.test(localStorage.getItem(localStorage.key(i) || "") || "")),
        "(nothing kept)");
      /* A word typed with its article is offered without it (0.839). */
      const reopen = async () => {
        /* The module's screen is drawn afresh once Add cards closes, so it
           is looked up again rather than kept from above. */
        const now = [...document.querySelectorAll(".at-screen.cardform")].pop();
        const box3 = now ? now.querySelector('[data-el="module-empty"]') : null;
        click(box3 ? [...box3.querySelectorAll("button")].find((b) => /^Add several cards$/.test((b.textContent || "").trim())) || null : null);
        await sleep(400);
      };
      await reopen();
      click([...((adding() || document).querySelectorAll("button"))].find((b) => /Another card/.test(b.textContent || "")) || null);
      await sleep(200);
      const last = rowsNow().length - 1;
      put(word(last), "الكتاب");
      await sleep(150);
      const offer = (rowsNow()[last] || document).querySelector('[data-el="plain-offer"]');
      check("a word typed with its article is offered without it, with Keep beside it",
        !!offer && /Save it as كتاب\?/.test(offer.textContent || "") && /Keep الكتاب/.test(offer.textContent || ""),
        offer ? (offer.textContent || "").trim() : `(no offer) ${rowsNow().length} rows`);
      click(offer ? [...offer.querySelectorAll("button")].find((b) => /^Save as/.test((b.textContent || "").trim())) || null : null);
      await sleep(150);
      check("and Save as puts the plain word in the box, and the offer goes",
        !!word(last) && word(last).value === "كتاب" && !(rowsNow()[last] || document).querySelector('[data-el="plain-offer"]'),
        word(last) ? word(last).value : "(no box)");
      click(adding() ? /** @type {any} */ (adding()).querySelector('[aria-label="Back"]') : null);
      await sleep(300);
      /* A text into cards (0.840): pasted, cut into lines, checked, published. */
      await reopen();
      click(adding() ? [...(/** @type {any} */ (adding())).querySelectorAll('[role="tab"]')].find((t) => /^A text$/.test((t.textContent || "").trim())) || null : null);
      await sleep(200);
      const putArea = (/** @type {any} */ el, /** @type {string} */ v) => {
        const setter = must(Object.getOwnPropertyDescriptor(w.HTMLTextAreaElement.prototype, "value"), "the textarea value descriptor").set;
        must(setter, "the textarea value setter").call(el, v);
        el.dispatchEvent(new w.Event("input", { bubbles: true }));
      };
      put(/** @type {any} */ ((adding() || document).querySelector('input[aria-label="Name"]')), "Coffee song");
      putArea(/** @type {any} */ ((adding() || document).querySelector('[data-el="text-paste"]')), "قهوة حلوة\nشاي سخن\nمي باردة");
      await sleep(150);
      const checkBtn = () => [...((adding() || document).querySelectorAll(".at-btn.primary"))].find((b) => /^Check$/.test((b.textContent || "").trim()));
      check("the A text tab asks for a name and the text, and its Check is ready once both are written",
        !!checkBtn() && !(/** @type {any} */ (checkBtn())).disabled, checkBtn() ? "disabled" : "(no Check)");
      click(checkBtn() || null);
      await sleep(300);
      const textScr = () => [...document.querySelectorAll(".at-screen")].find((sc) =>
        /^Check your text$/.test(((sc.querySelector(".at-screenhead h2") || {}).textContent || "").trim()));
      const publishBtn = () => /** @type {any} */ ([...((textScr() || document).querySelectorAll(".at-btn.primary"))].find((b) => /^Publish$/.test((b.textContent || "").trim())));
      const textSum = () => (((textScr() || document).querySelector('[data-el="text-sum"]') || {}).textContent || "");
      check("Check cuts it into three lines, says 1 text · 3 lines, and Publish waits for the meanings",
        !!textScr() && (textScr() || document).querySelectorAll('[data-el="text-line"]').length === 3 &&
          /^1 text · 3 lines · \d+ new words?$/.test(textSum()) && !!publishBtn() && publishBtn().disabled &&
          !!(textScr() || document).querySelector('[data-el="text-needs"]'),
        `${textScr() ? (textScr() || document).querySelectorAll('[data-el="text-line"]').length : "(no screen)"} · ${textSum()}`);
      for (const box of [...((textScr() || document).querySelectorAll('input[placeholder="What it means"]'))]) put(box, "meaning");
      await sleep(200);
      check("with every meaning written, Publish is ready",
        !!publishBtn() && !publishBtn().disabled && !(textScr() || document).querySelector('[data-el="text-needs"]'), textSum());
      /* Words to hide in the whole text with holes (0.841): two tapped. */
      const holeChips = () => [...((textScr() || document).querySelectorAll('[data-el="text-hole-word"]'))];
      click(holeChips()[0] || null);
      await sleep(80);
      click(holeChips()[1] || null);
      await sleep(150);
      check("tapping two words of the text marks them hidden, and the summary says 2 words to hide",
        holeChips().filter((b) => b.getAttribute("aria-pressed") === "true").length === 2 && /· 2 words to hide$/.test(textSum()),
        textSum());
      click(textScr() ? /** @type {any} */ (textScr()).querySelector('[aria-label="Back to the text"]') : null);
      await sleep(200);
      check("and going back keeps the text on this device",
        [...Array(localStorage.length).keys()].some((i) => /^arabic-trainer:add-cards:/.test(localStorage.key(i) || "") &&
          /Coffee song/.test(localStorage.getItem(localStorage.key(i) || "") || "") && /meaning/.test(localStorage.getItem(localStorage.key(i) || "") || "")),
        "(nothing kept)");
      click(checkBtn() || null);
      await sleep(300);
      const savesBefore = savedCards.length;
      takeSaves = true;
      click(publishBtn() || null);
      await sleep(1200);
      takeSaves = false;
      const made = savedCards.slice(savesBefore);
      const kinds = made.map((c) => (c.sceneKind === "text" ? "text" : c.sentence ? "line" : "word"));
      const firstLine = made.find((c) => c.sentence);
      const theText = made.find((c) => c.sceneKind === "text");
      check("Publish saves the new words, then the three lines, then one text whose lines are picked from them",
        kinds.length >= 5 && kinds.slice(-4).join(",") === "line,line,line,text" &&
          kinds.slice(0, -4).every((k) => k === "word") &&
          !!theText && !!firstLine && theText.lines.length === 3 && theText.lines[0].from === firstLine.id && !textScr(),
        kinds.join(","));
      check("and the text carries the hidden words with it",
        !!theText && theText.lines.flatMap((/** @type {any} */ l) => l.holes || []).length === 2,
        JSON.stringify(theText && theText.lines.map((/** @type {any} */ l) => l.holes)));
    }
    click([...document.querySelectorAll(".at-screen.cardform")].pop()?.querySelector('[aria-label="Back"]') || null);
    await sleep(300);
  }
  withPath = false;
  pathOrder = ["u1", "u2", "u3"];
  pathLive = { u1: 1 };
  r.unmount();
  host.remove();
  check("and nothing threw on the path's screens", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- My space is gone from Teaching (0.712, 0.719) ----
   No teacher has My space in the bar: not one with nothing in it, and
   not one with a module still there, which the server deletes. */
{
  const before = errors.length;
  /** @param {boolean} personal */
  const openTeaching = async (personal) => {
    teacherPersonal = personal;
    localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
      version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items: [],
    }));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    await sleep(1500);
    if (!host.querySelector(".at-screen.bare")) {
      click(host.querySelector('[data-el="where-you-are"]'));
      await sleep(200);
      click([...document.querySelectorAll(".at-wheremode")].find((b) => /^Teach$/.test(b.textContent || "")) || null);
      await sleep(900);
    }
    const bar = () => [...document.querySelectorAll(".at-dock [role=tab]")].map((b) => (b.textContent || "").trim());
    return { host, r, bar };
  };
  {
    const { host, r, bar } = await openTeaching(false);
    check("a teacher with nothing in My space has no My space in the bar",
      bar().length > 0 && !bar().some((t) => /My space/.test(t)), bar().join(" | ") || "no bar");
    r.unmount();
    host.remove();
  }
  {
    const { host, r, bar } = await openTeaching(true);
    /* My space is gone (0.719): no tab, whatever is left in it. */
    check("a teacher with a module still in My space has no My space either",
      bar().length > 0 && !bar().some((t) => /My space/.test(t)), bar().join(" | ") || "no bar");
    r.unmount();
    host.remove();
  }
  teacherPersonal = false;
  check("and nothing threw on My space", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- personal sets are the App admin's to switch on (0.683) ----
   A space whose card does not say so offers only a deck and a unit on
   New module's sheet (back in 0.722); the tiles sit in the spaced list
   every list of tiles uses, not straight on the sheet. */
{
  const before = errors.length;
  const offOrg = { id: "main", slug: "main", name: "Main", logo: "", colour: "", sets: false };
  whoamiAs = { ...account, org: offOrg };
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account: { ...account, org: offOrg }, items: [],
  }));
  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  r.render(React.createElement(App));
  await sleep(1500);
  if (!host.querySelector(".at-screen.bare")) {
    click(host.querySelector('[data-el="where-you-are"]'));
    await sleep(200);
    click([...document.querySelectorAll(".at-wheremode")].find((b) => /^Teach$/.test(b.textContent || "")) || null);
    await sleep(900);
  }
  const frame = () => host.querySelector(".at-screen.bare") || host;
  const tab = (/** @type {RegExp} */ re) => [...document.querySelectorAll(".at-dock [role=tab]"), ...frame().querySelectorAll("button")]
    .filter((b) => re.test((b.textContent || "").trim())).pop();
  click(tab(/^Material$/) || null);
  await sleep(400);
  click(tab(/^Modules$/) || null);
  await sleep(500);
  click(buttonNamed(/^New module$/));
  await sleep(300);
  const rows = [...document.querySelectorAll(".at-sheet .at-openrow")];
  const titles = rows.map((b) => (b.querySelector(".at-decktitle") || b).textContent || "").join(" | ");
  check("with personal sets off in the space, New module offers a deck and a unit only", titles === "Deck | Unit", titles || "no sheet");
  check("each with its picture, and the deck independent of the others (0.733)",
    rows.length === 2 && rows.every((b) => !!b.querySelector(".at-kindicon")) && /independent of your other decks/.test(rows[0].textContent || ""),
    rows.map((b) => (b.textContent || "").trim()).join(" | ") || "no sheet");
  check("and the kinds sit in the spaced list of tiles", rows.length > 0 && rows.every((b) => !!b.parentElement && b.parentElement.classList.contains("at-decklist2")),
    rows.map((b) => (b.parentElement && b.parentElement.className) || "").join(", ") || "no rows");
  click(document.querySelector('.at-sheet button[aria-label="Close"]'));
  await sleep(200);
  whoamiAs = null;
  r.unmount();
  host.remove();
  check("and nothing threw with personal sets off", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- a new deck's kind, and a personal set's section (0.632, 0.633) ----
   New module asks first what kind: a deck, a unit or a personal set
   (0.633, back in 0.722). A unit asks for its course, and can also be
   made from a course's path. A personal set is made as a deck
   and marked as a set. An ordinary deck has no Personal set section; a set
   has one, with no switch: its question changed, two lists added, a word
   ticked, the word after the name, saved. */
{
  const before = errors.length;
  /* Personal sets switched on for the space by the App admin (0.683). */
  const onOrg = { id: "main", slug: "main", name: "Main", logo: "", colour: "", sets: true };
  whoamiAs = { ...account, org: onOrg };
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account: { ...account, org: onOrg }, items: [],
  }));
  teacherSets = true;
  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  r.render(React.createElement(App));
  await sleep(1500);
  if (!host.querySelector(".at-screen.bare")) {
    click(host.querySelector('[data-el="where-you-are"]'));
    await sleep(200);
    click([...document.querySelectorAll(".at-wheremode")].find((b) => /^Teach$/.test(b.textContent || "")) || null);
    await sleep(900);
  }
  const frame = () => host.querySelector(".at-screen.bare") || host;
  const tab = (/** @type {RegExp} */ re) => [...document.querySelectorAll(".at-dock [role=tab]"), ...frame().querySelectorAll("button")]
    .filter((b) => re.test((b.textContent || "").trim())).pop();
  const toModules = async () => {
    click(tab(/^Material$/) || null);
    await sleep(400);
    click(tab(/^Modules$/) || null);
    await sleep(500);
  };
  await toModules();
  const screenTitle = () => (([...document.querySelectorAll(".at-screen.cardform .at-screenhead h2")].pop() || {}).textContent || "").trim();
  const sheetRows = () => [...document.querySelectorAll(".at-sheet .at-openrow")].map((b) => (b.querySelector(".at-decktitle") || b).textContent || "");
  const openSheet = async () => {
    click(buttonNamed(/^New module$/));
    await sleep(300);
  };
  const pickKind = async (/** @type {RegExp} */ re) => {
    click([...document.querySelectorAll(".at-sheet .at-openrow")].find((b) => re.test((b.querySelector(".at-decktitle") || b).textContent || "")) || null);
    await sleep(400);
  };
  await openSheet();
  check("New module asks what kind: a deck, a unit or a personal set",
    sheetRows().join(" | ") === "Deck | Unit | Personal set", sheetRows().join(" | ") || "no sheet");
  /* A picture on each kind, and the owner's descriptions (0.733). */
  {
    const kindRows = [...document.querySelectorAll(".at-sheet .at-openrow")];
    const metaOf = (/** @type {RegExp} */ re) => ((kindRows.find((b) => re.test((b.querySelector(".at-decktitle") || b).textContent || "")) || document.createElement("i"))
      .querySelector(".at-deckmeta") || {}).textContent || "";
    check("and each kind has its picture",
      kindRows.length === 3 && kindRows.every((b) => !!b.querySelector(".at-kindicon svg")),
      kindRows.map((b) => (b.querySelector(".at-kindicon") ? "icon" : "none")).join(" | ") || "no rows");
    check("and says what it is, in the owner's words",
      metaOf(/^Deck/) === "Cards on one topic, independent of your other decks." &&
        metaOf(/^Unit/) === "One lesson on a course's path. Each unit builds on the ones before it, so students do them in order." &&
        metaOf(/^Personal set/) === "For words that are different for each student, like My family. Students answer about your pictures once, then practise their own words.",
      [metaOf(/^Deck/), metaOf(/^Unit/), metaOf(/^Personal set/)].join(" | "));
  }
  await pickKind(/^Deck/);
  check("choosing Deck opens Create deck", screenTitle() === "Create deck", screenTitle() || "no screen");
  backOut();
  await sleep(300);
  click(frame().querySelector('[aria-label="More for these modules"]'));
  await sleep(200);
  const moreLines = [...document.querySelectorAll(".at-moresheet .at-sheetact b")].map((b) => (b.textContent || "").trim());
  check("the three dots beside New module no longer offer New personal set",
    !moreLines.includes("New personal set"), moreLines.join(" | ") || "(no sheet)");
  click(document.querySelector('.at-moresheet [aria-label="Close"]'));
  await sleep(200);
  const setValue = must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set;
  const name = async (/** @type {string} */ v) => {
    const box = /** @type {HTMLInputElement | null} */ ([...document.querySelectorAll(".at-screen.cardform .at-formblock input.at-input")].pop() || null);
    if (box) {
      setValue?.call(box, v);
      box.dispatchEvent(new w.Event("input", { bubbles: true }));
      await sleep(120);
    }
  };
  const save = async () => {
    click([...document.querySelectorAll('.at-fab[aria-label="Save"]')].pop() || null);
    await sleep(700);
  };
  await openSheet();
  await pickKind(/Personal set/);
  check("choosing Personal set opens Create personal set", screenTitle() === "Create personal set", screenTitle());
  const madeBefore = madeModules.length;
  const setsBefore = savedSets.length;
  await name("Grandparents");
  await save();
  const madeSet = madeModules[madeModules.length - 1];
  const markedSet = savedSets[savedSets.length - 1];
  check("saved, it is made as a deck and marked as a personal set",
    madeModules.length === madeBefore + 1 && madeSet.title === "Grandparents" && savedSets.length === setsBefore + 1
      && markedSet.deckId === `made${madeModules.length}` && !!markedSet.set,
    JSON.stringify({ madeSet, markedSet }));
  backOut();
  await sleep(300);
  await toModules();
  await openSheet();
  await pickKind(/^Unit/);
  check("choosing Unit asks for its course", screenTitle() === "Create unit" && /Course/.test((([...document.querySelectorAll(".at-screen.cardform")].pop() || {}).textContent) || ""),
    screenTitle());
  {
    const unitsBefore = madeUnits.length;
    await name("Family unit 1");
    click([...document.querySelectorAll(".at-screen.cardform input[type=radio]")].find((b) => /Arabic 101/.test((b.closest("label") || b).textContent || "")) || null);
    await sleep(150);
    await save();
    const u = madeUnits[madeUnits.length - 1];
    check("and saved with its course, it is made on that course's path",
      madeUnits.length === unitsBefore + 1 && !!u && u.courseId === "c1" && u.title === "Family unit 1", JSON.stringify(u));
  }
  backOut();
  await sleep(300);
  /* A unit can also be made where it is used: a course's path, New unit (0.710). */
  click(tab(/^Home\d*$/) || null);
  await sleep(500);
  click([...document.querySelectorAll(".at-deckcard")].find((t) => /Arabic 101/.test(t.textContent || "")) || null);
  await sleep(500);
  /* The course's tabs since 0.750 (the owner's 8a, 9a): the first is
     Modules, with no Join code on it; People opens on the student code,
     above Teachers, and an empty Students list has no button. */
  {
    const scr = [...document.querySelectorAll(".at-screen.cardform")].pop() || document.body;
    const tabs = [...scr.querySelectorAll("[role=tab]")];
    const tabWords = tabs.map((t) => (t.textContent || "").trim());
    const first = ((scr.querySelector('[role=tabpanel][aria-label="course"]') || {}).textContent || "");
    check("a course's tabs read Modules, People and Exercises, and Modules has no Join code or Modules heading",
      tabWords.join(" | ") === "Modules | People | Exercises" && !/Join code|Student code/.test(first) &&
        ![...scr.querySelectorAll('[data-el="course-modules"] .at-formnum')].length &&
        /* One line, no heading, on every tab with a line (0.795). */
        ((scr.querySelector('[role=tabpanel][aria-label="course"] .at-tabline') || {}).textContent || "") === "The groups of cards students in this course learn.",
      `${tabWords.join(" | ")} · ${first.slice(0, 120)}`);
    click(tabs.find((t) => (t.textContent || "").trim() === "People") || null);
    await sleep(300);
    const panel = scr.querySelector('[role=tabpanel][aria-label="people"]');
    check("and on People the course's name and line are still above the tabs",
      /Arabic 101/.test(((scr.querySelector(".at-screenhead h2")) || {}).textContent || "") &&
        /^Palestinian Arabic$/.test(((scr.querySelector('[data-el="course-head"] .at-formline')) || {}).textContent || "") &&
        !!panel && !panel.querySelector('[data-el="course-head"]'),
      ((scr.querySelector('[data-el="course-head"]') || {}).textContent || "(no course head)").slice(0, 80));
    const code = panel ? panel.querySelector(".at-codeblock") : null;
    const teachers = panel ? [...panel.querySelectorAll("*")].find((el) => el.children.length === 0 && /^Teachers\b/.test((el.textContent || "").trim())) : null;
    const said = ((panel && panel.textContent) || "").replace(/\s+/g, " ");
    check("People opens on the student code, above Teachers",
      !!code && /Student code/.test(code.textContent || "") && !!teachers && !!(code.compareDocumentPosition(teachers) & 4) &&
        !/Your administrator adds/.test(said) && !!panel && !panel.querySelector(".at-formnum"),
      said.slice(0, 200) || "(no People tab)");
    const nudge = panel ? [...panel.querySelectorAll(".at-nudge")].find((n) => /Nobody has joined yet/.test(n.textContent || "")) : null;
    check("and an empty Students list says Nobody has joined yet, with no button",
      !!nudge && (nudge.textContent || "").trim() === "Nobody has joined yet." && !nudge.querySelector("button"),
      nudge ? nudge.innerHTML.slice(0, 200) : "(no box)");
    /* Invite your class (0.788): the course's link, and names as they join. */
    {
      const open = panel ? panel.querySelector('[data-el="invite-open"]') : null;
      check("People has Invite your class, a green button above the student code",
        !!open && open.classList.contains("primary") && !!code && !!(open.compareDocumentPosition(code) & 4),
        open ? open.outerHTML.slice(0, 120) : "(no button)");
      click(open);
      await sleep(400);
      const inv = () => document.querySelector('[data-el="invite-class"]');
      const link = (((inv() || document).querySelector('[data-el="invite-link"]')) || {}).textContent || "";
      check("its screen shows the link built from the course's student code, Share and Copy, and the code",
        /\/[a-z0-9-]+\?join=cobalt-opal-77d9$/.test(link) && /Share link/.test((inv() || {}).textContent || "") &&
          /Copy link/.test((inv() || {}).textContent || "") && /Or the code: cobalt-opal-77d9/.test((inv() || {}).textContent || "") &&
          /Nobody has joined yet\./.test((inv() || {}).textContent || ""),
        ((inv() || {}).textContent || "(no screen)").slice(0, 200));
      joinedStudents = ["rana-1"];
      w.dispatchEvent(new w.Event("focus"));
      document.dispatchEvent(new w.Event("visibilitychange"));
      for (let i = 0; i < 60 && !/Rana Khoury/.test(((inv() || {}).textContent || "")); i++) await sleep(250);
      const joined = (((inv() || document).querySelector('[data-el="invite-joined"]')) || {}).textContent || "";
      check("and once a student has joined and a refresh runs, their name appears there",
        /1 has joined/.test(joined) && /Rana Khoury/.test(joined), joined || "(nothing)");
      joinedStudents = [];
      click([...document.querySelectorAll(".at-screen.at-invite")].pop()?.querySelector('[aria-label="Back"]') || null);
      await sleep(300);
    }
    click(tabs.find((t) => (t.textContent || "").trim() === "Modules") || null);
    await sleep(300);
  }
  /* Since 0.749 Create a new unit is the first row of the panel + Add a
     unit opens; with no unit to list, + Add a unit names one at once. */
  click(buttonNamed(/^Add a unit$/));
  await sleep(200);
  {
    const make = [...document.querySelectorAll(".at-sheet button")].find((b) => /Create a new unit/.test(b.textContent || ""));
    if (make) click(make);
  }
  await sleep(300);
  {
    const box = /** @type {HTMLInputElement | null} */ ([...document.querySelectorAll(".at-modal input.at-input, [role=dialog] input.at-input")].pop() || null);
    if (box) {
      setValue?.call(box, "Family unit 2");
      box.dispatchEvent(new w.Event("input", { bubbles: true }));
      await sleep(120);
    }
    check("a course's path asks a new unit's title", !!box, "no title box");
    click([...document.querySelectorAll(".at-modal button, [role=dialog] button")].filter((b) => /^New unit$/.test((b.textContent || "").trim())).pop() || null);
    await sleep(700);
  }
  const unitMade = madeUnits[madeUnits.length - 1];
  check("and saved, it is made on that course's path", !!unitMade && unitMade.courseId === "c1" && unitMade.title === "Family unit 2", JSON.stringify(unitMade));
  backOut();
  await sleep(300);
  await toModules();
  const openTile = async (/** @type {RegExp} */ re) => {
    click([...frame().querySelectorAll(".at-deckcard, .at-minicard, .at-tile")].find((t) => re.test(t.textContent || "")) || null);
    await sleep(600);
  };
  const section = () => /** @type {HTMLElement | null} */ ([...document.querySelectorAll('[data-el="set-section"]')].pop() || null);
  await openTile(/Lesson 1/);
  check("an ordinary deck has no Personal set section", !section(), "a section on Lesson 1");
  /* Share with a student (0.848): in the deck's three dots after Rename;
     a list with Share for a student with a link, and the reason for one
     without; Share, with no share sheet, copies the message. */
  {
    click([...document.querySelectorAll('.at-screenhead [aria-label="More for this deck"]')].pop() || null);
    await sleep(150);
    const acts = [...document.querySelectorAll(".at-moresheet .at-sheetact")].map((b) => ((b.querySelector("b") || b).textContent || "").trim());
    check("a deck's three dots offer Share with a student, straight after Rename",
      acts.indexOf("Share with a student") === acts.indexOf("Rename this deck") + 1 && acts.includes("Share with a student"), acts.join(" | "));
    click([...document.querySelectorAll(".at-moresheet .at-sheetact")].find((b) => /^Share with a student$/.test(((b.querySelector("b") || b).textContent || "").trim())) || null);
    for (let i = 0; i < 20 && !document.querySelector('[data-el="share-student"]'); i++) await sleep(100);
    const list = () => document.querySelector('[data-el="share-module"]');
    const row = (/** @type {string} */ h) => /** @type {HTMLElement | null} */ (document.querySelector(`[data-el="share-student"][data-handle="${h}"]`));
    const lina = row("lina-5d6e");
    const rami = row("rami-1");
    check("it lists the students, Share beside one with a link",
      /Each link signs one student in and opens Lesson 1\. Send it to that student alone, never to a group\./.test((list() || {}).textContent || "") &&
        !!lina && !!lina.querySelector('button[aria-label="Share with Lina"]'),
      ((list() || {}).textContent || "(no screen)").slice(0, 200));
    check("and one without a link has the reason and no button",
      !!rami && !rami.querySelector("button") && /No link/.test(rami.textContent || "") &&
        /Runs this space, so signs in with a key and has no link\./.test(rami.textContent || ""),
      rami ? (rami.textContent || "") : "(no row)");
    let copied = "";
    const nav = /** @type {any} */ (w.navigator);
    const hadShare = "share" in nav;
    Object.defineProperty(nav, "clipboard", { configurable: true, value: { writeText: async (/** @type {string} */ t) => { copied = t; } } });
    click(lina && lina.querySelector('button[aria-label="Share with Lina"]'));
    for (let i = 0; i < 20 && !copied; i++) await sleep(100);
    const id = moduleShares[moduleShares.length - 1] || "";
    const lines = copied.split("\n");
    check("Share with no share sheet copies the message, one paragraph and the link on its own line",
      !hadShare && lines.length === 2 &&
        lines[0] === "Lina, this is your private link to practice Lesson 1 on ManyTongues. Keep it to yourself, because it opens your account." &&
        lines[1].endsWith(`/main?module=${id}#key=meadow-raven-saffron-cedar-3c5d`) && !!id,
      JSON.stringify(copied));
    await sleep(200);
    const after = row("lina-5d6e");
    check("and the row then says Shared, with Share again",
      !!after && /Shared ✓/.test(after.textContent || "") && /Share again/.test(after.textContent || ""), after ? after.textContent || "" : "(no row)");
    delete nav.clipboard;
    click([...document.querySelectorAll(".at-screen")].filter((x) => x.querySelector('[data-el="share-module"]')).pop()?.querySelector('[aria-label="Back"]') || null);
    await sleep(300);
    check("Back closes it onto the deck", !document.querySelector('[data-el="share-module"]'), "still open");
  }
  backOut();
  await sleep(400);
  const setTile = [...frame().querySelectorAll(".at-deckcard, .at-minicard, .at-tile")].find((t) => /Our family/.test(t.textContent || ""));
  /* Since 0.729 in its badge, by the name, and no longer in the line under it. */
  check("a set's tile has a Personal set badge, and its line does not say it again",
    !!setTile && ((setTile.querySelector('[data-el="module-kind"]') || {}).textContent || "") === "Personal set"
      && !/Personal set/.test((setTile.querySelector(".at-deckmain > .at-reach") || {}).textContent || ""),
    setTile ? setTile.textContent || "" : "no tile");
  await openTile(/Our family/);
  check("a set's deck has its section, with no switch to turn it off",
    !!section() && !/^(On|Off)$/m.test([...(section() || document).querySelectorAll(".at-segmented button")].map((b) => (b.textContent || "").trim()).join("\n")),
    section() ? (section()?.textContent || "").slice(0, 200) : "no section");
  const segment = (/** @type {RegExp} */ re) => [...(section() || document).querySelectorAll(".at-segmented button")].find((b) => re.test((b.textContent || "").trim()));
  const box = /** @type {HTMLInputElement | null} */ ((section() || document).querySelector('input[aria-label="The question"]'));
  check("it shows the wording, starting at the defaults", !!box && box.value === "Who is this person to you?", box ? box.value : "no box");
  if (box) {
    setValue?.call(box, "Who is she to you?");
    box.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(150);
  }
  click(buttonNamed(/^Add a deck$/));
  await sleep(400);
  const pickRow = (/** @type {RegExp} */ re) => [...document.querySelectorAll(".at-tickrow")].find((row) => re.test(row.textContent || ""));
  check("the lists offered are the other decks of the course, not sets", !!pickRow(/Introductions/) && !!pickRow(/Family words/) && !pickRow(/Our family/),
    [...document.querySelectorAll(".at-tickrow")].map((x) => x.textContent).join(" | "));
  click(pickRow(/Introductions/)?.querySelector("input"));
  await sleep(150);
  click(pickRow(/Family words/)?.querySelector("input"));
  await sleep(150);
  click(buttonNamed(/^Done$/));
  await sleep(400);
  const wordRow = [...(section() || document).querySelectorAll(".at-tickrow")].find((row) => /book/.test(row.textContent || ""));
  check("its lists' words can be ticked as said with the name", !!wordRow, (section()?.textContent || "").slice(0, 300));
  click(wordRow?.querySelector("input"));
  await sleep(150);
  click(segment(/^After the name$/) || null);
  await sleep(150);
  click([...(section() || document).querySelectorAll("button")].find((b) => /^Save$/.test((b.textContent || "").trim())) || null);
  await sleep(600);
  const sent = savedSets[savedSets.length - 1];
  check("Save sends the whole set to save-set",
    !!sent && sent.deckId === "d5" && sent.set && sent.set.wording.question === "Who is she to you?"
      && JSON.stringify(sent.set.lists) === JSON.stringify(["d2", "d4"]) && sent.set.named.includes(card.id) && sent.set.order === "after",
    JSON.stringify(sent));
  /* A picture of the set, edited: always a basic card, its English optional. */
  const personTile = [...document.querySelectorAll(".at-screen.cardform .at-cardtile, .at-screen.cardform .at-minicard, .at-screen.cardform .at-tile")]
    .find((t) => /لان/.test(t.textContent || ""));
  /* No English: its transliteration in the meaning's place (0.733). */
  check("a module's card with no English shows its transliteration in its place, on a teacher's tile",
    !!personTile && personTile.classList.contains("teach") &&
      ((personTile.querySelector(".at-minien.standin i") || {}).textContent || "") === "lan",
    personTile ? `${personTile.className}: ${(personTile.textContent || "").trim()}` : "no tile");
  click(/** @type {any} */ (personTile));
  await sleep(600);
  click([...document.querySelectorAll('.at-fab[aria-label="Edit"]')].pop() || null);
  await sleep(500);
  const editing = [...document.querySelectorAll(".at-screen")].pop();
  const editText = editing ? (editing.textContent || "").replace(/\s+/g, " ") : "";
  check("a card only in a personal set is not offered as an advanced card",
    !!personTile && !!editing && !/Build an advanced card/.test(editText) && /always basic/.test(editText), editText.slice(0, 300) || (personTile ? "no editor" : "no card tile"));
  check("and says its English is optional", /the English is optional/.test(editText), editText.slice(0, 300));
  backOut();
  await sleep(300);
  backOut();
  await sleep(300);
  teacherSets = false;
  whoamiAs = null;
  r.unmount();
  host.remove();
  check("and nothing threw making decks of each kind, or on a set's section", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- Teaching's Home, simpler (0.733) ----
   Join is a button at the foot of My courses, opening a panel with the
   code box; a single course is not searched; and with nothing waiting,
   To do is a slim band. */
{
  const before = errors.length;
  teacherQuiet = true;
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items: [],
  }));
  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  r.render(React.createElement(App));
  await sleep(1500);
  if (!host.querySelector(".at-screen.bare")) {
    click(host.querySelector('[data-el="where-you-are"]'));
    await sleep(200);
    click([...document.querySelectorAll(".at-wheremode")].find((b) => /^Teach$/.test(b.textContent || "")) || null);
    await sleep(900);
  }
  const frame = () => host.querySelector(".at-screen.bare") || host;
  click([...document.querySelectorAll(".at-dock [role=tab]")].find((b) => /^Home/.test((b.textContent || "").trim())) || null);
  await sleep(500);
  const heads = [...frame().querySelectorAll(".at-sectionhead")].map((h) => (h.textContent || "").trim());
  check("Teaching's Home has no Join a course as a teacher section",
    heads.includes("Your courses") && !heads.includes("Join a course as a teacher") && !frame().querySelector(".at-joinbox"),
    heads.join(" | ") || "(no headings)");
  const joinBtn = [...frame().querySelectorAll("button.at-joinmore")].find((b) => /Join another course/.test(b.textContent || ""));
  check("a teacher with a course has Join another course at the foot of My courses",
    !!joinBtn && !!joinBtn.closest('[data-el="courses-of-space"]'), joinBtn ? "outside My courses" : "(no button)");
  check("with one course, there is no Search courses box",
    !frame().querySelector('input[placeholder="Search courses"]') && !frame().querySelector('[data-el="courses-of-space"] .at-listbar'),
    "a search box or an empty bar is drawn");
  const quiet = frame().querySelector('[data-el="todo"] .at-empty2');
  check("with nothing waiting, To do is the slim caught-up band",
    !!quiet && quiet.classList.contains("slim") && /all caught up/.test(quiet.textContent || ""),
    quiet ? quiet.className : ((frame().querySelector('[data-el="todo"]') || {}).textContent || "(no To do)").slice(0, 120));
  click(joinBtn || null);
  await sleep(300);
  const sheet = document.querySelector(".at-sheet");
  check("pressing it opens a panel with the Teacher code box",
    !!sheet && /Join another course/.test(((sheet.querySelector(".at-modaltitle") || {}).textContent) || "") && !!sheet.querySelector('input[placeholder="Teacher code"]'),
    sheet ? (sheet.textContent || "").slice(0, 120) : "(no panel)");
  click(document.querySelector('.at-sheet button[aria-label="Close"]'));
  await sleep(200);
  check("and its cross closes it", !document.querySelector(".at-sheet"), "the panel is still open");
  r.unmount();
  host.remove();
  teacherQuiet = false;
  check("and nothing threw on Teaching's Home", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- the Quality tab's buttons: what the teacher already has (0.813) ----
   A module of a two-form word and two sentences, each using a word the
   course doesn't teach: one the teacher has a card for outside the module,
   one with no card anywhere; and a sentence of the teacher's own, outside
   the module, holding the word's plural. The module is d1, the deck the
   stub's course Arabic 101 holds, so the course teaches its words. */
{
  const before = errors.length;
  const word = (/** @type {string} */ id, /** @type {string[]} */ forms, /** @type {string} */ category, /** @type {string[]} */ decks, extra = {}) =>
    ({ id, owner: account.handle, lang: "ar-PS", rev: 1, updated: 1, category, decks, status: "published",
      forms: forms.map((ar, i) => ({ ar, en: i ? `${id}s` : id, lat: "x" })), ...extra });
  const sentence = (/** @type {string} */ id, /** @type {string} */ ar, /** @type {string} */ en, /** @type {string[]} */ uses, /** @type {string[]} */ decks) =>
    ({ id, owner: account.handle, lang: "ar-PS", rev: 1, updated: 1, uses, decks, status: "published", forms: [{ ar, en, lat: "x" }] });
  qualityCards = [
    word("kqbook", ["كتاب", "كتب"], "noun", ["d1"]),
    sentence("kqs1", "بدي كتاب", "I want a book", ["kqbook"], ["d1"]),
    sentence("kqs2", "كتاب زمرد", "an emerald book", ["kqbook"], ["d1"]),
    /* A published card with a change waiting: adding it to a module must
       not publish the change. */
    word("kqwant", ["بدي"], "verb", ["dx"], { pending: { forms: [{ ar: "بدي", en: "I want (new)", lat: "x" }] } }),
    sentence("kqready", "عندي كتب", "I have books", [], ["dx"]),
    /* A conversation whose second line holds the word's plural, and a
       sentence holding the word, neither linked: two words spotted. */
    { id: "kqscene", owner: account.handle, lang: "ar-PS", rev: 1, updated: 1, decks: ["d1"], status: "published", speakers: ["A", "B"],
      lines: [{ ar: "مرحبا", en: "hello", who: 0 }, { ar: "كتب كتير", en: "many books", who: 1 }] },
    sentence("kqsaw", "شفت كتاب", "I saw a book", [], ["d1"]),
    /* A verb saved with its own word, the past "he", blank (0.815): it
       goes by the form that is written, never by nothing. */
    word("kqtalk", ["", "تحكي"], "verb", ["d1"], { name: "to talk" }),
    sentence("kqmust", "لازم تحكي", "you must talk", [], ["d1"]),
    /* A card with nothing written where it is named (0.816): a
       conversation whose first line is blank. Its row shows its meaning,
       said to be one, never nothing. */
    { id: "kqhush", owner: account.handle, lang: "ar-PS", rev: 1, updated: 1, decks: ["d1"], status: "published", speakers: ["A", "B"],
      name: "an empty one", lines: [{ ar: "", en: "", who: 0 }, { ar: "مرحبا", en: "hello", who: 1 }] },
  ];
  qualityTeacher = true;
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items: [],
  }));
  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  r.render(React.createElement(App));
  await sleep(1500);
  if (!host.querySelector(".at-screen.bare")) {
    click(host.querySelector('[data-el="where-you-are"]'));
    await sleep(200);
    click([...document.querySelectorAll(".at-wheremode")].find((b) => /^Teach$/.test(b.textContent || "")) || null);
    await sleep(900);
  }
  click([...document.querySelectorAll(".at-dock [role=tab]")].find((b) => /^Material/.test((b.textContent || "").trim())) || null);
  await sleep(500);
  click([...document.querySelectorAll('[role="tab"]')].find((b) => /^Modules/.test((b.textContent || "").trim())) || null);
  await sleep(400);
  click([...document.querySelectorAll(".at-deckcard, .at-decktitle")].find((b) => /Quality lesson/.test(b.textContent || "")) || null);
  await sleep(600);
  click([...document.querySelectorAll('[role="tab"]')].find((b) => /^Quality/.test((b.textContent || "").trim())) || null);
  await sleep(400);
  const q = () => document.querySelector('[data-el="module-quality"]');
  const fixOf = (/** @type {string} */ key) => { const p = q(); return p ? p.querySelector(`.at-qfix[data-fix="${key}"]`) : null; };
  const openFix = async (/** @type {string} */ key) => {
    const h = fixOf(key) && must(fixOf(key), key).querySelector(".at-qfixhead");
    if (h && h.getAttribute("aria-expanded") !== "true") { click(h); await sleep(200); }
  };
  const btn = (/** @type {Element | null} */ within, /** @type {RegExp} */ re) =>
    within ? [...within.querySelectorAll("button")].find((b) => re.test((b.textContent || "").trim())) || null : null;
  check("a module's Quality tab opens on its own module",
    !!q() && !!fixOf("unknown"), q() ? [...must(q(), "quality").querySelectorAll(".at-qfix")].map((x) => x.getAttribute("data-fix")).join(", ") : "(no Quality tab)");
  await openFix("unknown");
  const unknown = () => fixOf("unknown");
  /* By word, not by sentence (0.828, the owner's 4a): each untaught word
     once, the sentences using it under it, why, and its three steps. */
  const items = () => unknown() ? [...must(unknown(), "unknown").querySelectorAll(".at-qfixbody > .at-qrows > .at-qrow")] : [];
  const itemOf = (/** @type {RegExp} */ re) => items().find((x) => re.test(((x.querySelector(".at-qrowmain b") || {}).textContent || "").trim())) || null;
  const itemSays = (/** @type {Element | null} */ x) => ((x && x.textContent) || "").replace(/\s+/g, " ").trim();
  const stepsOf = (/** @type {Element | null} */ x) => x ? [...x.querySelectorAll(".at-qstep")].map((st) => ({
    text: ((st.querySelector(".at-qsteptext") || {}).textContent || "").trim(),
    done: st.classList.contains("done"),
    button: /** @type {HTMLButtonElement | null} */ (st.querySelector("button")),
  })) : [];
  const want = () => itemOf(/^بدي$/);
  const gem = () => itemOf(/^زمرد$/);
  check("each untaught word is one item: the sentences using it, why, and its three steps",
    /In 1 sentence · you have a card for it/.test(itemSays(want())) && /بدي كتاب/.test(itemSays(want())) &&
      /practise a word on its own first/.test(itemSays(want())) &&
      JSON.stringify(stepsOf(want()).map((x) => x.text.toLowerCase())) === JSON.stringify(["add your card · kqwant", "write a sentence using this word", "write another sentence using this word"]) &&
      /In 1 sentence · no card yet/.test(itemSays(gem())) && stepsOf(gem())[0].text === "Make a card" &&
      stepsOf(want()).slice(1).every((x) => !!x.button && x.button.disabled) &&
      !items().some((x) => /Spare/.test(itemSays(x))),
    items().map(itemSays).join(" | "));
  const adds = qualitySaves.length;
  click(must(stepsOf(want())[0].button, "Add"));
  await sleep(900);
  const added = qualitySaves[adds] || {};
  check("Add your card puts the card in this module and changes nothing else",
    (added.card || {}).id === "kqwant" && JSON.stringify(added.touched) === '["decks"]' && (added.decks || []).join() === "dx,d1" && added.publish !== true,
    JSON.stringify({ id: (added.card || {}).id, touched: added.touched, decks: added.decks, publish: added.publish }));
  /* And links the sentences it was found in (0.816, 0.828): unlinked, the
     card was a word of the module no sentence practised. */
  const linkedTo = qualitySaves[adds + 1] || {};
  check("and links the sentence it was found in to it, and nothing else",
    (linkedTo.card || {}).id === "kqs1" && ((linkedTo.card || {}).uses || []).join() === "kqbook,kqwant" && JSON.stringify(linkedTo.touched) === '["uses"]',
    JSON.stringify({ id: (linkedTo.card || {}).id, touched: linkedTo.touched, uses: (linkedTo.card || {}).uses }));
  await openFix("unknown");
  /* Taught now, it stays with its first step ticked until its two new
     sentences are written (0.828). */
  check("and the word stays, its first step ticked and its sentences to write",
    !!want() && stepsOf(want())[0].done && stepsOf(want()).slice(1).every((x) => !x.done && !!x.button && !x.button.disabled) &&
      /2 sentences still to write/.test(itemSays(want())),
    items().map(itemSays).join(" | "));
  click(must(stepsOf(want())[1].button, "Write"));
  await sleep(900);
  const writing = [...document.querySelectorAll(".at-screen")].pop();
  check("Write opens a new sentence with the word, in this module",
    /Create card/.test(((writing && writing.querySelector(".at-screenhead h2")) || {}).textContent || "") && /Quality lesson/.test(cardSays(writing)),
    cardSays(writing).replace(/\s+/g, " ").slice(0, 160));
  click(must(writing, "sentence editor").querySelector(".at-back"));
  await sleep(400);
  clickNamed(/^Discard/);
  await sleep(400);
  await openFix("unknown");
  click(must(stepsOf(gem())[0].button, "Make"));
  await sleep(700);
  const editor = () => [...document.querySelectorAll(".at-screen")].pop();
  check("Make opens a new card with the word written in, in this module",
    /Create card/.test(((must(editor(), "editor").querySelector(".at-screenhead h2")) || {}).textContent || "") &&
      cardSays(editor()).includes("زمرد") && /Quality lesson/.test(cardSays(editor())),
    cardSays(editor()).replace(/\s+/g, " ").slice(0, 160));
  click(must(editor(), "editor").querySelector(".at-back"));
  await sleep(400);
  clickNamed(/^Discard/);
  await sleep(400);
  await openFix("words");
  const words = () => fixOf("words");
  const bookRow = () => (words() ? [...must(words(), "words").querySelectorAll(".at-qfixbody > .at-qrows > .at-qrow")]
    .find((x) => ((x.querySelector(".at-qrowmain b") || {}).textContent || "").trim() === "كتاب") || null : null);
  const bookLine = () => ((bookRow() && must(bookRow(), "book").querySelector(".at-qrowmain small")) || {}).textContent || "";
  check("a word short of sentences has Write a sentence, and the teacher's sentence that would count, with Add",
    !!btn(words(), /^Write a sentence$/) && /You already have 1 that uses كتب:/.test((words() && must(words(), "words").textContent) || "") &&
      !!(words() && must(words(), "words").querySelector(".at-qready .at-qrow")) && /عندي كتب/.test(((words() && must(words(), "words").querySelector(".at-qready")) || {}).textContent || ""),
    ((words() && must(words(), "words").textContent) || "(no words suggestion)").slice(0, 200));
  const bookBefore = bookLine();
  const readyAdds = qualitySaves.length;
  click(btn(must(bookRow(), "book").querySelector(".at-qready"), /^Add$/));
  await sleep(900);
  const readyAdded = qualitySaves[readyAdds] || {};
  await openFix("words");
  check("Add puts the sentence in the module, linked to the word, and the word's count rises",
    (readyAdded.card || {}).id === "kqready" && ((readyAdded.card || {}).uses || []).includes("kqbook") && (readyAdded.decks || []).includes("d1") &&
      /never used/.test(bookBefore) && !/never used/.test(bookLine()),
    `${JSON.stringify(readyAdded.touched)} · ${bookBefore} → ${bookLine()}`);
  /* The book's plural is met now, and it still wants a third sentence for
     its word (0.820); the word just added has none, and is offered the
     button. */
  const writeRow = words() ? [...must(words(), "words").querySelectorAll(".at-qfixbody > .at-qrows > .at-qrow")]
    .find((x) => !!btn(x, /^Write a sentence$/) && x !== bookRow()) : null;
  const writeFor = ((writeRow && writeRow.querySelector(".at-qrowmain b")) || {}).textContent || "";
  check("and the book lacks only its third sentence now", /^In 2 sentences, needs 3$/.test(bookLine().trim()), bookLine());
  click(btn(writeRow || null, /^Write a sentence$/));
  await sleep(700);
  click([...must(editor(), "editor").querySelectorAll('[role="tab"]')].find((t) => /^Content/.test(t.textContent || "")) || null);
  await sleep(300);
  const ticked = () => [...must(editor(), "editor").querySelectorAll("input[type=checkbox]")].filter((i) => /** @type {any} */ (i).checked)
    .map((i) => ((i.closest("label") || i.parentElement || {}).textContent || "").trim());
  check("Write a sentence opens a new sentence in this module, already linked to the word, with nothing typed",
    !!writeFor && ticked().some((t) => t.includes(writeFor.trim())) && !new RegExp(writeFor.trim()).test(
      [...must(editor(), "editor").querySelectorAll('[dir="rtl"] input, input[dir="rtl"], textarea[dir="rtl"]')].map((i) => /** @type {any} */ (i).value).join("")),
    `${writeFor} · ${ticked().join(" | ") || "(nothing ticked)"}`);
  /* Spotted words, confirmed in place (0.814, the owner's 7). */
  click(must(editor(), "editor").querySelector(".at-back"));
  await sleep(400);
  clickNamed(/^Discard/);
  await sleep(400);
  await openFix("confirm");
  const spots = () => fixOf("confirm") ? [...must(fixOf("confirm"), "confirm").querySelectorAll(".at-qrows > .at-qrow")] : [];
  const spotOf = (/** @type {RegExp} */ re) => spots().find((x) => re.test((x.textContent || "").trim())) || null;
  check("the spotted words are listed, each with its sentence, Practises …? and Yes and No",
    !!spotOf(/^كتب كتير.*Practises كتب\?.*Yes.*No$/) && !!spotOf(/^شفت كتاب.*Practises كتاب\?.*Yes.*No$/) &&
      /Say whether each is right/.test(((fixOf("confirm") && must(fixOf("confirm"), "confirm").querySelector(".at-qfixtext")) || {}).textContent || ""),
    spots().map((x) => (x.textContent || "").trim()).join(" | ") || "(no confirm suggestion)");
  check("a verb whose own word is blank goes by the form that is written, never \"Practises ?\"",
    !!spotOf(/^لازم تحكي.*Practises تحكي\?/) && !spots().some((x) => /Practises \?/.test(x.textContent || "")) &&
      ![...must(q(), "quality").querySelectorAll(".at-qrowmain b")].some((b) => !(b.textContent || "").trim()),
    spots().map((x) => (x.textContent || "").trim()).join(" | "));
  const saves0 = qualitySaves.length;
  click(btn(spotOf(/^شفت كتاب/), /^No$/));
  await sleep(300);
  check("No takes the row away and stores nothing",
    !spotOf(/^شفت كتاب/) && qualitySaves.length === saves0, `${qualitySaves.length - saves0} saves`);
  const scoreWas = ((q() && must(q(), "quality").querySelector(".at-qualityscore b")) || {}).textContent || "";
  click(btn(spotOf(/^كتب كتير/), /^Yes$/));
  await sleep(900);
  const yes = qualitySaves[saves0] || {};
  const yesLines = ((yes.card || {}).lines || []);
  check("Yes stores the link on the conversation's line, as the In context tab does",
    (yes.card || {}).id === "kqscene" && (yesLines[1] && yesLines[1].uses || []).includes("kqbook") && !(yesLines[0] && (yesLines[0].uses || []).length) &&
      JSON.stringify(yes.touched) === '["lines"]',
    JSON.stringify({ id: (yes.card || {}).id, touched: yes.touched, lines: yesLines.map((/** @type {any} */ l) => l.uses || []) }));
  await openFix("confirm");
  check("and the row goes", !spotOf(/^كتب كتير/), spots().map((x) => (x.textContent || "").trim()).join(" | "));
  /* The book had all it needs already, so that link added nothing; the
     verb has no sentence yet, and one does. */
  const scoreMid = ((q() && must(q(), "quality").querySelector(".at-qualityscore b")) || {}).textContent || "";
  click(btn(spotOf(/^لازم تحكي.*Practises تحكي/), /^Yes$/));
  await sleep(900);
  await openFix("confirm");
  const scoreNow = ((q() && must(q(), "quality").querySelector(".at-qualityscore b")) || {}).textContent || "";
  check("and Yes for a word short of sentences raises the score",
    !spotOf(/^لازم تحكي.*Practises تحكي/) && Number(scoreNow) > Number(scoreMid) &&
      ((qualitySaves.at(-1) || {}).card || {}).id === "kqmust" && (((qualitySaves.at(-1) || {}).card || {}).uses || []).includes("kqtalk"),
    `${scoreWas} → ${scoreMid} → ${scoreNow}`);
  /* With untaught words and earlier words worth more since 0.820, these
     can sit behind "N more ways to improve". */
  const moreWays = [...must(q(), "quality").querySelectorAll("button")].find((b) => /more ways? to improve$/.test((b.textContent || "").trim()));
  if (moreWays) { click(moreWays); await sleep(200); }
  await openFix("recordings");
  await openFix("pictures");
  const blankRows = [...must(q(), "quality").querySelectorAll(".at-qrow")].filter((x) => /an empty one/i.test(x.textContent || ""));
  check("a card with no word written shows its meaning and says so",
    blankRows.length > 0 && blankRows.every((x) => /No word written/.test(x.textContent || "")),
    blankRows.map((x) => (x.textContent || "").trim()).join(" | ") || "(no row for it)");
  r.unmount();
  host.remove();
  qualityTeacher = false;
  /* The words begun here, kept on the device by module (0.828). */
  localStorage.removeItem("mt-following:d1");
  check("and nothing threw on the Quality tab's buttons", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- the teacher's cards on a phone (0.733) ----
   Two tiles a row, a draft's badge at a tile's foot, and the second view a
   list rather than a table. The walk has a matchMedia that says no to
   everything; here it says yes to a phone's width. */
{
  const before = errors.length;
  draftOne = true;
  const hadMedia = anyWindow.matchMedia;
  anyWindow.matchMedia = anyGlobal.matchMedia = (/** @type {string} */ q) => ({
    matches: q === "(max-width: 639px)", media: q,
    addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {},
  });
  localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
    version: 3, tombstones: {}, log: {}, settings: { language: "ar-PS" }, account, items: [],
  }));
  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  r.render(React.createElement(App));
  await sleep(1500);
  if (!host.querySelector(".at-screen.bare")) {
    click(host.querySelector('[data-el="where-you-are"]'));
    await sleep(200);
    click([...document.querySelectorAll(".at-wheremode")].find((b) => /^Teach$/.test(b.textContent || "")) || null);
    await sleep(900);
  }
  const frame = () => host.querySelector(".at-screen.bare") || host;
  click([...document.querySelectorAll(".at-dock [role=tab]")].find((b) => /^Material$/.test((b.textContent || "").trim())) || null);
  await sleep(400);
  click([...frame().querySelectorAll("[role=tab]")].find((b) => /^Cards$/.test((b.textContent || "").trim())) || null);
  await sleep(500);
  const viewBtn = () => frame().querySelector(".at-listline .at-viewbtn");
  if (frame().querySelector(".at-cardrows")) {
    click(viewBtn());
    await sleep(200);
  }
  const draftTile = frame().querySelector('.at-cardgrid .at-minicard[data-card="k222222222222"]');
  check("a teacher's card tile is drawn as the teacher's",
    !!draftTile && draftTile.classList.contains("teach"), draftTile ? draftTile.className : "(no tile)");
  check("and a draft's tile still says Draft, at its foot",
    !!draftTile && /^Draft$/.test(((draftTile.querySelector(".at-minimeta .at-statusbadge") || {}).textContent || "").trim()),
    draftTile ? (draftTile.textContent || "").trim() : "(no tile)");
  /* In quiet words after a grey dot, not an outlined label (0.751). */
  check("and says it quietly",
    !!draftTile && !!draftTile.querySelector(".at-minimeta .at-statusbadge.quiet.draft"),
    draftTile ? draftTile.innerHTML.slice(0, 240) : "(no tile)");
  click(viewBtn());
  await sleep(300);
  check("on a phone the second view is a list, not a table",
    !!frame().querySelector(".at-cardrows") && !frame().querySelector(".at-cardtable"),
    frame().querySelector(".at-cardtable") ? "a table" : "(neither)");
  check("and the view button calls it a list",
    /^View: List — press for grid$/.test((viewBtn() || { getAttribute: () => "" }).getAttribute("aria-label") || ""),
    (viewBtn() || { getAttribute: () => "(no button)" }).getAttribute("aria-label") || "");
  const row = frame().querySelector('.at-cardrow[data-card="k222222222222"]');
  const rowSaid = row ? (row.textContent || "").replace(/\s+/g, " ") : "";
  check("a row shows the card's meaning, its module and its Draft badge",
    !!row && /^the book is big$/i.test(((row.querySelector(".at-cardrow-meaning") || {}).textContent || "").trim()) &&
      /Lesson 1/.test(((row.querySelector(".at-cardrow-sub") || {}).textContent) || "") && /Draft/.test(rowSaid),
    rowSaid || "(no row)");
  const loose = [...frame().querySelectorAll(".at-cardrow")].find((x) => /In no module/.test(x.textContent || ""));
  check("and a card in no module says so", !!loose, "(no row says In no module)");
  const screensWere = document.querySelectorAll(".at-screen").length;
  click(row || null);
  await sleep(500);
  check("pressing a row opens the card", document.querySelectorAll(".at-screen").length > screensWere,
    `${screensWere} screens before, ${document.querySelectorAll(".at-screen").length} after`);
  backOut();
  await sleep(300);
  click(viewBtn());
  await sleep(200);
  r.unmount();
  host.remove();
  anyWindow.matchMedia = anyGlobal.matchMedia = hadMedia;
  draftOne = false;
  check("and nothing threw drawing the cards on a phone", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- who is speaking, on a recording (0.632) ----
   The recording screen, mounted on its own: a recording uploaded while
   "Who is speaking?" holds a name is saved with it; one uploaded with the
   box empty is saved with none. */
{
  const before = errors.length;
  const { RecordingScreen } = await import(path.join(out, "card-editor.js"));
  /* The screen reads an upload with a FileReader, which this walk's
     globals do not carry; lent from the page for the walk. */
  const hadReader = /** @type {any} */ (globalThis).FileReader;
  /** @type {any} */ (globalThis).FileReader = w.FileReader;
  /** @type {any[]} */
  const changes = [];
  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  /** @type {any} */
  let form = { clips: [], slowClips: [] };
  /** @type {Record<string, string>} */
  let voices = {};
  const draw = () => r.render(React.createElement(RecordingScreen, {
    name: "book", form, voices,
    onChange: (/** @type {any} */ next) => {
      changes.push(next);
      form = { clips: next.clips, slowClips: next.slowClips };
      voices = next.voices || {};
      draw();
    },
    onClose: () => {},
  }));
  draw();
  await sleep(300);
  /* A screen sits over the whole app, so it is found in the document. */
  const scr = () => [...document.querySelectorAll(".at-screen")].find((el) => /Recording for book/.test(el.textContent || "")) || host;
  const who = /** @type {HTMLInputElement | null} */ (scr().querySelector('input[aria-label="Who is speaking?"]'));
  check("the recording screen asks who is speaking", !!who, (scr().textContent || "").slice(0, 200));
  const upload = async (/** @type {string} */ content) => {
    const input = /** @type {HTMLInputElement | null} */ (scr().querySelector('input[type="file"]'));
    const file = new w.File([content], "take.webm", { type: "audio/webm" });
    /* jsdom's files cannot be read as bytes; this one can. */
    Object.defineProperty(file, "arrayBuffer", { value: async () => new TextEncoder().encode(content).buffer });
    if (input) {
      Object.defineProperty(input, "files", { value: [file], configurable: true });
      input.dispatchEvent(new w.Event("change", { bubbles: true }));
    }
    await sleep(600);
  };
  if (who) {
    must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set?.call(who, "Layla");
    who.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(150);
  }
  await upload("first take");
  const first = changes[changes.length - 1];
  const firstHash = first && first.clips && first.clips[0];
  check("a recording made with a name is saved with it", !!firstHash && first.voices && first.voices[firstHash] === "Layla", JSON.stringify(first));
  const box = /** @type {HTMLInputElement | null} */ (scr().querySelector('input[aria-label="Who is speaking?"]'));
  if (box) {
    must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set?.call(box, "");
    box.dispatchEvent(new w.Event("input", { bubbles: true }));
    await sleep(150);
  }
  await upload("second take");
  const second = changes[changes.length - 1];
  const secondHash = second && second.clips && second.clips[1];
  check("one made with the box empty is saved with no name, and the first keeps its own",
    !!secondHash && second.voices && !(secondHash in second.voices) && second.voices[firstHash] === "Layla", JSON.stringify(second));
  check("and the list says who recorded the first", /Recorded by Layla/.test(scr().textContent || ""), (scr().textContent || "").slice(0, 300));
  r.unmount();
  host.remove();
  /** @type {any} */ (globalThis).FileReader = hadReader;
  check("and nothing threw recording with a name", errors.length === before, errors.slice(before, before + 3).join(" | "));
}

/* ---- a Hebrew session (0.745) ----
   The walks above are in Arabic and Vietnamese; this is the one that opens
   a Hebrew session on screen. Six words written with their niqqud, one of
   them joined with a maqaf. New, a word is asked with its niqqud; once its
   meaning is known it is shown bare, says so, and a tap puts them back.
   And with the writing due, "Write in Hebrew" takes the word typed without
   niqqud as right, shows the spelling with them, and takes the joined word
   written with a space (0.739). Last in the file, on its own document, for
   the reason the harakat walk gives: what is added earlier moves every
   draw after it. */
{
  const before = errors.length;
  const NIQQUD = /[֑-ׇ]/;
  const HEBREW = /[א-ת]/;
  const words = [
    ["סֵפֶר", "book", "sefer"], ["בַּיִת", "house", "bayit"], ["כֶּלֶב", "dog", "kelev"],
    ["מַיִם", "water", "mayim"], ["שָׁלוֹם", "hello", "shalom"], ["בֵּית־סֵפֶר", "school", "beit sefer"],
  ];
  /* The maqaf (U+05BE) sits inside the range of the marks, so it is made
     a space before the marks go. */
  const bareOf = (/** @type {string} */ t) => t.replace(/־/g, " ").replace(/[֑-ׇ]/g, "");
  const card = (/** @type {number} */ i, /** @type {any} */ s = {}) => ({
    id: `hecard${i}`, kind: "word", lang: "he-IL", tags: ["Lesson 1"], created: 1, updated: Date.now(),
    forms: [{ id: `hecard${i}`, ar: words[i][0], en: words[i][1], lat: words[i][2], s }],
  });
  const solid = { phase: "review", reps: 4, interval: 9, ease: 2.5, due: Date.now() + 5 * 86400000,
    right: 4, wrong: 0, hist: [1, 1, 1, 1], updated: Date.now() };
  const meaningKnown = { ar2pick: { ...solid }, ar2en: { ...solid } };
  /* Everything below the writing done, and the transliteration too, so
     what is due is the spelling from its transliteration: "Write in
     Hebrew". */
  const writingDue = { ...meaningKnown, en2pick: { ...solid }, match: { ...solid }, ar2tr: { ...solid } };
  const text = (/** @type {Element | null} */ el) => ((el && el.textContent) || "").trim();
  const typeAnswer = (/** @type {any} */ box, /** @type {string} */ value) => {
    must(Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value"), "the value descriptor").set?.call(box, value);
    box.dispatchEvent(new w.Event("input", { bubbles: true }));
  };
  /** @param {any[]} items */
  const walk = async (items) => {
    remoteDocs.clear();
    localStorage.setItem("arabic-trainer:arabic-trainer-v3", JSON.stringify({
      version: 3, tombstones: {}, log: {}, settings: { language: "he-IL" }, account, items,
    }));
    const host = document.createElement("div");
    document.body.appendChild(host);
    const r = createRoot(host);
    r.render(React.createElement(App));
    const startBtn = () => [...host.querySelectorAll("button")].find((b) => /^Practice(?! this)/.test((b.textContent || "").trim()));
    for (let t = 0; t < 100 && !startBtn(); t++) await sleep(100);
    click(startBtn());
    await pastCaughtUp();
    for (let t = 0; t < 50 && !host.querySelector(".at-instruction"); t++) await sleep(100);
    const met = {
      started: !!host.querySelector(".at-instruction"),
      promptsInScript: 0, promptsMarked: 0, promptsBare: 0, promptDir: "", promptLang: "",
      tipNiqqud: false, tapped: false, tappedShows: false,
      writes: 0, inputDir: "", inputLang: "", typedRight: false, answerMarked: false, answerRepeated: false, bareNote: "",
      joinedAsked: false, joinedRight: false, asked: /** @type {string[]} */ ([]),
    };
    for (let n = 0; n < 40 && host.querySelector(".at-instruction"); n++) {
      const asked = text(host.querySelector(".at-instruction"));
      met.asked.push(asked);
      const promptEl = host.querySelector('[data-el="question-prompt-text"]');
      if (promptEl && HEBREW.test(text(promptEl))) {
        met.promptsInScript += 1;
        if (!met.promptDir) {
          met.promptDir = promptEl.getAttribute("dir") || "";
          met.promptLang = promptEl.getAttribute("lang") || "";
        }
        if (NIQQUD.test(text(promptEl))) met.promptsMarked += 1;
        const bare = host.querySelector('[data-el="word-bare"]');
        if (bare) {
          met.promptsBare += 1;
          met.tipNiqqud = met.tipNiqqud || /niqqud/.test(text(host.querySelector('[data-el="question-marks-tip"]')));
          if (!met.tapped) {
            click(bare);
            await sleep(60);
            met.tapped = true;
            met.tappedShows = !!host.querySelector('[data-el="word-marks-lent"]') && NIQQUD.test(text(host.querySelector('[data-el="question-prompt-text"]')));
          }
        }
      }
      const box = /** @type {any} */ (host.querySelector('[data-el="answer-input"]'));
      const choices = host.querySelector('[data-el="answer-choices"]');
      if (/Write in Hebrew/.test(asked) && box) {
        met.writes += 1;
        met.inputDir = met.inputDir || box.getAttribute("dir") || "";
        met.inputLang = met.inputLang || box.getAttribute("lang") || "";
        /* The word asked, from its transliteration or its meaning. */
        const cue = text(promptEl).toLowerCase();
        const word = words.find((wd) => cue === wd[2] || cue === wd[1]) ||
          words.find((wd) => new RegExp(`\\b${wd[2]}\\b`).test(cue));
        if (word) {
          typeAnswer(box, bareOf(word[0]));
          await sleep(60);
          click(host.querySelector('[data-el="check-button"]'));
          await sleep(250);
          const ok = !!host.querySelector('[data-el="verdict"].ok');
          if (word[1] === "school") {
            met.joinedAsked = true;
            met.joinedRight = ok;
          } else if (ok && !met.typedRight) {
            met.typedRight = true;
            /* In the box they typed in, as choosing a word shows it on the
               option (0.802) — not a second copy under the verdict, and no
               line pointing at one. */
            const shown = /** @type {any} */ (host.querySelector('[data-el="answer-input"]'));
            met.answerMarked = !!shown && shown.value === word[0];
            met.answerRepeated = !!host.querySelector('[data-el="answer-value"]');
            met.bareNote = text(host.querySelector('[data-el="bare-note"]'));
          }
        }
      } else if (choices) {
        click(choices.querySelector("button"));
      } else if (host.querySelector('[data-el="answer-match"]')) {
        await playGrid();
      } else {
        const dunno = [...host.querySelectorAll("button")].find((b) => /^I don't know$/.test((b.textContent || "").trim()));
        click(dunno || null);
      }
      await sleep(120);
      if (!host.querySelector('[data-el="verdict"]')) {
        click(host.querySelector('[data-el="check-button"]'));
        await sleep(200);
      }
      click([...host.querySelectorAll("button")].find((b) => /^Continue$/.test((b.textContent || "").trim())));
      await sleep(200);
    }
    r.unmount();
    host.remove();
    const KEY = "arabic-trainer:arabic-trainer-v3";
    let was = localStorage.getItem(KEY);
    for (let t = 0, still = 0; t < 40 && still < 4; t++) {
      await sleep(100);
      const now = localStorage.getItem(KEY);
      still = now === was ? still + 1 : 0;
      was = now;
    }
    return met;
  };

  materialQuiet = true;
  localStorage.removeItem("arabic-trainer-marks-tip");
  const all = [0, 1, 2, 3, 4, 5];
  const fresh = await walk(all.map((i) => card(i)));
  const known = await walk(all.map((i) => card(i, meaningKnown)));
  const writing = await walk(all.map((i) => card(i, writingDue)));
  materialQuiet = false;
  check("a Hebrew session starts", fresh.started && known.started && writing.started, JSON.stringify(fresh.asked));
  check("its prompt is drawn right to left, in Hebrew",
    fresh.promptsInScript > 0 && fresh.promptDir === "rtl" && fresh.promptLang === "he-IL", JSON.stringify(fresh));
  check("a new Hebrew word is shown with its niqqud",
    fresh.promptsInScript > 0 && fresh.promptsMarked === fresh.promptsInScript && fresh.promptsBare === 0, JSON.stringify(fresh));
  /* Since 0.833 a word whose meaning is known is asked its next level and
     not put on the prompt by itself: see the Arabic walk above. */
  if (known.promptsBare > 0) {
    check("once its meaning is known it is shown without them, and says the niqqud can be had",
      known.tipNiqqud, JSON.stringify(known));
    check("and tapping the bare word puts its niqqud back", known.tappedShows, JSON.stringify(known));
  } else {
    check("once its meaning is known it is not asked on its own prompt again",
      known.started && known.promptsInScript === 0, JSON.stringify(known));
  }
  check("\"Write in Hebrew\" is asked, in a box written right to left in Hebrew",
    writing.writes > 0 && writing.inputDir === "rtl" && writing.inputLang === "he-IL", JSON.stringify(writing));
  check("a word typed there without its niqqud is right, and the box shows it with them, with no copy or note under it",
    writing.typedRight && writing.answerMarked && !writing.answerRepeated && !writing.bareNote, JSON.stringify(writing));
  check("a joined word written with a space for its maqaf is right",
    writing.joinedAsked && writing.joinedRight, JSON.stringify(writing));
  check("nothing went wrong in the Hebrew session", errors.length === before, errors.slice(before).join("\n"));

  /* And a Hebrew verb in the teacher's editor (0.746): the past has one
     "I", whatever was typed twice before, with a tick that reads "'I' has
     two forms in the past and future" and is off. The editor is mounted
     on its own, the way the recording screen below it is. */
  const verbBefore = errors.length;
  const { CardEditor } = await import(path.join(out, "card-editor.js"));
  const { LANGUAGES } = await import(path.resolve("src/languages.ts"));
  const vcell = (/** @type {string} */ row, /** @type {string} */ col, /** @type {string} */ ar, /** @type {string} */ en) =>
    ({ id: `hv-${row}-${col}`, row, col, ar, en, lat: "" });
  const verbCard = {
    id: "hev1", lang: "he-IL", kind: "word", category: "verb", tags: [], created: 1, updated: 1,
    ar: "כָּתַב", en: "to write", lat: "katav",
    subs: [
      vcell("present", "i", "כּוֹתֵב", "I write"), vcell("present", "i-f", "כּוֹתֶבֶת", "I write"),
      vcell("past", "i", "כָּתַבְתִּי", "I wrote"), vcell("past", "i-f", "כָּתַבְתִּי", "I wrote"),
      vcell("past", "he", "כָּתַב", "he wrote"),
      vcell("past", "we", "כָּתַבְנוּ", "we wrote"), vcell("past", "we-f", "כָּתַבְנוּ", "we wrote"),
    ],
  };
  const vhost = document.createElement("div");
  document.body.appendChild(vhost);
  const vr = createRoot(vhost);
  vr.render(React.createElement(CardEditor, {
    card: verbCard, lang: must(LANGUAGES["he-IL"], "Hebrew"), modules: [], allCards: [],
    onSave: () => {}, onClose: () => {},
  }));
  await sleep(600);
  const inputLabels = () => [...document.querySelectorAll("input")].map((i) => i.getAttribute("aria-label") || "");
  const pastIs = inputLabels().filter((l) => /^Hebrew for past · I\b/.test(l));
  const presentIs = inputLabels().filter((l) => /^Hebrew for present · I\b/.test(l));
  const tick = [...document.querySelectorAll('[data-el="verb-two-forms"]')]
    .find((t) => /‘I’ has two forms in the past and future/.test(t.textContent || ""));
  const tickBox = /** @type {HTMLInputElement | null} */ (tick ? tick.querySelector("input") : null);
  check("a Hebrew verb's past opens with one box for I, called I",
    pastIs.length === 1 && pastIs[0] === "Hebrew for past · I" && presentIs.length === 2,
    JSON.stringify({ pastIs, presentIs, all: inputLabels().filter((l) => /^Hebrew for/.test(l)).slice(0, 12) }));
  check("with a tick reading ‘I’ has two forms in the past and future, off",
    !!tickBox && !tickBox.checked,
    [...document.querySelectorAll('[data-el="verb-two-forms"]')].map((t) => t.textContent).join(" | ") || "(no tick)");
  vr.unmount();
  vhost.remove();
  check("nothing went wrong in a Hebrew verb's editor", errors.length === verbBefore, errors.slice(verbBefore).join("\n"));

  /* Hebrew's endings (0.852, the owner's 28a and 31a), mounted on their
     own: two lists, singular nouns and plural nouns, each with the
     women-only "your (f pl)" and "their (f)" and no tick. */
  const heEndBefore = errors.length;
  const { EndingsEditor } = await import(path.join(out, "endings-editor.js"));
  const ehost = document.createElement("div");
  document.body.appendChild(ehost);
  const er = createRoot(ehost);
  er.render(React.createElement(EndingsEditor, {
    lang: must(LANGUAGES["he-IL"], "Hebrew"), cards: [], words: [],
    onSave: async () => {}, onClose: () => {},
  }));
  await sleep(600);
  /* The screen draws over the page, not inside the element it is mounted in. */
  const heScreen = /** @type {any} */ ([...document.querySelectorAll(".at-screen")]
    .find((sc) => /^Attached pronouns/.test(((sc.querySelector(".at-screenhead h2") || {}).textContent || "").trim())) || ehost);
  const heLists = [...heScreen.querySelectorAll('[data-el="ending-list"]')];
  const heRows = [...heScreen.querySelectorAll("[data-person]")].map((r) => r.getAttribute("data-person"));
  const HE_COLS = ["me", "you-m", "you-f", "him", "her", "us", "you-pl", "you-pl-f", "them", "them-f"];
  check("Hebrew's Endings has two lists, on a singular noun and on a plural noun",
    heLists.length === 2 && /On a singular noun/.test(heLists[0].textContent || "") && /On a plural noun/.test(heLists[1].textContent || ""),
    heLists.map((l) => (l.textContent || "").slice(0, 60)).join(" | ") || `(no lists) ${(heScreen.textContent || "").slice(0, 200)}`);
  check("each with all ten endings, the women-only ones included",
    JSON.stringify(heRows) === JSON.stringify(HE_COLS.concat(HE_COLS.map((c) => `pl_${c}`))),
    heRows.join(" ") || "(no rows)");
  check("and no tick for the women-only ones", heScreen !== ehost && !heScreen.querySelector("[data-switch]"),
    heScreen === ehost ? "(no screen)" : "a tick is shown");
  er.unmount();
  ehost.remove();
  check("nothing went wrong on Hebrew's Endings", errors.length === heEndBefore, errors.slice(heEndBefore).join("\n"));

  /* Reading a card on one page (0.760, the owner's 1a–14a), mounted on its
     own: a word with three forms, three pictures, and regular and slow
     recordings. Read, two tabs, the table of forms, a button per
     recording with "Slow" on the slow ones, and its pictures opening
     large; opened for editing, the five tabs it always had. */
  const readBefore = errors.length;
  const H = (/** @type {number} */ n) => n.toString(16).padStart(64, "0");
  const fullCard = {
    id: "read-760", lang: "ar-PS", category: "noun", sentence: false, name: "book", fills: ["thing"], decks: [],
    created: 1, updated: 1, rev: 1,
    forms: [
      { id: "r1", ar: "كِتاب", en: "book", lat: "kitaab", number: "singular", gender: "masculine", human: "thing",
        images: [H(0xa1), H(0xa2), H(0xa3)], clips: [H(0xc1), H(0xc2)], slowClips: [H(0xc3)] },
      { id: "r2", ar: "كِتابين", en: "two books", lat: "kitaabeen", number: "dual", gender: "masculine", human: "thing" },
      { id: "r3", ar: "كُتُب", en: "books", lat: "kutub", number: "plural", gender: "masculine", human: "thing" },
    ],
  };
  const rhost = document.createElement("div");
  document.body.appendChild(rhost);
  const rr = createRoot(rhost);
  const drawCard = (/** @type {boolean} */ locked) => rr.render(React.createElement(CardEditor, {
    card: fullCard, lang: must(LANGUAGES["ar-PS"], "Arabic"), modules: [], allCards: [fullCard],
    onSave: () => {}, onClose: () => {}, onUnlock: () => {}, locked,
  }));
  drawCard(true);
  await sleep(600);
  const readScreen = () => /** @type {any} */ ([...document.querySelectorAll(".at-screen.cardform")].pop() || null);
  const tabWords = () => [...(readScreen() || document).querySelectorAll(".at-cardtabs [role=tab]")].map((t) => (t.textContent || "").trim()).join("|");
  check("a several-form word being read has two tabs, Card and Exercises", tabWords() === "Card|Exercises", tabWords());
  check("and its forms table, one row a form",
    (readScreen() || document).querySelectorAll(".at-readforms tbody tr").length === 3,
    `${(readScreen() || document).querySelectorAll(".at-readforms tbody tr").length} rows`);
  const heroPlays = [...(readScreen() || document).querySelectorAll(".at-cardhero .at-playbig")];
  check("its box has a button per recording, the regular ones numbered and the slow one saying Slow, dashed",
    heroPlays.map((b) => `${b.getAttribute("aria-label")}=${(b.textContent || "").trim()}`).join(" | ") === "Regular=1 | Regular, take 2=2 | Slow=Slow" &&
      heroPlays[2].classList.contains("slow"),
    heroPlays.map((b) => `${b.getAttribute("aria-label")}=${(b.textContent || "").trim()}`).join(" | "));
  const unfilledLines = (readScreen() || document).querySelectorAll('[data-el="read-unfilled"]');
  check("and at most one line naming what is not filled in, at the foot",
    unfilledLines.length <= 1 && (!unfilledLines.length || !!unfilledLines[0].closest(".at-readfoot")),
    [...unfilledLines].map((l) => (l.textContent || "").trim()).join(" / ") || "(none)");
  /* 0.777: the Card tab is one box, so a swipe back to it from Exercises
     carries all of it in — the forms, the modules, the foot — rather than
     the box at the top, with the rest appearing once the swipe is over. */
  const cardPanel = (readScreen() || document).querySelector('[role="tabpanel"][data-tab="overview"]');
  const outside = [".at-readforms", ".at-readfoot", '[data-el="card-modules"]']
    .filter((sel) => (readScreen() || document).querySelector(sel) && !(cardPanel && cardPanel.querySelector(sel)));
  check("and everything on its Card tab is inside the Card panel, for a swipe to carry in",
    !!cardPanel && !outside.length, outside.length ? `outside: ${outside.join(", ")}` : cardPanel ? "" : "(no Card panel)");
  const pics = [...(readScreen() || document).querySelectorAll(".at-cardhero .at-heropics .at-picbtn")];
  check("its three pictures are in the box, above the word", pics.length === 3, `${pics.length} pictures`);
  click(pics[1]);
  await sleep(200);
  const viewer = () => /** @type {any} */ (document.querySelector('[data-el="picture-viewer"]'));
  check("tapping a picture opens it large, saying 2 of 3",
    !!viewer() && ((viewer() || {}).textContent || "").includes("2 of 3"),
    viewer() ? (viewer().textContent || "").trim() : "(no viewer)");
  w.dispatchEvent(new w.KeyboardEvent("keydown", { key: "ArrowRight" }));
  await sleep(100);
  check("and the arrow key goes to the next", ((viewer() || {}).textContent || "").includes("3 of 3"),
    viewer() ? (viewer().textContent || "").trim() : "(no viewer)");
  click(viewer() && viewer().querySelector('button[aria-label="Close"]'));
  await sleep(150);
  check("and the cross closes it, leaving the card open", !viewer() && !!readScreen(),
    viewer() ? "still open" : readScreen() ? "closed" : "the card went too");
  drawCard(false);
  await sleep(400);
  check("opened for editing, a card has its five tabs again",
    tabWords() === "Basic|Content|In sentences|More|Exercises" && !(readScreen() || document).querySelector(".at-cardhero"),
    tabWords());
  /* A Hebrew word with one form, two English answers and no niqqud
     (0.761, the owner's 16 and 17a): both answers on one line in the box,
     no Forms part, and the short line naming the niqqud. */
  /** @type {any[]} */
  const onceSaved = [];
  /* Without a name, as older cards are (0.776): Not needed saved it all
     the same — only that one field — where the whole card's Save would not. */
  const onceCard = {
    id: "read-761", lang: "he-IL", category: "other", sentence: false, name: "", fills: [], decks: [],
    created: 1, updated: 1, rev: 1,
    forms: [{ id: "o1", ar: "פעם", en: "Once\u001F\nOne time", lat: "pa'am" }],
  };
  /* A fresh mount, as the card screen opens each card: the editor reads
     its card once, when it opens. */
  rr.unmount();
  const rr2 = createRoot(rhost);
  rr2.render(React.createElement(CardEditor, {
    card: onceCard, lang: must(LANGUAGES["he-IL"], "Hebrew"), modules: [], allCards: [onceCard],
    onSave: () => { onceSaved.push("whole card"); }, onClose: () => {}, onUnlock: () => {}, locked: true,
    onMarksNotNeeded: async () => { onceSaved.push("no marks"); return true; },
  }));
  await sleep(500);
  const onceHero = (readScreen() || document).querySelector(".at-cardhero");
  const onceMeaning = ((onceHero && onceHero.querySelector(".at-cardheroen")) || {}).textContent || "";
  check("a one-form word with two meanings shows both on one line in its box, and no Forms part",
    onceMeaning === "Once · One time" && !(readScreen() || document).querySelector(".at-readforms") &&
      ![...(readScreen() || document).querySelectorAll(".at-formnum")].some((n) => (n.textContent || "").trim() === "Forms"),
    `${onceMeaning || "(no meaning line)"} · ${(readScreen() || document).querySelector(".at-readforms") ? "a table" : "no table"}`);
  const noNiqqud = (readScreen() || document).querySelector('[data-el="card-to-improve"]');
  check("and a Hebrew word with no niqqud says so in the same short line",
    !!noNiqqud && (noNiqqud.textContent || "").trim() === "No niqqud yet. Add niqqud · This word doesn't have niqqud",
    noNiqqud ? (noNiqqud.textContent || "").trim() : "(no line)");
  /* Not needed (0.770, the owner's 1a and 3a): the word is marked as
     needing none and saved at once, and the line goes. */
  click(noNiqqud && noNiqqud.querySelector('[data-el="marks-not-needed"]'));
  await sleep(400);
  check("and Not needed saves that alone, on a card with no name too, and the line goes",
    onceSaved.join() === "no marks" &&
      !(readScreen() || document).querySelector('[data-el="card-to-improve"]'),
    `${onceSaved.join() || "no saves"} · ${(readScreen() || document).querySelector('[data-el="card-to-improve"]') ? "line still there" : "no line"}`);
  rr2.unmount();
  rhost.remove();
  check("nothing went wrong reading a card on one page", errors.length === readBefore, errors.slice(readBefore).join("\n"));
}

/* A course in Admin (0.785, the owner's 1a–5a): its name in the bar, the
   line under it, and Teaching's three tabs. Modules is to look at, People
   starts with both codes, and a person opens to their sign-in link and New
   sign-in key; Rename, Change language and Delete are in the three dots. */
{
  const adminBefore = errors.length;
  const { AdminSpace } = await import(path.join(out, "spaces.js"));
  const { LANGUAGES } = await import(path.resolve("src/languages.ts"));
  const me = { handle: "boss-1", displayName: "Boss", admin: true, created: 1 };
  adminOverviewReply = {
    ok: true,
    linkSlug: "lingua",
    invite: { code: "inv", slug: "lingua", name: "Lingua", admins: [] },
    users: [
      { ...me, teaching: [], studying: [] },
      { handle: "omar-2", displayName: "Omar", created: 1, linkKey: "amber-river-lamp-42", teaching: [], studying: [{ title: "Beginner Arabic" }] },
    ],
    courses: [{
      id: "c1", title: "Beginner Arabic", language: "ar-PS", teachers: [], students: ["omar-2"],
      decks: ["u1", "d1"], path: ["u1"], pathLive: { u1: 1 }, code: "KITAB-42", teacherCode: "QALAM-17",
    }],
    decks: [
      { id: "u1", owner: "t", title: "Greetings", lang: "ar-PS", unit: true, courses: [{ courseId: "c1" }], cardIds: ["a", "b"], cardCount: 2, ownerName: "T", courseTitles: ["Beginner Arabic"] },
      { id: "d1", owner: "t", title: "Numbers", lang: "ar-PS", courses: [{ courseId: "c1" }], cardIds: ["c"], cardCount: 1, ownerName: "T", courseTitles: ["Beginner Arabic"] },
    ],
    flags: [],
  };
  const host = document.createElement("div");
  document.body.appendChild(host);
  const r = createRoot(host);
  r.render(React.createElement(AdminSpace, { account: me, languages: LANGUAGES, onClose: () => {} }));
  await sleep(800);
  click([...host.querySelectorAll(".at-deckcard")].find((t) => /Beginner Arabic/.test(t.textContent || "")) || null);
  await sleep(400);
  const scr = () => [...document.querySelectorAll(".at-screen.cardform")].pop() || document.body;
  const bar = ((scr().querySelector(".at-screenhead h2") || {}).textContent || "").trim();
  const line = [...scr().querySelectorAll('[data-el="course-head"] .at-formline')].map((l) => (l.textContent || "").trim()).join(" · ");
  const tabNames = [...scr().querySelectorAll('[role="tab"]')].map((t) => (t.textContent || "").trim());
  check("a course in Admin has its name in the bar, Teaching's line under it, and Modules, People and Exercises",
    bar === "Beginner Arabic" && line === "Palestinian Arabic · 1 student · 2 modules" &&
      tabNames.join() === "Modules,People,Exercises",
    `${bar} · ${line} · ${tabNames.join()}`);
  const mods = scr().querySelector('[data-el="course-modules"]');
  check("and its Modules tab lists the unit, then the deck, with nothing to add",
    !!mods && /1 · Greetings/.test(mods.textContent || "") && /Open to students · 2 cards/.test(mods.textContent || "") &&
      /Numbers/.test(mods.textContent || "") && !/Add a unit|Add a deck/.test(mods.textContent || ""),
    mods ? (mods.textContent || "").slice(0, 160) : "(no modules)");
  click([...scr().querySelectorAll('[role="tab"]')].find((t) => /People/.test(t.textContent || "")) || null);
  await sleep(300);
  const ppl = scr().textContent || "";
  check("its People tab starts with both codes, before the people",
    ppl.indexOf("KITAB-42") > -1 && ppl.indexOf("QALAM-17") > -1 && ppl.indexOf("QALAM-17") < ppl.indexOf("Who is in it"),
    ppl.slice(0, 200));
  const fold = [...scr().querySelectorAll('[data-el="person-fold"] [aria-expanded]')][0];
  if (fold && fold.getAttribute("aria-expanded") !== "true") click(fold);
  await sleep(200);
  check("and a person opens to their private sign-in link and New sign-in key",
    /Private sign-in link for Omar/.test(scr().textContent || "") && (scr().textContent || "").includes("/lingua#key=amber-river-lamp-42") &&
      [...scr().querySelectorAll("button")].some((b) => (b.textContent || "").trim() === "New sign-in key"),
    (scr().textContent || "").slice(0, 240));
  click([...scr().querySelectorAll('[role="tab"]')].find((t) => /Exercises/.test(t.textContent || "")) || null);
  await sleep(400);
  check("its Exercises tab is Teaching's choice of what students are asked",
    /With translation/.test(scr().textContent || "") && /No translation/.test(scr().textContent || ""),
    (scr().textContent || "").slice(0, 200));
  r.unmount();
  host.remove();
  adminOverviewReply = null;
  check("nothing went wrong on a course in Admin", errors.length === adminBefore, errors.slice(adminBefore).join("\n"));
}

report();
console.log("\nrequests:", calls.join("\n          "));
exitWhenWritten(results.some((r) => r.startsWith("FAIL")) ? 1 : 0);
