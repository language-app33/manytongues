# Plan: a text into cards, and words with and without the article

8 December 2026. Written for a builder who has not seen the conversation that led here.
Everything you need is in this file and in the repository. **Nobody will answer
questions while you work. Do not ask any. Section 2 says what to do instead.**

Save this file, unchanged, as `docs/PLAN-text-into-cards.md` in your first commit, and
keep its last section ("Progress") up to date as you go.

---

## 1. What this builds (plain words)

Three releases, in this order. Each one is finished, checked and pushed to `beta`
before the next begins.

**Release A. Words with and without the article** (Arabic `ال`, Hebrew `ה`; Vietnamese is not touched).

- A word card holds the plain word. When a teacher types a new word card with the
  article in front, the app offers to save it without. The teacher may refuse (a name
  such as Jerusalem keeps its article).
- Adding a word that already exists apart from its article shows the existing
  "This looks like a card you already have" note. It never blocks.
- On a **word** card, a learner who types the word with the article when the card has
  it without (or the reverse) is marked right, with one line saying how the card has it.
  Sentences, phrases and scenes are marked exactly as today.

**Release B. A text into cards.**

- On the Add cards screen a teacher can switch from "A list" to "A text", name the
  text and paste a song or a paragraph.
- The app cuts it into lines, finds the words that have no card (as plain words,
  showing the form found in the text), and sorts those words so the most repeated come first.
- The teacher checks everything on one screen: types meanings, joins, splits or removes
  lines, fixes or strikes out words. One Publish button. Until then students see nothing.
- What is made: one word card per new word, one sentence card per line, and one text
  card whose lines are picked from those sentence cards.
- Learners now read the whole text with its meaning once, before its first sentence is asked.

**Release C. The whole text with holes.**

- The teacher taps, per line, the words to hide. No words tapped means no hole exercise.
- Learners get two new exercises on the whole text, after its sentences are learnt:
  first the missing words are put back by tapping tiles (a third of them, then two
  thirds, then all), later they are typed.

Rules that hold throughout: **nothing reaches students without a teacher pressing
Publish; nothing the app guesses is saved without the teacher seeing it; existing
cards are never rewritten by the app.**

---

## 2. How to work without help

1. **Never ask a question and never wait for an answer.** If something is unclear,
   choose the option closest to what the app already does in the nearest similar
   place, write one line about it under "Builder's choices" in this file's Progress
   section, and go on.
2. **If the code contradicts this plan** (a name moved, a function takes other
   arguments, a line number is off): the code is right about *how*, this plan is right
   about *what*. Find the real name with a search and carry on. Line numbers here are
   hints from 0.832; search strings are given beside them.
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
   push), and stop. Do not start the next release on top of a broken one, except that
   Release C does not depend on anything in A.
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
| **Language isolation** (`tests/language-isolation.test.mjs`) | No Arabic, Hebrew or Vietnamese letters, and no import of a name like `arX`, `heX`, `normAr`, `checkHe`, in any `src/` file except `src/languages.ts`. Everything about `ال` and `ה` is written in `languages.ts` and reached through a member of the `Lang` object. Tests under `tests/` may contain Arabic. |
| **TypeScript is run by Node directly** | No `enum`, no `namespace`, no parameter properties. Every import names the file with its extension: `"./dialogs.ts"`. The server (`server/`) is plain JavaScript and stays so. |
| **No new dependencies** | Do not add packages. |
| **Regex** (`tests/old-safari.test.mjs`) | No look-behind in any regular expression. |
| **Screens** (`docs/UI-COMPONENTS.md`) | Every full-screen flow is a `Screen`. A switch between views of a page is `Tabs`, not `Segmented`. A menu of actions on a thing is `MoreMenu`. Buttons are `Button`/`IconButton`. Read that file before writing any JSX. |
| **CSS** (`tests/css-usage.test.mjs`, `tests/layers.test.mjs`) | Every new class starts `at-`, is defined once, and is used. Teacher-only classes go in `src/teaching.css`, and classes defined there must not be used from learner files. Learner classes go in `src/index.css`. Use the spacing tokens `--s1`…`--s6` and utility classes `at-mt1`…`at-mt6`; do not write inline margins. Use only colour tokens that already exist. |
| **`data-el` names** (`tests/screen-elements.test.mjs`) | Every new `data-el="…"` must be added to that test's list with a full sentence describing it. |
| **Component scan** (`tests/component-uses.test.mjs`) | After editing any `.tsx`, run `npm run components` and commit the regenerated `src/component-uses.js`. |
| **Gallery** (`src/gallery.tsx`, `PLACES`) | A new component that renders a shared component needs an entry there. Run the tests; the failure message names what to add. |
| **Card fields** (`tests/card-facts.test.mjs`, `tests/card-read-parity.test.mjs`) | A new key on a card, form or line must be described in `src/card-facts.ts` and carried by an example in `tests/card-corpus.mjs`. Only Release C adds one (`holes`). |
| **Stored shape** (`tests/stored-shape.test.mjs`) | Add no new top-level field to the learner's stored document and no new learner setting. On a course card the learner's device keeps only `s`, `met`, `priority`, `priorityAt`, `reset`. Progress for the new exercises lives in `s[<exercise id>]` like every other exercise, which needs no change. |
| **Server keeps only known fields** | `save-card` in `server/api/courses.js` narrows a card through `fieldsFor(card)`. A field not listed there is silently dropped. Release C adds `holes` to a scene line there. |
| **Words on screen** | The interface says "module" where the code says `deck`. Sentence case. Plain words, as the existing screens use. |
| **Comments** | Prose `/* … */` blocks that say *why*, naming the release in brackets, like the ones around your edit. |
| **Offline** | A teacher's save goes through `sendOrKeep` (in `TeachSpace`, `src/spaces.tsx`). It returns `{ kept: true }` when there is no connection and the card was queued. Never call `API.saveCard` directly from a screen. |

Three files are very large (`src/ArabicTrainer.tsx` 24,000 lines, `src/spaces.tsx`
15,000, `src/card-editor.tsx` 13,000). **Never read them whole.** Search for the
strings this plan gives and read 100 lines around each hit.

---

## 4. Delivering each release

Do this at the end of A, of B and of C. It is the standing instruction in `CLAUDE.md`.

1. `git fetch origin beta`. If `origin/beta` has moved, merge it into your branch
   (`git merge --no-edit origin/beta`) and resolve conflicts there.
2. **Release number.** Open `CHANGELOG.md`; the top entry is the newest release. Yours
   is the next number (after 0.832 comes 0.833; after 0.839 comes 0.840; the second
   part is a counter, not a decimal). If a merge from beta brought an entry with your
   number, renumber yours to the next free one everywhere you wrote it.
3. Set `"version"` in `package.json` to that number with `.0` on the end (`"0.833.0"`).
   Leave `package-lock.json` alone.
4. Add the CHANGELOG entry at the top, in the form of its neighbours:
   `## 0.833 — 9 December 2026` (use the real date from `date -u "+%-d %B %Y"`), one
   bold sentence saying what changed, then `For teachers:` and/or `For learners:`
   with plain bullets (no file names, no function names), then
   `To check by hand, on beta:` with two or three things a person could try on a phone.
   Section 9 gives the wording to start from.
5. Add one entry at the **end** of `DECISIONS.md`: a heading
   `## <what it is> (0.833)`, a line `**<date>** · \`files touched\``, then why it is
   built this way, for someone reading the code in a year. Include every
   "Builder's choice" you recorded for this release. Section 9 lists what each entry must say.
6. `npm run components`, then `npm run check`. It must be green on the exact tree you push.
7. Check what you are about to push: `git rev-list --left-right --count origin/beta...HEAD`
   must print `0 N` (nothing on beta that you lack). A local branch called `beta` may
   exist and may be unrelated to `origin/beta`: never merge into it or push from it.
8. Push your branch, then beta:
   `git push -u origin <your-branch>` and `git push origin <your-branch>:beta`.
   Retry a network failure up to four times, waiting 2, 4, 8, 16 seconds. If the push to
   beta is rejected as not a fast-forward, go back to step 1.
