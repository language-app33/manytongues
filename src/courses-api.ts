/*
 * Talking to the courses endpoint.
 *
 * Everything needs the sign-in key, so it is held here rather than passed
 * around. Each call returns the parsed body; anything that isn't a 2xx
 * throws with the server's own error string, which the screens turn into
 * something a person can read.
 */
import type { SlotAt, Take } from "./record-on.ts";
import type { Card, Feedback, Flag, LangId, ReportDetails, User } from "./types.ts";
import type { SetConfig } from "./sets.ts";
import type { SpaceVoices, VoiceChange } from "./speakers.ts";
import { renameLangIds } from "./lang-ids.ts";
import { heldData, holdMedia, type HeldKind } from "./held-media.ts";
import { noConnection, noteReached } from "./net.ts";
import { noteError } from "./report-trail.ts";

const ENDPOINT = "/api/courses";
const KEY_STORE = "arabic-account";

let currentKey = "";
/** The key this device signed in with, for keeping the account again after it changed (0.933). */
export const currentAccountKey = () => currentKey;

/** @param key  Null when there is no account: `|| ""` takes it. */
export function setKey(key?: string | null) {
  currentKey = key || "";
}


/** A space as the app is told of it. */
export interface OrgCard {
  id: string;
  slug: string;
  name: string;
  logo: string;
  colour: string;
  /** Whether its teachers may make personal sets (0.683): the App admin's
      choice, off unless switched on. Absent from an older server: off. */
  sets?: boolean;
  /** Whether holding a module's Quality tab opens Improve (0.858): the App
      admin's choice, on unless switched off. Absent: on. */
  improve?: boolean;
  /** Whether this account runs it (0.610). Only on whoami's list of yours. */
  runs?: boolean;
  /** Opened by its teacher, whose email isn't confirmed yet (0.933). */
  unconfirmed?: boolean;
  /** Nobody has said yet that students under 16 have permission (0.934). */
  askAges?: boolean;
  /** The optional columns its teachers switched on, by language (0.851):
      Arabic's feminine plurals. Absent from an older server: none. */
  columns?: Record<string, string[]>;
}

/* The account as stored, parsed once and kept current by loadAccount,
   saveAccount and clearAccount: call() must not parse it on every
   request. */
let accountNow: (User & { key: string }) | null = null;

/* The account lives beside the trainer's own data rather than inside it,
   so signing in on a new device doesn't have to wait for a sync. */
export function loadAccount(): (User & { key: string }) | null {
  try {
    const raw = localStorage.getItem(KEY_STORE);
    accountNow = raw ? JSON.parse(raw) : null;
  } catch (e) {
    accountNow = null;
  }
  return accountNow;
}
loadAccount();

/*
 * The space every request acts in (0.582), sent as x-org.
 *
 * Known at once for a member (the space at the address when it is one of
 * theirs, else the one whoami landed them in) and for an App admin at one
 * of their own addresses or at the plain address. Not yet known for an App
 * admin at another space's address, until org-info has said which space
 * that is: a request then WAITS rather than leaving without it, because a
 * request without it acts in the admin's own first space.
 */
let addressOrg = ""; // what the address lookup said; "" until it has
let lookupFailed: Error | null = null;
let waiters: { ok: (id: string) => void; no: (e: Error) => void }[] = [];

function slugHere(): string {
  if (typeof window === "undefined" || !window.location || !window.location.pathname) return "";
  return (window.location.pathname.split("/")[1] || "").toLowerCase();
}
function orgsOf(me: any): { id: string; slug: string }[] {
  return Array.isArray(me.orgs) && me.orgs.length ? me.orgs : me.org && typeof me.org === "object" ? [me.org] : [];
}

/**
 * The acting space's id; "" when the server should use its own default
 * (nobody signed in, or an admin at the plain address); null when it is
 * not yet known and a request must wait.
 */
export function actingSpace(): string | null {
  if (addressOrg) return addressOrg;
  const me: any = accountNow;
  if (!me) return "";
  const here = slugHere();
  const own = orgsOf(me).find((o) => o && o.slug === here);
  if (me.admin) return own ? own.id : here ? null : "";
  if (own) return own.id;
  return me.org && typeof me.org === "object" ? me.org.id : "";
}

/** The acting space, for keying what is kept on the device: "" while unknown. */
export const currentOrg = () => actingSpace() || "";

/** What the address lookup said the space at the address is. */
export function setAddressOrg(id?: string | null) {
  addressOrg = id || "";
  lookupFailed = null;
  if (addressOrg) {
    const w = waiters;
    waiters = [];
    for (const x of w) x.ok(addressOrg);
  }
}
/** The address lookup failed: every request waiting on it fails too. The
    next one waits for the next attempt, unless there is no such space,
    when every request fails with that. */
export function spaceLookupFailed(e: Error) {
  lookupFailed = e && e.message === "no-space" ? e : null;
  const w = waiters;
  waiters = [];
  for (const x of w) x.no(e);
}
function awaitSpace(): Promise<string> {
  if (lookupFailed) return Promise.reject(lookupFailed);
  return new Promise((ok, no) => waiters.push({ ok, no }));
}

/*
 * The App admin at an address that is none of their spaces (0.574): the
 * slug of the space they are trying, or "". Read once at start, because
 * the practice document's key depends on it.
 */
export function tryingSpace(): string {
  const me: any = loadAccount();
  if (!me || !me.admin || typeof window === "undefined") return "";
  const mine = orgsOf(me);
  const here = slugHere();
  if (!here || !mine.length) return "";
  return mine.some((o) => o && o.slug === here) ? "" : here;
}

/* Everything kept on the device while trying a space (0.574) ends in this,
   so leaving it can drop the lot. */
export const trialSuffix = (slug: string) => (slug ? `:trying:${slug}` : "");

/** Drop what trying `slug` kept on the device; every trial when "". */
export function dropTrial(slug = "") {
  try {
    const gone: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (slug ? k.endsWith(trialSuffix(slug)) : k.includes(":trying:")) gone.push(k);
    }
    for (const k of gone) localStorage.removeItem(k);
  } catch (e) {
    /* private browsing: nothing kept to drop */
  }
}

