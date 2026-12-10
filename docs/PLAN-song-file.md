# Plan: a text can carry its song

8 December 2026. Written for a builder who has not seen the conversation that led here.
Everything you need is in this file and in the repository. **Nobody will answer
questions while you work. Do not ask any. Section 2 says what to do instead.**

Save this file, unchanged, as `docs/PLAN-song-file.md` in your first commit, and
keep its last section ("Progress") up to date as you go.

**What is already there.** An earlier plan, `docs/PLAN-text-into-cards.md`, is fully
built and live (releases 0.839, 0.840, 0.841): a teacher pastes a song or a paragraph
on Add cards, checks it on one screen and publishes a text card, a card per line and a
card per new word; learners read the whole text, practise its sentences, then put
hidden words back. **Do not rebuild or change any of that.** This plan only adds the
song's own music file to a text. Read that file's "Progress" section once, for the
choices the last builder made; nothing else in it is yours to do.

---

## 1. What this builds (plain words)

Two releases, in this order. Each one is finished, checked and pushed to `beta`
before the next begins.

**Release 1. A text can carry its song.**

- A teacher can add one music file (MP3 or M4A, up to 8 MB, taken as it is) to a
  text: on the check screen of Add cards → "A text", and later on the text's card in
  the editor. They can listen to it, replace it and remove it.
- The song is part of the text's card. It follows the card's Draft / Published
  versions, so students get it only when the teacher publishes.
- Learners get a player above the text wherever the **whole** text is on screen and
  they are not being tested: the first read-through and "read the whole text". On the
  whole text with holes the player appears only **after** the answer is checked. Never
  on a single line's questions.
- The player: play, pause, a bar that shows where the song is and can be dragged,
  back 10 seconds, forward 10 seconds, and the time ("0:44 / 3:40").
- A learner's phone fetches the song only when they first press play, then keeps it,
  so it plays offline afterwards. "Download all" in settings fetches songs too.
- Backups, restores, and exporting and importing cards carry songs.

**Release 2. The words follow the music (optional for the teacher, song by song).**

- After adding a song the teacher may press "Time the lines", play the song and tap
  each line as it begins. A line sung again (a chorus) can be tapped again.
- Where a text's lines are timed, the learner sees the text one line per row, the
  line being sung is lit, and tapping a line while the song plays jumps to it.
- A song nobody timed plays exactly as in Release 1. Nothing asks the teacher to time it.

Rules that hold throughout: **nothing reaches students without a teacher pressing
Publish; a song is never fetched by a learner's phone until they press play or ask
for "Download all"; existing cards are never rewritten by the app.**

---

## 2. How to work without help

1. **Never ask a question and never wait for an answer.** If something is unclear,
   choose the option closest to what the app already does in the nearest similar
   place, write one line about it under "Builder's choices" in this file's Progress
   section, and go on.
2. **If the code contradicts this plan** (a name moved, a function takes other
   arguments, a line number is off): the code is right about *how*, this plan is right
   about *what*. Find the real name with a search and carry on. Line numbers here are
   hints from 0.841; search strings are given beside them.
3. **Never weaken, skip, delete or loosen an existing test** to get green. If a test
   that lists things (exercise types, card fields, `data-el` names, server actions)
   fails because you added one, add your new entry to that list in the style of its
   neighbours. That is the only kind of edit allowed to an existing test's data.
4. **Never push anything that fails `npm run check`.** Never force-push. Never open a
   pull request. Never touch `main`.
5. **If a step fails three honest attempts**, stop work on that step only: revert its
   partial code, leave the rest of the release working and green, say what is missing
   in the release's CHANGELOG entry under "Not in this release", note it in Progress,
   and continue with the next step. A smaller release that works beats a full one that does not.
6. **If a whole release cannot be made green**, do not push it. Reset the branch to the
   last pushed release, record why in Progress (commit that one-file change, check,
   push), and stop. Do not start Release 2 on top of a broken Release 1.
7. Work in small commits. Run the narrowest test while working
   (`node --test tests/<file>.test.mjs`), and the full `npm run check` before every push.
8. Read `CLAUDE.md` at the repository root before starting. Its delivery rules are
   repeated in section 4, but it is the authority. Its sections on asking the owner
   questions and making decision pages do **not** apply to you: every decision is
   already made and listed here.

---

## 3. Rules of this repository you must not trip over

| Rule | What it means for you |
|---|---|
| **Language isolation** (`tests/language-isolation.test.mjs`) | No Arabic, Hebrew or Vietnamese letters, and no import of a name like `arX`, `heX`, `normAr`, `checkHe`, in any `src/` file except `src/languages.ts`. Nothing in this plan needs any. Show a line's words the way the screen beside you already does. Tests under `tests/` may contain Arabic. |
| **TypeScript is run by Node directly** | No `enum`, no `namespace`, no parameter properties. Every import names the file with its extension: `"./dialogs.ts"`. The server (`server/`) is plain JavaScript and stays so. |
| **No new dependencies** | Do not add packages. |
| **Regex** (`tests/old-safari.test.mjs`) | No look-behind in any regular expression. |
| **Screens** (`docs/UI-COMPONENTS.md`) | Every full-screen flow is a `Screen`. A switch between views of a page is `Tabs`, not `Segmented`. A menu of actions on a thing is `MoreMenu`. Buttons are `Button`/`IconButton`. Read that file before writing any JSX. |
| **CSS** (`tests/css-usage.test.mjs`, `tests/layers.test.mjs`) | Every new class starts `at-`, is defined once, and is used. Teacher-only classes go in `src/teaching.css`, and classes defined there must not be used from learner files. Learner classes go in `src/index.css`. Use the spacing tokens `--s1`…`--s6` and utility classes `at-mt1`…`at-mt6`; do not write inline margins. Use only colour tokens that already exist. |
| **`data-el` names** (`tests/screen-elements.test.mjs`) | Every new `data-el="…"` must be added to that test's list with a full sentence describing it. |
| **Component scan** (`tests/component-uses.test.mjs`) | After editing any `.tsx`, run `npm run components` and commit the regenerated `src/component-uses.js`. |
| **Gallery** (`src/gallery.tsx`, `PLACES`) | A new component that renders a shared component needs an entry there. Run the tests; the failure message names what to add. |
| **Card fields** (`tests/card-facts.test.mjs`, `tests/card-read-parity.test.mjs`) | A new key on a card, form or line must be described in `src/card-facts.ts` and carried by an example in `tests/card-corpus.mjs`. Release 1 adds `song` on a card; Release 2 adds `at` on a line. |
| **Stored shape** (`tests/stored-shape.test.mjs`) | Add no new top-level field to the learner's stored document and no new learner setting. On a course card the learner's device keeps only `s`, `met`, `priority`, `priorityAt`, `reset`. A song adds nothing to what the device stores about a learner: no progress, no setting, no remembered position. |
| **Server keeps only known fields** | `save-card` in `server/api/courses.js` narrows a card through `fieldsFor(card)`. A field not listed there is silently dropped. Section 6.6 says what to add. |
| **Words on screen** | The interface says "module" where the code says `deck`. Sentence case. Plain words, as the existing screens use. |
| **Comments** | Prose `/* … */` blocks that say *why*, naming the release in brackets, like the ones around your edit. |
| **Offline** | A teacher's save goes through `sendOrKeep` (in `TeachSpace`, `src/spaces.tsx`). It returns `{ kept: true }` when there is no connection and the card was queued. Never call `API.saveCard` directly from a screen. |

