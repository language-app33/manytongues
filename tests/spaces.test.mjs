/*
 * Spaces (orgs in code): nothing in one can be seen or touched from another.
 *
 * Two spaces are built through the real API — Main, where everything that
 * existed before spaces lives, and B, made with admin-create-org — each
 * with a teacher, a student, a course, a deck and a card. Then every action
 * that names a course, deck, card, person or report is tried from one space
 * against the other, and every list is checked for the other space's
 * records. The last test fails when a new action is added to the server
 * without being placed in this file's table, so a later action cannot
 * arrive without its check. See docs/PLAN-spaces.md, B3 and B7.
 */
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, rm, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createHash } from "node:crypto";

const dir = await mkdtemp(path.join(tmpdir(), "manytongues-spaces-"));
process.env.DATA_DIR = dir;
process.env.ADMIN_KEY = "spaces-admin";
const { createApp } = await import("../server/index.js");
const { getStore } = await import("../server/store.js");

const server = createApp();
await new Promise((resolve) => server.listen(0, "127.0.0.1", () => resolve(undefined)));
const at = /** @type {import("node:net").AddressInfo} */ (server.address());
const origin = `http://127.0.0.1:${at.port}`;
after(async () => {
  await new Promise((resolve) => server.close(() => resolve(undefined)));
  await rm(dir, { recursive: true, force: true });
});

/**
 * @param {string} action
 * @param {{ key?: string, body?: unknown, params?: Record<string, string>, org?: string }} [o]
 */