export function saveAccount(account: (User & { key: string }) | null) {
  try {
    localStorage.setItem(KEY_STORE, JSON.stringify(account));
  } catch (e) {
    /* private browsing — the account lasts for the session only */
  }
  accountNow = account;
  setKey(account && account.key);
}

export function clearAccount() {
  try {
    localStorage.removeItem(KEY_STORE);
  } catch (e) {
    /* nothing stored */
  }
  accountNow = null;
  setKey("");
}

/* A request that never answers is worse than one that fails: the screen sits
   on "Working…" with its buttons greyed out until the app is reloaded. Give
   every call a deadline and treat passing it the same as being offline. */
const CALL_TIMEOUT_MS = 20000;
/* A text's song is megabytes (0.843), on a phone's connection: sending or
   fetching one, and a backup chunk that may hold one, get three minutes
   rather than twenty seconds. */
const SLOW_CALL_TIMEOUT_MS = 180000;

/* The ETag each list last came with, per address, key and space (0.580,
   audit finding 17). Sent back as If-None-Match; a 304 means nothing moved
   and the call answers `{ unchanged: true }` instead of the list. Only in
   memory: a reload asks for everything once. */
const ETAGS = new Map<string, string>();
/** For tests: forget every remembered ETag. */
export const forgetEtags = () => ETAGS.clear();

/**
 * One request to the endpoint.
 *
 * `key` overrides the held sign-in key — passing "" makes the call
 * deliberately anonymous, which signing up needs and nothing else does.
 *
 * The answer is `any` on purpose. Every action returns a different shape
 * and the wrappers below say which; describing them all here would be one
 * union nobody could read, and each caller already knows what it asked
 * for.
 */
async function call(
  action: string,
  { body, params, key, org, slow }: { body?: unknown; params?: Record<string, string>; key?: string; org?: string; slow?: boolean } = {},
): Promise<any> {
  const url = new URL(ENDPOINT, window.location.origin);
  url.searchParams.set("action", action);
  for (const [k, v] of Object.entries(params || {})) url.searchParams.set(k, v);

  const headers: Record<string, string> = { "content-type": "application/json" };
  const use = key !== undefined ? key : currentKey;
  if (use) headers["x-key"] = use;
  /* One call can name its own space: Super admin acting on someone
     elsewhere (0.547). */
  let space = org || "";
  /* An anonymous call (key "") is sign-up or the address lookup itself,
     which cannot wait for the lookup (0.582). */
  if (!space && key !== "") {
    const known = actingSpace();
    space = known === null ? await awaitSpace() : known;
  }
  if (space) headers["x-org"] = space;
  const tagAt = body ? "" : `${url.toString()}|${use || ""}|${headers["x-org"] || ""}`;
  const tag = tagAt ? ETAGS.get(tagAt) : undefined;
  if (tag) headers["if-none-match"] = tag;

  const abort = new AbortController();
  const deadline = setTimeout(() => abort.abort(), slow ? SLOW_CALL_TIMEOUT_MS : CALL_TIMEOUT_MS);
  let res;
  try {
    res = await fetch(url.toString(), {
      method: body ? "POST" : "GET",
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal: abort.signal,
    });
  } catch (e) {
    noteError(`${action}: no connection`);
    throw new Error("offline");
  } finally {
    clearTimeout(deadline);
  }

  /* Read the body as text and parse it here rather than calling res.json()
     directly. A failure that never reached the function — a missing
     redirect serving index.html, a platform error page — has a body that
     isn't JSON, and res.json() throwing on it would lose the status code
     along with every clue about what actually happened. */
  if (res.status === 304 && tag) {
    noteReached();
    return { unchanged: true };
  }
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch (e) {
    data = null;
  }
  if (data === null || typeof data !== "object") {
    const code = res.ok ? "bad-response" : `http-${res.status}`;
    noteError(`${action}: ${code}`);
    throw new Error(code);
  }
  /* An answer in the app's own words, refusal or not: the connection is
     there, and anything waiting for it can go (0.669). */
  noteReached();
  /* With the whole answer attached: some errors say more than their code —
     "other-space" names the space the key belongs to (0.543). */
  if (!res.ok) {
    /* Kept for a report to tell (0.838): the action and the app's own
       code for what went wrong. */
    noteError(`${action}: ${data.error || `http-${res.status}`}`);
    throw Object.assign(new Error(data.error || `http-${res.status}`), { data });
  }
  const etag = tagAt && res.headers && res.headers.get ? res.headers.get("etag") : null;
  if (tagAt) {
    if (etag) ETAGS.set(tagAt, etag);
    else ETAGS.delete(tagAt);
  }
  /* Material written under a language's old id, by a device still on an
     older build, reads as the language it is now. See lang-ids.ts. */
  return renameLangIds(data);
}

/* ---- accounts ---- */
/* With an invite or course code, which decides the space; `org` is the
   space whose address is open, so a code from elsewhere is caught (0.543). */
export const signUp = (displayName: string, code?: string, org?: string) =>
  call("signup", { body: { displayName, code: code || "", org: org || "" }, key: "" });
/* ---- email (0.933) ---- */
/** Which ways in the site offers: whether it can send email, and whether a teacher may open a space. */
export const doors = (): Promise<{ email: boolean; signup: boolean }> => call("doors", { key: "" });
export const emailCode = (email: string): Promise<{ ticket: string }> => call("email-code", { body: { email }, key: "" });
export const emailSignIn = (email: string, ticket: string, code: string): Promise<{ key: string }> =>
  call("email-signin", { body: { email, ticket, code }, key: "" });
export const signUpSpace = (given: { displayName: string; email: string; language: string; spaceName: string; courseTitle: string; agreed: boolean }): Promise<{ key: string; ticket: string }> =>
  call("signup-space", { body: given, key: "" });
/* `key` is given while signing up, before the device holds the account. */
export const setEmail = (email: string, key?: string): Promise<{ ticket: string }> => call("email-set", { body: { email }, key });
export const confirmEmail = (email: string, ticket: string, code: string, key?: string) =>
  call("email-confirm", { body: { email, ticket, code }, key });
/* The card made on the homepage, put in the space just opened (0.939),
   before the device holds the account: hence the key. */