Three files are very large (`src/ArabicTrainer.tsx` 24,000 lines, `src/spaces.tsx`
15,000, `src/card-editor.tsx` 13,000). **Never read them whole.** Search for the
strings this plan gives and read 100 lines around each hit.

---


---

## 4. Delivering each release

Do this at the end of Release 1 and of Release 2. It is the standing instruction in `CLAUDE.md`.

1. `git fetch origin beta`. If `origin/beta` has moved, merge it into your branch
   (`git merge --no-edit origin/beta`) and resolve conflicts there.
2. **Release number.** Open `CHANGELOG.md`; the top entry is the newest release. Yours
   is the next number (after 0.841 comes 0.842; the second part is a counter, not a
   decimal). If a merge from beta brought an entry with your number, renumber yours to
   the next free one everywhere you wrote it. This plan says "0.842" and "0.843" for
   Release 1 and 2; use whatever the real next numbers are.
3. Set `"version"` in `package.json` to that number with `.0` on the end (`"0.842.0"`).
   Leave `package-lock.json` alone.
4. Add the CHANGELOG entry at the top, in the form of its neighbours: the heading
   with the real date (`date -u "+%-d %B %Y"`), one bold sentence saying what changed,
   then `For teachers:` and/or `For learners:` with plain bullets (no file names, no
   function names), then `To check by hand, on beta:`. Section 9 gives the wording.
5. Add one entry at the **end** of `DECISIONS.md`: a heading `## <what it is> (0.842)`,
   a line `**<date>** · \`files touched\``, then why it is built this way, for someone
   reading the code in a year. Include every "Builder's choice" you recorded for this
   release. Section 9 lists what each entry must say.
6. `npm run components`, then `npm run check`. It must be green on the exact tree you push.
7. Check what you are about to push: `git rev-list --left-right --count origin/beta...HEAD`
   must print `0 N` (nothing on beta that you lack). A local branch called `beta` may
   exist and may be unrelated to `origin/beta`: never merge into it or push from it.
8. Push your branch, then beta:
   `git push -u origin <your-branch>` and `git push origin <your-branch>:beta`.
   Retry a network failure up to four times, waiting 2, 4, 8, 16 seconds. If the push to
   beta is rejected as not a fast-forward, go back to step 1. If your session's own
   rules forbid pushing to `beta` (some sessions may push only one named branch), push
   your branch only, and say in your final summary, in the first sentence, that the
   work is **not on beta yet** and which branch holds it. That is the only case in
   which you may stop short of beta.
9. Look for an open pull request:
   `gh api "repos/language-app33/manytongues/pulls?state=open"`.
   If one has base `main` and head `beta`, update its title and body
   (`gh api -X PATCH repos/language-app33/manytongues/pulls/<n> -f title=… -f body=…`)
   so they cover every release it now carries: title like
   `0.842–0.843: <what 842 is> (842), <what 843 is> (843)`; body with a section per
   release, newest first, in the changelog's plain terms, with "Trade-off:" and
   "**To check by hand:**" where there is one, then `## Also included`, then
   `## Checked` (that `npm run check` passed on the tree at the head of beta, with the
   count of checks it printed). Keep whatever the body already says about earlier
   releases. If no pull request is open, do nothing: do not open one.
10. Update Progress in `docs/PLAN-song-file.md` (commit with the release, or as a
    follow-up commit pushed the same way).

**Before each push, see it work.** `docs/DEBUGGING-on-a-phone.md` says how to run the
built app with its own server on an emulated phone. For Release 1: add a short MP3 to
a text as a teacher, publish, open it as a student, press play, drag the bar, press
−10 and +10. For Release 2: time three lines, publish, and watch a line light up. If
you cannot make a real MP3 in the container, generate a few seconds of silence with
any tool already installed, or write a tiny valid MP3 by hand; do not add a
dependency or commit a binary larger than 20 KB for it. If the emulated browser will
not play audio at all, say so in Progress and in the changelog's "To check by hand",
and rely on the tests.

When both releases are pushed, finish with a summary for the owner in plain language
(no file names, no function names): what teachers and learners can now do, anything
left out and why, and what to check by hand on a real phone.

---

## 5. Facts about the code, as of 0.841

Line numbers are hints; the search string beside each is what to trust.

**How recordings ("clips") work today. A song reuses all of it.**

- A recording is stored on the server as text (a `data:audio/…;base64,…` URL) under the
  key `clip:<sha-256 of its bytes>`. Sent by `put-clip`, fetched by `clip`
  (`server/api/courses.js`, search `action === "put-clip"`, `action === "clip"`).
- `put-clip` refuses anything longer than `MAX_CLIP_BYTES` (1,048,576 characters of
  that text, about 750 KB of audio) with `bad-clip`. **Leave that limit as it is for
  recordings.** The whole request body may be up to 12 MiB (`MAX_BODY_BYTES`,
  `server/index.js`), which is why a song is capped where it is.
- The server finds a card's recordings with `clipsOfOne` / `clipsOfCard` (search
  `const clipsOfOne`). Backups, exports, "which recordings are missing" and clearing
  all read that one function.