async function api(action, { key, body, params, org } = {}) {
  const url = new URL(`${origin}/api/courses`);
  url.searchParams.set("action", action);
  for (const [k, v] of Object.entries(params || {})) url.searchParams.set(k, v);
  const headers = /** @type {Record<string, string>} */ ({ "content-type": "application/json" });
  if (key) headers["x-key"] = key;
  if (org) headers["x-org"] = org;
  const res = await fetch(url, {
    method: body === undefined ? "GET" : "POST",
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json() };
}

/** @param {string} name */
async function signup(name) {
  const r = await api("signup", { body: { displayName: name } });
  assert.equal(r.status, 200);
  return { key: r.json.key, handle: r.json.user.handle };
}

const card = (/** @type {string} */ word) => ({
  id: "",
  lang: "ar-PS",
  forms: [{ ar: word, en: word, lat: word }],
});

/* ---------------------------------------------------------------- setup */

const admin = await signup("Owner");
assert.equal((await api("claim-admin", { key: admin.key, body: { adminKey: "spaces-admin" } })).status, 200);

/** Build a space's people and material, acting as the App admin in it. */
async function furnish(/** @type {string | undefined} */ org, /** @type {string} */ tag) {
  const course = (await api("create-course", { key: admin.key, org, body: { title: `Course ${tag}`, language: "ar-PS" } })).json.course;
  const teacher = (await api("admin-create-user", {
    key: admin.key, org, body: { displayName: `Teacher ${tag}`, courseId: course.id, roles: ["teacher"] },
  })).json;
  const student = (await api("admin-create-user", {
    key: admin.key, org, body: { displayName: `Student ${tag}`, courseId: course.id, roles: ["student"] },
  })).json;
  const t = { key: teacher.key, handle: teacher.user.handle };
  const s = { key: student.key, handle: student.user.handle };
  const module = (await api("create-deck", { key: t.key, body: { title: `Deck ${tag}`, description: "", lang: "ar-PS" } })).json.deck;
  assert.equal((await api("attach-deck", { key: t.key, body: { deckId: module.id, courseId: course.id } })).status, 200);
  const saved = await api("save-card", { key: t.key, body: { card: card(`word-${tag}`), decks: [module.id] } });
  assert.equal(saved.status, 200, JSON.stringify(saved.json));
  const flag = await api("report-flag", {
    key: s.key, body: { kind: "other", note: "x", cardId: saved.json.card.id, deckId: module.id, courseId: course.id },
  });
  return { course, teacher: t, student: s, deck: module, card: saved.json.card, flagId: flag.json.id };
}

const made = await api("admin-create-org", {
  key: admin.key, body: { name: "Lingua", slug: "lingua", adminName: "Rana" },
});
assert.equal(made.status, 200, JSON.stringify(made.json));
const B = made.json.org.id;
const bAdmin = { key: made.json.key, handle: made.json.admin.handle };

const main = await furnish(undefined, "main");
const b = await furnish(B, "b");

/* --------------------------------------------------------------- tests */

test("Main exists, and a space is made with its first admin", async () => {
  const store = getStore("arabic-courses");
  const mainOrg = JSON.parse(String(await store.get("org:main", { type: "text" })));
  assert.equal(mainOrg.slug, "main");
  assert.equal(mainOrg.name, "Main");
  assert.equal(made.json.org.slug, "lingua");
  assert.deepEqual(made.json.org.admins, [bAdmin.handle]);
  /* The address is taken for good, and a reserved or malformed one refused. */
  assert.equal((await api("admin-create-org", { key: admin.key, body: { name: "X", slug: "lingua", adminName: "Y" } })).status, 409);
  for (const bad of ["main", "api", "ab", "a--b", "1abc", "my space"]) {
    const r = await api("admin-create-org", { key: admin.key, body: { name: "X", slug: bad, adminName: "Y" } });
    assert.equal(r.status, 400, bad);
  }
  /* Only an App admin may make one. */
  assert.equal((await api("admin-create-org", { key: bAdmin.key, body: { name: "X", slug: "xyz", adminName: "Y" } })).status, 403);
});

test("records made in a space carry it; older ones read as Main", async () => {
  const store = getStore("arabic-courses");
  const read = async (/** @type {string} */ k) => JSON.parse(String(await store.get(k, { type: "text" })));
  assert.equal((await read(`course:${b.course.id}`)).org, B);
  assert.equal((await read(`deck:${b.deck.id}`)).org, B);
  assert.equal((await read(`card:${b.card.id}`)).org, B);
  assert.equal((await read(`user:${b.teacher.handle}`)).org, B);
  assert.equal((await read(`flag:${b.flagId}`)).org, B);
  /* A record written before spaces has no org at all, and is Main's. */
  await store.set("course:legacy", JSON.stringify({
    id: "legacy", title: "Old course", language: "ar-PS", teachers: [], students: [], decks: [],
  }));
  await store.set("index:courses", JSON.stringify(
    JSON.parse(String(await store.get("index:courses", { type: "text" }))).concat(["legacy"])
  ));
  const inMain = (await api("admin-overview", { key: admin.key })).json.courses.map((/** @type {any} */ c) => c.id);
  assert.ok(inMain.includes("legacy"));
  const inB = (await api("admin-overview", { key: admin.key, org: B })).json.courses.map((/** @type {any} */ c) => c.id);
  assert.ok(!inB.includes("legacy"));
});

/** Each probe: [action, a request from Main's teacher aimed at B's records]. */
const crossing = () => /** @type {[string, any][]} */ ([
  ["course-decks", { params: { course: b.course.id } }],
  ["deck-cards", { params: { deck: b.deck.id } }],
  ["course-word-sets", { params: { course: b.course.id } }],
  ["rename-deck", { body: { deckId: b.deck.id, title: "Mine now" } }],
  ["lock-deck", { body: { deckId: b.deck.id, locked: true } }],
  ["set-deck-parts", { body: { deckId: b.deck.id, parts: ["numbers:0-10"] } }],
  ["save-set", { body: { deckId: b.deck.id, set: { lists: [] } } }],
  ["set-course-word-set", { body: { courseId: b.course.id, kind: "numbers", from: main.teacher.handle } }],
  ["delete-deck", { body: { deckId: b.deck.id } }],
  ["attach-deck", { body: { deckId: b.deck.id, courseId: main.course.id } }],
  ["detach-deck", { body: { deckId: b.deck.id, courseId: b.course.id } }],
  ["set-course-practice", { body: { courseId: b.course.id, practice: { mode: "none", off: [] } } }],
  ["save-card", { body: { card: { ...b.card, forms: [{ ar: "x", en: "x", lat: "x" }] }, decks: [] } }],
  ["card-status", { body: { cardId: b.card.id, to: "draft" } }],
  ["review-card", { body: { cardId: b.card.id, ok: [] } }],
  ["delete-card", { body: { cardId: b.card.id } }],
  ["join-course", { body: { code: "" } }],
]);

test("a teacher in Main can't reach anything of B's", async () => {
  for (const [action, req] of crossing()) {
    const r = /** @type {any} */ (req);
    /* A real course code from another space joins it (memberships), which
       the block below tests; here, a code that names nothing. */
    const res = await api(action, { key: main.teacher.key, ...r });
    assert.ok(res.status >= 400, `${action} answered ${res.status}: ${JSON.stringify(res.json)}`);
  }
  /* And B's deck and card are untouched. */
  const store = getStore("arabic-courses");
  const module = JSON.parse(String(await store.get(`deck:${b.deck.id}`, { type: "text" })));
  assert.equal(module.title, "Deck b");
  assert.ok(await store.get(`card:${b.card.id}`, { type: "text" }));
});

test("a space admin is just a member elsewhere, and an App admin only acts where asked", async () => {
  /* B's admin can't reach Main's deck. */
  assert.ok((await api("deck-cards", { key: bAdmin.key, params: { deck: main.deck.id } })).status >= 400);
  /* The App admin, in Main by default, doesn't see B's deck... */
  assert.ok((await api("deck-cards", { key: admin.key, params: { deck: b.deck.id } })).status >= 400);
  /* ...until acting in B. */
  assert.equal((await api("deck-cards", { key: admin.key, org: B, params: { deck: b.deck.id } })).status, 200);
  /* A made-up org falls back to the admin's own. */
  assert.ok((await api("deck-cards", { key: admin.key, org: "onope", params: { deck: b.deck.id } })).status >= 400);
  /* x-org means nothing from anyone else. */
  assert.ok((await api("deck-cards", { key: main.teacher.key, org: B, params: { deck: b.deck.id } })).status >= 400);
});

test("a course's teachers get its people by name; its students do not (0.707)", async () => {
  const asTeacher = (await api("my-courses", { key: main.teacher.key })).json.courses
    .find((/** @type {any} */ c) => c.id === main.course.id);
  assert.ok(asTeacher && asTeacher.people, "a teacher's course carries no names");
  assert.equal(asTeacher.people[main.student.handle], "Student main");
  assert.equal(asTeacher.people[main.teacher.handle], "Teacher main");
  const asStudent = (await api("my-courses", { key: main.student.key })).json.courses
    .find((/** @type {any} */ c) => c.id === main.course.id);
  assert.ok(asStudent, "the student does not see their course");
  assert.equal(asStudent.people, undefined, "a student is sent the course's names");
});

test("every list leaves the other space out", async () => {
  const ids = (/** @type {any[]} */ rows) => (rows || []).map((r) => r.id || r.handle);
  const mine = await api("my-courses", { key: main.teacher.key });
  assert.ok(!ids(mine.json.courses).includes(b.course.id));
  const modules = await api("my-decks", { key: main.teacher.key });
  assert.ok(!ids(modules.json.decks).includes(b.deck.id));
  const cards = await api("my-cards", { key: main.teacher.key });
  assert.ok(!ids(cards.json.cards).includes(b.card.id));
  const material = await api("my-material", { key: main.student.key });
  assert.ok(!ids(material.json.decks).includes(b.deck.id));
  assert.ok(!ids(material.json.cards).includes(b.card.id));

  const overview = (await api("admin-overview", { key: admin.key })).json;
  assert.ok(!ids(overview.courses).includes(b.course.id));
  assert.ok(!ids(overview.decks).includes(b.deck.id));
  assert.ok(!ids(overview.users).includes(b.teacher.handle));
  assert.ok(!ids(overview.flags).includes(b.flagId));
  assert.ok(ids(overview.courses).includes(main.course.id));

  const inB = (await api("admin-overview", { key: admin.key, org: B })).json;
  assert.ok(ids(inB.courses).includes(b.course.id));
  assert.ok(!ids(inB.courses).includes(main.course.id));
  assert.ok(ids(inB.users).includes(b.teacher.handle));

  const reports = (await api("my-reports", { key: admin.key })).json.flags;
  assert.ok(!ids(reports).includes(b.flagId));
  assert.ok(ids(reports).includes(main.flagId));
  const reportsB = (await api("my-reports", { key: admin.key, org: B })).json.flags;
  assert.ok(ids(reportsB).includes(b.flagId));
});

test("admin actions refuse another space's people, courses and reports", async () => {
  const probes = [
    ["admin-reissue-key", { handle: b.teacher.handle }],
    ["admin-delete-user", { handle: b.student.handle }],
    ["admin-delete-course", { courseId: b.course.id }],
    ["admin-rename-course", { courseId: b.course.id, title: "x" }],
    ["admin-course-language", { courseId: b.course.id, language: "vi-VN" }],
    ["admin-new-code", { courseId: b.course.id, which: "student" }],
    ["assign-student", { courseId: b.course.id, handle: main.student.handle }],
    ["assign-teacher", { courseId: main.course.id, handle: b.teacher.handle }],
    ["remove-member", { courseId: b.course.id, handle: b.student.handle, role: "student" }],
    /* A course's path (0.614): another space's course is not found. */
    ["create-unit", { courseId: b.course.id, title: "x" }],
    ["move-unit", { courseId: b.course.id, deckId: b.deck.id, to: 0 }],
    ["order-units", { courseId: b.course.id, order: [b.deck.id] }],
    ["publish-unit", { courseId: b.course.id, deckId: b.deck.id }],
    ["open-unit", { courseId: b.course.id, deckId: b.deck.id, open: true }],
  ];
  for (const [action, body] of probes) {
    const res = await api(/** @type {string} */ (action), { key: admin.key, body });
    assert.ok(res.status >= 400, `${action} answered ${res.status}`);
  }
  const card = await api("admin-card", { key: admin.key, params: { card: b.card.id } });
  assert.ok(card.status >= 400, `admin-card answered ${card.status}`);
  await api("admin-delete-flags", { key: admin.key, body: { flagIds: [b.flagId] } });
  await api("dismiss-reports", { key: admin.key, body: { flagIds: [b.flagId] } });
  const reportsB = (await api("my-reports", { key: admin.key, org: B })).json.flags;
  assert.ok(reportsB.some((/** @type {any} */ f) => f.id === b.flagId), "B's report survives Main's deletes");
});

test("export takes nothing from another space", async () => {
  const plan = await api("export-plan", { key: admin.key, body: { deckIds: [b.deck.id], cardIds: [b.card.id], media: false } });
  const keys = JSON.stringify(plan.json);
  assert.ok(!keys.includes(b.card.id), keys);
});

/*
 * Every action, placed. `crossed` are tried above; `own` act only on the
 * caller's own account, systems or content-addressed media; `site` are the
 * App admin's whole-site tools. A new action must be added to one of them.
 */
const PLACED = {
  crossed: [
    "course-decks", "deck-cards", "course-word-sets", "rename-deck", "lock-deck", "set-deck-parts",
    "set-course-word-set", "set-voices", "record-card", "delete-deck", "attach-deck", "detach-deck", "save-card", "card-status",
    "review-card", "delete-card", "delete-cards", "join-course", "my-courses", "my-decks", "my-cards",
    "my-material", "my-reports", "dismiss-reports", "admin-overview", "admin-reissue-key",
    "admin-delete-user", "admin-delete-course", "admin-rename-course", "admin-course-language",
    "admin-new-code", "admin-card", "admin-delete-flags", "assign-student", "assign-teacher",
    "remove-member", "export-plan", "export-chunk", "create-course", "create-deck", "report-flag",
    "admin-create-user", "admin-create-org", "join-space",
    "create-unit", "move-unit", "order-units", "publish-unit", "open-unit",
    /* 0.627: a course's switches. */
    "set-course-practice",
    /* 0.629: a personal set. */
    "save-set",
  ],
  /* The App admin's tools for spaces themselves (stage 3), tried below. */
  spaces: [
    "org-info", "admin-orgs", "admin-update-org", "admin-org-admins", "admin-archive-org",
    "admin-reopen-org", "admin-delete-org",
    /* Stage 4: running a space, tried below. */
    "admin-suspend-user", "admin-reactivate-user", "admin-new-invite", "admin-hand-over",
    "admin-remove-former", "key-saved", "leave-space",
    /* Stage 5: My space, tried below. */
    "set-deck-practise", "copy-to-space",
    /* Stage 6, tried below. */
    "admin-export-org-manifest", "admin-org-usage",
    /* Super admin (0.547): the App admin's view of every space. */
    "admin-everyone", "admin-all-reports",
    /* 0.549: one My space card into the space. */
    "card-to-space",
    /* 0.552: feedback about the app, and deleting a former member for good. */
    "send-feedback", "admin-delete-feedback", "admin-purge-former",
    /* Memberships: the App admin adds an existing person to a space. */
    "admin-add-member",
    /* 0.578: removing from a space, and suspending across the app. */
    "admin-remove-member", "admin-suspend-app", "admin-lift-app",
    /* 0.696: word sets shared with a space, tried in word-sets.test.mjs. */
    "space-word-sets", "share-word-set",
    /* 0.851: a space's feminine plurals, tried in feminine-plural.test.mjs. */
    "set-space-columns",
    /* 0.838: a screenshot of a report, for whoever may read the report. */
    "report-shot",
    /* 0.848: a module shared with a student, tried in tests/module-share-server.test.mjs. */
    "module-share",
    /* 0.932: how full a space is, tried in tests/storage.test.mjs. */
    "space-storage",
    /* 0.933, 0.934: email, opening a space, and what goes with it, tried in tests/email.test.mjs. */
    "doors", "email-code", "email-signin", "signup-space", "ages-agreed", "admin-counts",
    /* 0.949: how teachers use the app, tried in tests/usage.test.mjs. */
    "admin-usage",
    /* Audit 11: people on a course of a space they have no place in, tried in tests/out-of-place.test.mjs. */
    "admin-strays", "admin-stray-off",
    /* 0.914: recording through a link, tried in tests/recording-links.test.mjs. */
    "guest-words", "guest-take", "record-links", "record-link-new", "record-link-close", "record-link-take", "record-link-decide",
  ],
  own: [
    "email-set", "email-confirm", "email-remove", "email-old",
    "reminder", "reminder-save", "reminder-move", "reminder-drop",
    "signup", "signin", "whoami", "practiced", "delete-account", "rename", "claim-admin",
    "my-systems", "save-system", "sign-system", "delete-system",
    "clip", "image", "put-clip", "put-image", "media-sizes",
  ],
  site: ["admin-backup-manifest", "admin-backup-chunk", "admin-restore-chunk", "admin-clear", "admin-restore-preview",
    /* 0.774: whether the nightly copy off the server is working. */
    "admin-nightly-status"],
};

test("every action on the server is placed in this file", async () => {
  const src = await readFile(new URL("../server/api/courses.js", import.meta.url), "utf8");
  const actions = [...new Set([...src.matchAll(/action === "([a-z-]+)"/g)].map((m) => m[1]))];
  const placed = new Set(Object.values(PLACED).flat());
  const missing = actions.filter((a) => !placed.has(a));
  assert.deepEqual(missing, [], `place these in tests/spaces.test.mjs: ${missing.join(", ")}`);
});

/* ------------------------------------------------------- stage 3 (0.543) */

test("a space's address shows its face, and an old address forwards", async () => {
  const info = await api("org-info", { params: { slug: "lingua" } });
  assert.equal(info.status, 200);
  assert.equal(info.json.org.name, "Lingua");
  assert.equal(info.json.org.closed, false);
  assert.equal(JSON.stringify(info.json).includes(b.teacher.handle), false, "never its people");
  assert.equal((await api("org-info", { params: { slug: "nowhere" } })).status, 404);

  const moved = await api("admin-update-org", { key: admin.key, body: { id: B, slug: "lingua-school", colour: "#123456" } });
  assert.equal(moved.status, 200, JSON.stringify(moved.json));
  assert.equal((await api("org-info", { params: { slug: "lingua" } })).json.moved, "lingua-school");
  assert.equal((await api("org-info", { params: { slug: "lingua-school" } })).json.org.colour, "#123456");
  /* The old address stays B's for ever. */
  const reuse = await api("admin-create-org", { key: admin.key, body: { name: "Other", slug: "lingua", adminName: "X" } });
  assert.equal(reuse.status, 409);
});

test("whoever runs a space changes its name, logo and address, and nothing else of it (0.957)", async () => {
  const change = (/** @type {any} */ body, key = bAdmin.key) => api("admin-update-org", { key, body: { id: B, ...body } });
  const face = async (/** @type {string} */ slug) => (await api("org-info", { params: { slug } })).json;
  const logo = "a".repeat(64);
  const done = await change({ name: " Lingua Two ", logo, slug: "lingua-two" });
  assert.equal(done.status, 200, JSON.stringify(done.json));
  assert.deepEqual([done.json.org.name, done.json.org.logo, done.json.org.slug], ["Lingua Two", logo, "lingua-two"]);
  assert.equal(JSON.stringify(done.json).includes("inviteCode"), false, "only its face comes back");
  assert.equal((await face("lingua-school")).moved, "lingua-two");
  /* Back to an address it had, which then no longer forwards. */
  assert.equal((await change({ slug: "lingua-school" })).status, 200);
  assert.equal((await face("lingua-school")).org.name, "Lingua Two");
  assert.equal((await face("lingua-two")).moved, "lingua-school");
  /* What it may store and which features it has are the App admin's. */
  for (const body of [{ limitMb: 0 }, { sets: true }, { improve: false }, { colour: "#000000" }, { name: "X", limitMb: 0 }]) {
    assert.equal((await change(body)).status, 403, JSON.stringify(body));
  }
  assert.equal((await face("lingua-school")).org.name, "Lingua Two");
  /* Not another space, nor by somebody who only teaches here. */
  assert.equal((await api("admin-update-org", { key: bAdmin.key, body: { id: "main", name: "Mine" } })).status, 403);
  assert.equal((await change({ name: "Mine" }, b.teacher.key)).status, 403);
  /* A taken or kept address is refused, and addresses can't be collected. */
  assert.equal((await change({ slug: "main" })).status >= 400, true);
  assert.equal((await change({ slug: "help" })).json.error, "slug-invalid");
  let last;
  for (let i = 0; i < 6; i++) last = await change({ slug: `lingua-n${i}` });
  assert.equal(last && last.json.error, "slug-often");
  /* Put back as the tests below know it. */
  assert.equal((await api("admin-update-org", { key: admin.key, body: { id: B, name: "Lingua", logo: "", slug: "lingua-school" } })).status, 200);
});

test("signing up needs a code, and the code decides the space", async () => {
  assert.equal((await api("signup", { body: { displayName: "Nobody" } })).status, 403);
  assert.equal((await api("signup", { body: { displayName: "Nobody", code: "no-such-code" } })).status, 403);
  const orgs = (await api("admin-orgs", { key: admin.key })).json.orgs;
  const inviteB = orgs.find((/** @type {any} */ o) => o.id === B).inviteCode;
  const joined = await api("signup", { body: { displayName: "Newcomer", code: inviteB } });
  assert.equal(joined.status, 200);
  assert.equal(joined.json.user.org.id, B);
  /* At Main's address, B's code is stopped, and says whose it is. */
  const wrong = await api("signup", { body: { displayName: "Lost", code: inviteB, org: "main" } });
  assert.equal(wrong.status, 409);
  assert.equal(wrong.json.space.id, B);
  /* A course code puts them on the course. */
  const course = (await api("my-courses", { key: b.teacher.key })).json.courses.find((/** @type {any} */ c) => c.id === b.course.id);
  const pupil = await api("signup", { body: { displayName: "Pupil", code: course.code } });
  assert.equal(pupil.status, 200);
  const roster = (await api("admin-overview", { key: admin.key, org: B })).json.courses.find((/** @type {any} */ c) => c.id === b.course.id);
  assert.ok(roster.students.includes(pupil.json.user.handle));
});

test("signing in at a space you're not in lands you in your own", async () => {
  /* Memberships: no longer refused as "other-space". */
  const wrong = await api("whoami", { key: b.student.key, params: { org: "main" } });
  assert.equal(wrong.status, 200);
  assert.equal(wrong.json.user.org.id, B);
  assert.deepEqual(wrong.json.user.orgs.map((/** @type {any} */ o) => o.id), [B]);
  const right = await api("whoami", { key: b.student.key, params: { org: B } });
  assert.equal(right.status, 200);
  assert.equal(right.json.user.org.id, B);
  /* Nothing kept about memberships leaves the server. */
  for (const k of ["keyHash", "suspendedIn", "lastLearnedIn", "lastTaughtIn"]) assert.equal(k in right.json.user, false, k);
  /* An App admin may open any address. */
  assert.equal((await api("whoami", { key: admin.key, params: { org: B } })).status, 200);
});

test("a closed space refuses its people until it reopens", async () => {
  assert.equal((await api("admin-archive-org", { key: admin.key, body: { id: B } })).status, 200);
  assert.equal((await api("whoami", { key: b.student.key })).json.error, "space-closed");
  assert.equal((await api("my-material", { key: b.student.key })).status, 403);
  assert.equal((await api("org-info", { params: { slug: "lingua-school" } })).json.org.closed, true);
  assert.equal((await api("admin-archive-org", { key: admin.key, body: { id: "main" } })).status, 400);
  assert.equal((await api("admin-reopen-org", { key: admin.key, body: { id: B } })).status, 200);
  assert.equal((await api("whoami", { key: b.student.key })).status, 200);
});

test("deleting a space takes everything in it, frees its addresses, and leaves Main alone", async () => {
  const made = await api("admin-create-org", { key: admin.key, body: { name: "Test", slug: "test-space", adminName: "T" } });
  const T = made.json.org.id;
  const t = await furnish(T, "t");
  /* The student has practice history on the server. */
  const token = createHash("sha256").update(t.student.key).digest("hex");
  await fetch(`${origin}/api/sync`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-sync-token": token },
    body: JSON.stringify({ data: { items: [] } }),
  });
  const before = await fetch(`${origin}/api/sync`, { headers: { "x-sync-token": token } }).then((r) => r.json());
  assert.ok(before.data, "the practice document exists first");

  assert.equal((await api("admin-delete-org", { key: admin.key, body: { id: T, confirm: "wrong" } })).status, 400);
  assert.equal((await api("admin-delete-org", { key: admin.key, body: { id: T, confirm: "Test" } })).status, 200);

  const store = getStore("arabic-courses");
  for (const k of [`org:${T}`, `course:${t.course.id}`, `deck:${t.deck.id}`, `card:${t.card.id}`, `user:${t.student.handle}`, `flag:${t.flagId}`]) {
    assert.equal(await store.get(k, { type: "text" }), null, k);
  }
  const after = await fetch(`${origin}/api/sync`, { headers: { "x-sync-token": token } }).then((r) => r.json());
  assert.equal(after.data, null, "the practice history is gone");
  assert.equal((await api("org-info", { params: { slug: "test-space" } })).status, 404);
  /* Main and B are untouched. */
  assert.ok(await store.get(`deck:${main.deck.id}`, { type: "text" }));
  assert.ok(await store.get(`card:${b.card.id}`, { type: "text" }));
  assert.equal((await api("admin-delete-org", { key: admin.key, body: { id: "main", confirm: "Main" } })).status, 400);
});