9. Look for an open pull request:
   `gh api "repos/language-app33/manytongues/pulls?state=open"`.
   If one has base `main` and head `beta`, update its title and body
   (`gh api -X PATCH repos/language-app33/manytongues/pulls/<n> -f title=… -f body=…`)
   so they cover every release it now carries: title like
   `0.833–0.834: <what 833 is> (833), <what 834 is> (834)`; body with a section per
   release, newest first, in the changelog's plain terms, with "Trade-off:" and
   "**To check by hand:**" where there is one, then `## Also included`, then
   `## Checked` (that `npm run check` passed on the tree at the head of beta, with the
   count of checks it printed). Keep whatever the body already says about earlier
   releases. If no pull request is open, do nothing: do not open one.
10. Update Progress in `docs/PLAN-text-into-cards.md` (commit with the release, or as
    a follow-up commit pushed the same way).

---

## 5. Facts about the code, as of 0.832

Read this once. Each item is something the phases below rely on.

**Languages** (`src/languages.ts`, `src/types.ts`)
- `interface Lang` is in `src/types.ts` (search `export interface Lang`). Optional
  per-language functions are declared there as optional members, for example
  `alsoAccepted?: (ar: string, meaning?: string | null) => string[]`.
- The languages are registered in `LANGUAGES` in `languages.ts` (search
  `export const LANGUAGES`): `"ar-PS"`, `vi`, `"he-IL"`.
- Arabic: `AR_PROCLITICS`, `arWordStems`, `arTokenIsWord`, `arWordKey`, `normAr`,
  `AR_STEM_FLOOR`. Hebrew: `HE_PREFIXES`, `heWordStems`, `heTokenIsWord`, `normHe`.
  These already recognise a word with pieces glued on **inside a sentence**
  (`lang.context.matches(token, word)`), one way round only.
- `kindOf(card, lang)` returns `"word"`, `"phrase"`, `"sentence"` or the dialog kind.
- `checkAnswer(typed, item, key, settings)` marks every answer. It returns
  `{ ok: boolean, reason: string, …extras }`. `reason` is one of `"exact"`, `"typo"`,
  `"bare"`, `"near"`, `"wrong"`, `"missing"`, `"harakat"`, `"read"`, `"self"` and a few more.
- A right answer can carry a remark. The precedent is `usual`: `checkArPS` adds it,
  and the trainer renders it (search `data-el="verdict-usual"` in `ArabicTrainer.tsx`).
- `TYPES` (search `export const TYPES`) lists every exercise id in order; `EX` holds
  each one's `ExerciseSpec`. Text and scene exercises: `dlgread` (an unmarked
  read-through, `intro: true`, not in `TYPES`), `dlgwhole` (read the whole, self-marked,
  level 1), `sen2en`, `gap2pick`, `en2sen`, `gap2ar` (asked of each sentence of a
  text, `bySentence: true`), `dlgorder` (put a conversation in order; its answer is
  several ids joined by `ORDER_SEP`).