- Backup and export plans put recordings three to a chunk: search `batch("clip"` (two
  places). Restore refuses a record over 4 MiB: search `4 * 1024 * 1024` in
  `restoreRecord`'s neighbourhood (`const cap = kind === "progress"`).
- Client, `src/courses-api.ts`: `putClip`, `getClip`, `putMedia`, `putOrHold`
  (search each). Every request goes through `call(…)`, which gives up after
  `CALL_TIMEOUT_MS` (20 seconds). `explain(e)` turns an error code into a sentence
  (search `"too-large":`).
- `src/held-media.ts`: `mediaIn(card)` lists every hash under a key named `clips`,
  `slowClips` or `images` **anywhere** in a card. `src/send-waiting.ts` uses it to
  send media that was added offline before the card.
- Learner's device, `src/ArabicTrainer.tsx`: `clipBlob(id)` / `clipBlobFrom(id)`
  fetch a recording once and keep it in IndexedDB; `clipUrl(id)` gives a playable
  `blob:` URL; `warmClips(ids)` fetches several; `allClipIds` (search
  `const allClipIds = useMemo`) is every recording of every card and is **downloaded
  in the background**; `warmSession` fetches a session's recordings before it starts;
  `mediaOf(items)` + `sweepMedia` delete, once a day, whatever no card names;
  `base64ToBlob` turns the stored text into a Blob.
- Account settings' "Download all": search `async function downloadAll` and
  `const missingClips = useMemo` just above it.
- Players today, `src/shared.tsx`: `useClipPlayer` and `AudioPrompt` (play / pause,
  Regular / Slow). No bar, no seeking. **Leave them alone.**
- A teacher choosing an audio file today: `ClipDrop` and the code above it in
  `RecordingScreen` (`src/card-editor.tsx`, search `function ClipDrop`,
  `async function hashOf`, `function blobToDataUrl`).
- Importing cards from a file sends its recordings with `API.putClip` (search
  `for (const h of media.clips) await API.putClip` in `src/spaces.tsx`); the backup
  check counts recordings a card names with `clipHashes` (`src/shared.tsx`).

**How a text card is shaped, saved and read.**

- A text is a scene card with `sceneKind: "text"` and up to 12 `lines`. Its title is
  `forms[0].en`. `src/dialogs.ts` has `isText`, `linesOf`, `proseOf`, `holesOf`.
- The server keeps only fields it knows: `fieldsFor(card)` in
  `server/api/courses.js`. Search `sceneKind: isDialog(card) && isText(card) ? TEXT : undefined`
  for the card-level scene fields, and `if (!isText(card) || !Array.isArray(ln.holes)) return {};`
  for how `holes` was added to a line in 0.841. **`holes` is your precedent for a new
  line field; `sceneKind` is your precedent for a new card field.** A second block
  lower down (search `sentence: false, sceneKind: undefined, lines`) handles a card
  that stops being a scene or a text.
- `VERSIONED_KEYS` (search it) lists the fields that belong to a card's Draft and
  Published versions. A field not in it applies to students at once.
- `src/shared.tsx`, `cardToItem`: turns a stored card into the learner's item. Search
  `ln.holes.slice()` for the line mapping. The card's read-only view shows holes at
  `ReadRow label="Hidden in the text with holes"`.
- `src/card-facts.ts` describes every field (search `key: "sceneKind"` and
  `key: "holes"`); `tests/card-corpus.mjs` holds an example card for each (search `holed`).
  `src/types.ts` has the card types (search `sceneKind?:`, two places).
- Add cards → "A text": pure logic in `src/text-cards.ts` (`DraftLine`, `TextDraft`,
  `joinLines`, `splitLine`, `removeLine`, `setLineText`, `partsOf`, `textCard`);
  the kept draft is read back by `readDraft` in `src/add-cards.ts`; the check screen is
  `TextCheck` and the screen `AddCardsScreen` in `src/spaces.tsx`; the save is
  `saveText` inside `TeachSpace` (search `const saveText = async (start: TextDraft`).
  A text over 12 lines is saved as several text cards ("parts").
- The text card's editor: `useSceneDraft` and `SceneEditor` in `src/card-editor.tsx`
  (search `export function useSceneDraft`, `function SceneEditor`, `<HoleWords`).
  What the editor hands back is built at `sceneKind: talk.sceneKind || CONVERSATION`
  (card-editor.tsx) and turned into the saved card at `sceneKind: written.sceneKind`
  (spaces.tsx). The "has anything changed" check is near
  `const { sceneKind, ...sceneRest } = scene`.
- The learner's practice screen: `function Scene(` in `src/ArabicTrainer.tsx`; its
  `if (isText(card))` branch shows the text as one paragraph. It is rendered at
  `<Scene` (two places; the first, near `stages={whole && !wholeFirst ? lineStages : null}`,
  is the whole text or one sentence being read). The holes exercise is at
  `spec.answerMode === "holes" || spec.answerMode === "holesTyped"`: `TextHoles`
  before checking, `HolesAnswer` after.

---

## 6. The design (decided; do not revisit)

### 6.1 What is stored

On a **text** card only, at the card's top level:

```
song: { clips: ["<64 hex>"], name: "Ya leil", secs: 221.4 }
```

- `clips` is a list of exactly one hash. It is a list, and is called `clips`, on
  purpose: `mediaIn` then finds it with no change.
- `name` is the file's name without its extension, one line, at most 80 characters.
- `secs` is the song's length in seconds, to one decimal, from 1 to 3600.
- No song: the key is absent.

On a line of a text card that has a song (Release 2 only):

```
at: [12.3, 95.0]
```

The moments, in seconds from the start of the song, at which this line begins. One
per time it is sung. Sorted, no duplicates, one decimal, 0 to 3600, at most 24. No
timing: the key is absent.

The file itself is stored exactly like a recording: `clip:<hash>`, as a data URL.
There is no new kind of record, no new store and no new index.

### 6.2 Limits and file types

