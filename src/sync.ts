import type { Doc, ExerciseState, Form, Item, Parked, WireDoc } from "./types.ts";
import { mergeMet } from "./variables.ts";
import { formsOf } from "./cards.ts";
import { isTenseForm } from "./tense-skills.ts";
import { mergeReached } from "./path.ts";
import { mergeSavedLog } from "./saved-history.ts";
/*
 * Sync client.
 *
 * Merge strategy: last writer wins, but per exercise state rather than
 * per document. Every exercise state and every item carries an `updated`
 * timestamp; merging keeps whichever side is newer for each one
 * independently. Studying on two devices in the same day only loses
 * something if both touched the same exercise of the same item between
 * syncs — and then the later answer wins, which is the right answer.
 *
 * Merging is idempotent: merging twice gives the same result as once.
 */

const ENDPOINT = "/api/sync";
const CFG_KEY = "arabic-trainer:sync-config";
const TOMBSTONE_DAYS = 180;

/* ---------------- config, kept out of the synced document ---------------- */

/*
 * The passphrase is kept here in plain text alongside its digest, so it
 * can be shown again when setting up another device. It never leaves the
 * device — only the digest is sent — but it does mean anyone with access
 * to this browser profile can read it.
 */
export function loadSyncConfig() {
  try {
    const raw = localStorage.getItem(CFG_KEY);
    if (raw) return { token: "", phrase: "", lastSync: 0, ...JSON.parse(raw) };
  } catch (e) {
    /* nothing saved */
  }
  return { token: "", phrase: "", lastSync: 0 };
}

export function saveSyncConfig(cfg: Record<string, any>) {
  try {
    localStorage.setItem(CFG_KEY, JSON.stringify(cfg));
  } catch (e) {
    /* storage full or blocked */
  }
}

