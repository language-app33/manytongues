/** @import { Card, Course, Module, User } from "../../src/types.ts" */
/**
 * The document store, as store.js hands it over. Named rather than repeated
 * at every helper below.
 * @typedef {ReturnType<typeof getStore>} Store
 */
import { getStore, dataRoot } from "../store.js";
import { readNightlyStatus } from "../nightly.js";
import { dropReminder, moveReminder, publicKey, reminderFrom, reminderOf, saveReminder } from "../reminders.js";
import {
  forgetSyncDoc, moveSyncDoc, readSyncDoc, readSyncAudio, recordingIdsOf, syncSize, mergeSyncDoc, writeSyncAudioIfAbsent,
  MAX_BYTES as SYNC_MAX_BYTES,
} from "./sync.js";
import { didWork, hasWorked, MAX_WRONG_ADMIN, mayAgain, mustWait, wasWrong } from "../limits.js";
import { noteAdmin, noteContentReport, noteManyMails, noteSignup } from "../alerts.js";
import { firstOver, isFirst, noteFirst } from "../first-teachers.js";
import { addressOf, changeMail, codeMail, CODES_AN_HOUR, codesKey, mailKey, mailReady, MANY_A_DAY, noAccountMail, sendMail, signupOpen, STRANGERS_A_DAY, tryCode, withCode } from "../email.js";
import { createHash, createHmac, randomBytes } from "node:crypto";
import { AsyncLocalStorage } from "node:async_hooks";
/* The one list of grammatical fields a card may carry, shared with the app so
   that adding an axis to a language does not silently drop it here. */
import { answerFields, grammarFields } from "../../src/languages.ts";
import { answersOf } from "../../src/answers.ts";
import { cardRef, droppedIn, fillNames, fillsOf, isSentence, MAX_FILLS, renamedIn, slotName, slotsOf } from "../../src/variables.ts";
import { isDialog, isText, linesOf, pickedFrom, pickedLine, TEXT } from "../../src/dialogs.ts";
/* Which member of a scene's cast each blank of a turn plays — see cast.ts. */
import { cleanRoles, memberName } from "../../src/cast.ts";
import { formsOf } from "../../src/cards.ts";
/* And which tenses a sentence's blanks ask their verbs for, read the one
   way the app reads it. */
import { NO_PARTNER, setColumnSwitches, slotLinks, slotRows } from "../../src/verbs.ts";
import { foldTwinPronouns } from "../../src/pronoun-twins.ts";

/* Every optional column, always (0.851): the server keeps every cell a
   teacher wrote, whatever any space has switched on. See
   setColumnSwitches in src/verbs.ts. */
setColumnSwitches("all");
import { holedParts, isSentenceKey, reviewOf } from "../../src/review.ts";
/* A number system and a time system are read at this boundary the way an
   answer is: hand-written, total, and silent about why. See
   src/numbers/schema.ts, and DECISIONS.md on why not a schema library. */
import { clipsOfSystem, emptyNumberSystem, readNumberSystem, readTimeSystem } from "../../src/numbers/schema.ts";
import { composerFor, timeComposerFor } from "../../src/numbers/index.ts";
import { rangeChecks } from "../../src/numbers/range.ts";
import { partsNow } from "../../src/numbers/types.ts";
import { migrateCards } from "../../src/numbers/migrate.ts";
import { liftSubtypeTagsIn } from "../../src/subtype-tags.ts";
import { tickCapitals } from "../../src/capitals.ts";
import { storedDescription, takesDescription } from "../../src/description.ts";
/* A course's path (0.613): every rule of it is in path.ts, read here the
   way the app reads it. */
import { isLiveIn } from "../../src/path.ts";
/* Personal sets (0.629): the one reader of what a teacher saves. */
import { readSet } from "../../src/sets.ts";
/* Who speaks on a space's recordings, and with which accent (0.912). */
import { withTake } from "../../src/record-on.ts";
import { slotsOfCard } from "../../src/recorded.ts";
import { PAIR_SIDES, isPairCard, wordClipsIn, wordClipsOf, wordKey, wordsOfPair } from "../../src/people.ts";
import { isOpen, isSound, isToken, linkForTeacher, linkKey, linksKey, newLink, takeKey, withWaiting, wordsFor } from "../recording-links.js";
import { NAME_MAX, NO_VOICES, changed as changedVoices, clipsIn, hearInto, readVoices, withSaidNames } from "../../src/speakers.ts";
import { MAX_SIDE, pictureSize } from "../../src/picture-size.ts";

/* Locking a deck is set aside for now: a locked deck's flag is kept, but
   nothing is refused because of it. Turn back on to bring locks back. */
const MODULE_LOCKS = false;

/*
 * Courses, decks and the people who use them.
 *
 * Identity:
 *   handle       sara-4f2a   public, permanent, what rosters point at
 *   displayName  Sara        public, editable, cosmetic
 *   sign-in key  five words  secret, and the only credential there is
 *
 * The key signs you in on any device and is what your devices share. Only
 * its digest is stored, so it can't be read back — but an admin can issue
 * a replacement against a handle, which is the whole reason identity is
 * kept here rather than derived on the device.
 *
 * Roles are not properties of a person. Admin is a flag; teaching and
 * studying are memberships of a course. The same person can teach one
 * course and study another.
 */

const STORE = "arabic-courses";
const MAX_CLIP_BYTES = 1024 * 1024;
/* A text's song (0.843), stored as a recording is but asked for by name:
   an MP3 or M4A of up to 8 MiB is 11,184,811 characters of base64, and the
   whole request must stay under the 12 MiB the server reads. Recordings
   keep their own, smaller limit; this one applies only when the request
   says it is a song. */
const MAX_SONG_CHARS = 11_300_000;
/* An image, as the data URL the editor sends. The editor shrinks a photo
   to a long side of 1024 pixels before it leaves the device, which puts an
   ordinary one at a few hundred kilobytes; this leaves room for a detailed
   one and refuses a camera original sent whole. */
const MAX_IMAGE_BYTES = 1536 * 1024;
/* The only kinds of picture kept: what every browser draws. Checked on the
   data URL's own header, so an image key cannot be used to park anything
   else on the server. */
/**
 * Why a picture can't be kept, or "" when it can (0.962; the owner's 39a).
 * @param {string} data  Its data URL. @param {number} most  In characters.
 */
function pictureProblem(data, most) {
  if (!IMAGE_DATA.test(data)) return "bad-image";
  if (data.length > most) return "image-heavy";
  const size = pictureSize(Buffer.from(data.slice(data.indexOf(",") + 1), "base64"));
  return !size ? "bad-image" : Math.max(size.w, size.h) > MAX_SIDE ? "image-large" : "";
}
const IMAGE_DATA = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;

const WORDS = [
  "amber", "cedar", "harbour", "lantern", "meadow", "quartz", "raven", "saffron",
  "thistle", "velvet", "willow", "cobalt", "ember", "fjord", "gable", "indigo",
  "juniper", "kestrel", "larch", "mistral", "nimbus", "opal", "pewter", "rowan",
  "sorrel", "tamarind", "umber", "verbena", "yarrow", "zephyr",
];

/** @type {(s: unknown) => string} */
const sha = (s) => createHash("sha256").update(String(s)).digest("hex");

/* Errors that mean the data directory is missing, read-only or full,
   rather than anything about the request: on a host where the volume was
   never mounted, this is what every call fails with. */
const STORAGE_ERRORS = new Set(["EACCES", "EROFS", "ENOSPC", "ENOTDIR", "EPERM", "EDQUOT"]);

/**
 * @param {unknown} body
 * @param {number} [status]
 * @param {Record<string, string>} [headers] laid over the defaults
 */
function json(body, status = 200, headers = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store", ...headers },
  });
}

/* A recording or a picture is addressed by the hash of its own bytes, so
   what one hash answers never changes. Private, because the request is
   signed in with x-key and a shared cache must not keep it (0.580). */
const FOREVER = { "cache-control": "private, max-age=31536000, immutable" };

/**
 * A list a screen asks for again and again (0.580, audit finding 17): the
 * same answer as json(), with an ETag, and a bare 304 when the device
 * already holds exactly this.
 * @param {Request} req
 * @param {unknown} body
 */
function jsonTagged(req, body) {
  const text = JSON.stringify(body);
  const etag = `"${sha(text).slice(0, 32)}"`;
  if (req.headers.get("if-none-match") === etag) {
    return new Response(null, { status: 304, headers: { etag, "cache-control": "no-store" } });
  }
  return new Response(text, {
    status: 200,
    headers: { "content-type": "application/json", "cache-control": "no-store", etag },
  });
}

/* Four words. Roughly 24 bits per word from a 30-word list is thin, so the
   words carry a numeric tail as well. */
function makeKey() {
  const pick = () => WORDS[randomBytes(1)[0] % WORDS.length];
  /* Eight digits at the end since 0.931, four before: enough that trying
     them is hopeless however many accounts there are. */
  return `${pick()}-${pick()}-${pick()}-${pick()}-${randomBytes(4).toString("hex")}`;
}

function makeCode() {
  const pick = () => WORDS[randomBytes(1)[0] % WORDS.length];
  /* Three words since 0.931; the older codes, of two, go on working. With
     many spaces there are many codes to hit upon, and a wrong guess is only
     slowed down (limits.js), never impossible. */
  return `${pick()}-${pick()}-${pick()}-${randomBytes(2).toString("hex")}`;
}

/* A course's teacher code gives authority over its material and is rarely
   typed, so it is two words longer. Shorter ones already given out go on
   working. */
function makeTeacherCode() {
  const pick = () => WORDS[randomBytes(1)[0] % WORDS.length];
  return `${pick()}-${pick()}-${makeCode()}`;
}

/**
 * Whether a recording or picture is the file its name says: the name is the
 * SHA-256 of the file's own bytes, worked out by the app before it sends.
 * @param {string} data  A data URL. @param {string} hash
 */
function isNamedRight(data, hash) {
  const at = data.indexOf(";base64,");
  return data.startsWith("data:") && at > 0
    && createHash("sha256").update(Buffer.from(data.slice(at + 8), "base64")).digest("hex") === hash;
}

/* Characters nobody can see: controls, marks that only turn the writing
   round, and the blanks some scripts have. The joiners are kept, as Persian
   and emoji are written with them. */
const UNSEEN = /(?!\u200c|\u200d|[\u{e0020}-\u{e007f}])[\p{Cc}\p{Cf}\p{Cs}]|[\u115f\u1160\u2800\u3164\uffa0]/gu;
/**
 * A name as it is kept: one that can be seen, or "" (0.962; audit 13, 40a).
 * @param {unknown} raw @param {number} most
 */
export function seenName(raw, most) {
  const name = String(raw || "").replace(/\s+/g, " ").replace(UNSEEN, "").trim().slice(0, most).replace(/[\ud800-\udbff]$/, "").trim();
  return /[^\p{Cf}\p{M}\s]/u.test(name) ? name : "";
}

/* A handle is chosen once from the display name and never changes, because
   rosters and memberships point at it. */
/**
 * @param {string} displayName
 * @param {string[]} taken
 */
function makeHandle(displayName, taken) {
  const base =
    String(displayName || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 20) || "user";
  for (let i = 0; i < 40; i++) {
    const handle = `${base}-${randomBytes(2).toString("hex")}`;
    if (!taken.includes(handle)) return handle;
  }
  return `${base}-${randomBytes(4).toString("hex")}`;
}

/*
 * The fields a card carried before 0.138, cleared when one is saved.
 *
 * A card was its own first form: the word, its recordings and its grammar
 * sat on the card, and its other forms in `subs` beside it. One `forms`
 * list replaced both, and a save that spread the stored record under the
 * new fields left the old ones standing — so every card written before
 * that release kept a second, stale copy of its word for ever, sent it to
 * every reader, and offered any of them the wrong half to read.
 *
 * Written out rather than derived, because the list is closed and short:
 * these are the fields that stopped belonging to a card, and a field that
 * stops belonging to one in future belongs here beside them. Every one of
 * them now lives on a form — see the `forms` whitelist in save-card.
 */
/*
 * Every recording a card refers to.
 *
 * Its forms' and its conversation's alike. A line of a scene is drilled in
 * its own right and carries recordings of its own — the whitelist stores
 * them — and the two places that had to know what a card's recordings are
 * walked the forms alone: a backup of a course with a conversation in it
 * came out without a word of the conversation audible, and clearing a card
 * left its lines' recordings on the disk with nothing pointing at them.
 * One answer, read by both.
 */
/** A text's song, as the list of its one hash (0.843). @param {Record<string, any>} card */
const songsOfOne = (card) =>
  card && card.song && Array.isArray(card.song.clips) ? card.song.clips.filter((/** @type {unknown} */ h) => typeof h === "string") : [];
/** @param {Record<string, any>} card */
const clipsOfOne = (card) => [
  ...formsOf(card).flatMap((/** @type {Record<string, any>} */ f) => [
    ...(f.clips || []),
    ...(f.slowClips || []),
    ...wordClipsIn(f),
    /* And whatever its accepted answers hold. A recording belongs to the
       answer it is of, and the form's two lists are written from those —
       so in an ordinary card these add nothing. They are read anyway,
       because "what is this card still pointing at" is the question that
       decides whether a blob is deleted, and answering it off a derived
       field means a card written by anything but this app's own packer
       loses its audio. */
    ...(Array.isArray(f.answers) ? f.answers : []).flatMap(
      (/** @type {Record<string, any>} */ a) => [...(a.clips || []), ...(a.slowClips || [])],
    ),
  ]),
  ...(((card && card.lines) || [])).flatMap((/** @type {Record<string, any>} */ ln) => [
    ...(ln.clips || []),
    ...(ln.slowClips || []),
  ]),
  /* And a text's song (0.843), which is stored as a recording is: backups,
     exports, "what is missing" and clearing then carry it as one. */
  ...songsOfOne(card),
];
/* And the ones its unpublished changes hold, which are as much the card's
   as the published version's: a recording made while editing a published
   card is uploaded as it is made, and a backup or a clear that read only
   what students have would lose it, or leave it on the disk. */
/** @param {Record<string, any>} card */
const clipsOfCard = (card) => [
  ...clipsOfOne(card),
  ...(card && card.pending ? clipsOfOne(withVersion(card, card.pending.card)) : []),
];
/* The songs among them (0.843), published or waiting to be: a backup or an
   export takes each in a chunk of its own, since one is megabytes. */
/** @param {Record<string, any>} card */
const songsOfCard = (card) => [
  ...songsOfOne(card),
  ...(card && card.pending ? songsOfOne(withVersion(card, card.pending.card)) : []),
];
/*
 * A text's song as stored (0.843): one hash, a name on one line of at most
 * eighty characters, and its length in seconds, a tenth at a time, from one
 * to an hour. Anything else is no song at all.
 */
/** @param {unknown} song */
const songKept = (song) => {
  if (!song || typeof song !== "object") return undefined;
  const s = /** @type {Record<string, any>} */ (song);
  const [hash] = clipList(s.clips);
  const secs = typeof s.secs === "number" && Number.isFinite(s.secs) ? s.secs : NaN;
  if (!hash || !(secs > 0)) return undefined;
  const name = (typeof s.name === "string" ? s.name : "").replace(/\s+/g, " ").trim().slice(0, 80).trim() || "Song";
  return { clips: [hash], name, secs: Math.min(3600, Math.max(1, Math.round(secs * 10) / 10)) };
};

/*
 * Which of these recordings the server does not hold.
 *
 * A card can name a recording that never reached the server: an upload cut
 * off by a weak connection, cards brought in from a file exported without
 * its recordings, or a recording lost to an older backup being restored.
 * A learner's device could only find that out by failing to download it,
 * and then said "everything was already on this device"; a teacher never
 * found out at all. So the server says, and both sides read the answer.
 *
 * A recording never changes once written, so one found here is remembered
 * for the life of the process and not looked for again; one that is not
 * here is looked for every time, because it may arrive at any moment.
 * Clearing data forgets what it deletes — see admin-clear.
 */
const CLIPS_HERE = new Set();
/* And the same for pictures, which are stored the same way. */
const IMAGES_HERE = new Set();
/**
 * @param {any} store
 * @param {Iterable<string>} hashes
 * @param {"clip" | "image"} [kind]
 * @returns {Promise<string[]>}
 */
async function clipsMissing(store, hashes, kind = "clip") {
  const known = kind === "image" ? IMAGES_HERE : CLIPS_HERE;
  const keyOf = (/** @type {string} */ h) => (kind === "image" ? K.image(h) : K.clip(h));
  const asked = [...new Set(hashes)].filter((h) => typeof h === "string" && /^[a-f0-9]{64}$/.test(h) && !known.has(h));
  const missing = /** @type {string[]} */ ([]);
  for (let i = 0; i < asked.length; i += 50) {
    await Promise.all(asked.slice(i, i + 50).map(async (h) => {
      /* The directory store answers without reading the file; any other
         store is asked for the document itself. */
      const here = typeof store.has === "function" ? await store.has(keyOf(h)) : !!(await store.get(keyOf(h), { type: "text" }));
      if (here) known.add(h);
      else missing.push(h);
    }));
  }
  return missing.sort();
}

/*
 * The recordings named on one form, narrowed to names a recording can have.
 *
 * A clip is stored under the hash of its own bytes and is fetched by that
 * hash — sixty-four hex characters, which `put-clip` and `get-clip` both
 * insist on. What was kept on a card was whatever arrived: any type, any
 * length, twelve per form across sixty-five forms. Nothing could ever be
 * fetched by one of those names, so keeping them bought nothing and cost a
 * card a client could make arbitrarily large, which every student then
 * downloads.
 *
 * Dropped rather than refused, like every other narrowing here: a card
 * with an unfetchable name on it is saved without it, and the answer says
 * what was trimmed.
 */
/** @param {unknown} list */
const clipList = (list) =>
  (Array.isArray(list) ? list : [])
    .filter((/** @type {unknown} */ h) => typeof h === "string" && /^[a-f0-9]{64}$/.test(h))
    .slice(0, 12);

/* Who is speaking on each recording of a form, by its hash (0.629): kept
   only for recordings the form has, each name trimmed and at most forty
   characters, an empty one dropped. Absent rather than empty on a form
   with none, which is every form written before it. */
/** @param {unknown} raw @param {string[]} heard */
const voiceMap = (raw, heard) => {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  /** @type {Record<string, string>} */
  const out = {};
  for (const h of heard) {
    const v = /** @type {Record<string, unknown>} */ (raw)[h];
    const name = typeof v === "string" ? v.trim().slice(0, 40) : "";
    if (name) out[h] = name;
  }
  return Object.keys(out).length ? { voices: out } : null;
};

/* The images on one form, narrowed the way its recordings are — names an
   image can have, and a handful of them: a picture is there to say what
   the word means, and four is already a gallery. */
const MAX_IMAGES = 4;
/** @param {unknown} list */
const imageList = (list) => [
  ...new Set(
    (Array.isArray(list) ? list : [])
      .filter((/** @type {unknown} */ h) => typeof h === "string" && /^[a-f0-9]{64}$/.test(h)),
  ),
].slice(0, MAX_IMAGES);

/** Every image a card points at — what backup, restore and clearing read. */
/** @param {Record<string, any>} card */
const imagesOfCard = (card) =>
  [card, ...(card && card.pending ? [withVersion(card, card.pending.card)] : [])].flatMap((one) =>
    formsOf(one).flatMap((/** @type {Record<string, any>} */ f) => (Array.isArray(f.images) ? f.images : [])),
  );

const RETIRED_CARD_FIELDS = Object.fromEntries(
  [
    "ar", "en", "lat", "clips", "slowClips", "voices", "answers", "subs", "ask", "lend",
    "row", "col", "of",
    /* Whatever grammatical values the languages declare, which were the
       card's when the card was a form. */
    ...grammarFields(),
  ].map((field) => [field, undefined]),
);

/* ------------------------------------------------------------------
   A card's status, and its two versions

   A card is a Draft, Ready for review, or Published, and only a published
   card reaches a student. A card saved before statuses existed carries
   none and is published, which is what it was.

   Changing a published card does not change what students have. What the
   card screen saves goes into `pending` — the card's unpublished changes,
   with a status of their own (Draft or Ready for review) — and students
   keep the published card until somebody publishes the changes. A card
   that has never been published has no second version: the card is the
   draft.

   What a version holds is what a teacher writes about the word itself:
   its words, forms, tables, blanks, recordings, examples, note and turns.
   What it does not hold is its decks, its ID and its tags, which other
   cards depend on, so they are one answer for both versions and apply at
   once. See DECISIONS.md.
   ------------------------------------------------------------------ */

/** The fields a version holds. Everything else on a card is shared. */
const VERSIONED_KEYS = [
  "name", "category", "person", "enIs", "enAsk", "clue", "saidTo", "examples", "tenseExamples", "capitals",
  "splitFrom", "together", "note", "sentence", "drill", "forms", "uses",
  "speakers", "you", "sceneKind", "lines",
  /* A text's song (0.843): a version's, so students get it on Publish. */
  "song",
  /* Whether the card is one of the words the endings are practised on
     (0.851): a version's, like the rest of what the card says. */
  "withEndings",
];
/** The header: shared by both versions, applied at once. Decks are the
    third, and live in the decks rather than on the card. */
const HEADER_KEYS = ["fills", "ref"];
const CARD_STATUSES = ["draft", "review", "published"];

/** Whether students get this card. No status is published: every card
    saved before there were statuses. */
/** @param {Record<string, any> | null | undefined} card */
function isPublished(card) {
  return !!card && (!card.status || card.status === "published");
}

/** A card's version, as a record of exactly the versioned fields, null
    standing for absent so that applying it takes a field away too. */
/** @param {Record<string, any>} card */
function versionOf(card) {
  /** @type {Record<string, any>} */
  const out = {};
  for (const k of VERSIONED_KEYS) out[k] = card[k] === undefined ? null : card[k];
  return out;
}

/** The card with a version laid over it. */
/**
 * @param {Record<string, any>} card
 * @param {Record<string, any>} version
 */
function withVersion(card, version) {
  /** @type {Record<string, any>} */
  const out = { ...card };
  for (const k of VERSIONED_KEYS) {
    if (!(k in version)) continue;
    const v = version[k];
    if (v === null || v === undefined) delete out[k];
    else out[k] = v;
  }
  return out;
}

/**
 * @param {Record<string, any>} a
 * @param {Record<string, any>} b
 */
function sameVersion(a, b) {
  return JSON.stringify(versionOf(a)) === JSON.stringify(versionOf(b));
}

/** The version a teacher works on: the unpublished changes where there
    are any, and otherwise the card. Without `pending`, which is the
    stored shape of what this has already applied. */
/** @param {Record<string, any>} card */
function workingOf(card) {
  const { pending, ...rest } = card;
  return pending ? withVersion(rest, pending.card || {}) : rest;
}

/** A card as a teacher's screens see it: the version they work on, its
    status, and the status of its changes where it has any. */
/** @param {Record<string, any>} card */
function teacherView(card) {
  const { pending } = card;
  return {
    ...workingOf(card),
    status: isPublished(card) ? "published" : card.status,
    ...(pending ? { changes: pending.status || "draft", changed: pending.updated || 0 } : {}),
  };
}

/** A card as it goes to a student: what is published, and nothing about
    what is not. */
/** @param {Record<string, any>} card */
function studentView(card) {
  const { pending: _pending, ...rest } = card;
  return rest;
}

/** What a student's device compares to know whether a card changed. */
/** @param {Record<string, any>} card */
function seenByStudents(card) {
  if (!isPublished(card)) return "";
  return JSON.stringify([versionOf(card), HEADER_KEYS.map((k) => card[k] === undefined ? null : card[k])]);
}

/* Left to infer rather than declared as a record of string-makers: the
   keys here are fixed and known, and saying otherwise made `K.course`
   something that might not exist. */
const K = {
  /** @param {string} h */
  user: (h) => `user:${h}`,
  /** @param {string} h */
  ownCards: (h) => `owncards:${h}`,
  /** @param {string} hash */
  keyOf: (hash) => `key:${hash}`,
  /** @param {string} id */
  course: (id) => `course:${id}`,
  /** @param {string} id */
  deck: (id) => `deck:${id}`,
  /** @param {string} id */
  cards: (id) => `cards:${id}`,          // legacy: cards stored per deck
  /** @param {string} id */
  card: (id) => `card:${id}`,
  /** @param {string} owner */
  myCards: (owner) => `mycards:${owner}`,
  /**
   * How many times this person's values have changed — the cards that fill
   * a variable. They belong to no deck, so nothing else moves when one is
   * written, and a student's device compares deck versions to decide
   * whether to fetch. Without this a name added today would reach nobody
   * until something unrelated changed.
   * @param {string} owner
   */
  fillsRev: (owner) => `fillsrev:${owner}`,
  /**
   * Whether this person's cards have had their subtype-named custom tags
   * folded into their subtype — see liftTags. A stamp, like `seeded` on a
   * person's systems, because the pass reads their whole collection and
   * every student's poll would otherwise ask it again.
   * @param {string} owner
   */
  tagLift: (owner) => `taglift:${owner}`,
  /** @param {string} c */
  code: (c) => `code:${String(c).toLowerCase()}`,
  /**
   * A teacher's numbers, and their clock.
   *
   * One of each per teacher per language, because the words a language
   * builds its numbers out of are a fact about the language and not about
   * one deck — the same reason the Numbers screen stopped living on a
   * deck in 0.153. They belong to no deck at all, like the cards that
   * fill a blank, which is why their revisions have to be folded into the
   * material version by hand: nothing else moves when one is written.
   * @param {string} id
   */
  numSys: (id) => `numsys:${id}`,
  /** @param {string} id */
  timeSys: (id) => `timesys:${id}`,
  /**
   * The version of a number or time system its teacher last signed off,
   * kept whole. It was what students were sent while later edits waited;
   * since a save signs itself, students are sent the saved system and
   * this is only written, for a build that still reads it. See
   * save-system and my-material.
   * @param {string} id
   */
  sysSigned: (id) => `syssigned:${id}`,
  /**
   * Which system is which, for one teacher: kind, then language, then id.
   * A map rather than a list because every lookup here is by the pair.
   * @param {string} owner
   */
  mySystems: (owner) => `mysystems:${owner}`,
  /** @param {string} h */
  clip: (h) => `clip:${h}`,
  /** @param {string} h */
  image: (h) => `image:${h}`,
  /** @param {string} id */
  flag: (id) => `flag:${id}`,
  /** Feedback about the app (0.552), read by the App admin alone. */
  /** @param {string} id */
  feedback: (id) => `feedback:${id}`,
  /** A screenshot sent with a report or feedback (0.838): its record's id, then which. */
  /** @param {string} id @param {number} n */
  shot: (id, n) => `shot:${id}-${n}`,
  /** @param {string} what */
  index: (what) => `index:${what}`,
  /** A space (on screen) — an org (in code). See docs/PLAN-spaces.md. */
  /** @param {string} id */
  org: (id) => `org:${id}`,
  /** An address, to the org it belongs to. Kept for ever (8b). */
  /** @param {string} name */
  slug: (name) => `slug:${name}`,
  /** An org's Former members list (0.544). */
  /** @param {string} org */
  former: (org) => `former:${org}`,
  /** A deleted account's name, kept for what it made (0.544). */
  /** @param {string} handle */
  gone: (handle) => `gone:${handle}`,
};

/*
 * Reported problems.
 *
 * A learner who hits a bad question says so from the answer screen, and
 * the report has to reach somebody who can change the card — which the
 * learner's own document never does, since the server cannot read it. So a
 * flag is its own small record here: what was wrong, on which question, by
 * whom, and when.
 *
 * The kinds are the four the app offers — "easy" only arrives when the
 * learner wrote something with it — listed here as well because a
 * kind the app never sends is a kind nothing can read, and an open field
 * would fill the admin screen with whatever anyone posted.
 */
const FLAG_KINDS = ["strict", "data", "easy", "other"];
/* "content" (0.934): something in the app that should not be there. */
/**
 * Reports one person may send in a day, about cards and to the App admin
 * together (0.962; the owner's 35a). Only the newest MAX_FLAGS of each are
 * kept for everybody, so one person must not be able to push the rest out.
 */
const REPORTS_A_DAY = 50;
/** @param {string} handle */
const mayReport = (handle) => mayAgain(`report:${handle}`, REPORTS_A_DAY, 24 * 60 * 60 * 1000);
const FEEDBACK_KINDS = ["broken", "idea", "content"];
const FLAG_NOTE_MAX = 500;

/*
 * How the flagged question had gone for the learner who flagged it.
 *
 * Listed here for the same reason the kinds are: this is read on an admin
 * screen and copied into an export, and a word the app never sends is a
 * word nothing at the other end can act on. Anything else is stored as
 * empty, which reads as "not recorded" — which is also what every report
 * sent before this existed says.
 */
const FLAG_VERDICTS = ["right", "near", "wrong", "shown", "skipped", "unanswered"];

/* Enough to keep every flag a real site accumulates between one look and
   the next, and a ceiling so a stuck client cannot fill the disk. The
   oldest go first, which is also the order they stop being worth reading
   in. */
const MAX_FLAGS = 500;

/*
 * Screenshots on a report or on feedback (0.838; the owner's answers 1a to
 * 7a). Up to three, each its own record beside the report rather than in
 * it, so the list of reports stays as quick to read as it was and the
 * pictures are fetched one at a time by whoever opens them. They are kept
 * exactly as long as the report: every path that removes a report removes
 * them (forgetShots), because a screenshot can show private things.
 *
 * Not in a backup: RESTORABLE does not list them, and a restored report
 * simply shows no pictures.
 */
const MAX_SHOTS = 3;

/**
 * The screenshots a request carries, checked: a picture's data URL each,
 * no larger than a card's picture may be. What is wrong, when any is not.
 * @param {unknown} raw @returns {string[] | string}
 */
function shotsFrom(raw) {
  if (raw == null) return [];
  if (!Array.isArray(raw) || raw.length > MAX_SHOTS) return "bad-shot";
  const out = [];
  for (const x of raw) {
    const data = String(x || "");
    const wrong = pictureProblem(data, MAX_IMAGE_BYTES * 1.4);
    if (wrong) return wrong;
    out.push(data);
  }
  return out;
}

/** @param {Store} store @param {string} id @param {string[]} shots */
async function keepShots(store, id, shots) {
  for (let n = 0; n < shots.length; n++) await store.set(K.shot(id, n), shots[n]);
}

/** Every screenshot a report may have had, gone with it. @param {Store} store @param {string} id */
async function forgetShots(store, id) {
  for (let n = 0; n < MAX_SHOTS; n++) await store.delete(K.shot(id, n)).catch(() => {});
}

/*
 * What the app says about where a report came from (0.838; the owner's
 * answers 9a to 14a): the phone and the time there, the screens just
 * before, the app's own hidden errors, whether their work was saved, the
 * settings that change what is shown, and how the card had gone for them.
 * Written by the app as plain lines, so each is kept as text under a fixed
 * name and read only in the copied text and by the App admin (15a).
 */
const DETAIL_KEYS = ["phone", "local", "steps", "errors", "saved", "settings", "history"];

/** @param {unknown} raw @returns {Record<string, string> | null} */
function detailsFrom(raw) {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  /** @type {Record<string, string>} */
  const out = {};
  for (const k of DETAIL_KEYS) {
    const v = /** @type {Record<string, unknown>} */ (raw)[k];
    const said = String(v == null ? "" : v).slice(0, 2000).trim();
    if (said) out[k] = said;
  }
  return Object.keys(out).length ? out : null;
}

/* The most fingerprints a card keeps on either list. Past the most any
   frame may be approved at, with room for the ones it has stopped making;
   see review-card. */
const MAX_REVIEWED = 3000;

/*
 * The card a report is about, named the way this server names cards.
 *
 * Course material reaches a device as an item whose id is the card's id
 * with "srv" in front of it, and for one release the app reported that id
 * rather than the card's own. Every report made in that window points at a
 * card that cannot be found — which read on screen as "the learner's own
 * card", about material the learner did not make and cannot change.
 *
 * Taken off here as well as fixed in the app, because the reports already
 * stored are the ones worth reading. Safe to strip unconditionally: a card
 * id made here is "k" and twelve hex digits, so none of them begins with
 * these three letters.
 */
/** @type {(id: unknown) => string} */
const cardIdOf = (id) => String(id || "").replace(/^srv/, "");

/* Strong reads come from the origin, eventual ones from the edge. Anything
   that reads in order to write back must be strong, and so must anything a
   teacher looks at straight after saving. A student's view of course
   material can be a minute behind without anyone noticing, so those paths
   pass EVENTUAL. */
const EVENTUAL = { consistency: "eventual" };

/**
 * Whatever was stored under the key, or null. `any` on purpose: every key
 * holds a different record and each caller below knows which — a union of
 * all of them would be one type nobody could read.
 * @param {Store} store
 * @param {string} key
 * @param {{ consistency?: string }} [opts]
 * @returns {Promise<any>}
 */
async function readJson(store, key, opts = {}) {
  /*
   * A read that failed is not a record that is absent, and this used to
   * answer both with null.
   *
   * Every list on this endpoint filters out the nulls and answers `ok`, so
   * one unreadable course, deck or card came back as a complete answer
   * with that record missing — and on the student's device a course card
   * missing from the answer is a card the teacher withdrew: deleted, and
   * marked deleted so the next sync removes it from their other devices
   * too. A disk hiccup was enough to destroy a learner's progress on a
   * whole deck, everywhere, with nothing reported.
   *
   * So only a record that genuinely is not there reads as null. Anything
   * else throws, and the handler's own catch turns it into a 500 the
   * client already knows how to treat as "try again" rather than as
   * "gone".
   */
  const raw = await store.get(key, { type: "text", consistency: opts.consistency || "strong" });
  /* Only "not there" is absent (0.767; audit 0.601 #13, 0.759 #56). A file
     of no length is a damaged record, not a missing one: read as absent, a
     deck vanished from a student's material and an emptied list of courses
     was written over with the one course made next. */
  if (raw === null || raw === undefined) return null;
  try {
    const rec = JSON.parse(raw);
    noteWhere(key, rec);
    return rec;
  } catch (e) {
    throw Object.assign(new Error(`unreadable record: ${key}`), { unreadable: true });
  }
}
/** @type {(store: Store, key: string, value: unknown) => Promise<any>} */
const writeJson = async (store, key, value) => {
  const done = await store.set(key, JSON.stringify(value));
  noteWhere(key, value);
  await notePersonal(store, key, value);
  return done;
};

/*
 * A record read, changed, and written back — without another request's
 * change going missing in between.
 *
 * Every list on this endpoint was read, changed in memory and written
 * whole: which cards a deck holds, which cards a teacher owns. Two saves
 * in flight at once — two tabs, two co-teachers, a queued draft draining
 * while somebody is typing — both read the list as it was and the second
 * wrote its copy over the first, so a card was silently dropped from a
 * deck, or from the owner's own list, where nothing afterwards would look
 * for it. The lock inside the store serialises the write and not the read
 * before it, so it cannot see this.
 *
 * So the write says which version it is replacing and is refused if that
 * is no longer the one on disk, and a refusal reads again and redoes the
 * change against what is there now. The change has to be a function of the
 * record for that to be safe, which is what this asks for.
 *
 * `change` returning null means there is nothing to write, and the record
 * is left exactly as it stands.
 */
/**
 * @template T
 * @param {Store} store
 * @param {string} key
 * @param {(current: T | null) => T | null} change
 * @returns {Promise<T | null>}
 */
async function updateJson(store, key, change) {
  /* Enough goes at it to outlast any contention a teaching site sees, and
     few enough that a genuinely stuck key reports rather than spins. Each
     round only one of the writers racing for a key wins, so since the
     indexes came through here (0.580) there are as many rounds as a burst
     of writers needs, with a short random pause so they stop colliding in
     step. */
  for (let i = 0; i < 24; i++) {
    if (i > 1) await new Promise((r) => setTimeout(r, Math.random() * Math.min(50, 2 * i)));
    const held = await store.getWithMetadata(key);
    /* Through the same parse every other read goes through, so a record
       that cannot be read throws here too rather than being quietly
       replaced with whatever this call was about to write. */
    let current = null;
    if (held) {
      try {
        current = JSON.parse(held.data);
      } catch (e) {
        throw Object.assign(new Error(`unreadable record: ${key}`), { unreadable: true });
      }
    }
    const next = change(current);
    if (next === null) return current;
    const done = await store.set(key, JSON.stringify(next), held ? { onlyIfMatch: held.etag } : { onlyIfNew: true });
    if (done && done.modified) {
      noteWhere(key, next);
      await notePersonal(store, key, next);
      return next;
    }
  }
  throw new Error(`could not update ${key}`);
}

/*
 * Which spaces each person, course and deck is in (0.931), so that a
 * request reads its own space and not the site.
 *
 * Every list was made by reading every course and deck there is and
 * dropping those of other spaces. With one school that is the same thing;
 * with a hundred, each student's phone asked for all hundred's records
 * every minute. A record says where it belongs each time it is read or
 * written, and that is remembered here. It only chooses what to read:
 * `inScope` still decides what is shown, from the record itself, and one
 * not remembered yet is read to find out.
 *
 * In memory, because one process serves the site and all its writes come
 * through this file.
 */
/** @type {Map<string, string | string[]>} */
const WHERE = new Map();
/** @param {string} key @param {any} rec */
function noteWhere(key, rec) {
  if (!rec || typeof rec !== "object") return;
  if (key.startsWith("user:")) WHERE.set(key, memberOf(rec).slice());
  else if (key.startsWith("course:") || key.startsWith("deck:")) WHERE.set(key, orgOf(rec));
}

/**
 * The ids under an index that this request could be shown: all of them
 * outside a space.
 * @param {Store} store
 * @param {"users" | "courses" | "decks"} what
 * @returns {Promise<string[]>}
 */
async function readIndexHere(store, what) {
  const ids = await readIndex(store, what);
  const at = orgScope.getStore();
  if (!at || !at.org) return ids;
  const spaces = at.wide && at.orgs.length ? at.orgs : [at.org];
  const keyOf = what === "users" ? K.user : what === "courses" ? K.course : K.deck;
  const unknown = ids.filter((id) => !WHERE.has(keyOf(id)));
  /* One that cannot be read is left in, for its own reader to say so. */
  if (unknown.length) await Promise.all(unknown.map((id) => readJson(store, keyOf(id)).catch(() => null)));
  return ids.filter((id) => {
    const w = WHERE.get(keyOf(id));
    return w === undefined || (Array.isArray(w) ? w.some((o) => spaces.includes(o)) : spaces.includes(w));
  });
}

/*
 * How much a space's recordings and pictures take (0.932; the launch, 7a),
 * against its limit: `limit` on its record, in bytes, 0 for none. Where
 * nothing was ever set it is FREE_BYTES, whoever made the space (0.954).
 *
 * Counted off what its cards and numbers name, so replacing a recording or
 * deleting a card gives the room back at once and there is no running
 * total to drift. What was sent in the last day and is on no card yet is
 * counted too, or a limit could be passed by never saving the card.
 *
 * In bytes of the file itself, three quarters of what is stored, which is
 * text: what a teacher sees on their phone is what is counted here.
 */
const RECENT = 86400000;
/** What a space gets to store unless told otherwise (the owner's 7a: "let's start with 50MB"). */
const FREE_BYTES = 50 * 1024 * 1024;
const limitOf = (/** @type {any} */ org) => (org && typeof org.limit === "number" ? org.limit : FREE_BYTES);
const fileBytes = (/** @type {number} */ stored) => Math.round((stored * 3) / 4);
const recentKey = (/** @type {string} */ org) => `recentmedia:${org}`;
/**
 * The words on cards count too, and recordings a link has brought in that
 * nobody has decided on (0.962; audit 13, the owner's 37a and 38a).
 * @param {Store} store @param {string} org
 */
async function spaceStorage(store, org) {
  const doc = await readJson(store, K.org(org));
  const [people, moduleIds] = [await readIndexHere(store, "users"), await readIndexHere(store, "decks")];
  const lists = await readManyJson(store, people.map((h) => K.myCards(h)));
  const decks = (await readManyJson(store, moduleIds.map((id) => K.deck(id)))).filter((d) => d && orgOf(d) === org);
  const ids = [...new Set(lists.flatMap((l) => l || []).concat(decks.flatMap((d) => d.cardIds || [])))];
  const cards = (await readManyJson(store, ids.map((id) => K.card(id)))).filter((c) => c && orgOf(c) === org);
  const systemKeys = (await Promise.all(people.map((h) => systemKeysOf(store, h)))).flat();
  const systems = (await readManyJson(store, systemKeys)).filter(Boolean);
  const songs = new Set(cards.flatMap(songsOfCard));
  const clips = new Set([...cards.flatMap(clipsOfCard), ...systems.flatMap(clipsOfSystem)]);
  const images = new Set(cards.flatMap(imagesOfCard));
  const sizeOf = async (/** @type {string} */ key) => fileBytes((await store.size(key)) || 0);
  const sum = async (/** @type {string[]} */ keys) => (await Promise.all(keys.map(sizeOf))).reduce((n, x) => n + x, 0);
  /** @type {Record<string, { n: number, at: number }>} */
  const recent = (await readJson(store, recentKey(org))) || {};
  const waiting = Object.entries(recent).filter(([h, r]) => r.at > Date.now() - RECENT && !clips.has(h) && !images.has(h));
  const links = (await readManyJson(store, ((await readJson(store, linksKey(org))) || []).map(linkKey))).filter(Boolean);
  const offered = links.flatMap((l) => (l.waiting || []).map((/** @type {any} */ w) => ({ hash: w.hash, key: takeKey(l.token, w.id) })));
  const words = await Promise.all(cards.map((c) => store.size(K.card(c.id))));
  const by = {
    cards: words.reduce((/** @type {number} */ n, x) => n + (x || 0), 0),
    offered: await sum(offered.map((o) => o.key)),
    songs: await sum([...songs].map(K.clip)),
    recordings: await sum([...clips].filter((h) => !songs.has(h)).map(K.clip)),
    pictures: await sum([...images].map(K.image)),
    waiting: waiting.reduce((n, [, r]) => n + r.n, 0),
  };
  return {
    limit: limitOf(doc),
    used: by.cards + by.offered + by.songs + by.recordings + by.pictures + by.waiting,
    by,
    /* One offered is counted already, so keeping it needs no more room. */
    holds: (/** @type {string} */ h) => clips.has(h) || images.has(h) || waiting.some(([x]) => x === h) || offered.some((o) => o.hash === h),
  };
}

/**
 * Whether this space has room for one more recording or picture, noting it
 * as on its way if so. Always, in a space without a limit.
 * @param {Store} store @param {string} org @param {string} hash @param {string} data
 */
async function roomFor(store, org, hash, data) {
  const doc = await readJson(store, K.org(org));
  if (!doc || !limitOf(doc)) return true;
  const n = fileBytes(data.length);
  const now = await spaceStorage(store, org);
  if (now.holds(hash)) return true;
  if (now.used + n > now.limit) return false;
  await updateJson(store, recentKey(org), (/** @type {any} */ cur) => ({
    ...Object.fromEntries(Object.entries(cur || {}).filter(([, r]) => r.at > Date.now() - RECENT)),
    [hash]: { n, at: Date.now() },
  }));
  const left = LEFT.get(org);
  if (left) left.n -= n;
  return true;
}
/**
 * Whether a space has room for this much more, for what is saved too often
 * to go through every card each time: a card, and a recording through a
 * link. What was left is remembered and taken from, and counted afresh
 * when it runs out or is ten minutes old.
 * @param {Store} store @param {string} org @param {number} bytes
 */
async function hasRoom(store, org, bytes) {
  const doc = await readJson(store, K.org(org));
  if (!doc || !limitOf(doc)) return true;
  const was = LEFT.get(org);
  if (!was || was.limit !== limitOf(doc) || Date.now() - was.at > 600000 || was.n < bytes) {
    /* In the space's own scope, which a link's visitor has not got. */
    const now = await orgScope.run({ org, self: "", orgs: [org], wide: false }, () => spaceStorage(store, org));
    LEFT.set(org, { n: now.limit - now.used, limit: now.limit, at: Date.now() });
  }
  const left = /** @type {{ n: number }} */ (LEFT.get(org));
  if (left.n < bytes) return false;
  left.n -= bytes;
  return true;
}
/** @type {Map<string, { n: number, limit: number, at: number }>} */
const LEFT = new Map();
/** How much an existing card may grow in a full space: putting a word right always works. */
const SMALL_CHANGE = 10 * 1024;
/** @param {any} rec */
const recordBytes = (rec) => Buffer.byteLength(JSON.stringify(rec));

/* Whoever has My space material (0.931), for retireMySpace: written down
   as it is made, so clearing it need not look through everybody's cards. */
const PERSONAL = "stamp:personal-owners";
/** @param {Store} store @param {string} key @param {any} rec */
async function notePersonal(store, key, rec) {
  if (!rec || !rec.personal || !rec.owner || !(key.startsWith("card:") || key.startsWith("deck:"))) return;
  await updateJson(store, PERSONAL, (/** @type {any} */ cur) => {
    const owners = (cur && cur.owners) || [];
    return owners.includes(rec.owner) ? null : { ...(cur || {}), owners: owners.concat([rec.owner]) };
  });
}

/*
 * The four records, each read by name.
 *
 * readJson returns `any`, because every key holds something different and
 * one union of all of them would be unreadable. These say which is which at
 * the point it is read, which is the only place the answer is known — and
 * they read better than the raw call besides.
 */
/*
 * Spaces, called orgs in code (0.542; docs/PLAN-spaces.md, B1–B3).
 *
 * Every person, course, deck, card and report belongs to one org. A record
 * written before orgs existed has no `org` and is in Main: `orgOf` is the
 * only way anything here reads it, so no migration was ever needed.
 *
 * The org a request acts in is worked out once, after the caller is known,
 * and held for the rest of the request in `orgScope` — per request, not per
 * process, because requests interleave. While it is set, the four readers
 * below answer null for a record from another org, so a course, deck, card
 * or person in another space reads exactly like one that doesn't exist,
 * whichever action asked. Lists read straight off an index are filtered
 * with `inScope` where they are read.
 */
const MAIN = "main";
/** @type {(rec: any) => string} */
const orgOf = (rec) => (rec && rec.org) || MAIN;
/*
 * Memberships (docs/PLAN-memberships.md, B1). An account may be in several
 * spaces: `orgs` lists them, and one written before memberships is in its
 * one space, `org`. `org` is still written, as the first space, so a reader
 * this change missed keeps meaning something. Suspension, and the moments
 * an admin sees, are per space; these are the only readers of them.
 */
/** The spaces an account is in. @type {(u: any) => string[]} */
const memberOf = (u) => (u && Array.isArray(u.orgs) && u.orgs.length ? u.orgs : [orgOf(u)]);
/** A user record, as opposed to a card, deck, course or flag: only users carry `admin`. @type {(rec: any) => boolean} */
const isUserRec = (rec) => !!rec && typeof rec.handle === "string" && typeof rec.admin === "boolean";
/**
 * This account's suspension in one space, or null. Reads the old one-space
 * field too, for an account written before memberships.
 * @type {(u: any, org: string) => any}
 */
const suspensionIn = (u, org) => {
  if (!u) return null;
  if (u.suspendedIn && u.suspendedIn[org]) return u.suspendedIn[org];
  if (u.suspended && !Array.isArray(u.orgs) && orgOf(u) === org) return u.suspended;
  return null;
};
/**
 * When this account last practised in one space: account-wide until a
 * per-space stamp exists. Undefined for never, as the account's own field
 * reads, so a screen says "never" rather than a date in 1970.
 * @type {(u: any, org: string) => number | undefined}
 */
const lastLearnedFor = (u, org) => (u.lastLearnedIn ? u.lastLearnedIn[org] || undefined : u.lastLearned || undefined);
/** @type {(u: any, org: string) => number | undefined} */
const lastTaughtFor = (u, org) => (u.lastTaughtIn ? u.lastTaughtIn[org] || undefined : u.lastTaught || undefined);
/**
 * A user record with its memberships written out: `orgs` always present and
 * an old `suspended` folded into `suspendedIn`. Every write that changes
 * memberships goes through this first, so the old field is never read
 * beside the new one.
 * @param {any} u
 */
function normalisedUser(u) {
  const { suspended, ...rest } = u;
  const orgs = memberOf(u);
  /** @type {Record<string, any>} */
  const suspendedIn = { ...(u.suspendedIn || {}) };
  if (suspended && !Array.isArray(u.orgs)) suspendedIn[orgOf(u)] = suspended;
  return { ...rest, orgs, suspendedIn };
}
/** What the server keeps about memberships, taken off anything sent out. @param {any} u */
const withoutMemberships = (u) => {
  const { keyHash: _k, linkHash: _h, linkN: _n, orgs: _o, suspendedIn: _s, lastLearnedIn: _l, lastTaughtIn: _t,
    /* Their email and the devices signed in with it (0.933): the owner's own
       to see, added back by ownEmail for them alone. */
    email: _e, emailOk: _o2, byEmail: _b, mailKeys: _m, terms: _a, emailPass: _p,
    /* When they opened the app (0.949): Super admin's, in its own list. */
    days: _d, ...safe } = u;
  return safe;
};
/** A right key, and where it was used: see limits.js. @param {string} place @param {string} key @param {any} user */
const workedHere = (place, key, user) => {
  if (!place) return;
  didWork(place, sha(key));
  /* What the progress door is given, for whoever came by link or email. */
  didWork(place, user.keyHash || "");
};
/** What an account is told about its own email. @param {any} u @param {string} [key] */
const ownEmail = (u, key = "") => ({
  email: u.email || "",
  emailOk: !!u.emailOk,
  byEmail: !!u.byEmail,
  /* Signed in here by a code: this device holds no key worth showing. */
  byCode: !!key && (u.mailKeys || []).some((/** @type {any} */ k) => k.hash === sha(key)),
  /* Whether its email may be changed from here without asking it first. */
  emailFree: mayMoveEmail(u, key),
});
/*
 * Changing or removing a confirmed email takes a code sent to it first
 * (0.958; the owner's 30a): a stolen phone alone must not be able to move
 * the account. The pass belongs to the key that typed the code, for half an
 * hour. Somebody who can't read the old address writes to the owner, whose
 * new key for them carries a pass of a week.
 */
const PASS_MS = 30 * 60 * 1000;
const PASS_BY_OWNER_MS = 7 * 24 * 60 * 60 * 1000;
/** @param {any} u @param {string} key */
const mayMoveEmail = (u, key) =>
  !u.emailOk || (!!key && !!u.emailPass && u.emailPass.key === sha(key) && u.emailPass.until > Date.now());
/** Devices one account may be signed in on by email; the oldest goes. */
const MAX_MAIL_KEYS = 10;
/** The date at the head of public/terms.html and privacy.html: change all three together. */
const TERMS = "2027-01-01";
/** Spaces strangers may open in a day, all together (the homepage's 11a). */
const NEW_SPACES_A_DAY = 20;

/** Ending every sign-in by email, and freeing the address when the account goes. @param {Store} store @param {any} user @param {boolean} [forget] */
async function dropMail(store, user, forget = false) {
  for (const k of user.mailKeys || []) await store.delete(K.keyOf(k.hash)).catch(() => {});
  if (!forget || !user.email || !user.emailOk) return;
  if ((await readJson(store, mailKey(user.email))) === user.handle) await store.delete(mailKey(user.email)).catch(() => {});
}

/**
 * A code sent to an address, and the ticket for the device that asked. The
 * answer never says whether an account uses the address.
 * @param {Store} store @param {string} email @param {string} purpose @param {string} place
 * @param {boolean} [known]  False: nobody has it, so the email says that instead.
 */
async function sendCode(store, email, purpose, place, known = true) {
  const hour = 60 * 60 * 1000;
  if (!mailReady()) return { status: 503, body: { error: "no-email" } };
  if (place && !mayAgain(`mail:${place}`, 20, hour)) return { status: 429, body: { error: "mail-wait" } };
  if (place && !mayAgain(`mail:${place}:${codesKey(email)}`, CODES_AN_HOUR, hour)) return { status: 429, body: { error: "mail-wait" } };
  /** @type {any} */
  let made = null;
  await updateJson(store, codesKey(email), (/** @type {any} */ cur) => {
    made = withCode(cur, purpose);
    return made && made.kept;
  });
  if (!made) return { status: 429, body: { error: "mail-wait" } };
  sweepCodes(store, email);
  /* Past the day's share for strangers nothing goes, and the answer is the
     same as if it had: it never says whether an account has the address. */
  if (!(await countMail(store, known))) return { status: 200, body: { ok: true, ticket: made.ticket } };
  try {
    await sendMail(!known ? noAccountMail(email) : purpose.startsWith("old:") ? changeMail(email, made.code) : codeMail(email, made.code));
  } catch (err) {
    console.error("email not sent:", /** @type {Error} */ (err).message);
    return { status: 502, body: { error: "mail-failed" } };
  }
  return { status: 200, body: { ok: true, ticket: made.ticket } };
}

/** One email more today, or false when it may not go. @param {Store} store @param {boolean} known */
async function countMail(store, known) {
  const today = new Date().toISOString().slice(0, 10);
  let may = false;
  let many = false;
  const now = await updateJson(store, "newmails", (/** @type {any} */ cur) => {
    const d = cur && cur.day === today ? cur : { day: today, sent: 0, strangers: 0 };
    may = known || d.strangers < STRANGERS_A_DAY;
    many = may && d.sent + 1 === MANY_A_DAY;
    return may ? { ...d, sent: d.sent + 1, strangers: d.strangers + (known ? 0 : 1) } : null;
  });
  if (many) void noteManyMails(now.sent, now.strangers).catch((err) => console.error("alert not sent:", err.message));
  return may;
}

/* What was kept to check a code goes an hour later, used or not. A restart
   in between leaves a few digests behind, and nothing readable. */
/** @param {Store} store @param {string} email */
function sweepCodes(store, email) {
  setTimeout(() => {
    void updateJson(store, codesKey(email), (/** @type {any} */ cur) => {
      if (!cur) return null;
      const live = (cur.sent || []).some((/** @type {number} */ t) => Date.now() - t < 60 * 60 * 1000);
      if (!live) void store.delete(codesKey(email)).catch(() => {});
      return null;
    }).catch(() => {});
  }, 61 * 60 * 1000).unref();
}

/** @param {Store} store @param {string} email @param {any} body @param {string} purpose @param {string} place */
async function codeRight(store, email, body, purpose, place) {
  const code = String(body.code || "").replace(/\D+/g, "");
  let ok = false;
  await updateJson(store, codesKey(email), (/** @type {any} */ cur) => {
    const r = tryCode(cur, { ticket: String(body.ticket || ""), code, purpose });
    ok = r.ok;
    return r.kept;
  });
  if (!ok && place) wasWrong(place, `mail:${email}:${code}`);
  return ok;
}

/**
 * Whose account an address is, once they have shown they read it. Anybody
 * may write an address on their account; only this makes it theirs.
 * @param {Store} store @param {any} me @param {string} email
 */
async function claimEmail(store, me, email) {
  const at = mailKey(email);
  const took = await updateJson(store, at, (/** @type {any} */ cur) => (cur ? null : me.handle));
  if (took !== me.handle) {
    const holder = await readJson(store, at);
    const other = holder && holder !== me.handle ? await readJson(store, K.user(holder)) : null;
    if (other && other.email === email) return false;
    await writeJson(store, at, me.handle);
  }
  if (me.emailOk && me.email && me.email !== email) await store.delete(mailKey(me.email)).catch(() => {});
  await updateJson(store, K.user(me.handle), (/** @type {any} */ cur) => {
    if (!cur) return null;
    const { emailPass: _p, ...rest } = cur;
    return { ...rest, email, emailOk: true };
  });
  /* A space they opened may have students from now on (5a). */
  let opened = false;
  for (const id of memberOf(me)) {
    await updateJson(store, K.org(id), (/** @type {any} */ o) => {
      if (!o || o.unconfirmed !== me.handle) return null;
      const { unconfirmed: _u, ...rest } = o;
      opened = true;
      return rest;
    });
  }
  if (opened && !(await firstOver(store))) {
    await noteFirst(store, await readManyJson(store, (await readIndex(store, "orgs")).map((/** @type {string} */ id) => K.org(id))));
  }
  return true;
}

/** @type {AsyncLocalStorage<{ org: string | null, self: string, orgs: string[], wide: boolean }>} */
const orgScope = new AsyncLocalStorage();
/**
 * Whether a record is in the org this request acts in (always, outside one).
 * A learner's own reading actions are `wide`: they act in every space the
 * caller is in at once, and nothing beyond them. A person is in scope when
 * one of their spaces is.
 * @type {(rec: any) => boolean}
 */
const inScope = (rec) => {
  const at = orgScope.getStore();
  if (!rec || !at || !at.org) return true;
  /* Someone's My space (0.545): a personal deck or card is its owner's
     alone — not a co-teacher's, a space admin's or an App admin's (48a, 71a). */
  if (rec.personal && at.self && rec.owner !== at.self) return false;
  const orgsHere = at.wide && at.orgs.length ? at.orgs : [at.org];
  if (isUserRec(rec)) return memberOf(rec).some((o) => orgsHere.includes(o));
  return orgsHere.includes(orgOf(rec));
};
/** @type {<T>(rec: T) => T | null} */
const scoped = (rec) => (inScope(rec) ? rec : null);

/** @type {(store: Store, id: string) => Promise<Course | null>} */
const readCourse = async (store, id) => scoped(await readJson(store, K.course(id)));
/** @type {(store: Store, id: string) => Promise<Module | null>} */
const readModule = async (store, id) => scoped(await readJson(store, K.deck(id)));
/** @type {(store: Store, id: string) => Promise<Card | null>} */
const readCard = async (store, id) => scoped(await readJson(store, K.card(id)));
/* The caller themselves is always readable: an App admin working in another
   org is still the person they are. */
/** @type {(store: Store, h: string) => Promise<(User & { keyHash?: string, linkHash?: string, linkN?: number }) | null>} */
const readUser = async (store, h) => {
  const u = await readJson(store, K.user(h));
  const at = orgScope.getStore();
  return u && at && at.self === h ? u : scoped(u);
};

/**
 * The ids under an index. Always a list: a missing index reads as empty
 * rather than as null every caller has to think about.
 * @param {Store} store
 * @param {string} what
 * @returns {Promise<string[]>}
 */
async function readIndex(store, what) {
  return (await readJson(store, K.index(what))) || [];
}

/**
 * @param {Store} store
 * @param {string} what
 * @param {string} id
 */
async function indexAdd(store, what, id) {
  /* Conditional, so two adds at once both land (0.580). */
  await updateJson(store, K.index(what), (/** @type {string[] | null} */ cur) =>
    (cur || []).includes(id) ? null : (cur || []).concat([id]));
}

/**
 * @param {Request} req
 * @param {Store} store
 * @returns {Promise<(User & { keyHash?: string, linkHash?: string, linkN?: number }) | null>}
 */
async function currentUser(req, store) {
  const key = req.headers.get("x-key") || "";
  if (!key) return null;
  const handle = await readJson(store, K.keyOf(sha(key)));
  if (!handle) return null;
  return readUser(store, handle);
}

/*
 * When somebody last did a thing.
 *
 * Three moments are kept on the account, and only the moment: lastSeen when
 * the app signs in or checks who they are, lastLearned when the app says a
 * session has been practiced, and lastTaught when a card or a deck is
 * actually made or changed. It is what an administrator needs to tell a
 * quiet course from an empty one, and it is as little as will answer that —
 * no counts, no history, and nothing about what was practiced, which lives
 * in a document on the person's own device that this server cannot read.
 *
 * Practised and changed material are also kept per space (memberships),
 * so a space's admin sees only what happened in their space; the
 * account-wide moment stays for Super admin. A conditional write, because
 * a stamp and a join can land on one account at once and a spread of the
 * account as this request read it would drop the other.
 */
/** @type {(store: Store, user: User, field: string, orgs?: string[]) => Promise<any>} */
const touch = (store, user, field, orgs = []) =>
  updateJson(store, K.user(user.handle), (/** @type {any} */ cur) => {
    if (!cur) return null;
    const now = Date.now();
    const per = `${field}In`;
    const map = { ...(cur[per] || {}) };
    for (const o of orgs) map[o] = now;
    return { ...cur, [field]: now, ...(orgs.length ? { [per]: map } : {}) };
  });

/*
 * Key only (0.638): whoever runs a space or is the App admin signs in with
 * their key, never by a sign-in link. Teaching no longer counts (0.783):
 * teachers have a link as students do. Read straight from the store, across
 * every space, whatever space the request acts in.
 */
/** @type {(store: Store, user: any) => Promise<boolean>} */
async function keyOnly(store, user) {
  if (!user) return true;
  if (user.admin) return true;
  for (const id of memberOf(user)) {
    const o = await readJson(store, K.org(id));
    if (o && (o.admins || []).includes(user.handle)) return true;
  }
  return false;
}

/*
 * Who is key only, for a whole list at once (0.640): the same rule as
 * keyOnly, read once rather than once per person.
 */
/** @type {(store: Store) => Promise<(user: any) => boolean>} */
async function keyOnlyJudge(store) {
  const orgs = await readManyJson(store, (await readIndex(store, "orgs")).map((/** @type {string} */ id) => K.org(id)));
  const run = new Set(orgs.flatMap((/** @type {any} */ o) => (o && o.admins) || []));
  return (u) => !u || !!u.admin || run.has(u.handle);
}

/*
 * A student's sign-in link (0.640) carries a code of its own, not their
 * key: the key is kept only as a digest and cannot be read back, and every
 * student was to have a link without anyone's key changing. The code is
 * worked out from the App admin key, the handle and a count, so nothing
 * secret is stored: the account keeps the code's digest (`linkHash`),
 * and `keyOf` maps that digest to the handle like a key's, so the code
 * signs in wherever a key does. A new key raises the count, which makes a
 * new code and ends the old one. With no App admin key set, there are no
 * links; with a different one, the links are made again.
 */
/** @type {(handle: string, n: number) => string} */
function linkCodeFor(handle, n) {
  const secret = process.env.ADMIN_KEY || "";
  if (!secret) return "";
  const b = createHmac("sha256", secret).update(`sign-in-link:${handle}:${n}`).digest();
  const pick = (/** @type {number} */ i) => WORDS[b[i] % WORDS.length];
  return `${pick(0)}-${pick(1)}-${pick(2)}-${pick(3)}-${b.subarray(4, 6).toString("hex")}`;
}

/**
 * The link codes of these students, made where missing, wrong or no longer
 * findable. Answers handle → code; "" for anyone given no link.
 * @param {Store} store
 * @param {any[]} users  Account records, as stored; only students' are passed.
 * @returns {Promise<Map<string, string>>}
 */
async function ensureLinks(store, users) {
  /** @type {Map<string, string>} */
  const out = new Map();
  const list = users.filter((u) => u && u.handle);
  if (!process.env.ADMIN_KEY || !list.length) return out;
  const codes = list.map((u) => linkCodeFor(u.handle, Number(u.linkN) || 0));
  const found = await readManyJson(store, codes.map((c) => K.keyOf(sha(c))));
  for (let i = 0; i < list.length; i++) {
    const u = list[i];
    const code = codes[i];
    if (u.linkHash !== sha(code) || found[i] !== u.handle) {
      if (u.linkHash && u.linkHash !== sha(code)) await store.delete(K.keyOf(u.linkHash)).catch(() => {});
      await writeJson(store, K.keyOf(sha(code)), u.handle);
      await updateJson(store, K.user(u.handle), (/** @type {any} */ cur) =>
        cur ? { ...cur, linkHash: sha(code), linkN: Number(u.linkN) || 0 } : null
      );
    }
    out.set(u.handle, code);
  }
  return out;
}

/** One student's link code, made if missing. @type {(store: Store, user: any) => Promise<string>} */
const ensureLink = async (store, user) => (await ensureLinks(store, [user])).get(user.handle) || "";

/** Ending someone's link, as when they come to teach or run a space. @type {(store: Store, user: any) => Promise<void>} */
async function dropLink(store, user) {
  if (!user || !user.linkHash) return;
  await store.delete(K.keyOf(user.linkHash)).catch(() => {});
  await updateJson(store, K.user(user.handle), (/** @type {any} */ cur) => {
    if (!cur || !cur.linkHash) return null;
    const { linkHash: _h, ...rest } = cur;
    return rest;
  });
}

/** @type {(course: Course | null, h: string) => boolean} */
const isTeacher = (course, h) => !!course && (course.teachers || []).includes(h);
/** @type {(course: Course | null, h: string) => boolean} */
const isStudent = (course, h) => !!course && (course.students || []).includes(h);
/** @type {(course: Course | null, h: string) => boolean} */
const inCourse = (course, h) => isTeacher(course, h) || isStudent(course, h);

/*
 * Removing a person: their decks go, their cards go, and they come out of
 * every course. Nothing of theirs is left pointing at nothing.
 */
/* Blob reads are network calls, so reading a list one record at a time turns
   a screen into a waterfall of round trips. Reads are safe to run together;
   writes are not, because course and deck records are read-modify-write, so
   the destructive loops below stay deliberately sequential. */
/*
 * Which courses a deck is in — read off the courses, never off the deck.
 *
 * The link is written in two places: the course lists the deck, and the
 * deck lists the course with the day it was added. The two came apart. A
 * course could go on handing a deck to its students while the deck no
 * longer said it was in that course, so the teacher's course screen showed
 * one deck and the student's showed seven, and Manage decks could not take
 * out what it could not see. Whichever request wrote last won; see
 * updateJson for why that is no longer how they are written.
 *
 * The course's list is the one a student's device is sent, so it is the one
 * that answers. The deck's own list is kept for the date and for nothing
 * else: every screen that says which courses hold a deck is given links
 * worked out here, so it says what the students actually have.
 */
/**
 * @param {Module} module
 * @param {Course[]} courses  Every course on the site, or at least every one that may list it.
 * @returns {import("../../src/types.ts").ModuleLink[]}
 */
function linksOf(module, courses) {
  const added = new Map((module.courses || []).map((l) => [l.courseId, l.addedAt]));
  return courses
    .filter((c) => c && (c.decks || []).includes(module.id))
    .map((c) => {
      const at = added.get(c.id);
      return at ? { courseId: c.id, addedAt: at } : { courseId: c.id };
    });
}

/**
 * Every course on the site, read once for a caller that needs to know which
 * of them list a deck.
 * @param {Store} store
 * @returns {Promise<Course[]>}
 */
async function everyCourse(store) {
  const ids = await readIndexHere(store, "courses");
  return (await readManyJson(store, ids.map((id) => K.course(id)))).filter((c) => c && inScope(c));
}

/**
 * Decks as a screen is given them: with the courses that hold them, read
 * off those courses — see linksOf.
 * @template {Module} D
 * @param {Store} store
 * @param {D[]} modules
 * @param {Course[]} [courses]  Already read, where the caller has them.
 * @returns {Promise<D[]>}
 */
async function withLinks(store, modules, courses) {
  if (!modules.length) return modules;
  const all = courses || (await everyCourse(store));
  return modules.map((d) => ({ ...d, courses: linksOf(d, all) }));
}

/**
 * A deck that is going, taken out of every course that lists it.
 *
 * Every course, not the ones the deck names: a course the deck had
 * forgotten it was in would otherwise keep a deck that no longer exists.
 * @param {Store} store
 * @param {string} moduleId
 */
async function dropFromCourses(store, moduleId) {
  for (const c of await everyCourse(store)) {
    if (!(c.decks || []).includes(moduleId) && !onPath(c, moduleId)) continue;
    await updateJson(store, K.course(c.id), (/** @type {Course | null} */ fresh) =>
      fresh && ((fresh.decks || []).includes(moduleId) || onPath(fresh, moduleId))
        ? offPath({ ...fresh, decks: (fresh.decks || []).filter((x) => x !== moduleId) }, moduleId)
        : null
    );
  }
}

/**
 * Whether a course has a deck anywhere on its path: in its order, among
 * what is published there, or among what is opened early (0.613).
 * @param {Course} course
 * @param {string} moduleId
 */
function onPath(course, moduleId) {
  return (course.path || []).includes(moduleId) || isLiveIn(course, moduleId) || (course.opened || []).includes(moduleId);
}

/**
 * The course with a unit taken off its path: out of its order, its
 * publication there and its opening early, and nothing else. Fields left
 * empty are dropped, so a course with no units stores what it always did.
 * @param {Course} course
 * @param {string} moduleId
 * @returns {Course}
 */
function offPath(course, moduleId) {
  const { path, pathLive, opened, ...rest } = course;
  const nextPath = (path || []).filter((x) => x !== moduleId);
  const nextLive = Object.fromEntries(Object.entries(pathLive || {}).filter(([k]) => k !== moduleId));
  const nextOpened = (opened || []).filter((x) => x !== moduleId);
  return {
    ...rest,
    ...(nextPath.length ? { path: nextPath } : {}),
    ...(Object.keys(nextLive).length ? { pathLive: nextLive } : {}),
    ...(nextOpened.length ? { opened: nextOpened } : {}),
  };
}

/* Who may change a deck.
 *
 * Its owner, an administrator, or any teacher of a course the deck is in.
 * A course is shared work: a teacher brought in to help cannot be expected
 * to ask the original author before fixing a card. Merely studying a course
 * grants nothing. "In" is the course's say, as everywhere — the same rule
 * my-decks lists a co-teacher's decks by, so a deck a teacher is shown is
 * one they may work on. */
/**
 * @param {Store} store
 * @param {Module | null} module
 * @param {string} handle
 * @param {boolean} isAdmin
 */
async function canEditModule(store, module, handle, isAdmin) {
  if (!module || !inScope(module)) return false;
  if (isAdmin || module.owner === handle) return true;
  return (await everyCourse(store)).some((c) => (c.decks || []).includes(module.id) && isTeacher(c, handle));
}

/**
 * @param {Store} store
 * @param {string[]} keys
 * @param {{ consistency?: string }} [opts]
 * @returns {Promise<any[]>}
 */
async function readManyJson(store, keys, opts) {
  return Promise.all(keys.map((k) => readJson(store, k, opts)));
}

/* A fingerprint of what a student would receive, cheap enough to compute
   from courses and decks alone. Deck versions move whenever a deck's cards
   change (membership or content), so the cards need not be read to know
   whether anything did. */
/**
 * @param {Course[]} courses
 * @param {Module[]} decks
 */
/**
 * @param {any[]} courses
 * @param {any[]} modules
 * @param {[string, number][]} fills  Each teacher's value revision — see K.fillsRev.
 * @param {[string, number][]} systems  Each number or time system's revision — see K.numSys.
 * @param {Record<string, string[]>} [columns]  The optional columns switched on, by language (0.851).
 * @param {[string, any][]} [voices]  What each space says of its speakers and accents (0.912).
 */
function materialVersion(courses, modules, fills = [], systems = [], columns = {}, voices = []) {
  const summary = {
    /* With its path, where it has one (0.613): an order changed, a unit
       published or opened early moves nothing else a device compares.
       Added only when there is something on it, so the version of a
       course with no units is what it always was. */
    courses: courses.map((c) => {
      const row = [c.id, c.title, c.language || "", (c.decks || []).length];
      const live = Object.keys(c.pathLive || {}).sort();
      const path = c.path || [];
      const opened = c.opened || [];
      const withPath = path.length || live.length || opened.length ? row.concat([path.join(","), live.join(","), opened.join(",")]) : row;
      /* And its switches, where it has any (0.627): a teacher changing what
         is asked moves nothing else a device compares. */
      const withPractice = c.practice ? withPath.concat([JSON.stringify(c.practice)]) : withPath;
      /* And whose word sets it uses (0.696), where a teacher chose. */
      return c.wordSets ? withPractice.concat([JSON.stringify(c.wordSets)]) : withPractice;
    }),
    /* With the parts of the numbers it holds, which are not cards and so
       move neither its version nor its count — see set-deck-parts. And
       whether it is a path unit, only where it is one. */
    decks: modules.map((d) => {
      const row = [d.id, d.version || 1, d.title, (d.cardIds || []).length, (d.parts || []).join(",")];
      const unit = d.unit ? row.concat(["unit"]) : row;
      /* And its personal set, only where it is one (0.629): a teacher
         changing the wording or the lists moves nothing else. */
      return d.set ? unit.concat([JSON.stringify(d.set)]) : unit;
    }),
    /* The values a teacher has written are material too, and the only
       material that moves without a deck moving: a card that fills a
       variable is in no deck. Sorted, so two reads of the same site agree
       whatever order the teachers came back in. */
    fills: [...fills].sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
    /* And the systems, for exactly the reason the line above exists: a
       number system is in no deck, so a teacher correcting a word in one
       moves nothing else a device compares against. Left out of here it
       would reach nobody until something unrelated changed. */
    systems: [...systems].sort((a, b) => String(a[0]).localeCompare(String(b[0]))),
    /* What the server makes of the cards it sends, where that changed
       without any card changing: one "I" (0.851). Every device fetches
       once more, and gets "I (f)" folded into "I". */
    shape: 1,
    /* And the columns the learner's spaces switched on (0.851): a tick on
       the Pronouns screen moves nothing else. Only where any is on. */
    ...(Object.keys(columns).length ? { columns } : {}),
    /* And who speaks with which accent (0.912): set on the space, so it
       moves no card. Only where a space says anything. */
    ...(voices.length ? { voices } : {}),
  };
  return sha(JSON.stringify(summary)).slice(0, 24);
}

/**
 * The same-word twin pronouns folded into their base (0.851), in place: the
 * merged copies go back into `byId`, and every module in `modules` loses
 * the ids of the twins dropped.
 * @param {Map<string, any>} byId
 * @param {{ cardIds: string[], cardCount?: number }[]} modules
 */
function foldTwinsIn(byId, modules) {
  const pronouns = [...byId.values()].filter((c) => c && c.category === "pronoun" && c.person);
  const folded = foldTwinPronouns(pronouns);
  if (!folded.dropped.size && !folded.renamed.size) return;
  for (const c of folded.cards) byId.set(c.id, c);
  for (const id of folded.dropped) byId.delete(id);
  for (const d of modules) {
    if (!d.cardIds.some((id) => folded.dropped.has(id))) continue;
    d.cardIds = d.cardIds.filter((id) => !folded.dropped.has(id));
    d.cardCount = d.cardIds.length;
  }
}

/**
 * Every key one person's systems live under.
 *
 * Read off their own index rather than guessed at, and written out here
 * once because three places delete a person's work — leaving an account,
 * an administrator removing one, and clearing the site — and a system
 * left behind by one of them is a lexicon nobody can reach and nothing
 * will ever tidy.
 * @param {Store} store
 * @param {string} handle
 */
async function systemKeysOf(store, handle) {
  const held = (await readJson(store, K.mySystems(handle)).catch(() => null)) || {};
  const numbers = held.numbers && typeof held.numbers === "object" ? held.numbers : {};
  const times = held.times && typeof held.times === "object" ? held.times : {};
  return [
    ...Object.values(numbers).map((id) => K.numSys(String(id))),
    ...Object.values(times).map((id) => K.timeSys(String(id))),
  ];
}

/**
 * Takes a person off every course they teach or study. Says whether they
 * were on any.
 * @param {Store} store
 * @param {string} handle
 */
async function dropFromRosters(store, handle) {
  let found = false;
  for (const id of await readIndexHere(store, "courses")) {
    await updateJson(store, K.course(id), (/** @type {Course | null} */ c) => {
      if (!c || !inScope(c) || !(c.teachers.includes(handle) || c.students.includes(handle))) return null;
      found = true;
      return {
        ...c,
        teachers: c.teachers.filter((x) => x !== handle),
        students: c.students.filter((x) => x !== handle),
      };
    });
  }
  return found;
}

/**
 * The course a join code opens. The code's own record is the quick way,
 * but a course restored from a backup came back without one (a backup
 * holds courses, not their codes), so a miss looks through the courses
 * and writes the record it should have found.
 * @param {Store} store
 * @param {string} given
 */
async function courseForCode(store, given) {
  if (!given) return null;
  const id = await readJson(store, K.code(given));
  if (id) return id;
  const ids = await readIndex(store, "courses");
  for (const c of await readManyJson(store, ids.map((x) => K.course(x)))) {
    if (c && (c.code === given || c.teacherCode === given)) {
      await writeJson(store, K.code(given), c.id);
      return c.id;
    }
  }
  return null;
}

/**
 * Former members (0.544; docs/PLAN-spaces.md, B2): one list per org of the
 * people who left, were removed or were deleted, newest last. A record is
 * replaced, not doubled, when the same person's story moves on (suspended,
 * then deleted).
 * @param {Store} store
 * @param {string} org
 * @param {Record<string, any>} rec
 */
async function noteFormer(store, org, rec) {
  await updateJson(store, K.former(org), (/** @type {any} */ cur) =>
    (cur || []).filter((/** @type {any} */ r) => r.handle !== rec.handle).concat([rec])
  );
}

/**
 * The courses someone is on, with their roles and titles — what a record
 * keeps and what reactivating puts back. This org's courses only.
 * @param {Store} store
 * @param {string} handle
 */
async function coursesOf(store, handle) {
  return (await everyCourse(store))
    .filter((c) => isTeacher(c, handle) || isStudent(c, handle))
    .map((c) => ({
      id: c.id,
      title: c.title,
      roles: /** @type {string[]} */ ([]).concat(isTeacher(c, handle) ? ["teacher"] : [], isStudent(c, handle) ? ["student"] : []),
    }));
}

/**
 * Deleting an account (0.544; 85a, 86a, 83a, 84a).
 *
 * What the person made for their space stays, under their name — decks,
 * cards, numbers and clock — so courses keep working and a space admin can
 * hand it on. Their own private material (My space: personal decks and
 * cards) goes, and so does their practice history. Their place on every
 * roster goes, and a Former members record says who they were.
 *
 * Every list here is changed by taking out what is named, never rewritten
 * from what this request can see: since 0.542 a request sees one org, and
 * a list rewritten from that would lose every other org's entries.
 * @param {Store} store
 * @param {string} handle
 * @param {{ why?: string, by?: string }} [how]
 */
async function wipeAccount(store, handle, how = {}) {
  const user = await readUser(store, handle);
  /* A course restored from a backup brings its roster back as it was, and
     that can name somebody whose account has since gone. There is nothing
     of theirs left to remove but their place on the rosters. */
  if (!user) return dropFromRosters(store, handle);
  const org = orgOf(user);
  const orgs = memberOf(user);
  const who = how.by || handle;

  /* Off every space they are in (memberships): each one's rosters and
     admins, and a Former members record in each. The request's scope is
     moved to each space in turn, and put back after. */
  const scopeNow = orgScope.getStore();
  const kept = scopeNow ? { org: scopeNow.org, wide: scopeNow.wide } : null;
  for (const o of orgs) {
    if (scopeNow) {
      scopeNow.org = o;
      scopeNow.wide = false;
    }
    const was = suspensionIn(user, o);
    const courses = was && Array.isArray(was.courses) && was.courses.length ? was.courses : await coursesOf(store, handle);
    await dropFromRosters(store, handle);
    await updateJson(store, K.org(o), (/** @type {any} */ doc) =>
      doc && (doc.admins || []).includes(handle) ? { ...doc, admins: doc.admins.filter((/** @type {string} */ x) => x !== handle) } : null
    );
    await noteFormer(store, o, {
      handle,
      displayName: user.displayName,
      joined: user.created || 0,
      left: Date.now(),
      courses,
      why: who === handle ? "deleted-self" : "deleted-by-admin",
      by: who,
    });
  }
  if (scopeNow && kept) {
    scopeNow.org = kept.org;
    scopeNow.wide = kept.wide;
  }

  /* Their personal cards and decks, in every space. */
  await clearPersonal(store, handle, "");

  if (user.keyHash) await store.delete(K.keyOf(user.keyHash)).catch(() => {});
  if (user.linkHash) await store.delete(K.keyOf(user.linkHash)).catch(() => {});
  await dropMail(store, user, true);
  /* And the practice history, which the key's digest finds (86a). */
  if (user.keyHash) await forgetSyncDoc(user.keyHash).catch(() => {});
  await dropReminder(handle).catch(() => {});
  await store.delete(K.user(handle)).catch(() => {});
  await updateJson(store, K.index("users"), (/** @type {any} */ cur) =>
    (cur || []).filter((/** @type {string} */ x) => x !== handle)
  );

  /* Their name, kept for the material that stays, and so the handle is
     never given to somebody else. */
  await writeJson(store, K.gone(handle), { displayName: user.displayName, org, orgs, at: Date.now() });
  await updateJson(store, K.index("gone"), (/** @type {any} */ cur) =>
    (cur || []).includes(handle) ? null : (cur || []).concat([handle])
  );
  return true;
}

/**
 * A person's My space material — personal cards, taken out of whatever
 * decks hold them, then personal decks — in one space, or in every space
 * when `org` is "". Shared by closing an account and by taking one space
 * away from it (0.580).
 * @param {Store} store
 * @param {string} handle
 * @param {string} org
 * @param {string[]} [among]  The decks to look among, where the caller knows.
 * @returns {Promise<number>} how many cards and decks went
 */
async function clearPersonal(store, handle, org, among) {
  const here = (/** @type {any} */ rec) => !org || orgOf(rec) === org;
  const listed = (await readJson(store, K.myCards(handle))) || [];
  const cards = (await readManyJson(store, listed.map((/** @type {string} */ id) => K.card(id)))).filter(
    (c) => c && c.personal && here(c)
  );
  for (const c of cards) {
    for (const did of c.inDecks || []) {
      await updateJson(store, K.deck(did), (/** @type {any} */ fresh) => {
        if (!fresh || !(fresh.cardIds || []).includes(c.id)) return null;
        const next = fresh.cardIds.filter((/** @type {string} */ x) => x !== c.id);
        return { ...fresh, cardIds: next, cardCount: next.length, version: (fresh.version || 1) + 1, updated: Date.now() };
      });
    }
    await store.delete(K.card(c.id)).catch(() => {});
  }
  if (cards.length) {
    const gone = new Set(cards.map((c) => c.id));
    await updateJson(store, K.myCards(handle), (/** @type {any} */ cur) =>
      (cur || []).filter((/** @type {string} */ x) => !gone.has(x))
    );
  }
  /* A deck borrowing course cards (66b) goes alone: those cards are the
     space's. */
  const moduleIds = among || (await readIndex(store, "decks"));
  const modules = (await readManyJson(store, moduleIds.map((/** @type {string} */ id) => K.deck(id)))).filter(
    (d) => d && d.owner === handle && d.personal && here(d)
  );
  for (const d of modules) await store.delete(K.deck(d.id)).catch(() => {});
  if (modules.length) {
    const goneModules = new Set(modules.map((d) => d.id));
    await updateJson(store, K.index("decks"), (/** @type {any} */ cur) =>
      (cur || []).filter((/** @type {string} */ x) => !goneModules.has(x))
    );
  }
  return cards.length + modules.length;
}

/**
 * My space is gone (0.719, the owner's word): every person's My space
 * cards and decks, in every space, are deleted. Run at each start, so
 * anything a phone on an older version still makes there goes at the next
 * deploy. Material in a space's Material is not touched.
 * @returns {Promise<number>} how many cards and decks went
 */
export async function retireMySpace() {
  const store = getStore(STORE);
  const noted = await readJson(store, PERSONAL);
  /** @type {string[]} */
  let owners = (noted && noted.owners) || [];
  /* Once, everybody, for what was made before it was written down. */
  if (!noted || !noted.all) {
    const decks = await readManyJson(store, (await readIndex(store, "decks")).map((id) => K.deck(id)));
    owners = [...new Set([
      ...owners, ...(await readIndex(store, "users")), ...decks.filter((d) => d && d.personal && d.owner).map((d) => d.owner),
    ])];
  }
  /* The decks looked through once for everyone, not once for each. */
  const personal = new Set();
  if (owners.length) {
    for (const d of await readManyJson(store, (await readIndex(store, "decks")).map((id) => K.deck(id)))) {
      if (d && d.personal) personal.add(d.id);
    }
  }
  let gone = 0;
  for (const h of owners) gone += await clearPersonal(store, h, "", [...personal]);
  /* Whoever made something meanwhile stays on the list for next time. */
  await updateJson(store, PERSONAL, (/** @type {any} */ cur) => ({
    all: true, owners: ((cur && cur.owners) || []).filter((/** @type {string} */ h) => !owners.includes(h)),
  }));
  return gone;
}

/**
 * Taking one space away from an account that has others (memberships):
 * off that space's rosters and admins, its My space material there
 * deleted, the membership and its stamps gone, and a Former members record
 * unless the space itself is being deleted. Nothing about the person's
 * other spaces is touched.
 * @param {Store} store
 * @param {string} handle
 * @param {string} org
 * @param {{ why?: string, by?: string, former?: boolean }} [how]
 */
async function removeMembership(store, handle, org, how = {}) {
  const user = await readJson(store, K.user(handle));
  if (!user) return false;
  const scopeNow = orgScope.getStore();
  const kept = scopeNow ? { org: scopeNow.org, wide: scopeNow.wide } : null;
  if (scopeNow) {
    scopeNow.org = org;
    scopeNow.wide = false;
  }
  try {
    const was = suspensionIn(user, org);
    const courses = was && Array.isArray(was.courses) && was.courses.length ? was.courses : await coursesOf(store, handle);
    await dropFromRosters(store, handle);
    await updateJson(store, K.org(org), (/** @type {any} */ o) =>
      o && (o.admins || []).includes(handle) ? { ...o, admins: o.admins.filter((/** @type {string} */ x) => x !== handle) } : null
    );

    /* Their My space in this space: personal cards, then personal decks. */
    await clearPersonal(store, handle, org);

    await updateJson(store, K.user(handle), (/** @type {any} */ cur) => {
      if (!cur) return null;
      const u = normalisedUser(cur);
      const drop = (/** @type {any} */ m) => {
        const { [org]: _x, ...rest } = m || {};
        return rest;
      };
      return {
        ...u,
        orgs: u.orgs.filter((/** @type {string} */ x) => x !== org),
        suspendedIn: drop(u.suspendedIn),
        lastLearnedIn: drop(u.lastLearnedIn),
        lastTaughtIn: drop(u.lastTaughtIn),
      };
    });
    if (how.former !== false) {
      await noteFormer(store, org, {
        handle,
        displayName: user.displayName,
        joined: user.created || 0,
        left: Date.now(),
        courses,
        why: how.why || "removed",
        by: how.by || handle,
      });
    }
    return true;
  } finally {
    if (scopeNow && kept) {
      scopeNow.org = kept.org;
      scopeNow.wide = kept.wide;
    }
  }
}

/**
 * Putting an account into a space it is not in, or back into one it left
 * (memberships): the membership written once, and a rejoin treated as a
 * reactivation (0.544) — back on the courses the suspension kept, off
 * Former members. The fresh user record, or null when the account is gone.
 *
 * The caller has already checked the space exists and is open, and decided
 * whether someone *removed* from it may come back: a code may not, the App
 * admin may.
 * @param {Store} store
 * @param {string} handle
 * @param {string} orgId
 */
async function addMembership(store, handle, orgId) {
  const before = await readJson(store, K.user(handle));
  if (!before) return null;
  const was = suspensionIn(before, orgId);
  const fresh = await updateJson(store, K.user(handle), (/** @type {any} */ cur) => {
    if (!cur) return null;
    const u = normalisedUser(cur);
    const orgs = u.orgs.includes(orgId) ? u.orgs : u.orgs.concat([orgId]);
    if (orgs === u.orgs && !u.suspendedIn[orgId] && Array.isArray(cur.orgs) && !cur.suspended) return null;
    const { [orgId]: _gone, ...suspendedIn } = u.suspendedIn;
    return { ...u, orgs, suspendedIn };
  });
  const now = fresh || (await readJson(store, K.user(handle)));
  if (!now) return null;
  if (was) {
    const scopeNow = orgScope.getStore();
    const kept = scopeNow ? { org: scopeNow.org, wide: scopeNow.wide } : null;
    if (scopeNow) {
      scopeNow.org = orgId;
      scopeNow.wide = false;
    }
    try {
      /* Back on the courses they were on, the way admin-reactivate-user does it. */
      for (const c of was.courses || []) {
        await updateJson(store, K.course(c.id), (/** @type {Course | null} */ course) => {
          if (!course || !inScope(course)) return null;
          const next = { ...course, teachers: course.teachers.slice(), students: course.students.slice() };
          if ((c.roles || []).includes("teacher") && !next.teachers.includes(handle)) next.teachers.push(handle);
          if ((c.roles || []).includes("student") && !next.students.includes(handle)) next.students.push(handle);
          return next;
        });
      }
      await updateJson(store, K.former(orgId), (/** @type {any} */ cur) =>
        (cur || []).some((/** @type {any} */ r) => r.handle === handle) ? cur.filter((/** @type {any} */ r) => r.handle !== handle) : null
      );
    } finally {
      if (scopeNow && kept) {
        scopeNow.org = kept.org;
        scopeNow.wide = kept.wide;
      }
    }
  }
  return now;
}

/**
 * The spaces an account may use right now: each it is in, not suspended
 * there, and not closed. With the space documents, read once.
 * @param {Store} store
 * @param {any} me
 */
async function standingOf(store, me) {
  /** @type {Map<string, any>} */
  const orgDocs = new Map();
  for (const id of memberOf(me)) orgDocs.set(id, await readJson(store, K.org(id)));
  const active = memberOf(me).filter((id) => {
    const o = orgDocs.get(id);
    return !!o && !o.archived && !suspensionIn(me, id);
  });
  return { orgDocs, active };
}

/*
 * Actions that read across every space the caller is in (memberships):
 * what a learner holds is the union of their spaces. Everything else acts
 * in one. And the actions a key may use with no space to act in, because
 * the code it brings decides one.
 */
/* Not my-courses: that is Teaching's list, which is of one space. */
const WIDE = new Set(["my-material", "report-flag", "practiced"]);
const JOINS = new Set(["join-course", "join-space"]);
/* What someone with no space they may use can still do (0.578): their own
   name, their key's reminder, and closing their account. */
const STRANDED_MAY = new Set(["rename", "key-saved", "delete-account"]);

/**
 * Joining by a code (memberships, A2): a space's invitation adds the space;
 * a course code adds the space and the course. Someone who left a space
 * rejoins it this way; someone removed from it is refused — its admin
 * reactivates them. The answer to send, with its status.
 * @param {Store} store
 * @param {any} me
 * @param {string} given
 * @returns {Promise<{ ok: boolean, status: number, body: Record<string, any> }>}
 */
async function joinByCode(store, me, given) {
  const no = (/** @type {number} */ status, /** @type {Record<string, any>} */ body) => ({ ok: false, status, body });
  const target = await codeTarget(store, given);
  if (!target) return no(404, { error: "bad-code" });
  const orgId = target.kind === "org" ? target.org.id : orgOf(target.course);
  const org = await readJson(store, K.org(orgId));
  if (!org) return no(404, { error: "no-space" });
  if (org.archived) return no(403, { error: "space-closed" });
  if (org.unconfirmed) return no(403, { error: "space-unconfirmed" });
  const was = suspensionIn(me, orgId);
  /* Suspended by the space (0.578) is the admin's to lift; someone who
     left or was removed may come back with an invitation or a code. */
  if (was && was.why === "suspended") return no(403, { error: "suspended-here", space: orgCard(org) });
  /* The App admin acts in any space without being in it (35a). */
  if (!me.admin && !(await addMembership(store, me.handle, orgId))) return no(401, { error: "bad-key" });
  if (target.kind === "course") {
    const as = target.asTeacher ? "teachers" : "students";
    const joined = await updateJson(store, K.course(target.course.id), (/** @type {Course | null} */ c) =>
      c && !c[as].includes(me.handle) ? { ...c, [as]: c[as].concat([me.handle]) } : null
    );
    const { code: _c, teacherCode: _t, ...safe } = joined || (await readJson(store, K.course(target.course.id))) || target.course;
    return { ok: true, status: 200, body: { ok: true, space: orgCard(org), course: safe, role: target.asTeacher ? "teacher" : "student" } };
  }
  return { ok: true, status: 200, body: { ok: true, space: orgCard(org) } };
}

/**
 * What a code opens (0.543): a space's invite (recorded as `org:<id>`) or a
 * course, as student or teacher. Course codes go through courseForCode,
 * which also finds the codes of a course restored from a backup.
 * @param {Store} store
 * @param {string} given
 * @returns {Promise<{ kind: "org", org: any } | { kind: "course", course: Course, asTeacher: boolean } | null>}
 */
async function codeTarget(store, given) {
  if (!given) return null;
  const at = await readJson(store, K.code(given));
  if (typeof at === "string" && at.startsWith("org:")) {
    const org = await readJson(store, K.org(at.slice(4)));
    return org && org.inviteCode === given ? { kind: "org", org } : null;
  }
  const id = await courseForCode(store, given);
  const course = id ? await readJson(store, K.course(id)) : null;
  if (!course) return null;
  if (course.teacherCode && given === course.teacherCode) return { kind: "course", course, asTeacher: true };
  if (given === course.code) return { kind: "course", course, asTeacher: false };
  return null;
}

/** A space as anyone may be told of it. @param {any} org */
const orgCard = (org) => ({
  id: org.id, slug: org.slug, name: org.name, logo: org.logo || "", colour: org.colour || "",
  /* Whether its teachers may make personal sets (0.683): off unless the
     App admin switched them on for this space. */
  sets: !!org.sets,
  /* Whether holding the Quality tab opens Improve (0.858): on unless the
     App admin switched it off for this space. */
  improve: org.improve !== false,
  /* The optional columns its teachers switched on, by language (0.851):
     Arabic's feminine plurals. See set-space-columns. */
  columns: spaceColumnsOf(org),
  /* What a teacher who opened a space does before inviting anyone (0.933,
     0.934; 5a, 10a): confirm their email, and say they have permission for
     students under 16. Absent where there is nothing to do. */
  ...(org.unconfirmed ? { unconfirmed: true } : {}),
  ...(org.selfMade && !org.ages ? { askAges: true } : {}),
});

/**
 * How many a day (0.934; 15a): accounts made, spaces opened, people who
 * practised. Numbers and nothing else: not who, nor from where.
 * "here" is students who opened the app (0.949): see noteHere.
 * @param {Store} store @param {"accounts" | "spaces" | "practised" | "here"} what
 */
async function countOne(store, what) {
  const day = new Date().toISOString().slice(0, 10);
  await updateJson(store, "counts", (/** @type {any} */ cur) => {
    const next = { ...(cur || {}) };
    const at = next[day] || {};
    next[day] = { ...at, [what]: (at[what] || 0) + 1 };
    for (const old of Object.keys(next).sort().slice(0, -400)) delete next[old];
    return next;
  }).catch(() => {});
}

/*
 * How teachers use the app, for Super admin alone (0.949; the owner asked
 * for it by name, and the privacy page says so). Worked out from what is
 * stored each time it is asked for, so there is no running total to drift.
 * Only the days somebody came had to be kept anew.
 */
const USAGE_DAYS = 30;
const USAGE_MONTHS = "usagemonths";
/** The day the days began to be kept, so that a week of them is not read as a month. */
const USAGE_SINCE = "usagesince";
const dayAt = (/** @type {number} */ t) => new Date(t).toISOString().slice(0, 10);
const daysKept = (/** @type {any} */ u, /** @type {number} */ now) =>
  ((u && u.days) || []).filter((/** @type {string} */ d) => d > dayAt(now - USAGE_DAYS * 86400000));

/** Everybody who teaches a course, runs a space or has made a module. @param {any[]} orgs @param {any[]} courses @param {any[]} decks @returns {Set<string>} */
const teachersIn = (orgs, courses, decks) =>
  new Set([
    ...orgs.flatMap((o) => (o && o.admins) || []),
    ...courses.flatMap((c) => (c && c.teachers) || []),
    ...decks.filter((d) => d && d.owner && !d.personal).map((d) => d.owner),
  ]);
/** @param {Store} store */
const teachingRecords = async (store) => ({
  orgs: await readManyJson(store, (await readIndex(store, "orgs")).map((id) => K.org(id))),
  courses: await readManyJson(store, (await readIndex(store, "courses")).map((id) => K.course(id))),
  decks: await readManyJson(store, (await readIndex(store, "decks")).map((id) => K.deck(id))),
});
/* Held for an hour: every student's first visit of the day asks it. */
let teachersHeld = { at: 0, who: /** @type {Set<string>} */ (new Set()) };
/** @param {Store} store @param {any} me */
async function teaches(store, me) {
  if (me.lastTaught) return true;
  if (Date.now() - teachersHeld.at > 3600000) {
    const { orgs, courses, decks } = await teachingRecords(store);
    teachersHeld = { at: Date.now(), who: teachersIn(orgs, courses, decks) };
  }
  return teachersHeld.who.has(me.handle);
}

/**
 * Somebody opened the app. A teacher's account keeps which of the last
 * thirty days they did; of a student only the day's count goes up, so no
 * record says when one student came (the owner's 2b and 3a).
 * @param {Store} store @param {any} me  As read before this visit was stamped.
 */
async function noteHere(store, me) {
  const now = Date.now();
  const today = dayAt(now);
  if ((me.days || []).includes(today)) return;
  if (await teaches(store, me)) {
    await updateJson(store, K.user(me.handle), (/** @type {any} */ cur) =>
      cur && !(cur.days || []).includes(today) ? { ...cur, days: daysKept(cur, now).concat([today]) } : null);
  } else if (!me.admin && dayAt(Number(me.lastSeen) || 0) !== today) {
    await countOne(store, "here");
  }
  await updateJson(store, USAGE_SINCE, (/** @type {any} */ cur) => (cur ? null : today));
}

/**
 * @typedef {{ handle: string, name: string, languages: string[], courses: number, modules: number,
 *   cards: number, students: number, days: number, bytes: number }} TeacherUse
 */
/** @param {Store} store @param {number} [now] */
async function usageNow(store, now = Date.now()) {
  const { orgs, courses: allCourses, decks } = await teachingRecords(store);
  const courses = allCourses.filter((c) => c && !c.personal);
  const who = teachersIn(orgs, courses, decks);
  const users = (await readManyJson(store, (await readIndex(store, "users")).map((h) => K.user(h)))).filter(Boolean);
  const alive = new Set(users.map((u) => u.handle));
  /** @type {Map<string, TeacherUse>} */
  const rows = new Map();
  /** @type {Map<string, Set<string>>} */
  const langs = new Map();
  /** @type {Map<string, Set<string>>} */
  const taught = new Map();
  for (const u of users) {
    if (!who.has(u.handle)) continue;
    rows.set(u.handle, { handle: u.handle, name: u.displayName, languages: [], courses: 0, modules: 0, cards: 0, students: 0, days: daysKept(u, now).length, bytes: 0 });
    langs.set(u.handle, new Set());
    taught.set(u.handle, new Set());
  }
  /* Everybody who doesn't teach, on a course yet or not: the same people
     noteHere counts the visits of. */
  /** @type {Map<string, Set<string>>} */
  const learning = new Map(users.filter((u) => !who.has(u.handle) && !u.admin).map((u) => [u.handle, new Set()]));
  for (const c of courses) {
    for (const h of c.teachers || []) {
      const row = rows.get(h);
      if (!row) continue;
      row.courses += 1;
      if (c.language) langs.get(h)?.add(c.language);
      for (const x of c.students || []) if (alive.has(x) && !(c.teachers || []).includes(x)) taught.get(h)?.add(x);
    }
    /* A teacher on a course to see it as a student does is not one. */
    for (const x of c.students || []) if (c.language) learning.get(x)?.add(c.language);
  }
  for (const d of decks) {
    const row = d && !d.personal && rows.get(d.owner);
    if (!row) continue;
    row.modules += 1;
    if (d.lang) langs.get(d.owner)?.add(d.lang);
  }
  /* One teacher's cards at a time, so a large site is never all in memory. */
  for (const row of rows.values()) {
    const ids = (await readJson(store, K.myCards(row.handle))) || [];
    const cards = (await readManyJson(store, ids.map((/** @type {string} */ id) => K.card(id)))).filter((c) => c && !c.personal);
    const systems = (await readManyJson(store, await systemKeysOf(store, row.handle))).filter(Boolean);
    row.cards = cards.length;
    const keys = [
      ...new Set([...cards.flatMap(clipsOfCard), ...systems.flatMap(clipsOfSystem)].map(K.clip)),
      ...new Set(cards.flatMap(imagesOfCard).map(K.image)),
    ];
    row.bytes = (await Promise.all(keys.map(async (k) => fileBytes((await store.size(k)) || 0)))).reduce((n, x) => n + x, 0);
    row.languages = [...(langs.get(row.handle) || [])].sort();
    row.students = (taught.get(row.handle) || new Set()).size;
  }
  const teachers = [...rows.values()];
  /** How many of these have each language. @param {Iterable<Iterable<string>>} sets */
  const tally = (sets) => {
    /** @type {Record<string, number>} */
    const n = {};
    for (const set of sets) for (const l of set) n[l] = (n[l] || 0) + 1;
    return n;
  };
  const since = String((await readJson(store, USAGE_SINCE)) || dayAt(now));
  const counts = (await readJson(store, "counts")) || {};
  const from = dayAt(now - USAGE_DAYS * 86400000);
  const visits = Object.keys(counts).filter((d) => d > from).reduce((n, d) => n + (counts[d].here || 0), 0);
  /* How many days there has been something to count. */
  const span = Math.min(USAGE_DAYS, Math.round((Date.parse(dayAt(now)) - Date.parse(since)) / 86400000) + 1);
  return {
    span,
    teachers,
    languages: tally(teachers.map((t) => t.languages)),
    students: { n: learning.size, languages: tally(learning.values()), /* Never above it: somebody who visited and then became a teacher is in the visits alone. */
      days: learning.size ? Math.min(span, visits / learning.size) : 0 },
  };
}

/** The totals kept for a month: nobody in them. @param {Awaited<ReturnType<typeof usageNow>>} u */
const monthOf = (u) => {
  const sum = (/** @type {"courses" | "modules" | "cards" | "bytes" | "days"} */ k) => u.teachers.reduce((n, t) => n + t[k], 0);
  return {
    teachers: u.teachers.length, students: u.students.n, courses: sum("courses"), modules: sum("modules"), cards: sum("cards"),
    bytes: sum("bytes"), days: u.teachers.length ? sum("days") / u.teachers.length : 0,
    studentDays: u.students.days, languages: u.languages, studentLanguages: u.students.languages,
  };
};
/**
 * This month's totals, written over once a day, so the last of them is how
 * the month ended (the owner's 4a).
 * @param {number} [now] @returns {Promise<boolean>} whether it was written
 */
export async function keepUsageMonth(now = Date.now()) {
  const store = getStore(STORE);
  const today = dayAt(now);
  const month = today.slice(0, 7);
  const held = (await readJson(store, USAGE_MONTHS)) || {};
  if (held[month] && held[month].day === today) return false;
  const row = { day: today, ...monthOf(await usageNow(store, now)) };
  await updateJson(store, USAGE_MONTHS, (/** @type {any} */ cur) => {
    const next = { ...(cur || {}), [month]: row };
    for (const old of Object.keys(next).sort().slice(0, -60)) delete next[old];
    return next;
  });
  return true;
}

/* The columns a space may switch on, by language (0.851). */
const SPACE_COLUMNS = { "ar-PS": ["you-pl-f", "they-f"] };

/** A space's switched-on columns, cleaned. @param {any} org @returns {Record<string, string[]>} */
function spaceColumnsOf(org) {
  const held = org && org.columns && typeof org.columns === "object" ? org.columns : {};
  /** @type {Record<string, string[]>} */
  const out = {};
  for (const [lang, allowed] of Object.entries(SPACE_COLUMNS)) {
    const on = Array.isArray(held[lang]) ? held[lang].filter((/** @type {any} */ x) => allowed.includes(String(x))) : [];
    if (on.length) out[lang] = [...new Set(on.map(String))].sort();
  }
  return out;
}

/**
 * Which of the spaces named have personal sets switched off (0.684): every
 * space, until the App admin switches them on. A deck that is a set, in a
 * space where they are off, is hidden from its teachers and its students
 * alike; nothing of it is deleted, so switching them back on brings it back
 * as it was, with every student's answers. See hidesSet.
 * @param {Store} store @param {string[]} ids
 */
async function setsOffAmong(store, ids) {
  const uniq = [...new Set(ids)];
  const docs = await readManyJson(store, uniq.map((id) => K.org(id)), EVENTUAL);
  return new Set(uniq.filter((_, i) => !(docs[i] && docs[i].sets)));
}
/** Whether a deck is a set hidden by its space (0.684). @param {Set<string>} off @param {any} module */
const hidesSet = (off, module) => !!(module && module.set && off.has(orgOf(module)));

/*
 * Making sure Main exists (0.542). Everything written before orgs is in it
 * already, by `orgOf`; this is only its document, address and invite code,
 * created once and never twice — updateJson creates only when the key is
 * missing. Checked once per process, and again after a clear.
 */
/** @type {Promise<void> | null} */
let mainReady = null;
/** @param {Store} store */
function ensureMain(store) {
  if (!mainReady) {
    mainReady = (async () => {
      const code = makeCode();
      const made = await updateJson(store, K.org(MAIN), (/** @type {any} */ cur) =>
        cur ? null : {
          id: MAIN, slug: MAIN, formerSlugs: [], name: "Main", logo: "", colour: "",
          admins: [], inviteCode: code, created: Date.now(),
        }
      );
      await updateJson(store, K.slug(MAIN), (/** @type {any} */ cur) => (cur ? null : MAIN));
      if (made && made.inviteCode === code) {
        await updateJson(store, K.code(code), (/** @type {any} */ cur) => (cur ? null : `org:${MAIN}`));
      }
      await updateJson(store, K.index("orgs"), (/** @type {any} */ cur) =>
        (cur || []).includes(MAIN) ? null : (cur || []).concat([MAIN])
      );
    })().catch((e) => {
      mainReady = null;
      throw e;
    });
  }
  return mainReady;
}

/*
 * A space's address (B2). Lower-case letters, digits and single dashes,
 * starting with a letter; never a name the app itself answers to.
 */
const RESERVED_SLUGS = new Set([
  "api", "assets", "home", "for", "compare", "site", "help", "privacy", "terms", "about", "main", "admin", "new", "join", "www", "app", "static", "index",
  "favicon", "logo", "apple-touch-icon", "icon-192", "icon-512", "icon-512-maskable",
  "icon-beta-180", "icon-beta-192", "icon-beta-512", "icon-beta-512-maskable",
  "manifest", "manifest.webmanifest", "sw", "registersw", "workbox",
]);
/** @param {string} slug */
export function slugProblem(slug) {
  if (!/^[a-z][a-z0-9-]{2,39}$/.test(slug) || slug.includes("--") || slug.endsWith("-")) return "slug-invalid";
  if (RESERVED_SLUGS.has(slug)) return "slug-invalid";
  return "";
}
/** How many addresses a space may have left behind before only the App admin can change it again. */
const MAX_FORMER_SLUGS = 5;
/** A hex colour or nothing. @param {unknown} c */
const colourOf = (c) => (/^#[0-9a-f]{6}$/i.test(String(c || "")) ? String(c).toLowerCase() : "");

/**
 * Spaces an App admin was made admin of without being put in (0.552–0.636):
 * "I'll be this space's admin" wrote them on the space's admins and nothing
 * else, so the space never appeared in their own list. Once, the first time
 * this release runs, each such App admin is made a member of every open
 * space they run. Stamped first, so two processes can't both do it.
 */
/** @type {Promise<void> | null} */
let repairedRunners = null;
/** @param {Store} store */
function repairAdminMemberships(store) {
  if (!repairedRunners) {
    repairedRunners = (async () => {
      const at = Date.now();
      const stamp = await updateJson(store, "stamp:admin-runs-member-0637", (/** @type {any} */ cur) => (cur ? null : { at }));
      if (!stamp || stamp.at !== at) return;
      const orgs = (await readManyJson(store, (await readIndex(store, "orgs")).map((id) => K.org(id)))).filter(Boolean);
      for (const o of orgs) {
        if (o.archived) continue;
        for (const h of o.admins || []) {
          const u = await readJson(store, K.user(h));
          if (u && u.admin && !memberOf(u).includes(o.id)) await addMembership(store, h, o.id);
        }
      }
    })().catch(() => {
      repairedRunners = null;
    });
  }
  return repairedRunners;
}

/*
 * Students' My space, removed once (0.550, 7a). Since 0.550 only teachers
 * and those who run a space have a My space; what students made in it under
 * 0.545–0.549 is deleted the first time this release runs, and never again
 * (the stamp is written first, so two processes can't both do it). A
 * teacher's My space is kept even when they later stop teaching (9a).
 */
/** @type {Promise<void> | null} */
let sweptStudents = null;
/** @param {Store} store */
function sweepStudentMySpace(store) {
  if (!sweptStudents) {
    sweptStudents = (async () => {
      const at = Date.now();
      const stamp = await updateJson(store, "stamp:student-myspace-0550", (/** @type {any} */ cur) => (cur ? null : { at }));
      if (!stamp || stamp.at !== at) return;
      const courses = (await readManyJson(store, (await readIndex(store, "courses")).map((id) => K.course(id)))).filter(Boolean);
      const orgs = (await readManyJson(store, (await readIndex(store, "orgs")).map((id) => K.org(id)))).filter(Boolean);
      const runs = new Set(orgs.flatMap((o) => o.admins || []));
      const teaches = new Set(courses.flatMap((c) => c.teachers || []));
      const moduleIds = await readIndex(store, "decks");
      const modules = (await readManyJson(store, moduleIds.map((id) => K.deck(id)))).filter(Boolean);
      const students = new Set();
      for (const d of modules.filter((x) => x.personal)) {
        const owner = await readJson(store, K.user(d.owner));
        if (owner && (owner.admin || runs.has(d.owner) || teaches.has(d.owner))) continue;
        students.add(d.owner);
        await store.delete(K.deck(d.id)).catch(() => {});
      }
      const goneModules = new Set(modules.filter((x) => x.personal && students.has(x.owner)).map((x) => x.id));
      if (goneModules.size) {
        await updateJson(store, K.index("decks"), (/** @type {any} */ cur) => (cur || []).filter((/** @type {string} */ x) => !goneModules.has(x)));
      }
      for (const h of (await readIndex(store, "users"))) {
        const u = await readJson(store, K.user(h));
        if (!u || u.admin || runs.has(h) || teaches.has(h)) continue;
        const ids = (await readJson(store, K.myCards(h))) || [];
        const cards = (await readManyJson(store, ids.map((/** @type {string} */ id) => K.card(id)))).filter((c) => c && c.personal);
        if (!cards.length) continue;
        for (const c of cards) await store.delete(K.card(c.id)).catch(() => {});
        const gone = new Set(cards.map((c) => c.id));
        await updateJson(store, K.myCards(h), (/** @type {any} */ cur) => (cur || []).filter((/** @type {string} */ x) => !gone.has(x)));
      }
    })().catch(() => {
      sweptStudents = null;
    });
  }
  return sweptStudents;
}

/* ================= restoring (0.583) =================

   docs/PLAN-space-backup.md, Part B4–B6. One engine for a whole-site file
   and for one space's, deciding each record from the site as it stands at
   the moment it is written. The rule above every other: a restore adds what
   the file holds and the site lacks, and changes nothing already here —
   except the deletion record of an account the owner ticked to bring back,
   and a space's name, logo, colour and admins when the owner asked for the
   file's. Every record not written is reported, with why. */

/**
 * @typedef {{ handle: string, created?: number, keyHash?: string, orgs?: string[], org?: string, displayName?: string }} FileUser
 * @typedef {{ kind: "site" } | { kind: "space", space: string }} RestoreScope
 * @typedef {{ scope: RestoreScope, bringBack: string[], fileOrgs: string[], keepSpaceCard: boolean,
 *   newSlugs: Record<string, string>, created: Record<string, number> }} RestoreOptions
 * @typedef {{ kind: "other-person" } | { kind: "kept" } | { kind: "not-member" }
 *   | { kind: "deleted", at: number } | { kind: "recreate", orgs: string[] }} Verdict
 * @typedef {{ outcome: "written" | "merged" | "skipped", why?: string, also?: { key: string, why: string }[] }} Outcome
 */

/**
 * The owner's choices, as a request carries them, made safe to read. Only
 * choices and facts about the file: never a verdict, which the server
 * always works out for itself.
 * @param {any} o
 * @returns {RestoreOptions}
 */
function restoreOptions(o) {
  const raw = o && typeof o === "object" ? o : {};
  const s = raw.scope && typeof raw.scope === "object" ? raw.scope : {};
  /** @type {RestoreScope} */
  const scope = s.kind === "space" && typeof s.space === "string" && s.space ? { kind: "space", space: s.space } : { kind: "site" };
  const strings = (/** @type {any} */ v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x) : []);
  /** @type {Record<string, string>} */
  const newSlugs = {};
  if (raw.newSlugs && typeof raw.newSlugs === "object") {
    for (const [id, slug] of Object.entries(raw.newSlugs)) if (typeof slug === "string" && slug) newSlugs[id] = slug.trim().toLowerCase();
  }
  if (typeof raw.newSlug === "string" && raw.newSlug.trim() && scope.kind === "space") newSlugs[scope.space] = raw.newSlug.trim().toLowerCase();
  /** @type {Record<string, number>} */
  const created = {};
  if (raw.created && typeof raw.created === "object") {
    for (const [h, at] of Object.entries(raw.created)) if (typeof at === "number" && at) created[h] = at;
  }
  return {
    scope,
    bringBack: strings(raw.bringBack),
    fileOrgs: strings(raw.fileOrgs),
    keepSpaceCard: raw.keepSpaceCard !== false,
    newSlugs,
    created,
  };
}

/**
 * What a restore will do about each person in the file (B4). Read from the
 * site once per handle; the preview and the restore both ask this, with
 * the same options, so the one cannot promise what the other does not do.
 *
 * `created` is what tells two people apart: set once when an account is
 * made and carried unchanged into every backup and every re-creation. Not
 * the key's hash, which changes with every new key.
 * @param {Store} store
 * @param {FileUser[]} fileUsers
 * @param {RestoreOptions} options
 * @returns {Promise<Map<string, Verdict>>}
 */
async function restoreVerdicts(store, fileUsers, options) {
  const bringBack = new Set(options.bringBack);
  /** @type {Map<string, Verdict>} */
  const verdicts = new Map();
  /** @type {Map<string, boolean>} */
  const orgHere = new Map();
  const exists = async (/** @type {string} */ id) => {
    if (!orgHere.has(id)) orgHere.set(id, !!(await readJson(store, K.org(id))));
    return orgHere.get(id);
  };
  for (const fu of fileUsers) {
    const h = String((fu && fu.handle) || "");
    if (!h || verdicts.has(h)) continue;
    const site = await readJson(store, K.user(h));
    if (site) {
      if (site.created && fu.created && site.created !== fu.created) verdicts.set(h, { kind: "other-person" });
      else if (options.scope.kind === "space" && !memberHere(site, options.scope.space)) verdicts.set(h, { kind: "not-member" });
      else verdicts.set(h, { kind: "kept" });
      continue;
    }
    const gone = await readJson(store, K.gone(h));
    if (gone && !bringBack.has(h)) {
      verdicts.set(h, { kind: "deleted", at: Number(gone.at) || 0 });
      continue;
    }
    /** @type {string[]} */
    let orgs;
    if (options.scope.kind === "space") {
      orgs = [options.scope.space];
    } else {
      orgs = [];
      for (const o of memberOf(fu)) if (options.fileOrgs.includes(o) || (await exists(o))) orgs.push(o);
      /* An account in no space can sign in nowhere. */
      if (!orgs.length && options.fileOrgs.length) orgs = [options.fileOrgs[0]];
      if (!orgs.length) orgs = [MAIN];
    }
    verdicts.set(h, { kind: "recreate", orgs });
  }
  return verdicts;
}

/**
 * Whether an account counts as in a space for a restore: a member, and not
 * removed from it (a removal keeps the membership, marked; 0.578). Someone
 * merely suspended there is still a member.
 * @type {(u: any, org: string) => boolean}
 */
const memberHere = (u, org) => {
  if (!u || !memberOf(u).includes(org)) return false;
  const was = suspensionIn(u, org);
  return !(was && was.why === "removed");
};

/** Which record an index names. @type {Record<string, (id: string) => string>} */
const INDEXED = {
  users: K.user, courses: K.course, decks: K.deck, flags: K.flag, orgs: K.org, gone: K.gone,
};

/* What a restore may write, and nothing else: a prefix missing from here is
   reported as not allowed, never skipped in silence. A new kind of record is
   added to this line in the same release that starts writing one. */
const RESTORABLE =
  /^(user|key|course|deck|owncards|mycards|card|numsys|timesys|mysystems|flag|clip|image|code|index|org|slug|former|gone|progress|paudio):/;

/**
 * Whether the account a record is about is a different person from the
 * file's, by what this request knows of the file.
 * @param {Map<string, Verdict>} verdicts
 * @param {RestoreOptions} options
 * @param {string} handle
 * @param {any} siteUser  The site's record, already read, or undefined.
 */
function anotherPerson(verdicts, options, handle, siteUser) {
  const v = verdicts.get(handle);
  if (v && v.kind === "other-person") return true;
  const was = options.created[handle];
  return !!(siteUser && siteUser.created && was && siteUser.created !== was);
}

/**
 * Write a record only when nothing is stored under its key.
 * @param {Store} store
 * @param {string} key
 * @param {string} payload
 * @returns {Promise<Outcome>}
 */
async function createOnly(store, key, payload) {
  const done = await store.set(key, payload, { onlyIfNew: true });
  return done && done.modified === false ? { outcome: "skipped", why: "exists" } : { outcome: "written" };
}

/**
 * A list on the site, with whatever the file's has that it lacks added at
 * the end. Nothing is taken out.
 * @param {Store} store
 * @param {string} key
 * @param {(cur: any) => any} grow  Returns the grown record, or null for no change.
 * @param {any} whole  The file's record, written as it is when the site has none.
 * @returns {Promise<Outcome>}
 */
async function growOnly(store, key, grow, whole) {
  /** @type {Outcome} */
  let outcome = { outcome: "skipped", why: "exists" };
  await updateJson(store, key, (/** @type {any} */ cur) => {
    if (!cur) {
      outcome = { outcome: "written" };
      return whole;
    }
    const next = grow(cur);
    outcome = next ? { outcome: "merged" } : { outcome: "skipped", why: "exists" };
    return next;
  });
  return outcome;
}

/** The ids `extra` has and `have` lacks, in `extra`'s order. @type {(have: any, extra: any) => string[]} */
const missingFrom = (have, extra) => {
  const held = new Set(Array.isArray(have) ? have : []);
  return [...new Set(Array.isArray(extra) ? extra : [])].filter((x) => typeof x === "string" && !held.has(x));
};

/**
 * One record of a restore (B5), decided from the site as it is now.
 * @param {Store} store
 * @param {string} key
 * @param {any} value
 * @param {{ options: RestoreOptions, verdicts: Map<string, Verdict>, into?: string }} ctx
 *   `into`: the space the restore is run from, which is where material
 *   from before spaces goes — see placed.
 * @returns {Promise<Outcome>}
 */
async function restoreOne(store, key, value, ctx) {
  const { options, verdicts } = ctx;
  /*
   * Material from before spaces (0.589). A backup taken before 0.542 names
   * no space on its courses, decks, cards and reports, and a record that
   * names none reads as Main's: put back as it was, a class that had since
   * moved to a space of its own showed its decks there, each saying how
   * many cards it held, and not one card reached its teacher or students.
   *
   * So such a record goes into the space the restore is run from, and one
   * already on the site that names no space — from before spaces, or put
   * back that way by an earlier restore — is placed there too. Placing is
   * the one change a restore makes to a record it finds (the owner's
   * answer, 2a): nothing else about it moves, a record that names its
   * space keeps it, and run from Main this changes nothing at all.
   */
  const into = ctx.into && ctx.into !== MAIN ? ctx.into : "";
  const SPACED_KINDS = ["course", "deck", "card", "flag"];
  /** The file's record, with the space it goes into. @param {any} v */
  const placed = (v) => (into && v && typeof v === "object" && !Array.isArray(v) && !v.org ? { ...v, org: into } : v);
  /** The site's record, placed, or null when it has a space. @param {any} cur */
  const placeHere = (cur) => (into && cur && typeof cur === "object" && !cur.org ? { ...cur, org: into } : null);
  const fromBefore =
    !!into && SPACED_KINDS.includes(key.slice(0, key.indexOf(":"))) &&
    !!value && typeof value === "object" && !Array.isArray(value) && !value.org;
  if (fromBefore) value = placed(value);
  if (!RESTORABLE.test(key) || key.length > 200) return { outcome: "skipped", why: "not-allowed" };
  const cut = key.indexOf(":");
  const kind = key.slice(0, cut);
  const rest = key.slice(cut + 1);
  const isText = kind === "clip" || kind === "image" || kind === "progress" || kind === "paudio";
  const payload = isText ? String(value == null ? "" : value) : JSON.stringify(value);
  if (!payload || payload === "null" || payload === "undefined") return { outcome: "skipped", why: "empty" };
  /* A recording may be a text's song (0.843), which can be bigger than
     anything else restored; every other kind keeps its cap. */
  const cap = kind === "progress" || kind === "paudio" ? SYNC_MAX_BYTES : kind === "clip" ? MAX_SONG_CHARS : 4 * 1024 * 1024;
  if (Buffer.byteLength(payload, "utf8") > cap) return { outcome: "skipped", why: "too-large" };
  const obj = !isText && value && typeof value === "object" && !Array.isArray(value) ? value : null;

  switch (kind) {
    /* ---- people and keys ---- */
    case "user": {
      const v = verdicts.get(rest);
      if (!v || !obj) return { outcome: "skipped", why: "not-allowed" };
      if (v.kind !== "recreate") return { outcome: "skipped", why: v.kind };
      const u = normalisedUser({ ...obj, handle: rest });
      delete u.days;
      const only = (/** @type {any} */ m) =>
        Object.fromEntries(Object.entries(m && typeof m === "object" ? m : {}).filter(([o]) => v.orgs.includes(o)));
      const record = {
        ...u,
        orgs: v.orgs,
        org: v.orgs[0],
        suspendedIn: only(u.suspendedIn),
        ...(u.lastLearnedIn ? { lastLearnedIn: only(u.lastLearnedIn) } : {}),
        ...(u.lastTaughtIn ? { lastTaughtIn: only(u.lastTaughtIn) } : {}),
      };
      const done = await createOnly(store, key, JSON.stringify(record));
      if (done.outcome !== "written") return done;
      /* Brought back on purpose: its deletion record goes, and with it the
         Former members entries it left (as addMembership does on a
         reactivation). The one deletion a restore makes (B0.1). */
      if (options.bringBack.includes(rest) && (await readJson(store, K.gone(rest)))) {
        await store.delete(K.gone(rest)).catch(() => {});
        await updateJson(store, K.index("gone"), (/** @type {any} */ cur) =>
          (cur || []).includes(rest) ? cur.filter((/** @type {string} */ x) => x !== rest) : null);
        for (const o of v.orgs) {
          await updateJson(store, K.former(o), (/** @type {any} */ cur) =>
            (cur || []).some((/** @type {any} */ r) => r && r.handle === rest) ? cur.filter((/** @type {any} */ r) => r && r.handle !== rest) : null);
        }
      }
      return done;
    }
    case "key": {
      const handle = typeof value === "string" ? value : "";
      if (!handle) return { outcome: "skipped", why: "not-allowed" };
      const site = await readJson(store, K.user(handle));
      if (!site) return { outcome: "skipped", why: "no-account" };
      if (anotherPerson(verdicts, options, handle, site)) return { outcome: "skipped", why: "other-person" };
      /* A replaced key must never work again. */
      if (site.keyHash !== rest) return { outcome: "skipped", why: "key-changed" };
      return createOnly(store, key, payload);
    }

    /* ---- spaces ---- */
    case "org": {
      if (!obj) return { outcome: "skipped", why: "not-allowed" };
      const id = rest;
      const here = await readJson(store, K.org(id));
      if (!here) {
        let slug = String(obj.slug || "");
        const owner = slug ? await readJson(store, K.slug(slug)) : null;
        if (owner && owner !== id) {
          const wanted = options.newSlugs[id] || "";
          if (!wanted || slugProblem(wanted) || (await readJson(store, K.slug(wanted)))) return { outcome: "skipped", why: "slug-taken" };
          slug = wanted;
        }
        /* Only the addresses still its own: an address another space has
           since taken stays that space's, and listing it here would have
           this space's deletion take it away. */
        /** @type {string[]} */
        const formerSlugs = [];
        for (const f of Array.isArray(obj.formerSlugs) ? obj.formerSlugs : []) {
          const who = await readJson(store, K.slug(f));
          if ((!who || who === id) && f !== slug) formerSlugs.push(f);
        }
        const done = await createOnly(store, key, JSON.stringify({ ...obj, id, slug, formerSlugs }));
        if (done.outcome !== "written") return done;
        if (slug) await store.set(K.slug(slug), JSON.stringify(id), { onlyIfNew: true });
        /* Its invitation code, which a backup does not carry: back if free. */
        if (typeof obj.inviteCode === "string" && obj.inviteCode) {
          await store.set(K.code(obj.inviteCode), JSON.stringify(`org:${id}`), { onlyIfNew: true });
        }
        return done;
      }
      if (options.keepSpaceCard) return { outcome: "skipped", why: "exists" };
      /* The file's card, asked for by name: its name, logo, colour and
         admins — never its address, its codes or anything else. */
      /** @type {string[]} */
      const admins = [];
      for (const h of Array.isArray(obj.admins) ? obj.admins : []) {
        const u = await readJson(store, K.user(String(h)));
        if (memberHere(u, id) && !anotherPerson(verdicts, options, String(h), u)) admins.push(String(h));
      }
      /** @type {Outcome} */
      let outcome = { outcome: "skipped", why: "exists" };
      await updateJson(store, key, (/** @type {any} */ cur) => {
        if (!cur) return null;
        const next = {
          ...cur,
          name: typeof obj.name === "string" && obj.name ? obj.name : cur.name,
          logo: typeof obj.logo === "string" ? obj.logo : cur.logo,
          colour: typeof obj.colour === "string" ? obj.colour : cur.colour,
          admins,
        };
        if (JSON.stringify(next) === JSON.stringify(cur)) return null;
        outcome = { outcome: "merged" };
        return next;
      });
      return outcome;
    }
    case "slug": {
      const owner = await readJson(store, key);
      if (owner === null) return createOnly(store, key, payload);
      return owner === value ? { outcome: "skipped", why: "exists" } : { outcome: "skipped", why: "slug-taken" };
    }
    case "former": {
      if (!Array.isArray(value)) return { outcome: "skipped", why: "not-allowed" };
      const org = rest;
      /** @type {Set<string>} */
      const members = new Set();
      for (const r of value) {
        const h = r && typeof r.handle === "string" ? r.handle : "";
        const u = h ? await readJson(store, K.user(h)) : null;
        if (memberHere(u, org)) members.add(h);
      }
      const add = value.filter((r) => r && typeof r.handle === "string" && !members.has(r.handle));
      return growOnly(store, key, (cur) => {
        const held = new Set((Array.isArray(cur) ? cur : []).map((/** @type {any} */ r) => r && r.handle));
        const more = add.filter((r) => !held.has(r.handle));
        return more.length ? (Array.isArray(cur) ? cur : []).concat(more) : null;
      }, add);
    }
    case "gone": {
      if (await readJson(store, K.user(rest))) return { outcome: "skipped", why: "account-exists" };
      const done = await createOnly(store, key, payload);
      if (done.outcome === "written") await indexAdd(store, "gone", rest);
      return done;
    }

    /* ---- material ---- */
    case "card":
    case "flag": {
      /* Present means kept as it is, but for being placed (see above). */
      if (!fromBefore || !obj) return createOnly(store, key, payload);
      return growOnly(store, key, placeHere, obj);
    }
    case "numsys":
    case "timesys":
    case "clip":
    case "image":
      /* Present means kept as it is: a card edited since the backup keeps
         its edit. The way back to the file's copy is to delete it first. */
      return createOnly(store, key, payload);
    case "deck": {
      if (!obj) return { outcome: "skipped", why: "not-allowed" };
      return growOnly(store, key, (cur) => {
        const more = missingFrom(cur.cardIds, obj.cardIds);
        const here = (fromBefore && placeHere(cur)) || null;
        if (!more.length && !here) return null;
        const base = here || cur;
        const cardIds = (base.cardIds || []).concat(more);
        /* Its count and version move with its cards, as on any change to
           them, so a learner's device fetches the cards that came back. */
        return { ...base, cardIds, cardCount: cardIds.length, version: (base.version || 1) + 1 };
      }, obj);
    }
    case "course": {
      if (!obj) return { outcome: "skipped", why: "not-allowed" };
      const here = await readJson(store, key);
      if (here) {
        /* Its roster as it is now: only decks it lacks are added. */
        return growOnly(store, key, (cur) => {
          const more = missingFrom(cur.decks, obj.decks);
          const base = (fromBefore && placeHere(cur)) || cur;
          /* And the units among them back on its path, where the course has
             lost them (0.613): a unit is on the path of every course that
             holds it. Published where the copy says so; never opened early
             by a restore. */
          const modules = (base.decks || []).concat(more);
          const lostPath = (Array.isArray(obj.path) ? obj.path : []).filter(
            (/** @type {string} */ id) => modules.includes(id) && !(base.path || []).includes(id),
          );
          const live = obj.pathLive && typeof obj.pathLive === "object" ? obj.pathLive : {};
          const lostLive = Object.entries(live).filter(([id]) => lostPath.includes(id));
          if (!more.length && base === cur && !lostPath.length) return null;
          return {
            ...base,
            decks: modules,
            ...(lostPath.length ? { path: (base.path || []).concat(lostPath) } : {}),
            ...(lostLive.length ? { pathLive: { ...(base.pathLive || {}), ...Object.fromEntries(lostLive) } } : {}),
          };
        }, obj);
      }
      const org = orgOf(obj);
      const member = async (/** @type {string} */ h) => {
        const u = await readJson(store, K.user(h));
        return memberHere(u, org) && !anotherPerson(verdicts, options, h, u);
      };
      /** @type {string[]} */
      const teachers = [];
      for (const h of Array.isArray(obj.teachers) ? obj.teachers : []) if (await member(h)) teachers.push(h);
      /** @type {string[]} */
      const students = [];
      for (const h of Array.isArray(obj.students) ? obj.students : []) if (await member(h)) students.push(h);
      const done = await createOnly(store, key, JSON.stringify({ ...obj, teachers, students }));
      if (done.outcome !== "written") return done;
      /* A code another course has taken since stays that course's; this
         one keeps the field, and its teacher makes a new code from the
         course page. Reported under the code's own key. */
      const taken = await restoreCodes(store, { ...obj, id: rest });
      return taken.length ? { ...done, also: taken.map((c) => ({ key: K.code(c), why: "code-taken" })) } : done;
    }
    case "mycards":
    case "owncards": {
      if (!Array.isArray(value)) return { outcome: "skipped", why: "not-allowed" };
      const site = await readJson(store, K.user(rest));
      if (anotherPerson(verdicts, options, rest, site)) return { outcome: "skipped", why: "other-person" };
      return growOnly(store, key, (cur) => {
        const more = missingFrom(cur, value);
        return more.length ? (Array.isArray(cur) ? cur : []).concat(more) : null;
      }, [...new Set(value)]);
    }
    case "mysystems": {
      if (!obj) return { outcome: "skipped", why: "not-allowed" };
      const site = await readJson(store, K.user(rest));
      if (anotherPerson(verdicts, options, rest, site)) return { outcome: "skipped", why: "other-person" };
      return growOnly(store, key, (cur) => {
        let grew = false;
        const next = { ...cur };
        for (const part of ["numbers", "times"]) {
          const have = cur[part] && typeof cur[part] === "object" ? cur[part] : {};
          const theirs = obj[part] && typeof obj[part] === "object" ? obj[part] : {};
          const merged = { ...have };
          for (const [lang, id] of Object.entries(theirs)) {
            if (!(lang in merged)) {
              merged[lang] = id;
              grew = true;
            }
          }
          next[part] = merged;
        }
        return grew ? next : null;
      }, obj);
    }
    case "code": {
      const owner = await readJson(store, key);
      if (owner === null) return createOnly(store, key, payload);
      return owner === value ? { outcome: "skipped", why: "exists" } : { outcome: "skipped", why: "code-taken" };
    }

    /* ---- practice, in the sync store, found by the site's account ---- */
    case "progress":
    case "paudio": {
      const [handle, id] = rest.split(":");
      const site = await readJson(store, K.user(handle || ""));
      if (!site || !site.keyHash) return { outcome: "skipped", why: "no-account" };
      if (anotherPerson(verdicts, options, handle, site)) return { outcome: "skipped", why: "other-person" };
      if (kind === "progress") {
        const r = await mergeSyncDoc(site.keyHash, payload, Date.now());
        return r.outcome === "skipped" ? { outcome: "skipped", why: r.why || "exists" } : { outcome: r.outcome };
      }
      return (await writeSyncAudioIfAbsent(site.keyHash, id || "", payload))
        ? { outcome: "written" }
        : { outcome: "skipped", why: "exists" };
    }

    /* ---- indexes: only what is on the site now ---- */
    case "index": {
      const recordOf = INDEXED[rest];
      if (!recordOf || !Array.isArray(value)) return { outcome: "skipped", why: "not-allowed" };
      /** @type {string[]} */
      const there = [];
      for (const id of new Set(value)) {
        if (typeof id === "string" && id && (await store.has(recordOf(id)))) there.push(id);
      }
      /** @type {Outcome} */
      let outcome = { outcome: "skipped", why: "exists" };
      await updateJson(store, key, (/** @type {any} */ cur) => {
        const more = missingFrom(cur, there);
        if (!more.length) return null;
        outcome = cur ? { outcome: "merged" } : { outcome: "written" };
        return (Array.isArray(cur) ? cur : []).concat(more);
      });
      return outcome;
    }
  }
  return { outcome: "skipped", why: "not-allowed" };
}

/**
 * A course's join codes, after the course was written from a file: a code
 * goes back where it is free or already this course's.
 * @param {Store} store
 * @param {any} course
 * @returns {Promise<string[]>}  Codes now in use by another course.
 */
async function restoreCodes(store, course) {
  /** @type {string[]} */
  const taken = [];
  for (const c of [course.code, course.teacherCode]) {
    if (typeof c !== "string" || !c) continue;
    const owner = await readJson(store, K.code(c));
    if (owner === null) await store.set(K.code(c), JSON.stringify(course.id), { onlyIfNew: true });
    else if (owner !== course.id) taken.push(c);
  }
  return taken;
}

/** @param {Request} req */
export default (req) => orgScope.run({ org: null, self: "", orgs: [], wide: false }, () => handle(req));

/** @param {Request} req */
async function handle(req) {
  /* Everything, the setup included, runs inside the try. getStore throws
     outright on a site with no Blobs configuration, and a throw out here
     is not an answer at all: the platform replies 500 with a body that
     isn't JSON, so the app can only report that it couldn't read the
     answer. Inside, the same failure arrives as an error it can name. */
  try {
    const url = new URL(req.url);
    const action = url.searchParams.get("action") || "";
    const store = getStore(STORE);
    const sent = req.method === "POST" ? await req.json().catch(() => null) : null;
    const body = sent && typeof sent === "object" ? sent : {};
    /* Wrong codes and keys, counted by where they come from (0.931): see
       limits.js. Asked before anything is looked up. */
    const place = req.headers.get("x-place") || "";
    const slowDown = () => json({ error: "slow-down" }, 429);
    const TRIES = new Set(["signup", "signin", "whoami", "guest-words", "guest-take", "join-course", "join-space", "email-signin", "email-confirm"]);
    const waiting = !!place && mustWait(place);
    const myKey = req.headers.get("x-key") || "";
    /* A key that has worked here goes on working; a code is a fresh try,
       whoever types it. No other key is even looked up (0.958). */
    const ownKey = !!myKey && hasWorked(place, sha(myKey));
    if (waiting && (myKey ? !ownKey : TRIES.has(action))) return slowDown();
    if (waiting && TRIES.has(action) && action !== "signin" && action !== "whoami") return slowDown();

    /* ================= accounts ================= */

    /*
     * A space's public face (0.543): what its address shows before anyone
     * signs in — its name, logo and colour, or where it moved to. Never its
     * people or material. The logo travels as its data URL, because the
     * image action needs a key.
     */
    if (action === "org-info") {
      await ensureMain(store);
      const slug = String(url.searchParams.get("slug") || "").toLowerCase();
      const id = slug ? await readJson(store, K.slug(slug)) : null;
      const org = typeof id === "string" ? await readJson(store, K.org(id)) : null;
      if (!org) return json({ error: "no-space" }, 404);
      if (org.slug !== slug) return json({ ok: true, moved: org.slug });
      const logoData = org.logo ? (await store.get(K.image(org.logo), { type: "text" }).catch(() => null)) || "" : "";
      return json({ ok: true, org: { ...orgCard(org), logoData, closed: !!org.archived } });
    }

    /*
     * Recording through a link, with no account (0.914): what it asks for,
     * and one recording sent. See recording-links.js for what whoever holds
     * a link can and cannot reach.
     */
    if (action === "guest-words" || action === "guest-take") {
      const token = body.token;
      const link = isToken(token) ? await readJson(store, linkKey(token)) : null;
      if (!link && place) wasWrong(place, `link:${token}`);
      if (!isOpen(link)) return json({ error: "link-closed" }, 404);
      const org = await readJson(store, K.org(link.org));
      const deck = await readJson(store, K.deck(link.deckId));
      if (!org || org.archived || !deck) return json({ error: "link-closed" }, 404);
      const cards = (await readManyJson(store, (deck.cardIds || []).map((/** @type {string} */ x) => K.card(x))))
        .filter((c) => c && c.lang === link.lang).map(workingOf);
      if (action === "guest-words") {
        const by = await readJson(store, K.user(link.by));
        return json({ ok: true, title: deck.title, lang: link.lang, space: org.name || "", by: (by && by.displayName) || "", words: wordsFor(link, cards) });
      }
      const data = String(body.data || "");
      const hash = String(body.hash || "");
      const who = seenName(body.who, NAME_MAX);
      if (!who) return json({ error: "no-name" }, 400);
      if (!data || data.length > MAX_CLIP_BYTES || !isSound(data, hash)) return json({ error: "bad-clip" }, 400);
      const slot = cards.flatMap((c) => slotsOfCard(c)).find((x) => x.key === body.word);
      if (!slot) return json({ error: "word-gone" }, 409);
      if (!(await hasRoom(store, link.org, fileBytes(data.length)))) return json({ error: "link-no-room" }, 413);
      /** @type {any} */
      let r = { error: "link-closed" };
      /* The sound first, under a name nothing reads yet; then the link says
         it is there. Refused after all, it is taken away again. */
      const next = await updateJson(store, linkKey(token), (/** @type {any} */ l) => {
        r = l ? withWaiting(l, slot, { hash, who }) : { error: "link-closed" };
        return "error" in r ? null : r.link;
      });
      if (!next || "error" in r) return json({ error: r.error }, 400);
      await store.set(takeKey(token, r.id), data);
      for (const id of r.dropped) await store.delete(takeKey(token, id)).catch(() => {});
      return json({ ok: true });
    }

    /* Which ways in this site offers (0.933). */
    if (action === "doors") return json({ ok: true, email: mailReady(), signup: signupOpen() });

    /*
     * Signing in by email (0.933; 4a): a code to the address, and then a key
     * of this device's own, beside the one the account was made with. The
     * first answer is the same whether or not anybody has the address.
     */
    if (action === "email-code" || action === "email-signin") {
      const email = addressOf(body.email);
      if (!email) return json({ error: "bad-email" }, 400);
      const handle = await readJson(store, mailKey(email));
      const user = handle ? await readJson(store, K.user(handle)) : null;
      const known = !!user && user.emailOk && user.email === email;
      if (action === "email-code") {
        const r = await sendCode(store, email, "signin", place, known);
        return json(r.body, r.status);
      }
      if (!known || !(await codeRight(store, email, body, "signin", place))) {
        if (!known && place) wasWrong(place, `mail:${email}:${body.code}`);
        return json({ error: "bad-mail-code" }, 403);
      }
      const key = makeKey();
      /** @type {string[]} */
      let over = [];
      await writeJson(store, K.keyOf(sha(key)), user.handle);
      await updateJson(store, K.user(user.handle), (/** @type {any} */ cur) => {
        if (!cur) return null;
        const all = (cur.mailKeys || []).concat([{ hash: sha(key), at: Date.now() }]);
        over = all.slice(0, -MAX_MAIL_KEYS).map((/** @type {any} */ k) => k.hash);
        return { ...cur, mailKeys: all.slice(-MAX_MAIL_KEYS), keySaved: true };
      });
      for (const h of over) await store.delete(K.keyOf(h)).catch(() => {});
      return json({ ok: true, key });
    }

    /*
     * A teacher opening a space of their own (0.933; 3a): the account, the
     * space it runs, and a first course to put things in. They are in at
     * once, and nobody can join until the email is confirmed (5a).
     */
    if (action === "signup-space") {
      if (!signupOpen()) return json({ error: "signup-closed" }, 403);
      await ensureMain(store);
      const displayName = seenName(body.displayName, 40);
      if (!displayName) return json({ error: "name-required" }, 400);
      const email = addressOf(body.email);
      if (!email) return json({ error: "bad-email" }, 400);
      if (body.agreed !== true) return json({ error: "terms-first" }, 400);
      if (await store.get(mailKey(email), { type: "text" })) return json({ error: "email-used" }, 409);
      const day = 24 * 60 * 60 * 1000;
      if (place && !mayAgain(`space:${place}`, 5, day)) return slowDown();
      const today = new Date().toISOString().slice(0, 10);
      let room = false;
      await updateJson(store, "newspaces", (/** @type {any} */ cur) => {
        const n = cur && cur.day === today ? cur.n : 0;
        room = n < NEW_SPACES_A_DAY;
        return room ? { day: today, n: n + 1 } : null;
      });
      if (!room) return json({ error: "full-today" }, 429);

      const id = `o${randomBytes(6).toString("hex")}`;
      /* An address out of their name, with something after it when taken. */
      const plain = displayName.normalize("NFD").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^[^a-z]+|-+$/g, "").slice(0, 28).replace(/-+$/, "");
      const stem = plain.length >= 3 ? plain : "space";
      let slug = "";
      for (let i = 0; i < 6 && !slug; i++) {
        const tried = i === 0 && stem !== "space" ? stem : `${stem}-${randomBytes(i < 4 ? 2 : 5).toString("hex")}`;
        if (slugProblem(tried)) continue;
        if ((await updateJson(store, K.slug(tried), (/** @type {any} */ cur) => (cur ? null : id))) === id) slug = tried;
      }
      if (!slug) return json({ error: "server" }, 500);

      const handles = await readIndex(store, "users");
      const handle = makeHandle(displayName, handles.concat(await readIndex(store, "gone")));
      const key = makeKey();
      const now = Date.now();
      const user = {
        handle, displayName, admin: false, org: id, orgs: [id], created: now, lastSeen: now,
        /* There is no key to save: the email is the way back in. */
        keySaved: true, email, emailOk: false, byEmail: true,
        /* Which terms they agreed to, and when (0.935). */
        terms: { of: TERMS, at: now },
      };
      const inviteCode = makeCode();
      const org = {
        id, slug, formerSlugs: [],
        name: seenName(body.spaceName, 60) || `${displayName}'s space`.slice(0, 60),
        logo: "", colour: "", admins: [handle], inviteCode, created: now,
        limit: FREE_BYTES, selfMade: true, unconfirmed: handle,
        /* The homepage no longer said "free forever" (0.950). */
        ...((await firstOver(store)) ? { late: true } : {}),
      };
      await writeJson(store, K.org(id), org);
      await writeJson(store, K.code(inviteCode), `org:${id}`);
      await indexAdd(store, "orgs", id);
      await writeJson(store, K.user(handle), { ...user, keyHash: sha(key) });
      await writeJson(store, K.keyOf(sha(key)), handle);
      await indexAdd(store, "users", handle);

      const language = String(body.language || "").slice(0, 20);
      if (language) {
        const course = {
          id: `c${randomBytes(6).toString("hex")}`, org: id, title: String(body.courseTitle || "").trim().slice(0, 80) || "My course",
          description: "", language, teachers: [handle], students: [], decks: [],
          code: makeCode(), teacherCode: makeTeacherCode(), created: now,
        };
        await writeJson(store, K.course(course.id), course);
        await writeJson(store, K.code(course.code), course.id);
        await writeJson(store, K.code(course.teacherCode), course.id);
        await indexAdd(store, "courses", course.id);
      }
      await countOne(store, "accounts");
      await countOne(store, "spaces");
      void noteSignup(dataRoot, { name: displayName, space: org.name });
      /* The account is made whether or not the email goes: it can be sent
         again from inside. */
      const sent = await sendCode(store, email, `own:${handle}`, place);
      return json({ ok: true, key, ticket: sent.status === 200 ? /** @type {any} */ (sent.body).ticket : "" });
    }

    /*
     * Making an account (0.543): with a space's invite code or a course
     * code, which decides the space (24b, 23a). The one exception is the
     * very first account on an empty site, which has nobody to be invited
     * by: it goes into Main, and is the owner's.
     */
    if (action === "signup") {
      await ensureMain(store);
      const displayName = seenName(body.displayName, 40);
      if (!displayName) return json({ error: "name-required" }, 400);

      const handles = await readIndex(store, "users");
      const given = String(body.code || "").replace(/\s+/g, "").toLowerCase();
      const target = await codeTarget(store, given);
      if (!target && given && place) wasWrong(place, `code:${given}`);
      if (!target && (given || handles.length)) return json({ error: given ? "bad-code" : "code-required" }, 403);
      const orgId = !target ? MAIN : target.kind === "org" ? target.org.id : orgOf(target.course);
      const org = await readJson(store, K.org(orgId));
      if (!org) return json({ error: "no-space" }, 404);
      if (org.archived) return json({ error: "space-closed" }, 403);
      if (org.unconfirmed) return json({ error: "space-unconfirmed" }, 403);
      const at = String(body.org || "");
      if (at && at !== orgId) return json({ error: "other-space", space: orgCard(org) }, 409);

      const handle = makeHandle(displayName, handles.concat(await readIndex(store, "gone")));
      const key = makeKey();
      const user = {
        handle,
        displayName,
        admin: false,
        org: orgId,
        orgs: [orgId],
        created: Date.now(),
        lastSeen: Date.now(),
        keySaved: false,
      };
      await writeJson(store, K.user(handle), { ...user, keyHash: sha(key) });
      await writeJson(store, K.keyOf(sha(key)), handle);
      await updateJson(store, K.index("users"), (/** @type {any} */ cur) => (cur || []).concat([handle]));
      await countOne(store, "accounts");
      /* Seen today already, so noteHere won't count them again. */
      if (!(target && target.kind === "course" && target.asTeacher)) await countOne(store, "here");
      void noteSignup(dataRoot, "code");
      /* A course code puts them on the course, as the code says. */
      if (target && target.kind === "course") {
        const as = target.asTeacher ? "teachers" : "students";
        await updateJson(store, K.course(target.course.id), (/** @type {Course | null} */ c) =>
          c && !c[as].includes(handle) ? { ...c, [as]: c[as].concat([handle]) } : null
        );
      }
      // The key is shown once and cannot be read back from the digest.
      /* A new account runs no space, so it has a link, teacher or not (0.783). */
      return json({
        ok: true,
        user: {
          ...withoutMemberships(user),
          org: orgCard(org),
          orgs: [orgCard(org)],
          keyOnly: false,
          linkKey: await ensureLink(store, user),
          syncToken: sha(key),
        },
        key,
      });
    }

    /*
     * Signing in, and asking who you are (memberships). The space answered
     * is the one asked for (the address open, or the one last used on the
     * device) when the account is in it and may use it, and otherwise the
     * first that it may. Signing in at a space you're not in is no longer
     * refused: you land in your own (A2). An account with no space it may
     * use gets in only with a code that gives it one — the invitation it
     * followed. An App admin may open any address (35a), as before.
     */
    if (action === "signin" || action === "whoami") {
      await ensureMain(store);
      await repairAdminMemberships(store);
      const found = await currentUser(req, store);
      if (!found) {
        const tried = req.headers.get("x-key");
        if (tried && place) wasWrong(place, `key:${tried}`);
        return json({ error: "bad-key" }, 401);
      }
      workedHere(place, myKey, found);
      /* Suspended across the whole app by the super admin (0.578). */
      if (!found.admin && found.suspendedApp) return json({ error: "suspended-app" }, 403);
      /* No sign-in link for whoever runs a space or is the App admin
         (0.638, 0.783). Its own code (0.640) is refused for them whether or
         not the app says it came by link, and someone who has come to run a
         space loses theirs. */
      const only = await keyOnly(store, found);
      const byLink = !!found.linkHash && sha(req.headers.get("x-key") || "") === found.linkHash;
      if (only && found.linkHash) await dropLink(store, found);
      if ((url.searchParams.get("via") === "link" || byLink) && only) return json({ error: "key-only" }, 403);
      /* Their own link code, for their account page; and where their practice
         is kept, which a device signed in by link cannot work out from the
         code it holds. */
      const linkKey = only ? "" : await ensureLink(store, found);
      const syncToken = found.keyHash || "";
      /** @type {any} */
      let me = found;
      let { orgDocs, active } = await standingOf(store, me);
      const code = String(url.searchParams.get("code") || "").replace(/\s+/g, "").toLowerCase();
      if (!me.admin && !active.length && code) {
        if (waiting) return slowDown();
        const joined = await joinByCode(store, me, code);
        if (joined.body.error === "bad-code" && place) wasWrong(place, `code:${code}`);
        if (joined.ok) {
          me = (await readJson(store, K.user(me.handle))) || me;
          ({ orgDocs, active } = await standingOf(store, me));
        }
      }
      if (!me.admin && !active.length) {
        /* Suspended in, removed from or gone from every space they are in
           (0.578): they still sign in, to a page that says so and takes an
           invitation or a course code. Only every space closed signs out. */
        const stranded = memberOf(me)
          .map((id) => ({ id, was: suspensionIn(me, id), doc: orgDocs.get(id) }))
          .filter((x) => x.was && x.doc && !x.doc.archived)
          .map((x) => ({ space: orgCard(x.doc), why: String(x.was.why || "suspended") }));
        if (!stranded.length) return json({ error: "space-closed" }, 403);
        await touch(store, me, "lastSeen");
        return json({
          ok: true,
          user: {
            ...withoutMemberships(me),
            suspended: undefined,
            org: stranded[0].space,
            orgAdmin: false,
            orgs: [],
            stranded,
            keyOnly: only,
            linkKey,
            syncToken,
            ...ownEmail(me, req.headers.get("x-key") || ""),
          },
        });
      }
      const at = String(url.searchParams.get("org") || "");
      const landId = me.admin ? orgOf(me) : at && active.includes(at) ? at : active[0];
      const org = orgDocs.get(landId) || (await readJson(store, K.org(landId)));
      await touch(store, me, "lastSeen");
      await noteHere(store, me).catch((err) => console.error("visit not counted:", err.message));
      /* The App admin's own spaces too (0.574), so the app can tell them
         from a space they are only trying. */
      const shown = me.admin ? memberOf(me).filter((id) => orgDocs.get(id)) : active;
      return json({
        ok: true,
        user: {
          ...withoutMemberships(me),
          suspended: undefined,
          org: org ? orgCard(org) : { id: MAIN, slug: MAIN, name: "Main", logo: "", colour: "" },
          orgAdmin: !!org && (org.admins || []).includes(me.handle),
          /* Whether they run each space too (0.610), so Where you are can
             offer Admin on a space other than the one here. */
          orgs: shown
            .map((id) => orgDocs.get(id))
            .filter(Boolean)
            .map((o) => ({ ...orgCard(o), runs: (o.admins || []).includes(me.handle) })),
          keyOnly: only,
          linkKey,
          syncToken,
          ...ownEmail(me, req.headers.get("x-key") || ""),
        },
      });
    }

    const me = await currentUser(req, store);
    if (!me) {
      /* A key tried here rather than at sign-in is a key tried. */
      const tried = req.headers.get("x-key");
      if (tried && place) wasWrong(place, `key:${tried}`);
      return place && mustWait(place) ? slowDown() : json({ error: "bad-key" }, 401);
    }
    workedHere(place, myKey, me);
    if (!me.admin && me.suspendedApp) return json({ error: "suspended-app" }, 403);
    const mine = me.handle;
    const iAmAdmin = !!me.admin;

    /*
     * The spaces this account may act in right now (memberships): in, not
     * suspended there (64a), and the space not closed (62a). With none, it
     * can do nothing but join one by a code. App admins act anywhere.
     */
    /* Your own email (0.933): a code goes to it, and typing that makes it
       yours. Your account's business, so it needs no space. */
    /* Leaving an address takes a code sent to it (0.958). */
    if (action === "email-old") {
      const own = /** @type {any} */ (me);
      if (!own.emailOk) return json({ error: "no-old-email" }, 400);
      if (body.code === undefined) {
        const r = await sendCode(store, own.email, `old:${mine}`, place);
        return json(r.body, r.status);
      }
      if (waiting) return slowDown();
      if (!(await codeRight(store, own.email, body, `old:${mine}`, place))) return json({ error: "bad-mail-code" }, 403);
      await updateJson(store, K.user(mine), (/** @type {any} */ cur) =>
        cur ? { ...cur, emailPass: { key: sha(myKey), until: Date.now() + PASS_MS } } : null);
      return json({ ok: true });
    }
    if ((action === "email-set" || action === "email-confirm" || (action === "email-remove" && !/** @type {any} */ (me).byEmail)) && !mayMoveEmail(me, myKey)) {
      return json({ error: "old-email-first" }, 403);
    }
    if (action === "email-set") {
      const email = addressOf(body.email);
      if (!email) return json({ error: "bad-email" }, 400);
      /* New addresses, so these emails could go to anybody (32a). */
      if (!mayAgain(`mail-own:${mine}`, 10, 24 * 60 * 60 * 1000)) return json({ error: "mail-day" }, 429);
      const r = await sendCode(store, email, `own:${mine}`, place);
      /* Not confirmed yet: a wrong address is put right by writing another. */
      if (r.status === 200 && !(/** @type {any} */ (me).emailOk)) {
        await updateJson(store, K.user(mine), (/** @type {any} */ cur) => (cur && !cur.emailOk ? { ...cur, email } : null));
      }
      return json(r.body, r.status);
    }
    if (action === "email-confirm") {
      const email = addressOf(body.email);
      if (!email || !(await codeRight(store, email, body, `own:${mine}`, place))) return json({ error: "bad-mail-code" }, 403);
      if (!(await claimEmail(store, me, email))) return json({ error: "email-used" }, 409);
      return json({ ok: true, email });
    }
    if (action === "email-remove") {
      const own = /** @type {any} */ (me);
      /* An account made with an email has no other way in. */
      if (own.byEmail) return json({ error: "email-needed" }, 403);
      await dropMail(store, own, true);
      await updateJson(store, K.user(mine), (/** @type {any} */ cur) => {
        if (!cur) return null;
        const { email: _e, emailOk: _o, mailKeys: _m, emailPass: _p, ...rest } = cur;
        return rest;
      });
      return json({ ok: true });
    }

    const { active } = await standingOf(store, me);
    if (!iAmAdmin && !active.length && !JOINS.has(action) && !STRANDED_MAY.has(action)) {
      return json({ error: memberOf(me).some((id) => suspensionIn(me, id)) ? "suspended" : "space-closed" }, 403);
    }

    /* The org this request acts in (B3): for a member, the one named by
       x-org when they may act there, else the first they may; for an App
       admin, the one named by x-org when it exists. From here on the
       readers answer null for anything in another org — except in the few
       actions that read across every space the caller is in (WIDE). */
    await ensureMain(store);
    await sweepStudentMySpace(store);
    const asked = String(req.headers.get("x-org") || "");
    let acting = orgOf(me);
    if (iAmAdmin) {
      if (asked && (await readJson(store, K.org(asked)))) acting = asked;
    } else {
      acting = asked && active.includes(asked) ? asked : active[0] || orgOf(me);
    }
    const scope = orgScope.getStore();
    if (scope) {
      scope.org = acting;
      scope.self = mine;
      /* The App admin reads across their own spaces like any member
         (0.577); in a space they only try, that space alone. */
      scope.orgs = iAmAdmin ? (memberOf(me).includes(acting) ? active : [acting]) : active;
      scope.wide = WIDE.has(action);
    }
    /* Who runs the space this request acts in (0.544): its space admins,
       acting in their own space, and App admins anywhere. A space admin is
       never an App admin: everything that was the App admin's alone stays
       so unless it is named for space admins below. */
    const actingOrgDoc = await readJson(store, K.org(acting));
    const iRunThis = !!actingOrgDoc && active.includes(acting) && (actingOrgDoc.admins || []).includes(mine);
    const iManage = iAmAdmin || iRunThis;
    /* The App admin in a space their account is not in tries it as a
       learner (0.574): every course there is dealt to them, and no roster
       or membership changes. */
    const trying = iAmAdmin && !memberOf(me).includes(acting);
    /** Names for handles whose accounts were deleted (0.544): what they made keeps their name. */
    async function nameTheGone(/** @type {Record<string, string>} */ nameOf, /** @type {string[]} */ handles) {
      for (const h of [...new Set(handles)]) {
        if (!h || (nameOf[h] && nameOf[h] !== h)) continue;
        const g = await readJson(store, K.gone(h));
        if (g && g.displayName) nameOf[h] = g.displayName;
      }
    }
    /** Rows read straight off an index, with another org's blanked (kept in place, so ids still line up). */
    const here = (/** @type {any[]} */ rows) => rows.map((r) => (r && inScope(r) ? r : null));

    /* Stamped where a teaching action has gone through, never where one was
       merely attempted: a save refused as not-yours is not work done. Which
       is why this is called at each one's success rather than once up here
       off a list of action names — the list would be right about what was
       asked for and wrong about what happened. Every action that writes a
       card or a deck ends with it. */
    const taught = () => touch(store, me, "lastTaught", [acting]);

    /* The app's word that a session was practiced. Learning happens on the
       device and syncs as an opaque document, so this is the only way the
       server can know it happened at all. Sent at most once every few
       minutes, so it is one small write however long the session runs.
       The app says which spaces the session's cards came from; a build
       older than memberships doesn't, and its practice counts where the
       request acts. */
    if (action === "practiced") {
      const said = Array.isArray(body.orgs) ? body.orgs.map(String) : null;
      const where = said ? said.filter((/** @type {string} */ o) => memberOf(me).includes(o)) : [acting];
      const day = (/** @type {number} */ t) => new Date(t).toISOString().slice(0, 10);
      if (day(Number(/** @type {any} */ (me).lastLearned) || 0) !== day(Date.now())) await countOne(store, "practised");
      await touch(store, me, "lastLearned", where);
      return json({ ok: true });
    }

    /* The practice reminder (0.882): your own, and nobody else's to see. */
    if (action === "reminder") {
      const held = await reminderOf(mine);
      return json({
        publicKey: await publicKey(),
        reminder: held && { days: held.days, time: held.time, after: held.after, endpoint: held.endpoint },
      });
    }
    if (action === "reminder-save") {
      const given = reminderFrom(body, `https://${url.host}`);
      if (!given) return json({ error: "bad-reminder" }, 400);
      await saveReminder(mine, given);
      return json({ ok: true });
    }
    if (action === "reminder-move") {
      await moveReminder(mine, body);
      return json({ ok: true });
    }
    if (action === "reminder-drop") {
      await dropReminder(mine);
      return json({ ok: true });
    }

    /* Closing your own account: everything the server holds about you,
       including the decks you made. Cards on the device are the person's
       own business and stay there until they clear them. The same walk an
       administrator removing somebody does, which is why it is one
       function rather than two that drifted. */
    if (action === "delete-account") {
      await wipeAccount(store, mine);
      return json({ ok: true });
    }

    if (action === "rename") {
      const displayName = seenName(body.displayName, 40);
      if (!displayName) return json({ error: "name-required" }, 400);
      /* Conditional, so a membership written at the same moment is kept (0.580). */
      await updateJson(store, K.user(mine), (/** @type {any} */ cur) => (cur ? { ...cur, displayName } : null));
      return json({ ok: true, displayName });
    }

    /*
     * "Something about this question is wrong."
     *
     * Anyone signed in may send one: the people who meet a bad card are
     * the students, and a student who has to find a teacher to tell is a
     * student who does not tell. The reporter's name is copied in beside
     * their handle, so the report still says who sent it after the account
     * is gone.
     */
    if (action === "report-flag") {
      const kind = String(body.kind || "");
      if (!FLAG_KINDS.includes(kind)) return json({ error: "bad-flag" }, 400);
      const note = String(body.note || "").trim().slice(0, FLAG_NOTE_MAX);
      /* "Something else" is the option that says nothing by itself. Sent
         empty it is a report nobody can act on, so it is refused here as
         well as disabled in the app. */
      if (kind === "other" && !note) return json({ error: "note-required" }, 400);

      /* The card as it stood when the flag was sent, so that reading the
         report later can say whether it has moved since. Its revision, not
         a copy: what an administrator needs to know is "is this still the
         card they were looking at", and one number answers that.

         `cardKnown` is whether the site held the card at all when the
         report arrived. A card already gone by then and one deleted since
         are both missing when the report is read, and only one of them is
         news to whoever is reading it. */
      const cardId = cardIdOf(String(body.cardId || "").slice(0, 64));
      const flagged = cardId ? await readCard(store, cardId) : null;
      /* A card in My space is its owner's to fix, not to report (0.545).
         Read unscoped (0.557): to anyone but its owner a My space card reads
         as missing, and a missing card is otherwise reportable. */
      const raw = cardId && !flagged ? await readJson(store, K.card(cardId)) : flagged;
      if (raw && raw.personal) return json({ error: "not-reportable" }, 400);
      const shots = shotsFrom(body.shots);
      if (typeof shots === "string") return json({ error: shots }, 400);
      if (!mayReport(mine)) return json({ error: "reports-day" }, 429);
      const details = detailsFrom(body.details);

      const flag = {
        id: randomBytes(8).toString("hex"),
        /* The card's own space: a learner's report reads across all of
           theirs (memberships), so the space it goes to is the card's. */
        org: flagged ? orgOf(flagged) : acting,
        kind,
        note,
        handle: mine,
        handleName: me.displayName || mine,
        cardId,
        cardKnown: !!flagged,
        cardRev: flagged ? flagged.rev || 1 : 0,
        exercise: String(body.exercise || "").slice(0, 40),
        subId: body.subId ? String(body.subId).slice(0, 64) : null,
        language: String(body.language || "").slice(0, 20),
        prompt: String(body.prompt || "").slice(0, 200),
        meaning: String(body.meaning || "").slice(0, 200),
        /* Where the card reached the learner from, so a bad batch can be
           found by the deck rather than one report at a time. Empty on a
           card the learner made, and on every report sent by a build older
           than this. */
        courseId: String(body.courseId || "").slice(0, 64),
        deckId: String(body.deckId || "").slice(0, 64),
        /* What they put and what the app made of it. "It marked me wrong"
           cannot be acted on without the answer it marked; with it, most
           reports name their own bug.

           The verdict is checked against the list rather than stored as
           sent: an unknown word here would reach the export as a word
           nothing can read, exactly as an open `kind` would. */
        answer: String(body.answer || "").slice(0, 200),
        verdict: FLAG_VERDICTS.includes(String(body.verdict)) ? String(body.verdict) : "",
        expected: String(body.expected || "").slice(0, 200),
        release: String(body.release || "").slice(0, 40),
        /* Which filled sentence it was, where the card is a frame — the
           fingerprint its review is kept in, so a teacher reading this can
           strike that one sentence and nothing else. See review.ts. */
        ...(isSentenceKey(body.sentence) ? { sentence: body.sentence } : {}),
        /* What the learner was looking at (0.612): the question as shown,
           the phrase, the answers offered, the nouns a counted number had
           to choose from. Plain text, kept only where sent. */
        ...Object.fromEntries(
          ["shown", "phrase", "options", "nouns"]
            .map((k) => [k, String(body[k] || "").slice(0, 400)])
            .filter(([, v]) => v),
        ),
        ...(shots.length ? { shots: shots.length } : {}),
        ...(details ? { details } : {}),
        device: String(req.headers.get("user-agent") || "").slice(0, 300),
        at: Date.now(),
      };
      await keepShots(store, flag.id, shots);
      await writeJson(store, K.flag(flag.id), flag);

      /* Newest last, the way every other index here grows. Trimmed on the
         way in rather than on the way out, so the list an administrator
         reads is never one the server would have refused to keep. */
      /** @type {string[]} */
      let dropped = [];
      await updateJson(store, K.index("flags"), (/** @type {string[] | null} */ cur) => {
        const ids = (cur || []).filter((x) => x !== flag.id).concat([flag.id]);
        dropped = ids.slice(0, Math.max(0, ids.length - MAX_FLAGS));
        return ids.slice(dropped.length);
      });
      for (const id of dropped) {
        await store.delete(K.flag(id)).catch(() => {});
        await forgetShots(store, id);
      }
      return json({ ok: true, id: flag.id });
    }

    /*
     * Feedback about the app (0.552), from the You menu. Anyone signed in
     * may send it; only the App admin reads it, in Super admin → Reports —
     * a space admin never sees it. It carries the space and where in the
     * app it was sent from. Both kinds need words.
     */
    /*
     * Everything about the sender that tells where a problem came from
     * (0.646), copied in as it stood when they wrote, since a name, a role
     * or a roster can change before anyone reads it: the space's name,
     * what they are in it, every course they are on there with its
     * language and their role, and the course and deck of the question on
     * screen if they were practising. What the app says about the device
     * is kept as sent, short and plain.
     */
    async function feedbackContext() {
      const courses = (await everyCourse(store))
        .filter((c) => inCourse(c, mine))
        .map((c) => ({
          id: c.id,
          title: String(c.title || ""),
          language: String(c.language || ""),
          roles: /** @type {string[]} */ ([]).concat(isTeacher(c, mine) ? ["teacher"] : [], isStudent(c, mine) ? ["student"] : []),
        }));
      const role = trying
        ? "App admin, trying the space as a learner"
        : iAmAdmin
          ? "App admin"
          : iRunThis
            ? "Space admin"
            : courses.some((c) => c.roles.includes("teacher"))
              ? "Teacher"
              : "Learner";
      const raw = body.context && typeof body.context === "object" ? body.context : {};
      /** @param {unknown} v @param {number} n */
      const cut = (v, n) => String(v == null ? "" : v).slice(0, n);
      const courseId = cut(raw.courseId, 64);
      const moduleId = cut(raw.deckId, 64);
      const course = courseId ? await readCourse(store, courseId) : null;
      const module = moduleId ? await readModule(store, moduleId) : null;
      const context = Object.fromEntries(
        Object.entries({
          courseId,
          courseTitle: course ? String(course.title || "") : "",
          deckId: moduleId,
          deckTitle: module ? String(module.title || "") : "",
          cardId: cut(raw.cardId, 64),
          exercise: cut(raw.exercise, 40),
          language: cut(raw.language, 20),
          question: cut(raw.question, 200),
          langsOff: Array.isArray(raw.langsOff) ? raw.langsOff.slice(0, 20).map((/** @type {unknown} */ x) => cut(x, 20)).join(", ") : "",
          screenSize: cut(raw.screenSize, 20),
          installed: raw.installed === true ? "yes" : raw.installed === false ? "no" : "",
          online: raw.online === true ? "yes" : raw.online === false ? "no" : "",
          locale: cut(raw.locale, 20),
        }).filter(([, v]) => v),
      );
      return {
        spaceName: actingOrgDoc ? String(actingOrgDoc.name || "") : "",
        role,
        courses,
        ...(Object.keys(context).length ? { context } : {}),
        device: String(req.headers.get("user-agent") || "").slice(0, 300),
      };
    }

    if (action === "send-feedback") {
      const kind = String(body.kind || "");
      if (!FEEDBACK_KINDS.includes(kind)) return json({ error: "bad-feedback" }, 400);
      const note = String(body.note || "").trim().slice(0, FLAG_NOTE_MAX);
      if (!note) return json({ error: "note-required" }, 400);
      const shots = shotsFrom(body.shots);
      if (typeof shots === "string") return json({ error: shots }, 400);
      if (!mayReport(mine)) return json({ error: "reports-day" }, 429);
      const details = detailsFrom(body.details);
      const item = {
        id: randomBytes(8).toString("hex"),
        org: acting,
        kind,
        note,
        handle: mine,
        handleName: me.displayName || mine,
        screen: String(body.screen || "").slice(0, 80),
        release: String(body.release || "").slice(0, 40),
        ...(await feedbackContext()),
        ...(shots.length ? { shots: shots.length } : {}),
        ...(details ? { details } : {}),
        at: Date.now(),
      };
      await keepShots(store, item.id, shots);
      await writeJson(store, K.feedback(item.id), item);
      /** @type {string[]} */
      let dropped = [];
      await updateJson(store, K.index("feedback"), (/** @type {string[] | null} */ cur) => {
        const ids = (cur || []).filter((x) => x !== item.id).concat([item.id]);
        dropped = ids.slice(0, Math.max(0, ids.length - MAX_FLAGS));
        return ids.slice(dropped.length);
      });
      for (const id of dropped) {
        await store.delete(K.feedback(id)).catch(() => {});
        await forgetShots(store, id);
      }
      if (kind === "content") void noteContentReport();
      return json({ ok: true, id: item.id });
    }

    /* One-time promotion, so the first admin can exist at all. */
    if (action === "claim-admin") {
      if (mustWait("admin-key", MAX_WRONG_ADMIN)) return slowDown();
      if (!process.env.ADMIN_KEY || String(body.adminKey || "") !== process.env.ADMIN_KEY) {
        wasWrong("admin-key", String(body.adminKey || ""));
        return json({ error: "not-allowed" }, 401);
      }
      await updateJson(store, K.user(mine), (/** @type {any} */ cur) => (cur ? { ...cur, admin: true } : null));
      if (!me.admin) void noteAdmin(me.displayName || mine, mine);
      return json({ ok: true });
    }

    /* ================= decks ================= */

    if (action === "create-deck") {
      const title = String(body.title || "").trim().slice(0, 60);
      if (!title) return json({ error: "title-required" }, 400);
      /* My space (0.545): anyone may make a personal deck; a deck of the
         space is made by its teachers, space admins and App admins (33a). */
      /* Since 0.550, students make nothing at all: My space too is for those
         who teach or run the space. */
      const personal = body.personal === true;
      if (!iManage && !(await everyCourse(store)).some((c) => isTeacher(c, mine))) {
        return json({ error: "not-teaching" }, 403);
      }
      const id = `d${randomBytes(6).toString("hex")}`;
      const module = {
        id,
        org: acting,
        ...(personal ? { personal: true, practise: true } : {}),
        owner: mine,
        title,
        description: String(body.description || "").slice(0, 300),
        lang: String(body.lang || "").slice(0, 20),
        version: 1,
        courses: [],
        cardIds: [],
        updated: Date.now(),
        editedBy: mine,
      };
      await writeJson(store, K.deck(id), module);
      await indexAdd(store, "decks", id);
      await taught();
      return json({ ok: true, deck: module });
    }

    /* ---- cards, owned by whoever made them ---- */

    /* ================= cards =================

       A card belongs to whoever made it, not to a deck. Decks hold ids,
       so one card can sit in several without being copied — which is
       what makes a library rather than a pile of duplicates. */

    /** @param {string} id */
    async function loadCard(id) {
      return readCard(store, id);
    }

    /* Which decks hold a card. Kept on the card itself (inDecks) so that
       saving or deleting one card touches only the decks it is actually in,
       instead of reading every deck on the site. Cards saved before the
       index existed are found the slow way once, and gain it on their next
       save. */
    /**
     * @param {Card} card
     * @returns {Promise<string[]>}
     */
    async function modulesHolding(card) {
      if (Array.isArray(card.inDecks)) return card.inDecks;
      const moduleIds = await readIndex(store, "decks");
      const rows = await readManyJson(store, moduleIds.map((id) => K.deck(id)));
      return rows.filter((d) => d && (d.cardIds || []).includes(card.id)).map((d) => d.id);
    }

    /* Take a card out of the decks that hold it. One read-modify-write per
       deck, grouped so deleting twenty cards from one deck is one write. */
    /** @param {Map<string, Set<string>>} removals deckId -> the cards to take out */
    async function pullFromModules(removals) {
      for (const [did, cardIds] of removals) {
        /* Against whatever the deck holds at the moment of writing, so a
           card added to it while this was running is not carried off by a
           deletion that never knew about it — see updateJson. */
        await updateJson(store, K.deck(did), (d) => {
          if (!d) return null;
          const next = (d.cardIds || []).filter((/** @type {string} */ x) => !cardIds.has(x));
          if (next.length === (d.cardIds || []).length) return null;
          return {
            ...d,
            cardIds: next,
            cardCount: next.length,
            version: (d.version || 1) + 1,
            updated: Date.now(),
          };
        });
      }
    }

    /*
     * Say that this person's values have changed.
     *
     * A card that fills a variable belongs to no deck — that is the point
     * of it: it is borrowed by whichever phrase has a hole of that name —
     * so writing one moves nothing a student's device compares against.
     * This is what moves, and my-material folds it into the version it
     * hands out.
     * @param {string} owner
     */
    async function bumpFills(/** @type {string} */ owner) {
      if (!owner) return;
      const at = (await readJson(store, K.fillsRev(owner))) || {};
      await writeJson(store, K.fillsRev(owner), {
        rev: (Number(at.rev) || 0) + 1,
        updated: Date.now(),
      });
    }

    /**
     * Which systems one person has, by kind and language.
     *
     * A tiny index beside the systems themselves, because every question
     * anybody asks is "the numbers of this language, by this teacher" and
     * answering it by reading every system on the site would be reading
     * the whole shelf to find one book.
     * @param {string} owner
     */
    async function systemIndex(owner) {
      const held = (await readJson(store, K.mySystems(owner))) || {};
      return {
        numbers: (held.numbers && typeof held.numbers === "object") ? held.numbers : {},
        times: (held.times && typeof held.times === "object") ? held.times : {},
        /* Whether the old number cards have already been read. A stamp
           rather than a thing to work out, because every student's device
           asks this question on every poll and the honest answer costs a
           read of the teacher's whole collection. */
        seeded: !!held.seeded,
      };
    }

    /**
     * @param {string} owner
     * @param {string[]} langs
     */
    async function systemsOf(owner, langs) {
      const index = await systemIndex(owner);
      /** @type {string[]} */
      const keys = [];
      for (const lang of langs) {
        if (index.numbers[lang]) keys.push(K.numSys(index.numbers[lang]));
        if (index.times[lang]) keys.push(K.timeSys(index.times[lang]));
      }
      if (!keys.length) return [];
      const rows = await readManyJson(store, keys, EVENTUAL);
      return rows.filter(Boolean);
    }

    /**
     * Which of each deck's number parts its students would get nothing
     * from, keyed by deck id — the parts as the deck stores them.
     *
     * A deck names its parts and a student's device builds them out of the
     * teachers' numbers, so a part whose words are not all written yet is a
     * part that sends nothing: no question on it, and none of the words it
     * would have brought. The deck went on saying "5 number parts" all the
     * same, and a deck of numbers nobody had written read as full while its
     * students were told there was nothing to practise.
     *
     * Read the way the device reads it: the numbers of everyone whose
     * material reaches a student of a course that holds the deck — the
     * deck's owner, and each such course's teachers and the owners of its
     * other decks — in the deck's language, each with its clock, and a part
     * open where rangeChecks opens it in any of them. A part stored under
     * its old name is ready only when every part it became is.
     * @param {Module[]} modules
     * @param {Course[]} courses  Every course on the site.
     * @returns {Promise<Map<string, string[]>>}
     */
    async function partsWaiting(modules, courses) {
      /** @type {Map<string, string[]>} */
      const out = new Map();
      const withParts = modules.filter((d) => (d.parts || []).length);
      if (!withParts.length) return out;
      /* A deck's owner, for the decks beside these in their courses that
         are not in this list. */
      const ownerOf = new Map(modules.map((d) => [d.id, d.owner]));
      const beside = courses.filter((c) => withParts.some((d) => (c.decks || []).includes(d.id)));
      const unknown = [...new Set(beside.flatMap((c) => c.decks || []))].filter((id) => !ownerOf.has(id));
      (await readManyJson(store, unknown.map((id) => K.deck(id)))).forEach((d, i) => {
        if (d) ownerOf.set(unknown[i], d.owner);
      });

      /** @type {Map<string, Promise<Set<string>>>} */
      const openFor = new Map();
      /** What one person's numbers, in one language, open. */
      const opens = (/** @type {string} */ owner, /** @type {string} */ lang) => {
        const at = `${owner} ${lang}`;
        const held = openFor.get(at);
        if (held) return held;
        const work = (async () => {
          const index = await systemIndex(owner);
          const [numbers, times] = await Promise.all([
            index.numbers[lang] ? readJson(store, K.numSys(index.numbers[lang])) : null,
            index.times[lang] ? readJson(store, K.timeSys(index.times[lang])) : null,
          ]);
          const sys = numbers ? readNumberSystem(numbers) : null;
          const clock = times ? readTimeSystem(times) : null;
          return new Set(
            rangeChecks(
              composerFor(lang),
              sys,
              timeComposerFor(lang),
              clock && sys && clock.numberSystemId === sys.id ? clock : null,
            )
              .filter((c) => c.open)
              .map((c) => c.range.id),
          );
        })();
        openFor.set(at, work);
        return work;
      };

      /* The decks of each course that holds one of these, for asking whose
         numbers that course uses — see wordSetPick. */
      /** @type {Map<string, Module>} */
      const moduleById = new Map(modules.map((d) => [d.id, d]));
      const besideIds = [...new Set(beside.flatMap((c) => c.decks || []))].filter((id) => !moduleById.has(id));
      (await readManyJson(store, besideIds.map((id) => K.deck(id)))).forEach((d) => {
        if (d) moduleById.set(d.id, d);
      });
      for (const d of withParts) {
        const holding = courses.filter((c) => (c.decks || []).includes(d.id));
        const lang = d.lang || (holding[0] && holding[0].language) || "";
        /* Whose numbers the deck's students get: the one set each course
           holding it uses (0.696), and its owner's where no course holds
           it yet. Every teacher's used to count, which sent students each
           number once per teacher. */
        /** @type {string[]} */
        const whose = [];
        for (const c of holding) {
          const decks = liveDecksOf(c, (c.decks || []).map((id) => moduleById.get(id)).filter(Boolean));
          const { handle } = await wordSetPick(c, "numbers", decks, loadCard);
          if (handle) whose.push(handle);
        }
        if (!whose.length && d.owner) whose.push(d.owner);
        /** @type {Set<string>} */
        const open = new Set();
        for (const ids of await Promise.all(whose.map((h) => opens(h, lang)))) for (const id of ids) open.add(id);
        out.set(
          d.id,
          (d.parts || []).filter((p) => {
            const now = partsNow([p]);
            return !now.length || !now.every((id) => open.has(id));
          }),
        );
      }
      return out;
    }

    /* ================= word sets in a space, and on a course (0.696) =================

       A word set — a language's numbers, its pronouns — is written by one
       teacher. Shared with a space, it is listed in the space's Material
       beside every other teacher's, and any teacher there may edit it. A
       course uses one teacher's set of each kind, chosen on the course; so
       two teachers' versions of "he" never reach the same students. See
       DECISIONS.md, "One word set per course". */

    /* The word sets made of cards, and the category their cards carry: a
       language's pronouns, and Arabic's endings (0.851). The same rules for
       both — one teacher's set of each kind per course, shared with the
       space as cards, editable by any teacher there. */
    /** @type {Record<string, string>} */
    const CARD_SETS = { pronouns: "pronoun", endings: "ending" };
    /** Which card-backed set a card belongs to, if any. @param {any} c @returns {"pronouns" | "endings" | ""} */
    const setKindOfRec = (c) => {
      if (!c || !String(c.person || "")) return "";
      if (c.category === CARD_SETS.pronouns) return "pronouns";
      if (c.category === CARD_SETS.endings) return "endings";
      return "";
    };

    /** The decks of a course its students get: a path unit only where it is published. */
    const liveDecksOf = (/** @type {Course} */ course, /** @type {any[]} */ decks) =>
      decks.filter((d) => d && (course.decks || []).includes(d.id) && (!d.unit || isLiveIn(course, d.id)));

    /** @type {Map<string, Promise<any>>} */
    const numbersHeld = new Map();
    /** One person's numbers in one language, read once a request. */
    const numbersOf = (/** @type {string} */ owner, /** @type {string} */ lang) => {
      const at = `${owner} ${lang}`;
      if (!numbersHeld.has(at)) {
        numbersHeld.set(at, (async () => {
          const index = await systemIndex(owner);
          return index.numbers[lang] ? readJson(store, K.numSys(String(index.numbers[lang]))) : null;
        })());
      }
      return /** @type {Promise<any>} */ (numbersHeld.get(at));
    };

    /** The one order sets are put in: the earliest written first, and on a
        tie the handle that sorts first. Used by reachingSets and by
        schoolWordSet (0.713). */
    const firstWritten = (/** @type {{ handle: string, at: number }} */ a, /** @type {{ handle: string, at: number }} */ b) =>
      a.at - b.at || a.handle.localeCompare(b.handle);

    /**
     * Whose sets of one kind reach a course now, the earliest written first.
     *
     * Numbers reach it through a deck that holds number parts, from that
     * deck's owner (or the teacher it named before 0.696); pronouns through
     * their cards in its decks. The first is what the course uses until a
     * teacher chooses (6a): it is the set its students had first.
     * @param {Course} course
     * @param {"numbers" | "pronouns" | "endings"} kind
     * @param {any[]} decks  The course's decks its students get.
     * @param {(id: string) => Promise<any>} cardOf
     * @returns {Promise<{ handle: string, at: number }[]>}
     */
    async function reachingSets(course, kind, decks, cardOf) {
      const lang = course.language || "";
      /** @type {Map<string, number>} */
      const first = new Map();
      const note = (/** @type {string} */ h, /** @type {number} */ t) => {
        if (h && (!first.has(h) || t < Number(first.get(h)))) first.set(h, t);
      };
      if (kind === "numbers") {
        for (const d of decks) {
          if (!(d.parts || []).length) continue;
          const h = d.numbersFrom || d.owner;
          const sys = await numbersOf(h, d.lang || lang);
          if (sys) note(h, Number(sys.created) || 0);
        }
      } else {
        for (const d of decks) {
          for (const id of d.cardIds || []) {
            const c = await cardOf(id);
            if (setKindOfRec(c) === kind && !c.personal && (!lang || c.lang === lang)) note(c.owner, Number(c.created) || 0);
          }
        }
      }
      return [...first]
        .map(([handle, at]) => ({ handle, at }))
        .sort(firstWritten);
    }

    /**
     * Whose set of one kind a course's students get: the teacher chosen on
     * the course, or else the earliest of those reaching it.
     * @param {Course} course
     * @param {"numbers" | "pronouns" | "endings"} kind
     * @param {any[]} decks
     * @param {(id: string) => Promise<any>} cardOf
     */
    async function wordSetPick(course, kind, decks, cardOf) {
      const chosen = String(((/** @type {any} */ (course).wordSets || {})[kind]) || "");
      const reaching = await reachingSets(course, kind, decks, cardOf);
      /* The school's set (0.713): one per kind and language in a space, the
         first written. A course's stored choice is no longer read; where
         the space has no set of the kind, the earliest reaching it. */
      const school = orgOf(course) === acting ? await schoolWordSet(kind, course.language || "") : null;
      return { handle: school || (reaching[0] ? reaching[0].handle : ""), chosen: !!chosen, reaching };
    }

    /** @type {Promise<Awaited<ReturnType<typeof spaceWordSets>>> | null} */
    let spaceSetsHeld = null;
    /**
     * The school's set of one kind in one language (0.713): of the sets
     * spaceWordSets lists for the space this request acts in, the one
     * written first — numbers by their document's `created`, pronouns by
     * the earliest `created` among the teacher's pronoun cards there — or
     * null where there is none. Read once a request.
     * @param {"numbers" | "pronouns" | "endings"} kind
     * @param {string} lang
     * @returns {Promise<string | null>}
     */
    async function schoolWordSet(kind, lang) {
      if (!spaceSetsHeld) spaceSetsHeld = spaceWordSets();
      const sets = await spaceSetsHeld;
      const { numbers } = sets;
      const rows = kind === "numbers"
        ? numbers.filter((n) => n.lang === lang).map((n) => ({ handle: n.owner, at: Number(n.numbers && n.numbers.created) || 0 }))
        : (kind === "endings" ? sets.endings : sets.pronouns).filter((p) => p.lang === lang).map((p) => ({
          handle: p.owner,
          at: Math.min(...p.cards.map((c) => Number(c.created) || 0)),
        }));
      rows.sort(firstWritten);
      return rows.length ? rows[0].handle : null;
    }

    /**
     * Every word set shared with the space this request acts in, by teacher.
     *
     * Pronouns are shared as cards of the space, so a teacher's pronoun
     * cards here are their set. Numbers are one document per teacher, which
     * is shared by being marked with the space — or by its owner already
     * having a deck of the space that holds number parts, which is how
     * numbers reached a space before sharing existed.
     */
    async function spaceWordSets() {
      const courses = (await everyCourse(store)).filter((c) => orgOf(c) === acting);
      const decks = here(await readManyJson(store, (await readIndexHere(store, "decks")).map((id) => K.deck(id))))
        .filter((d) => d && orgOf(d) === acting && !d.personal);
      const people = [...new Set(courses.flatMap((c) => c.teachers || []).concat(decks.map((d) => d.owner)))].filter(Boolean);
      /** @type {{ owner: string, lang: string, cards: any[] }[]} */
      const pronouns = [];
      /** And the endings, the same way (0.851). @type {{ owner: string, lang: string, cards: any[] }[]} */
      const endings = [];
      /** @type {{ owner: string, lang: string, numbers: any, times: any }[]} */
      const numbers = [];
      for (const h of people) {
        /** @type {string[]} */
        const ids = (await readJson(store, K.myCards(h))) || [];
        const rows = (await readManyJson(store, ids.map((id) => K.card(id)))).filter(
          (c) => c && inScope(c) && !!setKindOfRec(c) && !c.personal && orgOf(c) === acting && c.owner === h,
        );
        for (const [kind, list] of /** @type {const} */ ([["pronouns", pronouns], ["endings", endings]])) {
          /** @type {Map<string, any[]>} */
          const byLang = new Map();
          for (const c of rows) {
            if (setKindOfRec(c) !== kind) continue;
            byLang.set(String(c.lang || ""), (byLang.get(String(c.lang || "")) || []).concat([c]));
          }
          for (const [lang, cards] of byLang) list.push({ owner: h, lang, cards });
        }
        const index = await systemIndex(h);
        for (const [lang, id] of Object.entries(index.numbers)) {
          const sys = await readJson(store, K.numSys(String(id)));
          if (!sys) continue;
          const used = decks.some((d) => d.owner === h && (d.parts || []).length && (!d.lang || d.lang === lang));
          if (!(sys.spaces || []).includes(acting) && !used) continue;
          const times = index.times[lang] ? await readJson(store, K.timeSys(String(index.times[lang]))) : null;
          numbers.push({ owner: h, lang, numbers: sys, times });
        }
      }
      return { pronouns, endings, numbers, courses };
    }

    /** Whether this person teaches in the space this request acts in. */
    const teachesHere = async () =>
      iManage || (await everyCourse(store)).some((c) => orgOf(c) === acting && isTeacher(c, mine));

    /** Display names for handles, the departed named as everywhere else. */
    async function namesOf(/** @type {string[]} */ handles) {
      const list = [...new Set(handles.filter(Boolean))];
      const rows = await readManyJson(store, list.map((h) => K.user(h)));
      /** @type {Record<string, string>} */
      const out = {};
      list.forEach((h, i) => (out[h] = rows[i] ? rows[i].displayName : h));
      await nameTheGone(out, list);
      return out;
    }

    /**
     * Build a system out of somebody's old number cards, once per language.
     * @param {string} owner
     */
    async function seedSystems(owner) {
      if (!owner) return;
      /* Once per person, ever. It used to run only where a teacher opened
         the screen, and then a class whose teacher never did would keep a
         shelf of number cards and no system to build a range out of. It
         runs from the students' own poll as well now, so the stamp is
         what keeps that poll from reading a whole collection every time. */
      if ((await systemIndex(owner)).seeded) return;
      /** @type {string[]} */
      const ids = (await readJson(store, K.myCards(owner))) || [];
      await updateJson(store, K.mySystems(owner), (current) => {
        const held = current && typeof current === "object" ? current : {};
        return held.seeded ? null : { ...held, seeded: true };
      });
      if (!ids.length) return;
      const rows = (await readManyJson(store, ids.map((id) => K.card(id)))).filter(Boolean);
      /** @type {Map<string, any[]>} */
      const byLang = new Map();
      for (const card of rows) {
        /* A part was a card with a value on it, and nothing else ever
           carried one — see the old numbers module. */
        if (typeof card.value !== "number" || !card.lang) continue;
        const held = byLang.get(card.lang);
        if (held) held.push(card);
        else byLang.set(card.lang, [card]);
      }
      if (!byLang.size) return;

      const index = await systemIndex(owner);
      for (const [lang, cards] of byLang) {
        if (index.numbers[lang]) continue;
        const composer = composerFor(lang);
        if (!composer) continue;
        const id = `n${randomBytes(6).toString("hex")}`;
        const now = Date.now();
        const built = migrateCards(
          cards.sort((a, b) => (a.created || 0) - (b.created || 0)),
          composer,
          emptyNumberSystem(id, owner, lang, now, composer.version),
        );
        if (!built.filled && !built.written) continue;
        await writeJson(store, K.numSys(id), { ...built.system, rev: 1, updated: now });
        await updateJson(store, K.mySystems(owner), (current) => {
          const held = current && typeof current === "object" ? current : {};
          const slot = { ...(held.numbers && typeof held.numbers === "object" ? held.numbers : {}) };
          if (slot[lang]) return null;
          slot[lang] = id;
          return { ...held, numbers: slot };
        });
        /* And the cards it was built from are marked as having been read.
           They are not deleted: a card carries recordings and somebody's
           progress, and clearing a box was never a way of asking for
           either to be thrown away. A later release takes them. */
        for (const cardId of built.fromCards) {
          await updateJson(store, K.card(cardId), (card) =>
            card && !card.derived ? { ...card, derived: true } : null,
          );
        }
      }
    }

    /**
     * Fold a person's subtype-named custom tags into the subtype, once —
     * and, since 0.411, tick "keeps its capital letters" on the cards the
     * old list of words kept a capital on (see tickCapitals), once.
     *
     * A lift in the mould of seedSystems: stamped per person, run from the
     * teacher's own screen and from their students' polls, and it deletes
     * nothing but the tag. What the rule is — which card takes which
     * subtype — is liftSubtypeTags's, shared with the device. Every card it
     * changes moves the decks it is in and the owner's fills revision, so
     * a student's device fetches the corrected cards rather than keeping
     * the ones it had.
     * @param {string} owner
     */
    async function liftTags(owner) {
      if (!owner) return;
      const done = await readJson(store, K.tagLift(owner));
      /* 2: and the tick for the capitals, on the cards the old list of
         words kept a capital on — see tickCapitals. A teacher whose tags
         were folded at 1 has this pass run once more for it; folding
         them again changes nothing. */
      if (done && done.v >= 2) return;
      /** @type {string[]} */
      const ids = (await readJson(store, K.myCards(owner))) || [];
      /** @type {Set<string>} */
      const modules = new Set();
      let moved = false;
      for (const id of ids) {
        let changed = null;
        await updateJson(store, K.card(id), (card) => {
          const lifted = card ? liftSubtypeTagsIn(card, card.lang) : null;
          changed = tickCapitals(lifted || card) || lifted;
          return changed;
        });
        if (!changed) continue;
        moved = true;
        for (const did of /** @type {any} */ (changed).inDecks || []) modules.add(String(did));
      }
      for (const did of modules) {
        await updateJson(store, K.deck(did), (module) =>
          module ? { ...module, version: (module.version || 1) + 1, updated: Date.now() } : null,
        );
      }
      if (moved) await bumpFills(owner);
      /* Stamped after rather than before, so a pass cut short runs again.
         Two polls racing through it both find the same cards and write
         the same answer: the lift changes nothing the second time. */
      await writeJson(store, K.tagLift(owner), { v: 2, at: Date.now() });
    }

    /* Delete cards the person may delete. Returns what happened to each id,
       so a batch can report partial success rather than stopping at the
       first card that isn't theirs. */
    /** @param {string[]} ids */
    async function deleteCards(ids) {
      /** @type {{ deleted: string[], refused: string[], missing: string[] }} */
      const result = { deleted: [], refused: [], missing: [] };
      /** @type {Map<string, Set<string>>} */
      const removals = new Map();
      /** @type {Map<string, string[]>} owner -> ids, for their mycards lists */
      const owned = new Map();
      /** @type {Set<string>} whose values changed, if any of these was one */
      const filledOwners = new Set();
      for (const id of ids) {
        const card = await loadCard(id);
        if (!card) {
          result.missing.push(id);
          continue;
        }
        if (card.owner !== mine && !iManage) {
          result.refused.push(id);
          continue;
        }
        for (const did of await modulesHolding(card)) {
          let goneFrom = removals.get(did);
          if (!goneFrom) removals.set(did, (goneFrom = new Set()));
          goneFrom.add(id);
        }
        /* A card from before owners were recorded has no per-owner list to
           prune, so there is nothing to remember it under. */
        if (card.owner) {
          let theirs = owned.get(card.owner);
          if (!theirs) owned.set(card.owner, (theirs = []));
          theirs.push(id);
        }
        /* A value that has gone has to reach the devices holding it, and
           nothing else about it moves — see bumpFills. Through fillsOf, so
           a card that filled a blank by the kind of word it is counts as
           one of them, the same way the bundling counts it. */
        if (fillsOf(card).length) filledOwners.add(card.owner || "");
        result.deleted.push(id);
      }
      await pullFromModules(removals);
      for (const id of result.deleted) await store.delete(K.card(id)).catch(() => {});
      for (const [owner, gone] of owned) {
        /* Likewise: a card written while this delete was running stays
           written, rather than being dropped from the list nothing else
           would find it by. */
        await updateJson(store, K.myCards(owner), (list) =>
          (list || []).filter((/** @type {string} */ x) => !gone.includes(x)));
      }
      for (const owner of filledOwners) await bumpFills(owner);
      return result;
    }

    /**
     * @param {Module} module
     * @returns {Promise<string[]>}
     */
    async function moduleCardIds(module) {
      /* Decks made before the library existed kept their cards inline.
         Move them across the first time they are read. */
      if (Array.isArray(module.cardIds) && module.cardIds.length) return module.cardIds;
      const legacy = (await readJson(store, K.cards(module.id))) || [];
      if (!legacy.length) return [];
      /** @type {string[]} */
      const ids = [];
      for (const c of legacy) {
        const id = `k${randomBytes(6).toString("hex")}`;
        await writeJson(store, K.card(id), {
          ...c,
          id,
          org: orgOf(module),
          owner: module.owner,
          lang: module.lang || "",
          rev: 1,
          inDecks: [module.id],
        });
        ids.push(id);
      }
      /* Added to the owner's list as it stands rather than to the copy
         this read before making the cards, which is a stretch of time long
         enough for a save of their own to land in between. */
      await updateJson(store, K.myCards(module.owner), (list) => (list || []).concat(ids));
      await updateJson(store, K.deck(module.id), (fresh) => ({
        ...(fresh || module),
        cardIds: ids,
        cardCount: ids.length,
      }));
      await store.delete(K.cards(module.id)).catch(() => {});
      return ids;
    }

    if (action === "my-cards") {
      await liftTags(mine);
      /** @type {string[]} */
      const ids = (await readJson(store, K.myCards(mine))) || [];
      const moduleIds = await readIndexHere(store, "decks");
      const courseIds = await readIndexHere(store, "courses");
      const [cardRows, moduleRows, courseRows] = await Promise.all([
        readManyJson(store, ids.map((id) => K.card(id))).then(here),
        readManyJson(store, moduleIds.map((id) => K.deck(id))).then(here),
        readManyJson(store, courseIds.map((id) => K.course(id))).then(here),
      ]);

      /* The decks I may work on: mine, plus every deck in a course I teach.
         The cards in them are mine to see and correct too — a co-teacher who
         can open the deck but not its cards can't do the job. */
      const teaching = new Set(
        courseRows.filter((c) => c && isTeacher(c, mine)).flatMap((c) => c.decks || [])
      );
      /* A space admin looks after every deck in the space (6a), except
         anyone's My space. */
      const editable = moduleRows.filter((d) => d && (d.owner === mine || teaching.has(d.id) || (iManage && !d.personal)));

      /** @type {Record<string, string[]>} */
      const holding = {};
      for (const d of editable) {
        for (const cid of d.cardIds || []) (holding[cid] = holding[cid] || []).push(d.id);
      }

      /* Cards I own, plus any card sitting in a deck I look after. */
      const have = new Set(ids);
      const extraIds = Object.keys(holding).filter((id) => !have.has(id));
      const extra = await readManyJson(store, extraIds.map((id) => K.card(id)));
      /* A co-teacher's card whose owner's pass has not run yet is shown as
         it will be once it has, so the editor never offers the tag it is
         about to lose. Saving it stores it that way. */
      const cards = cardRows.concat(extra).filter(Boolean)
        .map((c) => liftSubtypeTagsIn(c, c.lang) || c)
        .map((c) => tickCapitals(c) || c);
      /* As a teacher's screens see a card: the version they work on, with
         its status — see teacherView. */
      /* And which of their recordings the server does not hold, so the
         teacher hears about it — and a device that still has one can send
         it again. */
      const missingClips = await clipsMissing(store, cards.flatMap(clipsOfCard));
      /* Who made each card and who last changed it, by name (0.711): one
         look-up for the whole answer. */
      const cardNames = await namesOf(cards.flatMap((c) => [c.owner || "", c.editedBy || ""]));
      return jsonTagged(req, {
        ok: true,
        cards: cards.map((c) => ({
          ...teacherView(c),
          decks: holding[c.id] || [],
          ...(c.owner ? { ownerName: cardNames[c.owner] || c.owner } : null),
          ...(c.editedBy ? { editedByName: cardNames[c.editedBy] || c.editedBy } : null),
        })),
        missingClips,
        /* What the space says of its speakers and accents (0.912). */
        voices: readVoices(((await readJson(store, K.org(acting))) || {}).voices),
      });
    }

    if (action === "save-card") {
      const sent = body.card || {};
      const id = String(sent.id || "").replace(/[^A-Za-z0-9_-]/g, "");

      /** @type {Record<string, any>} */
      let saved;
      /** @type {string[]} */
      let current = [];
      /* Whether this card was a value before this save, so that turning one
         back into an ordinary card reaches the devices holding it too. */
      let wasFilling = false;
      /* And whether it was one of the words the endings are practised on,
         so taking it off reaches the students too (0.851). */
      let wasEndings = false;
      /** @type {Card | null} */
      let existing = null;
      /* Asked once per deck per request: each answer reads every course. */
      /** @type {Map<string, Promise<boolean>>} */
      const editable = new Map();
      /** @param {Module | null} d */
      const mayEditModule = (d) => {
        if (!d) return Promise.resolve(false);
        if (!editable.has(d.id)) editable.set(d.id, canEditModule(store, d, mine, iManage));
        return /** @type {Promise<boolean>} */ (editable.get(d.id));
      };
      if (id) {
        existing = await loadCard(id);
        if (!existing) return json({ error: "no-card" }, 404);
        wasFilling = fillsOf(existing).length > 0;
        wasEndings = existing.withEndings === true;
        current = await modulesHolding(existing);
        if (existing.owner !== mine && !iManage) {
          /* A card in a deck I teach is mine to correct — a deck it is
             actually in, not one the request happens to name. */
          let allowed = false;
          for (const did of current) {
            const d = await readModule(store, did);
            if (await mayEditModule(d)) {
              allowed = true;
              break;
            }
          }
          /* A pronoun shared with the space is any of its teachers' to
             correct (0.696), as the space's other material is. */
          if (!allowed && setKindOfRec(existing) && !existing.personal && orgOf(existing) === acting) {
            allowed = await teachesHere();
          }
          if (!allowed) return json({ error: "not-yours" }, 403);
        }
      }

      /*
       * Which parts of the card this save is about, and where it goes.
       *
       * `touched` names the fields that changed — a tag on a card picked
       * from a list, a blank narrowed — and everything else is kept as it
       * stands now rather than as the sender last read it. Without it a
       * whole card goes up, and a teacher's copy of a published card with
       * changes waiting *is* the changes: tagging it would publish them. A
       * sender that names nothing (the card screen, an older build) sends
       * the whole card, as it always did.
       *
       * `into: "changes"` is the card screen, and any save asking for a
       * status (an import): on a published card, what it
       * saves goes into the card's unpublished changes. Every other save —
       * the Pronouns screen, tagging a selection, an older build — writes
       * the published card as it always did, and the same fields are put
       * into the changes where there are any, so that publishing them
       * later does not take back what was saved.
       *
       * `walk` is a rename or a tag taken off the collection, reaching this
       * card from another one: it rewrites both versions here, because a
       * blank has to find the name in what students have as well as in
       * the draft.
       */
      const touched = Array.isArray(body.touched) && existing
        ? [...new Set(body.touched.map((/** @type {unknown} */ k) => String(k)))]
        : null;
      /* The status a save asks for: Draft (a card made on the card
         screen) or Ready for review (an import). Asked of an existing
         card, it is the status of what this save writes — the card, where
         it has never been published, or else its changes. */
      const asked = body.status === "draft" || body.status === "review" ? body.status : null;
      const intoChanges = body.into === "changes" || !!asked;
      const walk = body.walk && typeof body.walk === "object" && existing ? body.walk : null;
      /** The working version, which a save naming its fields is laid over. */
      const base = existing ? workingOf(existing) : null;
      /** @param {Record<string, any>} from */
      const pick = (from) =>
        Object.fromEntries((touched || []).filter((k) => k in from).map((k) => [k, from[k]]));
      /* The card this save describes: the whole of what was sent, or what
         it touched laid over the card as it stands. */
      const card = touched && base ? { ...base, ...pick(sent) } : sent;
      /* The ID the teacher gave it, which is the other name a blank can
         ask for — one card rather than a group of them. Read through the
         same answer the app reads it through, so what the editor checked
         for uniqueness and what is stored here are the same string. */
      const answersTo = cardRef(card);
      /* Whether anything on this card leaves a hole. Asked of the forms
         because that is where a card's words live, and asked at all
         because a card with a hole in it is a sentence — see `sentence`
         below, which is the one place this is used. */
      /** @param {Record<string, any>} c */
      function holed(c) {
        return formsOf(c).some((/** @type {any} */ f) => slotsOf(f).length > 0);
      }
      /* The card as it is stored: what a save may write, narrowed and
         capped. A function, because a save that writes the published card
         and the changes beside it narrows each of them. */
      /** @param {Record<string, any>} card */
      const fieldsFor = (card) => {
        /* Which blanks this card says it fills, through the one answer to
           that — see fillNames, which narrows each name to the shape a
           slot can have, lowers it, and caps how many one card may carry. */
        const filling = fillNames(card);
        const ownRef = cardRef(card);
        return {
          /* What to call the card in a list, where its own words do not name
             it — a verb saved as the form a dictionary lists. Stored as given
             and capped like every other line of text here: the server does
             not know one language from another, and a name is the teacher's
             words rather than anything it can check. */
          name: String(card.name || "").slice(0, 120),
          /* What the teacher says the word is — a noun, a verb, a name.
             Narrowed to the shape an id can take, like every other id on
             this document: which categories exist is the language pack's
             business, and the server does not know one language from
             another. Stored as "" where nobody has said, which is what
             every card written before the question existed carries. */
          category: idish(card.category),
          /* Which column of the verb table a pronoun is — see the Pronouns
             screen. An id like the category, and absent rather than empty
             on every other card; undefined rather than left out, because
             this object is spread over the card as it stood. */
          person: idish(card.person) || undefined,
          /* Whether this word is one the endings are practised on (0.851):
             the teacher's tick on the Endings screen. True or absent. */
          withEndings: card.withEndings === true ? true : undefined,
          /* And what a pronoun reads as in English with *to be* — "I am" —
             and as a question — "am I". The teacher's words, capped like
             every other line of text; absent where none was written, which
             reads as the reading the app makes of the pronoun's English. */
          enIs: String(card.enIs || "").trim().slice(0, 120) || undefined,
          enAsk: String(card.enAsk || "").trim().slice(0, 120) || undefined,
          /* Which meaning this card is, for a question another card shares
             its prompt with — "the plant" on صَبِر = cactus. The teacher's
             words, capped like every other line of text; absent where none
             was written, which reads as the other card's answer ruled out.
             See clueFor in src/meanings.ts. */
          clue: String(card.clue || "").trim().slice(0, 80) || undefined,
          /* Who a sentence is said to, where its teacher said (0.891): a
             column of the verb table, narrowed like an id. A build that
             does not know it says nothing, and must not take it off. */
          ...(card.saidTo === undefined ? {} : { saidTo: idish(card.saidTo) || undefined }),
          /* The examples a verb's subjunctive is practised in — see
             VerbExample. At most three, each the teacher's words capped like
             every other line of text, and whose wish it is narrowed like an
             id. Absent where there are none, and undefined rather than left
             out, because this object is spread over the card as it stood
             and a verb whose examples were all taken away must lose them. */
          examples: storedExamples(card.examples),
          /* And those of its other tenses (0.872). A build that does not
             know them says nothing, and must not take them off a card. */
          ...(card.tenseExamples === undefined ? {} : { tenseExamples: storedTenseExamples(card.tenseExamples) }),
          /* Whether its English keeps the capitals it was typed with — the
             teacher's tick. Kept as false as well as true, because an
             answer of no is what stops the one-time tick (see capitals.ts)
             putting it back; absent where nobody has answered, which is
             every card the editor does not ask. */
          capitals: typeof card.capitals === "boolean" ? card.capitals : undefined,
          /* Which card this one was split out of, where it was — see
             splitByMeaning. Written once, by the save that makes the card,
             and kept through every later save, which does not send it: so
             only ever set here, never cleared by saying nothing. */
          ...(idish(card.splitFrom) ? { splitFrom: idish(card.splitFrom) } : {}),
          /* And the teacher's answer that its meanings are learnt together,
             where they gave one. Kept the same way: an editor that does not
             ask the question does not undo the answer. */
          ...(typeof card.together === "boolean" ? { together: card.together } : {}),
          /* No `value` here, and none taken from a save.
             It was what made a card one of the parts a number was built out
             of, and there are no parts any more: a language's numbers are
             one document now, and the cards under it are written by the app
             out of that. So a value that arrives is dropped, like any other
             field nobody writes. A value already *stored* is kept — it comes
             through the spread of the card as it stood — because it is the
             one record of which box an old card fills and it is what the
             lift reads. Stripping it on the next save would be pulling the
             mapping out from under the migration. Kept the way a retired
             grammar axis is kept, and read in `seedSystems`. */
          note: String(card.note || "").slice(0, 500),
          lang: String(card.lang || "").slice(0, 12),
          /* Which blanks this card fills, where it is a value rather than
             something to learn. A list since a word may stand in more than
             one kind of hole; a card written when it was one name arrives as
             a string and is stored as the list of one it always meant.
             Absent where it fills none rather than stored empty, which is
             what `fills` has always been on an ordinary card and what every
             reader of it still tests for — and undefined rather than left
             out, because this object is spread over the card as it stood and
             a missing key would keep whatever it used to fill. JSON drops
             the undefined on the way to disk. */
          fills: filling.length ? filling : undefined,
          /* The ID the teacher gave this card, so another card's blank can
             ask for this one by name. Absent where it has none — a card
             written before the ID was asked for — rather than stored empty,
             and undefined rather than left out, because this object is
             spread over the card as it stood and a missing key would keep
             whatever it used to answer to. JSON drops the undefined on the
             way to disk. */
          ref: ownRef || undefined,
          /* Whether the teacher said the card's word needs no vowel marks
             (0.770) — kept beside the ID, outside the versions, so saying
             it on a published card leaves no changes waiting. Written only
             where the sender answered, yes or no; a save from a screen
             that does not ask keeps whatever was said. */
          ...(typeof card.marksNotNeeded === "boolean" ? { marksNotNeeded: card.marksNotNeeded || undefined } : {}),
          /* Whether this card is a sentence — a frame other cards are
             dropped into — which is the teacher's answer rather than
             something read off the braces. Stored as a boolean either way
             rather than only when true, for the reason `drill` is: a card
             turned from a sentence back into a word must come back as a
             word, and an absent field would leave every reader falling back
             to the old reading of its braces for ever. A card written before
             this carries nothing and is read that old way, which is exactly
             what it meant — see isSentence, which is the reading this goes
             through rather than a fourth copy of it.

             Saying nothing is not the same as saying no. Reading an absent
             answer as `false` pinned every card an older build sent — and a
             build from before 0.176 says nothing about this by definition —
             so a sentence saved from a stale tab, or pasted in, came back a
             word with its own braces in it: lent into other cards' holes,
             drawn as a word, and refused by the editor on every later save
             until somebody deleted the braces.

             And a card with a hole in it is a sentence whoever says
             otherwise. That is the invariant the rest of this rests on —
             only a sentence may have a blank — and it is worth more than any
             one client's answer, so it is settled by reading rather than by
             refusing: an old client goes on saving its cards, and what it
             saves is true. A conversation is left alone, being neither. */
          sentence: !isDialog(card) && (isSentence(card) || holed(card)),
          /* Whether it is practised in its own right. Stored as a boolean
             either way rather than only when false: a card that has been
             turned off and on again must come back as on, and an absent field
             would leave the client reading the last value it synced. */
          drill: card.drill !== false,
          /*
           * The card's own word first, then every other form of it.
           *
           * One list, and one description of what a form may carry — which
           * is the whole of what the shape bought. The card's word used to be
           * written out here as fields of the card and its other forms again
           * inside `subs`, so a field that belonged to a form was described
           * twice and the two drifted: a sub-form had no id for three
           * releases, and a form switched off needed its own separate answer
           * for the card's word.
           *
           * The cap is a guard against a runaway client rather than a limit
           * anybody should meet: eight persons across three tenses is
           * twenty-four boxes before a teacher has added a plural.
           */
          forms: formsOf(card)
            .slice(0, 65)
            .map((/** @type {Record<string, any>} */ f, /** @type {number} */ fi) => ({
              /* What this form is called, for as long as anything points at
                 it — a cell of the table it carries, and a student's
                 schedule for it. Stored where the client sends one and
                 absent where it does not, so a card saved by an older build
                 is unchanged by passing through here. Narrowed to the shape
                 an id can take, like every other id on this document. */
              ...(idish(f.id) ? { id: idish(f.id) } : {}),
              ar: String(f.ar || "").slice(0, 400),
              en: String(f.en || "").slice(0, 400),
              lat: String(f.lat || "").slice(0, 400),
              /* A noun's English for more than one (0.965), where its
                 language has no plural to write it on. Absent where empty. */
              ...(String(f.enMany || "").trim() ? { enMany: String(f.enMany).trim().slice(0, 400) } : {}),
              /* Whatever grammatical values the form carries. The server does
                 not know which language uses which; it stores what it is
                 given, so a card is never stripped by passing through here. */
              ...Object.fromEntries(
                grammarFields().map((g) => [g, String(f[g] || "").slice(0, 40)])
              ),
              /* Which tenses this form's blanks ask their verbs for, where
                 it is a sentence that has narrowed one. A map from the
                 blank's name to the rows it admits — the names narrowed the
                 way every name that goes between braces is, and the rows to
                 the shape an id can take, because which rows a language has
                 is the language's business and the server does not know one
                 language from another. Absent where nothing is narrowed,
                 which is every card written before the teacher was asked
                 and every frame that wants any tense. */
              ...slotTenses(f),
              /* And which blank each of its blanks agrees with, where the
                 teacher linked any — see slotLinks in src/verbs.ts, which
                 this is read through. Absent where nothing is linked. */
              ...slotAgrees(f),
              /* And whose wish each verb blank's `{{verb-to}}` reads
                 against, where the teacher chose — see CardForm.wish. A
                 blank's name and a column, each narrowed to the shape a
                 name or an id can take. Absent where nobody chose. */
              ...slotWish(f),
              /* Where this form sits in the card's verb table, when it is a
                 cell of one. Stored as given, like the grammar values above
                 and for the same reason: which rows and columns a language
                 has is the language's business, and the server does not
                 know one language from another. Narrowed to the shape an
                 id can take so what comes back is what a pack can name. */
              ...cellAt(f),
              /* Whether this form is asked about. Stored only where it is
                 off, because the whole list is rewritten on every save —
                 there is no older value here to be left standing, and a
                 card saved by a build that knows nothing of this passes
                 through unchanged. */
              ...(f.ask === false ? { ask: false } : {}),
              /* And whether it may be lent to a card with a blank in it,
                 which is the other half of the same question and since
                 0.179 a separate answer — see `lend` in src/types.ts.
                 Stored only where the client has an answer to store: absent
                 means whatever `ask` says, which is what every card written
                 before this meant. */
              ...(typeof f.lend === "boolean" ? { lend: f.lend } : {}),
              answers: storedAnswers(f),
              clips: clipList(f.clips),
              slowClips: clipList(f.slowClips),
              /* And who is speaking on each, where the teacher said (0.629). */
              /* The two words of a pair of people, each with its own
                 (0.964). Only on such a card. */
              ...pairSounds(f),
              ...voiceMap(f.voices, [...clipList(f.clips), ...clipList(f.slowClips), ...wordClipsIn(pairSounds(f))]),
              /* The pictures on this form — see imageList. Absent rather than
                 empty on a form with none, which is every form written before
                 a card could carry one. */
              ...(imageList(f.images).length ? { images: imageList(f.images) } : {}),
              /* Its description in the language itself, and that
                 description's English, where the teacher wrote one — see
                 src/description.ts. On the card's own word, and only on a
                 word or phrase: a sentence or a scene has none. Absent
                 where empty, which is every form written before 0.697. */
              ...(fi === 0 && takesDescription(card) ? storedDescription(f) : {}),
            })),
          /* Which word cards this one teaches by containing them. A phrase
             the teacher recorded is a context for the words inside it, and
             this is the teacher's confirmation of which those are — never the
             app's guess, which is only ever a suggestion in the editor.

             Ids, cleaned the same way a card id is: they are written straight
             into a document and read back as identity. */
          uses: Array.isArray(card.uses)
            ? [...new Set(card.uses.map((/** @type {unknown} */ x) => String(x || "").replace(/[^A-Za-z0-9_-]/g, "")))]
                .filter(Boolean)
                .slice(0, 24)
            : [],
          /* A conversation, where the card is one: who is in it, which part
             the learner takes, and the turns in order. A line is a form with
             a speaker on it, so it is stored the way a form is — and, like a
             form, it may name the word cards it contains.

             Capped at a dozen turns and four speakers for the same reason
             everything above is capped: this is written into a document that
             is handed to every student in the course. A card with no lines
             stores none, so an ordinary word is unchanged by passing
             through here. */
          speakers: Array.isArray(card.speakers) && !isText(card)
            ? card.speakers.slice(0, 4).map((/** @type {unknown} */ n) => String(n || "").slice(0, 40))
            : [],
          /* Which part the learner takes, or null where the teacher left it
             open — most conversations are worth holding up from either end,
             and the question picks a side when the card names none. Stored
             as null rather than 0 because 0 is a real answer: "the one who
             speaks first", which is the opposite of no answer at all. */
          you:
            card.you === null || card.you === undefined || card.you === "" || isText(card)
              ? null
              : Math.max(0, Math.min(3, Math.round(Number(card.you) || 0))),
          /* Which kind of scene it is, where it is one: a text, or — saying
             nothing — the conversation every scene was before texts. Absent
             rather than "conversation", so a conversation saved here is
             byte for byte what it was. Undefined rather than left out,
             because this object is spread over the card as it stood and a
             text turned back into a conversation must stop being a text. */
          sceneKind: isDialog(card) && isText(card) ? TEXT : undefined,
          /* A text's song (0.843), and only a text's. Undefined rather than
             left out, for the reason just above: a text saved without its
             song, or one that stops being a text, loses it. */
          song: isDialog(card) && isText(card) ? songKept(card.song) : undefined,
          lines: Array.isArray(card.lines)
            ? card.lines.slice(0, 12).map((/** @type {Record<string, any>} */ ln) => ({
                /* What this turn is called, for as long as anything points
                   at it. A turn is drilled in its own right, with its own
                   recordings and its own progress, and it was the one kind
                   of form in the app with nothing to name it — so on a
                   student's device it was known by its position, and a
                   teacher removing a turn from the middle of a scene handed
                   every turn below it the progress of the one above. Forms
                   were named for that reason in 0.131 and table cells in
                   0.145; this is the third and last of them. */
                ...(idish(ln.id) ? { id: idish(ln.id) } : {}),
                /* Nobody says a line of a text, so every one is the first
                   speaker's, which is what a scene with no speakers reads. */
                who: isText(card) ? 0 : Math.max(0, Math.min(3, Math.round(Number(ln.who) || 0))),
                /* The sentence card this turn was picked from, where it was
                   picked rather than typed — an id, cleaned the way every card
                   id is. Its words are the sentence's, refreshed below and
                   again on the way to every student. */
                ...(cardIdish(ln.from) ? { from: cardIdish(ln.from) } : {}),
                /* Which member of the scene's cast each of its blanks plays,
                   where one plays somebody other than the member named after
                   it. Each name narrowed here; which of them the turn keeps
                   is settled once its words are final — see below — because
                   a picked turn's blanks are its sentence's, not the copy's. */
                ...rolesOf(ln),
                /* And which forms its blanks take — a tense, or a pronoun on
                   the end — the narrowing a sentence's form carries, read the
                   same way. A picked turn brings its sentence's. */
                ...slotTenses(ln),
                /* And whose name a name in it is (0.965). */
                ...slotAgrees(ln),
                ar: String(ln.ar || "").slice(0, 400),
                en: String(ln.en || "").slice(0, 400),
                lat: String(ln.lat || "").slice(0, 400),
                clips: clipList(ln.clips),
                slowClips: clipList(ln.slowClips),
                ...voiceMap(ln.voices, [...clipList(ln.clips), ...clipList(ln.slowClips)]),
                uses: Array.isArray(ln.uses)
                  ? [...new Set(ln.uses.map((/** @type {unknown} */ x) => String(x || "").replace(/[^A-Za-z0-9_-]/g, "")))]
                      .filter(Boolean)
                      .slice(0, 24)
                  : [],
                /* The words of a text's line its teacher chose to hide in
                   the whole text with holes (0.841): positions in the line,
                   whole numbers under 64, once each, in order, at most 24.
                   Anything else is dropped, and a line with none, or a
                   conversation's line, carries no key at all — so a card
                   saved without holes is stored as it always was. */
                ...(() => {
                  if (!isText(card) || !Array.isArray(ln.holes)) return {};
                  const holes = [...new Set(ln.holes.filter((/** @type {unknown} */ n) =>
                    typeof n === "number" && Number.isInteger(n) && n >= 0 && n < 64))]
                    .sort((a, b) => /** @type {number} */ (a) - /** @type {number} */ (b))
                    .slice(0, 24);
                  return holes.length ? { holes } : {};
                })(),
                /* When the line is sung (0.844): seconds into the text's
                   song, on a text that has one. Numbers 0 to 3600 to a
                   tenth, once each, in order, at most 24 — a chorus is
                   one line sung several times. None, no key. */
                ...(() => {
                  if (!isText(card) || songKept(card.song) === undefined || !Array.isArray(ln.at)) return {};
                  const at = [...new Set(ln.at
                    .filter((/** @type {unknown} */ n) => typeof n === "number" && Number.isFinite(n) && n >= 0 && n <= 3600)
                    .map((/** @type {number} */ n) => Math.round(n * 10) / 10))]
                    .sort((a, b) => a - b)
                    .slice(0, 24);
                  return at.length ? { at } : {};
                })(),
              }))
            : [],
        };
      };
      const fields = fieldsFor(card);

      /*
       * What the whitelist above cut, in the teacher's own terms.
       *
       * Every cap here is a guard against a runaway client rather than a
       * limit anybody should meet, and each of them did its work in
       * silence: a teacher who wrote a thirteenth turn, or a fifth
       * speaker, got "Saved" and a card with twelve turns in it. Nothing
       * on any screen said which, and the only way to find out was to
       * notice what was gone.
       *
       * Counted by comparing what arrived against what is being stored,
       * rather than by repeating the numbers: the caps live once, in the
       * whitelist, and a cap added there is reported by this without
       * being told about. Named things rather than a count, because "one
       * of your recordings" and "one of your turns" are not the same
       * news.
       */
      const trimmedOf = () => {
        /** @type {string[]} */
        const cut = [];
        /** @param {number} had @param {number} kept @param {string} one @param {string} many */
        const note = (had, kept, one, many) => {
          if (had > kept) cut.push(`${had - kept} ${had - kept === 1 ? one : many}`);
        };
        const sentForms = formsOf(card);
        note(sentForms.length, fields.forms.length, "form", "forms");
        note(
          Array.isArray(card.lines) ? card.lines.length : 0,
          fields.lines.length,
          "turn",
          "turns",
        );
        note(
          Array.isArray(card.speakers) && !isText(card) ? card.speakers.length : 0,
          fields.speakers.length,
          "speaker",
          "speakers",
        );
        /* Recordings, over the forms that were kept: the ones on a form
           that went are already counted by the line above it. */
        /** @param {Record<string, any>[]} list */
        const clipsIn = (list) =>
          list.reduce(
            (n, f) =>
              n +
              (Array.isArray(f.clips) ? f.clips.length : 0) +
              (Array.isArray(f.slowClips) ? f.slowClips.length : 0),
            0,
          );
        note(
          clipsIn(sentForms.slice(0, fields.forms.length)),
          clipsIn(fields.forms),
          "recording",
          "recordings",
        );
        /** @param {Record<string, any>[]} list */
        const imagesIn = (list) =>
          list.reduce((n, f) => n + (Array.isArray(f.images) ? f.images.length : 0), 0);
        note(
          imagesIn(sentForms.slice(0, fields.forms.length)),
          imagesIn(fields.forms),
          "image",
          "images",
        );
        /* And a word cut off at the end of a field, which is the one that
           does not read as a count. */
        const longest = (/** @type {Record<string, any>[]} */ list) =>
          list.reduce(
            (n, f) => Math.max(n, ...["ar", "en", "lat"].map((k) => String(f[k] || "").length)),
            0,
          );
        if (longest(sentForms) > longest(fields.forms)) cut.push("the end of a long field");
        return cut;
      };
      const trimmed = trimmedOf();

      /* What each accepted answer is, one entry per answer.
         Read through answersOf rather than trusted as sent, so a client
         that omits it — an older build, or a card pasted in — still stores
         the answers its delimited fields describe, and one that sends
         something odd stores what the language will actually accept. The
         `ar` and `lat` strings stay beside it: they are what the wire and
         every export have always carried, and what a client on the old
         build still reads. */
      /** @param {Record<string, any>} form */
      function pairSounds(form) {
        if (!isPairCard(card)) return {};
        const held = wordClipsOf(form);
        const sounds = { i: { clips: clipList(held.i.clips), slowClips: clipList(held.i.slowClips) }, you: { clips: clipList(held.you.clips), slowClips: clipList(held.you.slowClips) } };
        return wordClipsIn({ wordClips: sounds }).length ? { wordClips: sounds } : {};
      }
      /** @param {Record<string, any>} form */
      function storedAnswers(form) {
        return answersOf(form, answerFields())
          .slice(0, 12)
          /* An answer's recordings go through the same sieve a form's do:
             a name a clip cannot have is a name nothing can fetch, and
             twelve is the cap either way. Dropped rather than refused,
             like every other narrowing here — and a list left empty is
             left out, because an answer nobody recorded should store
             nothing rather than two empty arrays that ride along through
             every save from here on. */
          .map(({ at: _at, clips, slowClips, ...answer }) => {
            const made = clipList(clips);
            const slow = clipList(slowClips);
            return {
              ...answer,
              ...(made.length ? { clips: made } : {}),
              ...(slow.length ? { slowClips: slow } : {}),
            };
          });
      }

      /* Where a sub-form sits in its card's verb table, when it sits in one.
         Both halves or neither: one without the other places nothing, and a
         form carrying half a position would read as a cell of a row with no
         column. Which rows and columns exist is the language's business, so
         nothing is checked against a list here — only that what comes back
         is the shape a pack can name, which is the shape of an id.

         Spread into the sub-form, so a form that is not a cell gains no
         fields at all rather than two empty ones. */
      /** @param {Record<string, any>} form */
      function cellAt(form) {
        const row = idish(form.row);
        const col = idish(form.col);
        /* And whose table it is a cell of: a form's name, or nothing at all
           for the card's own word. A word's plural takes the same pronouns
           on its end and has a table of its own, so a cell that did not say
           which form it belonged to would be two cells in one place. */
        const of = idish(form.of);
        return row && col ? { row, col, ...(of ? { of } : {}) } : {};
      }

      /* And which tenses a sentence's blanks ask their verbs for, when it
         has narrowed any. Read through the same answer the app reads it
         through — see slotRows in src/verbs.ts, which narrows each row and
         reads an empty list as every tense — so a blank stored here and a
         blank filled on a device cannot come to disagree. The names are
         narrowed like every other name that goes between braces, and the
         whole thing is capped for the reason everything else here is: this
         is written into a document handed to every student in the course.

         Spread into the form, so a form that has narrowed nothing gains no
         field at all rather than an empty map. */
      /** @param {Record<string, any>} form */
      function slotTenses(form) {
        /** @type {Record<string, string[]>} */
        const out = {};
        const said = form && typeof form.tenses === "object" ? form.tenses : null;
        for (const name of Object.keys(said || {}).slice(0, MAX_FILLS)) {
          const slot = slotName(name);
          if (!slot) continue;
          /* Through slotRows, which is what the app reads the list with,
             and then each row narrowed to the shape a pack can name — the
             way a cell's row is above, and for the same reason. Filed
             under the narrowed name on the way in, because that is the
             name the braces in the card's own words are matched on. */
          const one = { tenses: { [slot]: said[name] } };
          const rows = [...new Set(slotRows(one, slot).map(idish))].filter(Boolean).slice(0, 24);
          if (rows.length) out[slot] = rows;
        }
        return Object.keys(out).length ? { tenses: out } : {};
      }

      /* Which blank a sentence's blanks agree with, through the answer the
         app reads it through, every name narrowed like the names between
         braces and the whole capped like the tenses above. */
      /** @param {Record<string, any>} form */
      function slotWish(form) {
        const said = form && form.wish;
        if (!said || typeof said !== "object" || Array.isArray(said)) return {};
        /** @type {Record<string, string>} */
        const out = {};
        for (const [name, who] of Object.entries(said).slice(0, MAX_FILLS)) {
          const slot = slotName(name);
          const col = idish(who);
          if (slot && col) out[slot] = col;
        }
        return Object.keys(out).length ? { wish: out } : {};
      }

      /** @param {unknown} list */
      function storedExamples(list) {
        if (!Array.isArray(list)) return undefined;
        const out = [];
        for (const one of list) {
          if (!one || typeof one !== "object") continue;
          const ex = /** @type {Record<string, unknown>} */ (one);
          const ar = String(ex.ar || "").trim().slice(0, 400);
          const lat = String(ex.lat || "").trim().slice(0, 400);
          const en = String(ex.en || "").trim().slice(0, 400);
          if (!ar && !lat && !en) continue;
          const wish = idish(ex.wish);
          const as = idish(ex.as);
          out.push({ ar, ...(lat ? { lat } : {}), en, ...(wish ? { wish } : {}), ...(as ? { as } : {}) });
          if (out.length >= 3) break;
        }
        return out.length ? out : undefined;
      }

      /* A verb's examples of its other tenses: the same words, each with
         the row it is for, at most three a row. See TenseExample. */
      /** @param {unknown} list */
      function storedTenseExamples(list) {
        if (!Array.isArray(list)) return undefined;
        /** @type {Record<string, number>} */
        const count = {};
        const out = [];
        for (const one of list.slice(0, 60)) {
          if (!one || typeof one !== "object") continue;
          const ex = /** @type {Record<string, unknown>} */ (one);
          const row = idish(ex.row);
          const ar = String(ex.ar || "").trim().slice(0, 400);
          const lat = String(ex.lat || "").trim().slice(0, 400);
          const en = String(ex.en || "").trim().slice(0, 400);
          if (!row || !ar || !en || (count[row] || 0) >= 3) continue;
          count[row] = (count[row] || 0) + 1;
          const alt = Math.min(20, Math.max(0, Math.round(Number(ex.alt) || 0)));
          const as = idish(ex.as);
          out.push({ row, ar, ...(lat ? { lat } : {}), en, ...(alt ? { alt } : {}), ...(as ? { as } : {}) });
        }
        return out.length ? out : undefined;
      }

      /** @param {Record<string, any>} form */
      function slotAgrees(form) {
        /** @type {Record<string, string>} */
        const out = {};
        for (const [name, to] of Object.entries(slotLinks(form)).slice(0, MAX_FILLS)) {
          const slot = slotName(name);
          const target = to === NO_PARTNER ? NO_PARTNER : slotName(to);
          if (slot && target && target !== slot) out[slot] = target;
        }
        return Object.keys(out).length ? { agrees: out } : {};
      }

      /*
       * Which of the three kinds of card this one is — taken from the card
       * as it is stored, never from the request.
       *
       * A card is a word, a sentence or a conversation, and that is
       * settled when it is made and never again: it is what a student's
       * whole record hangs on, what every other card's blanks are written
       * against, and the three are asked, dealt and filled in three
       * different ways. The editor asks the question once, while the card
       * is being written and nothing can be lost by any answer — see
       * shapeChoices — and this is the same rule where it cannot be worked
       * around: by a build that has not caught up, by a card pasted in, or
       * by a save queued on a device before the rule existed.
       *
       * Kept rather than refused, because a refusal would lock an older
       * client out of cards it can otherwise edit perfectly well — and
       * because the failure this replaces was silent in the other
       * direction: a client that said nothing about `sentence` turned
       * every sentence it saved into a word.
       *
       * Read through isDialog and isSentence, which are the app's own two
       * answers, so this and the editor cannot come to disagree. Writing
       * the answer out also pins the kind of a card written before there
       * was anything to pin: until then a sentence was recognised by the
       * braces in its words, and taking the braces out made it a word.
       */
      /**
       * @param {Record<string, any>} was @param {Record<string, any>} sent
       * @returns {Record<string, any>}
       */
      function keptKind(was, sent) {
        if (isDialog(was)) {
          /* Its turns are the lesson, so they are the teacher's to edit —
             but never to empty, which is the one edit that would stop it
             being a scene. Whether it is a conversation or a text is the
             teacher's to change, the way a word's subtype is: it moves
             which questions it is asked and leaves every line's progress
             where it was. */
          const lines = sent.lines.length ? sent.lines : was.lines;
          /* And saying nothing about it is not saying "conversation": a
             build from before texts sends no subtype, and must not turn a
             text back into a conversation by saving it. A text has nobody
             in it, whoever sent the speakers. */
          const said = card.sceneKind;
          const text = said === undefined || said === null || said === "" ? isText(was) : said === TEXT;
          return text
            ? {
                sentence: false,
                sceneKind: TEXT,
                speakers: [],
                you: null,
                lines: lines.map((/** @type {Record<string, any>} */ l) => ({ ...l, who: 0 })),
                /* A text's song is what was sent: a song is a text's alone (0.843). */
                song: songKept(sent.song),
              }
            : { sentence: false, sceneKind: undefined, song: undefined, lines };
        }
        return { sentence: isSentence(was), speakers: [], you: null, lines: [], sceneKind: undefined, song: undefined };
      }

      /* A turn's cast, each entry narrowed to a blank's name and a
         member's, and capped like every other list here. */
      /** @param {Record<string, any>} ln */
      function rolesOf(ln) {
        const said = ln && ln.roles && typeof ln.roles === "object" ? ln.roles : {};
        /** @type {Record<string, string>} */
        const out = {};
        for (const name of Object.keys(said).slice(0, MAX_FILLS)) {
          const slot = slotName(name);
          const member = memberName(said[name]);
          if (slot && member && member !== slot) out[slot] = member;
        }
        return Object.keys(out).length ? { roles: out } : {};
      }

      /* A card's id, cleaned the way a card id is everywhere on this
         document — it is read back as identity. */
      /** @param {unknown} x */
      function cardIdish(x) {
        return String(x || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
      }

      /* The shape an id can take, which is all the server checks of one:
         which rows, columns and forms a card names is the client's
         business, and this only makes sure what comes back is nameable. */
      /** @param {unknown} x */
      function idish(x) {
        return String(x || "")
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, "")
          .slice(0, 24);
      }

      /*
       * An ID is the one name that reaches one card, so no two cards may
       * answer to it.
       *
       * The editor refuses a taken name while the teacher is still looking
       * at it, which is where it belongs and where it says something
       * useful. This is the same refusal for the saves that never went
       * through that screen — a stale tab, a queued draft from before the
       * rule, a script — because two cards answering to one `{{x}}` is
       * precisely what an ID exists to prevent, and neither of them can be
       * pointed at afterwards.
       *
       * Only when the name is new or has changed, so an ordinary save
       * costs nothing: an ID is typed once and read a hundred times, and
       * this is the once. A collision already on disk is left alone and
       * read exactly as it always was — this refuses the making of one,
       * not the having of one.
       */
      if (answersTo && answersTo !== cardRef(existing || {})) {
        const owner = (existing && existing.owner) || mine;
        const ids = (await readJson(store, K.myCards(owner))) || [];
        const rows = await readManyJson(store, ids.map((/** @type {string} */ x) => K.card(x)), EVENTUAL);
        const clash = rows.find((/** @type {any} */ c) => c && c.id !== id && cardRef(c) === answersTo);
        if (clash) return json({ error: "ref-taken", ref: answersTo }, 409);
      }

      if (existing) {
        /* created is whatever it already was. A card saved before this
           field existed has none, and must not acquire today's date by
           being edited — the reader falls back to `updated`, which for a
           card never edited is exactly when it was made and for one that
           has been is at least an upper bound. */
        /* And the shape a card was stored in before 0.138 goes, rather
           than being left underneath the new one. The word used to live on
           the card with its other forms in `subs` beside it; `fields`
           writes one `forms` list and said nothing about the old fields,
           so spreading `existing` first kept a stale copy of the word, its
           recordings and its answers on every card ever written — for
           ever, on the wire as well as on disk. Two shapes for one card is
           what 0.138 set out to remove, and a reader that picks the wrong
           half is not a hypothetical: the card editor read the word off
           the card until this release. JSON drops an undefined. */
        /** @param {Record<string, any>} on @param {Record<string, any>} f */
        const written = (on, f) => ({ ...on, ...RETIRED_CARD_FIELDS, ...f, ...keptKind(on, f) });
        /** A rename or a tag taken off the collection, on one version. */
        /** @param {Record<string, any>} one */
        const walked = (one) => {
          let out = one;
          for (const r of Array.isArray(walk && walk.renames) ? walk.renames : []) {
            out = renamedIn(out, String((r && r.from) || ""), String((r && r.to) || "")) || out;
          }
          for (const name of Array.isArray(walk && walk.drops) ? walk.drops : []) {
            out = droppedIn(out, String(name || "")) || out;
          }
          return out;
        };
        const { pending: was, ...live } = existing;
        /** What students will have after this save. */
        /** @type {Record<string, any>} */
        let nextLive;
        /** And the unpublished changes, where the card keeps any. */
        /** @type {Record<string, any> | null} */
        let nextWork = null;
        if (walk) {
          nextLive = walked(live);
          nextWork = was ? walked(withVersion(live, was.card || {})) : null;
        } else if (!isPublished(existing)) {
          /* Never published: the card is its own draft, and is written as
             any card always was. */
          nextLive = written(live, fields);
          if (asked) nextLive.status = asked;
        } else if (intoChanges) {
          /* The card screen, on a published card. The header is the one
             part of it that is not a version — see VERSIONED_KEYS — so it
             goes to the card itself; the rest waits in the changes. */
          nextLive = {
            ...live,
            fills: fields.fills,
            ref: fields.ref,
            ...("marksNotNeeded" in fields ? { marksNotNeeded: fields.marksNotNeeded } : {}),
          };
          nextWork = written(base || live, fields);
        } else {
          /* Anything else writes what students have, as it always did. */
          nextLive = written(live, touched ? fieldsFor({ ...live, ...pick(sent) }) : fields);
          if (was) {
            /* And the same change into the changes, so that publishing
               them later does not undo it. Where the sender named what it
               changed, that is laid over the changes; where it sent the
               whole card, whatever moved on the published card moves in
               the changes too. */
            const after = versionOf(nextLive);
            const before = versionOf(live);
            const moved = VERSIONED_KEYS.filter((k) => JSON.stringify(before[k]) !== JSON.stringify(after[k]));
            nextWork = touched
              ? written(base || live, fields)
              : withVersion(base || live, Object.fromEntries(moved.map((k) => [k, after[k]])));
          }
        }
        saved = {
          ...nextLive,
          /* Undefined where the changes come to nothing — the teacher put
             back what students have — so a card with nothing waiting says
             so. JSON drops it. */
          pending: nextWork && !sameVersion(nextLive, nextWork)
            ? {
                status: asked || (was && was.status) || "draft",
                card: versionOf(nextWork),
                updated: Date.now(),
                by: mine,
              }
            : undefined,
          rev: (existing.rev || 1) + 1,
          /* Its org, whatever the rebuild above kept: a card that lost it
             would fall back into Main. */
          ...(existing.org ? { org: existing.org } : {}),
          updated: Date.now(),
          /* Who changed it last (0.711). */
          editedBy: mine,
        };
      } else {
        const newId = `k${randomBytes(6).toString("hex")}`;
        const now = Date.now();
        if (body.personal === true && !iManage && !(await everyCourse(store)).some((c) => isTeacher(c, mine))) {
          return json({ error: "not-teaching" }, 403);
        }
        /* A pronoun written into another teacher's shared set (0.696) is
           theirs, so the set stays one teacher's: whose set a course uses
           is chosen by teacher. Only into a set they have in this space. */
        let owner = mine;
        const forOwner = String(body.forOwner || "");
        const setKind = setKindOfRec(fields);
        if (forOwner && forOwner !== mine && body.personal !== true && setKind) {
          const theirs = (await spaceWordSets())[setKind].some((p) => p.owner === forOwner && p.lang === fields.lang);
          if (!theirs || !(await teachesHere())) return json({ error: "not-yours" }, 403);
          owner = forOwner;
        }
        saved = {
          id: newId,
          org: acting,
          /* Personal or not is decided here, once (0.545). */
          ...(body.personal === true ? { personal: true } : {}),
          owner,
          ...fields,
          /* The card screen makes every card a draft, and an import makes
             it Ready for review: nobody sees it until it is published. A
             card made anywhere else — the Pronouns screen, a split, an
             older build — is published as it always was. */
          ...(asked ? { status: asked } : {}),
          rev: 1,
          created: now,
          updated: now,
          editedBy: mine,
        };
        /* Added to whatever the list holds when the write lands. Read and
           written whole, two cards made at once cost one of them its place
           in it — and a card missing from here is a card that is on disk
           and in nobody's collection. */
        if (!(await hasRoom(store, acting, recordBytes(saved)))) return json({ error: "space-full" }, 413);
        await updateJson(store, K.myCards(owner), (list) => (list || []).concat([newId]));
      }
      /* Save and publish: what was just written goes out to students in
         the same step, as card-status "published" would put it — a draft
         loses its status, and changes waiting on a published card become
         the card. One request rather than a save and then a status, so a
         save kept on a device offline is published when it goes up, and a
         dropped connection cannot leave it saved but not out. A walk is
         another card's rename reaching this one, and publishes nothing. */
      if (body.publish === true && !walk) {
        const { pending: waiting, ...out } = saved;
        saved = waiting ? withVersion(out, waiting.card || {}) : out;
        delete saved.status;
      }
      const grew = existing ? recordBytes(saved) - recordBytes(existing) : 0;
      if (grew > SMALL_CHANGE && !(await hasRoom(store, acting, grew))) return json({ error: "space-full" }, 413);

      /* Which decks it belongs to travels with the card. Older clients sent
         this as deckIds, so both names are honoured rather than silently
         leaving the card in no deck at all. */
      const wantedModules = Array.isArray(body.decks)
        ? body.decks
        : Array.isArray(body.deckIds)
        ? body.deckIds
        : null;

      /* Only the decks that gain or lose the card are read and written. A
         deck that keeps it is still bumped when the card's content changed,
         so the version a student's device compares against moves too. */
      /*
       * Membership as a change, not a list (0.580, audit finding 11).
       *
       * A screen that sends `decksWere` — the decks it believed the card
       * was in — is saying what it added and what it took away. That is
       * laid over the decks the card is in now, read again here, so a
       * screen that was out of date does not put back a deck somebody else
       * removed or take away one they added. Without it, the list sent is
       * the list, as older builds expect.
       */
      const modulesWere = Array.isArray(body.decksWere) ? body.decksWere.map(String) : null;
      const takesModules = wantedModules && !(touched && !touched.includes("decks")) && !walk;
      if (takesModules && modulesWere && id) {
        const now = await loadCard(id);
        if (now) current = await modulesHolding(now);
      }
      const wanted = takesModules
        ? modulesWere
          ? (() => {
              const asked = new Set(wantedModules.map(String));
              const were = new Set(modulesWere);
              const add = [...asked].filter((x) => !were.has(x));
              const remove = new Set([...were].filter((x) => !asked.has(x)));
              return new Set([...current, ...add].filter((x) => !remove.has(x)));
            })()
          : new Set(wantedModules)
        : new Set(current);
      /* Whether what students have of this card moved, which is what makes
         their devices fetch it again. A change to a draft, or to a
         published card's unpublished changes, moves nothing of theirs. */
      const liveMoved = seenByStudents(existing || { status: "draft" }) !== seenByStudents(saved);
      const reached = new Set([...current, ...wanted]);
      /** @type {string[]} */
      const final = [];
      const moduleRecords = [];
      /** @type {{ id: string, title: string }[]} */
      const refusedLocked = [];
      for (const did of reached) {
        const d = await readModule(store, did);
        if (!d) continue;
        const has = current.includes(did);
        const want = wanted.has(did);
        if (want !== has && !(await mayEditModule(d))) {
          /* Not this person's deck to change: leave it as it was. */
          if (has) final.push(did);
          continue;
        }
        /* A personal card stays in My space (0.545): never into a deck of
           the space — that is what copying a deck is for. */
        if (want && !has && saved.personal && !d.personal) continue;
        /* A locked deck's cards stay as they are, whoever asks. Left as it
           was and named in the answer, so a save queued offline before the
           lock still lands its words and the teacher is told which deck
           did not take the change. */
        if (want !== has && d.locked && MODULE_LOCKS) {
          if (has) final.push(did);
          refusedLocked.push({ id: d.id, title: d.title });
          continue;
        }
        const ids = await moduleCardIds(d);
        const next = want
          ? ids.includes(saved.id)
            ? ids
            : ids.concat([saved.id])
          : ids.filter((x) => x !== saved.id);
        if (want) final.push(did);
        const changedMembership = next.length !== ids.length;
        if (!changedMembership && !(id && liveMoved)) continue;
        /*
         * This one card in or out of whatever the deck holds when the
         * write lands, rather than a whole list worked out beforehand.
         *
         * Two teachers filing cards into one deck at the same moment each
         * read its membership, each added their own card to the copy they
         * held, and the second wrote over the first: a card saved, stored,
         * and in no deck. The card being saved is the only one this
         * request has anything to say about, so it is the only one the
         * write changes.
         */
        const record = await updateJson(store, K.deck(did), (fresh) => {
          /* A deck deleted while this save ran stays deleted: writing it
             back from the copy read above would bring it back with no
             place in the index (0.580). */
          if (!fresh) return null;
          const base = fresh;
          const held = Array.isArray(base.cardIds) && base.cardIds.length ? base.cardIds : ids;
          const now = want
            ? held.includes(saved.id) ? held : held.concat([saved.id])
            : held.filter((/** @type {string} */ x) => x !== saved.id);
          return {
            ...base,
            cardIds: now,
            cardCount: now.length,
            version: (base.version || 1) + 1,
            updated: Date.now(),
            editedBy: mine,
          };
        });
        if (record) moduleRecords.push(record);
        else if (want) final.splice(final.indexOf(did), 1);
      }
      /*
       * A turn picked from a sentence card carries that sentence's words,
       * as they are now.
       *
       * The editor copied them when the teacher picked it, and copies them
       * again whenever the scene is opened; this is the same step where it
       * cannot be skipped, so what is stored is never older than the save.
       * A sentence that has gone, or that is no longer a sentence, leaves
       * the turn as the words it last had, typed into the scene — which is
       * what it now is — and reviewed with the scene's own turns.
       */
      /* Each version from the sentence's own version: what students have
         from what students have of it, and the changes from what the
         teacher sees of it. A sentence nobody has published yet is left
         where it was on the published scene rather than cut loose from it
         — it is coming, and the turn should follow it when it does. */
      /**
       * @param {Record<string, any>} one
       * @param {boolean} published
       */
      const refreshLines = async (one, published) => {
        let lines = linesOf(one);
        if (lines.some((l) => pickedFrom(l))) {
          const ids = [...new Set(lines.map((l) => pickedFrom(l)).filter(Boolean))];
          const rows = await readManyJson(store, ids.map((x) => K.card(x)), EVENTUAL);
          /** @type {Map<string, any>} */
          const sources = new Map();
          /** @type {Set<string>} */
          const coming = new Set();
          ids.forEach((x, i) => {
            const row = rows[i];
            const c = row && (published ? row : workingOf(row));
            if (!c || isDialog(c) || !isSentence(c)) return;
            if (published && !isPublished(row)) coming.add(x);
            else sources.set(x, c);
          });
          lines = lines.map((l) => {
            const from = pickedFrom(l);
            if (!from || coming.has(from)) return l;
            const source = sources.get(from);
            if (!source) {
              const { from: _gone, ...typed } = l;
              return typed;
            }
            return pickedLine(l, source);
          });
        }
        /* And the cast kept only for blanks each turn actually has, now
           that its words are final. */
        if (lines.some((l) => l.roles)) {
          lines = lines.map((l) => {
            const { roles: _was, ...rest } = /** @type {any} */ (l);
            const roles = cleanRoles(l);
            return roles ? { ...rest, roles } : rest;
          });
        }
        return lines;
      };
      if (linesOf(saved).length) saved.lines = await refreshLines(saved, isPublished(saved));
      if (saved.pending && Array.isArray(saved.pending.card.lines) && saved.pending.card.lines.length) {
        const lines = await refreshLines(withVersion(saved, saved.pending.card), false);
        saved.pending = { ...saved.pending, card: { ...saved.pending.card, lines } };
      }

      /*
       * A sentence nobody has read is not shown.
       *
       * A card that makes sentences — a frame with blanks, a verb's own
       * sentence, a conversation with a blank in a turn — starts with an
       * empty review when it is made, and a card from before review existed
       * gets one the first time the words it is filled into change: the
       * sentences it makes then are new sentences, and wait for a teacher
       * exactly as a new card's do. See review.ts.
       *
       * Only ever started here, never cleared or filled: what a teacher
       * approved is theirs to change, through review-card. Approval is kept
       * as fingerprints of the words shown, so an edit needs nothing done
       * to a review that exists — the changed sentences are simply not on
       * it. A card that makes no sentences is left without one.
       */
      /* Asked of the version the teacher works on: the review is one list
         for both versions — an approval is of the words shown, whichever
         version shows them — and the changes are where new sentences are
         written. */
      if (!reviewOf(saved) && holedParts(workingOf(saved)).length) {
        const framed = (/** @type {any} */ c) =>
          JSON.stringify(holedParts(c).map((f) => [f.ar, f.lat, f.en, f.tenses || null, f.row || "", f.agrees || null]));
        if (!existing || framed(workingOf(existing)) !== framed(workingOf(saved))) {
          saved.review = { ok: [], no: [], at: Date.now(), by: mine };
        }
      }
      saved.inDecks = final;
      /*
       * Two saves of one card at once keep both edits (0.580, audit
       * findings 4 and 11).
       *
       * `saved` was worked out from the card as this request read it. If
       * the card moved since — another tab, another teacher, a status
       * change — only what this request changed is laid over the card as
       * it stands now, field by top-level field. Two people changing the
       * same field at the same moment still leaves the later one's; see
       * DECISIONS.md. The decks are this request's change to the card's
       * membership laid over the membership it has now.
       */
      const before = existing;
      const modulesAdded = final.filter((x) => !current.includes(x));
      const modulesRemoved = current.filter((x) => !final.includes(x));
      const wrote = /** @type {Record<string, any>} */ (await updateJson(store, K.card(saved.id), (/** @type {any} */ fresh) => {
        if (!fresh || !before || (fresh.rev || 1) === (before.rev || 1)) return saved;
        /** @type {Record<string, any>} */
        const was = before;
        const changed = Object.keys({ ...was, ...saved }).filter(
          (k) => JSON.stringify(was[k]) !== JSON.stringify(saved[k]),
        );
        /** @type {Record<string, any>} */
        const merged = { ...fresh };
        for (const k of changed) {
          if (saved[k] === undefined) delete merged[k];
          else merged[k] = saved[k];
        }
        merged.rev = (fresh.rev || 1) + 1;
        const held = Array.isArray(fresh.inDecks) ? fresh.inDecks : current;
        merged.inDecks = [...new Set([...held, ...modulesAdded])].filter((x) => !modulesRemoved.includes(x));
        return merged;
      }));
      saved = wrote;
      /* Through the same answer the bundling uses, so a card that fills a
         blank only by the kind of word it is moves the revision too. */
      /* And a sentence moves it too, because a scene may have picked it:
         the scene's decks are not this card's, and it is this teacher's
         revision that tells their students' devices to fetch the scene's
         lines again. */
      /* And a pronoun, because a course may send its students this
         teacher's pronouns in place of the ones its decks hold (0.696) —
         decks this card is not in, whose versions do not move. */
      /* And an ending, or a word the endings are practised on (0.851), for
         the same reason: a module holding the set takes the chosen words. */
      if (liveMoved && (fillsOf(saved).length || wasFilling || isSentence(saved) || setKindOfRec(saved) || saved.withEndings === true || wasEndings)) {
        await bumpFills(saved.owner || "");
      }
      await taught();
      /* `trimmed` only where something was — an ordinary save says nothing,
         and the client has nothing to report. */
      return json({
        ok: true,
        card: { ...teacherView(saved), decks: saved.inDecks || final },
        /* The screen folds these over the decks it holds, so they say
           which courses hold them the way my-decks does. */
        decks: await withLinks(store, moduleRecords),
        ...(trimmed.length ? { trimmed } : {}),
        ...(refusedLocked.length ? { locked: refusedLocked } : {}),
      });
    }

    /*
     * Whether this person may change a card: its owner, an administrator,
     * or a teacher of a course one of its decks is in. The same rule a
     * save is held to, for the actions that change a card without saving
     * its words.
     */
    /** @param {Card} card */
    async function mayEditCard(card) {
      if (!card) return false;
      if (card.owner === mine || iManage) return true;
      for (const did of await modulesHolding(card)) {
        if (await canEditModule(store, await readModule(store, did), mine, iManage)) return true;
      }
      return false;
    }

    /**
     * Puts a recording on a card, for whoever was found to be allowed.
     * @param {Record<string, any>} card
     * @param {any} slot
     * @param {any} take
     * @returns {Promise<{ error: string, status: number } | { card: Record<string, any>, holding: string[] }>}
     */
    async function recordOnto(card, slot, take) {
      const hash = String((take && take.hash) || "");
      const over = String((take && take.over) || "");
      const part = slot && slot.part === "lines" ? "lines" : "forms";
      const at = Number(slot && slot.at);
      if (!/^[a-f0-9]{64}$/.test(hash) || (over && !/^[a-f0-9]{64}$/.test(over)) || !Number.isInteger(at)) {
        return { error: "bad-hash", status: 400 };
      }
      /** @type {import("../../src/record-on.ts").SlotAt} */
      const where = { part, at, ar: String(slot.ar || ""), ...(Number.isInteger(slot.answer) ? { answer: slot.answer } : {}), ...(slot.word === "i" || slot.word === "you" ? { word: slot.word } : {}) };
      const what = { hash, over, slow: !!take.slow, who: seenName(take.who, NAME_MAX) };
      let found = true;
      /** @type {any} */
      let was = card;
      const next = await updateJson(store, K.card(card.id), (/** @type {any} */ c) => {
        found = false;
        if (!c) return null;
        was = c;
        const { pending, ...live } = c;
        const nextLive = withTake(live, where, what);
        const work = pending ? withTake(pending.card || {}, where, what) : null;
        if (!nextLive && !work) return null;
        found = true;
        return {
          ...(nextLive || live),
          ...(pending ? { pending: work ? { ...pending, card: work, updated: Date.now() } : pending } : {}),
          rev: (c.rev || 1) + 1,
          updated: Date.now(),
          editedBy: mine,
        };
      });
      if (!next || !found) return { error: "word-gone", status: 409 };
      const holding = await modulesHolding(next);
      if (isPublished(next)) {
        for (const did of holding) {
          await updateJson(store, K.deck(did), (/** @type {any} */ d) =>
            d ? { ...d, version: (d.version || 1) + 1, updated: Date.now(), editedBy: mine } : null,
          );
        }
        if (fillsOf(was).length || isSentence(next)) await bumpFills(next.owner || "");
      }
      await taught();
      return { card: next, holding };
    }

    /**
     * The same, and onto every other pair of the same teacher's people that
     * has the word, where it is a word of a pair (0.964). One that cannot
     * take it is passed over: the word it was asked for has it.
     * @param {Record<string, any>} card @param {any} slot @param {any} take
     * @returns {Promise<{ error: string, status: number } | { cards: Record<string, any>[] }>}
     */
    async function recordWord(card, slot, take) {
      const first = await recordOnto(card, slot, take);
      if ("error" in first) return first;
      const done = [first];
      if (isPairCard(card) && slot && slot.word) {
        const ids = (await readJson(store, K.myCards(card.owner))) || [];
        const rest = (await readManyJson(store, ids.filter((/** @type {string} */ x) => x !== card.id).map(K.card)))
          .filter((c) => c && c.lang === card.lang && isPairCard(c));
        for (const other of rest) {
          /* As it is worked on or as students have it, one switched off
             too: it may come back. */
          const same = [workingOf(other), other].flatMap((c) => {
            const two = wordsOfPair(String((formsOf(c)[0] || {}).ar || ""));
            return PAIR_SIDES.filter((w) => two[w] && wordKey(two[w]) === wordKey(slot.ar)).map((w) => ({ part: "forms", at: 0, word: w, ar: two[w] }));
          })[0];
          if (!same) continue;
          const r = await recordOnto(other, same, take);
          if (!("error" in r)) done.push(r);
        }
      }
      return { cards: done.map((r) => ({ ...teacherView(r.card), decks: r.holding })) };
    }

    /*
     * A teacher's say on the sentences a card makes.
     *
     * `ok` are fingerprints approved, `no` are fingerprints struck, and
     * `clear` are ones to forget either way — see review.ts. Merged into
     * what the card already carries rather than replacing it, so two
     * teachers working through one card at once each keep what they did,
     * and a report struck from the reports list does not undo a review
     * somebody else has open.
     *
     * A card's words are not touched and its revision does not move — a
     * review is not an edit, and a report filed against the card still
     * reads as being about the card as it stands. The decks holding it do
     * move, because that is what tells a student's device to fetch.
     */
    if (action === "review-card") {
      const id = String(body.cardId || "").replace(/[^A-Za-z0-9_-]/g, "");
      const card = id ? await loadCard(id) : null;
      if (!card) return json({ error: "no-card" }, 404);
      if (!(await mayEditCard(card))) return json({ error: "not-yours" }, 403);
      /** @param {unknown} list */
      const keysIn = (list) => (Array.isArray(list) ? list : []).filter(isSentenceKey).slice(0, MAX_REVIEWED);
      const ok = keysIn(body.ok);
      const no = keysIn(body.no);
      const clear = keysIn(body.clear);
      const next = await updateJson(store, K.card(id), (/** @type {any} */ c) => {
        if (!c) return null;
        const was = reviewOf(c) || {};
        const okSet = new Set(Array.isArray(was.ok) ? was.ok : []);
        const noSet = new Set(Array.isArray(was.no) ? was.no : []);
        for (const k of clear) {
          okSet.delete(k);
          noSet.delete(k);
        }
        for (const k of ok) {
          noSet.delete(k);
          okSet.delete(k);
          okSet.add(k);
        }
        for (const k of no) {
          okSet.delete(k);
          noSet.delete(k);
          noSet.add(k);
        }
        /* Newest kept where a list outgrows the cap: fingerprints of
           sentences a frame no longer makes are what falls off first, and
           losing one of those costs nothing. */
        return {
          ...c,
          review: {
            ok: [...okSet].slice(-MAX_REVIEWED),
            no: [...noSet].slice(-MAX_REVIEWED),
            at: Date.now(),
            by: mine,
          },
        };
      });
      const holding = await modulesHolding(next || card);
      for (const did of holding) {
        await updateJson(store, K.deck(did), (/** @type {any} */ d) =>
          d ? { ...d, version: (d.version || 1) + 1, updated: Date.now() } : null,
        );
      }
      /* A sentence's review is also the review of every scene turn picked
         from it, and those scenes are in other decks — so its teacher's
         revision moves, as it does when the sentence is saved. */
      if (isSentence(next || card)) await bumpFills((next || card).owner || "");
      await taught();
      return json({ ok: true, card: { ...teacherView(next || card), decks: holding } });
    }

    /*
     * One recording, onto the word it is of (0.913): what recording a
     * module's missing words sends, once a word.
     *
     * Onto the card as students have it and into its unpublished changes
     * alike, so it is heard at once and publishing later does not lose it;
     * and nothing else of the changes goes out with it. The card is found
     * by what it says, so a teacher editing it meanwhile costs nothing.
     */
    if (action === "record-card") {
      const id = String(body.cardId || "").replace(/[^A-Za-z0-9_-]/g, "");
      const card = id ? await loadCard(id) : null;
      if (!card) return json({ error: "no-card" }, 404);
      if (!(await mayEditCard(card))) return json({ error: "not-yours" }, 403);
      const r = await recordWord(card, body.slot, body.take);
      if ("error" in r) return json({ error: r.error }, r.status);
      return json({ ok: true, card: r.cards[0], ...(r.cards.length > 1 ? { also: r.cards.slice(1) } : {}) });
    }

    /*
     * A card's status: Draft, Ready for review, or Published — and, on a
     * published card, the status of its unpublished changes.
     *
     * `to` is one of:
     *   draft, review   the card's status, or its changes' where it is
     *                   published and has some
     *   published       publish the card, or publish its changes over
     *                   what students have
     *   discard         throw the changes away; students' card stands
     *   unpublish       take the card away from students. What the
     *                   teacher was working on is kept, as a draft —
     *                   their changes where there were any — and every
     *                   student's progress on it is set aside on their
     *                   device the way a withdrawn card's is, and comes
     *                   back if it is published again.
     *
     * Whoever may change the card may do any of these, including publish
     * their own changes: "Ready for review" changes nothing yet but what
     * the card says about itself.
     */
    if (action === "card-status") {
      const id = String(body.cardId || "").replace(/[^A-Za-z0-9_-]/g, "");
      const to = String(body.to || "");
      const card = id ? await loadCard(id) : null;
      if (!card) return json({ error: "no-card" }, 404);
      if (!(await mayEditCard(card))) return json({ error: "not-yours" }, 403);
      if (![...CARD_STATUSES, "discard", "unpublish"].includes(to)) return json({ error: "bad-status" }, 400);
      /* Worked out from the card as it stands when the write lands, not as
         it was read above, so a save that landed in between keeps its
         words (0.580, audit finding 11). */
      /**
       * @param {any} c
       * @returns {{ error: string } | { next: Record<string, any> }}
       */
      const statusOf = (c) => {
        /** @type {Record<string, any>} */
        let next;
        const { pending, ...live } = c;
        if (!isPublished(c)) {
          if (to === "discard" || to === "unpublish") return { error: "not-published" };
          next = to === "published" ? { ...live, status: undefined } : { ...live, status: to };
        } else if (to === "unpublish") {
          next = { ...workingOf(c), status: pending && pending.status === "review" ? "review" : "draft" };
        } else if (!pending) {
          if (to !== "published") return { error: "no-changes" };
          next = c;
        } else if (to === "discard") {
          next = live;
        } else if (to === "published") {
          next = withVersion(live, pending.card || {});
        } else {
          next = { ...c, pending: { ...pending, status: to } };
        }
        return { next: { ...next, rev: (c.rev || 1) + 1, updated: Date.now(), editedBy: mine } };
      };
      const first = statusOf(card);
      if ("error" in first) return json({ error: first.error }, 400);
      /** @type {any} */
      let was = card;
      /** @type {string | null} */
      let refused = null;
      const next = /** @type {Record<string, any>} */ (await updateJson(store, K.card(id), (/** @type {any} */ fresh) => {
        if (!fresh) {
          refused = "no-card";
          return null;
        }
        const c = fresh;
        const r = statusOf(c);
        was = c;
        if ("error" in r) {
          refused = r.error;
          return null;
        }
        refused = null;
        return r.next;
      }));
      if (refused) return json({ error: refused }, refused === "no-card" ? 404 : 400);
      const holding = await modulesHolding(was);
      if (seenByStudents(was) !== seenByStudents(next)) {
        for (const did of holding) {
          await updateJson(store, K.deck(did), (/** @type {any} */ d) =>
            d ? { ...d, version: (d.version || 1) + 1, updated: Date.now(), editedBy: mine } : null,
          );
        }
        if (fillsOf(was).length || fillsOf(next).length || isSentence(was) || isSentence(next)) {
          await bumpFills(next.owner || "");
        }
      }
      await taught();
      return json({ ok: true, card: { ...teacherView(next), decks: holding } });
    }

    /*
     * The reports learners have sent, for an administrator working in the
     * teaching space — with the card, so the screen can open its review
     * without a second request, and with what has become of it since, the
     * way the administrator's list says.
     *
     * From 0.246 to 0.411 these went to every teacher who could change the
     * card. The owner asked in 0.412 for reports to be the administrator's
     * alone: a report is a learner's word about the course, sometimes about
     * its teacher. Anyone else gets an empty list rather than a refusal, so
     * an older build still on a teacher's device simply shows none.
     */
    if (action === "my-reports") {
      if (!iManage) return json({ ok: true, flags: [], cards: [] });
      const flagIds = await readIndex(store, "flags");
      const rows = here(await readManyJson(store, flagIds.map((x) => K.flag(x)))).filter(Boolean);
      /** @type {Map<string, any>} */
      const cardsById = new Map();
      /** @type {Map<string, boolean>} */
      const allowed = new Map();
      const out = [];
      for (const f of rows) {
        const cid = cardIdOf(f.cardId);
        if (!cid) continue;
        if (!cardsById.has(cid)) cardsById.set(cid, await loadCard(cid));
        const card = cardsById.get(cid);
        if (!allowed.has(cid)) {
          let may = card ? await mayEditCard(card) : false;
          if (!may && !card && f.deckId) {
            may = await canEditModule(store, await readModule(store, String(f.deckId)), mine, iManage);
          }
          allowed.set(cid, may);
        }
        if (!allowed.get(cid)) continue;
        const cardState = !card ? "gone" : (card.rev || 1) > (f.cardRev || 0) && f.cardRev ? "edited" : "here";
        out.push({ ...f, cardId: cid, cardState });
      }
      const cards = [...cardsById.entries()]
        .filter(([cid, c]) => c && allowed.get(cid))
        .map(([, c]) => c);
      return json({ ok: true, flags: out.reverse(), cards });
    }

    /* A report read and dealt with, from the teaching space. Only an
       administrator's dismissal counts — see my-reports. The Flags list
       loses it too: there is one report, and it has been answered. */
    if (action === "dismiss-reports") {
      if (!iManage) return json({ ok: true, deleted: 0 });
      const wanted = new Set((Array.isArray(body.flagIds) ? body.flagIds : []).map(String).slice(0, 100));
      if (!wanted.size) return json({ ok: true, deleted: 0 });
      const ids = await readIndex(store, "flags");
      /** @type {string[]} */
      const gone = [];
      for (const fid of ids) {
        if (!wanted.has(fid)) continue;
        const f = await readJson(store, K.flag(fid));
        if (!f || !inScope(f)) continue;
        const card = await loadCard(cardIdOf(f.cardId));
        const may = card
          ? await mayEditCard(card)
          : !!f.deckId && (await canEditModule(store, await readModule(store, String(f.deckId)), mine, iManage));
        if (!may) continue;
        await store.delete(K.flag(fid)).catch(() => {});
        await forgetShots(store, fid);
        gone.push(fid);
      }
      if (gone.length) {
        await updateJson(store, K.index("flags"), (/** @type {any} */ list) =>
          (list || []).filter((/** @type {string} */ x) => !gone.includes(x)),
        );
      }
      return json({ ok: true, deleted: gone.length });
    }

    if (action === "delete-cards") {
      const ids = (Array.isArray(body.cardIds) ? body.cardIds : [])
        .map((/** @type {unknown} */ x) => String(x || ""))
        .filter(Boolean)
        .slice(0, 100);
      if (!ids.length) return json({ error: "no-card" }, 400);
      const result = await deleteCards(ids);
      if (result.deleted.length) await taught();
      return json({ ok: true, ...result });
    }

    if (action === "delete-card") {
      const id = String(body.cardId || "");
      const result = await deleteCards([id]);
      if (result.missing.length) return json({ error: "no-card" }, 404);
      if (result.refused.length) return json({ error: "not-yours" }, 403);
      await taught();
      return json({ ok: true });
    }

    if (action === "my-decks") {
      const ids = await readIndexHere(store, "decks");
      const rows = here(await readManyJson(store, ids.map((id) => K.deck(id)))).filter(Boolean);

      /* Mine, plus every deck in a course I teach — those are mine to work on
         too, and hiding them meant a co-teacher could not find the material
         they had been brought in to look after. */
      const courses = await everyCourse(store);
      const teaching = new Set(courses.filter((c) => isTeacher(c, mine)).flatMap((c) => c.decks || []));

      /* With the courses that hold each one read off those courses, which
         is what the course screen, Manage decks and a deck's settings all
         show — see linksOf. */
      /* Less a personal set in a space where they are switched off (0.684). */
      const off = await setsOffAmong(store, rows.filter((d) => d.set).map((d) => orgOf(d)));
      const shown = rows.filter((d) => !hidesSet(off, d) && (d.owner === mine || teaching.has(d.id) || (iManage && !d.personal)));
      /* And which of its number parts reach nobody yet — see partsWaiting. */
      const waiting = await partsWaiting(shown, courses);
      /* Who made each one and who last changed it, by name (0.711): one
         look-up for the whole answer. */
      const deckNames = await namesOf(shown.flatMap((d) => [d.owner, d.editedBy || ""]));
      const modules = shown.map((d) => ({
        ...d,
        courses: linksOf(d, courses),
        cardCount: (d.cardIds || []).length,
        mine: d.owner === mine,
        ...(waiting.has(d.id) ? { partsWaiting: waiting.get(d.id) } : null),
        ...(d.owner ? { ownerName: deckNames[d.owner] || d.owner } : null),
        ...(d.editedBy ? { editedByName: deckNames[d.editedBy] || d.editedBy } : null),
      }));
      return jsonTagged(req, { ok: true, decks: modules });
    }

    if (action === "rename-deck") {
      const module = await readModule(store, String(body.deckId || ""));
      if (!module) return json({ error: "no-deck" }, 404);
      if (!(await canEditModule(store, module, mine, iManage)))
        return json({ error: "not-yours" }, 403);
      const title = String(body.title || "").trim().slice(0, 60);
      if (!title) return json({ error: "title-required" }, 400);
      /* The title onto the deck as it is now, not onto the copy read above:
         written whole, that copy undid whatever landed in between — a card
         filed into it, a course it was added to. The same for every change
         to a deck below. */
      await updateJson(store, K.deck(module.id), (/** @type {Module | null} */ fresh) =>
        fresh ? { ...fresh, title, updated: Date.now(), editedBy: mine } : null
      );
      await taught();
      return json({ ok: true, title });
    }

    /*
     * Sharing a module with a student (0.848): the students who have it,
     * each with their own sign-in code, for a link that signs that one
     * student in and opens the module. Teachers are sent their students'
     * codes here and only here, and only for students on a course they
     * teach that carries the module (the owner's decision, December 2026).
     * Nobody who runs a space or is in more than one has a link, for the
     * reason space admins are never sent one for them. POST, so the answer
     * is never cached by ETag; nothing here is logged.
     */
    if (action === "module-share") {
      const module = await readModule(store, String(body.moduleId || ""));
      if (!module) return json({ error: "no-deck" }, 404);
      if (module.personal) return json({ error: "personal" }, 400);
      const courses = (await everyCourse(store)).filter(
        (c) => orgOf(c) === acting && (c.decks || []).includes(module.id)
      );
      if (!iManage && !courses.some((c) => isTeacher(c, mine))) return json({ error: "not-teaching" }, 403);
      const shown = iManage ? courses : courses.filter((c) => isTeacher(c, mine));
      const reaching = shown.filter((c) => module.unit !== true || isLiveIn(c, module.id));
      const handles = [...new Set(reaching.flatMap((c) => c.students || []))].filter((h) => h && h !== mine);
      const accounts = (await readManyJson(store, handles.map((h) => K.user(h)))).filter(
        (u) => u && !suspensionIn(u, acting)
      );
      const judge = await keyOnlyJudge(store);
      const why = (/** @type {any} */ u) => (judge(u) ? "runs-space" : memberOf(u).length > 1 ? "many-spaces" : "");
      const links = await ensureLinks(store, accounts.filter((u) => !why(u)));
      const students = accounts
        .map((u) => {
          const linkKey = why(u) ? "" : links.get(u.handle) || "";
          return {
            handle: u.handle,
            name: String(u.displayName || u.handle),
            linkKey,
            why: why(u) || (linkKey ? "" : "no-links"),
          };
        })
        .sort((a, b) => a.name.localeCompare(b.name));
      const draft = module.unit === true && shown.length > 0 && reaching.length === 0;
      return json({ ok: true, slug: (actingOrgDoc && actingOrgDoc.slug) || "", draft, students });
    }

    /*
     * Locking a deck: its cards stay exactly the ones it has until it is
     * unlocked. Anyone who may change the deck may lock or unlock it.
     * What the cards say is not locked — only which cards are in it.
     */
    if (action === "lock-deck") {
      const module = await readModule(store, String(body.deckId || ""));
      if (!module) return json({ error: "no-deck" }, 404);
      if (!(await canEditModule(store, module, mine, iManage)))
        return json({ error: "not-yours" }, 403);
      const locked = !!body.locked;
      await updateJson(store, K.deck(module.id), (/** @type {Module | null} */ fresh) => {
        if (!fresh) return null;
        const { locked: _was, ...rest } = fresh;
        return { ...(locked ? { ...rest, locked: true } : rest), updated: Date.now(), editedBy: mine };
      });
      await taught();
      return json({ ok: true, locked });
    }

    /*
     * Which parts of the teacher's numbers a deck holds — 0 to 10, counting
     * things 3 to 10, telling the hour — by the range's id.
     *
     * Numbers are one document per language and not cards, so a deck
     * cannot list them the way it lists its cards: it names the parts, and
     * each student's device files the matching skill and the words it is
     * built of under the deck. A part in no deck reaches nobody. Locked
     * like the cards are, because it is the same question: what the deck
     * holds.
     */
    if (action === "set-deck-parts") {
      const module = await readModule(store, String(body.deckId || ""));
      if (!module) return json({ error: "no-deck" }, 404);
      if (!(await canEditModule(store, module, mine, iManage)))
        return json({ error: "not-yours" }, 403);
      if (module.locked && MODULE_LOCKS) return json({ error: "deck-locked" }, 409);
      const asked = Array.isArray(body.parts) ? body.parts : [];
      const parts = [
        ...new Set(
          asked
            .map((/** @type {unknown} */ p) => String(p || "").trim())
            .filter((/** @type {string} */ p) => /^(numbers|time):[a-z0-9+-]{1,40}$/.test(p))
        ),
      ].slice(0, 50);
      const next = await updateJson(store, K.deck(module.id), (/** @type {Module | null} */ fresh) => {
        if (!fresh) return null;
        const { parts: _was, ...rest } = fresh;
        return { ...rest, ...(parts.length ? { parts } : null), updated: Date.now(), editedBy: mine };
      });
      await taught();
      /* And which of them reach nobody yet, so the deck can say so at once. */
      const waiting = next ? (await partsWaiting([next], await everyCourse(store))).get(next.id) : null;
      return json({ ok: true, parts, partsWaiting: waiting || [] });
    }

    /*
     * Whether a deck is a personal set, and how (0.629): its wording, its
     * word lists (other decks, by id), which words are said with the name,
     * and what is asked. The whole of it each time, or null to make the
     * deck an ordinary one again. A deck in My space is never one: a set's
     * answers are a course's students'. Locked like the cards are, because
     * the lists are what the deck holds as much as its cards — see
     * src/sets.ts.
     */
    if (action === "save-set") {
      const module = await readModule(store, String(body.deckId || ""));
      if (!module) return json({ error: "no-deck" }, 404);
      if (!(await canEditModule(store, module, mine, iManage)))
        return json({ error: "not-yours" }, 403);
      if (module.personal) return json({ error: "personal-set" }, 400);
      if (module.locked && MODULE_LOCKS) return json({ error: "deck-locked" }, 409);
      /* A personal set only where the App admin allows them (0.683): while
         they are off, none is made or changed (0.684); one can still be
         made an ordinary deck again. */
      if (body.set !== null) {
        const space = await readJson(store, K.org(orgOf(module)));
        if (!space || !space.sets) return json({ error: "sets-off" }, 403);
      }
      const next = await updateJson(store, K.deck(module.id), (/** @type {Module | null} */ fresh) => {
        if (!fresh) return null;
        const { set: _was, ...rest } = /** @type {any} */ (fresh);
        const set = body.set === null ? null : readSet(body.set, fresh.id);
        return { ...rest, ...(set ? { set } : null), updated: Date.now(), editedBy: mine };
      });
      await taught();
      return json({ ok: true, deck: next });
    }

    /* Whose numbers a deck used was chosen on the deck from 0.541 to 0.688;
       it is the course's choice now (0.696, 4a) — see set-course-word-set.
       A deck's old `numbersFrom` is still read, as the set that deck
       brings to a course where nobody has chosen. */

    /* ================= My space (0.545) ================= */

    /* "Practise this myself" on one of your own personal decks (59b). */
    if (action === "set-deck-practise") {
      const module = await readModule(store, String(body.deckId || ""));
      if (!module || !module.personal || module.owner !== mine) return json({ error: "not-yours" }, 403);
      const practise = !!body.practise;
      await updateJson(store, K.deck(module.id), (/** @type {any} */ f) =>
        f ? { ...f, practise, version: (f.version || 1) + 1, updated: Date.now(), editedBy: mine } : null
      );
      return json({ ok: true, practise });
    }

    /*
     * A My space deck into the space (0.549; 15a, 2a, 9b, 10a): copied —
     * a new deck of the space with copies of your cards, the original kept
     * — or moved — the deck itself and your cards in it become the space's,
     * nothing left behind. Either way it can go straight onto any of the
     * courses you may put decks on. Course cards it borrowed are already
     * the space's and stay as they are.
     */
    if (action === "copy-to-space") {
      const module = await readModule(store, String(body.deckId || ""));
      if (!module || !module.personal || module.owner !== mine) return json({ error: "not-yours" }, 403);
      if (!iManage && !(await everyCourse(store)).some((c) => isTeacher(c, mine))) return json({ error: "not-teaching" }, 403);
      const move = body.move === true;
      const courses = (await everyCourse(store)).filter(
        (c) => (Array.isArray(body.courses) ? body.courses.map(String) : []).includes(c.id) && (iManage || isTeacher(c, mine))
      );
      let landed;
      if (move) {
        for (const cid of module.cardIds || []) {
          await updateJson(store, K.card(cid), (/** @type {any} */ c) => {
            if (!c || !c.personal || c.owner !== mine) return null;
            const { personal: _p, ...rest } = c;
            return { ...rest, updated: Date.now() };
          });
        }
        landed = await updateJson(store, K.deck(module.id), (/** @type {any} */ d) => {
          if (!d) return null;
          const { personal: _p, practise: _q, ...rest } = d;
          return { ...rest, version: (d.version || 1) + 1, updated: Date.now() };
        });
      } else {
        if (!(await hasRoom(store, acting, recordBytes(await readManyJson(store, (module.cardIds || []).map((x) => K.card(x))))))) return json({ error: "space-full" }, 413);
        const newModule = `d${randomBytes(6).toString("hex")}`;
        /** @type {string[]} */
        const ids = [];
        /** @type {string[]} */
        const madeIds = [];
        for (const cid of module.cardIds || []) {
          const c = await loadCard(cid);
          if (!c) continue;
          if (!c.personal) {
            ids.push(cid);
            continue;
          }
          const copyId = `k${randomBytes(6).toString("hex")}`;
          const { personal: _p, inDecks: _d, ...rest } = /** @type {any} */ (c);
          await writeJson(store, K.card(copyId), { ...rest, id: copyId, org: acting, owner: mine, rev: 1, inDecks: [newModule], created: Date.now(), updated: Date.now() });
          ids.push(copyId);
          madeIds.push(copyId);
        }
        if (madeIds.length) await updateJson(store, K.myCards(mine), (/** @type {any} */ cur) => (cur || []).concat(madeIds));
        const { personal: _p, practise: _q, ...moduleRest } = /** @type {any} */ (module);
        landed = {
          ...moduleRest, id: newModule, org: acting, owner: mine, title: String(body.title || module.title).slice(0, 60),
          courses: [], cardIds: ids, cardCount: ids.length, version: 1, updated: Date.now(),
        };
        await writeJson(store, K.deck(newModule), landed);
        await updateJson(store, K.index("decks"), (/** @type {any} */ cur) => (cur || []).concat([newModule]));
      }
      for (const c of courses) {
        /* A path unit goes onto the path as well, as a draft (A1). */
        await updateJson(store, K.course(c.id), (/** @type {any} */ fresh) =>
          fresh && !(fresh.decks || []).includes(landed.id)
            ? { ...fresh, decks: (fresh.decks || []).concat([landed.id]), ...(landed.unit ? { path: (fresh.path || []).concat([landed.id]) } : {}) }
            : null
        );
      }
      await taught();
      return json({ ok: true, deck: landed, courses: courses.map((c) => c.id) });
    }

    /*
     * One My space card into a deck of the space (0.549, 3a): a copy, or the
     * card itself. A moved card stays in any of your My space decks that
     * held it, where it now reads as a borrowed course card.
     */
    if (action === "card-to-space") {
      const card = await loadCard(String(body.cardId || ""));
      if (!card || !card.personal || card.owner !== mine) return json({ error: "not-yours" }, 403);
      const module = await readModule(store, String(body.deckId || ""));
      if (!module || module.personal || !(await canEditModule(store, module, mine, iManage))) return json({ error: "not-yours" }, 403);
      let id = card.id;
      if (body.move === true) {
        await updateJson(store, K.card(card.id), (/** @type {any} */ c) => {
          if (!c) return null;
          const { personal: _p, ...rest } = c;
          return { ...rest, inDecks: [...new Set((c.inDecks || []).concat([module.id]))], updated: Date.now() };
        });
      } else {
        if (!(await hasRoom(store, acting, recordBytes(card)))) return json({ error: "space-full" }, 413);
        id = `k${randomBytes(6).toString("hex")}`;
        const { personal: _p, inDecks: _d, ...rest } = /** @type {any} */ (card);
        await writeJson(store, K.card(id), { ...rest, id, org: acting, owner: mine, rev: 1, inDecks: [module.id], created: Date.now(), updated: Date.now() });
        await updateJson(store, K.myCards(mine), (/** @type {any} */ cur) => (cur || []).concat([id]));
      }
      await updateJson(store, K.deck(module.id), (/** @type {any} */ d) => {
        if (!d) return null;
        const ids = [...new Set((d.cardIds || []).concat([id]))];
        return { ...d, cardIds: ids, cardCount: ids.length, version: (d.version || 1) + 1, updated: Date.now() };
      });
      await taught();
      return json({ ok: true, cardId: id });
    }

    /* The deck goes; the cards it held stay in the library. A locked deck
       is unlocked first: deleting it is the largest change there is to
       which cards it holds. */
    if (action === "delete-deck") {
      const module = await readModule(store, String(body.deckId || ""));
      if (!module) return json({ error: "no-deck" }, 404);
      if (!(await canEditModule(store, module, mine, iManage)))
        return json({ error: "not-yours" }, 403);
      if (module.locked && MODULE_LOCKS) return json({ error: "deck-locked" }, 409);

      await dropFromCourses(store, module.id);
      await store.delete(K.deck(module.id)).catch(() => {});
      await store.delete(K.cards(module.id)).catch(() => {});
      await updateJson(store, K.index("decks"), (/** @type {string[] | null} */ cur) =>
        (cur || []).includes(module.id) ? (cur || []).filter((x) => x !== module.id) : null);
      await taught();
      return json({ ok: true });
    }

    /*
     * Adding a deck to a course, and taking it away again.
     *
     * Both records are changed as they stand when the write lands. They
     * used to be read here and written back whole, so two of these at once
     * — or one of these and somebody joining the course — each wrote over
     * the other: a deck taken out came back on the course while the deck
     * itself no longer said so, and students went on being sent what the
     * teacher's screen said was gone. The course first, because it is the
     * one students are sent and the one every screen reads — see linksOf.
     */
    if (action === "attach-deck" || action === "detach-deck") {
      const module = await readModule(store, String(body.deckId || ""));
      const course = await readCourse(store, String(body.courseId || ""));
      if (!module || !course) return json({ error: "not-found" }, 404);
      if (!(await canEditModule(store, module, mine, iManage)))
        return json({ error: "not-yours" }, 403);
      if (!isTeacher(course, mine) && !iManage) return json({ error: "not-teaching" }, 403);
      if (module.personal) return json({ error: "personal-deck" }, 400);

      const adding = action === "attach-deck";
      /* Whether the course held it before this, which decides whether the
         deck's date is a new one: a deck the course already had keeps the
         day it was first added. */
      let held = false;
      const nextCourse = await updateJson(store, K.course(course.id), (/** @type {Course | null} */ fresh) => {
        if (!fresh) return null;
        held = (fresh.decks || []).includes(module.id);
        if (adding === held) {
          /* A unit the course holds but whose path lost it is put back at
             the end; one taken out leaves nothing of itself on the path. */
          if (module.unit && adding && !(fresh.path || []).includes(module.id)) return { ...fresh, path: (fresh.path || []).concat([module.id]) };
          if (!adding && onPath(fresh, module.id)) return offPath(fresh, module.id);
          return null;
        }
        /* A path unit is always on the path of every course it is in (A1),
           and starts there as a draft; taken away, it leaves that course's
           path, publication and opening early, and no other course's. */
        if (adding) {
          const modules = (fresh.decks || []).concat([module.id]);
          return module.unit
            ? { ...fresh, decks: modules, path: (fresh.path || []).filter((x) => x !== module.id).concat([module.id]) }
            : { ...fresh, decks: modules };
        }
        return offPath({ ...fresh, decks: fresh.decks.filter((d) => d !== module.id) }, module.id);
      });
      if (!nextCourse) return json({ error: "not-found" }, 404);
      const now = Date.now();
      const nextModule = await updateJson(store, K.deck(module.id), (/** @type {Module | null} */ fresh) => {
        if (!fresh) return null;
        const others = (fresh.courses || []).filter((l) => l.courseId !== course.id);
        const mineNow = (fresh.courses || []).find((l) => l.courseId === course.id);
        if (!adding) return mineNow ? { ...fresh, courses: others } : null;
        if (mineNow && held) return null;
        /* Held already but not noted on the deck: the day is not known, and
           a guess would be printed as a fact on the course screen. */
        const link = held ? { courseId: course.id } : { courseId: course.id, addedAt: now };
        return { ...fresh, courses: others.concat([link]) };
      });
      if (!nextModule) return json({ error: "not-found" }, 404);
      await taught();
      const [shown] = await withLinks(store, [nextModule]);
      return json({ ok: true, deck: shown, course: nextCourse });
    }

    /* ================= a course's path (0.613) =================

       A path unit is a deck with `unit: true`, on the path of every course
       that holds it. Everything about the path is per course — its order,
       which units are published there and which are opened early — and
       every rule is in src/path.ts. Each of these changes the course as it
       stands when the write lands (updateJson), so two teachers at once
       cannot write over each other. */

    /** The course, if this person teaches it or runs the space; else an answer to send. */
    async function pathCourse() {
      const course = await readCourse(store, String(body.courseId || ""));
      if (!course) return { refused: json({ error: "not-found" }, 404) };
      if (!isTeacher(course, mine) && !iManage) return { refused: json({ error: "not-teaching" }, 403) };
      return { course };
    }

    if (action === "create-unit") {
      const { course, refused } = await pathCourse();
      if (refused) return refused;
      const title = String(body.title || "").trim().slice(0, 60);
      if (!title) return json({ error: "title-required" }, 400);
      const id = `d${randomBytes(6).toString("hex")}`;
      const now = Date.now();
      const module = {
        id,
        org: orgOf(course),
        owner: mine,
        title,
        description: "",
        lang: course.language || "",
        unit: true,
        version: 1,
        courses: [{ courseId: course.id, addedAt: now }],
        cardIds: [],
        updated: now,
      };
      await writeJson(store, K.deck(id), module);
      await indexAdd(store, "decks", id);
      const next = await updateJson(store, K.course(course.id), (/** @type {Course | null} */ fresh) =>
        fresh ? { ...fresh, decks: (fresh.decks || []).concat([id]), path: (fresh.path || []).concat([id]) } : null
      );
      await taught();
      return json({ ok: true, deck: module, course: next });
    }

    if (action === "move-unit") {
      const { course, refused } = await pathCourse();
      if (refused) return refused;
      const moduleId = String(body.deckId || "");
      if (!(course.path || []).includes(moduleId)) return json({ error: "not-on-path" }, 404);
      const to = Math.floor(Number(body.to));
      if (!Number.isFinite(to)) return json({ error: "bad-position" }, 400);
      const next = await updateJson(store, K.course(course.id), (/** @type {Course | null} */ fresh) => {
        if (!fresh || !(fresh.path || []).includes(moduleId)) return null;
        const rest = (fresh.path || []).filter((x) => x !== moduleId);
        const at = Math.max(0, Math.min(rest.length, to));
        const path = rest.slice(0, at).concat([moduleId], rest.slice(at));
        return path.join() === (fresh.path || []).join() ? null : { ...fresh, path };
      });
      await taught();
      return json({ ok: true, course: next || (await readCourse(store, course.id)) });
    }

    /* The whole order at once (0.750): Move units sends it on Apply, so a
       failed save cannot leave the path half moved. */
    if (action === "order-units") {
      const { course, refused } = await pathCourse();
      if (refused) return refused;
      const order = Array.isArray(body.order) ? body.order.map(String) : [];
      /* The same units, each once: a unit added or taken out by someone else
         since the list was opened makes the order stale, and it is refused. */
      const same = (/** @type {string[]} */ path) =>
        path.length === order.length && new Set(order).size === order.length && path.every((x) => order.includes(x));
      if (!same(course.path || [])) return json({ error: "not-on-path" }, 404);
      const next = await updateJson(store, K.course(course.id), (/** @type {Course | null} */ fresh) => {
        if (!fresh || !same(fresh.path || [])) return null;
        return order.join() === (fresh.path || []).join() ? null : { ...fresh, path: order };
      });
      await taught();
      return json({ ok: true, course: next || (await readCourse(store, course.id)) });
    }

    if (action === "publish-unit") {
      const { course, refused } = await pathCourse();
      if (refused) return refused;
      const moduleId = String(body.deckId || "");
      if (!(course.path || []).includes(moduleId)) return json({ error: "not-on-path" }, 404);
      if (isLiveIn(course, moduleId)) return json({ ok: true, course });
      /* 0.740: the owner withdrew the publishing checklist (five sentences
         with a blank, enough cards for each blank, every word used, one
         closing scene): it added complexity and confusion. A unit publishes
         once it holds something to study, a card or a word-set part. */
      const unitModule = await readJson(store, K.deck(moduleId));
      if (!unitModule || (!(await moduleCardIds(unitModule)).length && !(unitModule.parts || []).length)) {
        return json({ error: "unit-empty" }, 409);
      }
      const next = await updateJson(store, K.course(course.id), (/** @type {Course | null} */ fresh) =>
        fresh && (fresh.path || []).includes(moduleId) && !isLiveIn(fresh, moduleId)
          ? { ...fresh, pathLive: { ...(fresh.pathLive || {}), [moduleId]: Date.now() } }
          : null
      );
      await taught();
      return json({ ok: true, course: next || (await readCourse(store, course.id)) });
    }

    if (action === "open-unit") {
      const { course, refused } = await pathCourse();
      if (refused) return refused;
      const moduleId = String(body.deckId || "");
      if (!isLiveIn(course, moduleId)) return json({ error: "unit-draft" }, 409);
      const open = body.open === true;
      const next = await updateJson(store, K.course(course.id), (/** @type {Course | null} */ fresh) => {
        if (!fresh) return null;
        const was = fresh.opened || [];
        if (open === was.includes(moduleId)) return null;
        const opened = open ? was.concat([moduleId]) : was.filter((x) => x !== moduleId);
        const { opened: _o, ...rest } = fresh;
        return opened.length ? { ...rest, opened } : rest;
      });
      await taught();
      return json({ ok: true, course: next || (await readCourse(store, course.id)) });
    }

    /* ================= courses ================= */

    if (action === "create-course") {
      if (!iManage) return json({ error: "admin-only" }, 403);
      const title = String(body.title || "").trim().slice(0, 80);
      if (!title) return json({ error: "title-required" }, 400);
      const id = `c${randomBytes(6).toString("hex")}`;
      /* Two codes, because the two invitations are different acts. The
         student code is handed round a class; the teacher code gives
         someone authority over the material and should travel privately. */
      const code = makeCode();
      const teacherCode = makeTeacherCode();
      const course = {
        id,
        org: acting,
        title,
        description: String(body.description || "").slice(0, 400),
        /* The language the course teaches. Everything downstream leans on
           this: which script its decks and cards are written in, which
           keyboard the editor offers, how answers are marked. Dropping it
           here made every card default to the first language on the list. */
        language: String(body.language || "").slice(0, 20),
        teachers: [],
        students: [],
        decks: [],
        code,
        teacherCode,
        created: Date.now(),
      };
      await writeJson(store, K.course(id), course);
      await writeJson(store, K.code(code), id);
      await writeJson(store, K.code(teacherCode), id);
      await indexAdd(store, "courses", id);
      return json({ ok: true, course });
    }

    /*
     * A course's switches (0.627): which exercises its students are asked —
     * see src/course-practice.ts. One record on the course, `practice`,
     * written whole by the course page and never taken away once set: a
     * course going back to With translation keeps one saying so, which is
     * what keeps every student's cards where they stood (see standingKeys in
     * the app). No other write to a course touches it — each of them spreads
     * the course as it stands — and it is in the material version, so
     * students' devices fetch it when it changes.
     */
    if (action === "set-course-practice") {
      const course = await readCourse(store, String(body.courseId || ""));
      if (!course) return json({ error: "not-found" }, 404);
      if (!isTeacher(course, mine) && !iManage) return json({ error: "not-teaching" }, 403);
      const raw = body.practice && typeof body.practice === "object" ? body.practice : {};
      const mode = ["with", "little", "none", "custom"].includes(raw.mode) ? raw.mode : "with";
      const off = Array.isArray(raw.off)
        ? [...new Set(raw.off.map((/** @type {unknown} */ t) => String(t || "").replace(/[^A-Za-z0-9_-]/g, "").slice(0, 24)).filter(Boolean))].slice(0, 120)
        : [];
      const practice = { mode, off };
      const next = await updateJson(store, K.course(course.id), (/** @type {any} */ c) => (c ? { ...c, practice } : null));
      if (!next) return json({ error: "not-found" }, 404);
      return json({ ok: true, course: next });
    }

    /* Teaching a course and studying it are separate memberships, and someone
       may hold both — a teacher who also wants the cards in their own practice
       has to be enrolled as a student to get them. Assigning one no longer
       removes the other. */
    if (action === "assign-teacher" || action === "assign-student" || action === "remove-member") {
      if (!iManage) return json({ error: "admin-only" }, 403);
      const course = await readCourse(store, String(body.courseId || ""));
      const handle = String(body.handle || "");
      const target = await readUser(store, handle);
      if (!course || !target) return json({ error: "not-found" }, 404);

      /* Onto the course as it stands — a stale copy written back whole is
         how a deck taken off a course came back on it. The same for every
         change to a course below. */
      const only = action === "remove-member" ? body.role : null;
      const next = await updateJson(store, K.course(course.id), (/** @type {Course | null} */ c) => {
        if (!c) return null;
        if (action === "assign-teacher") {
          return c.teachers.includes(handle) ? null : { ...c, teachers: c.teachers.concat([handle]) };
        }
        if (action === "assign-student") {
          return c.students.includes(handle) ? null : { ...c, students: c.students.concat([handle]) };
        }
        return {
          ...c,
          teachers: only === "student" ? c.teachers : c.teachers.filter((h) => h !== handle),
          students: only === "teacher" ? c.students : c.students.filter((h) => h !== handle),
        };
      });
      if (!next) return json({ error: "not-found" }, 404);
      return json({ ok: true, course: next });
    }

    /*
     * Joining by a code, signed in (memberships): a course code, typed in
     * Learning, or a space's invitation, followed while signed in. Either
     * one may be another space's, which the account then joins — what used
     * to be refused as "other-space" and answered with "make a new account".
     * Which code was used decides what they become; studying is its own
     * membership, and a teacher may hold it too.
     */
    if (action === "join-course" || action === "join-space") {
      /* Trying a space is not joining it (0.574). */
      if (trying) return json({ error: "trying-space" }, 403);
      /* Codes are made lower-case; a copy can pick up capitals or stray
         spaces on its way from one screen to another. */
      const given = String(body.code || "").replace(/\s+/g, "").toLowerCase();
      const joined = await joinByCode(store, me, given);
      if (joined.body.error === "bad-code" && place) wasWrong(place, `code:${given}`);
      return json(joined.body, joined.status);
    }

    if (action === "my-courses") {
      const ids = await readIndexHere(store, "courses");
      const out = (await readManyJson(store, ids.map((id) => K.course(id))))
        .filter((c) => c && inScope(c) && (trying || inCourse(c, mine)))
        .map((c) => {
          /* Trying the space (0.574): every course, as a learner of it. */
          const teaching = !trying && isTeacher(c, mine);
          const studying = trying || isStudent(c, mine);
          const role = teaching ? "teacher" : "student";
          // Only a teacher hands out invitations, so only a teacher sees them.
          return {
            ...c,
            org: orgOf(c),
            role,
            teaching,
            studying,
            code: role === "teacher" ? c.code : undefined,
            teacherCode: role === "teacher" ? c.teacherCode : undefined,
          };
        });
      /* Names for a course's people (0.707), so its People tab can say who
         they are: only where the caller teaches it or manages the space,
         looked up once for the whole answer, and never stored. */
      const named = out.filter((c) => c.teaching || iManage);
      if (named.length) {
        const names = await namesOf(named.flatMap((c) => [...(c.teachers || []), ...(c.students || [])]));
        for (const c of named) {
          /** @type {Record<string, string>} */
          const people = {};
          for (const h of [...(c.teachers || []), ...(c.students || [])]) people[h] = names[h] || h;
          c.people = people;
        }
      }
      return jsonTagged(req, { ok: true, courses: out });
    }

    /* Everything a student holds, in one answer: the courses they study,
       those courses' decks, and the cards in them. The app used to fetch
       this as one request per course and then one per deck, every
       forty-five seconds. Now it sends the version it last saw, and if
       nothing has moved the answer is a few bytes.

       Reads here are eventual: a student can see a teacher's change a
       minute late without noticing, and the version converges with it. */
    /* ================= number and time systems =================

       A teacher's numbers are one document per language, and their clock
       is another. Whole-document last-write-wins, which is decided rather
       than inherited: a lexicon is one thing a person edits in one
       sitting, and merging two of them field by field would produce a
       lexicon neither teacher wrote. What that costs is said out loud —
       two teachers saving across each other lose the earlier save whole —
       and it is paid rather than hidden: a save that would go backwards
       is refused and the current document is handed back, so the editor
       can say what happened instead of silently winning. */

    if (action === "my-systems") {
      /*
       * A teacher who already filled in the old Numbers screen finds
       * their words here rather than an empty grid.
       *
       * A lift on read, in the mould every other migration in this app
       * is: it runs the first time the screen is opened, it builds a
       * system where there is none and never touches one that exists,
       * and it deletes nothing — the cards stay where they are, in their
       * decks, with their recordings and every student's progress on
       * them. Which card each box came from is written down, so a device
       * can hand a learner's year on *forty* to the card that replaces
       * it instead of starting them again.
       */
      await seedSystems(mine);
      const index = await systemIndex(mine);
      const keys = [
        ...Object.values(index.numbers).map((id) => K.numSys(String(id))),
        ...Object.values(index.times).map((id) => K.timeSys(String(id))),
      ];
      const rows = keys.length ? (await readManyJson(store, keys)).filter(Boolean) : [];
      /* And which version of each is signed off: a revision, null where
         nothing is yet, and absent where the system has not been edited
         since sign-off existed and is sent as it stands. */
      const signs = await readManyJson(store, rows.map((r) => K.sysSigned(String(r.id))));
      /** @type {Record<string, number | null>} */
      const signed = {};
      rows.forEach((r, i) => {
        if (signs[i]) signed[r.id] = signs[i].rev === null ? null : Number(signs[i].rev);
      });
      return json({ ok: true, systems: rows, signed });
    }

    if (action === "save-system") {
      const kind = body.kind === "times" ? "times" : "numbers";
      const read = kind === "times" ? readTimeSystem : readNumberSystem;
      /* Narrowed before anything is decided about it, so what is compared,
         stored and handed back is one shape and not three. */
      const wanted = read(body.system);
      if (!wanted) return json({ error: "not-a-system" }, 400);
      if (!wanted.languageId) return json({ error: "no-language" }, 400);

      const keyOf = kind === "times" ? K.timeSys : K.numSys;
      /* Whose numbers these are: the caller's own, or (0.696) a set another
         teacher shared with this space, which any teacher of it may edit —
         saved as theirs, so it stays the one set its courses chose. */
      const whose = String(body.owner || "") || mine;
      if (whose !== mine) {
        const shared = (await spaceWordSets()).numbers.some((x) => x.owner === whose && x.lang === wanted.languageId);
        if (!shared || !(await teachesHere())) return json({ error: "not-yours" }, 403);
      }
      const index = await systemIndex(whose);
      const known = kind === "times" ? index.times : index.numbers;
      let id = String(known[wanted.languageId] || "");
      const existing = id ? await readJson(store, keyOf(id)) : null;

      /*
       * The refusal, and what it is keyed on.
       *
       * A save carries the revision it was *loaded from*, and is refused
       * if the site has moved past it — the same compare-and-set
       * `updateJson` does with an ETag, and for the same reason. **Not a
       * timestamp**: the stamp on a save is the editing device's clock,
       * and a device an hour slow would have every save after its first
       * refused for ever with nothing on the screen to explain it. A
       * revision is a number both sides have actually seen.
       *
       * Refusing rather than merging is the decision, and the cost is
       * real: two teachers editing one lexicon across a sync means the
       * later save is not made. It is answered with the document that is
       * there, so the editor can say so — which is the whole difference
       * between a cost and a mystery. The outbox treats an answered
       * request as decided, and it is: asking again would only ask again.
       */
      const held = Number((existing && existing.rev) || 0);
      if (existing && held > Number(wanted.rev || 0)) {
        return json({ error: "stale-system", system: existing }, 409);
      }

      if (!id) {
        id = `${kind === "times" ? "t" : "n"}${randomBytes(6).toString("hex")}`;
        await updateJson(store, K.mySystems(whose), (current) => {
          const now = current && typeof current === "object" ? current : {};
          const slot = { ...(now[kind] && typeof now[kind] === "object" ? now[kind] : {}) };
          slot[wanted.languageId] = id;
          return { ...now, [kind]: slot };
        });
      }

      const saved = {
        ...wanted,
        id,
        owner: whose,
        /* The spaces it is shared with (0.696), which the editor neither
           sends nor knows about. */
        ...(existing && Array.isArray(existing.spaces) && existing.spaces.length ? { spaces: existing.spaces } : {}),
        rev: held + 1,
        created: Number(existing && existing.created) || Date.now(),
        updated: Date.now(),
      };
      /*
       * A save is what students get.
       *
       * There used to be a second step — the teacher saved, then signed
       * the version off, and students were sent the signed one. Owners
       * found two buttons for one decision, and a saved change that
       * reached nobody until the second press was the one they forgot.
       * So a save signs its own version: the record is still written, and
       * still what my-material sends, so a device and a server from
       * before this read it exactly as they did.
       */
      await writeJson(store, keyOf(id), saved);
      await writeJson(store, K.sysSigned(id), { rev: saved.rev, at: Date.now(), by: mine, system: saved });
      /* Numbers written where the space has none become the school's
         (0.713), with no Share step: marked with the space as share-word-set
         marks them, the clock with them. */
      if (whose === mine && (await teachesHere()) && !(await schoolWordSet("numbers", wanted.languageId))) {
        const now = await systemIndex(mine);
        const lang = wanted.languageId;
        if (now.numbers[lang]) {
          const keys = [K.numSys(String(now.numbers[lang]))].concat(now.times[lang] ? [K.timeSys(String(now.times[lang]))] : []);
          for (const key of keys) {
            await updateJson(store, key, (/** @type {any} */ s) =>
              s && !(s.spaces || []).includes(acting) ? { ...s, spaces: (s.spaces || []).concat([acting]) } : null);
          }
        }
      }
      await taught();
      return json({ ok: true, system: saved, signed: saved.rev });
    }

    /*
     * A teacher's sign-off on the version of a system they have checked.
     *
     * A language's numbers can run to millions, so nobody reads them all:
     * the numbers screen shows one of every shape a language can get
     * wrong, and signing off says the teacher has read those. The version
     * signed is kept whole and is what students are sent until the next
     * sign-off. Refused unless it is the version on disk, so what is
     * signed is what the teacher was looking at.
     *
     * A save now signs itself (see save-system) and the app no longer
     * asks for this; it is kept for a device still running a build that
     * does, whose press then finds its version already signed.
     */
    if (action === "sign-system") {
      const kind = body.kind === "times" ? "times" : "numbers";
      const languageId = String(body.languageId || "");
      const index = await systemIndex(mine);
      const id = String((kind === "times" ? index.times : index.numbers)[languageId] || "");
      if (!id) return json({ error: "no-system" }, 404);
      const current = await readJson(store, (kind === "times" ? K.timeSys : K.numSys)(id));
      if (!current) return json({ error: "no-system" }, 404);
      if (Number(current.rev) !== Number(body.rev)) return json({ error: "stale-system", system: current }, 409);
      await writeJson(store, K.sysSigned(id), { rev: Number(current.rev), at: Date.now(), by: mine, system: current });
      await taught();
      return json({ ok: true, id, signed: Number(current.rev) });
    }

    if (action === "delete-system") {
      const kind = body.kind === "times" ? "times" : "numbers";
      const languageId = String(body.languageId || "");
      if (!languageId) return json({ error: "no-language" }, 400);
      const index = await systemIndex(mine);
      const held = kind === "times" ? index.times : index.numbers;
      const id = String(held[languageId] || "");
      if (!id) return json({ error: "no-system" }, 404);
      await store.delete((kind === "times" ? K.timeSys : K.numSys)(id)).catch(() => {});
      await store.delete(K.sysSigned(id)).catch(() => {});
      await updateJson(store, K.mySystems(mine), (current) => {
        const now = current && typeof current === "object" ? current : {};
        const slot = { ...(now[kind] && typeof now[kind] === "object" ? now[kind] : {}) };
        delete slot[languageId];
        return { ...now, [kind]: slot };
      });
      return json({ ok: true, deleted: id });
    }

    /* ---- word sets in a space, and on a course (0.696) — see spaceWordSets ---- */

    /* Every teacher's sets shared with this space, for Material's Word sets
       screen: pronouns as their cards, numbers as their documents. */
    if (action === "space-word-sets") {
      if (!(await teachesHere())) return json({ error: "not-teaching" }, 403);
      const { pronouns, endings, numbers } = await spaceWordSets();
      const names = await namesOf(pronouns.map((p) => p.owner).concat(endings.map((p) => p.owner), numbers.map((n) => n.owner)));
      /* The school's set of each kind, by language (0.713). */
      /** @type {{ numbers: Record<string, string>, pronouns: Record<string, string>, endings: Record<string, string> }} */
      const school = { numbers: {}, pronouns: {}, endings: {} };
      for (const lang of new Set(endings.map((p) => p.lang))) {
        const h = await schoolWordSet("endings", lang);
        if (h) school.endings[lang] = h;
      }
      for (const lang of new Set(numbers.map((n) => n.lang))) {
        const h = await schoolWordSet("numbers", lang);
        if (h) school.numbers[lang] = h;
      }
      for (const lang of new Set(pronouns.map((p) => p.lang))) {
        const h = await schoolWordSet("pronouns", lang);
        if (h) school.pronouns[lang] = h;
      }
      return json({
        ok: true,
        school,
        pronouns: pronouns.map((p) => ({
          owner: p.owner,
          name: names[p.owner] || p.owner,
          lang: p.lang,
          /* One "I" (0.851): an "I (f)" card folded into "I". */
          cards: foldTwinPronouns(p.cards).cards.map((c) => ({ ...teacherView(c), decks: c.inDecks || [] })),
        })),
        /* The endings (0.851), as the pronouns are. */
        endings: endings.map((p) => ({
          owner: p.owner,
          name: names[p.owner] || p.owner,
          lang: p.lang,
          cards: p.cards.map((c) => ({ ...teacherView(c), decks: c.inDecks || [] })),
        })),
        numbers: numbers.map((n) => ({ owner: n.owner, name: names[n.owner] || n.owner, lang: n.lang, numbers: n.numbers, times: n.times })),
      });
    }

    /*
     * The feminine plurals a space has (0.851): any teacher of the space
     * ticks "Also a form for women only" under *you (pl)* or *they* on the
     * Pronouns screen, and every verb, word and adjective of everyone's in
     * the space gets that column. Unticking hides it; nothing written is
     * deleted. Arabic only, and only the columns it declares.
     */
    /* Said once for the space, by one of its teachers (0.934; 10a). */
    if (action === "ages-agreed") {
      if (!iManage && !(await teachesHere())) return json({ error: "not-teaching" }, 403);
      await updateJson(store, K.org(acting), (/** @type {any} */ o) => (o && !o.ages ? { ...o, ages: { at: Date.now(), by: mine } } : null));
      return json({ ok: true });
    }

    if (action === "set-space-columns") {
      if (!(await teachesHere())) return json({ error: "not-teaching" }, 403);
      const lang = String(body.lang || "");
      /** @type {string[] | undefined} */
      const allowed = /** @type {any} */ (SPACE_COLUMNS)[lang];
      if (!allowed) return json({ error: "no-language" }, 400);
      const asked = Array.isArray(body.columns) ? body.columns.map(String) : null;
      if (!asked || asked.some((/** @type {string} */ id) => !allowed.includes(id))) return json({ error: "bad-columns" }, 400);
      const next = await updateJson(store, K.org(acting), (/** @type {any} */ o) =>
        o ? { ...o, columns: { ...(o.columns || {}), [lang]: [...new Set(asked)].sort() } } : null);
      if (!next) return json({ error: "no-space" }, 404);
      await taught();
      return json({ ok: true, lang, columns: spaceColumnsOf(next)[lang] || [] });
    }

    /*
     * The accents of a language, and who speaks with which (0.912): one
     * list for the space, which any of its teachers may change. One change
     * at a time, applied to the list as it stands, so two teachers naming
     * people at once keep both. See src/speakers.ts.
     */
    if (action === "set-voices") {
      if (!(await teachesHere())) return json({ error: "not-teaching" }, 403);
      const lang = String(body.lang || "");
      if (!/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/.test(lang)) return json({ error: "no-language" }, 400);
      let refused = "";
      const id = `a${randomBytes(6).toString("hex")}`;
      const next = await updateJson(store, K.org(acting), (/** @type {any} */ o) => {
        if (!o) return null;
        const made = changedVoices(readVoices(o.voices), lang, body.change || {}, id);
        if ("error" in made && typeof made.error === "string") {
          refused = made.error;
          return o;
        }
        refused = "";
        return { ...o, voices: made };
      });
      if (!next) return json({ error: "no-space" }, 404);
      if (refused) return json({ error: refused }, 400);
      await taught();
      return json({ ok: true, voices: readVoices(next.voices) });
    }

    /*
     * The links to record through (0.914), for the space's teachers: every
     * one with what waits on it, a new one, closing one, listening to a
     * recording, and keeping or refusing some.
     */
    if (["record-links", "record-link-new", "record-link-close", "record-link-take", "record-link-decide"].includes(action)) {
      if (!(await teachesHere())) return json({ error: "not-teaching" }, 403);
      const all = async () => {
        const list = (await readManyJson(store, ((await readJson(store, linksKey(acting))) || []).map(linkKey))).filter(Boolean);
        /* One closed with nothing left to hear is done with. */
        return list.filter((l) => isOpen(l) || l.waiting.length).map(linkForTeacher);
      };
      if (action === "record-links") return json({ ok: true, links: await all() });
      if (action === "record-link-new") {
        const deck = await readModule(store, String(body.deckId || ""));
        if (!deck || !(await canEditModule(store, deck, mine, iManage))) return json({ error: "not-yours" }, 403);
        const link = newLink({ org: acting, deckId: deck.id, title: deck.title, lang: deck.lang, by: mine, all: body.all === true });
        await writeJson(store, linkKey(link.token), link);
        /* And the ones done with are let go here, where the list is written. */
        const old = (await readManyJson(store, ((await readJson(store, linksKey(acting))) || []).map(linkKey))).filter(Boolean);
        const over = old.filter((l) => !isOpen(l) && !l.waiting.length).map((l) => l.token);
        await updateJson(store, linksKey(acting), (/** @type {any} */ cur) =>
          (cur || []).filter((/** @type {string} */ t) => !over.includes(t)).concat([link.token]));
        for (const t of over) await store.delete(linkKey(t)).catch(() => {});
        return json({ ok: true, token: link.token, links: await all() });
      }
      const token = body.token;
      const link = isToken(token) ? await readJson(store, linkKey(token)) : null;
      if (!link || link.org !== acting) return json({ error: "link-closed" }, 404);
      if (action === "record-link-close") {
        await updateJson(store, linkKey(token), (/** @type {any} */ l) => (l ? { ...l, closed: l.closed || Date.now() } : null));
        return json({ ok: true, links: await all() });
      }
      if (action === "record-link-take") {
        const found = link.waiting.find((/** @type {any} */ w) => w.id === body.id);
        const data = found ? await store.get(takeKey(token, found.id), { type: "text" }) : null;
        return data ? json({ ok: true, data }) : json({ error: "no-clip" }, 404);
      }
      /* Kept ones go onto their cards one at a time; one whose word is gone
         or whose card is somebody else's stays waiting, and is said. */
      const ids = new Set((Array.isArray(body.ids) ? body.ids : []).map(String));
      const cards = [];
      let failed = "";
      /** @type {any[]} */
      const settled = [];
      for (const w of link.waiting) {
        if (!ids.has(w.id)) continue;
        if (body.keep === true) {
          const data = await store.get(takeKey(token, w.id), { type: "text" });
          const card = await loadCard(w.cardId);
          if (!data || !card) {
            failed = "word-gone";
            continue;
          }
          if (!(await mayEditCard(card))) {
            failed = "not-yours";
            continue;
          }
          if (!(await roomFor(store, acting, w.hash, data))) {
            failed = "space-full";
            continue;
          }
          if (!(await store.get(K.clip(w.hash), { type: "text" }))) await store.set(K.clip(w.hash), data);
          CLIPS_HERE.add(w.hash);
          const r = await recordWord(card, w.slot, { hash: w.hash, who: w.who });
          if ("error" in r) {
            failed = r.error;
            continue;
          }
          cards.push(...r.cards);
        }
        settled.push(w);
      }
      const gone = new Set(settled.map((w) => w.id));
      await updateJson(store, linkKey(token), (/** @type {any} */ l) => (l ? {
        ...l,
        waiting: l.waiting.filter((/** @type {any} */ w) => !gone.has(w.id)),
        /* A word kept is not asked for again; one refused is. */
        done: body.keep === true ? l.done.concat(settled.map((w) => w.key)) : l.done,
      } : null));
      for (const id of gone) await store.delete(takeKey(token, id)).catch(() => {});
      return json({ ok: true, cards, failed, links: await all() });
    }

    /*
     * A teacher's own set into the space's Material (0.696, 1a).
     *
     * Pronouns are copied, as a card is: the space gets cards of its own,
     * and the teacher's My space set stays theirs. Sharing again brings the
     * space's copy up to date, a pronoun at a time, so a teacher has one set
     * in the space however often they share. Numbers are one document per
     * teacher and are not copied: marked with the space, they are listed
     * there and its teachers may edit them.
     */
    if (action === "share-word-set") {
      if (!(await teachesHere())) return json({ error: "not-teaching" }, 403);
      const kind = body.kind === "pronouns" ? "pronouns" : body.kind === "endings" ? "endings" : "numbers";
      const lang = String(body.lang || "");
      if (!lang) return json({ error: "no-language" }, 400);
      if (kind === "numbers") {
        const index = await systemIndex(mine);
        if (!index.numbers[lang]) return json({ error: "no-system" }, 404);
        const keys = [K.numSys(String(index.numbers[lang]))].concat(index.times[lang] ? [K.timeSys(String(index.times[lang]))] : []);
        for (const key of keys) {
          await updateJson(store, key, (/** @type {any} */ s) =>
            s && !(s.spaces || []).includes(acting) ? { ...s, spaces: (s.spaces || []).concat([acting]) } : null);
        }
        await taught();
        return json({ ok: true, kind, lang });
      }
      /** @type {string[]} */
      const ids = (await readJson(store, K.myCards(mine))) || [];
      const library = (await readManyJson(store, ids.map((id) => K.card(id)))).filter(
        (c) => c && inScope(c) && c.lang === lang && c.owner === mine,
      );
      const rows = library.filter((c) => setKindOfRec(c) === kind);
      const personal = rows.filter((c) => c.personal);
      if (!personal.length) return json({ error: "nothing-to-share" }, 400);
      /** @type {Map<string, any>} */
      const inSpace = new Map(rows.filter((c) => !c.personal && orgOf(c) === acting).map((c) => [String(c.person), c]));
      /** @type {string[]} */
      const made = [];
      /** @type {Set<string>} */
      const touchedModules = new Set();
      for (const p of personal) {
        const { personal: _p, inDecks: _d, pending: _w, id: _i, org: _o, rev: _r, created: _c, ...words } = /** @type {any} */ (p);
        const there = inSpace.get(String(p.person));
        if (there) {
          await updateJson(store, K.card(there.id), (/** @type {any} */ c) =>
            c ? { ...c, ...words, owner: c.owner, rev: (c.rev || 1) + 1, updated: Date.now() } : null);
          for (const did of there.inDecks || []) touchedModules.add(did);
        } else {
          const id = `k${randomBytes(6).toString("hex")}`;
          await writeJson(store, K.card(id), { ...words, id, org: acting, owner: mine, rev: 1, inDecks: [], created: Date.now(), updated: Date.now() });
          made.push(id);
        }
      }
      /*
       * The endings bring the words they are practised on (0.851): each of
       * the teacher's own words ticked for them that the space has no copy
       * of yet — a word of theirs in the space, ticked too, with the same
       * word — is copied in, as a My space card is (card-to-space). A word
       * already there is left as it is, progress and all.
       */
      let words = 0;
      if (kind === "endings") {
        const leadAr = (/** @type {any} */ c) => String(((c.forms || [])[0] || {}).ar || "").trim();
        const there = new Set(
          library.filter((c) => !c.personal && orgOf(c) === acting && c.withEndings === true).map(leadAr),
        );
        for (const c of library) {
          if (!c.personal || c.withEndings !== true || setKindOfRec(c) || there.has(leadAr(c))) continue;
          const id = `k${randomBytes(6).toString("hex")}`;
          const { personal: _p, inDecks: _d, pending: _w, ...rest } = /** @type {any} */ (c);
          await writeJson(store, K.card(id), { ...rest, id, org: acting, owner: mine, rev: 1, inDecks: [], created: Date.now(), updated: Date.now() });
          made.push(id);
          there.add(leadAr(c));
          words += 1;
        }
      }
      if (made.length) await updateJson(store, K.myCards(mine), (/** @type {any} */ cur) => (cur || []).concat(made));
      /* A deck holding a pronoun that changed is a deck whose students
         fetch again. */
      for (const did of touchedModules) {
        await updateJson(store, K.deck(did), (/** @type {any} */ d) =>
          d ? { ...d, version: (d.version || 1) + 1, updated: Date.now() } : null);
      }
      await bumpFills(mine);
      await taught();
      return json({ ok: true, kind, lang, made: made.length - words, updated: personal.length - (made.length - words), words });
    }

    /* Whose set of each kind a course uses, and whose it could (3a, 5a):
       every set shared with the space in the course's language, and any
       already reaching the course. `using` is who its students get now;
       `chosen` says whether a teacher chose it or it is the earliest of
       those reaching it (6a). */
    if (action === "course-word-sets") {
      const course = await readCourse(store, url.searchParams.get("course") || "");
      if (!course) return json({ error: "not-found" }, 404);
      if (!iManage && !isTeacher(course, mine)) return json({ error: "not-yours" }, 403);
      const lang = course.language || "";
      const decks = liveDecksOf(course, await readManyJson(store, (course.decks || []).map((id) => K.deck(id))));
      const spaceSets = await spaceWordSets();
      /** @type {Record<string, any>} */
      const sets = {};
      for (const kind of /** @type {("numbers" | "pronouns" | "endings")[]} */ (["numbers", "pronouns", "endings"])) {
        const pick = await wordSetPick(course, kind, decks, loadCard);
        const shared = spaceSets[kind].filter((x) => x.lang === lang).map((x) => x.owner);
        const options = [...new Set(shared.concat(pick.reaching.map((r) => r.handle)).concat(pick.handle ? [pick.handle] : []))];
        sets[kind] = { options, using: pick.handle, chosen: pick.chosen, reaching: pick.reaching.map((r) => r.handle) };
      }
      const names = await namesOf(Object.values(sets).flatMap((s) => s.options));
      for (const s of Object.values(sets)) s.options = s.options.map((/** @type {string} */ h) => ({ handle: h, name: names[h] || h }));
      return json({ ok: true, sets });
    }

    /* A teacher of the course chooses whose set of a kind it uses; "" goes
       back to the earliest reaching it. */
    if (action === "set-course-word-set") {
      const course = await readCourse(store, String(body.courseId || ""));
      if (!course) return json({ error: "not-found" }, 404);
      if (!iManage && !isTeacher(course, mine)) return json({ error: "not-yours" }, 403);
      const kind = body.kind === "pronouns" ? "pronouns" : body.kind === "numbers" ? "numbers" : body.kind === "endings" ? "endings" : "";
      if (!kind) return json({ error: "bad-kind" }, 400);
      const from = String(body.from || "");
      if (from) {
        const lang = course.language || "";
        const decks = liveDecksOf(course, await readManyJson(store, (course.decks || []).map((id) => K.deck(id))));
        const pick = await wordSetPick(course, kind, decks, loadCard);
        const spaceSets = await spaceWordSets();
        const ok = spaceSets[kind].some((x) => x.owner === from && x.lang === lang)
          || pick.reaching.some((r) => r.handle === from);
        if (!ok) return json({ error: "bad-source" }, 400);
      }
      const next = await updateJson(store, K.course(course.id), (/** @type {any} */ fresh) => {
        if (!fresh) return null;
        const wordSets = { ...(fresh.wordSets || {}) };
        if (from) wordSets[kind] = from;
        else delete wordSets[kind];
        const { wordSets: _was, ...rest } = fresh;
        return Object.keys(wordSets).length ? { ...rest, wordSets } : rest;
      });
      await taught();
      return json({ ok: true, course: next });
    }

    if (action === "my-material") {
      const known = String(url.searchParams.get("version") || "");
      /** @type {string[]} */
      const courseIds = await readIndexHere(store, "courses");
      const allCourses = (
        await readManyJson(store, courseIds.map((id) => K.course(id)), EVENTUAL)
      ).filter((c) => c && inScope(c));
      /* Trying a space (0.574): every course of it is dealt, without a
         roster. For the App admin the scope is the acting space alone. */
      const courseRows = trying ? allCourses : allCourses.filter((c) => isStudent(c, mine));
      /* Whether the Teaching space exists for this person is answered here
         too, so the app needn't ask a second time on every launch. */
      /* Teaching is of the space this request acts in (memberships): a
         teacher in one space and a learner in another sees Teaching where
         they teach. */
      const teaches = allCourses.filter((c) => orgOf(c) === acting).some((c) => isTeacher(c, mine));
      /* And every space they teach in (0.610): this action reads across
         all of them, so Where you are can offer Teaching on each. */
      const teachesIn = [...new Set(allCourses.filter((c) => isTeacher(c, mine)).map((c) => orgOf(c)))];

      /* My space is no longer practised in Learning (0.550, 8b): nothing of
         it is sent here. */

      /* A deck in two of the person's courses is still one deck; listing
         it twice gave the app two cards with one id. First course wins. */
      const moduleToCourse = new Map();
      for (const c of courseRows) for (const did of c.decks || []) {
        if (!moduleToCourse.has(did)) moduleToCourse.set(did, c);
      }
      let moduleRows = (await readManyJson(store, [...moduleToCourse.keys()].map((id) => K.deck(id)), EVENTUAL)).filter(
        Boolean
      );
      /* A path unit reaches a student only through a course where it is
         published (0.613, R26): a draft is invisible, its cards, its number
         parts and all. Where it is published in several of their courses,
         the first of those is the one it is sent under. */
      for (const d of moduleRows) {
        if (!d.unit) continue;
        const live = courseRows.find((c) => (c.decks || []).includes(d.id) && isLiveIn(c, d.id));
        if (live) moduleToCourse.set(d.id, live);
        else moduleToCourse.delete(d.id);
      }
      moduleRows = moduleRows.filter((d) => moduleToCourse.has(d.id));
      /* A personal set reaches nobody while its space has them switched
         off (0.684); its students' answers wait on their devices and here. */
      const setsOff = await setsOffAmong(store, moduleRows.filter((d) => d.set).map((d) => orgOf(d)));
      moduleRows = moduleRows.filter((d) => !hidesSet(setsOff, d));

      /* Whose values can reach this person: whoever owns a deck they hold,
         and whoever teaches a course they are in — the same two lists the
         bundling below reads from, so what is sent and what the version
         covers cannot come apart. Their revisions go into the version
         because a value belongs to no deck, and nothing else about it would
         move when one is written. */
      const teacherHandles = [
        ...new Set(
          moduleRows
            .map((/** @type {any} */ d) => d.owner)
            .concat(courseRows.flatMap((/** @type {any} */ c) => c.teachers || []))
            /* And whoever a deck took its numbers from before 0.696, and
               whoever a course chose a word set from since, who may teach
               none of these courses. */
            .concat(moduleRows.map((/** @type {any} */ d) => d.numbersFrom || ""))
            .concat(courseRows.flatMap((/** @type {any} */ c) => Object.values(c.wordSets || {}).map(String)))
            .filter(Boolean)
        ),
      ];
      const fillsRevs = await readManyJson(
        store,
        teacherHandles.map((h) => K.fillsRev(h)),
        EVENTUAL
      );
      /** @type {[string, number][]} */
      const fillsAt = teacherHandles.map((h, i) => [h, (fillsRevs[i] && fillsRevs[i].rev) || 0]);

      /*
       * And their numbers, in the languages this person is actually
       * learning.
       *
       * The languages come off the decks and the courses rather than off
       * the teacher, so a teacher who also teaches Hebrew somewhere else
       * does not post a Hebrew lexicon to a student of Arabic. Sent whole
       * and regenerated into cards on the device; each system's revision
       * goes into the version for the same reason a value's does.
       */
      const langs = [
        ...new Set(
          moduleRows
            .map((/** @type {any} */ d) => d.lang)
            .concat(courseRows.map((/** @type {any} */ c) => c.language))
            .filter(Boolean)
        ),
      ];
      /* And a teacher who never opened the screen still has their words
         read across, because a student's own poll does it. Once per
         teacher, ever — see seedSystems, which stamps itself. */
      await Promise.all(teacherHandles.map((h) => seedSystems(h)));
      /* And their tags, before the cards below are read, so what is sent is
         already tidied. The version was taken a step earlier; where this
         moved anything it moves again, and the device fetches once more. */
      await Promise.all(teacherHandles.map((h) => liftTags(h)));
      /*
       * Each as its teacher last saved it, because a save is what students
       * get — see save-system.
       *
       * This used to send the version last signed off, and nothing at all
       * where nothing had been. Since Save publishes, every save signs
       * itself, so the two differ only for a system last saved before that
       * — under a Publish button that is gone. A system written then and
       * never published reached no student, with no button left to send
       * it and nothing on the teacher's screen to say so: a deck holding
       * only numbers was a deck with nothing in it, and its students were
       * told there was nothing to practise. The sign-off record is still
       * written, for a build that reads it; nothing here does.
       */
      const systems = (
        await Promise.all(teacherHandles.map((h) => systemsOf(h, langs)))
      ).flat();
      /** @type {[string, number][]} */
      const systemsAt = systems.map((/** @type {any} */ sys) => [sys.id, Number(sys.rev) || 0]);
      /* The optional columns the spaces of these courses switched on
         (0.851), together: a learner in two spaces that differ gets both
         spaces' columns everywhere. */
      const spaceDocs = await readManyJson(store, [...new Set(courseRows.map((c) => orgOf(c)))].map((id) => K.org(id)), EVENTUAL);
      /** @type {Record<string, string[]>} */
      const columns = {};
      for (const doc of spaceDocs) {
        for (const [lang, ids] of Object.entries(spaceColumnsOf(doc))) {
          columns[lang] = [...new Set((columns[lang] || []).concat(ids))].sort();
        }
      }
      /** @type {Map<string, import("../../src/speakers.ts").SpaceVoices>} */
      const voicesOf = new Map(spaceDocs.filter((d) => d && d.voices).map((d) => [String(d.id), readVoices(d.voices)]));
      const version = materialVersion(courseRows, moduleRows, fillsAt, systemsAt, columns,
        [...voicesOf].sort((a, b) => a[0].localeCompare(b[0])));
      const courses = courseRows.map((c) => ({
        ...c,
        /* Said outright, so the app never needs "absent means Main". */
        org: orgOf(c),
        code: undefined,
        teacherCode: undefined,
        role: "student",
        teaching: isTeacher(c, mine),
        studying: true,
      }));
      if (known && known === version) return json({ ok: true, unchanged: true, version, teaches, teachesIn });

      const ownerHandles = [...new Set(moduleRows.map((d) => d.owner))];
      const owners = await readManyJson(store, ownerHandles.map((h) => K.user(h)), EVENTUAL);
      /** @type {Record<string, string>} */
      const nameOf = {};
      ownerHandles.forEach((h, i) => (nameOf[h] = owners[i] ? owners[i].displayName : h));
      await nameTheGone(nameOf, ownerHandles);

      /* Whose numbers each course uses (0.696): one teacher's for the whole
         course, so two modules of it never send two versions of a number. */
      /** @type {Map<string, string>} */
      const numbersFor = new Map();
      for (const c of courseRows) {
        const pick = await wordSetPick(c, "numbers", liveDecksOf(c, moduleRows), loadCard);
        numbersFor.set(c.id, pick.handle);
      }
      const modules = [];
      for (const d of moduleRows) {
        const course = moduleToCourse.get(d.id);
        const link = (d.courses || []).find((/** @type {{ courseId: string }} */ c) => c.courseId === course.id);
        const cardIds = await moduleCardIds(d);
        /* Which number system and clock fill this deck's number parts: the
           course's chosen teacher's, in the deck's language. null when that
           person has none, so the device files nothing rather than
           everything. */
        const numLang = d.lang || course.language || "";
        const numIndex = await systemIndex(numbersFor.get(course.id) || d.numbersFrom || d.owner);
        modules.push({
          ...d,
          numbersSystemId: numIndex.numbers[numLang] || null,
          timeSystemId: numIndex.times[numLang] || null,
          cardIds,
          cardCount: cardIds.length,
          ownerName: nameOf[d.owner],
          addedAt: link ? link.addedAt : null,
          courseId: course.id,
          courseTitle: course.title,
          courseLanguage: course.language || "",
        });
      }
      modules.sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));

      const allCardIds = [...new Set(modules.flatMap((d) => d.cardIds))];
      const cardRows = await readManyJson(store, allCardIds.map((id) => K.card(id)), EVENTUAL);
      const cardById = new Map();
      /* Only what is published, and only the version that is: a draft, and
         a published card's unpublished changes, are the teacher's until
         they publish them. See isPublished. */
      allCardIds.forEach((id, i) => {
        const c = cardRows[i];
        if (c && inScope(c) && isPublished(c)) cardById.set(id, studentView(c));
      });
      /*
       * One teacher's pronouns to a course (0.696).
       *
       * A deck holds the pronouns as their cards, and two teachers' decks in
       * one course used to send their students two of every pronoun. Now
       * each deck holding pronouns sends the set the course uses instead:
       * the teacher chosen on the course, or the earliest written of those
       * reaching it. A deck is sent under one course (see moduleToCourse),
       * so that course's choice is the one it takes.
       */
      /* And the endings (0.851), the same way: one teacher's to a course. */
      for (const setKind of /** @type {const} */ (["pronouns", "endings"])) for (const c of courseRows) {
        const lang = c.language || "";
        const live = liveDecksOf(c, modules);
        const pick = await wordSetPick(c, setKind, live, async (id) => cardById.get(id) || null);
        if (!pick.handle) continue;
        /** @type {string[] | null} */
        let theirs = null;
        for (const d of modules) {
          if (d.courseId !== c.id) continue;
          const held = d.cardIds.filter((/** @type {string} */ id) => {
            const card = cardById.get(id);
            return setKindOfRec(card) === setKind && !card.personal && (!lang || card.lang === lang);
          });
          if (!held.length) continue;
          /* Already that teacher's, as it is in every course nobody shared
             another set into: nothing to swap, nothing more to read. */
          if (held.every((/** @type {string} */ id) => cardById.get(id).owner === pick.handle)) continue;
          if (!theirs) {
            /** @type {string[]} */
            const ids = (await readJson(store, K.myCards(pick.handle), EVENTUAL)) || [];
            const rows = await readManyJson(store, ids.map((id) => K.card(id)), EVENTUAL);
            theirs = [];
            for (const card of rows) {
              if (!card || !inScope(card) || !isPublished(card) || card.personal || setKindOfRec(card) !== setKind) continue;
              if (orgOf(card) !== orgOf(c) || (lang && card.lang !== lang)) continue;
              cardById.set(card.id, studentView(card));
              theirs.push(card.id);
            }
          }
          /* Where the chosen teacher has no pronouns any more, the deck keeps
             what it holds rather than sending none. */
          if (!theirs.length) continue;
          const drop = new Set(held);
          d.cardIds = d.cardIds.filter((/** @type {string} */ id) => !drop.has(id)).concat(theirs);
          d.cardCount = d.cardIds.length;
        }
      }
      /*
       * One "I" (0.851): an "I (f)" pronoun card written before there was
       * one *I* goes to no student. Its recordings are added to "I"'s, and
       * one with no "I" beside it is sent as "I". See foldTwinPronouns.
       */
      foldTwinsIn(cardById, modules);
      /*
       * The words the endings are practised on come with them (0.851,
       * decision 15): a deck holding the endings set is sent the words
       * ticked for it — by its set's teacher or any teacher of its course,
       * as the set is the school's; published, of the space, in its
       * language — after its own cards, so a learner meets the plain word
       * first. A word the deck already holds stays where it is, progress
       * and all. Each teacher's library is read once for the answer.
       */
      /** @type {Map<string, any[]>} */
      const tickedBy = new Map();
      const tickedOf = async (/** @type {string} */ owner) => {
        if (!tickedBy.has(owner)) {
          /** @type {string[]} */
          const ids = (await readJson(store, K.myCards(owner), EVENTUAL)) || [];
          const rows = await readManyJson(store, ids.map((id) => K.card(id)), EVENTUAL);
          tickedBy.set(owner, rows.filter((/** @type {any} */ card) =>
            card && inScope(card) && isPublished(card) && !card.personal && studentView(card).withEndings === true && !setKindOfRec(card)));
        }
        return /** @type {any[]} */ (tickedBy.get(owner));
      };
      for (const d of modules) {
        const endingCards = d.cardIds.map((/** @type {string} */ id) => cardById.get(id)).filter((/** @type {any} */ c) => setKindOfRec(c) === "endings" && !c.personal);
        if (!endingCards.length) continue;
        const lang = String(endingCards[0].lang || "");
        const org = orgOf(endingCards[0]);
        const course = courseRows.find((/** @type {any} */ c) => c.id === d.courseId);
        const owners = [...new Set([String(endingCards[0].owner || ""), ...((course && course.teachers) || [])].filter(Boolean))];
        /** @type {any[]} */
        const add = [];
        for (const owner of owners) {
          for (const card of await tickedOf(owner)) {
            if (orgOf(card) !== org || card.lang !== lang || d.cardIds.includes(card.id) || add.some((x) => x.id === card.id)) continue;
            add.push(card);
          }
        }
        if (!add.length) continue;
        for (const card of add) if (!cardById.has(card.id)) cardById.set(card.id, studentView(card));
        d.cardIds = d.cardIds.concat(add.map((card) => card.id));
        d.cardCount = d.cardIds.length;
      }
      /*
       * The values a deck's phrases need, sent with it.
       *
       * A card that fills a variable is in no deck: it is borrowed by
       * whichever phrase has a hole of its name, and asking a teacher to
       * file "Raphael" under Lesson 3 to make "My name is {{name}}" work
       * would be filing it where nobody would look for it. So the server
       * works out which variables a deck actually asks for and sends the
       * cards that answer them.
       *
       * From the teachers of the course the deck is in, in the deck's own
       * language: those are the people whose material reaches this student
       * at all, and a Vietnamese name in an Arabic frame is not a variation
       * on the sentence but a different sentence.
       *
       * Nothing is read here for a site that uses no variables — the first
       * line is a scan of cards already in hand.
       */
      /*
       * Each teacher's library, read once for the whole answer.
       *
       * It was read once per deck: ten decks in a course meant ten reads
       * of every card its teachers have ever written, and every one of
       * them parsed again — for one student, on every refresh that found
       * anything changed. What a card answers to is worked out on the way
       * past for the same reason, since that too was redone per deck.
       */
      /** @type {Map<string, { card: any, fills: string[] }[]>} */
      const libraries = new Map();
      /** @param {string} owner */
      async function libraryOf(owner) {
        const held = libraries.get(owner);
        if (held) return held;
        /** @type {string[]} */
        const ids = (await readJson(store, K.myCards(owner), EVENTUAL)) || [];
        const rows = await readManyJson(store, ids.map((id) => K.card(id)), EVENTUAL);
        const out = rows
          .filter((/** @type {any} */ c) => c && inScope(c) && isPublished(c))
          .map((/** @type {any} */ c) => studentView(c))
          .map((/** @type {any} */ c) => ({ card: c, fills: fillsOf(c) }));
        libraries.set(owner, out);
        return out;
      }

      /*
       * The sentences the scenes in these decks picked their turns from.
       *
       * A picked turn is sent with the sentence's words as they are now —
       * the copy on the scene is only as fresh as the scene's last save —
       * and with the sentence's review, which is the review that turn
       * answers to (see lineGate in review.ts). The sentence itself need
       * not be in any deck this student holds: it is the scene that is
       * being taught. Read once for the whole answer, like the libraries
       * below.
       */
      const pickedIds = [
        ...new Set(
          [...cardById.values()].flatMap((/** @type {any} */ c) =>
            isDialog(c) ? linesOf(c).map((l) => pickedFrom(l)).filter(Boolean) : [],
          ),
        ),
      ];
      const missing = pickedIds.filter((x) => !cardById.has(x));
      const extraRows = await readManyJson(store, missing.map((x) => K.card(x)), EVENTUAL);
      /** @type {Map<string, any>} */
      const sentenceById = new Map();
      for (const x of pickedIds) {
        const row = cardById.get(x) || extraRows[missing.indexOf(x)];
        const c = row && isPublished(row) ? studentView(row) : null;
        if (c && !isDialog(c) && isSentence(c)) sentenceById.set(x, c);
      }
      /** @param {any} c */
      const withSentences = (c) => {
        if (!isDialog(c) || !linesOf(c).some((l) => pickedFrom(l))) return c;
        return {
          ...c,
          lines: linesOf(c).map((l) => {
            const from = pickedFrom(l);
            if (!from) return l;
            const source = sentenceById.get(from);
            /* Gone, or no longer a sentence: a typed turn with the words it
               last had, reviewed with the scene's own — which is what the
               next save of the scene will make it. */
            if (!source) {
              const { from: _gone, ...typed } = /** @type {any} */ (l);
              return typed;
            }
            const review = reviewOf(source);
            return { ...pickedLine(l, source), ...(review ? { review } : {}) };
          }),
        };
      };

      const bundled = [];
      for (const d of modules) {
        const own = d.cardIds
          .map((/** @type {string} */ id) => cardById.get(id))
          .filter(Boolean)
          .map(withSentences);
        /* The blanks these cards leave — in their forms, and in the turns
           of a scene, which were left out until scenes could be cast and
           so sent a scene's blanks nothing to fill them with. */
        const wanted = new Set(
          own.flatMap((/** @type {any} */ c) =>
            formsOf(c)
              .flatMap((/** @type {any} */ f) => slotsOf(f))
              .concat(linesOf(c).flatMap((l) => slotsOf(l)))
              /* A verb's own examples (0.872): the pronoun each is said
                 with, and the one blank beside the verb. */
              .concat(Array.isArray(c.tenseExamples)
                ? c.tenseExamples.flatMap((/** @type {any} */ ex) => slotsOf(ex)).filter((/** @type {string} */ s) => s !== "verb")
                : []),
          )
        );
        if (!wanted.size) {
          bundled.push({ deckId: d.id, cards: own });
          continue;
        }
        const course = moduleToCourse.get(d.id);
        const from = [...new Set([d.owner, ...((course && course.teachers) || [])])].filter(Boolean);
        const held = new Set(own.map((/** @type {any} */ c) => c.id));
        const values = [];
        for (const owner of from) {
          for (const { card: c, fills } of await libraryOf(owner)) {
            /*
             * What a card answers to, through the one answer to that —
             * which is its group tags, the ID the teacher gave it, and the
             * kind of word it said it was.
             *
             * It used to be the tags alone, so two of the four ways a
             * blank is filled never reached a student: `{{colour-red}}`
             * and `{{noun}}` found nothing on the device, and the sentence
             * that asked for one was quietly never dealt — while the
             * teacher's own Examples list, which reads the whole library,
             * showed it working. The same call now answers on both sides.
             *
             * `{{word}}` is deliberately not among them: it is answered by
             * any word at all, so matching it here would send a student
             * every word their teachers have ever written. It is filled on
             * the device instead, out of the decks the student holds,
             * which is what it has always been filled from — see fillsOf,
             * which adds that name only for a caller that asks for it.
             */
            if (!fills.some((name) => wanted.has(name))) continue;
            if (d.lang && c.lang && c.lang !== d.lang) continue;
            if (held.has(c.id)) continue;
            held.add(c.id);
            values.push(c);
          }
        }
        bundled.push({ deckId: d.id, cards: own.concat(values) });
      }

      /* Every speaker called what their space calls them now, and which
         accent each recording is in (0.912), worked out here: a device is
         told the accent of a recording, not who speaks how. */
      /** @type {import("../../src/speakers.ts").HeardAccents} */
      const accents = {};
      if (voicesOf.size) {
        const spaceOfDeck = (/** @type {string} */ id) => {
          const c = moduleToCourse.get(id);
          return voicesOf.get(c ? orgOf(c) : "");
        };
        for (const b of bundled) {
          const held = spaceOfDeck(b.deckId);
          if (!held) continue;
          b.cards = b.cards.map((/** @type {any} */ c) => {
            const v = held[c.lang] || NO_VOICES;
            const lines = linesOf(c);
            for (const part of [...formsOf(c), ...lines]) hearInto(accents, c.lang, v, clipsIn(part), part.voices);
            return {
              ...c,
              forms: formsOf(c).map((/** @type {any} */ f) => withSaidNames(f, v)),
              ...(lines.length ? { lines: lines.map((/** @type {any} */ l) => withSaidNames(l, v)) } : {}),
            };
          });
        }
        for (const [i, sys] of systems.entries()) {
          const held = voicesOf.get(String(sys.org || orgOf(courseRows.find((c) => (c.teachers || []).includes(sys.owner)) || {})));
          const v = held && held[sys.languageId];
          if (!v) continue;
          hearInto(accents, sys.languageId, v, clipsOfSystem(sys), sys.voices);
          systems[i] = withSaidNames(sys, v);
        }
      }

      /* Which of their recordings the server does not hold: a student's
         device leaves those out of what it counts as still to download,
         since no download will ever bring them — see clipsMissing. */
      const missingClips = await clipsMissing(store, bundled.flatMap((b) => b.cards.flatMap(clipsOfOne)));
      const missingImages = await clipsMissing(
        store,
        bundled.flatMap((b) => b.cards.flatMap((/** @type {any} */ c) => formsOf(c).flatMap((/** @type {Record<string, any>} */ f) => (Array.isArray(f.images) ? f.images : [])))),
        "image",
      );
      return json({ ok: true, version, teaches, teachesIn, courses, decks: modules, cards: bundled, systems, columns, accents, missingClips, missingImages });
    }

    /* Everything in a course is visible to everyone in it. */
    if (action === "course-decks") {
      const course = await readCourse(store, url.searchParams.get("course") || "");
      if (!course) return json({ error: "not-found" }, 404);
      if (!inCourse(course, mine) && !iManage) return json({ error: "not-in-course" }, 403);

      const rows = (await readManyJson(store, course.decks.map((id) => K.deck(id)))).filter(
        Boolean
      );
      const ownerHandles = [...new Set(rows.map((d) => d.owner))];
      const owners = await readManyJson(store, ownerHandles.map((h) => K.user(h)));
      /** @type {Record<string, string>} */
      const nameOf = {};
      ownerHandles.forEach((h, i) => (nameOf[h] = owners[i] ? owners[i].displayName : h));
      await nameTheGone(nameOf, ownerHandles);
      const modules = rows.map((d) => {
        const link = d.courses.find((/** @type {{ courseId: string }} */ c) => c.courseId === course.id);
        return {
          ...d,
          ownerName: nameOf[d.owner],
          addedAt: link ? link.addedAt : null,
          cardCount: (d.cardIds || []).length,
        };
      });
      modules.sort((a, b) => (a.addedAt || 0) - (b.addedAt || 0));
      /* Neither code, to anybody: whoever is asking is already in. The
         teacher code is the one that matters — it makes a teacher of
         whoever holds it, and this answer goes to students. Teachers and
         the administrator read both codes from my-courses and Admin. */
      return json({ ok: true, course: { ...course, code: undefined, teacherCode: undefined }, decks: modules });
    }

    if (action === "deck-cards") {
      const module = await readModule(store, url.searchParams.get("deck") || "");
      if (!module) return json({ error: "not-found" }, 404);

      /* Somebody in a course that lists it — the course's say, which is
         what sends it to them in the first place. */
      const allowed =
        module.owner === mine ||
        iManage ||
        (await everyCourse(store)).some((c) => (c.decks || []).includes(module.id) && inCourse(c, mine));
      if (!allowed) return json({ error: "no-access" }, 403);

      const cards = (
        await readManyJson(store, (module.cardIds || []).map((id) => K.card(id)))
      )
        .filter((/** @type {any} */ c) => c && isPublished(c))
        .map((/** @type {any} */ c) => studentView(c));
      return json({ ok: true, version: module.version, cards });
    }

    /* ================= a teacher's export =================

       A card, a few, a deck or several, as a file in the backup's own
       format: what the administrator's Restore reads, and plain enough to
       hand to anybody else who wants to read the cards. Fetched in chunks
       the way a backup is, because recordings are what make it large.

       Only what this teacher may already work on: their own cards, the
       decks they own or teach, and the cards in those decks — my-cards'
       and my-decks' rule. Clips and images are named by the hash of their
       bytes, which only a card already in the export can tell anyone. */

    /** What this teacher may put in an export. */
    async function exportable() {
      /** @type {string[]} */
      const own = (await readJson(store, K.myCards(mine))) || [];
      const courses = await everyCourse(store);
      const teaching = new Set(courses.filter((c) => isTeacher(c, mine)).flatMap((c) => c.decks || []));
      const moduleRows = (await readManyJson(store, (await readIndexHere(store, "decks")).map((id) => K.deck(id))))
        .filter((d) => d && inScope(d));
      /* An administrator may take anything, as a backup would. */
      const admin = iManage;
      const modules = moduleRows.filter((d) => admin || d.owner === mine || teaching.has(d.id));
      const cards = new Set(own.concat(modules.flatMap((d) => d.cardIds || [])));
      return { decks: new Map(modules.map((d) => [d.id, d])), cards, admin };
    }

    if (action === "export-plan") {
      const may = await exportable();
      /** @type {string[]} */
      const askedModules = (Array.isArray(body.deckIds) ? body.deckIds : []).map(String);
      /** @type {string[]} */
      const askedCards = (Array.isArray(body.cardIds) ? body.cardIds : []).map(String);
      const moduleIds = [...new Set(askedModules)].filter((id) => may.decks.has(id));
      /* A deck goes with every card in it: a deck put back without them
         would be an empty deck that says it holds cards. */
      const wanted = new Set(askedCards.concat(moduleIds.flatMap((id) => may.decks.get(id).cardIds || [])));
      const ids = [...wanted].filter((id) => may.admin || may.cards.has(id));
      const cards = here(await readManyJson(store, ids.map((id) => K.card(id)))).filter(Boolean);
      const withMedia = body.media !== false;
      const clips = withMedia ? [...new Set(cards.flatMap(clipsOfCard))] : [];
      const images = withMedia ? [...new Set(cards.flatMap(imagesOfCard))] : [];

      /* Who each card belongs to, so a restore lists it among its owner's
         cards again. Only these ids: the restore adds them to the list
         that is there rather than writing it over. */
      /** @type {Record<string, string[]>} */
      const lists = {};
      for (const c of cards) if (c.owner) (lists[K.myCards(c.owner)] = lists[K.myCards(c.owner)] || []).push(c.id);

      /** @type {{ id: string, kind: string, keys: string[] }[]} */
      const chunks = [];
      /** @type {(kind: string, keys: string[], size: number) => void} */
      const batch = (kind, keys, size) => {
        for (let i = 0; i < keys.length; i += size) {
          chunks.push({ id: `${kind}-${chunks.length}`, kind, keys: keys.slice(i, i + size) });
        }
      };
      batch("deck", moduleIds.map(K.deck), 40);
      batch("card", cards.map((c) => K.card(c.id)), 25);
      /* A song in a chunk of its own (0.843), as in a backup. */
      const songs = new Set(cards.flatMap(songsOfCard));
      batch("clip", clips.filter((h) => !songs.has(h)).map(K.clip), 3);
      batch("clip", clips.filter((h) => songs.has(h)).map(K.clip), 1);
      batch("image", images.map(K.image), 2);

      return json({
        ok: true,
        manifest: {
          version: 1,
          takenAt: Date.now(),
          by: mine,
          counts: {
            users: 0, courses: 0, decks: moduleIds.length, cards: cards.length,
            systems: 0, flags: 0, clips: clips.length, images: images.length, keys: 0,
          },
          indexes: { decks: moduleIds },
          chunks: chunks.map((c) => ({ id: c.id, kind: c.kind, keys: c.keys.length })),
          plan: chunks,
        },
        lists,
        /* What was asked for and is not this teacher's to take. */
        refused:
          askedCards.filter((id) => !may.admin && !may.cards.has(id)).length +
          askedModules.filter((id) => !may.decks.has(id)).length,
      });
    }

    if (action === "export-chunk") {
      /** @type {string[]} */
      const keys = (Array.isArray(body.keys) ? body.keys.slice(0, 200) : []).map(String);
      if (!keys.length) return json({ error: "no-keys" }, 400);
      const may = await exportable();
      /* Checked again here rather than trusted from the plan: a chunk is
         just a list of keys, and anybody can write one. */
      const allowed = (/** @type {string} */ k) =>
        k.startsWith("deck:") ? may.decks.has(k.slice(5))
        : k.startsWith("card:") ? may.admin || may.cards.has(k.slice(5))
        : /^(clip|image):[a-f0-9]{64}$/.test(k);
      if (!keys.every(allowed)) return json({ error: "no-access" }, 403);
      const values = await Promise.all(
        keys.map((k) =>
          k.startsWith("clip:") || k.startsWith("image:")
            ? store.get(k, { type: "text" }).catch(() => null)
            : readJson(store, k)
        )
      );
      /* An administrator may take any card — in the org this request acts in. */
      if (values.some((v, i) => !keys[i].startsWith("clip:") && !keys[i].startsWith("image:") && v && !inScope(v))) {
        return json({ error: "no-access" }, 403);
      }
      /** @type {Record<string, any>} */
      const records = {};
      keys.forEach((k, i) => {
        if (values[i] !== null && values[i] !== undefined) records[k] = values[i];
      });
      return json({ ok: true, records, digest: sha(JSON.stringify(records)), found: Object.keys(records).length });
    }

    /* ================= clips ================= */

    /** Recordings and pictures are for cards, so they are taken from whoever
        can make one here (0.932): a student had no use for it, and could
        fill the disk. */
    async function mayUpload() {
      return iManage || (await everyCourse(store)).some((c) => isTeacher(c, mine));
    }

    /* How full the space is (0.932): its teachers and admins may ask. */
    if (action === "space-storage") {
      if (!(await mayUpload())) return json({ error: "not-teaching" }, 403);
      const { limit, used, by } = await spaceStorage(store, acting);
      return json({ ok: true, storage: { limit, used, by } });
    }

    if (action === "put-clip") {
      const hash = String(body.hash || "");
      const data = String(body.data || "");
      if (!/^[a-f0-9]{64}$/.test(hash)) return json({ error: "bad-hash" }, 400);
      /* A text's song (0.843) is asked for by name and may be bigger; it
         must be audio, since it is played as it is stored. */
      if (body.song === true) {
        if (!data || data.length > MAX_SONG_CHARS || !data.startsWith("data:audio/")) return json({ error: "bad-song" }, 400);
      } else if (!data || data.length > MAX_CLIP_BYTES) return json({ error: "bad-clip" }, 400);
      if (!(await mayUpload())) return json({ error: "not-teaching" }, 403);
      if (!isNamedRight(data, hash)) return json({ error: "bad-hash" }, 400);
      if (!(await roomFor(store, acting, hash, data))) return json({ error: "space-full" }, 413);
      const existing = await store.get(K.clip(hash), { type: "text" });
      if (existing) return json({ ok: true, deduplicated: true });
      await store.set(K.clip(hash), data);
      CLIPS_HERE.add(hash);
      return json({ ok: true, deduplicated: false });
    }

    /*
     * How big the recordings and pictures named are, as their files.
     *
     * Asked by Account settings before a download, so the button can say
     * roughly how much it will take — on mobile data, or a phone that is
     * nearly full, that is the thing to know before tapping. Answered off
     * the directory, without reading anything; a hash the server does not
     * hold is left out. The bytes are of the file as stored, which is
     * text, so a little more than the device will keep.
     */
    if (action === "media-sizes") {
      const ok = (/** @type {unknown} */ h) => typeof h === "string" && /^[a-f0-9]{64}$/.test(h);
      const clipsAsked = (Array.isArray(body.clips) ? body.clips : []).filter(ok).slice(0, 5000);
      const imagesAsked = (Array.isArray(body.images) ? body.images : []).filter(ok).slice(0, 5000);
      /** @param {string[]} list @param {(h: string) => string} keyOf */
      const sizes = async (list, keyOf) => {
        /** @type {Record<string, number>} */
        const out = {};
        for (let i = 0; i < list.length; i += 50) {
          await Promise.all(list.slice(i, i + 50).map(async (h) => {
            const n = typeof store.size === "function"
              ? await store.size(keyOf(h))
              : ((await store.get(keyOf(h), { type: "text" })) || "").length || null;
            if (n) out[h] = n;
          }));
        }
        return out;
      };
      return json({ ok: true, clips: await sizes(clipsAsked, K.clip), images: await sizes(imagesAsked, K.image) });
    }

    if (action === "clip") {
      const hash = url.searchParams.get("hash") || "";
      if (!/^[a-f0-9]{64}$/.test(hash)) return json({ error: "bad-hash" }, 400);
      // Clips never change once written, so the edge copy is always right.
      const data = await store.get(K.clip(hash), { type: "text", consistency: "eventual" });
      if (!data) return json({ error: "not-found" }, 404);
      return json({ ok: true, hash, data }, 200, FOREVER);
    }

    /* ================= images =================
       A card's pictures, stored the way its recordings are: under the hash
       of their own bytes, as the data URL the editor sent, fetched by that
       hash and never changed once written. */

    if (action === "put-image") {
      const hash = String(body.hash || "");
      const data = String(body.data || "");
      if (!/^[a-f0-9]{64}$/.test(hash)) return json({ error: "bad-hash" }, 400);
      const wrong = pictureProblem(data, MAX_IMAGE_BYTES);
      if (wrong) return json({ error: wrong }, 400);
      if (!(await mayUpload())) return json({ error: "not-teaching" }, 403);
      if (!isNamedRight(data, hash)) return json({ error: "bad-hash" }, 400);
      if (!(await roomFor(store, acting, hash, data))) return json({ error: "space-full" }, 413);
      const existing = await store.get(K.image(hash), { type: "text" });
      if (existing) return json({ ok: true, deduplicated: true });
      await store.set(K.image(hash), data);
      IMAGES_HERE.add(hash);
      return json({ ok: true, deduplicated: false });
    }

    if (action === "image") {
      const hash = url.searchParams.get("hash") || "";
      if (!/^[a-f0-9]{64}$/.test(hash)) return json({ error: "bad-hash" }, 400);
      const data = await store.get(K.image(hash), { type: "text", consistency: "eventual" });
      if (!data) return json({ error: "not-found" }, 404);
      return json({ ok: true, hash, data }, 200, FOREVER);
    }

    /*
     * One screenshot from a report (0.838), for whoever may read the report:
     * feedback is the App admin's alone; a card report is the App admin's,
     * or a space admin's in the space it belongs to — the same people who
     * see it listed.
     */
    if (action === "report-shot") {
      const of = url.searchParams.get("of") === "feedback" ? "feedback" : "flag";
      const id = String(url.searchParams.get("id") || "");
      const n = Number(url.searchParams.get("n"));
      if (!/^[a-f0-9]{16}$/.test(id) || !Number.isInteger(n) || n < 0 || n >= MAX_SHOTS) return json({ error: "bad-shot" }, 400);
      const rec = await readJson(store, of === "feedback" ? K.feedback(id) : K.flag(id));
      const may = !!rec && (iAmAdmin || (of === "flag" && iManage && inScope(rec)));
      if (!may) return json({ error: "not-found" }, 404);
      const data = await store.get(K.shot(id, n), { type: "text" });
      if (!data) return json({ error: "not-found" }, 404);
      return json({ ok: true, data });
    }

    /* ================= one's own account in a space (0.544) ================= */

    /* "I've saved my key somewhere safe" (19b). */
    if (action === "key-saved") {
      await updateJson(store, K.user(mine), (/** @type {any} */ cur) => (cur ? { ...cur, keySaved: true } : null));
      return json({ ok: true });
    }

    /* Leaving the space (25a, 52a): suspended, with a record, until a space
       admin or the App admin reactivates. Never an App admin. */
    if (action === "leave-space") {
      /* The App admin leaves a space they added themselves to (0.575): the
         membership goes, with no Former members record. Never their first
         space, which is where they land. */
      if (iAmAdmin) {
        if (!memberOf(me).includes(acting) || acting === orgOf(me) || memberOf(me).length < 2) {
          return json({ error: "admin-stays" }, 400);
        }
        await removeMembership(store, mine, acting, { why: "left", by: mine, former: false });
        return json({ ok: true });
      }
      await suspend(me, "left", mine);
      return json({ ok: true });
    }

    /**
     * Suspend an account in the space this request acts in: off that
     * space's rosters, its courses kept to put back, and a Former members
     * record there. The person's other spaces are untouched (memberships).
     * Suspended (0.578) stays on the space's People list and is not a
     * former member; left and removed are.
     * @param {any} user @param {"left" | "removed" | "suspended"} why @param {string} by
     */
    async function suspend(user, why, by) {
      /* Suspended first and removed after: the courses they were on before
         either, so a return still puts them back. */
      const was = suspensionIn(user, acting);
      const courses = was && Array.isArray(was.courses) && was.courses.length ? was.courses : await coursesOf(store, user.handle);
      await dropFromRosters(store, user.handle);
      await updateJson(store, K.user(user.handle), (/** @type {any} */ cur) => {
        if (!cur) return null;
        const u = normalisedUser(cur);
        return { ...u, suspendedIn: { ...u.suspendedIn, [acting]: { at: Date.now(), by, why, courses } } };
      });
      if (why === "suspended") return;
      await noteFormer(store, acting, {
        handle: user.handle,
        displayName: user.displayName,
        joined: user.created || 0,
        left: Date.now(),
        courses,
        why,
        by,
      });
    }

    /* ================= admin ================= */

    if (action.startsWith("admin-")) {
      /* A space admin may use these, in their own space (0.544; B4); every
         other admin- action is the App admin's alone. */
      const SPACE_ADMIN_MAY = new Set([
        "admin-overview", "admin-create-user", "admin-reissue-key", "admin-rename-course",
        "admin-course-language", "admin-new-code", "admin-card", "admin-delete-flags",
        "admin-suspend-user", "admin-reactivate-user", "admin-new-invite", "admin-hand-over",
        "admin-purge-former", "admin-remove-member", "admin-delete-org",
        /* Its name, logo and address alone (0.957). */
        "admin-update-org",
      ]);
      if (!iAmAdmin && !(iRunThis && SPACE_ADMIN_MAY.has(action))) return json({ error: "admin-only" }, 403);

      if (action === "admin-overview") {
        const userIds = await readIndexHere(store, "users");
        const courseIds = await readIndexHere(store, "courses");
        const moduleIds = await readIndexHere(store, "decks");
        const flagIds = await readIndex(store, "flags");

        const [courseRows, userRows, moduleRows, flagRows] = await Promise.all([
          readManyJson(store, courseIds.map((id) => K.course(id))).then(here),
          readManyJson(store, userIds.map((h) => K.user(h))).then(here),
          readManyJson(store, moduleIds.map((id) => K.deck(id))).then(here),
          readManyJson(store, flagIds.map((id) => K.flag(id))).then(here),
        ]);
        const courses = courseRows.filter(Boolean);
        /* Each student's sign-in link, for whoever may give them a new key
           (0.640): the App admin, or a space admin for someone in their
           space alone who runs nothing. Made here for anyone without one. */
        const judge = await keyOnlyJudge(store);
        const linkable = userRows.filter(
          (u) => u && !judge(u) && (iAmAdmin || (!(actingOrgDoc.admins || []).includes(u.handle) && memberOf(u).length <= 1))
        );
        const links = await ensureLinks(store, linkable);
        const users = [];
        for (const u of userRows) {
          if (!u) continue;
          const h = u.handle;
          /* This space's view of them (memberships): suspended here or not,
             and when they last practised or changed material here. Nothing
             in the row says they are anywhere else. */
          const safe = withoutMemberships(u);
          users.push({
            ...safe,
            keyOnly: judge(u),
            linkKey: links.get(h) || "",
            suspended: suspensionIn(u, acting) || undefined,
            lastLearned: lastLearnedFor(u, acting),
            lastTaught: lastTaughtFor(u, acting),
            /* Title and language together: a course name on its own doesn't
               say what is being taught, and that is the thing that goes wrong
               quietly. */
            teaching: courses
              .filter((c) => isTeacher(c, h))
              .map((c) => ({ title: c.title, language: c.language || "" })),
            studying: courses
              .filter((c) => isStudent(c, h))
              .map((c) => ({ title: c.title, language: c.language || "" })),
          });
        }
        /** @type {Record<string, string>} */
      const nameOf = {};
        for (const u of userRows) if (u) nameOf[u.handle] = u.displayName;
        await nameTheGone(nameOf, moduleRows.filter(Boolean).map((d) => d.owner));
        /* Which courses hold a deck, said by the courses — see linksOf —
           and which of its number parts reach nobody yet. */
        const waiting = await partsWaiting(moduleRows.filter(Boolean), courses);
        const modules = moduleRows.filter(Boolean).map((d) => {
          const courseLinks = linksOf(d, courses);
          return {
            ...d,
            courses: courseLinks,
            ...(waiting.has(d.id) ? { partsWaiting: waiting.get(d.id) } : null),
            cardCount: (d.cardIds || []).length,
            ownerName: nameOf[d.owner] || d.owner,
            courseTitles: courseLinks
              .map((l) => (courses.find((c) => c.id === l.courseId) || {}).title)
              .filter(Boolean),
          };
        });
        /*
         * What became of each flagged card, which decides what the report
         * is still worth: one edited since is probably already fixed, one
         * deleted since cannot be opened at all, and one the site did not
         * hold even when the report arrived is nobody here's to change.
         * Saying so on the report is the difference between a list to work
         * through and a list to guess at.
         *
         * Read once per card rather than once per flag: several reports
         * about one bad card is the normal case, and it is the whole reason
         * they are worth reading together.
         */
        const flaggedIds = [
          ...new Set(flagRows.filter(Boolean).map((f) => cardIdOf(f.cardId)).filter(Boolean)),
        ];
        const flaggedCards = await readManyJson(store, flaggedIds.map((id) => K.card(id)), EVENTUAL);
        const revOf = new Map();
        flaggedIds.forEach((id, i) => revOf.set(id, flaggedCards[i] ? flaggedCards[i].rev || 1 : null));

        /* Newest first: a flags list is read from the top, and what came in
           since the last look is the part worth reading. The reporter's
           current name wins over the one copied in when it was sent, so a
           person who has since been renamed is not two people here. */
        const flags = flagRows
          .filter(Boolean)
          .map((f) => {
            const cardId = cardIdOf(f.cardId);
            /* Where the card stands now, and where it stood when the report
               was sent. The second is missing from a report made before it
               was recorded, and worthless on one that recorded "no such
               card" and whose card the prefix above has since found — in
               both cases the number to compare against does not exist, and
               inventing one would mark every card past its first save as
               edited. Whether it is still there is the half that always
               answers, and it is the half that decides what can be
               opened. */
            const rev = cardId ? revOf.get(cardId) : null;
            const wasAt = f.cardKnown === false ? undefined : f.cardRev;
            let cardState;
            if (rev === null || rev === undefined) {
              /* Not there now. Was it there when this was sent? Never, for
                 a question the app made itself from a number system: no
                 card is ever stored for one, and calling it missing read
                 as though somebody had deleted it. */
              cardState = cardId.startsWith("sys:") ? "made" : f.cardKnown === false || !cardId ? "absent" : "gone";
            } else if (wasAt === undefined) {
              cardState = "here";
            } else {
              cardState = rev === wasAt ? "here" : "edited";
            }
            return {
              ...f,
              cardId,
              handleName: nameOf[f.handle] || f.handleName || f.handle,
              cardState,
            };
          })
          .sort((a, b) => (b.at || 0) - (a.at || 0));
        /* And who has left the space (30c). */
        const former = (await readJson(store, K.former(acting))) || [];
        /* And the space's invitation, for its admins to share (37a). */
        const invite = actingOrgDoc ? { id: actingOrgDoc.id, code: actingOrgDoc.inviteCode, slug: actingOrgDoc.slug, name: actingOrgDoc.name, logo: actingOrgDoc.logo || "", admins: actingOrgDoc.admins || [] } : null;
        return jsonTagged(req, { ok: true, users, courses, decks: modules, flags, former, invite, linkSlug: actingOrgDoc ? actingOrgDoc.slug : "" });
      }

      /* A lost key: the handle survives, so memberships and progress do too. */
      /* Making someone's account for them.
     
         The same as signing up, except the administrator does it and keeps
         the key to hand over. This is the only way to get a teacher onto
         the site without asking them to install the app first and read
         their handle back — which is the wrong way round when the person
         inviting them already knows who they are.
     
         The key is returned once and cannot be read back afterwards; if it
         is lost, issue a new one. */
      /* ================= backup =================

         Reading everything in one request would work in testing and fail the
         first time a course has real recordings in it: a function may only
         return about 6MB and may only run for a few seconds, and clips are
         base64 audio. So a backup is a manifest — which says exactly what
         exists and how it is divided — followed by chunks the browser fetches
         and reassembles into one file.

         The manifest is also what makes a backup checkable: every chunk
         carries a digest, so a file can be verified long after it was made,
         without a restore and without trusting that the download finished. */

      /*
       * A backup of the whole site, or (0.546; 63a) a backup of one space:
       * the same manifest, with everything outside that space left out. A
       * space's file holds its members' My space material made in that
       * space (0.583; docs/PLAN-space-backup.md, 2a — reversing 72a, since
       * a space put back without it would lose people's own work). The
       * manifest says which it is in `scope`, so a restore can tell a
       * space's file from the site's. Its chunks are fetched with
       * admin-backup-chunk like a backup's.
       */
      /* Whether the copy off the server is being made, and when it last
         worked (0.774). Only the names of settings that are missing, never
         their values. */
      if (action === "admin-counts") {
        if (!iAmAdmin) return json({ error: "admin-only" }, 403);
        return json({ ok: true, counts: (await readJson(store, "counts")) || {} });
      }
      if (action === "admin-usage") {
        if (!iAmAdmin) return json({ error: "admin-only" }, 403);
        return json({ ok: true, usage: await usageNow(store), months: (await readJson(store, USAGE_MONTHS)) || {} });
      }
      /*
       * People on a course of a space they have no place in: not in it, or,
       * teaching there, with an account somebody outside it made. Read
       * across every space, so an App admin's alone.
       */
      if (action === "admin-strays" || action === "admin-stray-off") {
        if (!iAmAdmin) return json({ error: "admin-only" }, 403);
        if (action === "admin-stray-off") {
          const handle = String(body.handle || "");
          const next = await updateJson(store, K.course(String(body.courseId || "")), (/** @type {any} */ c) =>
            c ? {
              ...c,
              teachers: (c.teachers || []).filter((/** @type {string} */ h) => h !== handle),
              students: (c.students || []).filter((/** @type {string} */ h) => h !== handle),
            } : null);
          return next ? json({ ok: true }) : json({ error: "not-found" }, 404);
        }
        const all = async (/** @type {string} */ what, /** @type {(id: string) => string} */ key) =>
          (await readManyJson(store, (await readIndex(store, what)).map(key))).filter(Boolean);
        const [courses, users, orgs] = await Promise.all([all("courses", K.course), all("users", K.user), all("orgs", K.org)]);
        const byHandle = new Map(users.map((u) => [u.handle, u]));
        const nameOfOrg = new Map(orgs.map((o) => [o.id, o.name]));
        const strays = [];
        for (const c of courses) {
          const at = orgOf(c);
          for (const handle of new Set([...(c.teachers || []), ...(c.students || [])])) {
            const u = byHandle.get(handle);
            if (!u || u.admin) continue;
            const teaches = isTeacher(c, handle);
            const maker = u.createdBy ? byHandle.get(u.createdBy) : null;
            const outside = !memberOf(u).includes(at);
            const madeOutside = teaches && !!u.createdBy && orgOf(u) !== at && !(maker && maker.admin);
            if (!outside && !madeOutside) continue;
            strays.push({
              handle, name: u.displayName || handle, why: outside ? "not-in" : "made-outside", teaches,
              courseId: c.id, course: c.title, space: nameOfOrg.get(at) || at, home: nameOfOrg.get(orgOf(u)) || orgOf(u),
              by: u.createdBy ? (maker && maker.displayName) || u.createdBy : "",
            });
          }
        }
        return json({ ok: true, strays });
      }
      if (action === "admin-nightly-status") {
        if (!iAmAdmin) return json({ error: "admin-only" }, 403);
        return json({ ok: true, nightly: await readNightlyStatus(dataRoot) });
      }

      if (action === "admin-backup-manifest" || action === "admin-export-org-manifest" || action === "admin-org-usage") {
        const only = action === "admin-backup-manifest" ? "" : String(body.id || url.searchParams.get("id") || "");
        if (action !== "admin-backup-manifest" && !(await readJson(store, K.org(only)))) return json({ error: "no-space" }, 404);
        /*
         * What could not be read, said rather than skipped (0.767; audit
         * 0.759 #44, #45). One damaged record used to fail the whole
         * manifest, so no backup could be made of the healthy rest at the
         * moment one was most wanted; and a practice document that would
         * not read was left out of a file that then called itself
         * complete. Now each is read on its own, and whatever fails is
         * named in the manifest and on the screen.
         */
        /** @type {{ key: string, why: string }[]} */
        const unread = [];
        const readMany = (/** @type {string[]} */ keys) =>
          Promise.all(keys.map((k) => readJson(store, k).catch(() => {
            unread.push({ key: k, why: "unreadable" });
            return null;
          })));
        /* Personal decks and cards carry the space they were made in, so the
           space test alone keeps My space to this space. */
        const keep = (/** @type {any} */ rec) => !!rec && orgOf(rec) === only;
        /* A person belongs to every space they are a member of, not only
           their first, so a space's export keeps a teacher who joined it
           from elsewhere (0.580, audit finding 3). */
        const keepMember = (/** @type {any} */ rec) => !!rec && memberOf(rec).includes(only);
        const pick = async (
          /** @type {string[]} */ ids,
          /** @type {(id: string) => string} */ keyOf,
          /** @type {(rec: any) => boolean} */ test = keep,
        ) =>
          only ? (await readMany(ids.map(keyOf))).map((r, i) => (test(r) ? ids[i] : null)).filter((x) => x !== null) : ids;
        const handles = /** @type {string[]} */ (await pick(await readIndex(store, "users"), K.user, keepMember));
        /* Former accounts: their cards stay live for students, so they stay
           in the backup too, with their list of cards and their numbers
           (0.580, audit finding 2). For one space, those who left it. */
        const goneHandles = /** @type {string[]} */ (only
          ? (await Promise.all((await readIndex(store, "gone")).map(async (h) => ((await readJson(store, K.gone(h))) || {}).org === only ? h : null))).filter((h) => h !== null)
          : await readIndex(store, "gone"));
        const owners = [...new Set([...handles, ...goneHandles])];
        const courseIds = /** @type {string[]} */ (await pick(await readIndex(store, "courses"), K.course));
        const moduleIds = /** @type {string[]} */ (await pick(await readIndex(store, "decks"), K.deck));
        /* Reports were the one thing on the site a backup did not hold, so
           a restore quietly threw away every problem anybody had reported
           and not yet fixed. They are small and they are somebody's words
           about a card that is in the file beside them. */
        const flagIds = /** @type {string[]} */ (await pick(await readIndex(store, "flags"), K.flag));
        /* And the spaces, with every address each has had (0.542). */
        const orgIds = only ? [only] : await readIndex(store, "orgs");
        const orgDocs = (await readMany(orgIds.map((id) => K.org(id)))).filter(Boolean);
        const slugNames = [...new Set(orgDocs.flatMap((o) => [o.slug].concat(o.formerSlugs || [])).filter(Boolean))];

        /* Card ids come from each owner's list rather than a global index,
           which is where they actually live — and, for one space, from its
           decks too, which can hold an App admin's card. */
        const cardLists = await readMany(owners.map((h) => K.myCards(h)));
        /* Every deck's cards, for the whole site as for one space: a card
           can be in a deck and on nobody's list. */
        const moduleCards = (await readMany(moduleIds.map((id) => K.deck(id)))).flatMap((d) => (d && d.cardIds) || []);
        const cardIds = /** @type {string[]} */ (await pick([...new Set(cardLists.flatMap((l) => l || []).concat(moduleCards))], K.card));

        /* Clip hashes are only discoverable from the cards that use them, so
           the cards have to be read to know what a complete backup contains.
           Only the hashes are kept here; the bytes travel in their own
           chunks. */
        const cards = await readMany(cardIds.map((id) => K.card(id)));

        /* A teacher's numbers and their clock, which belong to no deck and
           are therefore reachable from nothing above. Their recordings are
           in the same position as a card's — only the thing that refers to
           them says they exist — so the systems have to be read here for
           the backup to be complete. */
        const systemKeyLists = await Promise.all(owners.map((h) => systemKeysOf(store, h)));
        const systemKeys = systemKeyLists.flat();
        const systems = systemKeys.length ? await readMany(systemKeys) : [];
        const clipHashes = [
          ...new Set(
            cards
              .filter(Boolean)
              .flatMap(clipsOfCard)
              .concat(systems.filter(Boolean).flatMap(clipsOfSystem))
          ),
        ];
        /* And the pictures, reachable the same way: only from the cards. */
        const imageHashes = [...new Set(cards.filter(Boolean).flatMap(imagesOfCard)
          /* And each space's logo, which no card names (0.767; audit 0.759 #47). */
          .concat(orgDocs.map((o) => o.logo).filter((h) => /^[a-f0-9]{64}$/.test(String(h || "")))))];

        /* Key hashes, so that restoring a backup leaves everyone's existing
           sign-in key working. The keys themselves are not stored anywhere
           and cannot be part of a backup. */
        const users = await readMany(handles.map((h) => K.user(h)));
        const keyHashes = users.filter(Boolean).map((u) => u.keyHash).filter(Boolean);

        /* Each person's practice (0.583; docs/PLAN-space-backup.md, 3), and
           the recordings it names. Keyed by handle rather than by key, on
           purpose: a new key moves the document, and a restore has to find
           the person's current one. For a space's file, every member's
           whole document (17a): one person has one across all their spaces.
           A former account has none — deleting it removes it. Not read for
           a space's usage, which is about the space's own material. */
        /** @type {string[]} */
        const progressHandles = [];
        /** @type {{ handle: string, id: string }[]} */
        const practiceAudio = [];
        if (action !== "admin-org-usage") {
          for (const u of users) {
            if (!u || !u.keyHash) continue;
            const text = await readSyncDoc(u.keyHash).catch(() => {
              unread.push({ key: `progress:${u.handle}`, why: "unreadable" });
              return null;
            });
            if (text == null) continue;
            progressHandles.push(u.handle);
            /** @type {any} */
            let doc = null;
            try {
              doc = JSON.parse(text);
            } catch (e) {
              doc = null;
            }
            for (const id of recordingIdsOf(doc)) practiceAudio.push({ handle: u.handle, id });
          }
        }

        /* Records are small and clips are not, so they are batched
           differently. These sizes keep a chunk well under the response
           limit even for long cards or a minute of audio. */
        /** @type {{ id: string, kind: string, keys: string[] }[]} */
        const chunks = [];
        /** @type {(kind: string, keys: string[], size: number) => void} */
        const batch = (kind, keys, size) => {
          for (let i = 0; i < keys.length; i += size) {
            chunks.push({ id: `${kind}-${chunks.length}`, kind, keys: keys.slice(i, i + size) });
          }
        };
        batch("user", handles.map(K.user), 40);
        batch("keymap", keyHashes.map(K.keyOf), 60);
        batch("course", courseIds.map(K.course), 40);
        batch("deck", moduleIds.map(K.deck), 40);
        batch("owncards", owners.map(K.myCards), 60);
        batch("card", cardIds.map(K.card), 25);
        batch("system", systemKeys, 10);
        batch("mysystems", owners.map(K.mySystems), 60);
        batch("flag", flagIds.map(K.flag), 60);
        batch("org", orgIds.map(K.org), 60);
        batch("former", orgIds.map(K.former), 60);
        batch("gone", goneHandles.map(K.gone), 100);
        batch("progress", progressHandles.map((h) => `progress:${h}`), 1);
        batch("paudio", practiceAudio.map((a) => `paudio:${a.handle}:${a.id}`), 3);

        /* How much a space holds (60a): the counts, and the bytes of the
           recordings and pictures its cards and numbers use. One shared by
           two spaces counts in both. */
        const sizeOf = async (/** @type {string} */ key) => {
          if (typeof store.size === "function") return (await store.size(key)) || 0;
          const v = await store.get(key, { type: "text" }).catch(() => null);
          return v ? String(v).length : 0;
        };
        if (action === "admin-org-usage") {
          let bytes = 0;
          for (const h of clipHashes) bytes += await sizeOf(K.clip(h));
          for (const h of imageHashes) bytes += await sizeOf(K.image(h));
          return json({
            ok: true,
            usage: {
              people: handles.length, courses: courseIds.length, decks: moduleIds.length,
              cards: cardIds.length, recordings: clipHashes.length, pictures: imageHashes.length, bytes,
            },
          });
        }
        batch("slug", slugNames.map(K.slug), 100);
        /* A song is megabytes (0.843), so each goes in a chunk of its own;
           every other recording three to a chunk, as before. */
        const songHashes = new Set(cards.filter(Boolean).flatMap(songsOfCard));
        batch("clip", clipHashes.filter((h) => !songHashes.has(h)).map(K.clip), 3);
        batch("clip", clipHashes.filter((h) => songHashes.has(h)).map(K.clip), 1);
        batch("image", imageHashes.map(K.image), 2);

        /* How many bytes each kind takes as stored (0.584), so the backup
           screen can say how large each part will make the file before it
           is downloaded. Read off the directory entries, not the records;
           a file holds the same text, give or take its punctuation. */
        const keyHashOf = new Map(users.filter(Boolean).map((u) => [u.handle, u.keyHash]));
        /** @type {Record<string, number>} */
        const bytes = {};
        for (const c of chunks) {
          let n = 0;
          for (const k of c.keys) {
            if (c.kind === "progress" || c.kind === "paudio") {
              const [, handle, id] = k.split(":");
              n += await syncSize(keyHashOf.get(handle) || "", c.kind === "paudio" ? id : undefined).catch(() => 0);
            } else {
              n += await sizeOf(k).catch(() => 0);
            }
          }
          bytes[c.kind] = (bytes[c.kind] || 0) + n;
        }

        return json({
          ok: true,
          manifest: {
            version: 1,
            takenAt: Date.now(),
            /* What the file is a backup of (0.583). A file without this was
               made before it existed and is taken as the site's. */
            scope: only
              ? { kind: "space", space: only, slug: (orgDocs[0] && orgDocs[0].slug) || "", name: (orgDocs[0] && orgDocs[0].name) || "" }
              : { kind: "site" },
            counts: {
              users: handles.length,
              courses: courseIds.length,
              decks: moduleIds.length,
              cards: cardIds.length,
              systems: systemKeys.length,
              flags: flagIds.length,
              clips: clipHashes.length,
              images: imageHashes.length,
              keys: keyHashes.length,
              orgs: orgIds.length,
              progress: progressHandles.length,
              practiceAudio: practiceAudio.length,
            },
            indexes: { users: handles, courses: courseIds, decks: moduleIds, flags: flagIds, orgs: orgIds, gone: goneHandles },
            bytes,
            chunks: chunks.map((c) => ({ id: c.id, kind: c.kind, keys: c.keys.length })),
            /* Repeated so a chunk can be fetched without the client having to
               reconstruct which keys were in it. */
            plan: chunks,
            /* Records named but not readable when the manifest was made. */
            unread,
          },
        });
      }

      if (action === "admin-backup-chunk") {
        const keys = Array.isArray(body.keys) ? body.keys.slice(0, 200) : [];
        if (!keys.length) return json({ error: "no-keys" }, 400);
        /* Clips are stored as plain text, not JSON. Parsing them as JSON
           silently dropped every recording from every backup. */
        /* Practice lives in the sync store, under a hash of the person's
           key: found here from their handle (0.583). Text, like a clip. */
        const fromSync = async (/** @type {string} */ k) => {
          const [kind, handle, id] = k.split(":");
          const u = await readJson(store, K.user(handle || ""));
          if (!u || !u.keyHash) return null;
          return kind === "progress" ? readSyncDoc(u.keyHash) : readSyncAudio(u.keyHash, id || "");
        };
        /* Each key on its own, so one record that will not read is named
           rather than failing the chunk and with it the whole file, or
           being quietly left out of it (0.767; audit 0.759 #44, #45). */
        /** @type {{ key: string, why: string }[]} */
        const unread = [];
        const values = await Promise.all(
          keys.map((/** @type {string} */ k) =>
            (k.startsWith("progress:") || k.startsWith("paudio:")
              ? fromSync(k)
              : k.startsWith("clip:") || k.startsWith("image:")
              ? store.get(k, { type: "text" })
              : readJson(store, k)
            ).catch(() => {
              unread.push({ key: k, why: "unreadable" });
              return undefined;
            })
          )
        );
        /** @type {Record<string, any>} */
        const records = {};
        keys.forEach((/** @type {string} */ k, /** @type {number} */ i) => {
          if (values[i] !== null && values[i] !== undefined) records[k] = values[i];
          /* Asked for and not there: a list never written (a teacher with
             no numbers), or deleted since the manifest. Named, so Verify
             can tell it from a record taken out of the file. */
          else if (values[i] === null) unread.push({ key: k, why: "absent" });
        });
        /* A digest of what this chunk actually contains, so a finished file
           can be checked against its own manifest later. */
        const digest = sha(JSON.stringify(records));
        return json({ ok: true, records, digest, found: Object.keys(records).length, unread });
      }

      /* Putting a backup back (0.583; docs/PLAN-space-backup.md, B5): the
         whole site's file or one space's, through one engine. Each record
         is decided from the site as it is when it is written — never from
         what a preview said a moment before — and only ever added: a
         record already here is left exactly as it is, and a list gains
         what it lacks. Every record not written comes back with why. The
         app sends the file in its own order, people first, and the
         indexes last. */
      if (action === "admin-restore-chunk") {
        const records =
          body.records && typeof body.records === "object" && !Array.isArray(body.records)
            ? body.records
            : {};
        const keys = Object.keys(records).slice(0, 200);
        if (!keys.length) return json({ error: "no-keys" }, 400);
        const options = restoreOptions(body.options);
        const fileUsers = keys
          .filter((k) => k.startsWith("user:") && records[k] && typeof records[k] === "object")
          .map((k) => ({ ...records[k], handle: k.slice(5) }));
        const verdicts = await restoreVerdicts(store, fileUsers, options);
        let written = 0;
        let merged = 0;
        /** @type {{ key: string, why: string }[]} */
        const skipped = [];
        let skippedMore = 0;
        const skip = (/** @type {string} */ key, /** @type {string} */ why) => {
          if (skipped.length < 500) skipped.push({ key, why });
          else skippedMore += 1;
        };
        for (const k of keys) {
          /** @type {Outcome} */
          let r;
          try {
            r = await restoreOne(store, k, records[k], { options, verdicts, into: acting });
          } catch (e) {
            console.error(`restore: ${k}: ${String((e && /** @type {any} */ (e).message) || e)}`);
            r = { outcome: "skipped", why: "error" };
          }
          if (r.outcome === "written") written += 1;
          else if (r.outcome === "merged") merged += 1;
          else skip(k, r.why || "exists");
          for (const a of r.also || []) skip(a.key, a.why);
        }
        return json({ ok: true, written, merged, skipped, skippedMore });
      }

      /* What a restore would do, before anything is written (B6): who it
         leaves alone, who it re-creates, whose names come off restored
         courses, which spaces it makes, and how much material it adds. It
         writes nothing. The app sends only the fields named here, never
         the file's records whole. */
      if (action === "admin-restore-preview") {
        const options = restoreOptions(body.options);
        const list = (/** @type {any} */ v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === "object") : []);
        const fileUsers = list(body.users).filter((u) => typeof u.handle === "string" && u.handle);
        const verdicts = await restoreVerdicts(store, fileUsers, options);
        const nameOf = new Map(fileUsers.map((u) => [u.handle, String(u.displayName || u.handle)]));
        /** @type {Record<string, any[]>} */
        const people = { kept: [], notMember: [], deleted: [], recreate: [], otherPerson: [] };
        for (const [handle, v] of verdicts) {
          const who = { handle, displayName: nameOf.get(handle) || handle };
          if (v.kind === "kept") people.kept.push(who);
          else if (v.kind === "not-member") people.notMember.push(who);
          else if (v.kind === "deleted") people.deleted.push({ ...who, at: v.at });
          else if (v.kind === "recreate") people.recreate.push({ ...who, orgs: v.orgs });
          else people.otherPerson.push(who);
        }
        /* Rosters a restored course would lose names from: anyone who will
           not be a member of the course's space, counting the people this
           restore re-creates as members-to-be. */
        /** @type {Map<string, any>} */
        const usersNow = new Map();
        const staysOn = async (/** @type {string} */ h, /** @type {string} */ org) => {
          const v = verdicts.get(h);
          if (v && v.kind === "recreate") return v.orgs.includes(org);
          if (v && v.kind === "other-person") return false;
          if (!usersNow.has(h)) usersNow.set(h, await readJson(store, K.user(h)));
          return memberHere(usersNow.get(h), org);
        };
        /** @type {{ course: string, title: string, dropped: string[] }[]} */
        const rosters = [];
        for (const c of list(body.courses)) {
          const id = String(c.id || "");
          if (!id || (await store.has(K.course(id)))) continue;
          const org = orgOf(c);
          /** @type {string[]} */
          const dropped = [];
          for (const h of [].concat(Array.isArray(c.teachers) ? c.teachers : [], Array.isArray(c.students) ? c.students : [])) {
            if (!(await staysOn(String(h), org)) && !dropped.includes(String(h))) dropped.push(String(h));
          }
          if (dropped.length) rosters.push({ course: id, title: String(c.title || ""), dropped });
        }
        /** @type {any[]} */
        const spaces = [];
        /** @type {string[]} */
        const blockers = [];
        for (const o of list(body.orgs)) {
          const id = String(o.id || "");
          if (!id) continue;
          const here = await readJson(store, K.org(id));
          const slug = String(o.slug || "");
          const owner = slug ? await readJson(store, K.slug(slug)) : null;
          const slugTaken = !here && !!owner && owner !== id;
          const takenBy = slugTaken ? ((await readJson(store, K.org(String(owner)))) || {}).name || String(owner) : "";
          let newSlugProblem = "";
          if (slugTaken) {
            const wanted = options.newSlugs[id] || "";
            if (!wanted) newSlugProblem = "missing";
            else if (slugProblem(wanted)) newSlugProblem = "invalid";
            else if (await readJson(store, K.slug(wanted))) newSlugProblem = "taken";
            if (newSlugProblem) {
              blockers.push(`The address “${slug}” of ${String(o.name || id)} now belongs to ${takenBy}. Give it a new address to go on.`);
            }
          }
          spaces.push({
            id, name: here ? here.name : String(o.name || ""), slug: here ? here.slug : slug,
            exists: !!here, slugTaken, takenBy, newSlugProblem,
          });
        }
        const keysOf = (/** @type {any} */ v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string" && x) : []);
        const k = body.keys && typeof body.keys === "object" ? body.keys : {};
        /** @type {Record<string, { add: number, have: number }>} */
        const material = {};
        for (const [what, recordOf] of /** @type {[string, (id: string) => string][]} */ ([
          ["cards", K.card], ["decks", K.deck], ["courses", K.course], ["flags", K.flag],
        ])) {
          let have = 0;
          const ids = [...new Set(keysOf(k[what]))];
          for (const id of ids) if (await store.has(recordOf(id))) have += 1;
          material[what] = { add: ids.length - have, have };
        }
        if (people.otherPerson.length) {
          blockers.unshift(
            `${people.otherPerson.map((p) => p.displayName).join(", ")}: the name now belongs to someone else on the site, so nothing of theirs can be put back.`
          );
        }
        const scope = options.scope;
        if (scope.kind === "space" && body.fileScope && typeof body.fileScope === "object" && body.fileScope.space && body.fileScope.space !== scope.space) {
          blockers.push("This file is a backup of a different space.");
        }
        return json({ ok: true, people, rosters, spaces, material, blockers });
      }

      /* ================= clearing =================

         The other end of a restore, and the only endpoint on the site that
         removes things wholesale. Two locks, because being signed in as an
         administrator is a thing a borrowed phone is: the account has to be
         an administrator, and the request has to carry the deploy's own
         admin key — the same secret that makes someone an administrator in
         the first place, which lives in the environment and not on the
         site.

         The acting administrator's own account is kept even when people are
         being cleared. Deleting it mid-request would leave the site with no
         way in but a fresh signup, and the whole point of asking for the
         key is that the person holding it meant this. One account is easy
         to remove afterwards from People; a site nobody can sign in to is
         not easy to do anything with. */
      if (action === "admin-clear") {
        if (!me.admin) return json({ error: "admin-only" }, 403);
        if (!process.env.ADMIN_KEY || String(body.adminKey || "") !== process.env.ADMIN_KEY) {
          return json({ error: "bad-key" }, 403);
        }
        const want = new Set(
          (Array.isArray(body.parts) ? body.parts : []).map((/** @type {unknown} */ p) => String(p))
        );
        if (!want.size) return json({ error: "nothing-chosen" }, 400);

        const handles = await readIndex(store, "users");
        const courseIds = await readIndex(store, "courses");
        const moduleIds = await readIndex(store, "decks");
        const cardLists = await readManyJson(store, handles.map((h) => K.myCards(h)));
        const cardIds = [...new Set(cardLists.flatMap((l) => l || []))];

        /** @type {Record<string, number>} */
        const removed = { users: 0, courses: 0, decks: 0, cards: 0, systems: 0, flags: 0, clips: 0, progress: 0 };

        /* Read before anything is deleted, for the same reason the cards
           are: a system's recordings are only reachable through it. */
        const systemKeyLists = await Promise.all(handles.map((h) => systemKeysOf(store, h)));
        const systemKeys = systemKeyLists.flat();

        /* Reports go on their own say-so rather than with the cards they
           are about: a report outlives its card by design — that is why it
           carries a copy of the question — and clearing the cards to start
           a site again should not silently take the list of what was wrong
           with the last one. */
        if (want.has("flags")) {
          for (const id of await readIndex(store, "flags")) {
            await store.delete(K.flag(id));
            await forgetShots(store, id);
            removed.flags += 1;
          }
          await writeJson(store, K.index("flags"), []);
        }

        /* A recording is only reachable through the cards that use it, so
           they are read before anything is deleted — clearing cards first
           would strand every clip on the site with nothing left pointing
           at it. */
        if (want.has("clips")) {
          const cards = await readManyJson(store, cardIds.map((id) => K.card(id)));
          const systems = systemKeys.length ? await readManyJson(store, systemKeys) : [];
          const hashes = [
            ...new Set(
              cards
                .filter(Boolean)
                .flatMap(clipsOfCard)
                .concat(systems.filter(Boolean).flatMap(clipsOfSystem))
            ),
          ];
          for (const h of hashes) {
            await store.delete(K.clip(h));
            CLIPS_HERE.delete(h);
            removed.clips += 1;
          }
          /* The pictures go with the recordings: both are a card's media,
             reachable only from the cards, and cleared before them. */
          for (const h of [...new Set(cards.filter(Boolean).flatMap(imagesOfCard))]) {
            await store.delete(K.image(h));
            IMAGES_HERE.delete(h);
          }
        }

        if (want.has("cards")) {
          for (const id of cardIds) {
            await store.delete(K.card(id));
            removed.cards += 1;
          }
          /* The lists that say who owns what are part of the cards, not of
             the people: without them a card is unreachable anyway. */
          for (const h of handles) await store.delete(K.myCards(h));
        }

        /* The numbers a teacher wrote go with the cards, because that is
           what they are: the material, minus the decks it is filed in. */
        if (want.has("cards")) {
          for (const key of systemKeys) {
            await store.delete(key).catch(() => {});
            removed.systems += 1;
          }
          for (const h of handles) await store.delete(K.mySystems(h)).catch(() => {});
          /* And the stamp saying their tags were tidied, so cards written
             after a clear are looked at again. */
          for (const h of handles) await store.delete(K.tagLift(h)).catch(() => {});
        }

        if (want.has("decks")) {
          for (const id of moduleIds) {
            await store.delete(K.deck(id));
            removed.decks += 1;
          }
          await writeJson(store, K.index("decks"), []);
        }

        if (want.has("courses")) {
          const courses = await readManyJson(store, courseIds.map((id) => K.course(id)));
          /* The join codes with them: a code is a key of its own pointing at
             a course, and one left behind would point at nothing. */
          for (const c of courses) {
            if (!c) continue;
            if (c.code) await store.delete(K.code(c.code));
            if (c.teacherCode) await store.delete(K.code(c.teacherCode));
          }
          for (const id of courseIds) {
            await store.delete(K.course(id));
            removed.courses += 1;
          }
          await writeJson(store, K.index("courses"), []);
        }

        /* People's practice (0.583): the one place on the site that removes
           it, behind the same two locks. Before people, whose key hashes
           are what finds it. */
        if (want.has("progress")) {
          for (const u of await readManyJson(store, handles.map((h) => K.user(h)))) {
            if (!u || !u.keyHash || (await readSyncDoc(u.keyHash).catch(() => null)) == null) continue;
            await forgetSyncDoc(u.keyHash);
            removed.progress += 1;
          }
        }

        if (want.has("people")) {
          const users = await readManyJson(store, handles.map((h) => K.user(h)));
          for (const u of users) {
            if (!u || u.handle === mine) continue;
            if (u.keyHash) await store.delete(K.keyOf(u.keyHash));
            if (u.linkHash) await store.delete(K.keyOf(u.linkHash)).catch(() => {});
            await dropMail(store, u, true);
            await store.delete(K.user(u.handle));
            await store.delete(K.myCards(u.handle));
            removed.users += 1;
          }
          await writeJson(store, K.index("users"), handles.includes(mine) ? [mine] : []);
        }

        return json({ ok: true, removed, kept: want.has("people") ? mine : "" });
      }

      /* Suspending someone (64a) and reactivating them (67a): a space
         admin for people in their space, but never another space admin or
         an App admin — those are the App admin's (70a). */
      if (action === "admin-suspend-user" || action === "admin-reactivate-user" || action === "admin-remove-member") {
        const handle = String(body.handle || "");
        const target = await readUser(store, handle);
        if (!target) return json({ error: "no-user" }, 404);
        if (handle === mine) return json({ error: "not-yourself" }, 400);
        if (target.admin) return json({ error: "admin-only" }, 403);
        if (!iAmAdmin && (actingOrgDoc.admins || []).includes(handle)) return json({ error: "admin-only" }, 403);
        /* In this space only (memberships): the person's other spaces are
           untouched either way. */
        /* Suspended: still listed in the space, the admin's to lift
           (0.578). Removed: off the list, under Former members, back with an
           invitation or a code. */
        if (action === "admin-suspend-user") {
          if (suspensionIn(target, acting)) return json({ ok: true });
          await suspend(target, "suspended", mine);
          return json({ ok: true });
        }
        if (action === "admin-remove-member") {
          const was = suspensionIn(target, acting);
          if (was && was.why !== "suspended") return json({ ok: true });
          await suspend(target, "removed", mine);
          return json({ ok: true });
        }
        if (!suspensionIn(target, acting)) return json({ ok: true });
        /* Back on their courses here, off Former members: the same walk a
           rejoin takes. */
        await addMembership(store, handle, acting);
        return json({ ok: true });
      }

      /* A new invitation link for the space (37a): the old one stops working. */
      if (action === "admin-new-invite") {
        const code = makeCode();
        const old = actingOrgDoc.inviteCode;
        await updateJson(store, K.org(acting), (/** @type {any} */ o) => (o ? { ...o, inviteCode: code } : null));
        await writeJson(store, K.code(code), `org:${acting}`);
        if (old) await store.delete(K.code(old)).catch(() => {});
        return json({ ok: true, inviteCode: code });
      }

      /* A former member's material, handed to someone still here (31a, 85a):
         every deck and card they made for the space, never their numbers
         (79a) — decks keep using those. */
      if (action === "admin-hand-over") {
        const from = String(body.from || "");
        const to = String(body.to || "");
        const former = (await readJson(store, K.former(acting))) || [];
        if (!former.some((/** @type {any} */ r) => r.handle === from)) return json({ error: "not-former" }, 400);
        const heir = await readUser(store, to);
        if (!heir || suspensionIn(heir, acting)) return json({ error: "not-in-space" }, 400);
        const moduleIds = await readIndex(store, "decks");
        const modules = here(await readManyJson(store, moduleIds.map((id) => K.deck(id)))).filter(
          (d) => d && d.owner === from && !d.personal
        );
        for (const d of modules) {
          await updateJson(store, K.deck(d.id), (/** @type {any} */ f) => (f ? { ...f, owner: to, updated: Date.now() } : null));
        }
        const theirs = (await readJson(store, K.myCards(from))) || [];
        const cards = here(await readManyJson(store, theirs.map((/** @type {string} */ id) => K.card(id)))).filter(
          (c) => c && c.owner === from && !c.personal
        );
        for (const c of cards) {
          await updateJson(store, K.card(c.id), (/** @type {any} */ f) => (f ? { ...f, owner: to } : null));
        }
        const moved = new Set(cards.map((c) => c.id));
        await updateJson(store, K.myCards(from), (/** @type {any} */ cur) => (cur || []).filter((/** @type {string} */ x) => !moved.has(x)));
        await updateJson(store, K.myCards(to), (/** @type {any} */ cur) => [...new Set((cur || []).concat([...moved]))]);
        return json({ ok: true, decks: modules.length, cards: cards.length });
      }

      /* Taking one record off Former members, by hand, when asked (A5). */
      if (action === "admin-remove-former") {
        if (!iAmAdmin) return json({ error: "admin-only" }, 403);
        const handle = String(body.handle || "");
        await updateJson(store, K.former(acting), (/** @type {any} */ cur) =>
          (cur || []).filter((/** @type {any} */ r) => r.handle !== handle)
        );
        return json({ ok: true });
      }

      /*
       * Deleting a former member for good (0.552), from Former members, by
       * a space admin or the App admin. Someone who left or was removed is
       * only suspended: their account goes now, the way admin-delete-user
       * takes it. Then everything they made in this space — decks and
       * cards, the space's as well as their own — and last their entry on
       * the list. Reports they sent stay, under the name they carry.
       */
      if (action === "admin-purge-former") {
        const handle = String(body.handle || "");
        if (!handle || handle === mine) return json({ error: "no-user" }, 400);
        const list = (await readJson(store, K.former(acting))) || [];
        if (!list.some((/** @type {any} */ r) => r.handle === handle)) return json({ error: "not-former" }, 404);
        /* An account is deleted only from Super admin → People (0.578):
           here, only what is left of someone whose account is gone. */
        if (await readJson(store, K.user(handle))) return json({ error: "account-exists" }, 400);
        /* Their decks first, off every course that holds them. */
        const moduleIds = await readIndex(store, "decks");
        const theirModules = here(await readManyJson(store, moduleIds.map((id) => K.deck(id))))
          .filter((d) => d && d.owner === handle);
        for (const d of theirModules) {
          await dropFromCourses(store, d.id);
          await store.delete(K.deck(d.id)).catch(() => {});
          await store.delete(K.cards(d.id)).catch(() => {});
        }
        if (theirModules.length) {
          const goneModules = new Set(theirModules.map((d) => d.id));
          await updateJson(store, K.index("decks"), (/** @type {any} */ cur) =>
            (cur || []).filter((/** @type {string} */ x) => !goneModules.has(x))
          );
        }
        /* Then their cards, out of whatever decks of others still hold them. */
        const cardIds = (await readJson(store, K.myCards(handle))) || [];
        let cards = 0;
        for (let i = 0; i < cardIds.length; i += 100) {
          cards += (await deleteCards(cardIds.slice(i, i + 100))).deleted.length;
        }
        /* Their list of cards goes with them, unless they are in another
           space whose cards it also lists (memberships): deleteCards has
           already taken this space's out of it. */
        const listOwner = await readJson(store, K.user(handle));
        if (!listOwner || memberOf(listOwner).length < 2) await store.delete(K.myCards(handle)).catch(() => {});
        /* The account itself, where it is still there (left or removed) —
           or, for someone also in another space, only their place in this
           one (memberships): the rest of the account is not this space's. */
        const still = await readUser(store, handle);
        if (still && memberOf(still).length > 1) {
          await removeMembership(store, handle, acting, { why: "deleted-by-admin", by: mine, former: false });
        } else if (still) {
          await wipeAccount(store, handle, { by: mine });
        }
        await updateJson(store, K.former(acting), (/** @type {any} */ cur) =>
          (cur || []).filter((/** @type {any} */ r) => r.handle !== handle)
        );
        if (theirModules.length || cards) await taught();
        return json({ ok: true, decks: theirModules.length, cards });
      }

      /* Dismissing feedback about the app (0.552): the App admin's alone. */
      if (action === "admin-delete-feedback") {
        const wanted = new Set((Array.isArray(body.ids) ? body.ids : []).map(String));
        if (!wanted.size) return json({ ok: true, deleted: 0 });
        const ids = await readIndex(store, "feedback");
        for (const id of ids) {
          if (!wanted.has(id)) continue;
          await store.delete(K.feedback(id)).catch(() => {});
          await forgetShots(store, id);
        }
        await updateJson(store, K.index("feedback"), (/** @type {string[] | null} */ cur) =>
          (cur || []).filter((id) => !wanted.has(id)));
        return json({ ok: true, deleted: ids.filter((id) => wanted.has(id)).length });
      }

      /*
       * A new space, with its first space admin (65a), whose key is
       * returned once — the way admin-create-user hands one over.
       */
      if (action === "admin-create-org") {
        const name = seenName(body.name, 60);
        if (!name) return json({ error: "name-required" }, 400);
        const slug = String(body.slug || "").trim().toLowerCase();
        const problem = slugProblem(slug);
        if (problem) return json({ error: problem }, 400);
        /* The App admin as the new space's admin (0.552): no account to
           make and no key to hand over. */
        const selfAdmin = body.selfAdmin === true;
        const adminName = String(body.adminName || "").trim().slice(0, 40);
        if (!selfAdmin && !adminName) return json({ error: "name-required" }, 400);
        const id = `o${randomBytes(6).toString("hex")}`;
        /* The address first: taking it is what can fail, and it is never
           given back (8b). */
        const took = await updateJson(store, K.slug(slug), (/** @type {any} */ cur) => (cur ? null : id));
        if (took !== id) return json({ error: "slug-taken" }, 409);

        /** @type {any} */
        let user = { handle: mine, displayName: me.displayName || mine, admin: true, org: orgOf(me) };
        let key = "";
        if (!selfAdmin) {
          const handles = await readIndex(store, "users");
          const handle = makeHandle(adminName, handles.concat(await readIndex(store, "gone")));
          key = makeKey();
          user = {
            handle,
            displayName: adminName,
            admin: false,
            org: id,
            orgs: [id],
            created: Date.now(),
            lastSeen: 0,
            keySaved: false,
            createdBy: mine,
          };
          await writeJson(store, K.user(handle), { ...user, keyHash: sha(key) });
          await writeJson(store, K.keyOf(sha(key)), handle);
          await updateJson(store, K.index("users"), (/** @type {any} */ cur) => (cur || []).concat([handle]));
        }

        const inviteCode = makeCode();
        const org = {
          id,
          slug,
          formerSlugs: [],
          name,
          logo: /^[a-f0-9]{64}$/.test(String(body.logo || "")) ? String(body.logo) : "",
          colour: colourOf(body.colour),
          admins: [user.handle],
          inviteCode,
          created: Date.now(),
        };
        await writeJson(store, K.org(id), org);
        await writeJson(store, K.code(inviteCode), `org:${id}`);
        await updateJson(store, K.index("orgs"), (/** @type {any} */ cur) =>
          (cur || []).includes(id) ? null : (cur || []).concat([id])
        );
        /* Running it means being in it (0.637): until then the App admin
           was on its admins but not a member, so the space was missing
           from their own list of spaces and they had no way in. */
        if (selfAdmin) await addMembership(store, mine, id);
        return json({ ok: true, org, admin: user, key });
      }

      /*
       * Super admin (0.547): everyone in every space, and every space's
       * reports — the App admin's alone. Acting on one of them goes through
       * the ordinary actions, sent with that person's or report's space as
       * x-org.
       */
      if (action === "admin-everyone" || action === "admin-all-reports") {
        if (!iAmAdmin) return json({ error: "admin-only" }, 403);
        const orgIds = await readIndex(store, "orgs");
        const orgs = (await readManyJson(store, orgIds.map((id) => K.org(id)))).filter(Boolean)
          .map((o) => ({ id: o.id, name: o.name, slug: o.slug, admins: o.admins || [], archived: !!o.archived }));
        if (action === "admin-everyone") {
          const rows = (await readManyJson(store, (await readIndex(store, "users")).map((h) => K.user(h)))).filter(Boolean);
          /* Every space each person is in, and their account-wide moments
             (memberships, A2): Super admin sees the whole account. */
          /* Every student's sign-in link (0.640), at the first space they are
             still in. */
          const judge = await keyOnlyJudge(store);
          const links = await ensureLinks(store, rows.filter((u) => !judge(u)));
          const people = rows.map((u) => {
            const norm = normalisedUser(u);
            const at = norm.orgs.map((/** @type {string} */ id) => orgs.find((/** @type {any} */ o) => o.id === id)).find((/** @type {any} */ o) => o && !o.archived);
            return {
              ...withoutMemberships(u),
              /* For the App admin alone: somebody writes in from an address. */
              email: u.email || "",
              suspended: undefined,
              org: orgOf(u),
              orgs: norm.orgs,
              suspendedIn: norm.suspendedIn,
              keyOnly: judge(u),
              linkKey: links.get(u.handle) || "",
              linkSlug: at ? at.slug : "",
            };
          });
          return json({ ok: true, orgs, people });
        }
        const flags = (await readManyJson(store, (await readIndex(store, "flags")).map((x) => K.flag(x))))
          .filter(Boolean)
          .map((f) => ({ ...f, org: orgOf(f) }));
        /* And feedback about the app (0.552), which is only ever read here. */
        const said = (await readManyJson(store, (await readIndex(store, "feedback")).map((x) => K.feedback(x))))
          .filter(Boolean);
        /* Where to answer them (0.934; 12a), as their account has it now:
           never written on the feedback, so it goes when they take it off. */
        const by = await readManyJson(store, said.map((f) => K.user(f.handle)));
        const feedback = said.map((f, i) => (by[i] && by[i].emailOk ? { ...f, email: by[i].email } : f));
        return json({ ok: true, orgs, flags, feedback });
      }

      /* Every space, for the Spaces tab: App admins only. */
      if (action === "admin-orgs") {
        if (!iAmAdmin) return json({ error: "admin-only" }, 403);
        const ids = await readIndex(store, "orgs");
        const orgs = (await readManyJson(store, ids.map((id) => K.org(id)))).filter(Boolean);
        const users = (await readManyJson(store, (await readIndex(store, "users")).map((h) => K.user(h)))).filter(Boolean);
        return json({
          ok: true,
          firstOver: await firstOver(store),
          orgs: orgs.map((o) => ({
            ...o,
            limit: limitOf(o),
            first: isFirst(o),
            people: users.filter((u) => memberOf(u).includes(o.id)).map((u) => ({ handle: u.handle, displayName: u.displayName })),
          })),
        });
      }

      /* A space's name, address, logo and colour (21a). A new address keeps
         the old one forwarding, for ever (8b). Whoever runs a space may
         change its name, logo and address (0.957), and nothing else here:
         what it may store and which features it has stay the App admin's. */
      if (action === "admin-update-org") {
        const id = String(body.id || "");
        if (!iAmAdmin && (id !== acting || ["colour", "sets", "improve", "limitMb"].some((k) => body[k] !== undefined))) {
          return json({ error: "admin-only" }, 403);
        }
        const org = await readJson(store, K.org(id));
        if (!org) return json({ error: "no-space" }, 404);
        const slug = body.slug === undefined ? org.slug : String(body.slug || "").trim().toLowerCase();
        /* Main's address changes like any other's (0.560); its old one
           forwards, as every space's does. */
        if (slug !== org.slug) {
          const problem = slugProblem(slug);
          if (problem) return json({ error: problem }, 400);
          /* An address is never given up, so nobody may collect them. One
             the space had before is its own, and can be gone back to. */
          const had = (org.formerSlugs || []).includes(slug);
          if (!iAmAdmin && !had && (org.formerSlugs || []).length >= MAX_FORMER_SLUGS) return json({ error: "slug-often" }, 409);
          const took = await updateJson(store, K.slug(slug), (/** @type {any} */ cur) => (cur ? null : id));
          if (took !== id) return json({ error: "slug-taken" }, 409);
        }
        const next = await updateJson(store, K.org(id), (/** @type {any} */ o) => {
          if (!o) return null;
          const moved = slug !== o.slug;
          return {
            ...o,
            ...(seenName(body.name, 60) ? { name: seenName(body.name, 60) } : {}),
            ...(body.logo !== undefined ? { logo: /^[a-f0-9]{64}$/.test(String(body.logo || "")) ? String(body.logo) : "" } : {}),
            ...(body.colour !== undefined ? { colour: colourOf(body.colour) } : {}),
            ...(body.sets !== undefined ? { sets: !!body.sets } : {}),
            ...(body.improve !== undefined ? { improve: !!body.improve } : {}),
            /* What it may store, in megabytes; 0 for no limit (0.932). */
            ...(Number.isFinite(body.limitMb) && body.limitMb >= 0 ? { limit: Math.round(body.limitMb * 1024 * 1024) } : {}),
            ...(moved ? { slug, formerSlugs: [...new Set((o.formerSlugs || []).concat([o.slug]))].filter((x) => x !== slug) } : {}),
          };
        });
        return json({ ok: true, org: iAmAdmin || !next ? next : orgCard(next) });
      }

      /*
       * Putting an existing person into a space (memberships, A2): the App
       * admin's alone. No key changes hands — theirs now opens the space
       * too. Someone who left it, or was removed from it, is put back as a
       * reactivation: the App admin outranks whoever removed them. An App
       * admin's own account is never in a space this way (35a).
       */
      if (action === "admin-add-member") {
        if (!iAmAdmin) return json({ error: "admin-only" }, 403);
        const handle = String(body.handle || "");
        const id = String(body.org || "");
        const org = await readJson(store, K.org(id));
        if (!org) return json({ error: "no-space" }, 404);
        if (org.archived) return json({ error: "space-closed" }, 403);
        /* Unscoped: they may be in no space this request acts in. */
        const target = await readJson(store, K.user(handle));
        /* The App admin may add themselves too (0.575): then the space is
           one of theirs, not one they only try. */
        if (!target) return json({ error: "no-user" }, 404);
        const fresh = await addMembership(store, handle, id);
        if (!fresh) return json({ error: "no-user" }, 404);
        return json({ ok: true, orgs: memberOf(fresh) });
      }

      /* Who runs a space (36a): someone in it, not suspended. */
      if (action === "admin-org-admins") {
        if (!iAmAdmin) return json({ error: "admin-only" }, 403);
        const id = String(body.id || "");
        if (!(await readJson(store, K.org(id)))) return json({ error: "no-space" }, 404);
        const add = String(body.add || "");
        const remove = String(body.remove || "");
        if (add) {
          const u = await readJson(store, K.user(add));
          if (!u || !memberOf(u).includes(id) || suspensionIn(u, id)) return json({ error: "not-in-space" }, 400);
        }
        const next = await updateJson(store, K.org(id), (/** @type {any} */ o) => {
          if (!o) return null;
          let admins = (o.admins || []).filter((/** @type {string} */ h) => h !== remove);
          if (add && !admins.includes(add)) admins = admins.concat([add]);
          return { ...o, admins };
        });
        /* Running a space is key only (0.638): their link ends now. */
        if (add) await dropLink(store, await readJson(store, K.user(add)));
        return json({ ok: true, org: next });
      }

      /* Closing a space, and opening it again (22a, 62a). Main is a space
         like any other (0.560); what can't be closed is the space your own
         account is in, which would close you out of the app. */
      if (action === "admin-archive-org" || action === "admin-reopen-org") {
        if (!iAmAdmin) return json({ error: "admin-only" }, 403);
        const id = String(body.id || "");
        if (action === "admin-archive-org" && memberOf(me).includes(id)) return json({ error: "own-space" }, 400);
        const next = await updateJson(store, K.org(id), (/** @type {any} */ o) => {
          if (!o) return null;
          const { archived: _was, ...rest } = o;
          return action === "admin-archive-org" ? { ...rest, archived: Date.now() } : rest;
        });
        if (!next) return json({ error: "no-space" }, 404);
        return json({ ok: true, org: next });
      }

      /*
       * Deleting a space for good (93b): its accounts (each with its practice
       * history), courses and their codes, decks, cards, reports, invite code
       * and every address it has had, which are then free again. Main can
       * go like any other (0.560), but never the space your own account is
       * in: you would be among the accounts deleted. The name has to be typed. Recordings and pictures are left: they
       * are shared by content across spaces, and one left behind costs
       * storage, where one deleted wrongly costs another space its audio.
       */
      if (action === "admin-delete-org") {
        const id = String(body.id || "");
        /* Whoever runs a space alone may delete it, and so leave with
           nothing of theirs kept (0.932). With another admin it is not one
           person's to end. */
        if (!iAmAdmin && id !== acting) return json({ error: "admin-only" }, 403);
        if (iAmAdmin && memberOf(me).includes(id)) return json({ error: "own-space" }, 400);
        const org = await readJson(store, K.org(id));
        if (!org) return json({ error: "no-space" }, 404);
        if (!iAmAdmin && (org.admins || []).some((/** @type {string} */ h) => h !== mine)) return json({ error: "other-admins" }, 409);
        if (String(body.confirm || "") !== org.name) return json({ error: "confirm-name" }, 400);
        const scopeNow = orgScope.getStore();
        if (scopeNow) scopeNow.org = id;

        const handles = await readIndex(store, "users");
        const users = (await readManyJson(store, handles.map((h) => K.user(h)))).filter((u) => u && memberOf(u).includes(id));
        /* Never the App admin's own account along with somebody's space. */
        if (!iAmAdmin && users.some((u) => u.admin)) return json({ error: "admin-inside" }, 409);
        /* Every card of this org, gathered before any account goes: from
           its decks, and from everyone's own lists (a card can be in no
           deck, and an App admin's card can be in this org). */
        const modulesBefore = (await readManyJson(store, (await readIndex(store, "decks")).map((x) => K.deck(x)))).filter((d) => d && orgOf(d) === id);
        const cardIds = new Set(modulesBefore.flatMap((d) => d.cardIds || []));
        for (const list of await readManyJson(store, handles.map((h) => K.myCards(h)))) {
          for (const cid of list || []) cardIds.add(cid);
        }
        /* An account in this space alone goes; one also in another loses
           only this space, keeping the rest (memberships). */
        for (const u of users) {
          if (memberOf(u).length > 1) {
            await removeMembership(store, u.handle, id, { former: false });
            continue;
          }
          await wipeAccount(store, u.handle);
          await store.delete(K.myCards(u.handle)).catch(() => {});
        }

        for (const c of (await readManyJson(store, (await readIndex(store, "courses")).map((x) => K.course(x)))).filter((c) => c && orgOf(c) === id)) {
          for (const code of [c.code, c.teacherCode].filter(Boolean)) await store.delete(K.code(code)).catch(() => {});
          await store.delete(K.course(c.id)).catch(() => {});
          await updateJson(store, K.index("courses"), (/** @type {any} */ cur) => (cur || []).filter((/** @type {string} */ x) => x !== c.id));
        }
        const modules = (await readManyJson(store, (await readIndex(store, "decks")).map((x) => K.deck(x)))).filter((d) => d && orgOf(d) === id);
        for (const cid of cardIds) {
          const c = await readJson(store, K.card(cid));
          if (c && orgOf(c) === id) await store.delete(K.card(cid)).catch(() => {});
        }
        for (const d of modules) await store.delete(K.deck(d.id)).catch(() => {});
        await updateJson(store, K.index("decks"), (/** @type {any} */ cur) =>
          (cur || []).filter((/** @type {string} */ x) => !modules.some((d) => d.id === x))
        );
        const flagIds = await readIndex(store, "flags");
        const flags = await readManyJson(store, flagIds.map((x) => K.flag(x)));
        const goneFlags = flagIds.filter((_, i) => flags[i] && orgOf(flags[i]) === id);
        for (const f of goneFlags) {
          await store.delete(K.flag(f)).catch(() => {});
          await forgetShots(store, f);
        }
        await updateJson(store, K.index("flags"), (/** @type {any} */ cur) => (cur || []).filter((/** @type {string} */ x) => !goneFlags.includes(x)));

        await store.delete(K.former(id)).catch(() => {});
        const goneHandles = await readIndex(store, "gone");
        /** @type {string[]} */
        const goneHere = [];
        for (const h of goneHandles) {
          const g = await readJson(store, K.gone(h));
          if (!g) continue;
          const theirs = Array.isArray(g.orgs) ? g.orgs : [g.org];
          if (!theirs.includes(id)) continue;
          const left = theirs.filter((/** @type {string} */ x) => x !== id);
          if (left.length) {
            await writeJson(store, K.gone(h), { ...g, org: g.org === id ? left[0] : g.org, orgs: left });
          } else {
            goneHere.push(h);
            await store.delete(K.gone(h)).catch(() => {});
          }
        }
        await updateJson(store, K.index("gone"), (/** @type {any} */ cur) => (cur || []).filter((/** @type {string} */ x) => !goneHere.includes(x)));
        if (org.inviteCode) await store.delete(K.code(org.inviteCode)).catch(() => {});
        for (const slug of [org.slug].concat(org.formerSlugs || [])) await store.delete(K.slug(slug)).catch(() => {});
        for (const token of (await readJson(store, linksKey(id))) || []) {
          const link = await readJson(store, linkKey(token));
          for (const w of (link && link.waiting) || []) await store.delete(takeKey(token, w.id)).catch(() => {});
          await store.delete(linkKey(token)).catch(() => {});
        }
        await store.delete(linksKey(id)).catch(() => {});
        await store.delete(recentKey(id)).catch(() => {});
        await store.delete(K.org(id)).catch(() => {});
        await updateJson(store, K.index("orgs"), (/** @type {any} */ cur) => (cur || []).filter((/** @type {string} */ x) => x !== id));
        return json({ ok: true, deleted: { people: users.length, decks: modules.length } });
      }

      if (action === "admin-create-user") {
        const displayName = seenName(body.displayName, 40);
        if (!displayName) return json({ error: "name-required" }, 400);
        if (actingOrgDoc && actingOrgDoc.unconfirmed) return json({ error: "confirm-first" }, 403);
        /* The course they go straight into is one of this space's, asked
           before the account is made so a refusal leaves nothing behind. */
        const intoCourse = String(body.courseId || "");
        if (intoCourse && !(await readCourse(store, intoCourse))) return json({ error: "not-found" }, 404);

        const handles = await readIndex(store, "users");
        const handle = makeHandle(displayName, handles.concat(await readIndex(store, "gone")));
        const key = makeKey();
        const user = {
          handle,
          displayName,
          admin: false,
          org: acting,
          orgs: [acting],
          created: Date.now(),
          /* Never seen: they haven't signed in yet. The people list uses
             this to show who still hasn't picked up their key. */
          lastSeen: 0,
          keySaved: false,
          createdBy: mine,
        };
        await writeJson(store, K.user(handle), { ...user, keyHash: sha(key) });
        await writeJson(store, K.keyOf(sha(key)), handle);
        await indexAdd(store, "users", handle);
        await countOne(store, "accounts");

        /* Putting them straight into a course, so inviting a teacher is one
           action rather than three.

           Both roles at once, because someone teaching a course usually wants
           its cards in their own practice too — which needs a student
           enrolment, and used to mean creating them, then going back to add
           the second role by hand. `role` is still read so a tab left open
           across a deploy adds the role it meant rather than the default. */
        const courseId = String(body.courseId || "");
        if (courseId) {
          const asked = Array.isArray(body.roles)
            ? body.roles
            : [body.role === "student" ? "student" : "teacher"];
          await updateJson(store, K.course(courseId), (/** @type {Course | null} */ course) => {
            if (!course || !inScope(course)) return null;
            const next = { ...course, teachers: course.teachers.slice(), students: course.students.slice() };
            for (const role of asked) {
              const as = role === "student" ? "students" : "teachers";
              if (!next[as].includes(handle)) next[as].push(handle);
            }
            return next;
          });
        }
        const only = await keyOnly(store, user);
        return json({
          ok: true,
          user,
          key,
          keyOnly: only,
          linkKey: only ? "" : await ensureLink(store, user),
          slug: actingOrgDoc ? actingOrgDoc.slug : "",
        });
      }

      if (action === "admin-reissue-key") {
        const handle = String(body.handle || "");
        const target = await readUser(store, handle);
        if (!target) return json({ error: "no-user" }, 404);
        /* One key opens every space the person is in (memberships), so a
           space admin gives a new one only to someone in their space alone.
           A suspended membership counts: the key would open it once
           reactivated. */
        if (!iAmAdmin && memberOf(target).length > 1) return json({ error: "many-spaces" }, 403);
        if (!iAmAdmin && (target.admin || (actingOrgDoc.admins || []).includes(handle))) {
          /* A space admin's key, and an App admin's, are the App admin's to
             replace (70a). */
          return json({ error: "admin-only" }, 403);
        }
        const key = makeKey();
        if (target.keyHash) await store.delete(K.keyOf(target.keyHash)).catch(() => {});
        /* A new key ends their sign-in link too (0.640): the next count
           makes a new code. */
        if (target.linkHash) await store.delete(K.keyOf(target.linkHash)).catch(() => {});
        /* And every device signed in by email (0.933). */
        await dropMail(store, target);
        const { linkHash: _h, mailKeys: _m, emailPass: _p, ...unlinked } = /** @type {any} */ (target);
        const renewed = { ...unlinked,
          /* From the App admin, it also lets them leave an email they can no
             longer read (0.958). A space's admin can't give that. */
          ...(iAmAdmin && unlinked.emailOk ? { emailPass: { key: sha(key), until: Date.now() + PASS_BY_OWNER_MS } } : {}), keyHash: sha(key), linkN: (Number(target.linkN) || 0) + 1 };
        await writeJson(store, K.user(handle), renewed);
        await writeJson(store, K.keyOf(sha(key)), handle);
        /* The practice document is stored under the key's token; carry it
           over, or the new key opens an empty one (0.580). */
        if (target.keyHash) await moveSyncDoc(target.keyHash, sha(key)).catch(() => {});
        /* The address of a space they are in, for their sign-in link (0.638). */
        let slug = "";
        for (const id of memberOf(target)) {
          const o = await readJson(store, K.org(id));
          if (o && !o.archived) {
            slug = o.slug;
            break;
          }
        }
        const only = await keyOnly(store, target);
        return json({ ok: true, handle, key, keyOnly: only, linkKey: only ? "" : await ensureLink(store, renewed), slug });
      }

      /* Removing a person: the same walk as closing your own account, so
         an administrator cannot leave a different set of leftovers behind
         than the person themselves would. Your own account goes through
         the door marked with your name, which is the one that needs no
         administrator. */
      /*
       * Suspended across the whole app (0.578), the App admin's alone: no
       * sign-in anywhere, off every course in every space, and only the
       * App admin lifts it — which puts them back on those courses. Each
       * space's People list shows it; no space admin can undo it.
       */
      if (action === "admin-suspend-app" || action === "admin-lift-app") {
        if (!iAmAdmin) return json({ error: "admin-only" }, 403);
        const handle = String(body.handle || "");
        const target = await readJson(store, K.user(handle));
        if (!target) return json({ error: "no-user" }, 404);
        if (target.admin || handle === mine) return json({ error: "admin-only" }, 403);
        const ids = await readIndex(store, "courses");
        if (action === "admin-suspend-app") {
          if (target.suspendedApp) return json({ ok: true });
          /** @type {{ id: string, roles: string[] }[]} */
          const was = [];
          for (const id of ids) {
            await updateJson(store, K.course(id), (/** @type {Course | null} */ c) => {
              if (!c || !(c.teachers.includes(handle) || c.students.includes(handle))) return null;
              const roles = [];
              if (c.teachers.includes(handle)) roles.push("teacher");
              if (c.students.includes(handle)) roles.push("student");
              was.push({ id: c.id, roles });
              return { ...c, teachers: c.teachers.filter((x) => x !== handle), students: c.students.filter((x) => x !== handle) };
            });
          }
          await updateJson(store, K.user(handle), (/** @type {any} */ cur) =>
            cur ? { ...cur, suspendedApp: { at: Date.now(), by: mine, courses: was } } : null
          );
          return json({ ok: true });
        }
        const held = target.suspendedApp;
        if (!held) return json({ ok: true });
        for (const c of held.courses || []) {
          await updateJson(store, K.course(c.id), (/** @type {Course | null} */ course) => {
            if (!course) return null;
            const next = { ...course, teachers: course.teachers.slice(), students: course.students.slice() };
            if ((c.roles || []).includes("teacher") && !next.teachers.includes(handle)) next.teachers.push(handle);
            if ((c.roles || []).includes("student") && !next.students.includes(handle)) next.students.push(handle);
            return next;
          });
        }
        await updateJson(store, K.user(handle), (/** @type {any} */ cur) => {
          if (!cur) return null;
          const { suspendedApp: _gone, ...rest } = cur;
          return rest;
        });
        return json({ ok: true });
      }

      if (action === "admin-delete-user") {
        const handle = String(body.handle || "");
        if (handle === mine) return json({ error: "use-delete-account" }, 400);
        /* Only someone in the org this request acts in. wipeAccount alone
           would take a stranger's handle off every roster on the site. */
        if ((await readJson(store, K.user(handle))) && !(await readUser(store, handle))) {
          return json({ error: "no-user" }, 404);
        }
        /* Someone also in another space loses only this one, unless the
           App admin deletes them, who deletes the account (memberships). */
        const target = await readUser(store, handle);
        if (target && !iAmAdmin && memberOf(target).length > 1) {
          await removeMembership(store, handle, acting, { why: "removed", by: mine });
          return json({ ok: true, removed: "membership" });
        }
        const gone = await wipeAccount(store, handle, { by: mine });
        if (!gone) return json({ error: "no-user" }, 404);
        return json({ ok: true, removed: "account" });
      }

      /* Removing a course: the roster goes and the decks are released back
         to the teachers who made them. Cards belong to their owners, so
         nothing anybody wrote is destroyed here. */
      if (action === "admin-delete-course") {
        const course = await readCourse(store, String(body.courseId || ""));
        if (!course) return json({ error: "not-found" }, 404);

        for (const moduleId of course.decks || []) {
          await updateJson(store, K.deck(moduleId), (/** @type {Module | null} */ d) =>
            d && (d.courses || []).some((l) => l.courseId === course.id)
              ? { ...d, courses: d.courses.filter((l) => l.courseId !== course.id) }
              : null
          );
        }
        if (course.code) await store.delete(K.code(course.code)).catch(() => {});
        if (course.teacherCode) await store.delete(K.code(course.teacherCode)).catch(() => {});
        await store.delete(K.course(course.id)).catch(() => {});
        await updateJson(store, K.index("courses"), (/** @type {string[] | null} */ cur) =>
          (cur || []).includes(course.id) ? (cur || []).filter((x) => x !== course.id) : null);
        return json({ ok: true });
      }

      /* Courses created before the language was stored have none, and a
         course with no language sends its decks and cards to the wrong
         script. This is how one gets corrected. */
      /* The title is a label and nothing hangs off it: the id is what decks,
         memberships and join codes are keyed by, so this changes what people
         see and nothing else. Same 80 characters create-course allows, or a
         course could be created with a name it could not be renamed to. */
      if (action === "admin-rename-course") {
        const course = await readCourse(store, String(body.courseId || ""));
        if (!course) return json({ error: "not-found" }, 404);
        const title = String(body.title || "").trim().slice(0, 80);
        if (!title) return json({ error: "title-required" }, 400);
        await updateJson(store, K.course(course.id), (/** @type {Course | null} */ c) =>
          c ? { ...c, title, updated: Date.now() } : null
        );
        return json({ ok: true, title });
      }

      if (action === "admin-course-language") {
        const course = await readCourse(store, String(body.courseId || ""));
        if (!course) return json({ error: "not-found" }, 404);
        /* Trimmed, as the title beside it is. A language id is looked up
           in the packs by exact match, so a course set to "  " is a course
           whose material goes to no script at all — and `language-required`
           says plainly that a blank is not an answer, which whitespace is. */
        const language = String(body.language || "").trim().slice(0, 20);
        if (!language) return json({ error: "language-required" }, 400);
        await updateJson(store, K.course(course.id), (/** @type {Course | null} */ c) =>
          c ? { ...c, language, updated: Date.now() } : null
        );
        return json({ ok: true, language });
      }

      /* Replacing one of a course's two codes. The other is untouched, so
         retiring a leaked teacher code doesn't turn away a whole class.
         This is also how a course made before there were two codes gets
         its teacher code. */
      if (action === "admin-new-code") {
        const course = await readCourse(store, String(body.courseId || ""));
        if (!course) return json({ error: "not-found" }, 404);
        const which = body.which === "teacher" ? "teacherCode" : "code";
        const code = which === "teacherCode" ? makeTeacherCode() : makeCode();
        if (course[which]) await store.delete(K.code(course[which])).catch(() => {});
        await writeJson(store, K.code(code), course.id);
        await updateJson(store, K.course(course.id), (/** @type {Course | null} */ c) =>
          c ? { ...c, [which]: code } : null
        );
        return json({ ok: true, code, which });
      }

      /* One card, by id, whoever owns it and whichever deck it is in.
         Admin lists decks rather than cards, so until now there was no way
         to look at a card from here — and a report about a card you cannot
         open is a report you have to go hunting for. */
      if (action === "admin-card") {
        const card = await readCard(store, cardIdOf(url.searchParams.get("card")));
        if (!card) return json({ error: "no-card" }, 404);
        /* Named `decks` because that is what CardReadout reads it as. */
        /* As students have it: a report is about what they were asked. */
        return json({ ok: true, card: { ...studentView(card), decks: await modulesHolding(card) } });
      }

      /* Dealt with, or not worth keeping. There is no state on a flag
         beyond existing, because a half-read list of "resolved" markers is
         a second thing to keep tidy and the first one is the card. */
      if (action === "admin-delete-flags") {
        const wanted = new Set((Array.isArray(body.flagIds) ? body.flagIds : []).map(String));
        if (!wanted.size) return json({ ok: true, deleted: 0 });
        const ids = await readIndex(store, "flags");
        /* Only this org's reports, whatever was asked for. */
        for (const id of [...wanted]) if (!inScope(await readJson(store, K.flag(id)))) wanted.delete(id);
        for (const id of ids) {
          if (!wanted.has(id)) continue;
          await store.delete(K.flag(id)).catch(() => {});
          await forgetShots(store, id);
        }
        await updateJson(store, K.index("flags"), (/** @type {string[] | null} */ cur) =>
          (cur || []).filter((id) => !wanted.has(id)));
        return json({ ok: true, deleted: ids.filter((id) => wanted.has(id)).length });
      }
    }

    return json({ error: "unknown-action" }, 400);
  } catch (err) {
    const e = /** @type {NodeJS.ErrnoException | null} */ (err);
    /* Kept to the log: it can name files and folders of the server (0.968; audit 14, 44a). */
    console.error("courses failed:", err);
    /* Storage that can't be written to is worth telling apart from any
       other failure: nothing about the request was wrong, and the thing to
       look at is the volume rather than the code. */
    if (e && e.code && STORAGE_ERRORS.has(e.code)) {
      return json({ error: "storage-unconfigured" }, 500);
    }
    /* An id too long or too broken to be anybody's: the sender's mistake. */
    if (e && (e instanceof URIError || e.code === "ENAMETOOLONG")) return json({ error: "bad-request" }, 400);
    return json({ error: "server" }, 500);
  }
}