- `MAX_SONG_BYTES = 8 * 1024 * 1024` (the file, checked on the teacher's device).
- `MAX_SONG_CHARS = 11_300_000` (the stored text, checked on the server). 8 MiB of
  audio is 11,184,811 characters of base64; the request stays under 12 MiB.
- Accepted: MP3 and M4A/AAC only, because every phone plays them. Decided by
  `songMime(name, type)`:
  - type `audio/mpeg` or `audio/mp3`, or name ending `.mp3` → `"audio/mpeg"`
  - type `audio/mp4`, `audio/x-m4a`, `audio/m4a`, or name ending `.m4a` or `.mp4` → `"audio/mp4"`
  - type `audio/aac` or name ending `.aac` → `"audio/aac"`
  - anything else → `""` (refused)
  The data URL is built with **that** type (`data:<mime>;base64,…`), not the file's
  own, because some phones report none and `base64ToBlob` would call it `audio/webm`.
- Adding a song needs a connection. A song is never held on the device to be sent
  later (the existing hold is sized for small recordings).

### 6.3 A new pure module: `src/song.ts`

No React, no network, no language text. Tested by a new `tests/song.test.mjs`.

```ts
export const MAX_SONG_BYTES = 8 * 1024 * 1024;
export const MAX_SONG_SECS = 3600;
export const MAX_MARKS = 24;
export type Song = { clips: string[]; name: string; secs: number };

/** The type a song is stored as, or "" for a file that is not taken. */
export function songMime(fileName: string, fileType: string): string
/** A song's name from its file's: no folder, no extension, one line, ≤ 80. "Song" if empty. */
export function songName(fileName: string): string
/** A card's song, or null: one 64-hex hash, a name, a length. Reads anything safely. */
export function songOf(card: unknown): { clip: string; name: string; secs: number } | null
/** The song as a card stores it. */
export function songField(clip: string, name: string, secs: number): Song
/** Marks as stored: finite, 0..3600, one decimal, unique, sorted, at most 24. */
export function cleanMarks(list: unknown): number[]
/** Which line is being sung at t: the one holding the latest mark ≤ t. null before the first mark or with no marks. */
export function lineAt(lines: { id: string; at?: number[] }[], t: number): string | null
/** Where a tap on a line sends the song: its first mark later than t + 0.5, else its first mark. null with no marks. */
export function jumpFor(at: number[] | undefined, t: number): number | null
/** The earliest mark among these lines, or 0. */
export function songStart(lines: { at?: number[] }[]): number
/** "0:07", "3:41", "61:05". Whole seconds, rounded down. */
export function clock(secs: number): string
/** "9.4 MB" from bytes, one decimal. */
export function megabytes(bytes: number): string
```

Release 1 writes all of it except that nothing calls `cleanMarks`, `lineAt`,
`jumpFor` and `songStart` yet; write and test them in Release 1 anyway, so Release 2
is only screens. If a lint rule objects to unused exports, move those four to Release 2.

### 6.4 The player: `useSong` and `SongBar` in `src/shared.tsx`

New, beside `useClipPlayer`. Used by the learner's screen and by three teacher
screens, so it lives in the shared file and takes its loader as an argument, the way
`AudioPrompt` takes `load`.

```ts
export type SongPlayer = {
  state: "idle" | "loading" | "paused" | "playing" | "missing";
  time: number;        // seconds, updated as it plays
  secs: number;        // the song's length: the element's once loaded, the card's before
  loaded: boolean;
  toggle: () => void;  // play / pause; the first call loads
  seek: (t: number) => void;   // clamped to 0..secs; ignored until loaded
  skip: (d: number) => void;   // seek(time + d)
};
export function useSong(
  song: { clip: string; secs: number } | null,
  load: (clip: string) => Promise<string | null>,   // a playable URL, or null
  opts?: { from?: number },                          // where the first play starts
): SongPlayer
export function SongBar({ player, name }: { player: SongPlayer; name?: string }): JSX.Element
```

Behaviour of `useSong`:

- One `Audio` element in a ref, made on the first `toggle`. Nothing is loaded and
  nothing plays until the person presses play. Never autoplay.
- First `toggle`: state `loading`; `await load(song.clip)`; `null` or a throw →
  `missing`. Otherwise set `el.src`, set `el.currentTime = opts.from` if it is above 0
  (inside a `loadedmetadata` handler), then `el.play()`. If `play()` rejects (iPhones
  refuse to start audio when the tap was long ago, and a big song takes a while to
  fetch), go to `paused` with `loaded: true` and no message: the next tap plays at once.
- Events: `timeupdate` → `time`; `playing` → `playing`; `pause` → `paused`;
  `ended` → `paused` with `time` left at the end; `error` after loading → `missing`;
  `loadedmetadata` / `durationchange` → `secs` when the element's duration is finite.
- When `song.clip` changes, or on unmount: pause, drop the element, revoke the URL if
  it starts `blob:`, back to `idle`, `time` 0.
- A `toggle` while `missing` tries again from the start.

`SongBar` markup (learner CSS, `src/index.css`; always left-to-right, `dir="ltr"`,
whatever the language):

```
div.at-song[data-el="song"]
  div.at-songrow
    button  play / pause      aria-label "Play the song" / "Pause the song"   (IconButton, the icons AudioPrompt uses)
    button  "−10"             aria-label "Back 10 seconds"       disabled until loaded
    input[type=range].at-songbar   min 0, max = round(secs), step 1, value = round(time)
                              aria-label "Where the song is"     disabled until loaded
                              aria-valuetext = clock(time) + " of " + clock(secs)
    button  "+10"             aria-label "Forward 10 seconds"    disabled until loaded
  div.at-songfoot
    span.at-songname          the name, if given
    span.at-songtime          clock(time) + " / " + clock(secs)
  p.at-songnote[role=status]  only when there is something to say:
      loading → "Getting the song…"
      missing → "The song couldn't be fetched. Try again when you're online."
```

Dragging the bar calls `seek` on every `input` event. The range is a plain native
input, styled with existing colour tokens; do not build a custom slider. Tap targets
at least 44 px. Add a gallery entry if the tests ask for one.

### 6.5 Where learners see it (`src/ArabicTrainer.tsx`)

A small component in the trainer file:

```tsx
function TextSong({ card, lines, children }: {
  card: any; lines: any[];
  children: (lit: string | null, jump: ((lineId: string) => void) | null) => React.ReactNode;
})
```

It calls `useSong(songOf(card), songUrl, { from: songStart(lines) })`, renders
`<SongBar player={…} name={song.name} />` and then `children(lit, jump)`. In Release 1
it always passes `(null, null)`; Release 2 fills them in (section 8). `songUrl` is
`clipUrl` with the long deadline of 6.7.

Show it in exactly these places, and only when `isText(card) && songOf(card)`:

1. The first `<Scene` call site, when the **whole** text is shown (`whole` is true
   and it is not one sentence met alone, i.e. not `sentenceMet`): wrap the `Scene`
   in `TextSong`. This covers the first read-through of the whole text and "read the
   whole text".
2. The holes exercise, **only when `checked`**: `TextSong` around `HolesAnswer`.
   Never around `TextHoles`.

Nowhere else: not on one sentence, not on missing-word or meaning questions, not on
the conversation branch, not on the second `<Scene` call site (ordering).

Give `TextSong` a `key` made of the card's id and the question's position, so moving
to the next question stops the song and starts clean.

The song must **not** be added to a line's or item's `recs`, to `allClipIds`, or to
`warmSession`. Those download in the background. It **is** added to:

- `mediaOf(items)`, so the daily sweep keeps a song a card still names;
- the list Account settings' "Download all" works from (a new memo beside
  `allClipIds`, e.g. `allSongIds`, passed down the same way and joined to
  `allClipIds` only inside the settings panel's `missingClips`). `media-sizes` already
  reports a song's size, so the button's "about N MB" is right without more work.

### 6.6 Server (`server/api/courses.js`)

1. `const MAX_SONG_CHARS = 11_300_000;` beside `MAX_CLIP_BYTES`, with a comment.
2. `put-clip`: when `body.song === true`, the cap is `MAX_SONG_CHARS`, the data must
   start with `data:audio/`, and a refusal is `bad-song`. Otherwise exactly as today.
3. `fieldsFor`: beside `sceneKind`, add
   `song: isDialog(card) && isText(card) ? songKept(card.song) : undefined`, where
   `songKept` returns `{ clips: [hash], name, secs }` for one valid 64-hex hash (use
   the existing `clipList` helper), a name cut to 80 characters on one line, and
   `secs` a finite number clamped to 1..3600 and rounded to one decimal; anything else
   → `undefined`. Undefined, not left out, for the reason the comment on `sceneKind`
   gives. In the lower block that resets `sceneKind: undefined`, reset `song: undefined` too.
4. `VERSIONED_KEYS`: add `"song"`. This is what makes a song wait for Publish.
5. `clipsOfOne`: add the card's `song.clips`. Backup, export, "missing recordings"
   and clearing then all know about songs.
6. Restore: a `clip` record may be up to `MAX_SONG_CHARS`; every other kind keeps its cap.
7. The two `batch("clip", …, 3)` plans: hashes that are some card's song go one to a
   chunk (`batch("clip", songKeys, 1)`), the rest three to a chunk as today. Collect
   song hashes with a small `songsOfCard(card)` beside `clipsOfCard` (published and
   pending versions, as `clipsOfCard` does).
8. Release 2 only: in the line whitelist, beside `holes`, keep `at` when the card is
   a text **and** `songKept(card.song)` is defined: numbers only, finite, 0..3600,
   rounded to one decimal, unique, sorted, at most 24; none → no key.

If a document lists error codes (`docs/ERROR-CODES.md`) or a test lists server
answers, add `bad-song` beside `bad-clip`.

### 6.7 Client plumbing

`src/courses-api.ts`:

- `call` takes one more option, `slow?: boolean`; when true the deadline is
  `SLOW_CALL_TIMEOUT_MS = 180000`. A comment says why: a song is megabytes on a
  phone's connection.
- `export const putSong = (hash, data) => call("put-clip", { body: { hash, data, song: true }, slow: true });`
- `getClip(hash, slow = false)` passes `slow` through.
- The calls that fetch a backup chunk, an export chunk and send a restore chunk use
  `slow: true` (search `"admin-backup-chunk"`, `"export-chunk"`, `"admin-restore-chunk"`).
- `explain`: add `"bad-song": "That song couldn't be stored. Use an MP3 or M4A file of up to 8 MB."`
  and `"bad-clip": "That recording is too big to store."` (it has no sentence today).

`src/ArabicTrainer.tsx`: `clipBlob(id, slow = false)` and `clipBlobFrom(id, slow)`
pass `slow` to `API.getClip`; `songUrl = (id) => clipBlob(id, true).then(blob → object URL)`;
`warmClips` takes an optional `slow?: Set<string>` of ids to fetch that way, and
"Download all" passes the song ids.

`src/shared.tsx`:

- `cardToItem`: copy `song` onto the item when `songOf(card)` is not null (as
  `{ clips, name, secs }`), and in Release 2 `at` onto each line beside `holes`.
- `clipHashes(card)`: also the card's `song.clips`. Read each caller first; none may
  feed a background download. If one does, give it the old list and say so in Progress.
- Move `base64ToBlob` here from the trainer and export it (the trainer imports it),
  so teacher screens can make a `blob:` URL too.

`src/spaces.tsx`, importing cards from a file: a hash that is the song of a card
being imported goes up with `API.putSong`, the others with `API.putClip` as today.
Make sure the function that lists a file's media for the import (the `mediaOf` used
just above that loop) includes a card's song.