/* ------------------------------------------------------- stage 4 (0.544) */

/** A fresh space with its admin, a teacher, a student and material. */
async function another(/** @type {string} */ slug) {
  const r = await api("admin-create-org", { key: admin.key, body: { name: slug, slug, adminName: `Admin ${slug}` } });
  const id = r.json.org.id;
  const lead = { key: r.json.key, handle: r.json.admin.handle };
  /* The space admin furnishes it — no App admin needed. */
  const course = (await api("create-course", { key: lead.key, body: { title: `C ${slug}`, language: "ar-PS" } })).json.course;
  assert.ok(course, "a space admin makes a course");
  const t = (await api("admin-create-user", { key: lead.key, body: { displayName: `T ${slug}`, courseId: course.id, roles: ["teacher"] } })).json;
  const st = (await api("admin-create-user", { key: lead.key, body: { displayName: `S ${slug}`, courseId: course.id, roles: ["student"] } })).json;
  const teacher = { key: t.key, handle: t.user.handle };
  const student = { key: st.key, handle: st.user.handle };
  const module = (await api("create-deck", { key: teacher.key, body: { title: `D ${slug}`, description: "", lang: "ar-PS" } })).json.deck;
  await api("attach-deck", { key: teacher.key, body: { deckId: module.id, courseId: course.id } });
  const saved = (await api("save-card", { key: teacher.key, body: { card: card(`w-${slug}`), decks: [module.id] } })).json.card;
  return { id, lead, course, teacher, student, deck: module, card: saved };
}