/* The passphrase itself never leaves the device — only its digest. */
export async function tokenFor(passphrase: string) {
  const bytes = new TextEncoder().encode(String(passphrase).trim());
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export function suggestPassphrase() {
  const words = [
    "amber", "cedar", "harbour", "lantern", "meadow", "quartz", "raven", "saffron",
    "thistle", "velvet", "willow", "cobalt", "ember", "fjord", "gable", "indigo",
  ];
  const pick = () => words[Math.floor(Math.random() * words.length)];
  return `${pick()}-${pick()}-${pick()}-${Math.floor(Math.random() * 900 + 100)}`;
}

/* ---------------- merge ---------------- */

/* Progress for one form: each exercise type kept from whichever device
   answered it most recently, so two devices drilling different exercises
   both keep their work. */
function mergeStates(
  sa: Record<string, ExerciseState> = {},
  sb: Record<string, ExerciseState> = {},
  /*
   * When this card was last sent back to the beginning, if it was.
   *
   * A reset writes a blank schedule, which is exactly what the app makes
   * for one that was never stored — so it is left off the wire, and this
   * kept whatever the other side still held. Anything answered before the
   * reset is not evidence any more, so it is dropped rather than merged.
   */
  since = 0,
): Record<string, ExerciseState> {
  const s: Record<string, ExerciseState> = {};
  const live = (st: ExerciseState | undefined) =>
    st && (!since || (st.updated || 0) >= since) ? st : undefined;
  for (const t of new Set([...Object.keys(sa), ...Object.keys(sb)])) {
    const a = live(sa[t]);
    const b = live(sb[t]);
    if (!a && !b) continue;
    if (!a) s[t] = b as ExerciseState;
    else if (!b) s[t] = a;
    else s[t] = (a.updated || 0) >= (b.updated || 0) ? a : b;
  }
  /* And each level's tally (0.833), which every exercise of the level
     carries a copy of: the freshest copy either side holds goes on all of
     them, so a level is not done on one record and undone on the next
     because two devices answered different exercises of it. */
  const freshest = new Map<number, NonNullable<ExerciseState["lv"]>>();
  for (const st of [...Object.values(sa), ...Object.values(sb)]) {
    const lv = live(st)?.lv;
    if (lv && (lv.at || 0) > (freshest.get(lv.l)?.at || 0)) freshest.set(lv.l, lv);
  }
  for (const t of Object.keys(s)) {
    const lv = s[t].lv;
    const best = lv && freshest.get(lv.l);
    if (best && best !== lv && (best.at || 0) > (lv.at || 0)) s[t] = { ...s[t], lv: best };
  }
  return s;
}

function mergeItem(a: Item, b: Item): Item {
  // Text fields, tags, kind and note come from whichever was edited last.
  const base = (a.updated || 0) >= (b.updated || 0) ? a : b;
  const other = base === a ? b : a;
  /* The later of the two resets, which every schedule below is read
     against: a card sent back to the beginning stays there. */
  const reset = Math.max(Number(a.reset) || 0, Number(b.reset) || 0);
  /*
   * And what the learner said about wanting this card next, which is the
   * one fact on the card that is theirs rather than the teacher's.
   *
   * Taken by its own stamp rather than with the rest of the card. Every
   * graded answer stamps the card, so the side that merely answered it was
   * usually the later one — and `...base` then dropped a mark the other
   * device had just set. Where neither side says when, the card that was
   * touched last still decides, which is how every mark written before
   * this reads.
   */
  const spoke = (it: Item) => Number(it.priorityAt) || 0;
  const wants = spoke(a) || spoke(b) ? (spoke(a) >= spoke(b) ? a : b) : base;

  /* Every form of the card carries its own progress, and it merges the
     same way — by form, then by exercise type. Taking the whole list from
     one side threw away the other device's work on any form it had drilled.
     The card's own word is the first of them and merges with the rest; it
     used to be a second piece of code beside this one. */
  const forms = formsOf(base).map((f) => {
    const twin = formsOf(other).find((x) => x.id === f.id);
    if (!twin && !reset) return f;
    return {
      ...f,
      s: mergeStates(f.s, twin ? twin.s : {}, reset),
      ...metOf(f, twin || f, reset),
    };
  }).concat(
    /* And a verb's tenses held as skills that only the other side has — a
       device on an older build answered the card last, and knows nothing
       of them. They are the learner's work, not the teacher's wording, so
       they are kept rather than taken from whichever side was edited last.
       See tense-skills.ts. */
    formsOf(other)
      .filter((f) => isTenseForm(f) && !formsOf(base).some((x) => x.id === f.id))
      .map((f) => (reset ? { ...f, s: mergeStates(f.s, {}, reset) } : f)),
  );

  /* The lines of a dialog, for the same reason: each carries its own
     progress, and a device that drilled line three has work the other one
     has not seen. The wording comes from whichever side was edited last,
     as everything else on the card does. */
  const lines = (base.lines || []).map((ln) => {
    const twin = (other.lines || []).find((x) => x.id === ln.id);
    if (!twin && !reset) return ln;
    return {
      ...ln,
      s: mergeStates(ln.s, twin ? twin.s : {}, reset),
      ...metOf(ln, twin || ln, reset),
    };
  });

  return {
    ...base,
    forms,
    ...(lines.length ? { lines } : null),
    /* Both of the facts that are the learner's own rather than the
       card's, each taken by its own stamp — see above. */
    ...(reset ? { reset } : null),
    ...(wants.priorityAt
      ? { priority: !!wants.priority, priorityAt: wants.priorityAt }
      : wants.priority
      ? { priority: true }
      : { priority: undefined }),
  };
}

/*
 * Which of a frame's values each device has met, merged.
 *
 * A record of how far a hole has been filled with each value, and a
 * high-water mark per key — so the merge is a max, which is the same
 * answer whichever device arrives first and the same answer again if it
 * arrives twice. Spread rather than assigned, so a form that has no such
 * record does not start carrying an empty one. */
const metOf = (
  a: Form,
  b: Form,
  /* A reset clears this too — which of a sentence's blanks has been filled
     with which word is something the app learnt about this learner. There
     is no stamp inside the record to read, so the whole of it goes: the
     reset side carries none, and taking the other side's would be putting
     back what was just cleared. */
  reset = 0,
): { met?: Record<string, number> } => {
  if (reset) return {};
  const met = mergeMet(a && a.met, b && b.met);
  return met ? { met } : {};
};

/**
 * @param remote  Whatever came back, which may be from an older build.
 * @param now     The time old deletions and set-aside work are aged against:
 *                the server's clock when the merge is a sync, so a device
 *                whose own clock is far ahead cannot age them out early
 *                (0.580, audit finding 10). A merge with no server in it —
 *                an imported file, a document set aside at log out — uses
 *                this device's.
 */
export function mergeData(local: Doc, remote: WireDoc | null, now: number = Date.now()): Doc {
  if (!remote || !Array.isArray(remote.items)) return local;

  /* --- items --- */
  const mine = new Map((local.items || []).map((it) => [it.id, it]));
  const merged = [];
  const seen = new Set();

  for (const theirs of remote.items) {
    const ours = mine.get(theirs.id);
    merged.push(ours ? mergeItem(ours, theirs) : theirs);
    seen.add(theirs.id);
  }
  for (const ours of local.items || []) {
    if (!seen.has(ours.id)) merged.push(ours);
  }

  /* --- deletions --- */
  const tombstones = { ...(remote.tombstones || {}) };
  for (const [id, ts] of Object.entries(local.tombstones || {})) {
    tombstones[id] = Math.max(ts, tombstones[id] || 0);
  }
  const cutoff = now - TOMBSTONE_DAYS * 86400000;
  for (const id of Object.keys(tombstones)) {
    if (tombstones[id] < cutoff) delete tombstones[id];
  }
  // A deletion wins unless the item was edited after it was deleted.
  const items = merged.filter(
    (it) => !(tombstones[it.id] && tombstones[it.id] >= (it.updated || 0))
  );

  /*
   * --- the drawer of withdrawn work ---
   *
   * Union by card, and where both sides have one the later parking wins:
   * a device that saw the card go away holds what it had, and a device
   * that never saw it has nothing to add. It is pruned on the same
   * schedule as the headstones, so a card gone for good does not sit here
   * for ever.
   */
  const parked: Record<string, Parked> = { ...(remote.parked || {}) };
  for (const [id, saved] of Object.entries(local.parked || {})) {
    const had = parked[id];
    if (!had || (saved.at || 0) >= (had.at || 0)) parked[id] = saved;
  }
  for (const id of Object.keys(parked)) {
    if ((parked[id].at || 0) < cutoff) delete parked[id];
  }

  /* --- activity log: max per day, so re-merging can't inflate it --- */
  const log = { ...(remote.log || {}) };
  for (const [day, n] of Object.entries(local.log || {})) {
    log[day] = Math.max(n, log[day] || 0);
  }

  /* --- and the prep's share of it, by the same rule --- */
  const prepLog = { ...(remote.prepLog || {}) };
  for (const [day, n] of Object.entries(local.prepLog || {})) {
    prepLog[day] = Math.max(n, prepLog[day] || 0);
  }

  /* --- and what the ladder did, by the same rule, one count at a time.
     Adding them would double a day every time a device synced twice; the
     larger of the two is the honest answer, and it is what the cards
     themselves will bear out. A day recorded on the phone and not on the
     laptop survives either way round. --- */
  const moves: Record<string, { up: number; cleared: number; learnt: number }> = {};
  for (const day of new Set([...Object.keys(remote.moves || {}), ...Object.keys(local.moves || {})])) {
    const a = (remote.moves || {})[day] || { up: 0, cleared: 0, learnt: 0 };
    const b = (local.moves || {})[day] || { up: 0, cleared: 0, learnt: 0 };
    moves[day] = {
      up: Math.max(a.up || 0, b.up || 0),
      cleared: Math.max(a.cleared || 0, b.cleared || 0),
      learnt: Math.max(a.learnt || 0, b.learnt || 0),
    };
  }

  /* --- where the saved sessions stood: the later line of a day wins --- */
  const savedLog = mergeSavedLog(local.savedLog, remote.savedLog);

  /* --- settings: whichever was changed last --- */
  const settings =
    (local.settingsUpdated || 0) >= (remote.settingsUpdated || 0)
      ? local.settings
      : remote.settings;
  /* --- but a course path's reached units, by union (0.615) ---
     The one exception to last-writer-wins: a unit that has opened for a
     learner must never lock again, and a device that last synced before
     it opened would otherwise take it back. Only where either side has
     one, so a document with no path merges exactly as before. See
     mergeReached in path.ts. */
  const localReached = local.settings && local.settings.pathReached;
  const remoteReached = remote.settings && remote.settings.pathReached;
  const reachedNow = localReached || remoteReached ? { pathReached: mergeReached(localReached, remoteReached) } : null;

  return {
    ...local,
    items,
    tombstones,
    parked,
    log,
    prepLog,
    moves,
    savedLog,
    settings: { ...local.settings, ...settings, ...reachedNow },
    settingsUpdated: Math.max(local.settingsUpdated || 0, remote.settingsUpdated || 0),
  };
}

/* ---------------- transport ---------------- */

/* A hung request would leave the sync dot spinning until the app is
   reloaded; past the deadline it counts as a failed sync and the next
   one starts clean. */
const SYNC_TIMEOUT_MS = 30000;

async function fetchT(url: string, opts: RequestInit = {}) {
  const abort = new AbortController();
  const deadline = setTimeout(() => abort.abort(), SYNC_TIMEOUT_MS);
  try {
    return await fetch(url, { ...opts, signal: abort.signal });
  } finally {
    clearTimeout(deadline);
  }
}

/** The server's clock, from an answer's Date header, or null. */
export function serverTimeOf(res: { headers?: { get?: (h: string) => string | null } } | null): number | null {
  const said = res && res.headers && typeof res.headers.get === "function" ? res.headers.get("date") : null;
  const at = said ? Date.parse(said) : NaN;
  return Number.isFinite(at) ? at : null;
}

async function pull(token: string) {
  const res = await fetchT(ENDPOINT, { headers: { "x-sync-token": token } });
  if (res.status === 401) throw new Error("bad-passphrase");
  if (!res.ok) throw new Error(`pull-failed-${res.status}`);
  return { ...(await res.json()), serverNow: serverTimeOf(res) };
}

async function push(token: string, etag: string | null, data: Doc) {
  const res = await fetchT(ENDPOINT, {
    method: "POST",
    headers: { "x-sync-token": token, "content-type": "application/json" },
    body: JSON.stringify({
      etag,
      data,
      /*
       * Whether this device means to send nothing.
       *
       * The server refuses a push that would empty a document that is not
       * empty, because the only way to reach that is a merge that lost
       * everything — a device with nothing on it pulls first, so what it
       * sends carries whatever was there. A learner who has genuinely
       * removed every card has the headstones to show for it, and that is
       * what this says.
       */
      allowEmpty:
        !(data.items || []).length && Object.keys(data.tombstones || {}).length > 0,
    }),
  });
  if (res.status === 409) {
    const body = await res.json().catch(() => null);
    /* Two different refusals share the code. A conflict is retried; a push
       that would empty the document is a bug on this device and retrying
       it would only ask again. */
    if (body && body.error === "would-empty") throw new Error("would-empty");
    return { conflict: true };
  }
  if (res.status === 401) throw new Error("bad-passphrase");
  /* Said by name, so the app can explain it rather than reporting that
     sync failed for no stated reason. A document past the limit never
     syncs again until it is smaller, which is worth saying out loud. */
  if (res.status === 413) throw new Error("too-large");
  if (!res.ok) throw new Error(`push-failed-${res.status}`);
  return res.json();
}

/* ---------------- size ----------------

   Every form carries one state per exercise type, six in all, and most of
   them have never been touched. Writing those out cost about 4KB per card
   and put a hard ceiling near a thousand cards, at which point the server
   refused the document and sync failed for good. A state that has never
   been answered is exactly what the app makes for a missing one on load, so
   it is left out here and recreated there. In memory every state is always
   present; only what is stored and sent is sparse. */

export function isFreshState(s: ExerciseState | null | undefined) {
  return (
    !s ||
    (s.phase === "new" &&
      !s.reps &&
      !s.lapses &&
      !s.skips &&
      !s.near &&
      !s.hints &&
      !s.updated &&
      !(s.hist && s.hist.length))
  );
}

export function compactStates(s?: Record<string, ExerciseState>): Record<string, ExerciseState> {
  const out: Record<string, ExerciseState> = {};
  for (const [t, st] of Object.entries(s || {})) if (!isFreshState(st)) out[t] = st;
  return out;
}

export function compactItem(it: Item): Item {
  const lines = it.lines;
  return {
    ...it,
    forms: formsOf(it).map((f) => ({ ...f, s: compactStates(f.s) })),
    /* A scene's lines carry states the same way, and a scene is several
       forms' worth of them. Left out where there are none, so an ordinary
       card does not start travelling with an empty list. */
    ...(lines ? { lines: lines.map((ln) => ({ ...ln, s: compactStates(ln.s) })) } : null),
  };
}

/* Strip anything device-specific before it goes up, and every state that
   says nothing. */
function forWire(data: Doc): Doc {
  return {
    version: data.version,
    items: (data.items || []).map(compactItem),
    tombstones: data.tombstones || {},
    parked: data.parked || {},
    log: data.log || {},
    prepLog: data.prepLog || {},
    moves: data.moves || {},
    savedLog: data.savedLog || {},
    settings: data.settings,
    settingsUpdated: data.settingsUpdated || 0,
  };
}

/*
 * One round trip: pull, merge, push. Returns the merged document and
 * whether it differs from what we had, so the caller can adopt it.
 */
/*
 * The limit the server refuses a document past, and the point at which it
 * is worth saying so.
 *
 * Past the limit, sync stops for good: everything a learner does after it
 * stays on one device, and all they were told was that sync failed. The
 * warning exists so that the first they hear of it is not the day they lose
 * a phone. In bytes, which is what the server counts — measured by length
 * it was counting UTF-16 units, so a document written in Arabic hit the
 * ceiling at roughly half the size of one written in Latin letters.
 */
export const MAX_DOC_BYTES = 4 * 1024 * 1024;
const WARN_AT = 0.75;

/*
 * And the ceiling on this side of the wire, which is the lower of the two
 * and was never checked.
 *
 * The document is kept in the browser's ordinary key-value store, which
 * the common browsers cap around five megabytes of UTF-16 — and it shares
 * that cap with the account, the sync settings, the courses and the queue
 * of work waiting to go up. A document that outgrows it does not fail to
 * sync; it fails to *save*, on a device that goes on showing every answer
 * as though it had been recorded.
 *
 * Measured in UTF-16 units here on purpose, because that is what the store
 * counts, where the server counts bytes. The same Arabic document is
 * therefore nearer the server's limit and further from this one, which is
 * exactly why both have to be asked rather than one standing in for the
 * other.
 */
export const MAX_LOCAL_UNITS = 5 * 1024 * 1024;
/* Earlier than the wire's warning: this failure is quieter, and the way
   out of it — removing recordings — takes longer than one sitting. */
const LOCAL_WARN_AT = 0.7;

/**
 * How big the document is, against both of the limits it has to live
 * under, and whether either is close enough to be worth saying.
 */
export function docSize(data: Doc): {
  bytes: number;
  limit: number;
  tight: boolean;
  units: number;
  localLimit: number;
  localTight: boolean;
} {
  const wire = JSON.stringify(forWire(data));
  const bytes = new TextEncoder().encode(wire).length;
  /* What the device stores is the document, not the wire form — but the
     two differ only in the fields sync leaves behind, so the wire form is
     a fair and cheap measure of it. */
  const units = wire.length;
  return {
    bytes,
    limit: MAX_DOC_BYTES,
    tight: bytes > MAX_DOC_BYTES * WARN_AT,
    units,
    localLimit: MAX_LOCAL_UNITS,
    localTight: units > MAX_LOCAL_UNITS * LOCAL_WARN_AT,
  };
}

export async function syncOnce(local: Doc, token: string) {
  let { etag, data: remote, lost, serverNow } = await pull(token);
  let merged = mergeData(local, remote, serverNow ?? Date.now());

  let result = await push(token, etag, forWire(merged));

  // Someone else wrote between our read and our write — redo it once.
  if (result.conflict) {
    const again = await pull(token);
    if (again.serverNow != null) serverNow = again.serverNow;
    merged = mergeData(merged, again.data, serverNow ?? Date.now());
    if (again.lost) lost = again.lost;
    result = await push(token, again.etag, forWire(merged));
    if (result.conflict) throw new Error("conflict");
  }

  const changed = JSON.stringify(forWire(local)) !== JSON.stringify(forWire(merged));
  /*
   * `lost` where the shared copy could not be read and this sync replaced
   * it. Worth telling the learner: what was on this device is safe, and
   * anything another device had synced and this one never pulled went with
   * it. "recovered" is the copy behind it standing in, "unreadable" is
   * nothing left to stand in.
   */
  return { merged, changed, lost: (lost as string) || "", serverNow: (serverNow as number | null) ?? null };
}

/* ---------------- when ----------------

   A round trip is the whole document both ways: pulled, merged and pushed
   back, on the order of a megabyte each way once there are a few hundred
   cards. It used to run four seconds after every change, and every answer
   is a change, so a session was a sync per question. The radio that
   carries it never got to rest, and phones grew warm in the hand.

   Nothing waits on it. An answer is on this device the moment it is given;
   the shared copy is for the learner's other devices, and for a phone that
   is lost. So while questions are being answered the first change after a
   sync arms the next one a few minutes out, and the answers after it ride
   along rather than pushing it back. The app sends sooner where it matters:
   when the session stops asking and when the app is put away, which are
   the moments another device might be picked up. Outside a session a change
   goes up a few seconds after the last of a run of them, as it always did. */

/** After a change outside a session, once a run of them has stopped. */
export const SYNC_SOON_MS = 4000;
/** At most this often while questions are being answered. */
export const SESSION_SYNC_MS = 3 * 60 * 1000;
/** Once a session stops asking: long enough for its last screen to draw. */
export const SESSION_END_SYNC_MS = 1500;

/**
 * When the round trip for a change just made should go, and whether one
 * already waiting covers it — which, inside a session, it does.
 */
export function syncAfterChange(answering: boolean): { wait: number; keep: boolean } {
  return answering
    ? { wait: SESSION_SYNC_MS, keep: true }
    : { wait: SYNC_SOON_MS, keep: false };
}

/* ------------------------------------------------------------------
   Clip transport

   Clips are immutable and addressed by id. A sync fetches anything the
   document references that isn't on this device from the learner's own
   store, where recordings made by builds before the teaching space were
   kept.

   It no longer sends anything there (0.659). Every recording a card can
   name is on the server with the course or the personal card it belongs
   to, the same as a picture, so copying each one into every learner's own
   store again protected nothing and cost every learner the upload.
   ------------------------------------------------------------------ */

export async function pullClip(token: string, id: string) {
  const res = await fetchT(`${ENDPOINT}?audio=${encodeURIComponent(id)}`, {
    headers: { "x-sync-token": token },
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`clip-pull-${res.status}`);
  const body = await res.json();
  return body.data || null;
}

export async function pushClip(token: string, id: string, dataUrl: string) {
  const res = await fetchT(`${ENDPOINT}?audio=${encodeURIComponent(id)}`, {
    method: "POST",
    headers: { "x-sync-token": token, "content-type": "application/json" },
    body: JSON.stringify({ data: dataUrl }),
  });
  if (!res.ok) throw new Error(`clip-push-${res.status}`);
  return true;
}

/* ---------------- what is waiting to go up ---------------- */

/*
 * What the learner has changed here that no sync has carried yet (0.663).
 *
 * Kept as a list rather than worked out from timestamps. The count used to
 * compare each card's stamps with the moment of the last sync, which read
 * a course refresh — it rebuilds and stamps every course card — as a
 * change made here ("301 cards to sync" after a teacher added one), and
 * could miss changes after a sync with a device whose clock was ahead.
 *
 * Now the one place the learner's changes go through (persist, in the
 * trainer) notes which cards it changed; a sync or a course refresh never
 * goes through it. `other` is a change that is not a card — a setting —
 * which the You menu says as "Changes to sync" when nothing else waits.
 *
 * `sending` is what a trip in flight carries: let go when it lands, put
 * back if it fails. Kept beside the sync config, so a change made and not
 * yet sent is still counted after a reload.
 */
export interface Pending {
  cards: string[];
  other: boolean;
  sending: string[];
  otherSending: boolean;
}

const PENDING_KEY = "arabic-trainer:sync-pending";
export const NO_PENDING: Pending = { cards: [], other: false, sending: [], otherSending: false };

export function loadPending(): Pending {
  try {
    const raw = JSON.parse(localStorage.getItem(PENDING_KEY) || "null");
    if (!raw || typeof raw !== "object") return NO_PENDING;
    /* A trip that was in flight when the app went away did not land. */
    return pendingFailed({
      cards: Array.isArray(raw.cards) ? raw.cards.map(String) : [],
      other: !!raw.other,
      sending: Array.isArray(raw.sending) ? raw.sending.map(String) : [],
      otherSending: !!raw.otherSending,
    });
  } catch (e) {
    return NO_PENDING;
  }
}

export function savePending(p: Pending) {
  try {
    localStorage.setItem(PENDING_KEY, JSON.stringify(p));
  } catch (e) {
    /* storage full or blocked: counted for this launch only */
  }
}

/** The cards a change made here altered, added or removed: compared by
    content where a card was replaced, so one handed back unchanged is not
    counted. And whether anything besides the cards changed. */
export function changesBetween(prev: Pick<Doc, "items">, next: Pick<Doc, "items">): { cards: string[]; other: boolean } {
  const before = new Map((prev.items || []).map((it) => [it.id, it]));
  const after = new Set<string>();
  const cards: string[] = [];
  for (const it of next.items || []) {
    after.add(it.id);
    const was = before.get(it.id);
    if (was === it) continue;
    if (!was || JSON.stringify(was) !== JSON.stringify(it)) cards.push(it.id);
  }
  for (const id of before.keys()) if (!after.has(id)) cards.push(id);
  let other = false;
  const keys = new Set([...Object.keys(prev), ...Object.keys(next)]);
  for (const k of keys) {
    if (k === "items") continue;
    const a = (prev as Record<string, unknown>)[k];
    const b = (next as Record<string, unknown>)[k];
    if (a !== b && JSON.stringify(a) !== JSON.stringify(b)) {
      other = true;
      break;
    }
  }
  return { cards, other };
}

/** A change made here, added to what waits. */
export function pendingAdd(p: Pending, change: { cards: string[]; other: boolean }): Pending {
  if (!change.cards.length && !change.other) return p;
  return {
    ...p,
    cards: [...new Set([...p.cards, ...change.cards])],
    other: p.other || change.other,
  };
}

/** A trip sets out with everything waiting. */
export function pendingSetOut(p: Pending): Pending {
  return {
    cards: [],
    other: false,
    sending: [...new Set([...p.sending, ...p.cards])],
    otherSending: p.otherSending || p.other,
  };
}

/** It landed: what it carried is sent. */
export function pendingSent(p: Pending): Pending {
  return { ...p, sending: [], otherSending: false };
}

/** It did not: what it carried waits again. */
export function pendingFailed(p: Pending): Pending {
  return {
    cards: [...new Set([...p.sending, ...p.cards])],
    other: p.other || p.otherSending,
    sending: [],
    otherSending: false,
  };
}

/** How many cards wait, and whether anything else does. */
export function pendingCount(p: Pending): { cards: number; other: boolean } {
  return { cards: new Set([...p.cards, ...p.sending]).size, other: p.other || p.otherSending };
}

/*
 * When a sync happened, the way you would say it: "today at 14:32",
 * "yesterday at 09:10", then "3 Nov at 09:10", with the year only when it
 * is not this one.
 */
export function syncedWhen(ms: number, at: number = Date.now()): string {
  if (!ms) return "";
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "";
  const time = d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const day = new Date(at);
  day.setHours(0, 0, 0, 0);
  if (ms >= day.getTime()) return `today at ${time}`;
  day.setDate(day.getDate() - 1);
  if (ms >= day.getTime()) return `yesterday at ${time}`;
  const date = d.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(d.getFullYear() === new Date(at).getFullYear() ? null : { year: "numeric" }),
  });
  return `${date} at ${time}`;
}