export const firstCard = async (key: string, title: string, lang: LangId, card: Partial<Card>, clip?: { hash: string; data: string }) => {
  const course = (await call("my-courses", { key })).courses.find((c: { teaching?: boolean }) => c.teaching);
  const module = (await call("create-deck", { key, body: { title, description: "", lang } })).deck;
  await call("attach-deck", { key, body: { deckId: module.id, courseId: course.id } });
  if (clip) await call("put-clip", { key, body: clip });
  await call("save-card", { key, body: { card, decks: [module.id], publish: true } });
};
/* Permission for students under 16, said once for a space (0.934). */
export const agesAgreed = () => call("ages-agreed", { body: {} });
export const dailyCounts = (): Promise<{ counts: Record<string, { accounts?: number; spaces?: number; practised?: number }> }> => call("admin-counts");
/* How teachers use the app, by name, and students as figures (0.949). */
export interface TeacherUse {
  handle: string; name: string; languages: LangId[]; courses: number; modules: number;
  cards: number; students: number; days: number; bytes: number;
}
export interface Usage {
  /** How many days there has been something to count, thirty at most. */
  span: number;
  teachers: TeacherUse[];
  languages: Record<LangId, number>;
  students: { n: number; languages: Record<LangId, number>; days: number };
}
export const usage = (): Promise<{ usage: Usage; months: Record<string, { teachers: number; students: number; cards: number }> }> =>
  call("admin-usage", { slow: true });
/** Somebody on a course of a space they have no place in. */
export interface Stray {
  handle: string; name: string; why: "not-in" | "made-outside"; teaches: boolean;
  courseId: string; course: string; space: string; home: string; by: string;
}
export const strays = (): Promise<{ strays: Stray[] }> => call("admin-strays", { slow: true });
export const strayOff = (courseId: string, handle: string) => call("admin-stray-off", { body: { courseId, handle } });
/** A code to the address the account has, which it takes to leave it (0.958); and that code, typed. */
export const askOldEmail = (): Promise<{ ticket: string }> => call("email-old", { body: {} });
export const oldEmailSaid = (ticket: string, code: string) => call("email-old", { body: { ticket, code } });
export const removeEmail = () => call("email-remove", { body: {} });

/* `org` is the space to land in, when the account may use it: the address
   open, or the one last used on this device. `code` lets an account with
   no space it may use get back in with the invitation it followed
   (memberships). */
export const whoAmI = (key: string, org?: string, code?: string, viaLink = false) =>
  call("whoami", { key, params: { ...(org ? { org } : {}), ...(code ? { code } : {}), ...(viaLink ? { via: "link" } : {}) } });

/* The space last used on this device, for landing there at the plain
   address (memberships, 2a). Per device, like the theme. */
const LAST_SPACE = "arabic-trainer:last-space";
export function rememberSpace(id?: string | null) {
  try {
    if (id) localStorage.setItem(LAST_SPACE, id);
  } catch (e) {
    /* private browsing: the plain address lands in the first space */
  }
}
export function lastSpace(): string {
  try {
    return localStorage.getItem(LAST_SPACE) || "";
  } catch (e) {
    return "";
  }
}
/** What a space's address shows before anyone signs in. */
export const orgInfo = (slug: string): Promise<
  { ok: true; org?: OrgCard & { logoData: string; closed: boolean }; moved?: string }
> => call("org-info", { params: { slug }, key: "" });
export const rename = (displayName: string) => call("rename", { body: { displayName } });
/* "Some learning just happened." The server keeps the moment and nothing
   else — what was practiced and how it went are in the device's own
   document, which never passes through here. */
export const practiced = (orgs?: string[]) => call("practiced", { body: orgs ? { orgs } : {} });
/* ---- the practice reminder (0.882) ---- */
export const reminder = (): Promise<{
  publicKey: string;
  reminder: { days: number[]; time: string; after: string; endpoint: string } | null;
}> => call("reminder");
export const reminderSave = (r: { days: number[]; time: string; after: string; tz: string; endpoint: string }) =>
  call("reminder-save", { body: r });
export const reminderMove = (r: { was: string; endpoint: string; tz: string }) => call("reminder-move", { body: r });
export const reminderDrop = () => call("reminder-drop", { body: {} });
export const claimAdmin = (adminKey: string) => call("claim-admin", { body: { adminKey } });

/* ---- flags ----
   "Something about this question is wrong." Sent by whoever hit it, read in
   Admin → Flags by whoever can fix it. The report carries a copy of the
   question rather than a pointer to the card, so it still says something
   after the card has been edited or withdrawn. */
/**
 * `language` is the id — "ar-PS" — and not the language pack that has one.
 * Passing the pack is the mistake this signature exists to refuse: it read
 * perfectly well at the call site, was accepted here, and arrived at the
 * server as "[object Object]".
 */
export type FlagReport = Pick<
  Flag,
  | "kind"
  | "note"
  | "cardId"
  | "exercise"
  | "subId"
  | "prompt"
  | "meaning"
  /* What the question did to them, where the card came from, and which
     build they were on. All optional: a report queued offline by an older
     build arrives without them, and it is still a report. */
  | "courseId"
  | "deckId"
  | "answer"
  | "verdict"
  | "expected"
  | "release"
  | "sentence"
  | "shown"
  | "phrase"
  | "options"
  | "nouns"
> & {
  language: LangId;
  /* Screenshots as the data URLs the phone shrank them to (0.838). */
  shots?: string[];
  details?: ReportDetails;
};

export const reportFlag = (flag: FlagReport): Promise<{ ok: true; id: string }> =>
  /* My space is no course and its decks are private (0.545): a report from
     there names the card alone. */
  call("report-flag", {
    body: (flag as any).courseId === "my-space" ? { ...flag, courseId: "", deckId: "" } : flag,
  });

/* ---- courses ---- */
export const myCourses = () => call("my-courses");
export const createCourse = (title: string, language: LangId, description?: string) =>
  call("create-course", { body: { title, language, description } });
export const assignStudent = (courseId: string, handle: string) =>
  call("assign-student", { body: { courseId, handle } });
export const assignTeacher = (courseId: string, handle: string) =>
  call("assign-teacher", { body: { courseId, handle } });
export const removeMember = (courseId: string, handle: string, role: "teacher" | "student") =>
  call("remove-member", { body: { courseId, handle, role } });