test("a space admin runs their own space, and nothing more", async () => {
  const c = await another("run-space");
  /* Sees every deck in the space, and may delete a teacher's (94a). */
  const modules = (await api("my-decks", { key: c.lead.key })).json.decks.map((/** @type {any} */ d) => d.id);
  assert.ok(modules.includes(c.deck.id));
  const report = await api("report-flag", { key: c.student.key, body: { kind: "other", note: "x", cardId: c.card.id, deckId: c.deck.id } });
  const reports = (await api("my-reports", { key: c.lead.key })).json.flags.map((/** @type {any} */ f) => f.id);
  assert.ok(reports.includes(report.json.id), "reports reach the space admin");
  /* Whoami says so. */
  assert.equal((await api("whoami", { key: c.lead.key })).json.user.orgAdmin, true);
  assert.equal((await api("whoami", { key: c.teacher.key })).json.user.orgAdmin, false);
  /* The App admin's tools stay the App admin's. */
  for (const [action, body] of /** @type {[string, any][]} */ ([
    ["admin-delete-user", { handle: c.student.handle }],
    ["admin-delete-course", { courseId: c.course.id }],
    ["admin-update-org", { id: c.id, limitMb: 0 }],
    ["admin-remove-former", { handle: c.student.handle }],
  ])) {
    assert.equal((await api(action, { key: c.lead.key, body })).status, 403, action);
  }
  assert.equal((await api("admin-backup-manifest", { key: c.lead.key })).status, 403);
  /* And none of it in another space. */
  assert.ok((await api("deck-cards", { key: c.lead.key, params: { deck: b.deck.id } })).status >= 400);
  /* A new key for a student, not for a fellow space admin (70a). */
  assert.equal((await api("admin-reissue-key", { key: c.lead.key, body: { handle: c.student.handle } })).status, 200);
  await api("admin-org-admins", { key: admin.key, body: { id: c.id, add: c.teacher.handle } });
  assert.equal((await api("admin-reissue-key", { key: c.lead.key, body: { handle: c.teacher.handle } })).status, 403);
  assert.equal((await api("admin-suspend-user", { key: c.lead.key, body: { handle: c.teacher.handle } })).status, 403);
  assert.equal((await api("delete-deck", { key: c.lead.key, body: { deckId: c.deck.id } })).status, 200);
});

test("suspended stays listed; removed is a former member; both are put back with their courses (0.578)", async () => {
  const c = await another("suspend-space");
  const stranded = async (/** @type {string} */ key) => (await api("whoami", { key })).json.user.stranded;
  /* Suspended: off the course, still on the People list, not a former member. */
  assert.equal((await api("admin-suspend-user", { key: c.lead.key, body: { handle: c.student.handle } })).status, 200);
  assert.deepEqual((await stranded(c.student.key)).map((/** @type {any} */ x) => [x.space.id, x.why]), [[c.id, "suspended"]]);
  assert.equal((await api("my-material", { key: c.student.key })).status, 403);
  let over = (await api("admin-overview", { key: c.lead.key })).json;
  assert.equal(over.users.find((/** @type {any} */ u) => u.handle === c.student.handle).suspended.why, "suspended");
  assert.ok(!(over.former || []).some((/** @type {any} */ r) => r.handle === c.student.handle));
  assert.ok(!over.courses.find((/** @type {any} */ x) => x.id === c.course.id).students.includes(c.student.handle));
  /* A code does not lift a suspension. */
  const code = await inviteOf(c.lead);
  assert.equal((await api("join-space", { key: c.student.key, body: { code } })).json.error, "suspended-here");

  assert.equal((await api("admin-reactivate-user", { key: c.lead.key, body: { handle: c.student.handle } })).status, 200);
  assert.equal(await stranded(c.student.key), undefined);
  over = (await api("admin-overview", { key: c.lead.key })).json;
  assert.ok(over.courses.find((/** @type {any} */ x) => x.id === c.course.id).students.includes(c.student.handle));

  /* Removed: a former member, with the courses to put back; back by invitation. */
  assert.equal((await api("admin-remove-member", { key: c.lead.key, body: { handle: c.student.handle } })).status, 200);
  assert.equal((await stranded(c.student.key))[0].why, "removed");
  over = (await api("admin-overview", { key: c.lead.key })).json;
  const rec = over.former.find((/** @type {any} */ r) => r.handle === c.student.handle);
  assert.equal(rec.why, "removed");
  assert.deepEqual(rec.courses.map((/** @type {any} */ x) => x.id), [c.course.id]);
  assert.equal((await api("join-space", { key: c.student.key, body: { code } })).status, 200);
  const back = (await api("admin-overview", { key: c.lead.key })).json;
  assert.ok(back.courses.find((/** @type {any} */ x) => x.id === c.course.id).students.includes(c.student.handle));
  assert.ok(!back.former.some((/** @type {any} */ r) => r.handle === c.student.handle));

  /* Leaving, by the person themselves; never the App admin. */
  assert.equal((await api("leave-space", { key: c.student.key, body: {} })).status, 200);
  assert.equal((await stranded(c.student.key))[0].why, "left");
  /* With no space, only their own account's few things. */
  assert.equal((await api("rename", { key: c.student.key, body: { displayName: "Still me" } })).status, 200);
  assert.equal((await api("my-courses", { key: c.student.key })).status, 403);
  assert.equal((await api("leave-space", { key: admin.key, body: {} })).status, 400);
});

test("only the super admin suspends across the app, and lifting puts every course back (0.578)", async () => {
  const c = await another("app-suspend");
  assert.equal((await api("admin-suspend-app", { key: c.lead.key, body: { handle: c.student.handle } })).status, 403);
  assert.equal((await api("admin-suspend-app", { key: admin.key, body: { handle: c.student.handle } })).status, 200);
  assert.equal((await api("whoami", { key: c.student.key })).json.error, "suspended-app");
  assert.equal((await api("my-material", { key: c.student.key })).json.error, "suspended-app");
  const over = (await api("admin-overview", { key: c.lead.key })).json;
  assert.ok(over.users.find((/** @type {any} */ u) => u.handle === c.student.handle).suspendedApp);
  assert.ok(!over.courses.find((/** @type {any} */ x) => x.id === c.course.id).students.includes(c.student.handle));
  assert.equal((await api("admin-lift-app", { key: c.lead.key, body: { handle: c.student.handle } })).status, 403);
  assert.equal((await api("admin-lift-app", { key: admin.key, body: { handle: c.student.handle } })).status, 200);
  assert.equal((await api("whoami", { key: c.student.key })).status, 200);
  const back = (await api("admin-overview", { key: c.lead.key })).json;
  assert.ok(back.courses.find((/** @type {any} */ x) => x.id === c.course.id).students.includes(c.student.handle));
});

test("feedback about the app reaches the App admin alone, with its space (0.552)", async () => {
  const c = await another("feedback-space");
  assert.equal((await api("send-feedback", { key: c.student.key, body: { kind: "idea", note: "" } })).status, 400, "words are owed");
  assert.equal((await api("send-feedback", { key: c.student.key, body: { kind: "nope", note: "x" } })).status, 400);
  const sent = await api("send-feedback", { key: c.student.key, body: { kind: "broken", note: "Sync spins", screen: "Learning · home" } });
  assert.equal(sent.status, 200);
  /* Not a card report: the space admin's list never has it. */
  assert.ok(!(await api("my-reports", { key: c.lead.key })).json.flags.some((/** @type {any} */ f) => f.id === sent.json.id));
  assert.equal((await api("admin-all-reports", { key: c.lead.key })).status, 403);
  const all = (await api("admin-all-reports", { key: admin.key })).json;
  const got = all.feedback.find((/** @type {any} */ f) => f.id === sent.json.id);
  assert.equal(got.org, c.id);
  assert.equal(got.screen, "Learning · home");
  /* And who they are there (0.646): their part, and every course they
     are on in that space, so the source of a problem can be found. */
  assert.equal(got.role, "Learner");
  assert.ok(got.spaceName);
  assert.deepEqual(got.courses.map((/** @type {any} */ x) => [x.id, x.roles]), [[c.course.id, ["student"]]]);
  assert.equal(got.context, undefined, "nothing claimed that was not sent");
  /* What the app says about the question on screen, with its course named. */
  const doing = await api("send-feedback", {
    key: c.student.key,
    body: { kind: "broken", note: "Wrong answer", screen: "practice", context: { courseId: c.course.id, question: "x", online: false, langsOff: ["fr"] } },
  });
  const had = (await api("admin-all-reports", { key: admin.key })).json.feedback.find((/** @type {any} */ f) => f.id === doing.json.id);
  assert.equal(had.context.courseId, c.course.id);
  assert.ok(had.context.courseTitle);
  assert.equal(had.context.online, "no");
  assert.equal(had.context.langsOff, "fr");
  assert.equal((await api("admin-delete-feedback", { key: c.lead.key, body: { ids: [sent.json.id] } })).status, 403);
  assert.equal((await api("admin-delete-feedback", { key: admin.key, body: { ids: [sent.json.id] } })).json.deleted, 1);
  assert.ok(!(await api("admin-all-reports", { key: admin.key })).json.feedback.some((/** @type {any} */ f) => f.id === sent.json.id));
});