**Texts** (`src/dialogs.ts`, `src/scheduler.ts`, `src/ArabicTrainer.tsx`)
- A text is a card with `sceneKind: "text"` and `lines`. Each line is a form: `id`,
  `ar` (the sentence), `en` (its meaning), `lat` (transliteration), `clips`,
  `slowClips`, `uses`, and optionally `from` (the id of the sentence card the line was
  picked from; the server refreshes the line's words from that card).
- The server keeps **at most 12 lines** per scene (`card.lines.slice(0, 12)` in `fieldsFor`).
- Helpers: `isText`, `isDialog`, `linesOf`, `proseOf`, `gapTokens(text)` (splits a
  sentence into `{lead, word, trail}` per word), `gapsOf`, `gapAt`, `gappedLine`,
  `filledLine`, `GAP_BLANK`, `ORDER_SEP`, `dialogNeedMet(need, scene, unit)`,
  `DIALOG_NEEDS`, `WHOLE_SCENE`.
- In the trainer: `withReadThroughs` puts a `dlgread` question in front of the first
  question of each sentence the learner has not met. `quietUnits` keeps the text's own
  unit (its lead form) quiet until every sentence is cleared (`sentencesCleared`), so
  whole-text exercises come last. `castGap` fixes which word is hidden for a question,
  from how often the question has been asked (`GAP_TURNS`). `SceneOrder` is the
  tap-to-answer widget for `dlgorder`. `Scene` draws a scene or text; it takes
  `meanings` and `said` props that show each line's meaning and transliteration.
- `sentenceWords(text, cards, lang)` in `src/sentence-words.ts` returns, for one
  sentence, `hits` (cards found in it) and `bare` (its words with no card).

**Add cards** (`src/add-cards.ts`, `AddCardsScreen` in `src/spaces.tsx`)
- `add-cards.ts` is pure: `Row`, `blankRow`, `rowReady`, `rowToCard`, `rowsFromPaste`,
  `nextDeckTitle`, `keptKey`, `readKept`, `KeptList`.
- `AddCardsScreen({ lang, handle, keyFor, newDeck, onBack, onSave })` (search
  `export function AddCardsScreen`). One flag, `checking`, switches between the
  writing step (`<Screen title="Add cards" …>`) and the check step
  (`<Screen title="Check your cards" …>`). The list is kept in `localStorage[keyFor]`.
- It is opened from `TeachSpace` by the state `addingCards` (search
  `if (addingCards)`); the block there defines `saveAll`, which creates the module at
  the last moment (`addedDeck`, `API.createModule`, `API.attachModule`), then saves each
  row with `sendOrKeep(rowToCard(row, lang), [deckId], out ? { status: "draft", publish: true } : { status: "draft" })`,
  then closes the screen, opens the module and shows a snackbar. Cards are appended to
  the module in the order they are saved.
- `sendOrKeep` resolves to what `API.saveCard` returns, or to `{ kept: true }` offline.
  `absorbSaved(r)` (search `const absorbSaved`) shows how the saved card and its id are read from `r`.

**Looks-like note** (`src/meanings.ts`, `src/card-editor.tsx`)
- `cardsLike(cards, self, lead)` returns the teacher's cards with the same word
  (`looseWordKey`) and the same meaning. `LooksLike` (search `function LooksLike`)
  renders "This looks like a card you already have". It is shown only in the card editor.
- `src/imports.ts` has its own `wordKey(card)` for the import screen's "Same word as a card you have".

**Tests**
- Unit tests are `tests/*.test.mjs`, run by `node --test`, importing `.ts` source
  directly. Tests that need `.tsx` use `buildOnce` from `tests/helpers.mjs`.
- `tests/smoke.mjs` renders the real app in jsdom against a stubbed server. A step is
  `check("name", condition, detail)`. Its Add cards steps are found by searching
  `"Add several cards"`. New steps go next to them or before the final `report()`.

---

## 6. Release A: words with and without the article

### A1. The language pack (`src/types.ts`, `src/languages.ts`)

Add two optional members to `interface Lang`:

```ts
/** The article this language glues to a word, as it is written, for a line of help. */
article?: string;
/** The word without its article, where it is one word and begins with one; null otherwise. */
plainWord?: (word: string) => string | null;
```

Implement in `languages.ts` and register on `ar-PS` and `he-IL` only (not `vi`):

- **Arabic `arPlainWord(word)`**: trim. Return null if the word contains whitespace
  or is empty. Match the article at the start allowing vowel marks inside it: an alef
  (plain `ا`, or `أ`, `إ`, `آ`, `ٱ`), any run of marks in `ً-ْ`, a `ل`, any
  run of the same marks. The rest is what follows. If the rest's second character is a
  shadda (`ّ`), remove that one character (the article doubles a sun letter; the
  plain word does not have it). Count the rest's letters (`\p{L}`); if fewer than
  `AR_STEM_FLOOR` (3), return null. Otherwise return the rest.
- **Hebrew `hePlainWord(word)`**: trim; null if whitespace or empty. The article is a
  leading `ה` followed by any run of niqqud (`֑-ׇ`). The rest is what
  follows, left exactly as written. If the rest has fewer than 3 letters, return null
  (this keeps the pronouns that begin with that letter whole). Otherwise return the rest.
- `article`: the two-letter Arabic article for `ar-PS`; the one Hebrew letter for `he-IL`.

Add three exported, language-neutral helpers in `languages.ts`:

```ts
/** The plain word, or the word itself where the language has no article or the word has none. */
export const plainWordOf = (word: string, lang: Lang): string =>
  (lang.plainWord && lang.plainWord(String(word || ""))) || String(word || "").trim();

/** Whether the word, as written, carries its article. */
export const hasArticle = (word: string, lang: Lang): boolean =>
  !!(lang.plainWord && lang.plainWord(String(word || "")));
```

and `articleAnswer` (A4).

**Tests first**, in `tests/languages.test.mjs` (copy the style of the test named
"the article and the little prefixes do not hide a word"). Import `LANGUAGES`,
`plainWordOf`, `hasArticle`. Cases, for `LANGUAGES["ar-PS"].plainWord`:
`"الكتاب"` → `"كتاب"`; `"كتاب"` → null; `"اَلْكِتاب"` → `"كِتاب"`; `"الشَّمس"` → `"شَمس"`;
`"الله"` → null (two letters left); `"ال"` → null; `"في البيت"` → null (two words);
`""` → null. For `he-IL`: `"הספר"` → `"ספר"`; `"ספר"` → null; `"הוא"` → null;
`"הַסֵּפֶר"` → begins with `ס` and no longer begins with `ה`. For `vi`: `plainWord` is
undefined, and `plainWordOf("sách", LANGUAGES.vi) === "sách"`.

### A2. The offer when a teacher types a word with its article

**Add cards.** In `AddCardsScreen`'s writing step, under a row's word box, when
`hasArticle(row.ar, lang)` is true and the row has not been waved off, render:

```
Save it as <plain word>?
Cards hold the plain word. The app still knows it with <lang.article> in front.
[ Keep <word as typed> ]   [ Save as <plain word> ]
```

- Markup: a `div.at-plainoffer` with `data-el="plain-offer"` and `role="status"`,
  styled like `.at-looksalike` (copy that rule's tokens under the new name in
  `src/teaching.css`). Words in the language's script are wrapped as other such words
  on this screen are (see how the check step renders `r.ar`).
- "Save as" sets the row's `ar` to `plainWordOf(row.ar, lang)`. "Keep" adds the row id
  to a new state `const [whole, setWhole] = useState<Record<string, true>>({})`.
  The state is not stored; being offered again after a reload is harmless.
- Both are `Button size="sm"`; "Save as" is the default variant, "Keep" is `variant="ghost"`.

**Card editor.** Search `<LooksLike` in `src/card-editor.tsx`. Next to it, under the
same conditions that guard it (a new, unlocked card that is not a scene) plus
`kindOf` of the card being a word and the lead form's word having an article
(`hasArticle(main.ar, lang)`), render the same offer through a small shared component
`PlainOffer({ word, lang, onPlain, onKeep })`. Put `PlainOffer` in `src/card-editor.tsx`,
export it, and use it from `AddCardsScreen` too (spaces.tsx already imports from
card-editor.tsx; if it does not, put the component in `src/shared.tsx` instead).
"Save as" changes the lead form's word through whatever setter the word's input
already uses; "Keep" hides the offer for this editing session (a `useState` flag).

Never change a word without one of those two presses. Never offer on a saved card
that is merely opened.

### A3. The looks-like note sees through the article

- `src/meanings.ts`: give `cardsLike` a fourth, optional parameter
  `plain: (word: string) => string = (w) => w`, and compare
  `looseWordKey(plain(word))` on both sides wherever it compares `looseWordKey(word)` today.
  Nothing else about it changes (it still needs the same meaning).
- Card editor: pass `(w) => plainWordOf(w, lang)` at the one existing call.
- Add cards: give `AddCardsScreen` a new prop `cards: Card[]`, passed from the
  `if (addingCards)` block with the same list of the teacher's cards that the
  `<CardEditor` call site passes as its cards (search `<CardEditor` in spaces.tsx and
  use the same variable, filtered to `lang.id` if that call filters). In the writing
  step, for each row with a word, compute
  `cardsLike(cards, { id: "", lang: lang.id }, { id: "", ar: row.ar, en: row.en, lat: "" }, (w) => plainWordOf(w, lang))`
  inside a `useMemo` keyed on rows and cards. Where it is non-empty and the row has
  not waved it off, render the existing `LooksLike` under the row. Make `LooksLike`'s
  `onOpen` optional and hide its "Open it" link when absent (Add cards passes none:
  leaving the list to open a card is not offered here). Its Dismiss adds the row id to
  a `waved` state like the editor's.
- `src/imports.ts`: in `wordKey(card)`, key on `plainWordOf(<word>, LANGUAGES[card.lang])`
  when `LANGUAGES[card.lang]` exists, so an imported word that differs from an existing
  one only by its article lands under "Same word as a card you have". If `imports.ts`
  must not import `languages.ts` (a test will say so), leave `imports.ts` unchanged and
  record that under Builder's choices.

**Tests first**: `tests/meanings.test.mjs`: with the plain function passed, a new
`"الكتاب"` / "the book" is like an existing `"كتاب"` / "book", and the reverse;
without the fourth argument the result is what it was before. `tests/imports.test.mjs`:
the same pair is matched as `sameWord` (only if `imports.ts` changed).

### A4. Marking a typed answer on a word card

In `languages.ts`:

```ts
/**
 * A typed answer that is the card's word with the article where the card has none,
 * or without it where the card has it (0.8xx). Null when it is not that.
 */
export function articleAnswer(typed: string, item: Record<string, any>, key: string, settings: Settings):
  { ok: true; reason: "article"; shown: string } | null
```

- `spec = EX[typeOf(key)]`; return null unless `spec && spec.answerMode === "ar"`.
- `lang = langOf(settings)`; return null unless `lang.plainWord`.
- `given = String(typed || "").trim()`; null if empty or it contains whitespace.
- The accepted answers: the same list `checkAnswer` marks against for mode `"ar"`
  (read the top of `checkAnswer`'s `"ar"` branch and reuse its helper; then
  `splitForms` it into single answers). For each accepted answer `e` that has no whitespace:
  - `tg = lang.plainWord(given)`, `te = lang.plainWord(e)`.
  - Skip unless exactly one of `tg`, `te` is non-null.
  - If `lang.check(tg || given, te || e, settings).ok`, return
    `{ ok: true, reason: "article", shown: e }`.
- Otherwise null.

In `ArabicTrainer.tsx`, find `submit()` (search `checkAnswer(typed, item`; the first
call inside `function submit`). Immediately after that first result is computed and
before the follow-up checks (twins, other forms):

```ts
if (!r.ok && parentItem && kindOf(parentItem, qLang) === "word") {
  const a = articleAnswer(typed, item, <the same key>, <the same settings>);
  if (a) r = a;
}
```

(use the variable names that function really uses; make the result variable `let` if it is `const`).

Then search the trainer, `src/grade.ts` and `src/scheduler.ts` for `"typo"` and
`'typo'`. Wherever a right answer's `reason` is read to decide how it counts, `"article"`
must count exactly as `"exact"` does. If a place lists the reasons that are "right but
with a remark" purely for display, leave `"article"` out of it unless the display
would otherwise repeat the whole answer under the verdict; the only display wanted is this line.

Render the remark beside the `verdict-usual` one:

```tsx
{checked.ok && checked.reason === "article" && (
  <Help data-el="verdict-article">
    Right. The card has it as <span lang=… dir=… style=…>{checked.shown}</span>.
  </Help>
)}
```

copying the `lang`, `dir` and `style` attributes from the `verdict-usual` span. Add
`verdict-article`, `plain-offer` to the `data-el` list in
`tests/screen-elements.test.mjs` with a sentence each.

**Tests first**, a new `tests/article-answer.test.mjs` in the style of
`tests/in-at.test.mjs`: with `settings = { language: "ar-PS" }` and a card
`{ id: "c", ar: "كتاب", en: "book", lat: "kitaab" }`: `articleAnswer("الكتاب", card, "en2ar", settings)`
is `{ ok: true, reason: "article", shown: "كتاب" }`; with the card `"الكتاب"` and the
answer `"كتاب"` it is right too; `"كتاب"` for `"كتاب"` is null (nothing to forgive);
`"القلم"` for `"كتاب"` is null; a two-word card is null; an exercise whose
`answerMode` is not `"ar"` (use `"ar2en"`) is null; with `{ language: "vi" }` it is
null; Hebrew `"הספר"` for `"ספר"` is right. Also assert `checkAnswer` itself is
unchanged: `checkAnswer("الكتاب", card, "en2ar", settings).ok === false`.

### A5. Smoke step

Beside the existing Add cards smoke steps: open Add cards, put a word with the article
into the first word box (the smoke harness's course language decides which; if it is
Vietnamese or English-script, skip this step and say so in Progress), check that
`[data-el="plain-offer"]` appears, click "Save as …", check that the box now holds the plain word.

### A exit

All of A1–A5 done or recorded as left out; `npm run check` green; delivered per section 4.

---

## 7. Release B: a text into cards

### B1. The pure module `src/text-cards.ts` (new file)

Imports allowed: types from `./types.ts`; `gapTokens` from `./dialogs.ts`;
`sentenceWords`, `longSentenceOf`, `wordCount` from `./sentence-words.ts`;
`plainWordOf` and `dimValues` from `./languages.ts`; `looseWordKey` from
`./meanings.ts`; `rowToCard`, `Row`, `blankRow` from `./add-cards.ts`. No React, no DOM, no `localStorage`.

```ts
export const MAX_TEXT_LINES = 12;     // what the server keeps per text
export const MAX_LINE_CHARS = 400;    // what the server keeps per line
export const MAX_TEXT_CHARS = 6000;   // more than this is refused with a message

export type DraftLine = { id: string; ar: string; en: string; lat: string; times: number; holes: number[]; saved?: string };
export type DraftWord = { id: string; ar: string; seen: string; en: string; lat: string; count: number; off: boolean; saved?: string };
export type TextDraft = { name: string; raw: string; lines: DraftLine[]; words: DraftWord[]; texts?: string[] };
```

`saved` holds the server id once that item has been saved (so a retry never saves it
twice). `texts` holds the ids of text cards already saved, by part.
`holes` stays `[]` throughout Release B.

Functions (all exported, all pure; ids come from a counter like `blankRow`'s):

1. **`cutText(raw: string): string[]`**
   - Remove `{{` and `}}`. Normalise `\r\n` and `\r` to `\n`. Trim each line.
   - If two or more lines are non-empty: each non-empty line is a line.
   - Otherwise split the single block into sentences: scan the characters; end a
     sentence after a run of one or more of `. ! ? … ؟ ۔ 。` when the next character is
     whitespace or the end. The marks stay with their sentence. Trim. Drop empties.
   - Any line longer than `MAX_LINE_CHARS` is cut at the last space at or before 400, repeatedly.
   - Do not use look-behind.
2. **`foldRepeats(lines: string[]): { ar: string; times: number }[]`**: keep the first
   occurrence of each line (compared after collapsing whitespace and trimming), in
   order, with how many times it occurred.
3. **`textWordOf(token: string, lang: Lang): string`**: the dictionary word guessed for
   a word found in a text: `(lang.textWord && lang.textWord(token)) || plainWordOf(token, lang)`.
   Add `textWord?: (token: string) => string | null` to `interface Lang`. Implement only
   for `ar-PS`, in `languages.ts`: with marks ignored for the comparison but kept in the
   result, peel one leading piece from this list, longest first, and only this list:
   the five two-or-three-letter pieces of `AR_PROCLITICS` that end in the article
   (the first five entries) and the article itself (the sixth). Never peel a single
   letter. Return null if nothing was peeled or fewer than 3 letters would remain.
   (Single letters are left alone on purpose: peeling them guesses wrong too often.)
   Test it in `tests/languages.test.mjs`: `"بالمستشفى"` → `"مستشفى"`, `"والبيت"` → `"بيت"`,
   `"للبيت"` → `"بيت"`, `"بكتاب"` → null, `"كتاب"` → null.
4. **`newWordsOf(lines: DraftLine[], cards: Item[] | Card[], lang: Lang): DraftWord[]`**
   - For each line, `sentenceWords(line.ar, cards, lang).bare` gives its words with no
     card. If `sentenceWords` returns no tokens at all for this language (it does when
     the language has no `context`), fall back to `gapTokens(line.ar).map(t => t.word)`
     and treat every word with a letter as new.
   - For each such word `w`: `plain = textWordOf(w, lang)`; the key is
     `looseWordKey(plain)`. First time a key is seen: a new `DraftWord`
     `{ ar: plain, seen: w, en: "", lat: "", count: line.times, off: false }`.
     Seen again: add `line.times` to its `count`.
   - Skip a word with no letter in it, and a word that is only digits.
   - Return them through `orderWords`.
5. **`orderWords(words: DraftWord[]): DraftWord[]`**: highest `count` first; ties keep
   the order of first appearance. (This is "the words that open the text soonest": the
   most repeated words raise the share of the text that is known fastest.)
6. **`draftFrom(name: string, raw: string, cards, lang): TextDraft`**:
   `foldRepeats(cutText(raw))` into `DraftLine`s (`en: ""`, `lat: ""`, `holes: []`), then `newWordsOf`.
7. **`joinLines(draft, i): TextDraft`**: line `i` and line `i + 1` become one line:
   `ar` joined by a space, `en` joined by a space where both exist, `lat` the same,
   `times` of the first, `holes: []`. **`splitLine(draft, i, afterToken): TextDraft`**:
   line `i` becomes two at that word boundary (`gapTokens` index; the first line keeps
   tokens `0..afterToken`); the meaning and transliteration stay on the first, the
   second starts empty; both `holes: []`. **`removeLine(draft, i)`**. After each of the
   three, and after a line's `ar` is edited (**`setLineText(draft, i, ar)`**, which also
   clears that line's `holes`), the words are recomputed with **`rewords(draft, cards, lang)`**:
   run `newWordsOf` again and carry over, by key, each existing word's `en`, `lat`,
   `off`, `ar` (if the teacher edited it) and `saved`.
8. **`needs(draft, lang): { noMeaningLines: number; noMeaningWords: number; longLines: number }`**:
   lines with empty `en`; words not `off` with empty `en`; lines where
   `wordCount(line.ar, lang) > longSentenceOf(lang)`.
   **`canPublish(draft, lang)`**: `name` non-empty, at least one line, and both
   no-meaning counts are 0. Long lines only warn.
9. **`partsOf(lines: DraftLine[]): DraftLine[][]`**: one part if there are at most 12
   lines; otherwise `ceil(n / 12)` parts of as equal size as possible, in order.
   **`partTitle(name, k, n)`**: `name` when `n === 1`, otherwise `` `${name} (${k} of ${n})` ``.
10. **`wordCard(word, lang)`**: `rowToCard({ ...blankRow(), ar: word.ar, en: word.en, lat: word.lat }, lang)`.
    **`lineCard(line, lang)`**: the same shape `rowToCard` returns, for
    `{ ar: line.ar, en: line.en, lat: line.lat }`. Then, **before writing this
    function**, find what the editor's sentence picker offers: search
    `function SentencePicker` in `card-editor.tsx` and read its filter. If it only
    offers cards with `sentence: true` (or any other field), set that on the card
    `lineCard` returns so that these cards could have been picked by hand. Record what you found.
    **`textCard(title, lines, fromIds, lang)`**:
    ```ts
    { id: "", lang: lang.id, forms: [{ ar: "", en: title, lat: "" }], note: "", uses: [],
      speakers: [], you: null, sceneKind: "text",
      lines: lines.map((l, i) => ({ id: `l${i + 1}`, who: 0, ar: l.ar, en: l.en, lat: l.lat,
        clips: [], slowClips: [], uses: [], ...(fromIds[i] ? { from: fromIds[i] } : {}) })) }
    ```
    Compare with what the editor sends for a text (search `sceneKind: written.sceneKind`
    in spaces.tsx, and `const blankLine` in card-editor.tsx for a line's shape and how
    line ids are named) and match it field for field.
11. **Kept on the device.** In `add-cards.ts`, extend `KeptList` with
    `text?: TextDraft` and `mode?: "list" | "text"`, and make `readKept` pass them
    through, validating shapes the way it validates rows (strings are strings, arrays
    are arrays of the right things, numbers are finite; anything else makes `text`
    absent). Existing kept lists without them must read exactly as before.

**Tests first**: `tests/text-cards.test.mjs`. At least:
- `cutText`: three lines with line breaks → three lines; one paragraph of three
  sentences ending `.`, `؟` and `!` → three; a 900-character line → three pieces each
  ≤ 400; braces removed; a blank line between verses is dropped.
- `foldRepeats`: a chorus line three times → once, `times: 3`, order kept.
- `newWordsOf` with two Arabic cards in hand (`كتاب`, `بيت`) and lines containing
  `الكتاب`, `بالمستشفى` twice and `قهوة`: no word for `كتاب`; one for `مستشفى` with
  `seen: "بالمستشفى"`, `count: 2`; one for `قهوة`; order by count.
- `joinLines`, `splitLine`, `removeLine`, `setLineText` and that `rewords` keeps a
  typed meaning for a word that is still there.
- `needs` and `canPublish`.
- `partsOf`: 12 → one part; 13 → 7 and 6; 30 → 10, 10, 10. `partTitle`.
- `wordCard`, `lineCard`, `textCard` shapes (deep-equal against literal objects).
- `readKept` round-trips a draft and drops a malformed one; an old kept list still reads.
Build the `Lang` and cards as `tests/add-cards.test.mjs` and `tests/languages.test.mjs` do.

### B2. The screen (`AddCardsScreen`)

- New state `mode: "list" | "text"` (from the kept list, default `"list"`) and
  `draft: TextDraft | null`, `name`, `raw`. They are written to `localStorage[keyFor]`
  by the same effect that writes rows.
- **Writing step.** Directly under the screen's notice, a `Tabs` with
  `[["list", "A list"], ["text", "A text"]]`, `label="What to add"`. In `"list"`
  everything is as today. In `"text"`:
  - `Field label="Name"` with an `input.at-input` (required; it names the text and, for a new module, the module).
  - `Field label="Paste the song or text"` with a `textarea.at-input.at-textpaste`
    (`rows={8}`, `dir` and `lang` set from `lang` the way the word boxes are, `data-el="text-paste"`).
  - `Help`: "The app cuts it into lines and finds the words that have no card. You check everything before anyone sees it."
  - Footer primary button "Check" (`wide`), disabled until name and text are non-empty.
    If the text is longer than `MAX_TEXT_CHARS`, pressing it shows the notice
    "That is too long for one text. Paste it in parts of up to 6,000 characters." and stays.
    Otherwise `setDraft(draftFrom(name, raw, cards, lang))` and go to the check step.
    If a draft already exists for exactly this `raw`, keep it (so meanings are not lost by going back).
  - The existing `{newDeck && <Field label="Goes into the deck">…}` title field: in
    text mode, when the teacher has not typed a module title, the title is the text's name.
- **Check step in text mode.** `<Screen title="Check your text" onBack=… backLabel="Back to the text" className="at-addcards">`.
  Body, in this order (`data-el` in brackets):
  1. A `Notice` (`text-needs`) when anything is needed: "N things need you" with one
     line listing them ("2 lines have no meaning · 1 word has no meaning"), and a
     second, warning-style line when lines are long ("1 line is long to practise. You can split it.").
  2. When there are more than 12 lines: a `Help` (`text-parts`): "This text is long, so
     it will be saved as N texts of up to 12 lines each, in order."
  3. Heading "The text · N lines". For each line (`text-line`), a block `div.at-textline`:
     - the sentence in an editable `input.at-input` (script direction as above), which
       calls `setLineText` on blur, not on every key;
     - `input.at-addpart` "What it means" bound to `en`;
     - where the language drills its transliteration (the list step's own condition
       for offering "lat"), an input for `lat`;
     - when `times > 1`, a small `span.at-texttimes` "×3" with
       `aria-label="In the text 3 times"`;
     - a `MoreMenu` with: "Join with the next line" (not on the last line),
       "Split in two" (only when the line has at least two words; opens a `PickSheet`
       listing one `SheetAction` per place, labelled with the two words either side),
       "Remove this line" (not when it is the only line).
     - when the line is long, a `Help`: "Long to practise. Split it if you can."
  4. Heading "New words · N" (count of words not struck out), and under it a `Help`:
     "These had no card. Each becomes a word card." For each word (`text-word`), a
     block `div.at-textword` (add class `off` when struck out):
     - the word in an editable `input.at-input.at-addword`, bound to `ar`;
     - when `ar !== seen`, a `Help`: "In the text: <seen>" and a
       `Button variant="ghost" size="sm"` "Keep it as written", which sets `ar` to `seen`;
     - `input.at-addpart` "What it means" bound to `en`; a `lat` input as for lines;
     - an `IconButton` that strikes the word out or brings it back
       (`aria-label` "Leave this word out" / "Bring this word back"). A struck-out
       word keeps its place, is drawn dimmed, and gets no card.
     - the A3 looks-like note, computed for the word as for a list row.
  5. When no word is new: `Help` "Every word in this text already has a card."
  6. A summary line `p.at-addsum` (`text-sum`): "1 text · N lines · M new words".
- Footer: primary "Publish" (disabled unless `canPublish`), and the quiet button
  "Save all as drafts instead" as on the list's check step. Offline behaves as the
  list's `save` does today (a warning note, nothing sent).
- While saving, show progress as the list does (`saving` state) with totals counted as words + lines + texts.
- New CSS goes in `src/teaching.css`. Check at 390 px wide that nothing overflows sideways.

### B3. Saving (`TeachSpace`, the `if (addingCards)` block)

Give `AddCardsScreen` a second callback prop
`onSaveText: (draft: TextDraft, plan: { title: string; drafts: boolean; progress: (done: number, total: number) => void }) => Promise<{ draft: TextDraft; error?: string }>`
and define `saveText` beside `saveAll`, sharing its module-making code (lift that part
into a local function both call; do not copy it).

`saveText` does, in this order, stopping at the first failure:

1. Find or make the module exactly as `saveAll` does (`plan.title` is the text's name by default).
2. Split `draft.lines` with `partsOf`. For each part `k` of `n`, in order:
   1. **Words** whose `seen` first occurs in this part's lines, not `off`, without
      `saved`, in the draft's order: `sendOrKeep(wordCard(word, lang), [deckId], extra)`
      where `extra` is `{ status: "draft", publish: true }` when not `plan.drafts`
      and the word has a meaning, else `{ status: "draft" }`. Store the returned id in `word.saved`.
   2. **Line cards** for this part's lines without `saved`:
      `sendOrKeep(lineCard(line, lang), [deckId], extra)` with the same rule on the
      line's meaning. Store the id in `line.saved`.
   3. **The text card** for this part, unless `draft.texts[k]` is set:
      `sendOrKeep(textCard(partTitle(name, k + 1, n), partLines, partLines.map(l => l.saved), lang), [deckId], extra)`;
      published only when not `plan.drafts` and every line of the part has a meaning. Store its id in `draft.texts[k]`.
   - After each save call `absorbSaved(r)` and `plan.progress(done, total)` as `saveAll` does.
   - If a result is `{ kept: true }` (the connection went), or a save throws: return
     `{ draft: <the draft with every saved id recorded>, error: "offline" | API.explain(e) }`.
     A line card that was only queued has no id yet, so the text cannot be made;
     stopping is correct. Handle `lockedNote` as `saveAll` does.
3. On success: reset as `saveAll` does (`addedDeck`, `setAddingCards(null)`, open the
   module), and `snack("<name> is published: 1 text, N lines, M words.", "good")`, or
   "… saved as drafts." when `plan.drafts`, or with "N texts" when there were parts.

In the screen, on an error: store the returned draft (so the saved ids survive in
`localStorage`), stay on the check step, and show the error note the list shows.
Pressing Publish again continues with what is not yet saved. On success clear `localStorage[keyFor]`.

### B4. Reading the whole text first (`ArabicTrainer.tsx`)

In `withReadThroughs`, inside the `if (card && isText(card))` branch: the first time
this text appears in the list (track with the existing `seen` set, using the card's id)
and `sceneUnmet(card, settings)` is true, push
`{ id: card.id, subId: null, type: "dlgread" }` **before** the sentence's own read-through.

Then make that screen show the meaning without taps. Search for the `<Scene` call
under `spec.promptField === "scene"`. Compute
`const wholeFirst = !!dialog && isText(dialog) && !!spec.intro && at === null;`
next to `sentenceMet`. When `wholeFirst`: pass `meanings` (true), pass `said` as the
sentence read-through decides it (keep whatever rule already shows or hides
transliteration there), and pass `stages={null}` and `onStage={null}` so nothing waits
behind a tap; do not show the tap hint. The instruction already reads "Read the text"
for this case, and the button already reads "I've read it".

**Tests first**: find the existing test of read-throughs (search `dlgread` under
`tests/`; `tests/text-sentences.test.mjs` is the likely file) and add: a text nobody
has met, with a sentence question dealt, gets the whole-text read-through first and
the sentence's second; a text with any progress on any sentence gets no whole-text read-through.

### B5. Smoke steps

After the existing Add cards steps: open Add cards; click the "A text" tab; put a name
and a three-line text (in the smoke course's language) into the two fields; click
"Check"; check that three `[data-el="text-line"]` exist, that `[data-el="text-sum"]`
reads "1 text · 3 lines · …", that "Publish" is disabled; fill every "What it means"
box; check that "Publish" is enabled; go back and check the text is still in
`localStorage`. Pressing Publish is covered only if the stubbed server already
answers `save-card` (search the stub for `"save-card"`); if it does, press it and
check the number and order of `save-card` calls: words, then lines, then one text
whose `lines[0].from` is the id the stub returned for the first line card.

### B exit

`npm run check` green. Then, once, try the real thing on an emulated phone, following
`docs/DEBUGGING-on-a-phone.md`: `npm run build`; start the server with
`DATA_DIR=<a scratch folder> ADMIN_KEY=k PORT=3111 node server/index.js`; seed a
teacher, a course and a module through the API as that document says; with Playwright
and `devices['iPhone 13']`, open Add cards, paste a 15-line Arabic text, fill the
meanings, publish, and confirm in the module that there are two texts of 8 and 7 lines,
their line cards and word cards, and that "Try it as a student" opens. Check
`document.documentElement.scrollWidth <= window.innerWidth` on both steps. Repeat the
paste with a Vietnamese paragraph. Fix what you find. Record in the CHANGELOG's
"To check by hand" what this did not cover: pasting with a real phone keyboard.
Then deliver per section 4.

---

## 8. Release C: the whole text with holes

### C1. The stored field

A line of a **text** may carry `holes: number[]`: the positions (indexes into
`gapTokens(line.ar)`) of the words the teacher chose to hide.

- **Server**, `fieldsFor` in `server/api/courses.js`, inside the `lines` mapping
  (search `card.lines.slice(0, 12)`): after `uses`, add `holes` **only when the card is
  a text and the list is non-empty**: integers, `0 ≤ n < 64`, unique, sorted, at most
  24. Anything else in the list is dropped. A conversation's lines never get it.
  `lines` is already in `VERSIONED_KEYS`, so an edit to a published text is versioned
  with it. Read how `uses` is cleaned just above and write `holes` in the same style.
  Check whether `trimmedOf` (search it) needs to know about the cap; add it if lines' other capped lists are there.
- **To the learner**: `cardToItem` in `src/shared.tsx` (search `const lines = (card.lines || []).map(`)
  must carry `holes` onto the learner's line when present.
- **Editor**: make sure a line's `holes` survives opening and saving a text in the
  card editor (search `useSceneDraft`, `writtenCard`, `blankLine`). When a line's
  words are edited in the editor, clear that line's `holes`.
- **Card facts**: describe `holes` in `src/card-facts.ts` and add a text with holes to
  `tests/card-corpus.mjs`, as `tests/card-facts.test.mjs` demands.
- `textCard` in `src/text-cards.ts` now writes `holes` on a line when the draft line has any.

**Tests first**: `tests/server.test.mjs` (copy the pattern of the nearest test that
saves a text and reads it back): holes are kept on a text's line; junk
(`[3, 3, -1, "x", 99, 1.5]`) comes back as `[3]`; a conversation's line loses them;
a card saved without holes is byte for byte what it was (no `holes` key).

### C2. Pure helpers (`src/dialogs.ts`)

```ts
/** The words a teacher chose to hide, in reading order. Only ever a text's. */
export function holesOf(card: Scene): Gap[]
```
For each line `i`, for each index in `line.holes` (if an array): keep it when
`gapTokens(line.ar)[index]` exists and its `word` has a letter. Return
`{ line: i, at: index, word }`, ordered by line then index. Not a text → `[]`.

```ts
/** Which of them a round hides: a third, two thirds, then all. Each round holds the one before. */
export function holesShown(card: Scene, turn: number): Gap[]
```
`all = holesOf(card)`, `n = all.length`. `count = n` when `n <= 2` or `turn >= 2`;
`Math.ceil(n / 3)` when `turn <= 0`; `Math.ceil((2 * n) / 3)` when `turn === 1`. Order
`all` with `shuffledBy(all, `${card.id} holes`, (g) => `${g.line} ${g.at}`)` (the
helper `scrambledLines` uses), take the first `count`, and return them sorted back into reading order.

```ts
/** Each line of the text as pieces: words standing, and holes numbered from 1. */
export function holedLines(card: Scene, holes: Gap[]): { text?: string; hole?: number; word?: string }[][]
```
For every line, walk `gapTokens`: consecutive standing tokens (with their `lead` and
`trail`) are joined with spaces into one `{ text }` piece; a hidden token yields
`{ text: lead }` if `lead` is non-empty, then `{ hole: k, word }` (k counts from 1
across the whole text in reading order), then `{ text: trail }` if non-empty.

```ts
export const holesAnswer = (holes: Gap[]): string => holes.map((g) => g.word).join(ORDER_SEP);
```

In `dialogNeedMet`, **above** the line `if (isText(card)) return false;`, add:
`if (need === "holes") return isText(card) && one === null && holesOf(card).length > 0;`
and add `"holes"` to `DIALOG_NEEDS`.

**Tests first** in `tests/scene-gaps.test.mjs` or a new `tests/text-holes.test.mjs`:
`holesOf` skips an index past the end and a line without holes; `holesShown` for
6 holes gives 2, 4, 6 and each is a subset of the next; for 2 holes gives 2 every
round; `holedLines` numbers holes across lines and keeps punctuation outside a hole;
`dialogNeedMet("holes", …)` is true only for a text with holes asked as a whole.

### C3. The two exercises (`src/languages.ts`)

Add to `TYPES`, after `"sen2en", "en2sen"`, with a comment in the style of its neighbours:
`"holes2pick", "holes2ar"`.

Add to `EX`:

```ts
holes2pick: {
  level: 2,
  instruction: "Put the missing words back",
  label: "Whole text → choose the missing words",
  short: "Holes→C",
  needs: ["dialog", "holes"],
  dialog: "card",
  question: "Put the missing words back",
  placeholder: "",
  promptField: "holes",
  answerField: "ar",
  answerMode: "holes",
  gentle: true,
},
holes2ar: {
  level: 4,
  instruction: "Write the missing words",
  label: "Whole text → write the missing words",
  short: "Holes→{S}",
  needs: ["dialog", "holes"],
  dialog: "card",
  question: "Write the missing words",
  placeholder: "",
  promptField: "holes",
  answerField: "ar",
  answerMode: "holesTyped",
},
```

Neither is `bySentence`, so both are asked of the text as a whole, and `quietUnits`
already holds the whole text back until its sentences are cleared. The ladder
(`openTypes`) opens level 2 after `dlgwhole` and level 4 after that: that is the
"tiles first, typing last" order the owner chose.

In `checkAnswer`, before the `mode === "choice"` branches, add one branch for both modes:

- `holes = Array.isArray(item.holes) ? item.holes : []`; none → `{ ok: false, reason: "wrong" }`.
- `said = String(typed || "").split(ORDER_SEP)`.
- `"holes"`: right when `said.length === holes.length` and every `said[i]`, with
  whitespace collapsed and trimmed, equals `holes[i].word` treated the same. Otherwise `"wrong"`.
- `"holesTyped"`: mark each `said[i] || ""` against `holes[i].word` with
  `langOf(settings).check(…, settings)`; right only if all are; otherwise return the
  kindest miss, exactly as the `mode === "part"` branch above it does (copy that loop).

Add both ids to `NOT_A_WORD_SKILL` in `src/word-skills.ts`. Do not add them to
`ENGLISH_TYPES` (they show no English).

Run the tests. Several list every exercise (`tests/word-skills.test.mjs`,
`tests/languages.test.mjs`, and others that will tell you): add the two ids to each
such list beside `gap2pick`/`gap2ar`, in the same manner. The Exercises tab
(`PracticeSection`) reads `TYPES`, so the two switches appear there by themselves; look
at how `gap2ar`'s `{script}` label is filled and confirm `short: "Holes→{S}"` is filled the same way.

**Tests first** for `checkAnswer`: tiles all right → ok; one tile wrong → wrong;
too few → wrong; typed all right → ok; typed with one word one letter out → not ok
with the reason that word alone would get; an item with no `holes` → wrong.

### C4. The trainer (`src/ArabicTrainer.tsx`)

Do these in order. Each has a search string.

1. **Casting** (search `function castGap`). Add beside it:
   ```ts
   const HOLE_TYPES = new Set(["holes2pick", "holes2ar"]);
   const HOLE_TURNS = new WeakMap<Question, number>();
   function castHoles(resolved, ex) { … }
   ```
   Same guard and same turn-reading as `castGap` (the count of `right + wrong + near + skips`
   for this exercise on this unit, fixed per question in the WeakMap). Then
   `holes = type === "holes2ar" ? holesOf(resolved.parent) : holesShown(resolved.parent, turn)`;
   none → return `resolved`. Otherwise return the unit as `castGap` builds a gap unit
   (drop `answers`), with `ar: holesAnswer(holes)`, `en: ""`, `lat: ""`, `recs: []`, `holes`.
   Wire it in where `castGap(` is called (search `castExample(castGap(`): wrap so both run, e.g. `castHoles(castGap(…), ex)`.
2. **The widget.** Add `function TextHoles({ card, lang, holes, value, onChange, disabled, typing })`
   directly under `SceneOrder`:
   - `filled = value ? value.split(ORDER_SEP) : []`.
   - Draw the text from `holedLines(card, holes)`: a `div.at-holes` (`data-el="answer-holes"`),
     one `p.at-holesline` per line with the script's direction and font as `Scene`
     draws a text line; a `{ text }` piece through the same `Arabic` component
     `SceneOrder` uses; a `{ hole }` piece as `span.at-hole` showing the filled word
     if `filled[hole - 1]` exists, otherwise its number; the first unfilled hole gets class `now`.
   - **Tiles** (`typing` false): the words of `holes`, in the order
     `shuffledBy(holes, `${card.id} tiles ${holes.length}`, …)` gives, each a
     `button.at-holetile` (`data-el="answer-hole-tile"`), disabled once used or when
     `disabled`. A tap appends that word to `value` with `ORDER_SEP`. Two holes with
     the same word are two tiles; track "used" by tile position, not by word.
   - **Typing** (`typing` true): one text input for the current hole, the same input
     component and props the `gap2ar` answer uses (search how `answerMode === "ar"`
     draws its input for a gap), with a `Button variant="ghost" size="sm"` "Next word"
     that appends the trimmed input to `value` and empties the input; disabled while
     the input is empty. When every hole is filled, the input and "Next word" are hidden.
   - Under either: when `filled.length > 0 && !disabled`, a ghost `Button size="sm"` "Start again" that calls `onChange("")`.
3. **The answer area** (search `spec.answerMode === "order" ? (` followed by `<SceneOrder`):
   add a branch `spec.answerMode === "holes" || spec.answerMode === "holesTyped"`
   rendering `<TextHoles card={dialog} lang={qLang} holes={item.holes || []} value={typed} onChange={setTyped} disabled={!!checked} typing={spec.answerMode === "holesTyped"} />`.
4. **The prompt area** (search `spec.promptField === "gap" ? (` in the JSX): add a
   branch for `spec.promptField === "holes"` that renders nothing (`null`), as
   `dlgorder` renders nothing in its prompt: the text is in the answer box.
5. **When the answer can be checked.** Find how the Check button is enabled for
   `dlgorder` (search for `answerMode === "order"` near where the primary button's
   `disabled` is computed, or where `typed` is tested for being empty). For the two new
   modes, Check is enabled only when `typed.split(ORDER_SEP).length === (item.holes || []).length`
   and no piece is empty.
6. **After the answer.** Search `spec.answerMode === "order" ? (` near
   `"wrong order" is only useful`. Add a branch for the two modes that shows the whole
   text again with every hole filled by the **right** word, each such word in a
   `span.at-hole.right`; on a miss, a hole the learner got wrong gets class `missed`
   instead and is followed by what they gave, struck through, in a `span.at-holegiven`.
   Use `holedLines` and compare per hole as `checkAnswer` does.
7. **The small conditions.** Search each string and apply:
   - `const choicesInScript` → add the mode `"holes"` (tiles are in the script).
   - `const promptSentence` → no change (its list does not include `"holes"`).
   - `const promptText` → for `promptField === "holes"` use the same value as `"scene"`.
   - `const answerRepeated` → add `&& !(spec && (spec.answerMode === "holes" || spec.answerMode === "holesTyped"))`,
     because step 6 already shows the answer where it stands.
   - `const whole =` → no change.
   - Search `"dlgorder"` and `answerMode === "order"` across `src/` once more; at every
     remaining hit decide whether the new modes need the same treatment (a question
     with a multi-part answer, no hint, no listening). When unsure, treat them as `"order"` is treated.
8. **Skipping** (search `function giveUp`): confirm that skipping a holes question
   shows the answer display from step 6 and does not throw when `typed` is empty.
9. CSS for `.at-holes`, `.at-holesline`, `.at-hole`, `.at-hole.now`, `.at-hole.right`,
   `.at-hole.missed`, `.at-holegiven`, `.at-holetile` goes in `src/index.css` (learner
   side), modelled on `.at-order`, `.at-orderline` and the gap's blank. A hole must be
   at least 44 px wide so its number can be read; tiles at least 44 px tall.

**Tests first**: where `castGap` is tested (search `gap2pick` under `tests/`; the
tests build the trainer with `buildOnce`), add: a text with six holes cast for
`holes2pick` with no history carries 2 holes, with one answer recorded 4, with two 6;
`holes2ar` always carries 6; a text with no holes is not offered either exercise
(`availableTypes` or `canAsk`, whichever the neighbouring tests call); a conversation is never offered them.

### C5. Where the teacher chooses the words

- **Add cards, text check step** (Release B's screen). Under each line's meaning,
  a label "Words to hide in the last exercise" and the line's words as toggle chips:
  for each `gapTokens(line.ar)` entry whose `word` has a letter, a
  `button.at-holeword` (class `on` when its index is in `line.holes`,
  `aria-pressed` likewise, `data-el="text-hole-word"`). Tapping toggles the index.
  Above the first line, one `Help`: "Tap words to hide them in the last exercise.
  Learners put them back, first from tiles, later by typing. Tap none and that exercise is not asked."
  The summary line gains "· K words to hide" when K > 0. `setLineText`, `joinLines`
  and `splitLine` already clear holes.
- **Card editor**, in `TurnBlock` (search `function TurnBlock`), only when `text` is
  true: the same row of chips under the sentence's fields, reading and writing
  `l.holes` through `setLine`. Share one component, `HoleWords({ text, holes, lang, onChange })`,
  between the two places (put it in `card-editor.tsx` and export it, or in `shared.tsx`).
  When the line is picked from a sentence card (`pickedFrom(l)` is non-empty) the chips still work: the holes belong to the line.

### C6. Smoke and phone

Smoke: in the text check step, tap two word chips and check `aria-pressed`, and that
the summary says "2 words to hide". If the smoke harness already walks a learner
through a text (search `dlgwhole` in `tests/smoke.mjs`), add a text with holes to its
seeded material and check that a `[data-el="answer-holes"]` question can be answered
with tiles and marked right; if it does not, cover the widget with a `buildOnce` unit
test instead and say so in Progress.

Emulated phone, once, as in B's exit: publish a text with holes; as a student
(seed progress so the text's sentences are cleared, or use "Try it as a student" and
answer through), reach `holes2pick`, answer with tiles, and reach `holes2ar` in a
right-to-left language: check the input is visible above the keyboard (use the
document's Android and iPhone keyboard simulations), that tiles wrap rather than
overflow, in both themes. Fix what you find. Deliver per section 4.

---

## 9. What each release must say

**CHANGELOG lead sentences and bullets to start from** (keep them plain; adjust to what was really built):

- A. "**A word is the same word with or without its article.**" For teachers: typing a
  new word with the article offers to save it without; a word you already have is
  pointed out even when one of the two has the article; your existing cards are not
  changed. For learners: on a word card, typing it with the article when the card has
  it without (or the other way round) is right, and a line says how the card has it;
  sentences are marked as before.
- B. "**Paste a song or a text and get its cards.**" For teachers: Add cards has a
  second tab, A text; what the app does; what the check screen lets you do; nothing is
  visible to students until Publish; a long text becomes several texts of up to 12
  lines; a line repeated in a song is kept once. For learners: a new text is first
  shown whole, with its meaning, before its first sentence is asked.
- C. "**The whole text, with words missing.**" For teachers: tap the words to hide,
  on the check screen or on the text's card; tap none and nothing changes; two new
  switches on a course's Exercises tab. For learners: after a text's sentences, the
  whole text comes back with some of those words missing, put back from tiles (more
  each time), and later typed.

**DECISIONS entries** must record, besides your own choices:

- A: the owner's answers 11a (cards hold the plain word; the app offers, never
  rewrites), 12a (a warning, the teacher decides), 13a (right with a note, word cards
  only), 14b (no cards for the glued-on pieces: too many exceptions). That existing
  cards are left alone. That the remainder must keep three letters, and why.
- B: 1a and 7a (a second way in on Add cards; paste, check, publish on one screen),
  2a (the app cuts, the teacher adjusts), 3b (the text, its words, and a card for every
  line; the text's lines are picked from those cards), 4a (the teacher types the
  meanings; no AI), 5a (one list, one Publish), 6a (cards go where Add cards was opened
  from), 8a (most repeated words first), 9b stage one (the whole text first, with its
  meaning), 15a (the plain word, showing the form found in the text). And four choices
  made when this plan was written: a repeated line is kept once (the server keeps 12
  lines a text and a chorus would use them up); a text over 12 lines is saved as
  several texts; only pieces that end in the article are peeled from a text's words,
  never a single letter; the looks-like note on Add cards has no "Open it".
- C: 9b stage three, 17d (the teacher chooses the words; none chosen, no exercise),
  18a (tiles first, typing last, which here is two exercises on the ladder's levels 2
  and 4). That a hole hides the whole written word, article included, as the
  sentence's own missing-word question does. That holes are positions in the line and
  are cleared when the line's words change.

---

## 10. Left out on purpose (do not build)

- Anything that calls an outside service: no AI, no translation, no dictionary lookup.
- A ready-made set of cards for the glued-on pieces.
- Changing any existing card, or migrating cards saved with the article.
- Peeling single-letter prefixes or possessive endings from a text's words.
- Transliterated answers with or without the article (`il-kitaab` for `kitaab`).
- Raising the 12-line limit, or reordering a text's lines in the card editor.
- Sorting new words by kind (noun, verb).
- Any change to when a sentence waits for its words.
- Recordings made on the text check screen (the teacher records on the cards afterwards, as today).

---

## 11. Progress

Update this as you go. One line per item: `done`, `left out: why`, or `not started`.

- Release A (number: 0.839): A1 done · A2 done · A3 done · A4 done · A5 done · pushed to beta: yes, with B and C, once the owner asked (each was first kept on its own branch, `claude/text-into-cards-plan-danxgw`)
- Release B (number: 0.840): B1 done · B2 done · B3 done · B4 done · B5 done · phone check: done (15-line Arabic text → two texts of 8 and 7 lines with their line and word cards; a Vietnamese paragraph → one text of 6 lines; no sideways scroll on any step; Try as a student opens on the whole text) · pushed to beta: yes, once the owner asked
- Release C (number: 0.841): C1 done · C2 done · C3 done · C4 done · C5 done · C6 done (smoke: the teacher's chips and summary, and a learner putting two words back from tiles; phone: done — three fixes, below) · pushed to beta: yes, once the owner asked

**Builder's choices** (one line each: what was unclear, what you chose, why):

- Delivery (all releases): the owner's instruction for this run overrides section 4's push to `beta`: every release is finished, checked and pushed to the feature branch only, and the beta→main pull request is not touched (it does not carry this work).
- Numbering: the code was at 0.834 when this was built, so the releases were first 0.835–0.837; beta had reached 0.838 by the time the owner asked for this to go there, so they became 0.839 (A), 0.840 (B) and 0.841 (C).
- A2: the editor's offer is shown on a card whose shape is a word and whose lead word has an article; `hasArticle` already refuses a word with a space, which is what tells a word from a phrase, so `kindOf` on a card still being written was not needed.
- A2/A4: `plain-offer` is not added to the practice screens' element list (`SCREEN_ELEMENTS`, read by `tests/screen-elements.test.mjs`): that list covers only the learner's practice screen, and listing a name it does not carry fails the test as stale. `verdict-article` is listed.
- A2: `PlainOffer` is listed in the gallery's places, beside `LooksLike`.
- A3: `imports.ts` may import `languages.ts` (it already did), so its `wordKey` keys on the plain word.
- A3: the looks-like note on Add cards is worked out once a row has a word and a meaning (the note needs the same meaning anyway), and `LooksLike` already had an optional "Open it".
- A1: the Arabic sun-letter shadda is removed wherever it falls in the marks after the first letter, not only as the second character, because the order of a shadda and a vowel on one letter varies with the keyboard.
- B1: a line's sentence card is saved with `sentence: true`, because the editor's sentence picker for a scene's line lists only cards that say so.
- B1: a text's line ids are `l1`, `l2` … in order, per part.
- B1: line ends are found with `\p{Sentence_Terminal}` and the ellipsis, so no script's full stop is written into `src/` outside `languages.ts`.
- B2: a transliteration box is offered on every line and word of the check screen, as the list's chip always is.
- B2: a text being written and a list being written are kept side by side on the device; publishing one leaves the other.
- B1: a word met only at the start of a sentence is written in small letters; one met with a capital inside a sentence is a name and keeps it (found on the emulated phone, where a Vietnamese paragraph gave Hôm, Tôi).
- B3: each new word is saved in the part where its form first appears in the text.
- B3: saving stops at the first card not taken (or a locked module) and keeps the rest on the device with the ids already saved, so Publish again makes no card twice.
- B4: the first whole read-through says nothing aloud by itself; a text has no recording of its own.
- B4: `tests/text-sentences.test.mjs` asserted no whole-text introduction, which is the rule 9b changes; it now asserts exactly one, first, and keeps the every-later-question-is-a-sentence check.
- C4: a text's standing words are plain spans in the line's script, not `Arabic`, which draws a paragraph of its own.
- C4: once checked, `HolesAnswer` replaces `TextHoles`, so the text is on screen once.
- C4: a typed hole is also right when the language's own check accepts it; tiles carry the exact word.
- C4: a text with no holes lists the two exercises as waiting for words to hide, as any exercise lists what it waits for, and is never dealt them; the test reads `ready`.
- C1: the read-out lists a line's hidden words ("Hidden in the text with holes"), because the read-out test demands every stored value be on screen; the fact names them by place only when the card is not to hand.
- C4: the four learner elements are on the practice screen's element list; the teacher's chips are not, as that list is the practice screen's only.
- Existing tests that list every exercise of a level, every gentle one and every scene one gained the two new ids only.
- C6 phone: the typed box sat under the pinned bar with either keyboard (it comes after the whole text); it now places itself and its Next word button above the bar. Measured before and after with both keyboard simulations.
- C6 phone: the wrong and skipped verdicts no longer end in "The correct answer is:", since the answer is in the text; tiles follow the script's direction; a hole's number uses the app's font.