export const joinCourse = (code: string) => call("join-course", { body: { code } });
/* A course's switches (0.627) — see course-practice.ts. Written whole. */
export const setCoursePractice = (courseId: string, practice: { mode: string; off: string[] }) =>
  call("set-course-practice", { body: { courseId, practice } });
/* A space's invitation, followed while signed in: adds the space to this
   account (memberships). */
export const joinSpace = (code: string) => call("join-space", { body: { code } });
export const courseModules = (courseId: string) => call("course-decks", { params: { course: courseId } });
/* Everything a student holds in one request. Pass the version from the last
   answer and the server replies { unchanged: true } when nothing moved. */
export const myMaterial = (version?: string) =>
  call("my-material", { params: version ? { version } : {} });

/* ---- decks and cards ---- */
export const myModules = () => call("my-decks");
export const createModule = (title: string, description: string, lang: LangId, personal = false) =>
  call("create-deck", { body: { title, description, lang, ...(personal ? { personal: true } : {}) } });
/* ---- My space (0.545) ---- */
export const setModulePractise = (moduleId: string, practise: boolean) =>
  call("set-deck-practise", { body: { deckId: moduleId, practise } });
export const copyToSpace = (moduleId: string, move = false, courses: string[] = []): Promise<{ ok: true; deck: any }> =>
  call("copy-to-space", { body: { deckId: moduleId, move, courses } });
export const cardToSpace = (cardId: string, moduleId: string, move = false) =>
  call("card-to-space", { body: { cardId, deckId: moduleId, move } });
export const renameModule = (moduleId: string, title: string) => call("rename-deck", { body: { deckId: moduleId, title } });
export const deleteModule = (moduleId: string) => call("delete-deck", { body: { deckId: moduleId } });
/* A locked deck keeps the cards it has: nothing added, nothing taken out. */
/* The students who have a module, each with their own sign-in code for a
   link to it (0.848). Held on the screen only: it carries sign-in codes. */
export const moduleShare = (moduleId: string) => call("module-share", { body: { moduleId } });
export const lockModule = (moduleId: string, locked: boolean) => call("lock-deck", { body: { deckId: moduleId, locked } });
/* Which parts of the teacher's numbers a deck holds, by range id; the
   whole list each time. */
export const setModuleParts = (moduleId: string, parts: string[]) =>
  call("set-deck-parts", { body: { deckId: moduleId, parts } });
/* Whether a deck is a personal set, and how: the whole set each time, or
   null for an ordinary deck again (0.629). See src/sets.ts. */
export const saveSet = (moduleId: string, set: SetConfig | null) => call("save-set", { body: { deckId: moduleId, set } });
export const myCards = () => call("my-cards");
/* Word sets shared with a space, and whose a course uses (0.696). A
   course uses one teacher's set of each kind: the one chosen on it, or the
   earliest written of those reaching it — see wordSetPick on the server. */
export type WordSetKind = "numbers" | "pronouns" | "endings";
export type SharedPronouns = { owner: string; name: string; lang: string; cards: Card[] };
export type SharedNumbers = { owner: string; name: string; lang: string; numbers: unknown; times: unknown };
/** The school's set of each kind, by language (0.713): the owner's handle. */
export type SchoolSets = { numbers: Record<string, string>; pronouns: Record<string, string>; endings?: Record<string, string> };
export const spaceWordSets = (): Promise<{ ok: true; pronouns: SharedPronouns[]; endings?: SharedPronouns[]; numbers: SharedNumbers[]; school?: SchoolSets }> =>
  call("space-word-sets");
/* A teacher's own set into the space's Material: pronouns as a copy, which
   sharing again brings up to date; numbers by marking them shared. */
/* A space's feminine plurals (0.851): any teacher of it, from Pronouns. */
export const setSpaceColumns = (lang: LangId, columns: string[]): Promise<{ ok: true; lang: string; columns: string[] }> =>
  call("set-space-columns", { body: { lang, columns } });
/** One change to who speaks here and with which accent (0.912). */
export const setVoices = (lang: string, change: VoiceChange): Promise<{ ok: true; voices: SpaceVoices }> =>
  call("set-voices", { body: { lang, change } });
/** One recording onto the word it is of, and nothing else of the card
    touched or published (0.913): see record-on.ts. */
export const recordCard = (cardId: string, slot: SlotAt, take: Take): Promise<{ ok: true; card: Card; also?: Card[] }> =>
  call("record-card", { body: { cardId, slot, take } });
/* ---- a link to record through, with no account (0.914) ---- */
export interface WaitingTake { id: string; hash: string; who: string; at: number; cardId: string; ar: string; en: string }
export interface RecordLink {
  token: string; deckId: string; title: string; lang: LangId; all: boolean; open: boolean; created: number; until: number;
  waiting: WaitingTake[];
}
export const recordLinks = (): Promise<{ ok: true; links: RecordLink[] }> => call("record-links", { body: {} });
export const newRecordLink = (deckId: string, all: boolean): Promise<{ ok: true; token: string; links: RecordLink[] }> =>
  call("record-link-new", { body: { deckId, all } });
export const closeRecordLink = (token: string): Promise<{ ok: true; links: RecordLink[] }> => call("record-link-close", { body: { token } });
export const linkTake = (token: string, id: string): Promise<{ ok: true; data: string }> => call("record-link-take", { body: { token, id } });
export const decideTakes = (token: string, ids: string[], keep: boolean): Promise<{ ok: true; cards: Card[]; failed: string; links: RecordLink[] }> =>
  call("record-link-decide", { body: { token, ids, keep }, slow: true });
/* The two whoever holds a link may ask, signed in or not. */
export interface GuestWords { title: string; lang: LangId; space: string; by: string; words: { key: string; ar: string; en: string; lat: string }[] }
export const guestWords = (token: string): Promise<GuestWords> => call("guest-words", { key: "", body: { token } });
export const guestTake = (token: string, word: string, take: { hash: string; data: string; who: string }): Promise<{ ok: true }> =>
  call("guest-take", { key: "", body: { token, word, ...take } });
export const shareWordSet = (kind: WordSetKind, lang: LangId): Promise<{ ok: true; made?: number; updated?: number }> =>
  call("share-word-set", { body: { kind, lang } });