test("Former members never deletes an account; once the super admin has, it clears what is left (0.578)", async () => {
  const c = await another("purge-space");
  /* Only someone on Former members. */
  assert.equal((await api("admin-purge-former", { key: c.lead.key, body: { handle: c.teacher.handle } })).status, 404);
  assert.equal((await api("admin-remove-member", { key: c.lead.key, body: { handle: c.teacher.handle } })).status, 200);
  /* Their account is still there: not from here, by anyone. */
  assert.equal((await api("admin-purge-former", { key: c.lead.key, body: { handle: c.teacher.handle } })).json.error, "account-exists");
  assert.equal((await api("admin-purge-former", { key: admin.key, org: c.id, body: { handle: c.teacher.handle } })).json.error, "account-exists");
  assert.equal((await api("whoami", { key: c.teacher.key })).status, 200);
  /* A space admin can't delete anyone. */
  assert.equal((await api("admin-delete-user", { key: c.lead.key, body: { handle: c.teacher.handle } })).status, 403);
  /* The super admin deletes the account; then the entry and their material go. */
  assert.equal((await api("admin-delete-user", { key: admin.key, org: c.id, body: { handle: c.teacher.handle } })).status, 200);
  const done = await api("admin-purge-former", { key: c.lead.key, body: { handle: c.teacher.handle } });
  assert.equal(done.status, 200, JSON.stringify(done.json));
  assert.equal(done.json.decks, 1);
  assert.equal(done.json.cards, 1);
  assert.ok((await api("whoami", { key: c.teacher.key })).status >= 400);
  const over = (await api("admin-overview", { key: c.lead.key })).json;
  assert.ok(!over.former.some((/** @type {any} */ r) => r.handle === c.teacher.handle));
  assert.ok(!over.courses.find((/** @type {any} */ x) => x.id === c.course.id).decks.includes(c.deck.id));
  /* Not someone in another space. */
  assert.equal((await api("admin-purge-former", { key: c.lead.key, body: { handle: b.teacher.handle } })).status, 404);
});