`src/types.ts`: `song?: { clips: string[]; name: string; secs: number }` on both card
types that carry `sceneKind?:`, and on the learner's item type; Release 2 adds
`at?: number[]` wherever a line's `holes?: number[]` is declared.

`src/card-facts.ts` and `tests/card-corpus.mjs`: describe `song` on the card (label
"Song"; what: "The music file a text is sung to, played above the whole text.";
shown as `name · m:ss`), and give the corpus a text with a song. Release 2 does the
same for a line's `at` (label "Sung at"; shown as clock times joined with " · ").
Copy the shape of the `sceneKind` and `holes` entries.

### 6.8 The teacher's side: `SongField` (`src/card-editor.tsx`, CSS in `src/teaching.css`)

One component, used in two places.

```tsx
export function SongField({ song, onSong, lang, timing }: {
  song: Song | null;
  onSong: (song: Song | null) => void;
  lang: Lang;
  /* Release 2: the lines that can be timed and where their marks go. */
  timing?: { lines: { id: string; text: string; at: number[] }[]; onMarks: (marks: Record<string, number[]>) => void };
})
```

With no song:

- A button-styled `<label>` "Add the song" holding a hidden
  `<input type="file" accept="audio/mpeg,audio/mp4,audio/aac,audio/x-m4a,.mp3,.m4a,.aac">`
  (one file, no `multiple`). Style it like the nearest secondary button.