/* The server calls this field "decks"; sending anything else means the
   card saves but never lands in a deck. */
/**
 * How a save is made, beside the card — see save-card. `touched` names the
 * fields that changed, and only those are written; `into: "changes"` sends
 * the card editor's saves to a published card's unpublished changes;
 * `walk` is a rename or a tag taken off the collection, applied by the
 * server to both of a card's versions; `status` is the one the save asks
 * for — Draft for a card made on the card screen, Ready for review for an
 * import — on the card, or on a published card's changes.
 */
export type SaveExtra = {
  touched?: string[];
  into?: "changes";
  walk?: { renames?: { from: string; to: string }[]; drops?: string[] };
  status?: "draft" | "review";
  /** A new card made in My space (0.545). */
  personal?: boolean;
  /** The decks the screen believed the card was in before this change
      (0.580): the server then applies only what was added and removed. */
  decksWere?: string[];
  /* Save and publish: what this save writes goes out to students too. */
  publish?: boolean;
  /** A new pronoun written into another teacher's shared set (0.696), which stays theirs. */
  forOwner?: string;
};
/* `org` is the space the save was made in, for one queued offline and sent
   from wherever the app is by then (0.580). */
export const saveCard = (card: Partial<Card>, modules: string[], extra: SaveExtra = {}, org?: string) =>
  call("save-card", { body: { card, decks: modules, ...extra }, ...(org ? { org } : {}) });
/* A card's status, or its unpublished changes' — see card-status. */
export const cardStatus = (
  cardId: string,
  to: "draft" | "review" | "published" | "discard" | "unpublish",
): Promise<{ ok: true; card: Card }> => call("card-status", { body: { cardId, to } });
/* A teacher's say on the sentences a card makes: fingerprints approved,
   struck, or forgotten — see review.ts and review-card on the server. */
export const reviewCard = (
  cardId: string,
  change: { ok?: string[]; no?: string[]; clear?: string[] },
): Promise<{ ok: true; card: Card }> => call("review-card", { body: { cardId, ...change } });
/* The reports learners sent about cards this teacher can change, with the
   cards; and a report dealt with. */
export const myReports = (): Promise<{ ok: true; flags: Flag[]; cards: Card[] }> => call("my-reports");
export const dismissReports = (flagIds: string[]): Promise<{ ok: true; deleted: number }> =>
  call("dismiss-reports", { body: { flagIds } });
export const deleteCard = (cardId: string) => call("delete-card", { body: { cardId } });
export const deleteCards = (cardIds: string[]) => call("delete-cards", { body: { cardIds } });
export const moduleCards = (moduleId: string) => call("deck-cards", { params: { deck: moduleId } });
export const attachModule = (moduleId: string, courseId: string) =>
  call("attach-deck", { body: { deckId: moduleId, courseId } });
export const detachModule = (moduleId: string, courseId: string) =>
  call("detach-deck", { body: { deckId: moduleId, courseId } });

/* ---- a course's path (0.616): units, in order, per course ---- */
export const createUnit = (courseId: string, title: string) =>
  call("create-unit", { body: { courseId, title } });
/** The whole unit order at once, from Move units' Apply (0.750). */
export const orderUnits = (courseId: string, order: string[]) =>
  call("order-units", { body: { courseId, order } });
/** Refused with "unit-empty" for a unit with nothing in it (0.740: the only rule left). */
export const publishUnit = (courseId: string, moduleId: string) =>
  call("publish-unit", { body: { courseId, deckId: moduleId } });
export const openUnit = (courseId: string, moduleId: string, open: boolean) =>
  call("open-unit", { body: { courseId, deckId: moduleId, open } });

/* ---- clips ---- */
/* ---- a language's numbers, and its clock ----

   One document per teacher per language, in no deck, delivered with every
   course of its language. Whole-document last-write-wins: a lexicon is one
   thing a person edits in one sitting, and merging two of them field by
   field would make a lexicon neither of them wrote. A save that would go
   backwards is refused rather than silently winning, and the answer
   carries the document that is there — see `stale-system` in explain. */
export const mySystems = (): Promise<{ ok: true; systems: any[]; signed?: Record<string, number | null> }> =>
  call("my-systems");
/* `owner` saves a set another teacher shared with the space (0.696). */
export const saveSystem = (
  kind: "numbers" | "times",
  system: unknown,
  owner?: string,
): Promise<{ ok: true; system: any }> => call("save-system", { body: { kind, system, ...(owner ? { owner } : {}) } });
export const deleteSystem = (kind: "numbers" | "times", languageId: LangId) =>
  call("delete-system", { body: { kind, languageId } });

export const putClip = (hash: string, data: string) => call("put-clip", { body: { hash, data } });
/* A recording added offline and not sent yet is answered from this
   device (0.659): see held-media.ts. */
/* A text's song (0.843), sent as a recording is but named as a song, so the
   server takes it at its larger size. Never held on the device to send
   later: adding one needs a connection. */
export const putSong = (hash: string, data: string) => call("put-clip", { body: { hash, data, song: true }, slow: true });
export const getClip = async (hash: string, slow = false): Promise<{ ok: true; hash: string; data: string }> => {
  const held = await heldData(hash);
  return held ? { ok: true, hash, data: held } : call("clip", { params: { hash }, slow });
};

/* A card's pictures, stored and fetched the way its recordings are. */
export const putImage = (hash: string, data: string) => call("put-image", { body: { hash, data } });
/* How big these recordings and pictures are on the server, by hash — for
   saying how much a download will take. Hashes it does not hold are left
   out. */
export const mediaSizes = (clips: string[], images: string[]): Promise<{
  ok: true;
  clips: Record<string, number>;
  images: Record<string, number>;
}> => call("media-sizes", { body: { clips, images } });
/* The same for a picture added offline (0.659). */
export const getImage = async (hash: string): Promise<{ ok: true; hash: string; data: string }> => {
  const held = await heldData(hash);
  return held ? { ok: true, hash, data: held } : call("image", { params: { hash } });
};

/** Send one picture or recording to the server. */
export const putMedia = (kind: HeldKind, hash: string, data: string) =>
  kind === "image" ? putImage(hash, data) : putClip(hash, data);