const count = (n: number, one: string) => (n ? `${n} ${n === 1 ? one : `${one}s`}` : "");
const joined = (parts: string[]) =>
  parts.length < 2 ? parts.join("") : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;

/*
 * What the You menu says about sync (0.655): where it has got to, and
 * under that when the last one was and what is waiting for the next.
 *
 * It used to name what went wrong instead — "Sync failed", for most things
 * — which said there was trouble and nothing about what was at stake. The
 * trouble is now the bar at the foot of the app, with Retry; this answers
 * "am I losing anything, and since when?".
 *
 * Offline comes first because it explains everything under it, and it
 * says where the work is rather than only what is missing.
 */
export function syncLine({
  trying = false,
  offline = false,
  busy = false,
  failed = false,
  lastSync = 0,
  reports = 0,
  cards = 0,
  pictures = 0,
  clips = 0,
  other = false,
  at = Date.now(),
}: {
  trying?: boolean;
  offline?: boolean;
  /** A sync, or anything Sync now started, is under way. */
  busy?: boolean;
  /** The last one failed. */
  failed?: boolean;
  lastSync?: number;
  reports?: number;
  cards?: number;
  /** Pictures and recordings added offline in the card editor (0.659). */
  pictures?: number;
  clips?: number;
  /** Something besides these waits — a setting changed (0.663). */
  other?: boolean;
  at?: number;
}): { main: string; sub: string } {
  if (trying) return { main: "Practice here stays on this device", sub: "" };
  const waiting = joined(
    [count(reports, "report"), count(cards, "card"), count(pictures, "picture"), count(clips, "recording")].filter(Boolean),
  );
  /* Said only when nothing countable waits, so "Up to date" is never
     said while something does (0.663). */
  const toSync = waiting ? `${waiting} to sync` : other ? "changes to sync" : "";
  const when = lastSync ? `last synced ${syncedWhen(lastSync, at)}` : "";
  /* Parts joined with a dot, the first of them capitalised. */
  const line = (...parts: string[]) => {
    const t = parts.filter(Boolean).join(" · ");
    return t.charAt(0).toUpperCase() + t.slice(1);
  };
  if (offline) return { main: "Offline — your work is saved on this device", sub: line(toSync, when) };
  if (busy) return { main: "Syncing now", sub: line(when) };
  if (!lastSync) return { main: "Not synced yet", sub: line(toSync) };
  if (toSync) return { main: line(toSync), sub: line(when) };
  /* A sync that failed with nothing of this device's waiting has still not
     brought down what the other devices did, so not "up to date". */
  return { main: failed ? "Nothing waiting to sync" : "Up to date", sub: line(when) };
}