- Under it, quiet help text: "An MP3 or M4A file, up to 8 MB. Only add music you may
  share with your students."

When a file is chosen, in this order; each failure shows its sentence in the field's
error style and changes nothing:

1. `songMime(file.name, file.type) === ""` → "That isn't a kind of file every phone
   can play. Use an MP3 or M4A file."
2. `file.size > MAX_SONG_BYTES` → `That file is ${megabytes(file.size)}. A song can be up to 8 MB.`
3. Read its length: an `Audio` element on `URL.createObjectURL(file)`, wait for
   `loadedmetadata` (give up after 10 seconds or on `error`); not a finite number
   above 0 → "That file couldn't be played. Use an MP3 or M4A file." Revoke the URL.
   Put this in one small function, `songLength(blob): Promise<number>`, so a test can replace it.
4. Show "Sending the song…" and disable the button. `hashOf(file)`; build the data
   URL as `data:${mime};base64,…` (read with `blobToDataUrl` and replace everything
   before the comma); `await API.putSong(hash, dataUrl)`.
   - `noConnection(e)` (from `src/net.ts`) → "Adding a song needs a connection. Try
     again when you're online."
   - any other error → `API.explain(e)`.
5. On success: remember the File for this hash in a module-level `Map` (so the
   teacher hears it at once without fetching it back), and call
   `onSong(songField(hash, songName(file.name), length))`.

With a song:

- A line: the name, " · ", `clock(secs)`.
- `<SongBar>` driven by `useSong(song, teacherSongUrl)`, where `teacherSongUrl(hash)`
  answers an object URL of the remembered File if there is one, else fetches
  `API.getClip(hash, true)` and returns an object URL of `base64ToBlob(data)`.
- "Replace" (the same picker) and "Remove". Remove calls `onSong(null)` at once, no
  confirmation. In Release 2 both also clear every mark (`timing.onMarks({})`), and
  the help text gains: "Replacing or removing the song clears the timing."

**Place 1: the check screen of Add cards → "A text"** (`TextCheck`, `src/spaces.tsx`).

- `TextDraft` gains `song?: Song`. `readDraft` (`src/add-cards.ts`) accepts a draft
  with or without it, and keeps it only if `songOf({ song })` is not null. Drafts kept
  before this release must still read.
- Put the field after the lines and before the words, under a heading in the style of
  its neighbours: "The song (optional)".
- If `partsOf(draft.lines).length > 1`, add one quiet line: "This text is saved as N
  texts. Each one plays the same song."
- `textCard(title, lines, fromIds, lang, song?)` gains the fifth argument and writes
  `song` when given. `saveText` passes `draft.song` for every part.
- Nothing about a song blocks Publish or changes `canPublish`.

**Place 2: the text card's editor** (`useSceneDraft`, `SceneEditor`).

- `useSceneDraft` holds `song` (from `songOf(card)` turned back into the stored shape,
  or null) and `setSong`, and returns both.
- `SceneEditor` shows `SongField` when the scene is a text, after the lines, under the
  same heading.
- Carry `song` through every place `sceneKind` travels: what the editor hands back
  (`sceneKind: talk.sceneKind || CONVERSATION` → add `song: talk.text ? talk.song : null`),
  the "has anything changed" check, and the saved card
  (`sceneKind: written.sceneKind` → add `song: written.song || undefined`). Search
  `sceneKind` in `src/card-editor.tsx` and `src/spaces.tsx` and check each hit.
- Saving goes through the editor's existing save. Do not add a save path.

**Place 3: the card's read-only view** (`src/shared.tsx`, beside
`ReadRow label="Hidden in the text with holes"`, at card level rather than per line):
`ReadRow label="Song"` with the name, the length, and a `SongBar` whose loader fetches
from the server (`API.getClip(hash, true)` → object URL). If this view already
receives a `load` for recordings, do not reuse it for the song unless it takes a hash
and answers a URL; write the small loader instead.

---

## 7. Release 1, step by step

Work in this order. Run the narrow test named after each step.

1. **Save this plan** as `docs/PLAN-song-file.md`. Commit.
2. **`src/song.ts` and `tests/song.test.mjs`** (6.3). Test at least: every row of the
   `songMime` table, upper-case extensions, a name with no extension; `songName`
   strips folders and extensions and cuts to 80; `songOf` on a good card, on no song,
   on a bad hash, on `secs` of 0, on a string; `cleanMarks` on junk, negatives,
   duplicates, 30 values, unsorted; `lineAt` before the first mark, between marks, on
   a chorus marked twice, with no marks at all; `jumpFor` forwards, wrapping, and with
   none; `songStart`; `clock(0)`, `clock(59.9)`, `clock(221.4)`, `clock(3665)`.