/**
 * Send a picture or recording, or keep it on this device until it can go
 * (0.659). Offline, the card editor adds it all the same and it goes up
 * before the card that names it; `kept` says which happened. Throws
 * "media-full" when there was nowhere to keep it, and whatever the server
 * said when it refused.
 */
export async function putOrHold(kind: HeldKind, hash: string, data: string): Promise<{ kept: boolean }> {
  try {
    await putMedia(kind, hash, data);
    return { kept: false };
  } catch (e) {
    /* No connection, by the app's one rule (0.669). */
    if (!noConnection(e)) throw e;
    if (!(await holdMedia(kind, hash, data))) throw new Error("media-full");
    return { kept: true };
  }
}

export const deleteAccount = () => call("delete-account", { body: {} });

/* A teacher's export: the plan for what they asked for, then its records
   chunk by chunk, the way a backup is fetched. */
export const exportPlan = (cardIds: string[], moduleIds: string[], media: boolean) =>
  call("export-plan", { body: { cardIds, deckIds: moduleIds, media } });
export const exportChunk = (keys: string[]) => call("export-chunk", { body: { keys }, slow: true });

/* ---- admin ---- */
export const adminOverview = () => call("admin-overview");
/* ---- spaces, the App admin's (0.543) ---- */
export interface OrgRow extends OrgCard {
  formerSlugs: string[];
  admins: string[];
  inviteCode: string;
  created: number;
  archived?: number;
  /** What it may store, in bytes (0.932); 0 for no limit. */
  limit?: number;
  /** One of the first 100 teachers' spaces, promised free forever (0.950). */
  first?: boolean;
  people: { handle: string; displayName: string }[];
}
export const adminOrgs = (): Promise<{ ok: true; orgs: OrgRow[]; firstOver?: boolean }> => call("admin-orgs");
/* `selfAdmin` (0.552): the App admin is the new space's admin, and no
   account or key is made; `adminName` is then ignored and `key` is empty. */
export const createOrg = (name: string, slug: string, adminName: string, logo = "", colour = "", selfAdmin = false):
  Promise<{ ok: true; org: OrgRow; admin: User; key: string }> =>
  call("admin-create-org", { body: { name, slug, adminName, logo, colour, selfAdmin } });
export const updateOrg = (id: string, change: { name?: string; slug?: string; logo?: string; colour?: string; sets?: boolean; improve?: boolean; limitMb?: number }): Promise<{ ok: true; org: OrgCard }> =>
  call("admin-update-org", { body: { id, ...change } });
export const orgAdmins = (id: string, change: { add?: string; remove?: string }) =>
  call("admin-org-admins", { body: { id, ...change } });
export const archiveOrg = (id: string, archived: boolean) =>
  call(archived ? "admin-archive-org" : "admin-reopen-org", { body: { id } });
export const deleteOrg = (id: string, confirm: string) => call("admin-delete-org", { body: { id, confirm } });
/* ---- a space's export and storage (0.546) ---- */
export interface OrgUsage {
  people: number; courses: number; decks: number; cards: number;
  recordings: number; pictures: number; bytes: number;
}
export const exportOrgManifest = (id: string) => call("admin-export-org-manifest", { body: { id } });
export const orgUsage = (id: string): Promise<{ ok: true; usage: OrgUsage }> => call("admin-org-usage", { body: { id } });
/* How full the space is (0.932), in bytes of the files themselves. */
export interface SpaceStorage {
  limit: number; used: number;
  by: { songs: number; recordings: number; pictures: number; waiting: number; cards: number; offered: number };
}
export const spaceStorage = (org?: string): Promise<{ ok: true; storage: SpaceStorage }> => call("space-storage", { org });
/* ---- running a space (0.544) ---- */
export const newInvite = (): Promise<{ ok: true; inviteCode: string }> => call("admin-new-invite", { body: {} });
export const suspendUser = (handle: string, org?: string) => call("admin-suspend-user", { body: { handle }, org });
export const reactivateUser = (handle: string, org?: string) => call("admin-reactivate-user", { body: { handle }, org });
/* Off a space's list, under its Former members (0.578): their account and
   other spaces stay. */
export const removeFromSpace = (handle: string, org?: string) => call("admin-remove-member", { body: { handle }, org });
/* Across the whole app, the super admin's alone (0.578). */
export const suspendApp = (handle: string) => call("admin-suspend-app", { body: { handle } });
export const liftApp = (handle: string) => call("admin-lift-app", { body: { handle } });
/* ---- Super admin (0.547) ---- */
export type SuperOrg = { id: string; name: string; slug: string; admins: string[]; archived: boolean };
export const everyone = (): Promise<{ ok: true; orgs: SuperOrg[]; people: (User & { org: string; orgs?: string[]; suspendedIn?: Record<string, unknown> })[] }> =>
  call("admin-everyone");
export const allReports = (): Promise<{ ok: true; orgs: SuperOrg[]; flags: (Flag & { org: string })[]; feedback?: Feedback[] }> =>
  call("admin-all-reports");
/* Feedback about the app (0.552): anyone signed in sends it; the App admin
   alone reads and dismisses it. */
export interface FeedbackSent {
  kind: Feedback["kind"];
  note: string;
  screen: string;
  release?: string;
  /* What the app knows about where they were (0.646); the server adds
     their role and courses itself. */
  context?: {
    courseId?: string;
    deckId?: string;
    cardId?: string;
    exercise?: string;
    language?: string;
    question?: string;
    langsOff?: string[];
    screenSize?: string;
    installed?: boolean;
    online?: boolean;
    locale?: string;
  };
  shots?: string[];
  details?: ReportDetails;
}
export const sendFeedback = (f: FeedbackSent): Promise<{ ok: true; id: string }> =>
  call("send-feedback", { body: f });
/* One screenshot of a report or of feedback (0.838), for whoever may read it. */
export const reportShot = (of: "flag" | "feedback", id: string, n: number): Promise<{ ok: true; data: string }> =>
  call("report-shot", { params: { of, id, n: String(n) } });
export const deleteFeedback = (ids: string[]) => call("admin-delete-feedback", { body: { ids } });
/* Deleting a former member for good (0.552): their account if it is still
   there, their decks and cards, and their entry on Former members. */