test("the App admin can be a new space's admin, with no account made (0.552)", async () => {
  const r = await api("admin-create-org", { key: admin.key, body: { name: "Mine too", slug: "mine-too", selfAdmin: true } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  assert.equal(r.json.key, "");
  assert.deepEqual(r.json.org.admins, [r.json.admin.handle]);
  assert.equal(r.json.admin.admin, true);
  /* And it is one of their spaces, which they run (0.637): before, they
     were its admin but not in it, so it was missing from their list. */
  const who = (await api("whoami", { key: admin.key })).json;
  const listed = who.user.orgs.find((/** @type {any} */ o) => o.id === r.json.org.id);
  assert.ok(listed, "the new space is in the App admin's own list");
  assert.equal(listed.runs, true);
  /* Without it, a name is still owed. */
  assert.equal((await api("admin-create-org", { key: admin.key, body: { name: "No admin", slug: "no-admin" } })).status, 400);
});

test("a teacher who deletes their account leaves their material, and every other space's lists are untouched", async () => {
  const c = await another("delete-space");
  const store = getStore("arabic-courses");
  const modulesBefore = JSON.parse(String(await store.get("index:decks", { type: "text" })));
  assert.equal((await api("delete-account", { key: c.teacher.key, body: {} })).status, 200);
  /* The deck and card stay, under the teacher's name, and still reach the student. */
  assert.ok(await store.get(`deck:${c.deck.id}`, { type: "text" }));
  assert.ok(await store.get(`card:${c.card.id}`, { type: "text" }));
  const material = (await api("my-material", { key: c.student.key })).json;
  const sent = material.decks.find((/** @type {any} */ d) => d.id === c.deck.id);
  assert.equal(sent.ownerName, `T delete-space`);
  /* No other space's deck fell off the site's list (the 0.544 regression). */
  const modulesAfter = JSON.parse(String(await store.get("index:decks", { type: "text" })));
  for (const id of modulesBefore) assert.ok(modulesAfter.includes(id), `deck ${id} kept on the list`);
  /* The record, and a handover. */
  const over = (await api("admin-overview", { key: c.lead.key })).json;
  assert.equal(over.former.find((/** @type {any} */ r) => r.handle === c.teacher.handle).why, "deleted-self");
  const heir = (await api("admin-create-user", { key: c.lead.key, body: { displayName: "Heir", courseId: c.course.id, roles: ["teacher"] } })).json;
  const handed = await api("admin-hand-over", { key: c.lead.key, body: { from: c.teacher.handle, to: heir.user.handle } });
  assert.equal(handed.status, 200);
  assert.equal(handed.json.decks, 1);
  assert.equal(JSON.parse(String(await store.get(`deck:${c.deck.id}`, { type: "text" }))).owner, heir.user.handle);
});

test("a new account is asked to save its key until it says so; an invitation can be replaced", async () => {
  const c = await another("key-space");
  assert.equal((await api("whoami", { key: c.student.key })).json.user.keySaved, false);
  await api("key-saved", { key: c.student.key, body: {} });
  assert.equal((await api("whoami", { key: c.student.key })).json.user.keySaved, true);
  const orgsBefore = (await api("admin-orgs", { key: admin.key })).json.orgs.find((/** @type {any} */ o) => o.id === c.id);
  const fresh = await api("admin-new-invite", { key: c.lead.key, body: {} });
  assert.equal(fresh.status, 200);
  assert.notEqual(fresh.json.inviteCode, orgsBefore.inviteCode);
  assert.equal((await api("signup", { body: { displayName: "Late", code: orgsBefore.inviteCode } })).status, 403);
  assert.equal((await api("signup", { body: { displayName: "OnTime", code: fresh.json.inviteCode } })).status, 200);
});

/* ------------------------------------------------------- stage 5 (0.545) */

test("My space is a teacher's private corner; students have none (0.550)", async () => {
  const c = await another("my-space");
  /* A student makes nothing: no deck of the space, no My space. */
  assert.equal((await api("create-deck", { key: c.student.key, body: { title: "Mine", lang: "ar-PS", personal: true } })).status, 403);
  assert.equal((await api("save-card", { key: c.student.key, body: { card: card("mine"), decks: [], personal: true } })).status, 403);
  /* A teacher's My space deck. */
  const module = (await api("create-deck", { key: c.teacher.key, body: { title: "Prep", lang: "ar-PS", personal: true } })).json.deck;
  assert.equal(module.personal, true);
  const own = (await api("save-card", { key: c.teacher.key, body: { card: card("prep"), decks: [module.id], personal: true } })).json.card;
  assert.equal(own.personal, true);
  /* Never practised in Learning, and nobody else sees it. */
  const material = (await api("my-material", { key: c.teacher.key })).json;
  assert.ok(!material.courses.some((/** @type {any} */ x) => x.id === "my-space"));
  assert.ok((await api("deck-cards", { key: c.lead.key, params: { deck: module.id } })).status >= 400);
  assert.ok(!(await api("my-decks", { key: c.lead.key })).json.decks.some((/** @type {any} */ d) => d.id === module.id));
  assert.ok((await api("deck-cards", { key: admin.key, org: c.id, params: { deck: module.id } })).status >= 400);
  /* Not reportable, and not onto a course except by copying or moving. */
  assert.equal((await api("report-flag", { key: c.student.key, body: { kind: "other", note: "x", cardId: own.id } })).status, 400);
  assert.ok((await api("attach-deck", { key: c.teacher.key, body: { deckId: module.id, courseId: c.course.id } })).status >= 400);
});

test("a teacher copies a My space deck into the space, as separate cards", async () => {
  const c = await another("copy-space");
  const module = (await api("create-deck", { key: c.teacher.key, body: { title: "Draft", lang: "ar-PS", personal: true } })).json.deck;
  const own = (await api("save-card", { key: c.teacher.key, body: { card: card("prep"), decks: [module.id], personal: true } })).json.card;
  /* A personal card can't be put in the space's deck directly. */
  const tried = await api("save-card", { key: c.teacher.key, body: { card: own, decks: [module.id, c.deck.id] } });
  assert.ok(!(tried.json.card.inDecks || []).includes(c.deck.id));
  const copied = await api("copy-to-space", { key: c.teacher.key, body: { deckId: module.id } });
  assert.equal(copied.status, 200, JSON.stringify(copied.json));
  assert.equal(copied.json.deck.personal, undefined);
  assert.equal(copied.json.deck.cardIds.length, 1);
  assert.notEqual(copied.json.deck.cardIds[0], own.id, "a new card, not the original");
  /* The space can see the copy; the original stays private. */
  const leads = (await api("my-decks", { key: c.lead.key })).json.decks.map((/** @type {any} */ d) => d.id);
  assert.ok(leads.includes(copied.json.deck.id));
  assert.ok(!leads.includes(module.id));
  /* Moving: the deck itself becomes the space's, onto a course. */
  const second = (await api("create-deck", { key: c.teacher.key, body: { title: "Ready", lang: "ar-PS", personal: true } })).json.deck;
  const moved = await api("copy-to-space", { key: c.teacher.key, body: { deckId: second.id, move: true, courses: [c.course.id] } });
  assert.equal(moved.status, 200, JSON.stringify(moved.json));
  assert.equal(moved.json.deck.id, second.id);
  assert.equal(moved.json.deck.personal, undefined);
  assert.deepEqual(moved.json.courses, [c.course.id]);
});

/* ------------------------------------------------------- stage 6 (0.546) */

test("a space's export holds that space and nothing else, and its usage is counted", async () => {
  const c = await another("export-space");
  const mine = (await api("create-deck", { key: c.teacher.key, body: { title: "Private", lang: "ar-PS", personal: true } })).json.deck;
  const manifest = (await api("admin-export-org-manifest", { key: admin.key, body: { id: c.id } })).json.manifest;
  const keys = manifest.plan.flatMap((/** @type {any} */ ch) => ch.keys);
  assert.ok(keys.includes(`deck:${c.deck.id}`));
  assert.ok(keys.includes(`card:${c.card.id}`));
  assert.ok(keys.includes(`course:${c.course.id}`));
  assert.ok(keys.includes(`org:${c.id}`));
  /* Since 0.583 a space's file holds its members' My space made there (2a). */
  assert.ok(keys.includes(`deck:${mine.id}`), "with its members' My space");
  assert.equal(manifest.scope.kind, "space");
  assert.equal(manifest.scope.space, c.id);
  assert.ok(!keys.includes(`deck:${main.deck.id}`), "nothing of another space");
  assert.ok(!keys.includes(`user:${main.teacher.handle}`));
  /* Space admins can't export, or see usage. */
  assert.equal((await api("admin-export-org-manifest", { key: c.lead.key, body: { id: c.id } })).status, 403);
  const usage = (await api("admin-org-usage", { key: admin.key, body: { id: c.id } })).json.usage;
  assert.equal(usage.decks, 2, "the space's deck and a member's My space deck there (0.583)");
  assert.equal(usage.courses, 1);
  assert.equal(usage.people, 3);
});

/* ------------------------------------------------- memberships (docs/PLAN-memberships.md) */

/** A course's student code, read as its teacher sees it. */
async function codeOf(/** @type {{ key: string }} */ teacher, /** @type {string} */ courseId) {
  const course = (await api("my-courses", { key: teacher.key })).json.courses.find((/** @type {any} */ c) => c.id === courseId);
  return course.code;
}
/** A space's invitation code, read as its admin sees it. */
async function inviteOf(/** @type {{ key: string }} */ lead) {
  return (await api("admin-overview", { key: lead.key })).json.invite.code;
}
const orgIds = (/** @type {any} */ r) => r.json.user.orgs.map((/** @type {any} */ o) => o.id);
const handles = (/** @type {any[]} */ rows) => (rows || []).map((u) => u.handle);

test("a course code from another space joins it, and the account is in both", async () => {
  const p = await another("both-p");
  const q = await another("both-q");
  const both = p.student;
  const join = await api("join-course", { key: both.key, body: { code: await codeOf(q.teacher, q.course.id) } });
  assert.equal(join.status, 200, JSON.stringify(join.json));
  assert.equal(join.json.space.id, q.id);
  /* Whoami lands where asked, among the spaces it may use. */
  const atQ = await api("whoami", { key: both.key, params: { org: q.id } });
  assert.equal(atQ.json.user.org.id, q.id);
  assert.deepEqual(orgIds(atQ).sort(), [p.id, q.id].sort());
  assert.equal((await api("whoami", { key: both.key, params: { org: p.id } })).json.user.org.id, p.id);
  /* Learning holds both spaces' courses, each saying its space. */
  const material = (await api("my-material", { key: both.key })).json;
  const courses = material.courses.map((/** @type {any} */ c) => [c.id, c.org]);
  assert.deepEqual(courses.sort(), [[p.course.id, p.id], [q.course.id, q.id]].sort());
  assert.ok(material.decks.some((/** @type {any} */ d) => d.id === q.deck.id && d.courseId === q.course.id));
  assert.equal(material.teaches, false);
  /* Nobody else reads across: Q's teacher still sees Q alone. */
  const qMaterial = (await api("my-material", { key: q.student.key })).json;
  assert.deepEqual(qMaterial.courses.map((/** @type {any} */ c) => c.id), [q.course.id]);
  /* Each space's admin sees them; nothing says they are elsewhere. */
  const pPeople = (await api("admin-overview", { key: p.lead.key })).json.users;
  const qPeople = (await api("admin-overview", { key: q.lead.key })).json.users;
  assert.ok(handles(pPeople).includes(both.handle));
  assert.ok(handles(qPeople).includes(both.handle));
  const row = qPeople.find((/** @type {any} */ u) => u.handle === both.handle);
  for (const k of ["orgs", "suspendedIn", "lastLearnedIn", "lastTaughtIn", "keyHash"]) assert.equal(k in row, false, k);
  /* A request still acts in one space: x-org names one the account is in. */
  assert.equal((await api("course-decks", { key: both.key, org: q.id, params: { course: q.course.id } })).status, 200);
  assert.ok((await api("deck-cards", { key: both.key, org: q.id, params: { deck: b.deck.id } })).status >= 400);
  /* And a space it isn't in means nothing. */
  assert.ok((await api("deck-cards", { key: both.key, org: B, params: { deck: b.deck.id } })).status >= 400);
});

test("an invitation joins a second space while signed in, once", async () => {
  const p = await another("inv-p");
  const q = await another("inv-q");
  const code = await inviteOf(q.lead);
  assert.equal((await api("join-space", { key: p.teacher.key, body: { code } })).status, 200);
  assert.equal((await api("join-space", { key: p.teacher.key, body: { code } })).status, 200);
  const store = getStore("arabic-courses");
  const rec = JSON.parse(String(await store.get(`user:${p.teacher.handle}`, { type: "text" })));
  assert.deepEqual(rec.orgs, [p.id, q.id], "no duplicate membership");
  /* Teaching is of the space acted in: they teach in P, not Q. */
  assert.equal((await api("my-material", { key: p.teacher.key, org: p.id })).json.teaches, true);
  assert.equal((await api("my-material", { key: p.teacher.key, org: q.id })).json.teaches, false);
  assert.equal((await api("join-space", { key: p.teacher.key, body: { code: "nothing-here" } })).status, 404);
});

test("leaving and suspension are per space, and a rejoin puts you back", async () => {
  const p = await another("leave-p");
  const q = await another("leave-q");
  const both = p.student;
  await api("join-course", { key: both.key, body: { code: await codeOf(q.teacher, q.course.id) } });
  /* Leaving Q. */
  assert.equal((await api("leave-space", { key: both.key, org: q.id, body: {} })).status, 200);
  const qOver = (await api("admin-overview", { key: q.lead.key })).json;
  assert.ok(handles(qOver.former).includes(both.handle));
  assert.ok(!handles((await api("admin-overview", { key: p.lead.key })).json.former).includes(both.handle));
  const after = (await api("my-material", { key: both.key })).json;
  assert.deepEqual(after.courses.map((/** @type {any} */ c) => c.id), [p.course.id]);
  assert.deepEqual(orgIds(await api("whoami", { key: both.key })), [p.id]);
  /* The invitation brings them back, with their course, off Former members. */
  assert.equal((await api("join-space", { key: both.key, body: { code: await inviteOf(q.lead) } })).status, 200);
  const back = (await api("my-material", { key: both.key })).json;
  assert.ok(back.courses.some((/** @type {any} */ c) => c.id === q.course.id));
  assert.ok(!handles((await api("admin-overview", { key: q.lead.key })).json.former).includes(both.handle));

  /* Q's admin suspends them in Q: Q says suspended, P doesn't. */
  assert.equal((await api("admin-suspend-user", { key: q.lead.key, body: { handle: both.handle } })).status, 200);
  const inQ = (await api("admin-overview", { key: q.lead.key })).json.users.find((/** @type {any} */ u) => u.handle === both.handle);
  const inP = (await api("admin-overview", { key: p.lead.key })).json.users.find((/** @type {any} */ u) => u.handle === both.handle);
  assert.ok(inQ.suspended);
  assert.ok(!inP.suspended);
  assert.equal((await api("whoami", { key: both.key })).status, 200, "still signs in, to P");
  /* Suspended (0.578): a code can't lift it; their admin can. */
  const refused = await api("join-space", { key: both.key, body: { code: await inviteOf(q.lead) } });
  assert.equal(refused.status, 403);
  assert.equal(refused.json.error, "suspended-here");
  assert.equal((await api("admin-reactivate-user", { key: q.lead.key, body: { handle: both.handle } })).status, 200);
  assert.ok((await api("my-material", { key: both.key })).json.courses.some((/** @type {any} */ c) => c.id === q.course.id));
});

test("a space admin gives a new key only to someone in their space alone", async () => {
  const p = await another("key-p");
  const q = await another("key-q");
  await api("join-course", { key: p.student.key, body: { code: await codeOf(q.teacher, q.course.id) } });
  const refused = await api("admin-reissue-key", { key: q.lead.key, body: { handle: p.student.handle } });
  assert.equal(refused.status, 403);
  assert.equal(refused.json.error, "many-spaces");
  assert.equal((await api("admin-reissue-key", { key: q.lead.key, body: { handle: q.student.handle } })).status, 200);
  assert.equal((await api("admin-reissue-key", { key: admin.key, org: q.id, body: { handle: p.student.handle } })).status, 200);
});

test("practice is counted per space for space admins, and account-wide for Super admin", async () => {
  const p = await another("seen-p");
  const q = await another("seen-q");
  const both = p.student;
  await api("join-course", { key: both.key, body: { code: await codeOf(q.teacher, q.course.id) } });
  assert.equal((await api("practiced", { key: both.key, body: { orgs: [p.id] } })).status, 200);
  const row = async (/** @type {{ key: string }} */ lead) =>
    (await api("admin-overview", { key: lead.key })).json.users.find((/** @type {any} */ u) => u.handle === both.handle);
  assert.ok((await row(p.lead)).lastLearned > 0);
  assert.ok(!(await row(q.lead)).lastLearned);
  const everyone = (await api("admin-everyone", { key: admin.key })).json.people.find((/** @type {any} */ u) => u.handle === both.handle);
  assert.ok(everyone.lastLearned > 0);
  assert.deepEqual(everyone.orgs.sort(), [p.id, q.id].sort());
  /* A space it isn't in is not stamped. */
  await api("practiced", { key: both.key, body: { orgs: [B] } });
  const store = getStore("arabic-courses");
  const rec = JSON.parse(String(await store.get(`user:${both.handle}`, { type: "text" })));
  assert.equal(B in (rec.lastLearnedIn || {}), false);
});

test("a closed space hides its courses; only every space closed locks you out", async () => {
  const p = await another("shut-p");
  const q = await another("shut-q");
  const both = p.student;
  await api("join-course", { key: both.key, body: { code: await codeOf(q.teacher, q.course.id) } });
  assert.equal((await api("admin-archive-org", { key: admin.key, body: { id: q.id } })).status, 200);
  const who = await api("whoami", { key: both.key, params: { org: q.id } });
  assert.equal(who.status, 200);
  assert.equal(who.json.user.org.id, p.id);
  assert.deepEqual(orgIds(who), [p.id]);
  assert.deepEqual((await api("my-material", { key: both.key })).json.courses.map((/** @type {any} */ c) => c.id), [p.course.id]);
  assert.equal((await api("whoami", { key: q.student.key })).json.error, "space-closed");
  assert.equal((await api("admin-reopen-org", { key: admin.key, body: { id: q.id } })).status, 200);
});

test("removing someone in two spaces from one keeps the other; deleting the account leaves a record in each", async () => {
  const p = await another("gone-p");
  const q = await another("gone-q");
  const both = p.student;
  await api("join-course", { key: both.key, body: { code: await codeOf(q.teacher, q.course.id) } });
  /* Q's admin removes them (0.578): only Q goes, and the account stays. */
  assert.equal((await api("admin-remove-member", { key: q.lead.key, body: { handle: both.handle } })).status, 200);
  const still = await api("whoami", { key: both.key });
  assert.equal(still.status, 200);
  assert.deepEqual(orgIds(still), [p.id]);
  const inQ = (await api("admin-overview", { key: q.lead.key })).json.users.find((/** @type {any} */ u) => u.handle === both.handle);
  assert.equal(inQ.suspended.why, "removed");
  /* They can rejoin by course code. */
  assert.equal((await api("join-course", { key: both.key, body: { code: await codeOf(q.teacher, q.course.id) } })).status, 200);
  /* Deleting the account: a Former members record in each space, and the key refused. */
  assert.equal((await api("delete-account", { key: both.key, body: {} })).status, 200);
  assert.ok(handles((await api("admin-overview", { key: p.lead.key })).json.former).includes(both.handle));
  assert.ok(handles((await api("admin-overview", { key: q.lead.key })).json.former).includes(both.handle));
  assert.equal((await api("whoami", { key: both.key })).status, 401);
});

test("deleting a space keeps a member who is also in another", async () => {
  const p = await another("del-p");
  const q = await another("del-q");
  await api("join-course", { key: p.student.key, body: { code: await codeOf(q.teacher, q.course.id) } });
  const gone = await api("admin-delete-org", { key: admin.key, body: { id: q.id, confirm: "del-q" } });
  assert.equal(gone.status, 200, JSON.stringify(gone.json));
  const who = await api("whoami", { key: p.student.key });
  assert.equal(who.status, 200);
  assert.deepEqual(orgIds(who), [p.id]);
  assert.equal((await api("whoami", { key: q.student.key })).status, 401);
});

test("the App admin adds an existing person to a space; nobody else can", async () => {
  const p = await another("add-p");
  const q = await another("add-q");
  const added = await api("admin-add-member", { key: admin.key, body: { handle: p.teacher.handle, org: q.id } });
  assert.equal(added.status, 200, JSON.stringify(added.json));
  assert.deepEqual(added.json.orgs, [p.id, q.id]);
  assert.equal((await api("admin-add-member", { key: admin.key, body: { handle: p.teacher.handle, org: q.id } })).status, 200);
  const store = getStore("arabic-courses");
  const rec = JSON.parse(String(await store.get(`user:${p.teacher.handle}`, { type: "text" })));
  assert.deepEqual(rec.orgs, [p.id, q.id], "no duplicate");
  assert.equal((await api("admin-add-member", { key: q.lead.key, body: { handle: p.student.handle, org: q.id } })).status, 403);
  /* The App admin may add themselves (0.575). */
  assert.equal((await api("admin-add-member", { key: admin.key, body: { handle: admin.handle, org: q.id } })).status, 200);
  /* Into a closed space: no. */
  await api("admin-archive-org", { key: admin.key, body: { id: p.id } });
  assert.equal((await api("admin-add-member", { key: admin.key, body: { handle: q.student.handle, org: p.id } })).status, 403);
  await api("admin-reopen-org", { key: admin.key, body: { id: p.id } });
  /* Someone a space admin removed is put back, with their course. */
  await api("admin-remove-member", { key: q.lead.key, body: { handle: q.student.handle } });
  assert.equal((await api("admin-add-member", { key: admin.key, body: { handle: q.student.handle, org: q.id } })).status, 200);
  assert.ok((await api("my-material", { key: q.student.key })).json.courses.some((/** @type {any} */ c) => c.id === q.course.id));
  assert.ok(!handles((await api("admin-overview", { key: q.lead.key })).json.former).includes(q.student.handle));
});

test("Teaching's list of courses is of the space acted in, for a teacher in two", async () => {
  const p = await another("teach-p");
  const q = await another("teach-q");
  await api("join-space", { key: p.teacher.key, body: { code: await inviteOf(q.lead) } });
  const atP = (await api("my-courses", { key: p.teacher.key, org: p.id })).json.courses.map((/** @type {any} */ c) => c.id);
  const atQ = (await api("my-courses", { key: p.teacher.key, org: q.id })).json.courses.map((/** @type {any} */ c) => c.id);
  assert.deepEqual(atP, [p.course.id]);
  assert.deepEqual(atQ, []);
});

test("the App admin tries a space they are not in as a learner, without joining it (0.574)", async () => {
  const ids = (/** @type {any[]} */ rows) => (rows || []).map((r) => r.id);
  const courses = (await api("my-courses", { key: admin.key, org: B })).json.courses;
  const tried = courses.find((/** @type {any} */ c) => c.id === b.course.id);
  assert.ok(tried, "every course of the tried space is listed");
  assert.equal(tried.role, "student");
  assert.equal(tried.teaching, false);
  assert.equal(tried.studying, true);
  assert.equal(tried.code, undefined);
  assert.equal(tried.teacherCode, undefined);
  assert.ok(ids((await api("my-material", { key: admin.key, org: B })).json.decks).includes(b.deck.id));

  /* At home, neither. */
  assert.ok(!ids((await api("my-courses", { key: admin.key })).json.courses).includes(b.course.id));
  assert.ok(!ids((await api("my-material", { key: admin.key })).json.decks).includes(b.deck.id));

  /* Joining while trying is refused. */
  const code = await codeOf(b.teacher, b.course.id);
  const join = await api("join-course", { key: admin.key, org: B, body: { code } });
  assert.equal(join.status, 403);
  assert.equal(join.json.error, "trying-space");

  /* No roster, no membership. */
  const store = getStore("arabic-courses");
  const course = JSON.parse(String(await store.get(`course:${b.course.id}`, { type: "text" })));
  assert.ok(!course.students.includes(admin.handle));
  const me = JSON.parse(String(await store.get(`user:${admin.handle}`, { type: "text" })));
  const memberOf = Array.isArray(me.orgs) && me.orgs.length ? me.orgs : [me.org || "main"];
  assert.ok(!memberOf.includes(B));

  /* whoami names the App admin's own spaces, and not the tried one. */
  const who = await api("whoami", { key: admin.key, params: { org: B } });
  assert.ok(!orgIds(who).includes(B));
  assert.ok(orgIds(who).length >= 1);
});

test("the super admin in several spaces learns across them, and leaves any but the first (0.575–0.577)", async () => {
  const r = await another("own-r");
  const t = await another("own-t");
  const tried = await another("own-tried");
  for (const sp of [r, t]) {
    assert.equal((await api("admin-add-member", { key: admin.key, body: { handle: admin.handle, org: sp.id } })).status, 200);
    assert.equal((await api("assign-student", { key: admin.key, org: sp.id, body: { courseId: sp.course.id, handle: admin.handle } })).status, 200);
  }
  /* whoami names every space of theirs. */
  const mine = orgIds(await api("whoami", { key: admin.key }));
  assert.ok(mine.includes(r.id) && mine.includes(t.id));
  /* At one of their own, Learning reads across all of them. */
  const ids = (/** @type {any} */ x) => x.json.courses.map((/** @type {any} */ c) => c.id);
  const atR = ids(await api("my-material", { key: admin.key, org: r.id }));
  assert.ok(atR.includes(r.course.id) && atR.includes(t.course.id));
  /* In a space only tried, that space alone. */
  const atTried = ids(await api("my-material", { key: admin.key, org: tried.id }));
  assert.deepEqual(atTried, [tried.course.id]);
  /* Leaving one of them: it goes, with no Former members record; never the first. */
  assert.equal((await api("leave-space", { key: admin.key, org: t.id, body: {} })).status, 200);
  assert.ok(!orgIds(await api("whoami", { key: admin.key })).includes(t.id));
  assert.ok(!handles((await api("admin-overview", { key: t.lead.key })).json.former).includes(admin.handle));
  assert.equal((await api("leave-space", { key: admin.key, body: {} })).status, 400);
});

/*
 * A backup from before spaces, put back after the class moved to one
 * (0.589). Its records say nothing about which space they are in, and one
 * that says nothing reads as Main's: written back as they were, the space's
 * course listed its decks with their counts and not one card reached the
 * teacher or a student. A restore puts such a record in the space it is run
 * from, and places a copy already on the site that names no space there
 * too — nothing else about it changes. One that names its space keeps it.
 */
test("a backup from before spaces goes back into the space, not Main", async () => {
  const store = getStore("arabic-courses");
  /** @param {string} k */
  const read = async (k) => JSON.parse(String(await store.get(k, { type: "text" })));
  /** @param {any} rec */
  const unspaced = (rec) => {
    const { org: _gone, ...rest } = rec;
    return rest;
  };
  const moduleKey = `deck:${b.deck.id}`;
  const cardKey = `card:${b.card.id}`;
  const old = { [moduleKey]: unspaced(await read(moduleKey)), [cardKey]: unspaced(await read(cardKey)) };
  const cardsOf = async () =>
    (await api("my-cards", { key: b.teacher.key })).json.cards.map((/** @type {any} */ c) => c.id);
  const bundled = async () =>
    (await api("my-material", { key: b.student.key })).json.cards.flatMap((/** @type {any} */ x) =>
      x.cards.map((/** @type {any} */ c) => c.id),
    );

  /* What the restore before this one did: written as they were. */
  for (const [k, v] of Object.entries(old)) await store.set(k, JSON.stringify(v));
  assert.ok(!(await cardsOf()).includes(b.card.id), "filed under Main, the card is lost to its teacher");
  assert.ok(!(await bundled()).includes(b.card.id), "and to the course's students");

  /* Put back from the space: into it, which also mends the above. */
  const put = await api("admin-restore-chunk", { key: admin.key, org: B, body: { records: old } });
  assert.equal(put.status, 200, JSON.stringify(put.json));
  assert.equal((await read(cardKey)).org, B);
  assert.equal((await read(moduleKey)).org, B);
  assert.deepEqual(unspaced(await read(cardKey)), old[cardKey], "placed, and nothing else about it changed");
  assert.ok((await cardsOf()).includes(b.card.id), "the teacher has the card again");
  assert.ok((await bundled()).includes(b.card.id), "and the students get it");

  /* Put back from Main by mistake: what is in a space of its own stays. */
  await api("admin-restore-chunk", { key: admin.key, body: { records: old } });
  assert.equal((await read(cardKey)).org, B, "a card in B is not moved to Main");

  /* A card the site has not got goes where the restore is run from; one
     that names its space keeps it. */
  const fresh = { ...old[cardKey], id: "kfromthefile1" };
  const named = { ...old[cardKey], id: "kfromthefile2", org: "main" };
  await api("admin-restore-chunk", {
    key: admin.key, org: B, body: { records: { "card:kfromthefile1": fresh, "card:kfromthefile2": named } },
  });
  assert.equal((await read("card:kfromthefile1")).org, B);
  assert.equal((await read("card:kfromthefile2")).org, "main");
});

/* Last, because it empties every My space in the store (0.719). */
test("My space is deleted: every personal deck and card, and nothing of a space's", async () => {
  const { retireMySpace } = await import("../server/api/courses.js");
  const deck = (await api("create-deck", { key: main.teacher.key, body: { title: "Old draft", lang: "ar-PS", personal: true } })).json.deck;
  const own = (await api("save-card", { key: main.teacher.key, body: { card: card("old-draft"), decks: [deck.id], personal: true } })).json.card;
  const loose = (await api("save-card", { key: b.teacher.key, body: { card: card("old-loose"), decks: [], personal: true } })).json.card;
  assert.ok(deck && own && loose, "the My space material was not made");
  const gone = await retireMySpace();
  assert.ok(gone >= 3, `only ${gone} went`);
  const store = getStore("arabic-courses");
  for (const key of [`deck:${deck.id}`, `card:${own.id}`, `card:${loose.id}`]) {
    assert.equal(await store.get(key, { type: "text" }), null, `${key} is still there`);
  }
  const decks = (await api("my-decks", { key: main.teacher.key })).json.decks;
  assert.ok(!decks.some((/** @type {any} */ d) => d.personal), "a personal deck is still listed");
  const cards = (await api("my-cards", { key: b.teacher.key })).json.cards;
  assert.ok(!cards.some((/** @type {any} */ c) => c.personal), "a personal card is still listed");
  /* The space's own material is untouched. */
  assert.ok(decks.some((/** @type {any} */ d) => d.id === main.deck.id), "the space's deck went too");
  assert.ok(await store.get(`card:${main.card.id}`, { type: "text" }), "the space's card went too");
  /* And a second run finds nothing left. */
  assert.equal(await retireMySpace(), 0);
});

/*
 * Screenshots on a report (0.838): kept beside it, read by the same people
 * who read the report and nobody else, and gone when it goes.
 */
test("a report's screenshots reach whoever reads it, and go with it (0.838)", async () => {
  const c = await another("report-shots");
  const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";
  const base = { kind: "data", cardId: "no-such-card", exercise: "ar2en", language: "ar-PS", prompt: "x" };
  assert.equal((await api("report-flag", { key: c.student.key, body: { ...base, shots: ["data:text/html;base64,PGI+"] } })).status, 400, "only pictures");
  assert.equal((await api("report-flag", { key: c.student.key, body: { ...base, shots: [png, png, png, png] } })).status, 400, "at most three");
  const sent = await api("report-flag", {
    key: c.student.key,
    body: { ...base, shots: [png, png], details: { steps: "23:40 Learning", nonsense: "dropped" } },
  });
  assert.equal(sent.status, 200);
  const id = sent.json.id;
  const shot = (/** @type {string} */ key, /** @type {number} */ n, of = "flag", rid = id) =>
    api("report-shot", { key, params: { of, id: rid, n: String(n) } });

  const listed = (await api("admin-all-reports", { key: admin.key })).json.flags.find((/** @type {any} */ f) => f.id === id);
  assert.equal(listed.shots, 2, "the report says how many, not the pictures themselves");
  assert.deepEqual(listed.details, { steps: "23:40 Learning" }, "only the details the app sends");
  assert.ok(listed.device !== undefined, "and the device, as feedback has it");

  assert.equal((await shot(c.lead.key, 1)).json.data, png, "the space admin reads it");
  assert.equal((await shot(admin.key, 0)).json.data, png, "and the App admin");
  assert.equal((await shot(c.student.key, 0)).status, 404, "not the learner who sent it");
  assert.equal((await shot(c.lead.key, 2)).status, 404, "nothing past what was sent");

  const fb = await api("send-feedback", { key: c.student.key, body: { kind: "broken", note: "It froze", shots: [png] } });
  assert.equal(fb.status, 200);
  assert.equal((await shot(c.lead.key, 0, "feedback", fb.json.id)).status, 404, "feedback is the App admin's alone");
  assert.equal((await shot(admin.key, 0, "feedback", fb.json.id)).json.data, png);

  await api("admin-delete-flags", { key: c.lead.key, body: { flagIds: [id] } });
  assert.equal((await shot(admin.key, 0)).status, 404, "dismissed, the report takes its pictures with it");
  await api("admin-delete-feedback", { key: admin.key, body: { ids: [fb.json.id] } });
  assert.equal((await shot(admin.key, 0, "feedback", fb.json.id)).status, 404);
});