/* Every recording id the document refers to, across items, their forms and
   the lines of a dialog. A line's recording is a recording like any other:
   left out of here it would be dropped from the device it was made on. */
/** @param data  Only the items are read, so a partial document will do. */
export function clipIdsIn(data: WireDoc) {
  const ids = [];
  for (const it of data.items || []) {
    /* The card's own word and each of its forms, which is what formsOf
       hands out in one list. */
    for (const f of formsOf(it)) for (const r of f.recs || []) ids.push(r.id);
    for (const ln of it.lines || []) {
      for (const r of ln.recs || []) ids.push(r.id);
    }
  }
  return ids;
}

/*
 * This device's recordings, as the two things fetching them needs to ask.
 * Passed in rather than imported: what a clip is stored in differs between
 * the app (IndexedDB) and a test (a Map), and this module has no business
 * knowing which.
 */
export interface ClipStore {
  /** Must only look at this device's store: no network, and nothing
      created as a side effect. */
  hasLocal: (id: string) => boolean | Promise<boolean>;
  writeLocal: (id: string, url: string) => void | Promise<void>;
}

/* Clips the server said it doesn't have. Remembered for this session only,
   so one sync's worth of 404s isn't asked again on the next — but a clip
   uploaded from another device later is still found after a reload. */
const KNOWN_MISSING = new Set();