export const purgeFormer = (handle: string) => call("admin-purge-former", { body: { handle } });
export const deleteFlagsIn = (flagIds: string[], org: string) =>
  call("admin-delete-flags", { body: { flagIds }, org });
export const handOver = (from: string, to: string) => call("admin-hand-over", { body: { from, to } });
export const removeFormer = (handle: string) => call("admin-remove-former", { body: { handle } });
export const keySaved = () => call("key-saved", { body: {} });
/* Which space to leave, when the account is in several. */
export const leaveSpace = (org?: string) => call("leave-space", { body: {}, org });
export const backupManifest = () => call("admin-backup-manifest");
/* The copy off the server, every night (0.774): whether it is set up, the
   last attempt and the last that worked. */
export type NightlyRun = { ok: boolean; at: number; key?: string; files?: number; size?: number; unread?: string[]; error?: string };
export const nightlyStatus = (): Promise<{ nightly: { setUp: boolean; missing: string[]; keep: number; last: NightlyRun | null; lastOk: NightlyRun | null } }> =>
  call("admin-nightly-status");
export const backupChunk = (keys: string[]) => call("admin-backup-chunk", { body: { keys }, slow: true });
/* A restore (0.583; docs/PLAN-space-backup.md): the owner's choices travel
   with every request, and the server decides each record from the site. */
export interface RestoreOptions {
  scope: { kind: "site" } | { kind: "space"; space: string };
  fileOrgs: string[];
  created: Record<string, number>;
  bringBack: string[];
  keepSpaceCard: boolean;
  newSlugs: Record<string, string>;
}
export interface RestoreAnswer {
  ok: true;
  written: number;
  merged: number;
  skipped: { key: string; why: string }[];
  skippedMore: number;
}
export const restoreChunk = (records: Record<string, unknown>, options?: RestoreOptions): Promise<RestoreAnswer> =>
  call("admin-restore-chunk", { body: { records, options }, slow: true });
export type PreviewPerson = { handle: string; displayName: string; at?: number; orgs?: string[] };
export interface RestorePreview {
  ok: true;
  people: { kept: PreviewPerson[]; notMember: PreviewPerson[]; deleted: PreviewPerson[]; recreate: PreviewPerson[]; otherPerson: PreviewPerson[] };
  rosters: { course: string; title: string; dropped: string[] }[];
  spaces: { id: string; name: string; slug: string; exists: boolean; slugTaken: boolean; takenBy: string; newSlugProblem: string }[];
  material: Record<"cards" | "decks" | "courses" | "flags", { add: number; have: number }>;
  blockers: string[];
}
export const restorePreview = (body: Record<string, unknown>): Promise<RestorePreview> =>
  call("admin-restore-preview", { body });

/* Clearing what a backup would have held. Carries the deploy's admin key as
   well as the signed-in administrator: this is the one call that removes
   things wholesale, and being signed in as an administrator is a thing a
   borrowed phone is. */
export const clearData = (adminKey: string, parts: string[]) => call("admin-clear", { body: { adminKey, parts } });

/* `roles` is a list because someone can teach a course and study it, and
   asking for both when the person is made saves going back to add the
   second by hand. */
export const createUser = (displayName: string, courseId: string, roles: ("teacher" | "student")[]): Promise<any> =>
  call("admin-create-user", { body: { displayName, courseId, roles } });
export const reissueKey = (handle: string, org?: string) => call("admin-reissue-key", { body: { handle }, org });
/* Super admin: an existing person into a space, with no new key. */
export const addMember = (handle: string, org: string): Promise<{ ok: true; orgs: string[] }> =>
  call("admin-add-member", { body: { handle, org } });
export const deleteUser = (handle: string, org?: string) => call("admin-delete-user", { body: { handle }, org });
export const newCourseCode = (courseId: string, which: "teacher" | "student") =>
  call("admin-new-code", { body: { courseId, which } });
export const deleteCourse = (courseId: string) => call("admin-delete-course", { body: { courseId } });
export const renameCourse = (courseId: string, title: string) =>
  call("admin-rename-course", { body: { courseId, title } });
export const setCourseLanguage = (courseId: string, language: LangId) =>
  call("admin-course-language", { body: { courseId, language } });
/* Flags are read with the rest of the overview; this is the only thing done
   to them. Dealt with means dealt with — there is nothing to keep. */
export const deleteFlags = (flagIds: string[]): Promise<{ ok: true; deleted: number }> =>
  call("admin-delete-flags", { body: { flagIds } });
/* One card, fetched when a report about it is opened. Admin lists decks
   rather than cards, so it holds none of them until one is asked for. */
export const adminCard = (cardId: string): Promise<{ ok: true; card: Card }> =>
  call("admin-card", { params: { card: cardId } });