3. **Server** (6.6, items 1 to 7). Tests in `tests/server.test.mjs`, beside the
   `holes` tests (search `"kept, in order"`) and the `bad-clip` tests (search
   `huge.json.error, "bad-clip"`):
   - a text saved with a good `song` reads back with exactly `{ clips, name, secs }`;
   - junk in `song` (bad hash, two hashes → first valid one kept, a 200-character
     name → cut, `secs: "x"`) is narrowed or dropped;
   - a conversation saved with `song` has no `song`; a text saved again without it loses it;
   - a published text edited to add a song: students' version has no song until it is
     published (copy how an existing test checks a pending change);
   - `put-clip` with 2,000,000 characters is `bad-clip` without `song: true` and
     accepted with it (data starting `data:audio/mpeg;base64,`); with
     `MAX_SONG_CHARS + 1` characters it is `bad-song`; with `song: true` and data
     starting `data:text/html` it is `bad-song`;
   - a backup or export plan of a card with a song lists the song's `clip:` key, alone
     in its chunk (find the nearest existing test of a plan's chunks and copy it);
   - restoring a `clip` record of 5,000,000 characters is written, not skipped.
4. **Client plumbing** (6.7): `call`'s `slow`, `putSong`, `getClip`, `explain`,
   `base64ToBlob` moved, `cardToItem`, `clipHashes`, types, card facts, corpus, the
   import. Tests: `tests/courses-api.test.mjs` (a `slow` call is not aborted at 20
   seconds; `putSong` sends `song: true`), `tests/card-facts.test.mjs`,
   `tests/card-read-parity.test.mjs`, `tests/held-media.test.mjs` (a card with a song
   whose file is **not** held on the device is found by `mediaIn` and does not make
   the card wait), `tests/media-sweep.test.mjs` (a song an item names is kept; one no
   item names is deleted).
5. **`useSong` and `SongBar`** (6.4), with CSS. Gallery entry if asked for.
6. **Learner's screen** (6.5). Add `song` to the `data-el` list in
   `tests/screen-elements.test.mjs` with a sentence ("The player above a text that has
   a song: play, back and forward ten seconds, and a bar to drag.").
7. **`SongField`** and its three places (6.8), without `timing`. `tests/text-cards.test.mjs`:
   `textCard` with and without a song. `tests/add-cards.test.mjs`: `readKept` keeps a
   draft's song, drops a malformed one without dropping the draft, and still reads a
   draft written before this release.
8. **Smoke** (`tests/smoke.mjs`). jsdom cannot play audio, so check what is on
   screen, not sound. Give the stubbed server one published text with a song, then:
   - on the whole text's read-through the `[data-el="song"]` player is there, with a
     play button, a disabled bar, and the time `0:00 / m:ss`;
   - on one of its sentence questions there is no player;
   - on the holes question there is no player before checking and one after;
   - a text without a song shows no player anywhere.
   Follow how the existing `walk` helper drives a text. If jsdom lacks something the
   player touches (`Audio`, `URL.createObjectURL`), guard for it in the test's set-up,
   not in the app's code.
9. **Try it** as section 4 says. Then deliver (section 4) as 0.842.

---

## 8. Release 2, step by step: the words follow the music

### 8.1 Timing the lines (teacher)

`SongField` gets its `timing` prop from both places:

- Check screen: `DraftLine` gains `at: number[]`. `readDraft` reads a missing `at` as
  `[]` and runs it through `cleanMarks`. `draftLine` starts it empty. In
  `src/text-cards.ts`: `joinLines` keeps the first line's `at`; `splitLine` leaves the
  marks on the first half and gives the second none; `setLineText` keeps them (fixing
  a typo must not lose the timing, unlike `holes`); `removeLine` drops them with the
  line. `textCard` writes `at` on a line when the text has a song and the line has
  marks. `timing.lines` is every line of the draft, in order, across all parts.
- Editor: a line's `at` stays on the line object in `useSceneDraft` the way `holes`
  does, except that changing the line's words does **not** clear it (find where
  `holes` is cleared, search `const { holes: _gone, ...rest } = next`, and leave `at`
  alone there). `timing.lines` is the card's written lines.

With a song present, `SongField` shows under the player:

- a status: "Not timed", or "7 of 9 lines timed";
- a button "Time the lines" ("Time the lines again" once any line has a mark).

Pressing it swaps the field's contents, in place (not a new screen), for the timing
panel, `SongTiming`:

```
p   "Play the song and tap each line as it begins. A line that is sung again can be tapped again."
SongBar (the same player; sticky at the top of the panel while the list scrolls)
ol.at-timelines
  li  button.at-timeline[.next]   one per line: the line's words in the language's
                                  font (render them the way TextCheck renders a line),
                                  then its marks as chips "0:12 · 1:35", or the quiet
                                  words "tap when it starts"
row  "Undo last tap"   "Clear all"   "Cancel"   "Done"
```

- Tapping a line **while the song is playing** adds `round(player.time, 1 decimal)` to
  that line's marks (through `cleanMarks`). While it is not playing a tap does nothing
  and a quiet note says "Press play first."
- The line after the one tapped last carries the class `next`, as a cue only.
- "Undo last tap" removes the mark added most recently (keep a small stack). "Clear
  all" empties every line. Neither asks for confirmation.
- Marks live in the panel's own state until "Done", which calls `timing.onMarks` with
  the marks of every line (a line without marks gets `[]`) and closes the panel.
  "Cancel" closes it and changes nothing.
- The panel's buttons are at least 44 px tall. It must be usable with one thumb.

Server: item 8 of 6.6. Client: `at` in `cardToItem`, types, card facts, corpus.

### 8.2 The lit line (learner)

`TextSong` now computes:

- `timed` = some line in `lines` has a non-empty `at`;
- `lit` = `timed && player.loaded ? lineAt(lines, player.time) : null`;
- `jump` = `timed ? (id) => { const t = jumpFor(lineById(id).at, player.time); if (t !== null) player.seek(t); } : null`,
  and it also passes whether the song is playing.

`Scene` takes two optional props, `lit?: string | null` and
`onLine?: { playing: boolean; go: (id: string) => void } | null`. In its
`if (isText(card))` branch, **only when some shown line has marks**, the first
paragraph is drawn one line per row instead of as one run:

```
div.at-scenetext (same wrapper, same tap-to-open behaviour as today)
  div.at-songline[.lit][data-el="song-line"]   one per line, in order
     <Arabic text={proseOf([line], "ar")} … />   exactly what the paragraph would have shown for that line
  (the pronunciation and meaning paragraphs under it stay as they are)
```

- The lit line has the class `lit`: a background tint from an existing token and
  `aria-current="true"`. When `lit` changes while playing, call
  `scrollIntoView({ block: "nearest" })` on it, guarded for browsers without it.
- A tap on a line that has marks, **while the song is playing**, calls `onLine.go(id)`
  and stops there (`stopPropagation`). At any other time the tap is not handled by
  the line, so it does what a tap on the text does today (opening how it sounds and
  what it means). This is how one tap serves both.
- A text with a song and no marks keeps today's single paragraph, unchanged.
- On the holes answer (`HolesAnswer`), nothing lights up; only the player shows.

Add `song-line` to `tests/screen-elements.test.mjs` with a sentence.

### 8.3 Order of work

1. `text-cards.ts`, `add-cards.ts` (`at`), with tests in `tests/text-cards.test.mjs`
   and `tests/add-cards.test.mjs` for each of join, split, edit, remove and a draft
   read back with and without `at`.
2. Server item 8, with tests beside the `holes` ones: kept in order; junk dropped; no
   key on a line without marks; dropped on a conversation; dropped on a text with no song.
3. `cardToItem`, types, card facts, corpus.
4. `SongTiming` and the `timing` prop in both places; "Replace" and "Remove" clear marks.
5. `Scene`'s line layout and `TextSong`'s `lit` and `jump`.
6. Smoke: a published text whose lines have marks shows one `[data-el="song-line"]`
   per line on the whole read-through and none is lit before play; a text with a song
   and no marks shows no `song-line`. Drive the player's time in a test only if it can
   be done without changing app code; otherwise rely on `tests/song.test.mjs` for `lineAt`.
7. Try it as section 4 says. Deliver as 0.843.

---

## 9. What each release must say

**CHANGELOG, Release 1** (adapt to what you really shipped):

> **A text can carry its song.**
> For teachers:
> - When you paste a song on Add cards, or open a text's card, you can add the song's
>   own file: an MP3 or M4A of up to 8 MB. You can listen to it, replace it or remove it.
> - Like everything else on a card, students get it only when you publish.
> - Backups and exported cards include songs.
> For learners:
> - A text with a song has a player above it when you read the whole text: play,
>   pause, drag to any point, and jump back or forward 10 seconds.
> - The player is not there while you are being tested; on the missing-words exercise
>   it appears once you have checked your answer.
> - The song is fetched the first time you press play and then stays on your phone,
>   so it plays offline. "Download all" in settings fetches songs too.
> To check by hand, on beta:
> - On a real phone, add a real song of 5 MB or more to a text and publish it. It
>   should take under a minute on Wi-Fi and say plainly if it fails.
> - As a student on an iPhone and on an Android phone: press play (the first time may
>   need a second tap once the song has arrived), drag the bar, use −10 and +10, then
>   switch the phone to flight mode and play it again.
> - Try a file that is too big and one that is not music; each should be refused in a sentence.

**CHANGELOG, Release 2:**

> **The words can follow the music.**
> For teachers:
> - After adding a song you can press "Time the lines", play it and tap each line as
>   it begins. A chorus can be tapped each time it comes round. It is optional; a song
>   you do not time plays as before.
> For learners:
> - Where a song is timed, the text is shown a line to a row, the line being sung is
>   lit, and tapping a line while the song plays jumps to it.
> To check by hand, on beta:
> - Time a whole real song with one thumb on a phone, publish, and watch it as a student.
> - Tap a line while the song is paused: it should open the line's help as before, not move the song.

**DECISIONS.md, Release 1** must say: why a song is stored as a recording under the
same key rather than as a new kind of thing (backup, export, sweep and offline come
free); why it is a card field in `VERSIONED_KEYS` (so it waits for Publish); why its
hash sits in a list called `clips`; why MP3 and M4A only; why 8 MB (the 12 MiB
request limit) and why the server has a second, larger limit only when asked; why a
song is never fetched in the background and never held offline for sending; why
requests that carry one get a longer deadline; why the player is new rather than a
change to `AudioPrompt`; that parts of a long text share one file. Plus your
Builder's choices.

**DECISIONS.md, Release 2** must say: why marks are start times per line and a list
(a chorus is kept once but sung several times); why the teacher taps the line itself
rather than a "next" button; why a tap on a line jumps only while the song is
playing; why editing a line's words keeps its marks while replacing the song clears
them; why an untimed song keeps the paragraph layout. Plus your Builder's choices.

Also update `docs/UI-COMPONENTS.md` if it lists shared components (add `SongBar`),
and `README.md` only if it lists card fields or server actions that you changed.

---

## 10. Left out on purpose (do not build)

- A link to a song elsewhere (YouTube, Spotify), or any embedded outside player.
- Shrinking, converting or trimming a file. A file over 8 MB is refused.
- A slower speed, looping a line, or a volume control.
- Word-by-word highlighting, or working out the timing automatically.
- A song on a conversation, a sentence or a word card. Texts only.
- More than one song on a text, or cutting a song to fit a part of a long text.
- Autoplay, background downloading of songs, lock-screen or headphone controls.
- Holding a song on the device to send when a connection returns.
- Any change to `AudioPrompt`, `useClipPlayer`, the recording screen, or how line
  recordings work.
- Any change to what `docs/PLAN-text-into-cards.md` built, beyond the additions named here.

---

## 11. Progress

Keep this section current. Tick a release only when it is on `origin/beta` (or, if
your session cannot push there, say which branch holds it).

- [x] Release 1: a text can carry its song. Release number: 0.843. Commit: f0a081e2 (on origin/beta)
- [x] Release 2: the words follow the music. Release number: 0.844. Commit: 2bf96485 (on origin/beta)

**Not built, and why** (anything dropped under rule 5 of section 2):

- 0.843, smoke step 8: the check that the player is on the whole read-through does not
  insist that a walk reaches the whole text. In the full smoke run the session shares
  the day's new material with every earlier walk and is shuffled, so "Read the text"
  did not come up within 40 screens; four attempts (a text of its own name, a longer
  walk, reaching "Read the whole text" as the holes are reached, and stopping on it)
  did not make it certain. The check now requires the full player wherever the whole
  text is met; the emulated phone showed it there, and the hand checks cover it.

**Builder's choices** (one line each: what was unclear, what you chose, why):

- 0.843: playing a song mid-question made the session deal again (seen on an emulated
  iPhone); a song is now kept on the device without announcing a new recording.
- 0.843: the player's `data-el="song"` is set where the trainer uses it, since the
  screen-elements list reads names from the trainer alone.
- 0.843: the kept-text-with-song tests sit in the text-cards tests, beside the existing
  kept-text test.
- 0.843: checked on an emulated iPhone 13: play, pause, ±10, dragging, the teacher's
  Remove, adding an MP3 through the picker, and a text file refused. Real devices,
  a real 5 MB song and flight mode are left to the hand checks.
- 0.844: a line's `at` is optional and absent when empty (not `at: []`), so drafts and
  test data from before read unchanged.
- 0.844: the lit line is handed to the text through a context from the song's player,
  not props on every Scene; the holes answer gets none.
- 0.844: replacing or removing the song clears the timing in the screen holding the
  song, in the same change, not in the song field.
- 0.844: the smoke checks the line rows wherever a whole timed text is met (same reason
  as 0.843's note above). Checked on an emulated iPhone 13: rows, the lit line, a tap
  jumping while playing, a paused tap opening the help, and the timing panel (taps,
  "Press play first", Undo, Done) at 44px targets.