/**
 * Reconcile clips after the document has merged. Returns counts so the
 * caller can report progress.
 * @param data  Only the items are read, so a partial document will do.
 */
export async function syncClips(
  token: string,
  data: WireDoc,
  { hasLocal, writeLocal }: ClipStore,
) {
  const ids = clipIdsIn(data);
  let pulled = 0;

  /* Clips are small and independent, so a fresh device fetching a course's
     worth of recordings shouldn't queue them one behind another. A few at a
     time keeps it quick without hammering the endpoint. */
  const queue = ids.slice();
  const worker = async () => {
    for (;;) {
      const id = queue.shift();
      if (id === undefined) return;
      try {
        const here = await hasLocal(id);
        if (!here) {
          if (KNOWN_MISSING.has(id)) continue;
          const url = await pullClip(token, id);
          if (url) {
            await writeLocal(id, url);
            pulled += 1;
            KNOWN_MISSING.delete(id);
          } else {
            KNOWN_MISSING.add(id);
          }
        }
      } catch (e) {
        /* leave it for the next sync */
      }
    }
  };
  await Promise.all(Array.from({ length: Math.min(5, ids.length || 1) }, worker));
  return { pulled };
}

/**
 * Take in whatever a document holds, then delete it.
 *
 * For the one caller: a document left behind under a private key an older
 * build used, once this device has synced under the shared one. That used
 * to be deleted on the assumption it held nothing this device lacked —
 * true of this device's own old key, and not true if another device had
 * synced progress under the same passphrase that this one never pulled. It
 * was deleted without ever being read.
 *
 * So it is read first and merged in, and the caller is handed the result to
 * adopt. The delete happens either way: a document that cannot be read is
 * a document with nothing to lose.
 */
export async function drainRemote(token: string, local: Doc): Promise<Doc> {
  let merged = local;
  try {
    const { data, serverNow } = await pull(token);
    merged = mergeData(local, data, serverNow ?? Date.now());
  } catch (e) {
    /* Nothing readable there, which is the ordinary case. */
  }
  await forgetRemote(token);
  return merged;
}

export async function forgetRemote(token: string) {
  await fetchT(ENDPOINT, { method: "DELETE", headers: { "x-sync-token": token } });
}