/* Turn a server error into something worth reading. */
export function explain(err: unknown): string {
  /* An Error's message, or whatever was thrown. The narrowing is what the
     old `err && err.message` meant: anything without a message stringifies
     as itself. */
  const m = String(
    (err && typeof err === "object" && "message" in err && err.message) || err
  );
  /* Never the word "server" (0.669): most people do not know what it is.
     No connection — by the app's one rule — is said in the bar at the foot
     of the screen, with Retry; this is the same words, for the rare place
     that shows it some other way. */
  if (noConnection(err)) return "No connection.";
  /* A fault on our side. The code in brackets is for whoever runs the
     site, who can look it up in docs/ERROR-CODES.md. */
  const ours = (code: string) => `Something went wrong on our side. Try again in a moment. (${code})`;
  if (m === "unknown-action") return "The app has just been updated and this part isn't ready yet. Try again in a few minutes.";
  if (m.startsWith("http-")) return ours(m.slice("http-".length));

  return (
    {
      "bad-key": "That sign-in key isn't recognised.",
      "key-only": "Whoever runs a space signs in with their key, not a link. Type your sign-in key instead.",
      "slow-down": "That is a lot of wrong tries. Wait ten minutes, then try again.",
      "bad-email": "That doesn't look like an email address.",
      "bad-mail-code": "That code isn't right, or it is too old. Check it, or send another.",
      "mail-wait": "That is a lot of emails. Wait an hour, then try again.",
      "mail-day": "You have asked for a lot of codes today. Try again tomorrow.",
      "old-email-first": "That took too long. Start again with the code sent to your current email.",
      "mail-failed": "The email couldn't be sent. Try again in a moment.",
      "no-email": "Email isn't switched on here.",
      "email-used": "That email already has an account. Sign in by email instead.",
      "email-needed": "This is how you sign in, so it can be changed but not removed.",
      "confirm-first": "Confirm your email first. It is under You → Settings.",
      "space-unconfirmed": "This space isn't open to students yet. Ask your teacher to confirm their email.",
      "terms-first": "Tick the box to agree to the terms first.",
      "signup-closed": "New spaces can't be opened here yet.",
      "full-today": "A lot of teachers joined today, so no more spaces can be opened. Please come back tomorrow.",
      busy: "The app is very busy. Try again in a moment.",
      "bad-code": "Nothing has that code. Check it with whoever gave it to you.",
      "code-required": "You need a code to join: an invitation link, or a course code from your teacher.",
      "other-space": "That belongs to another space.",
      "trying-space": "You're trying this space, not joining it.",
      /* A save that could not be sent or kept (0.580). */
      "device-full": "This device's storage is full, so the card could not be kept. Free some space and save again.",
      "media-full": "This device's storage is full, so it could not be kept until you're back online. Free some space and try again.",
      "trying-space-save": "You are only trying this space; nothing can be saved here.",
      "suspended-app": "Your account is suspended. Ask the super admin.",
      "suspended-here": "You're suspended in that space. Ask its admin to let you back in.",
      "account-exists": "Only the super admin can delete an account, from Super admin → People.",
      "admin-stays": "The super admin can't leave their first space.",
      "space-closed": "This space is closed.",
      "suspended": "You're not in any space right now. Ask your space's admin, or use an invitation link or a course code.",
      "many-spaces": "This person is in more than one space, so only the super admin can give them a new key.",
      "removed": "You were removed from that space. Ask its admin to let you back in.",
      "no-space": "There's no space at this address.",
      "slug-taken": "That address is taken. Addresses are never reused.",
      "slug-often": "This space's address has changed too many times. Write to us to change it again.",
      "slug-invalid": "An address is 3 to 40 lower-case letters, digits and dashes, starting with a letter, and some words are kept for the app.",
      "not-in-space": "That person isn't in this space.",
      "own-space": "You can't close or delete a space your own account is in.",
      "not-reportable": "That's your own card. You can change it in My space.",
      "personal-deck": "A deck in My space can't go on a course. Copy it to the space first.",
      "personal-set": "A deck in My space can't be a personal set. Copy it to the space first.",
      "personal": "That module is in My space and cannot be shared.",
      "sets-off": "Personal sets aren't switched on in this space.",
      "personal-card": "A card in My space can't go in a module of the space. Copy its deck to the space first.",
      "confirm-name": "Type the space's name exactly to confirm.",
      "admin-only": "Only the administrator can do that.",
      "not-allowed": "That administrator key isn't right.",
      "not-yours": "Only the person who made this, an administrator, or a teacher of a course it is in can change it.",
      "not-teaching": "You aren't teaching that course.",
      "no-deck": "That module no longer exists.",
      "deck-locked": "That module is locked. Unlock it in its settings first.",
      "unit-draft": "This unit isn't published in this course yet",
      "unit-empty": "Add a card first",
      "not-on-path": "That unit is no longer on this course's path.",
      "no-user": "No account with that handle.",
      "no-card": "That card no longer exists.",
      "stale-system":
        "Somebody else saved these numbers after you opened them, so this " +
        "save was not made. Open them again to see what is there now.",
      "not-a-system": "That isn't a number system this app can read.",
      "no-system": "There are no numbers saved for that language yet.",
      "no-language": "Say which language these numbers are for.",
      "no-name": "A name is needed.",
      "accent-exists": "That accent is already in the list.",
      "too-many-accents": "That is as many accents as the app can keep.",
      "link-closed": "This link is closed. Ask whoever sent it for a new one.",
      "link-full": "This link has all the recordings it can hold for now.",
      "word-gone": "That word is no longer on the card, so the recording has nowhere to go.",
      "too-many-people": "That is as many people as the app can keep.",
      "bad-flag": "That isn't a kind of problem this app reports.",
      "note-required": "Say what went wrong and it can be looked into.",
      "name-required": "A name is needed.",
      "bad-reminder": "This browser's reminders can't be used here.",
      "reminder-refused": "Notifications weren't allowed, so there is no reminder. You can allow them in your phone's or browser's settings.",
      "reminder-unready": "This browser couldn't set the reminder up. Close the app, open it again, and try once more.",
      "title-required": "A title is needed.",
      "too-large": "That is too big to store.",
      "space-full": "Your space is full, so this wasn't added. Nothing else is lost. Admin → People shows what takes the room.",
      "other-admins": "Someone else runs this space with you. Ask them, or the super admin, before it can be deleted.",
      "admin-inside": "The super admin is in this space, so ask them to delete it.",
      "bad-song": "That song couldn't be stored. Use an MP3 or M4A file of up to 8 MB.",
      "bad-hash": "That file didn't arrive whole. Try again.",
      "bad-clip": "That recording is too big to store.",
      "bad-image": "This file isn't a picture the app can keep. Use a JPEG, PNG, WebP or GIF.",
      "image-large": "This picture is too large: more than 4,096 dots wide or high. Make it smaller, or take a screenshot of it, then try again.",
      "image-heavy": "This picture's file is too big to keep. Make it smaller, or take a screenshot of it, then try again.",
      "reports-day": "You have sent 50 reports today, the most in one day. Try again tomorrow.",
      "link-no-room": "There is no room left for new recordings. Tell whoever sent you the link.",
      "not-in-course": "You aren't in that course.",
      "no-access": "You don't have access to that.",
      "not-yourself": "Use the danger zone in Settings to close your own account.",
      "use-delete-account": "Delete your own account from Settings instead.",
      "not-found": "That no longer exists.",
      "signup-code-required": "This site needs an invitation code to make an account.",
      "storage-unconfigured": ours("storage"),
      server: ours("error"),
    }[m] || `Something went wrong (${m}). Try again in a moment.`
  );
}
